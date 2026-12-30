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
        }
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

    static void schedule(Context ctx) {
        JSONObject set = Store.get(ctx).settings();
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        Intent i = new Intent(ctx, Reminder.class).setAction(ACTION);
        PendingIntent pi = PendingIntent.getBroadcast(ctx, 2, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        if (!set.optBoolean("reminder", true)) return;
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
