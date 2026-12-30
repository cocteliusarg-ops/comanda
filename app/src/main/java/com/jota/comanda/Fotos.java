package com.jota.comanda;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.util.Base64;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;

/** Fotos de tickets: quedan en la carpeta privada de la app, una por movimiento. Nunca salen del teléfono. */
public class Fotos {

    static final int LADO = 1400;

    static File dir(Context c) {
        File d = new File(c.getFilesDir(), "fotos");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    static File de(Context c, long id) { return new File(dir(c), id + ".jpg"); }

    /** Archivo donde la cámara deja la foto antes de achicarla. */
    static File temporal(Context c) { return new File(c.getCacheDir(), "cam.jpg"); }

    static boolean tiene(Context c, long id) { return de(c, id).exists(); }

    static void borrar(Context c, long id) { //noinspection ResultOfMethodCallIgnored
        de(c, id).delete();
    }

    static void borrarTodas(Context c) {
        File[] fs = dir(c).listFiles();
        if (fs != null) for (File f : fs) //noinspection ResultOfMethodCallIgnored
            f.delete();
    }

    /** Achica, endereza y guarda la foto del ticket. */
    static boolean guardar(Context c, Uri src, long id) {
        try {
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            try (InputStream in = c.getContentResolver().openInputStream(src)) { BitmapFactory.decodeStream(in, null, o); }
            if (o.outWidth <= 0 || o.outHeight <= 0) return false;
            int muestra = 1;
            while (Math.max(o.outWidth, o.outHeight) / (muestra * 2) >= LADO) muestra *= 2;
            BitmapFactory.Options o2 = new BitmapFactory.Options();
            o2.inSampleSize = muestra;
            Bitmap b;
            try (InputStream in = c.getContentResolver().openInputStream(src)) { b = BitmapFactory.decodeStream(in, null, o2); }
            if (b == null) return false;
            int giro = 0;
            try (InputStream in = c.getContentResolver().openInputStream(src)) {
                int or = new ExifInterface(in).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
                giro = or == ExifInterface.ORIENTATION_ROTATE_90 ? 90 : or == ExifInterface.ORIENTATION_ROTATE_180 ? 180 : or == ExifInterface.ORIENTATION_ROTATE_270 ? 270 : 0;
            } catch (Exception ignored) {}
            float k = Math.min(1f, (float) LADO / Math.max(b.getWidth(), b.getHeight()));
            Matrix m = new Matrix();
            m.postScale(k, k);
            if (giro != 0) m.postRotate(giro);
            Bitmap fin = Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
            try (FileOutputStream out = new FileOutputStream(de(c, id))) {
                fin.compress(Bitmap.CompressFormat.JPEG, 80, out);
            }
            if (fin != b) fin.recycle();
            b.recycle();
            return true;
        } catch (Exception e) {
            return false;
        } finally {
            //noinspection ResultOfMethodCallIgnored
            temporal(c).delete();
        }
    }

    /** La foto como data URL para mostrarla en la pantalla, o "" si no hay. */
    static String dataUrl(Context c, long id) {
        File f = de(c, id);
        if (!f.exists() || f.length() > 4_000_000) return "";
        try (FileInputStream in = new FileInputStream(f)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
        } catch (Exception e) { return ""; }
    }
}
