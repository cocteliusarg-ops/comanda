package com.jota.comanda;

import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.Iterator;

/** Base de datos local. Nada sale del teléfono. */
public final class Store extends SQLiteOpenHelper {

    private static Store instance;

    public static synchronized Store get(Context c) {
        if (instance == null) instance = new Store(c.getApplicationContext());
        return instance;
    }

    private final Context ctx;

    private Store(Context c) {
        super(c, "comanda.db", null, 2);
        ctx = c;
    }

    @Override
    public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE mov (" +
                "id INTEGER PRIMARY KEY AUTOINCREMENT," +
                "ts INTEGER NOT NULL," +           // momento del pago (ms)
                "amount REAL NOT NULL," +
                "currency TEXT NOT NULL DEFAULT 'ARS'," +
                "type TEXT NOT NULL DEFAULT 'gasto'," +   // gasto | ingreso
                "status TEXT NOT NULL DEFAULT 'pending'," + // pending | approved | discarded
                "category TEXT NOT NULL DEFAULT 'otros'," +
                "merchant TEXT NOT NULL DEFAULT ''," +
                "note TEXT NOT NULL DEFAULT ''," +
                "source TEXT NOT NULL DEFAULT 'manual'," + // paquete de la app o 'manual'
                "app_name TEXT NOT NULL DEFAULT ''," +
                "raw TEXT NOT NULL DEFAULT ''," +
                "doubtful INTEGER NOT NULL DEFAULT 0," +
                "nkey TEXT NOT NULL DEFAULT ''," +
                "account TEXT NOT NULL DEFAULT ''," +   // efectivo | mp | banco | ...
                "updated INTEGER NOT NULL DEFAULT 0)");
        db.execSQL("CREATE INDEX mov_ts ON mov(ts)");
        db.execSQL("CREATE INDEX mov_status ON mov(status)");
    }

    @Override
    public void onUpgrade(SQLiteDatabase db, int oldV, int newV) {
        if (oldV < 2) db.execSQL("ALTER TABLE mov ADD COLUMN account TEXT NOT NULL DEFAULT ''");
    }

    public SharedPreferences prefs() {
        return ctx.getSharedPreferences("comanda", Context.MODE_PRIVATE);
    }

    // ---------- movimientos ----------

    /** Evita duplicados: la misma app, el mismo monto y tipo en menos de 3 minutos. */
    public synchronized boolean isDuplicate(String source, double amount, String type, long ts, String nkey, String raw) {
        // Mercado Pago y Mercado Libre suelen avisar la misma compra: se cuentan como una
        boolean mercado = source.startsWith("com.mercadopago") || source.startsWith("com.mercadolibre");
        String srcCond = mercado ? "(source LIKE 'com.mercadopago%' OR source LIKE 'com.mercadolibre%')" : "source=?";
        String[] args = mercado
                ? new String[]{type, String.valueOf(amount), String.valueOf(ts)}
                : new String[]{source, type, String.valueOf(amount), String.valueOf(ts)};
        Cursor c = getReadableDatabase().rawQuery(
                "SELECT COUNT(*) FROM mov WHERE " + srcCond + " AND type=? AND ABS(amount-?)<0.005 AND ABS(ts-?)<" + (mercado ? 600000 : 180000),
                args);
        try {
            if (c.moveToFirst() && c.getInt(0) > 0) return true;
        } finally { c.close(); }
        if (raw != null && !raw.isEmpty()) {
            Cursor d = getReadableDatabase().rawQuery(
                    "SELECT COUNT(*) FROM mov WHERE nkey=? AND ABS(amount-?)<0.005 AND ABS(ts-?)<86400000",
                    new String[]{nkey, String.valueOf(amount), String.valueOf(ts)});
            try {
                return d.moveToFirst() && d.getInt(0) > 0;
            } finally { d.close(); }
        }
        return false;
    }

    public synchronized long insert(JSONObject o) {
        ContentValues v = toValues(o, true);
        v.put("updated", System.currentTimeMillis());
        return getWritableDatabase().insert("mov", null, v);
    }

    public synchronized void update(JSONObject o) {
        long id = o.optLong("id", -1);
        if (id < 0) return;
        ContentValues v = toValues(o, false);
        v.put("updated", System.currentTimeMillis());
        getWritableDatabase().update("mov", v, "id=?", new String[]{String.valueOf(id)});
    }

    public synchronized void setStatus(JSONArray ids, String status) {
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            ContentValues v = new ContentValues();
            v.put("status", status);
            v.put("updated", System.currentTimeMillis());
            for (int i = 0; i < ids.length(); i++) {
                db.update("mov", v, "id=?", new String[]{String.valueOf(ids.optLong(i))});
            }
            db.setTransactionSuccessful();
        } finally { db.endTransaction(); }
    }

    public synchronized void delete(long id) {
        getWritableDatabase().delete("mov", "id=?", new String[]{String.valueOf(id)});
    }

    public synchronized void wipe() {
        getWritableDatabase().delete("mov", null, null);
    }

    public synchronized JSONArray list(long from, long to) {
        Cursor c = getReadableDatabase().rawQuery(
                "SELECT * FROM mov WHERE ts>=? AND ts<? ORDER BY ts DESC",
                new String[]{String.valueOf(from), String.valueOf(to)});
        return rows(c);
    }

    public synchronized JSONArray pending() {
        Cursor c = getReadableDatabase().rawQuery(
                "SELECT * FROM mov WHERE status='pending' ORDER BY ts DESC", null);
        return rows(c);
    }

    public synchronized double[] pendingSummary() {
        Cursor c = getReadableDatabase().rawQuery(
                "SELECT COUNT(*), COALESCE(SUM(CASE WHEN type='gasto' AND currency='ARS' THEN amount ELSE 0 END),0) FROM mov WHERE status='pending'",
                null);
        try {
            if (c.moveToFirst()) return new double[]{c.getInt(0), c.getDouble(1)};
        } finally { c.close(); }
        return new double[]{0, 0};
    }

    public synchronized JSONArray all() {
        return rows(getReadableDatabase().rawQuery("SELECT * FROM mov ORDER BY ts ASC", null));
    }

    /** Respaldo completo: movimientos y ajustes. */
    public synchronized String backup() throws JSONException {
        JSONObject b = new JSONObject();
        b.put("app", "comanda");
        b.put("version", 1);
        b.put("created", System.currentTimeMillis());
        b.put("movements", all());
        b.put("settings", new JSONObject(prefs().getString("settings", "{}")));
        b.put("apps", new JSONObject(prefs().getString("apps", "{}")));
        return b.toString();
    }

    /** Devuelve cuántos movimientos se agregaron. Reemplaza todo lo que había. */
    public synchronized int restore(String json) throws JSONException {
        JSONObject b = new JSONObject(json);
        if (!"comanda".equals(b.optString("app"))) throw new JSONException("No es un respaldo de Comanda");
        JSONArray m = b.getJSONArray("movements");
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        int n = 0;
        try {
            db.delete("mov", null, null);
            for (int i = 0; i < m.length(); i++) {
                JSONObject o = m.getJSONObject(i);
                ContentValues v = toValues(o, true);
                v.put("updated", o.optLong("updated", System.currentTimeMillis()));
                db.insert("mov", null, v);
                n++;
            }
            db.setTransactionSuccessful();
        } finally { db.endTransaction(); }
        SharedPreferences.Editor e = prefs().edit();
        if (b.has("settings")) e.putString("settings", b.getJSONObject("settings").toString());
        if (b.has("apps")) e.putString("apps", b.getJSONObject("apps").toString());
        e.apply();
        return n;
    }

    private static ContentValues toValues(JSONObject o, boolean full) {
        ContentValues v = new ContentValues();
        String[] text = {"currency", "type", "status", "category", "merchant", "note", "source", "app_name", "raw", "nkey", "account"};
        Iterator<String> keys = o.keys();
        while (keys.hasNext()) {
            String k = keys.next();
            if (k.equals("ts")) v.put("ts", o.optLong("ts"));
            else if (k.equals("amount")) v.put("amount", o.optDouble("amount", 0));
            else if (k.equals("doubtful")) v.put("doubtful", o.optBoolean("doubtful") ? 1 : 0);
            else if (k.equals("raw") || k.equals("note")) v.put(k, Vault.seal(o.optString(k, "")));
            else for (String t : text) if (t.equals(k)) v.put(k, o.optString(k, ""));
        }
        if (full && !v.containsKey("ts")) v.put("ts", System.currentTimeMillis());
        if (full && !v.containsKey("amount")) v.put("amount", 0);
        return v;
    }

    private static JSONArray rows(Cursor c) {
        JSONArray a = new JSONArray();
        try {
            while (c.moveToNext()) {
                JSONObject o = new JSONObject();
                try {
                    o.put("id", c.getLong(c.getColumnIndexOrThrow("id")));
                    o.put("ts", c.getLong(c.getColumnIndexOrThrow("ts")));
                    o.put("amount", c.getDouble(c.getColumnIndexOrThrow("amount")));
                    o.put("currency", c.getString(c.getColumnIndexOrThrow("currency")));
                    o.put("type", c.getString(c.getColumnIndexOrThrow("type")));
                    o.put("status", c.getString(c.getColumnIndexOrThrow("status")));
                    o.put("category", c.getString(c.getColumnIndexOrThrow("category")));
                    o.put("merchant", c.getString(c.getColumnIndexOrThrow("merchant")));
                    o.put("note", Vault.open(c.getString(c.getColumnIndexOrThrow("note"))));
                    o.put("source", c.getString(c.getColumnIndexOrThrow("source")));
                    o.put("app_name", c.getString(c.getColumnIndexOrThrow("app_name")));
                    o.put("raw", Vault.open(c.getString(c.getColumnIndexOrThrow("raw"))));
                    o.put("account", c.getString(c.getColumnIndexOrThrow("account")));
                    o.put("doubtful", c.getInt(c.getColumnIndexOrThrow("doubtful")) == 1);
                    o.put("updated", c.getLong(c.getColumnIndexOrThrow("updated")));
                } catch (JSONException ignored) {}
                a.put(o);
            }
        } finally { c.close(); }
        return a;
    }

    // ---------- apps que mandan avisos con monto ----------

    /** {"paquete": {"label": "...", "enabled": true, "financial": true, "count": 3}} */
    public synchronized JSONObject apps() {
        try { return new JSONObject(prefs().getString("apps", "{}")); }
        catch (JSONException e) { return new JSONObject(); }
    }

    public synchronized void saveApps(JSONObject a) {
        prefs().edit().putString("apps", a.toString()).apply();
    }

    /** Registra la app y dice si está activada para leer. */
    public synchronized boolean noteApp(String pkg, String label, boolean financial) {
        JSONObject a = apps();
        JSONObject e = a.optJSONObject(pkg);
        try {
            if (e == null) {
                e = new JSONObject();
                e.put("enabled", financial);
                e.put("financial", financial);
                e.put("count", 0);
            }
            e.put("label", label);
            e.put("count", e.optInt("count") + 1);
            e.put("last", System.currentTimeMillis());
            a.put(pkg, e);
        } catch (JSONException ignored) {}
        saveApps(a);
        return e.optBoolean("enabled", financial);
    }

    /** Cuenta a la que va cada app: la que elegiste en Apps, o una por defecto. */
    public synchronized String accountFor(String pkg) {
        JSONObject e = apps().optJSONObject(pkg);
        String chosen = e == null ? "" : e.optString("account", "");
        if (!chosen.isEmpty()) return chosen;
        if (pkg.startsWith("com.mercadopago") || pkg.startsWith("com.mercadolibre")) return "mp";
        return "banco";
    }

    public synchronized JSONObject settings() {
        try { return new JSONObject(prefs().getString("settings", "{}")); }
        catch (JSONException e) { return new JSONObject(); }
    }

    public synchronized void saveSettings(String json) {
        prefs().edit().putString("settings", json).apply();
    }
}
