package com.mozakker.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.hardware.GeomagneticField;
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
            .putString("texts", call.getString("texts", "{}"))
            .putString("wisdom", call.getString("wisdom", "[]"))
            .apply();
        PrayerWidget.refreshAll(getContext());
        WisdomWidget.refresh(getContext());
        call.resolve();
    }

    /** الفرق بين الشمال المغناطيسي الذي تقرؤه البوصلة والشمال الحقيقي في هذا المكان. */
    @PluginMethod
    public void declination(PluginCall call) {
        double lat = call.getDouble("lat", 30.04), lng = call.getDouble("lng", 31.24);
        JSObject result = new JSObject();
        result.put("value", (double) new GeomagneticField((float) lat, (float) lng, 0, System.currentTimeMillis()).getDeclination());
        call.resolve(result);
    }

    /** اسم المتجر الذي ثبّت التطبيق، حتى لا نعرض تحديثًا خارجيًا لمن ثبّته من جوجل بلاي. */
    @PluginMethod
    public void installer(PluginCall call) {
        String name = null;
        try {
            String app = getContext().getPackageName();
            name = Build.VERSION.SDK_INT >= 30 ? getContext().getPackageManager().getInstallSourceInfo(app).getInstallingPackageName() : getContext().getPackageManager().getInstallerPackageName(app);
        } catch (Exception ignored) {}
        JSObject result = new JSObject();
        result.put("name", name == null ? "" : name);
        result.put("sdk", Build.VERSION.SDK_INT);
        call.resolve(result);
    }

    /** يطلب من شاشة الهاتف إضافة الويدجت مباشرة إن كانت تدعم ذلك. */
    @PluginMethod
    public void pin(PluginCall call) {
        boolean ok = false;
        if (Build.VERSION.SDK_INT >= 26) {
            AppWidgetManager m = AppWidgetManager.getInstance(getContext());
            Class<?> type = "wisdom".equals(call.getString("size")) ? WisdomWidget.class : "small".equals(call.getString("size")) ? PrayerWidgetSmall.class : PrayerWidget.class;
            ok = m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(getContext(), type), null, null);
        }
        JSObject result = new JSObject();
        result.put("asked", ok);
        call.resolve(result);
    }
}
