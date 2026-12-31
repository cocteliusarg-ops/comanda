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
        super(c, "comanda.db", null, 4);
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
                "account TEXT NOT NULL DEFAULT ''," +   // efectivo | mp | galicia | ...
                "pair TEXT NOT NULL DEFAULT ''," +      // une las dos patas de un traspaso entre tus cuentas
                "ars REAL NOT NULL DEFAULT 0," +        // equivalente en pesos de un movimiento en USDT o dólares
                "updated INTEGER NOT NULL DEFAULT 0)");
        db.execSQL("CREATE INDEX mov_ts ON mov(ts)");
        db.execSQL("CREATE INDEX mov_status ON mov(status)");
    }

    @Override
    public void onUpgrade(SQLiteDatabase db, int oldV, int newV) {
        if (oldV < 2) db.execSQL("ALTER TABLE mov ADD COLUMN account TEXT NOT NULL DEFAULT ''");
        if (oldV < 3) db.execSQL("ALTER TABLE mov ADD COLUMN pair TEXT NOT NULL DEFAULT ''");
        if (oldV < 4) db.execSQL("ALTER TABLE mov ADD COLUMN ars REAL NOT NULL DEFAULT 0");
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
        long id = getWritableDatabase().insert("mov", null, v);
        if (id > 0 && o.optString("source").length() > 0 && !"manual".equals(o.optString("source"))) pairTransfer(id);
        return id;
    }

    /**
     * Traspaso entre tus cuentas: sale plata de una y entra el mismo monto en otra en pocos minutos.
     * Se unen las dos comandas; no cuentan como gasto ni ingreso, solo mueven el saldo.
     */
    public synchronized void pairTransfer(long id) {
        SQLiteDatabase db = getWritableDatabase();
        Cursor c = db.rawQuery("SELECT ts, amount, type, account, currency FROM mov WHERE id=? AND pair='' AND status='pending'",
                new String[]{String.valueOf(id)});
        long ts; double amount; String type, account, currency;
        try {
            if (!c.moveToFirst()) return;
            ts = c.getLong(0); amount = c.getDouble(1); type = c.getString(2); account = c.getString(3); currency = c.getString(4);
        } finally { c.close(); }
        if (account == null || account.isEmpty()) return;
        String other = "gasto".equals(type) ? "ingreso" : "gasto";
        Cursor d = db.rawQuery("SELECT id FROM mov WHERE id<>? AND type=? AND currency=? AND ABS(amount-?)<0.005 AND ABS(ts-?)<1200000" +
                        " AND account<>'' AND account<>? AND pair='' AND status='pending' AND source<>'manual' ORDER BY ABS(ts-?) LIMIT 1",
                new String[]{String.valueOf(id), other, currency, String.valueOf(amount), String.valueOf(ts), account, String.valueOf(ts)});
        long mate = -1;
        try { if (d.moveToFirst()) mate = d.getLong(0); } finally { d.close(); }
        if (mate < 0) return;
        String key = "t" + Math.min(id, mate);
        ContentValues v = new ContentValues();
        v.put("pair", key);
        v.put("category", "traspaso");
        v.put("updated", System.currentTimeMillis());
        db.update("mov", v, "id IN (?,?)", new String[]{String.valueOf(id), String.valueOf(mate)});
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
        Fotos.borrar(ctx, id);
    }

    public synchronized void wipe() {
        getWritableDatabase().delete("mov", null, null);
        Fotos.borrarTodas(ctx);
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

    /** Gasto de hoy en pesos (sin traspasos ni descartadas) y cuántas comandas entraron hoy. */
    public synchronized double[] todaySummary() {
        java.util.Calendar cal = java.util.Calendar.getInstance();
        cal.set(java.util.Calendar.HOUR_OF_DAY, 0); cal.set(java.util.Calendar.MINUTE, 0);
        cal.set(java.util.Calendar.SECOND, 0); cal.set(java.util.Calendar.MILLISECOND, 0);
        long from = cal.getTimeInMillis();
        Cursor c = getReadableDatabase().rawQuery(
                "SELECT COALESCE(SUM(CASE WHEN currency='ARS' THEN amount WHEN ars>0 THEN ars ELSE 0 END),0), COUNT(*) FROM mov " +
                "WHERE ts>=? AND ts<? AND type='gasto' AND status!='discarded' AND COALESCE(category,'')!='traspaso'",
                new String[]{String.valueOf(from), String.valueOf(from + 86_400_000L)});
        try {
            if (c.moveToFirst()) return new double[]{c.getDouble(0), c.getInt(1)};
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
                if (o.optLong("id", 0) > 0) v.put("id", o.optLong("id")); // así las fotos y los pagos siguen unidos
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
        String[] text = {"currency", "type", "status", "category", "merchant", "note", "source", "app_name", "raw", "nkey", "account", "pair"};
        Iterator<String> keys = o.keys();
        while (keys.hasNext()) {
            String k = keys.next();
            if (k.equals("ts")) v.put("ts", o.optLong("ts"));
            else if (k.equals("amount")) v.put("amount", o.optDouble("amount", 0));
            else if (k.equals("ars")) v.put("ars", o.optDouble("ars", 0));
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
                    o.put("pair", c.getString(c.getColumnIndexOrThrow("pair")));
                    o.put("ars", c.getDouble(c.getColumnIndexOrThrow("ars")));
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
        String hay = Parser.fold(pkg + " " + (e == null ? "" : e.optString("label", "")));
        org.json.JSONArray accs = settings().optJSONArray("accounts");
        if (accs != null) {
            for (int i = 0; i < accs.length(); i++) {
                String id = accs.optJSONObject(i) == null ? "" : accs.optJSONObject(i).optString("id");
                String[] keys = BANK_KEYS.get(id);
                if (keys == null) continue;
                for (String k : keys) if (hay.contains(k)) return id;
            }
        }
        return "";
    }

    /** Palabras para reconocer la app de cada banco o billetera argentina. */
    static final java.util.Map<String, String[]> BANK_KEYS = new java.util.HashMap<>();
    static {
        BANK_KEYS.put("mp", new String[]{"mercadopago", "mercado pago", "mercadolibre", "mercado libre"});
        BANK_KEYS.put("uala", new String[]{"uala", "bancar"});
        BANK_KEYS.put("brubank", new String[]{"brubank"});
        BANK_KEYS.put("naranjax", new String[]{"naranja"});
        BANK_KEYS.put("lemon", new String[]{"lemon"});
        BANK_KEYS.put("personalpay", new String[]{"personalpay", "personal pay"});
        BANK_KEYS.put("prex", new String[]{"prex"});
        BANK_KEYS.put("belo", new String[]{"belo"});
        BANK_KEYS.put("cocos", new String[]{"cocos"});
        BANK_KEYS.put("galicia", new String[]{"galicia"});
        BANK_KEYS.put("santander", new String[]{"santander"});
        BANK_KEYS.put("bbva", new String[]{"bbva", "frances"});
        BANK_KEYS.put("macro", new String[]{"macro"});
        BANK_KEYS.put("nacion", new String[]{"nacion", "bna"});
        BANK_KEYS.put("provincia", new String[]{"provincia", "bapro", "cuenta dni"});
        BANK_KEYS.put("ciudad", new String[]{"bancociudad", "banco ciudad"});
        BANK_KEYS.put("patagonia", new String[]{"patagonia"});
        BANK_KEYS.put("icbc", new String[]{"icbc"});
        BANK_KEYS.put("credicoop", new String[]{"credicoop"});
        BANK_KEYS.put("supervielle", new String[]{"supervielle"});
        BANK_KEYS.put("comafi", new String[]{"comafi"});
        BANK_KEYS.put("hipotecario", new String[]{"hipotecario"});
        BANK_KEYS.put("binance", new String[]{"binance"});
        BANK_KEYS.put("galiciamas", new String[]{"galicia mas", "galiciamas", "hsbc"});
        BANK_KEYS.put("bancor", new String[]{"bancor", "cordoba"});
        BANK_KEYS.put("santafe", new String[]{"bancosantafe", "banco santa fe", "bsf"});
        BANK_KEYS.put("entrerios", new String[]{"entre rios", "bersa"});
        BANK_KEYS.put("bind", new String[]{"bind", "industrial"});
        BANK_KEYS.put("columbia", new String[]{"columbia"});
        BANK_KEYS.put("bpn", new String[]{"bpn", "neuquen"});
        BANK_KEYS.put("chubut", new String[]{"chubut"});
        BANK_KEYS.put("sanjuan", new String[]{"san juan"});
        BANK_KEYS.put("santacruz", new String[]{"santa cruz"});
        BANK_KEYS.put("tdf", new String[]{"tierra del fuego", "bancotdf"});
        BANK_KEYS.put("lapampa", new String[]{"pampa", "blp"});
        BANK_KEYS.put("corrientes", new String[]{"corrientes"});
        BANK_KEYS.put("chaco", new String[]{"chaco"});
        BANK_KEYS.put("formosa", new String[]{"formosa"});
        BANK_KEYS.put("rioja", new String[]{"rioja"});
        BANK_KEYS.put("municipal", new String[]{"municipal"});
        BANK_KEYS.put("delsol", new String[]{"banco del sol", "bancodelsol"});
        BANK_KEYS.put("openbank", new String[]{"openbank"});
        BANK_KEYS.put("wilobank", new String[]{"wilobank"});
        BANK_KEYS.put("reba", new String[]{"reba"});
        BANK_KEYS.put("voii", new String[]{"voii"});
        BANK_KEYS.put("clarope", new String[]{"claro pay", "claropay"});
        BANK_KEYS.put("astropay", new String[]{"astropay"});
        BANK_KEYS.put("ripio", new String[]{"ripio"});
        BANK_KEYS.put("buenbit", new String[]{"buenbit"});
        BANK_KEYS.put("fiwind", new String[]{"fiwind"});
    }

    public synchronized JSONObject settings() {
        try { return new JSONObject(prefs().getString("settings", "{}")); }
        catch (JSONException e) { return new JSONObject(); }
    }

    public synchronized void saveSettings(String json) {
        prefs().edit().putString("settings", json).apply();
    }
}
