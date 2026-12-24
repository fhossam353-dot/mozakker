package com.mozakker.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** يستقبل المواقيت المحسوبة في التطبيق ويحدّث بها الويدجت. */
@CapacitorPlugin(name = "MozakkerWidget")
public class WidgetPlugin extends Plugin {
    @PluginMethod
    public void update(PluginCall call) {
        getContext().getSharedPreferences(PrayerWidget.PREFS, Context.MODE_PRIVATE).edit()
            .putString("days", call.getString("days", "[]"))
            .putString("countdown", call.getString("countdown", "off"))
            .putString("color", call.getString("color", "#0877A8"))
            .apply();
        PrayerWidget.refreshAll(getContext());
        call.resolve();
    }

    /** يطلب من شاشة الهاتف إضافة الويدجت مباشرة إن كانت تدعم ذلك. */
    @PluginMethod
    public void pin(PluginCall call) {
        boolean ok = false;
        if (Build.VERSION.SDK_INT >= 26) {
            AppWidgetManager m = AppWidgetManager.getInstance(getContext());
            Class<?> type = "small".equals(call.getString("size")) ? PrayerWidgetSmall.class : PrayerWidget.class;
            ok = m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(getContext(), type), null, null);
        }
        JSObject result = new JSObject();
        result.put("asked", ok);
        call.resolve(result);
    }
}
