package com.jota.comanda;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

import java.text.NumberFormat;
import java.util.Locale;

/** Widget de la pantalla de inicio: gasto de hoy y comandas por despachar. Tocarlo abre Comanda. */
public class ComandaWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, vista(ctx));
    }

    static void refrescar(Context ctx) {
        try {
            AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
            int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, ComandaWidget.class));
            if (ids == null || ids.length == 0) return;
            RemoteViews v = vista(ctx);
            for (int id : ids) mgr.updateAppWidget(id, v);
        } catch (Exception ignored) {}
    }

    static RemoteViews vista(Context ctx) {
        Store s = Store.get(ctx);
        double[] hoy = s.todaySummary();
        double[] pend = s.pendingSummary();
        NumberFormat nf = NumberFormat.getCurrencyInstance(new Locale("es", "AR"));
        nf.setMaximumFractionDigits(0);
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget);
        v.setTextViewText(R.id.w_monto, nf.format(hoy[0]));
        int n = (int) pend[0];
        v.setTextViewText(R.id.w_pend, n == 0 ? "Nada por despachar" : n == 1 ? "1 comanda por despachar" : n + " comandas por despachar");
        String vence = Reminder.proximoVencimiento(ctx);
        v.setTextViewText(R.id.w_vence, vence);
        v.setViewVisibility(R.id.w_vence, vence.isEmpty() ? android.view.View.GONE : android.view.View.VISIBLE);
        Intent open = new Intent(ctx, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(ctx, 3, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        v.setOnClickPendingIntent(R.id.w_raiz, pi);
        return v;
    }
}
