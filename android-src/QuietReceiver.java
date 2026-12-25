package com.mozakker.app;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioManager;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONException;

/** يضع الهاتف على الاهتزاز أو الصامت وقت الصلاة ثم يرجعه كما كان. لا يعمل إلا إذا فتحه المستخدم. */
public class QuietReceiver extends BroadcastReceiver {
    static final String PREFS = "mozakker_quiet";
    private static final String STEP = "com.mozakker.app.QUIET_STEP";

    @Override
    public void onReceive(Context context, Intent intent) {
        step(context);
    }

    /** هل نحن داخل فترة صمت الآن (1 أو 0)، ومتى التغيير القادم (0 إن لم يبق شيء). */
    static long[] plan(long[][] windows, long now) {
        long inside = 0, next = 0;
        for (long[] w : windows) {
            if (w[0] <= now && now < w[1]) inside = 1;
            for (long edge : w) if (edge > now && (next == 0 || edge < next)) next = edge;
        }
        return new long[] { inside, next };
    }

    private static long[][] read(SharedPreferences prefs) {
        if ("off".equals(prefs.getString("mode", "off"))) return new long[0][];
        try {
            JSONArray list = new JSONArray(prefs.getString("windows", "[]"));
            long[][] out = new long[list.length()][];
            for (int i = 0; i < out.length; i++) out[i] = new long[] { list.getJSONArray(i).getLong(0), list.getJSONArray(i).getLong(1) };
            return out;
        } catch (JSONException e) {
            return new long[0][];
        }
    }

    static boolean allowed(Context context) {
        NotificationManager m = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        return Build.VERSION.SDK_INT < 23 || (m != null && m.isNotificationPolicyAccessGranted());
    }

    static void step(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        AudioManager audio = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
        long[] now = plan(read(prefs), System.currentTimeMillis());
        int held = prefs.getInt("held", -1);
        try {
            if (audio != null && now[0] == 1 && held < 0 && audio.getRingerMode() == AudioManager.RINGER_MODE_NORMAL) {
                audio.setRingerMode("silent".equals(prefs.getString("mode", "off")) && allowed(context) ? AudioManager.RINGER_MODE_SILENT : AudioManager.RINGER_MODE_VIBRATE);
                // بعض الأجهزة بلا اهتزاز فتصبح صامتة، فنحفظ الوضع الذي حدث فعلًا
                int mode = audio.getRingerMode();
                if (mode != AudioManager.RINGER_MODE_NORMAL) prefs.edit().putInt("held", mode).apply();
            } else if (audio != null && now[0] == 0 && held >= 0) {
                // لو غيّر المستخدم الصوت بنفسه أثناء الصلاة نتركه كما اختار
                if (audio.getRingerMode() == held) audio.setRingerMode(AudioManager.RINGER_MODE_NORMAL);
                prefs.edit().remove("held").apply();
            }
        } catch (SecurityException e) {
            android.util.Log.w("MozakkerQuiet", "ringer mode not allowed", e);
        }
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        PendingIntent p = PendingIntent.getBroadcast(context, 21, new Intent(context, QuietReceiver.class).setAction(STEP), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (alarms == null) return;
        alarms.cancel(p);
        if (now[1] == 0) return;
        if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, now[1] + 500, p);
        else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, now[1] + 500, p);
    }
}
