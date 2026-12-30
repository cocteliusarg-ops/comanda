package com.jota.comanda;

import android.app.Notification;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import org.json.JSONObject;

/** Escucha las notificaciones y anota los pagos con monto como comandas pendientes. */
public class GastoListener extends NotificationListenerService {

    @Override
    public void onListenerDisconnected() {
        // Si el sistema nos suelta (ahorro de batería), pedimos volver
        if (android.os.Build.VERSION.SDK_INT >= 24) {
            requestRebind(new android.content.ComponentName(this, GastoListener.class));
        }
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        try {
            handle(sbn);
        } catch (Throwable ignored) {
            // nunca dejar que un aviso raro tumbe el servicio
        }
    }

    private void handle(StatusBarNotification sbn) throws Exception {
        if (sbn == null) return;
        String pkg = sbn.getPackageName();
        if (pkg == null || pkg.equals(getPackageName()) || pkg.equals("android") || pkg.equals("com.android.systemui")) return;
        Notification n = sbn.getNotification();
        if (n == null) return;
        if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
        if ((n.flags & Notification.FLAG_ONGOING_EVENT) != 0) return;

        String text = extractText(n);
        if (text.trim().isEmpty()) return;

        String label = appLabel(pkg, n);
        boolean financial = Parser.looksFinancial(pkg, label);

        // Primero: ¿es un aviso con monto que valga la pena anotar?
        Parser.Result probe = Parser.parse(text, true);
        if (probe == null) return;

        Store store = Store.get(this);
        boolean enabled = store.noteApp(pkg, label, financial);
        boolean readAll = store.settings().optBoolean("readAll", false);
        if (!enabled && !readAll) return;

        Parser.Result r = Parser.parse(text, financial || enabled);
        if (r == null) return;

        long ts = sbn.getPostTime() > 0 ? sbn.getPostTime() : System.currentTimeMillis();
        String nkey = sbn.getKey() == null ? "" : sbn.getKey();
        if (store.isDuplicate(pkg, r.amount, r.type, ts, nkey, text)) return;

        JSONObject o = new JSONObject();
        o.put("ts", ts);
        o.put("amount", r.amount);
        o.put("currency", r.currency);
        o.put("type", r.type);
        o.put("status", "pending");
        // Si ya corregiste la categoría de este comercio, uso la tuya
        String cat = r.category;
        org.json.JSONObject reglas = store.settings().optJSONObject("reglas");
        String clave = Parser.fold(r.merchant == null ? "" : r.merchant).trim();
        if (reglas != null && !clave.isEmpty() && reglas.optString(clave, "").matches("[a-z]{2,20}")) cat = reglas.optString(clave);
        o.put("category", cat);
        o.put("merchant", r.merchant);
        o.put("source", pkg);
        o.put("app_name", label);
        o.put("raw", text.length() > 400 ? text.substring(0, 400) : text);
        o.put("doubtful", r.doubtful);
        o.put("nkey", nkey);
        o.put("account", store.accountFor(pkg));
        store.insert(o);
        MainActivity.notifyChanged();
        ComandaWidget.refrescar(this);
    }

    static String extractText(Notification n) {
        Bundle e = n.extras;
        StringBuilder sb = new StringBuilder();
        if (e != null) {
            append(sb, e.getCharSequence(Notification.EXTRA_TITLE));
            append(sb, e.getCharSequence(Notification.EXTRA_TITLE_BIG));
            CharSequence big = e.getCharSequence(Notification.EXTRA_BIG_TEXT);
            CharSequence txt = e.getCharSequence(Notification.EXTRA_TEXT);
            if (big != null && big.length() > 0) append(sb, big); else append(sb, txt);
            CharSequence[] lines = e.getCharSequenceArray(Notification.EXTRA_TEXT_LINES);
            if (lines != null) for (CharSequence l : lines) append(sb, l);
            append(sb, e.getCharSequence(Notification.EXTRA_SUB_TEXT));
        }
        if (sb.length() == 0 && n.tickerText != null) append(sb, n.tickerText);
        return sb.toString();
    }

    private static void append(StringBuilder sb, CharSequence cs) {
        if (cs == null) return;
        String s = cs.toString().trim();
        if (s.isEmpty()) return;
        if (sb.indexOf(s) >= 0) return;
        if (sb.length() > 0) sb.append(". ");
        sb.append(s);
    }

    private String appLabel(String pkg, Notification n) {
        PackageManager pm = getPackageManager();
        try {
            // Android guarda la ficha de la app dentro del aviso; sirve aunque no veamos el paquete
            Object info = n.extras == null ? null : n.extras.get("android.appInfo");
            if (info instanceof ApplicationInfo) {
                CharSequence l = pm.getApplicationLabel((ApplicationInfo) info);
                if (l != null && l.length() > 0) return l.toString();
            }
        } catch (Exception ignored) {}
        try {
            ApplicationInfo ai = pm.getApplicationInfo(pkg, 0);
            CharSequence l = pm.getApplicationLabel(ai);
            return l == null ? pkg : l.toString();
        } catch (Exception e) {
            return pkg;
        }
    }
}
