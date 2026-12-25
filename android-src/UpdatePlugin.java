package com.mozakker.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.security.PublicKey;
import java.security.cert.CertificateFactory;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * التحديث من داخل التطبيق: يبدّل ملفات الواجهة فقط بدون تثبيت، إذا كان جزء أندرويد (shell) لم يتغير.
 * القائمة موقّعة بمفتاح التطبيق نفسه، وإن لم تعمل الواجهة الجديدة يرجع التطبيق وحده لملفاته الأصلية.
 */
@CapacitorPlugin(name = "MozakkerUpdate")
public class UpdatePlugin extends Plugin {
    private static final String RELEASES = "https://github.com/fhossam353-dot/mozakker/releases/download/";
    private final Handler main = new Handler(Looper.getMainLooper());
    private final ExecutorService work = Executors.newSingleThreadExecutor();

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("web_update", Context.MODE_PRIVATE); }
    private static File root(Context c) { return new File(c.getFilesDir(), "web"); }
    private static File list(Context c, String dir) { return new File(root(c), dir + ".txt"); }

    private static int code(Context c) {
        try {
            return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionCode;
        } catch (PackageManager.NameNotFoundException e) {
            return 0;
        }
    }

    /** يُسأل قبل فتح الصفحة: مجلد الواجهة المحدّثة، أو null لملفات التطبيق الأصلية. */
    static String start(Context c) {
        SharedPreferences p = prefs(c);
        String dir = p.getString("dir", null);
        if (dir == null) return null;
        // تثبيت نسخة كاملة أحدث يلغي ما قبلها
        if (p.getInt("base", 0) != code(c) || !new File(root(c), dir + "/index.html").isFile() || !list(c, dir).isFile()) { forget(c, false); return null; }
        if (!p.getBoolean("ok", false)) {
            int tries = p.getInt("tries", 0);
            if (tries >= 2) { forget(c, true); return null; }
            p.edit().putInt("tries", tries + 1).commit();
        }
        return new File(root(c), dir).getPath();
    }

    private static void forget(Context c, boolean bad) {
        SharedPreferences p = prefs(c);
        SharedPreferences.Editor e = p.edit().remove("dir").remove("ok").remove("tries").remove("version").remove("base").remove("build");
        if (bad) e.putInt("bad", p.getInt("build", 0));
        e.commit();
        new Thread(() -> clean(c, null)).start();
    }

    private static void clean(Context c, String keep) {
        File[] all = root(c).listFiles();
        if (all != null) for (File f : all) if (keep == null || !(f.getName().equals(keep) || f.getName().equals(keep + ".txt"))) delete(f);
    }

    private static void delete(File f) {
        File[] in = f.listFiles();
        if (in != null) for (File x : in) delete(x);
        f.delete();
    }

    private static byte[] bytes(InputStream in) throws IOException {
        try (InputStream i = in) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            for (int n; (n = i.read(b)) > 0;) o.write(b, 0, n);
            return o.toByteArray();
        }
    }

    private WebPatch.Manifest original() throws IOException { return WebPatch.read(bytes(getContext().getAssets().open("web-files.txt"))); }

    private WebPatch.Manifest current() throws IOException {
        String dir = prefs(getContext()).getString("dir", null);
        return dir == null ? original() : WebPatch.read(bytes(new FileInputStream(list(getContext(), dir))));
    }

    @SuppressWarnings("deprecation")
    private PublicKey key() throws Exception {
        PackageManager pm = getContext().getPackageManager();
        Signature[] signs;
        if (Build.VERSION.SDK_INT >= 28) {
            PackageInfo i = pm.getPackageInfo(getContext().getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES);
            signs = i.signingInfo.getApkContentsSigners();
        } else {
            signs = pm.getPackageInfo(getContext().getPackageName(), PackageManager.GET_SIGNATURES).signatures;
        }
        return CertificateFactory.getInstance("X.509").generateCertificate(new ByteArrayInputStream(signs[0].toByteArray())).getPublicKey();
    }

    private String address(PluginCall call) throws IOException {
        String tag = call.getString("tag", "");
        if (!tag.matches("v[0-9.]+")) throw new IOException("bad tag");
        return RELEASES + tag + "/";
    }

    private byte[] fetchList(String from) throws Exception {
        byte[] text = WebPatch.all(from + "update.txt", 2_000_000);
        if (!WebPatch.signed(text, WebPatch.all(from + "update.sig", 4096), key())) throw new IOException("bad signature");
        return text;
    }

    private boolean fits(WebPatch.Manifest next) throws IOException {
        return next.shell.equals(original().shell) && next.build > current().build && next.build > code(getContext()) && next.build != prefs(getContext()).getInt("bad", 0);
    }

    /** النسخة التي تعمل الآن: رقم التحديث الصغير إن وُجد، وإلا رقم التطبيق نفسه. */
    @PluginMethod
    public void info(PluginCall call) {
        SharedPreferences p = prefs(getContext());
        JSObject o = new JSObject();
        boolean small = p.getString("dir", null) != null;
        o.put("small", small);
        o.put("build", small ? p.getInt("build", 0) : code(getContext()));
        o.put("version", small ? p.getString("version", "") : "");
        call.resolve(o);
    }

    /** الواجهة فتحت بسلام، فنعتمدها ونمسح القديم. */
    @PluginMethod
    public void ready(PluginCall call) {
        SharedPreferences p = prefs(getContext());
        String dir = p.getString("dir", null);
        if (dir != null && !p.getBoolean("ok", false)) {
            p.edit().putBoolean("ok", true).remove("tries").commit();
            work.execute(() -> clean(getContext(), dir));
        }
        call.resolve();
    }

    /** هل يكفي تحديث صغير لهذه النسخة؟ وكم حجمه؟ */
    @PluginMethod
    public void look(PluginCall call) {
        work.execute(() -> {
            try {
                byte[] text = fetchList(address(call));
                WebPatch.Manifest next = WebPatch.read(text);
                JSObject o = new JSObject();
                boolean small = fits(next);
                o.put("small", small);
                o.put("bytes", small ? text.length + WebPatch.bytes(WebPatch.changed(current(), next)) : 0);
                call.resolve(o);
            } catch (Exception e) {
                call.reject(String.valueOf(e.getMessage()));
            }
        });
    }

    @PluginMethod
    public void install(PluginCall call) {
        work.execute(() -> {
            Context c = getContext();
            File part = new File(root(c), "part");
            try {
                String from = address(call);
                byte[] text = fetchList(from);
                WebPatch.Manifest now = current(), next = WebPatch.read(text);
                if (!fits(next)) throw new IOException("needs the full app");
                long size = 0;
                for (WebPatch.Entry e : next.files.values()) size += e.size;
                delete(part);
                if (!part.mkdirs()) throw new IOException("mkdir");
                if (part.getUsableSpace() < size + 20_000_000L) throw new IOException("no space");
                String old = prefs(c).getString("dir", null);
                WebPatch.Source mine = old == null ? path -> c.getAssets().open("public/" + path) : path -> new FileInputStream(new File(root(c), old + "/" + path));
                WebPatch.build(now, next, mine, from + "update.bin", part, (done, total) -> {
                    JSObject o = new JSObject();
                    o.put("done", done);
                    o.put("total", total);
                    notifyListeners("progress", o);
                });
                String dir = String.valueOf(next.build);
                File to = new File(root(c), dir);
                delete(to);
                try (OutputStream o = new FileOutputStream(list(c, dir))) { o.write(text); }
                if (!part.renameTo(to)) throw new IOException("rename");
                prefs(c).edit().putString("dir", dir).putInt("build", next.build).putString("version", next.version).putInt("base", code(c)).putBoolean("ok", false).putInt("tries", 0).commit();
                call.resolve();
                main.postDelayed(() -> getBridge().setServerBasePath(to.getPath()), 300);
                watch();
            } catch (Exception e) {
                delete(part);
                call.reject(String.valueOf(e.getMessage()));
            }
        });
    }

    @Override
    public void load() {
        SharedPreferences p = prefs(getContext());
        if (p.getString("dir", null) != null && !p.getBoolean("ok", false)) watch();
    }

    /** إن لم تقل الواجهة الجديدة إنها فتحت خلال نصف دقيقة والتطبيق أمام المستخدم، نرجع للأصلية. */
    private void watch() {
        main.postDelayed(() -> {
            SharedPreferences p = prefs(getContext());
            if (p.getString("dir", null) == null || p.getBoolean("ok", false) || getActivity() == null || !getActivity().hasWindowFocus()) return;
            forget(getContext(), true);
            getBridge().setServerAssetPath("public");
        }, 30000);
    }
}
