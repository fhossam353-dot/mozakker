package com.mozakker.app;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import androidx.core.app.NotificationCompat;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** ويدجت الصلاة القادمة، وعدّاد الأذان في شريط الإشعارات. المواقيت تأتي جاهزة من التطبيق لأيام قادمة، والويدجت يختار منها فقط. */
public class PrayerWidget extends AppWidgetProvider {
    static final String PREFS = "mozakker_widget";
    private static final String REFRESH = "com.mozakker.app.WIDGET_REFRESH";
    private static final int[] CELLS = { R.id.p0, R.id.p1, R.id.p2, R.id.p3, R.id.p4 };

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        refreshAll(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        String action = intent.getAction();
        if (REFRESH.equals(action) || Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action) || Intent.ACTION_TIME_CHANGED.equals(action) || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) refreshAll(context);
    }

    static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;
        int[] big = manager.getAppWidgetIds(new ComponentName(context, PrayerWidget.class));
        int[] small = manager.getAppWidgetIds(new ComponentName(context, PrayerWidgetSmall.class));
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String countdown = prefs.getString("countdown", "off");
        if ("off".equals(countdown)) cancelCountdown(context);
        if (big.length + small.length == 0 && "off".equals(countdown)) return;

        long now = System.currentTimeMillis();
        JSONObject day = null;
        int next = -1;
        try {
            JSONArray days = new JSONArray(prefs.getString("days", "[]"));
            for (int d = 0; d < days.length() && next < 0; d++) {
                JSONArray times = days.getJSONObject(d).getJSONArray("times");
                for (int i = 0; i < times.length() && next < 0; i++) {
                    if (times.getJSONObject(i).getLong("at") > now) { day = days.getJSONObject(d); next = i; }
                }
            }
            int color = Color.parseColor(prefs.getString("color", "#0877A8"));
            if (big.length > 0) manager.updateAppWidget(big, render(context, R.layout.widget_prayer, day, next, color, now));
            if (small.length > 0) manager.updateAppWidget(small, render(context, R.layout.widget_prayer_small, day, next, color, now));
            if (!"off".equals(countdown)) {
                if (day == null) cancelCountdown(context);
                else showCountdown(context, day, next, color, now, "fixed".equals(countdown));
            }
            if (day != null) wakeAt(context, day.getJSONArray("times").getJSONObject(next).getLong("at") + 1000);
        } catch (JSONException | IllegalArgumentException e) {
            android.util.Log.w("MozakkerWidget", "bad widget data", e);
        }
    }

    private static RemoteViews render(Context context, int layout, JSONObject day, int next, int color, long now) throws JSONException {
        RemoteViews v = new RemoteViews(context.getPackageName(), layout);
        v.setInt(R.id.bg, "setColorFilter", color);
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        v.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        boolean full = layout == R.layout.widget_prayer;
        if (day == null) {
            v.setTextViewText(R.id.label, "مذكر");
            v.setTextViewText(R.id.name, "افتح التطبيق");
            v.setViewVisibility(R.id.left, View.GONE);
            if (full) v.setViewVisibility(R.id.times, View.GONE);
            return v;
        }
        JSONArray times = day.getJSONArray("times");
        JSONObject n = times.getJSONObject(next);
        v.setTextViewText(R.id.label, full ? day.getString("label") : "الصلاة القادمة");
        v.setTextViewText(R.id.name, n.getString("name") + " " + n.getString("clock"));
        if (Build.VERSION.SDK_INT >= 24) {
            v.setViewVisibility(R.id.left, View.VISIBLE);
            v.setChronometerCountDown(R.id.left, true);
            v.setChronometer(R.id.left, SystemClock.elapsedRealtime() + n.getLong("at") - now, null, true);
        } else {
            v.setViewVisibility(R.id.left, View.GONE);
        }
        if (full) {
            v.setViewVisibility(R.id.times, View.VISIBLE);
            for (int i = 0; i < CELLS.length && i < times.length(); i++) {
                JSONObject t = times.getJSONObject(i);
                v.setTextViewText(CELLS[i], t.getString("name") + "\n" + t.getString("clock"));
                v.setInt(CELLS[i], "setBackgroundResource", i == next ? R.drawable.widget_on : 0);
            }
        }
        return v;
    }

    private static final String CHANNEL = "countdown";
    private static final int COUNTDOWN_ID = 7001;

    private static NotificationManager notifications(Context context) {
        return (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
    }

    static void cancelCountdown(Context context) {
        notifications(context).cancel(COUNTDOWN_ID);
    }

    /** إشعار صامت يعدّ تنازليًا حتى الأذان. الثابت يعود إن مُسح، والعادي يغيب حتى الصلاة التالية. */
    private static void showCountdown(Context context, JSONObject day, int next, int color, long now, boolean fixed) throws JSONException {
        if (Build.VERSION.SDK_INT < 24) return;
        NotificationManager manager = notifications(context);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "الباقي على الأذان", NotificationManager.IMPORTANCE_LOW);
            channel.setShowBadge(false);
            manager.createNotificationChannel(channel);
        }
        JSONArray times = day.getJSONArray("times");
        JSONObject n = times.getJSONObject(next);
        long at = n.getLong("at");
        Intent open = new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        NotificationCompat.Builder b = new NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_mozakker)
            .setColor(color)
            .setContentTitle("باقي على " + n.getString("name"))
            .setContentText("الأذان " + n.getString("clock"))
            .setCustomContentView(countdownView(context, R.layout.countdown_small, times, next, color, now))
            .setCustomBigContentView(countdownView(context, R.layout.countdown_big, times, next, color, now))
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setContentIntent(PendingIntent.getActivity(context, 2, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE))
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_STATUS)
            .setShowWhen(false)
            .setSilent(true)
            .setOnlyAlertOnce(true)
            .setTimeoutAfter(at - now + 15 * 60000L)
            .setOngoing(fixed);
        if (fixed) b.setDeleteIntent(refreshIntent(context, 3));
        manager.notify(COUNTDOWN_ID, b.build());
    }

    private static RemoteViews countdownView(Context context, int layout, JSONArray times, int next, int color, long now) throws JSONException {
        RemoteViews v = new RemoteViews(context.getPackageName(), layout);
        JSONObject n = times.getJSONObject(next);
        v.setTextViewText(R.id.name, "باقي على " + n.getString("name") + " " + n.getString("clock"));
        v.setChronometerCountDown(R.id.left, true);
        v.setChronometer(R.id.left, SystemClock.elapsedRealtime() + n.getLong("at") - now, null, true);
        if (layout == R.layout.countdown_big) {
            for (int i = 0; i < CELLS.length && i < times.length(); i++) {
                JSONObject t = times.getJSONObject(i);
                v.setTextViewText(CELLS[i], t.getString("name") + "\n" + t.getString("clock"));
                if (i == next) {
                    v.setInt(CELLS[i], "setBackgroundResource", R.drawable.countdown_on);
                    v.setTextColor(CELLS[i], Color.WHITE);
                }
            }
        }
        return v;
    }

    private static PendingIntent refreshIntent(Context context, int code) {
        return PendingIntent.getBroadcast(context, code, new Intent(context, PrayerWidget.class).setAction(REFRESH), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void wakeAt(Context context, long at) {
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        PendingIntent p = refreshIntent(context, 1);
        if (alarms == null) return;
        if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
        else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
    }
}
