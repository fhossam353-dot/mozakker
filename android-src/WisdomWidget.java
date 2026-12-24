package com.mozakker.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** ويدجت آية أو ذكر لكل يوم. النصوص تأتي جاهزة من التطبيق لثلاثين يومًا. */
public class WisdomWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        refresh(context);
    }

    static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, WisdomWidget.class));
        if (ids.length == 0) return;
        SharedPreferences prefs = context.getSharedPreferences(PrayerWidget.PREFS, Context.MODE_PRIVATE);
        RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.widget_wisdom);
        String text = "افتح مذكر لتظهر آية اليوم", source = "مذكر";
        int color = Color.parseColor("#0877A8");
        try {
            color = Color.parseColor(prefs.getString("color", "#0877A8"));
            JSONArray days = new JSONArray(prefs.getString("wisdom", "[]"));
            long now = System.currentTimeMillis();
            for (int i = 0; i < days.length(); i++) {
                JSONObject d = days.getJSONObject(i);
                if (i > 0 && d.getLong("at") > now) break;
                text = d.getString("text");
                source = d.getString("source");
            }
        } catch (JSONException | IllegalArgumentException e) {
            android.util.Log.w("MozakkerWidget", "bad wisdom data", e);
        }
        v.setInt(R.id.bg, "setColorFilter", color);
        v.setTextViewText(R.id.name, text);
        v.setTextViewText(R.id.label, source);
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        v.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        manager.updateAppWidget(ids, v);
    }
}
