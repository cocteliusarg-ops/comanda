package com.jota.comanda;

import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Puente entre la pantalla (HTML) y el teléfono. Todo responde texto JSON. */
public class Bridge {

    private final MainActivity act;
    private final Store store;

    Bridge(MainActivity a) {
        act = a;
        store = Store.get(a);
    }

    @JavascriptInterface public boolean listenerEnabled() { return act.listenerEnabled(); }
    @JavascriptInterface public void openListenerSettings() { act.openListenerSettings(); }
    @JavascriptInterface public void webReady() { act.webReady(); }
    @JavascriptInterface public void checkUpdate() { act.autoUpdate(true); }
    @JavascriptInterface public void installUpdate() { act.installUpdate(); }
    @JavascriptInterface public String pendingApk() { return Updater.prefs(act).getString("apkVersion", ""); }
    @JavascriptInterface public double webRun() { return Updater.webRun(act); }

    @JavascriptInterface public void openAppInfo() { act.openAppInfo(); }
    @JavascriptInterface
    public boolean hasScreenLock() {
        android.app.KeyguardManager km = (android.app.KeyguardManager) act.getSystemService(android.content.Context.KEYGUARD_SERVICE);
        return km != null && km.isDeviceSecure();
    }

    @JavascriptInterface public boolean canNotify() { return act.canPostNotifications(); }
    @JavascriptInterface public void askNotify() { act.askPostNotifications(); }

    @JavascriptInterface public String list(double from, double to) { return store.list((long) from, (long) to).toString(); }
    @JavascriptInterface public String pending() { return store.pending().toString(); }

    @JavascriptInterface
    public double add(String json) {
        try { return store.insert(new JSONObject(json)); } catch (Exception e) { return -1; } finally { ComandaWidget.refrescar(act); }
    }

    @JavascriptInterface
    public void update(String json) {
        try { store.update(new JSONObject(json)); } catch (Exception ignored) {}
        ComandaWidget.refrescar(act);
    }

    @JavascriptInterface
    public void setStatus(String idsJson, String status) {
        try { store.setStatus(new JSONArray(idsJson), status); } catch (Exception ignored) {}
        ComandaWidget.refrescar(act);
    }

    @JavascriptInterface public void remove(double id) { store.delete((long) id); ComandaWidget.refrescar(act); }

    @JavascriptInterface public String apps() { return store.apps().toString(); }

    @JavascriptInterface
    public void saveApps(String json) {
        try { store.saveApps(new JSONObject(json)); } catch (Exception ignored) {}
    }

    @JavascriptInterface public String settings() { return store.settings().toString(); }

    @JavascriptInterface
    public void saveSettings(String json) {
        store.saveSettings(json);
        Reminder.schedule(act);
        act.applySecurity();
        ComandaWidget.refrescar(act);
    }

    /** Última cotización guardada (dólar oficial, blue, MEP y USDT). */
    @JavascriptInterface public void tomarFoto(double id, boolean camara) { act.tomarFoto((long) id, camara); }
    @JavascriptInterface public boolean tieneFoto(double id) { return Fotos.tiene(act, (long) id); }
    @JavascriptInterface public String foto(double id) { return Fotos.dataUrl(act, (long) id); }
    @JavascriptInterface public void borrarFoto(double id) { Fotos.borrar(act, (long) id); }

    /** Pestaña que pidió abrir un aviso; se entrega una sola vez. */
    @JavascriptInterface public String irA() { String t = act.irA; act.irA = ""; return t; }

    @JavascriptInterface public String cotiz() { return Cotiz.get(act); }

    /** Pide la cotización nueva; cuando llega, la pantalla se entera por window.__onCotiz. */
    @JavascriptInterface
    public void cotizar(boolean forzar) {
        Cotiz.actualizar(act, forzar, (ok) -> act.js("window.__onCotiz && window.__onCotiz(" + ok + ")"));
    }

    /** Si el teléfono deja, abre el diálogo para fijar el widget en la pantalla de inicio. */
    @JavascriptInterface
    public boolean pinWidget() {
        try {
            android.appwidget.AppWidgetManager m = act.getSystemService(android.appwidget.AppWidgetManager.class);
            if (m == null || !m.isRequestPinAppWidgetSupported()) return false;
            return m.requestPinAppWidget(new android.content.ComponentName(act, ComandaWidget.class), null, null);
        } catch (Exception e) { return false; }
    }

    @JavascriptInterface public void testReminder() { Reminder.show(act); }

    @JavascriptInterface public void toast(String msg) { act.toast(msg); }

    @JavascriptInterface public void wipe() { store.wipe(); ComandaWidget.refrescar(act); }

    @JavascriptInterface public void pickBackup() { act.pickBackup(); }

    /** Prueba el lector con un texto pegado, sin guardar nada. */
    @JavascriptInterface
    public String tryParse(String text) {
        Parser.Result r = Parser.parse(text, true);
        if (r == null) return "null";
        try {
            JSONObject o = new JSONObject();
            o.put("amount", r.amount);
            o.put("currency", r.currency);
            o.put("type", r.type);
            o.put("merchant", r.merchant);
            o.put("category", r.category);
            o.put("doubtful", r.doubtful);
            return o.toString();
        } catch (Exception e) { return "null"; }
    }

    @JavascriptInterface
    public String version() {
        String v = Updater.appVersion(act);
        int web = Updater.webRun(act);
        return web > Updater.appRun(act) ? v + ", pantallas " + web : v;
    }

    @JavascriptInterface
    public String exportBackup() {
        try {
            String day = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date());
            return save("comanda-respaldo-" + day + ".json", "application/json", store.backup());
        } catch (Exception e) { return ""; }
    }

    /** Respaldo cifrado con tu contraseña, con las fotos. Devuelve dónde quedó, o "" si falló. */
    @JavascriptInterface
    public String exportBackupSeguro(String clave) {
        if (clave == null || clave.length() < 6) return "";
        try {
            String day = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date());
            return saveBytes("comanda-respaldo-" + day + ".comanda", "application/octet-stream", Respaldo.crear(act, clave));
        } catch (Exception e) { return ""; }
    }

    /** Abre el respaldo cifrado que elegiste. 1 o más: movimientos cargados; -1: contraseña mal; -2: otro problema. */
    @JavascriptInterface
    public int restoreBackup(String clave) { return act.restaurarPendiente(clave); }

    @JavascriptInterface
    public String exportCsv(String name, String csv) {
        try { return save(name, "text/csv", "\uFEFF" + csv); } catch (Exception e) { return ""; }
    }

    /** Guarda en la carpeta Descargas del teléfono. Devuelve dónde quedó, o "" si falló. */
    private String save(String name, String mime, String content) throws Exception {
        return saveBytes(name, mime, content.getBytes(StandardCharsets.UTF_8));
    }

    private String saveBytes(String name, String mime, byte[] bytes) throws Exception {
        if (Build.VERSION.SDK_INT >= 29) {
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Comanda");
            Uri uri = act.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (uri == null) return "";
            try (OutputStream out = act.getContentResolver().openOutputStream(uri)) {
                out.write(bytes);
            }
            return "Descargas/Comanda/" + name;
        }
        File dir = new File(act.getExternalFilesDir(null), "respaldos");
        //noinspection ResultOfMethodCallIgnored
        dir.mkdirs();
        File f = new File(dir, name);
        try (FileOutputStream out = new FileOutputStream(f)) { out.write(bytes); }
        return f.getAbsolutePath();
    }

}
