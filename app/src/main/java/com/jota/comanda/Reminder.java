package com.jota.comanda;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import org.json.JSONObject;

import java.text.NumberFormat;
import java.util.Calendar;
import java.util.Locale;

/** Aviso de la noche: "tienes N comandas por despachar". También reprograma al reiniciar el teléfono. */
public class Reminder extends BroadcastReceiver {

    static final String CHANNEL = "cierre";
    static final String ACTION = "com.jota.comanda.CIERRE";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        String a = intent == null ? null : intent.getAction();
        if (ACTION.equals(a)) {
            show(ctx);
            showVencimientos(ctx);
        }
        ComandaWidget.refrescar(ctx);
        schedule(ctx); // siempre deja programado el próximo
    }

    static void ensureChannel(Context ctx) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            if (nm.getNotificationChannel(CHANNEL) == null) {
                NotificationChannel ch = new NotificationChannel(CHANNEL, "Cierre del día", NotificationManager.IMPORTANCE_DEFAULT);
                ch.setDescription("Te avisa en la noche cuántos gastos tienes por revisar");
                nm.createNotificationChannel(ch);
            }
        }
    }

    static void show(Context ctx) {
        Store s = Store.get(ctx);
        JSONObject set = s.settings();
        if (!set.optBoolean("reminder", true)) return;
        double[] sum = s.pendingSummary();
        int count = (int) sum[0];
        if (count == 0) return;
        ensureChannel(ctx);
        NumberFormat nf = NumberFormat.getCurrencyInstance(new Locale("es", "AR"));
        nf.setMaximumFractionDigits(0);
        String title = count == 1 ? "Tienes 1 comanda por despachar" : "Tienes " + count + " comandas por despachar";
        String body = "Suman " + nf.format(sum[1]) + " en gastos. Tócame para aprobarlas.";
        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(ctx, 1, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(ctx, CHANNEL) : new Notification.Builder(ctx);
        b.setSmallIcon(R.drawable.ic_notif)
                .setContentTitle(title)
                .setContentText(body)
                .setColor(0xFFD8B46A)
                .setContentIntent(pi)
                .setAutoCancel(true);
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        try { nm.notify(7, b.build()); } catch (SecurityException ignored) {}
    }

    /** Gastos fijos y cuotas sin pagar que vencen dentro de "dias" días (0 = hoy). */
    static java.util.List<Object[]> vencen(Context ctx, int dias) {
        java.util.List<Object[]> out = new java.util.ArrayList<>();
        JSONObject set = Store.get(ctx).settings();
        org.json.JSONArray fs = set.optJSONArray("fijos");
        JSONObject pagos = set.optJSONObject("pagos");
        if (fs == null) return out;
        Calendar hoy = Calendar.getInstance();
        hoy.set(Calendar.HOUR_OF_DAY, 0); hoy.set(Calendar.MINUTE, 0); hoy.set(Calendar.SECOND, 0); hoy.set(Calendar.MILLISECOND, 0);
        for (int mes = 0; mes < 2; mes++) {
            Calendar base = (Calendar) hoy.clone();
            base.set(Calendar.DAY_OF_MONTH, 1);
            base.add(Calendar.MONTH, mes);
            int y = base.get(Calendar.YEAR), m = base.get(Calendar.MONTH);
            String ym = String.format(Locale.ROOT, "%04d-%02d", y, m + 1);
            for (int i = 0; i < fs.length(); i++) {
                JSONObject f = fs.optJSONObject(i);
                if (f == null) continue;
                String desde = f.optString("desde", ym);
                int dy, dm;
                try { dy = Integer.parseInt(desde.substring(0, 4)); dm = Integer.parseInt(desde.substring(5, 7)) - 1; } catch (Exception e) { continue; }
                int idx = (y * 12 + m) - (dy * 12 + dm);
                int cuotas = f.optInt("cuotas", 0);
                if (idx < 0 || (cuotas > 0 && idx >= cuotas)) continue;
                String id = f.optString("id");
                if (pagos != null && pagos.has(id + "|" + ym)) continue;
                Calendar d = (Calendar) base.clone();
                d.set(Calendar.DAY_OF_MONTH, Math.max(1, Math.min(f.optInt("dia", 1), base.getActualMaximum(Calendar.DAY_OF_MONTH))));
                long faltan = Math.round((d.getTimeInMillis() - hoy.getTimeInMillis()) / 86_400_000.0);
                if (faltan > dias || faltan < (mes == 0 ? -3 : 0)) continue;
                String nombre = f.optString("n", "Gasto fijo");
                if (cuotas > 0) nombre += " (cuota " + (idx + 1) + " de " + cuotas + ")";
                out.add(new Object[]{nombre, f.optDouble("monto", 0), (int) faltan});
            }
        }
        java.util.Collections.sort(out, (p, q) -> Integer.compare((int) p[2], (int) q[2]));
        return out;
    }

    static String cuando(int faltan) {
        if (faltan < -1) return "venció hace " + (-faltan) + " días";
        if (faltan == -1) return "venció ayer";
        return faltan == 0 ? "vence hoy" : faltan == 1 ? "vence mañana" : "vence en " + faltan + " días";
    }

    /** Para el widget: el próximo vencimiento de la semana, o "" si no hay. */
    static String proximoVencimiento(Context ctx) {
        try {
            java.util.List<Object[]> v = vencen(ctx, 7);
            if (v.isEmpty()) return "";
            Object[] p = v.get(0);
            return p[0] + " " + cuando((int) p[2]);
        } catch (Exception e) { return ""; }
    }

    static void showVencimientos(Context ctx) {
        JSONObject set = Store.get(ctx).settings();
        if (!set.optBoolean("avisoFijos", true)) return;
        java.util.List<Object[]> v = vencen(ctx, Math.max(0, Math.min(10, set.optInt("avisoDias", 3))));
        if (v.isEmpty()) return;
        ensureChannel(ctx);
        NumberFormat nf = NumberFormat.getCurrencyInstance(new Locale("es", "AR"));
        nf.setMaximumFractionDigits(0);
        Object[] p = v.get(0);
        String title = p[0] + " " + cuando((int) p[2]);
        StringBuilder body = new StringBuilder();
        double total = 0;
        for (Object[] x : v) total += (double) x[1];
        if (v.size() == 1) body.append("Son ").append(nf.format((double) p[1])).append(". Tócame para marcarlo pagado.");
        else body.append("Y ").append(v.size() - 1).append(v.size() == 2 ? " pago más" : " pagos más").append(" en los próximos días. Suman ").append(nf.format(total)).append(".");
        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        open.putExtra("ir", "mes");
        PendingIntent pi = PendingIntent.getActivity(ctx, 4, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(ctx, CHANNEL) : new Notification.Builder(ctx);
        b.setSmallIcon(R.drawable.ic_notif)
                .setContentTitle(title)
                .setContentText(body.toString())
                .setStyle(new Notification.BigTextStyle().bigText(body.toString()))
                .setColor(0xFFD8B46A)
                .setContentIntent(pi)
                .setAutoCancel(true);
        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        try { nm.notify(8, b.build()); } catch (SecurityException ignored) {}
    }

    static void schedule(Context ctx) {
        JSONObject set = Store.get(ctx).settings();
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        Intent i = new Intent(ctx, Reminder.class).setAction(ACTION);
        PendingIntent pi = PendingIntent.getBroadcast(ctx, 2, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        boolean fijos = set.optBoolean("avisoFijos", true) && set.optJSONArray("fijos") != null && set.optJSONArray("fijos").length() > 0;
        if (!set.optBoolean("reminder", true) && !fijos) return;
        String hhmm = set.optString("reminderTime", "22:00");
        int h = 22, m = 0;
        try {
            String[] p = hhmm.split(":");
            h = Integer.parseInt(p[0]);
            m = Integer.parseInt(p[1]);
        } catch (Exception ignored) {}
        Calendar c = Calendar.getInstance();
        c.set(Calendar.HOUR_OF_DAY, h);
        c.set(Calendar.MINUTE, m);
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        if (c.getTimeInMillis() <= System.currentTimeMillis() + 30_000) c.add(Calendar.DAY_OF_MONTH, 1);
        // Ventana de 10 minutos: no necesita permiso de alarmas exactas
        am.setWindow(AlarmManager.RTC_WAKEUP, c.getTimeInMillis(), 10 * 60_000L, pi);
    }
}
