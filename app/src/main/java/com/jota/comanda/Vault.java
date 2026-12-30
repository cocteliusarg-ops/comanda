package com.jota.comanda;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Cifra el texto sensible (el aviso original y tus notas) con una llave que vive
 * en el chip de seguridad del teléfono y nunca sale de él.
 */
final class Vault {

    private static final String ALIAS = "comanda_llave_1";
    private static final String PREFIX = "e1:";
    private static SecretKey cached;

    private Vault() {}

    private static synchronized SecretKey key() throws Exception {
        if (cached != null) return cached;
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias(ALIAS)) {
            cached = ((KeyStore.SecretKeyEntry) ks.getEntry(ALIAS, null)).getSecretKey();
            return cached;
        }
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        kg.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build());
        cached = kg.generateKey();
        return cached;
    }

    static String seal(String plain) {
        if (plain == null || plain.isEmpty() || plain.startsWith(PREFIX)) return plain == null ? "" : plain;
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE, key());
            byte[] iv = c.getIV();
            byte[] ct = c.doFinal(plain.getBytes(StandardCharsets.UTF_8));
            ByteBuffer b = ByteBuffer.allocate(1 + iv.length + ct.length);
            b.put((byte) iv.length).put(iv).put(ct);
            return PREFIX + Base64.encodeToString(b.array(), Base64.NO_WRAP);
        } catch (Exception e) {
            return plain; // si el chip falla, no perdemos el dato
        }
    }

    static String open(String stored) {
        if (stored == null) return "";
        if (!stored.startsWith(PREFIX)) return stored;
        try {
            byte[] all = Base64.decode(stored.substring(PREFIX.length()), Base64.NO_WRAP);
            ByteBuffer b = ByteBuffer.wrap(all);
            int ivLen = b.get();
            byte[] iv = new byte[ivLen];
            b.get(iv);
            byte[] ct = new byte[b.remaining()];
            b.get(ct);
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(128, iv));
            return new String(c.doFinal(ct), StandardCharsets.UTF_8);
        } catch (Exception e) {
            return "";
        }
    }
}
