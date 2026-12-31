package com.jota.comanda;

import android.content.Context;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

import javax.crypto.AEADBadTagException;
import javax.crypto.Cipher;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * Respaldo cifrado con tu contraseña: movimientos, ajustes y fotos de tickets en un solo archivo.
 * AES-256-GCM con una llave sacada de la contraseña (PBKDF2-SHA256). Sin la contraseña no se puede abrir.
 */
public class Respaldo {

    static final byte[] MAGIA = {'C', 'M', 'D', 'A'};
    static final int VERSION = 1;
    static final int VUELTAS = 210_000;
    static final long MAXIMO = 300L * 1024 * 1024;

    static class ClaveIncorrecta extends Exception {}

    static boolean esCifrado(byte[] b) {
        if (b == null || b.length < 4 + 1 + 4 + 16 + 12 + 16) return false;
        for (int i = 0; i < 4; i++) if (b[i] != MAGIA[i]) return false;
        return true;
    }

    private static byte[] llave(String clave, byte[] sal, int vueltas) throws Exception {
        PBEKeySpec spec = new PBEKeySpec(clave.toCharArray(), sal, vueltas, 256);
        try {
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        } finally {
            spec.clearPassword();
        }
    }

    /** Arma el archivo: datos.json y fotos/ID.jpg en un ZIP, y todo cifrado. */
    static byte[] crear(Context c, String clave) throws Exception {
        ByteArrayOutputStream zipBytes = new ByteArrayOutputStream();
        try (ZipOutputStream z = new ZipOutputStream(zipBytes)) {
            z.putNextEntry(new ZipEntry("datos.json"));
            z.write(Store.get(c).backup().getBytes(StandardCharsets.UTF_8));
            z.closeEntry();
            File[] fotos = Fotos.dir(c).listFiles();
            if (fotos != null) for (File f : fotos) {
                if (!f.getName().matches("\\d+\\.jpg")) continue;
                z.putNextEntry(new ZipEntry("fotos/" + f.getName()));
                try (InputStream in = new FileInputStream(f)) {
                    byte[] buf = new byte[16384];
                    int n;
                    while ((n = in.read(buf)) > 0) z.write(buf, 0, n);
                }
                z.closeEntry();
            }
        }
        SecureRandom r = new SecureRandom();
        byte[] sal = new byte[16], iv = new byte[12];
        r.nextBytes(sal);
        r.nextBytes(iv);
        ByteBuffer cab = ByteBuffer.allocate(4 + 1 + 4 + 16 + 12);
        cab.put(MAGIA).put((byte) VERSION).putInt(VUELTAS).put(sal).put(iv);
        byte[] cabecera = cab.array();
        Cipher ci = Cipher.getInstance("AES/GCM/NoPadding");
        ci.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(llave(clave, sal, VUELTAS), "AES"), new GCMParameterSpec(128, iv));
        ci.updateAAD(cabecera);
        byte[] cifrado = ci.doFinal(zipBytes.toByteArray());
        ByteArrayOutputStream out = new ByteArrayOutputStream(cabecera.length + cifrado.length);
        out.write(cabecera);
        out.write(cifrado);
        return out.toByteArray();
    }

    /** Descifra y reemplaza todo por lo del respaldo. Devuelve cuántos movimientos quedaron. */
    static int restaurar(Context c, byte[] b, String clave) throws Exception {
        if (!esCifrado(b)) throw new Exception("No es un respaldo cifrado de Comanda");
        ByteBuffer cab = ByteBuffer.wrap(b, 0, 4 + 1 + 4 + 16 + 12);
        cab.position(4);
        int version = cab.get();
        if (version != VERSION) throw new Exception("Versión de respaldo desconocida");
        int vueltas = cab.getInt();
        if (vueltas < 10_000 || vueltas > 5_000_000) throw new Exception("Respaldo dañado");
        byte[] sal = new byte[16], iv = new byte[12];
        cab.get(sal);
        cab.get(iv);
        int largoCab = 4 + 1 + 4 + 16 + 12;
        Cipher ci = Cipher.getInstance("AES/GCM/NoPadding");
        ci.init(Cipher.DECRYPT_MODE, new SecretKeySpec(llave(clave, sal, vueltas), "AES"), new GCMParameterSpec(128, iv));
        ci.updateAAD(b, 0, largoCab);
        byte[] zip;
        try {
            zip = ci.doFinal(b, largoCab, b.length - largoCab);
        } catch (AEADBadTagException e) {
            throw new ClaveIncorrecta();
        }
        String datos = null;
        java.util.Map<String, byte[]> fotos = new java.util.HashMap<>();
        long total = 0;
        try (ZipInputStream z = new ZipInputStream(new ByteArrayInputStream(zip))) {
            ZipEntry e;
            while ((e = z.getNextEntry()) != null) {
                String n = e.getName();
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                byte[] buf = new byte[16384];
                int k;
                while ((k = z.read(buf)) > 0) {
                    total += k;
                    if (total > MAXIMO) throw new Exception("Respaldo demasiado grande");
                    o.write(buf, 0, k);
                }
                if ("datos.json".equals(n)) datos = o.toString("UTF-8");
                else if (n.matches("fotos/\\d+\\.jpg")) fotos.put(n.substring(6), o.toByteArray());
            }
        }
        if (datos == null) throw new Exception("Al respaldo le faltan los datos");
        int movs = Store.get(c).restore(datos);
        Fotos.borrarTodas(c);
        File dir = Fotos.dir(c);
        for (java.util.Map.Entry<String, byte[]> f : fotos.entrySet()) {
            try (FileOutputStream out = new FileOutputStream(new File(dir, f.getKey()))) { out.write(f.getValue()); }
        }
        return movs;
    }
}
