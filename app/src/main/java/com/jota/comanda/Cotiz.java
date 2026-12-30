package com.jota.comanda;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Cotización del dólar y del USDT. Solo pregunta el precio público: no manda ningún dato tuyo.
 * Fuente: dolarapi.com (oficial, blue, MEP y cripto).
 */
public class Cotiz {

    static final String URL_DOLARES = "https://dolarapi.com/v1/dolares";
    static final long CADA = 60 * 60_000L; // como mucho una vez por hora

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("cotiz", Context.MODE_PRIVATE);
    }

    static String get(Context c) {
        return prefs(c).getString("ultima", "{}");
    }

    /** Pide la cotización en segundo plano. Llama a listo con true si hubo datos nuevos. */
    static void actualizar(Context ctx, boolean forzar, java.util.function.Consumer<Boolean> listo) {
        final Context c = ctx.getApplicationContext();
        long ts = 0;
        try { ts = new JSONObject(get(c)).optLong("ts", 0); } catch (Exception ignored) {}
        if (!forzar && System.currentTimeMillis() - ts < CADA) { if (listo != null) listo.accept(false); return; }
        new Thread(() -> {
            boolean ok = false;
            HttpURLConnection h = null;
            try {
                h = (HttpURLConnection) new URL(URL_DOLARES).openConnection();
                h.setConnectTimeout(10_000);
                h.setReadTimeout(10_000);
                h.setInstanceFollowRedirects(false);
                h.setRequestProperty("Accept", "application/json");
                h.setRequestProperty("User-Agent", "Comanda");
                if (h.getResponseCode() == 200) {
                    InputStream in = h.getInputStream();
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    byte[] b = new byte[8192];
                    int n, total = 0;
                    while ((n = in.read(b)) > 0) {
                        total += n;
                        if (total > 200_000) throw new Exception("muy grande");
                        out.write(b, 0, n);
                    }
                    JSONArray arr = new JSONArray(out.toString("UTF-8"));
                    JSONObject r = new JSONObject();
                    for (int i = 0; i < arr.length(); i++) {
                        JSONObject o = arr.getJSONObject(i);
                        String casa = o.optString("casa");
                        String k = "bolsa".equals(casa) ? "mep" : casa;
                        if (!k.matches("oficial|blue|mep|cripto|tarjeta")) continue;
                        double venta = o.optDouble("venta", 0), compra = o.optDouble("compra", 0);
                        if (venta > 0 && venta < 1e7) {
                            JSONObject x = new JSONObject();
                            x.put("venta", venta);
                            x.put("compra", compra > 0 ? compra : venta);
                            r.put(k, x);
                        }
                    }
                    if (r.length() > 0) {
                        r.put("ts", System.currentTimeMillis());
                        prefs(c).edit().putString("ultima", r.toString()).apply();
                        ok = true;
                    }
                }
            } catch (Exception ignored) {
            } finally {
                if (h != null) h.disconnect();
            }
            if (listo != null) listo.accept(ok);
        }).start();
    }
}
