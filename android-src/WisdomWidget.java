package com.mozakker.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.os.Bundle;
import android.text.Layout;
import android.text.StaticLayout;
import android.text.TextDirectionHeuristics;
import android.text.TextPaint;
import android.view.View;
import android.widget.RemoteViews;
import androidx.core.content.res.ResourcesCompat;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** ويدجت آية أو ذكر لكل يوم. النصوص تأتي جاهزة من التطبيق لثلاثين يومًا. */
public class WisdomWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        PrayerWidget.refreshAll(context);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        refresh(context);
    }

    static int count(Context context, AppWidgetManager manager) {
        return manager.getAppWidgetIds(new ComponentName(context, WisdomWidget.class)).length;
    }

    /** الآية بخط المصحف. شاشة الهاتف لا تقبل خطًا خاصًا في النص، فتُرسم صورة بأكبر مقاس يناسب المكان. */
    private static Bitmap draw(Context context, String text, int widthDp, int heightDp) {
        float d = context.getResources().getDisplayMetrics().density;
        int w = Math.min(1100, Math.round(widthDp * d)), h = Math.min(700, Math.round(heightDp * d));
        if (w < 40 || h < 20) return null;
        TextPaint paint = new TextPaint(Paint.ANTI_ALIAS_FLAG);
        paint.setColor(Color.WHITE);
        paint.setTypeface(ResourcesCompat.getFont(context, R.font.amiri_quran));
        StaticLayout layout = null;
        for (float size = 30; size >= 13; size -= 1) {
            paint.setTextSize(size * d);
            layout = StaticLayout.Builder.obtain(text, 0, text.length(), paint, w).setAlignment(Layout.Alignment.ALIGN_CENTER)
                .setTextDirection(TextDirectionHeuristics.RTL).setIncludePad(true).build();
            if (layout.getHeight() <= h) break;
        }
        if (layout == null || layout.getHeight() > h) return null;
        Bitmap image = Bitmap.createBitmap(w, layout.getHeight(), Bitmap.Config.ARGB_8888);
        layout.draw(new Canvas(image));
        return image;
    }

    static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, WisdomWidget.class));
        if (ids.length == 0) return;
        SharedPreferences prefs = context.getSharedPreferences(PrayerWidget.PREFS, Context.MODE_PRIVATE);
        String text = "افتح مذكر لتظهر آية اليوم", source = "مذكر", sky = "night";
        int color = Color.parseColor("#0877A8");
        try {
            color = Color.parseColor(prefs.getString("color", "#0877A8"));
            JSONArray days = new JSONArray(prefs.getString("wisdom", "[]"));
            long now = System.currentTimeMillis();
            sky = PrayerWidget.skyNow(new JSONArray(prefs.getString("days", "[]")), now);
            for (int i = 0; i < days.length(); i++) {
                JSONObject d = days.getJSONObject(i);
                if (i > 0 && d.getLong("at") > now) break;
                text = d.getString("text");
                source = d.getString("source");
            }
        } catch (JSONException | IllegalArgumentException e) {
            android.util.Log.w("MozakkerWidget", "bad wisdom data", e);
        }
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        for (int id : ids) {
            RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.widget_wisdom);
            int height = PrayerWidget.height(manager, id), width = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
            boolean mosque = height >= 150;
            PrayerWidget.paintSky(v, sky, color);
            v.setViewVisibility(R.id.mosque, mosque ? View.VISIBLE : View.GONE);
            v.setTextViewText(R.id.name, text);
            v.setTextViewText(R.id.label, source);
            Bitmap verse = null;
            try {
                // المتبقي بعد الأرض (24) والمصدر (22) والهامش (6) والمسجد (53)
                verse = draw(context, text, (width > 0 ? width : 250) - 28, height - 52 - (mosque ? 53 : 0));
            } catch (RuntimeException e) {
                android.util.Log.w("MozakkerWidget", "verse font", e);
            }
            if (verse != null) {
                v.setImageViewBitmap(R.id.verse, verse);
                v.setContentDescription(R.id.verse, text);
            }
            v.setViewVisibility(R.id.verse, verse != null ? View.VISIBLE : View.GONE);
            v.setViewVisibility(R.id.name, verse != null ? View.GONE : View.VISIBLE);
            v.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            manager.updateAppWidget(id, v);
        }
    }
}
