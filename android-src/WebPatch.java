package com.mozakker.app;

import java.io.BufferedInputStream;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.EOFException;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.Signature;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.zip.GZIPInputStream;

/**
 * التحديث الصغير: قائمة موقّعة بكل ملفات الواجهة وبصماتها، وملف واحد (update.bin) فيه الملفات مضغوطة وراء بعضها.
 * التطبيق ينزّل من هذا الملف أجزاء الملفات المتغيرة فقط، وينسخ الباقي مما عنده.
 * لا يستخدم شيئًا من أندرويد، فيُختبر على الكمبيوتر في test/WebPatchTest.java
 */
final class WebPatch {
    interface Source { InputStream open(String path) throws IOException; }
    interface Progress { void at(long done, long total); }

    static final class Entry { String path, sha; long offset, length, size; boolean gz; }

    static final class Manifest {
        int build;
        String version = "", shell = "";
        final Map<String, Entry> files = new LinkedHashMap<>();
    }

    private WebPatch() {}

    /** سطر لكل معلومة، والحقول بينها tab. الإصدار الأول من الشكل يبدأ بـ mozakker-files 1 */
    static Manifest read(byte[] text) throws IOException {
        Manifest m = new Manifest();
        String[] lines = new String(text, StandardCharsets.UTF_8).split("\n");
        if (!lines[0].equals("mozakker-files 1")) throw new IOException("unknown list");
        for (int i = 1; i < lines.length; i++) {
            if (lines[i].isEmpty()) continue;
            String[] f = lines[i].split("\t");
            switch (f[0]) {
                case "build": m.build = Integer.parseInt(f[1]); break;
                case "version": m.version = f[1]; break;
                case "shell": m.shell = f[1]; break;
                case "file":
                    Entry e = new Entry();
                    e.path = f[1]; e.sha = f[2]; e.offset = Long.parseLong(f[3]); e.length = Long.parseLong(f[4]); e.size = Long.parseLong(f[5]); e.gz = f[6].equals("1");
                    if (e.path.startsWith("/") || e.path.contains("..") || e.path.contains("\\")) throw new IOException("bad path " + e.path);
                    m.files.put(e.path, e);
                    break;
                default: // حقول تضاف لاحقًا
            }
        }
        if (m.files.get("index.html") == null) throw new IOException("empty list");
        return m;
    }

    static boolean signed(byte[] text, byte[] sign, PublicKey key) throws Exception {
        Signature s = Signature.getInstance(key.getAlgorithm().equals("EC") ? "SHA256withECDSA" : "SHA256withRSA");
        s.initVerify(key);
        s.update(text);
        return s.verify(sign);
    }

    static List<Entry> changed(Manifest now, Manifest next) {
        List<Entry> out = new ArrayList<>();
        for (Entry e : next.files.values()) {
            Entry old = now.files.get(e.path);
            if (old == null || !old.sha.equals(e.sha)) out.add(e);
        }
        Collections.sort(out, (a, b) -> Long.compare(a.offset, b.offset));
        return out;
    }

    static long bytes(List<Entry> list) {
        long n = 0;
        for (Entry e : list) n += e.length;
        return n;
    }

    /** يكوّن المجلد الجديد كاملًا، ولا يقبل أي ملف تختلف بصمته. */
    static void build(Manifest now, Manifest next, Source mine, String url, File to, Progress progress) throws Exception {
        List<Entry> need = changed(now, next);
        long total = bytes(need), done = 0;
        for (int i = 0; i < need.size();) {
            // الأجزاء المتقاربة في طلب واحد
            int j = i + 1;
            long from = need.get(i).offset, end = from + need.get(i).length;
            while (j < need.size() && need.get(j).offset - end < 32768) { end = need.get(j).offset + need.get(j).length; j++; }
            try (InputStream in = new BufferedInputStream(open(url, from, end), 65536)) {
                long at = from;
                for (; i < j; i++) {
                    Entry e = need.get(i);
                    skip(in, e.offset - at);
                    byte[] part = take(in, (int) e.length);
                    at = e.offset + e.length;
                    save(e, e.gz ? new GZIPInputStream(new ByteArrayInputStream(part)) : new ByteArrayInputStream(part), to);
                    done += e.length;
                    progress.at(done, total);
                }
            }
        }
        for (Entry e : next.files.values()) {
            if (new File(to, e.path).isFile()) continue;
            try (InputStream in = mine.open(e.path)) { save(e, in, to); }
        }
    }

    private static void save(Entry e, InputStream in, File to) throws Exception {
        File out = new File(to, e.path);
        File dir = out.getParentFile();
        if (dir != null && !dir.isDirectory() && !dir.mkdirs()) throw new IOException("mkdir " + dir);
        MessageDigest sha = MessageDigest.getInstance("SHA-256");
        long size = 0;
        try (OutputStream o = new FileOutputStream(out)) {
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0;) {
                size += n;
                if (size > e.size) break;
                sha.update(b, 0, n);
                o.write(b, 0, n);
            }
        }
        if (size != e.size || !hex(sha.digest()).equals(e.sha)) throw new IOException("wrong file " + e.path);
    }

    static String hex(byte[] b) {
        StringBuilder s = new StringBuilder();
        for (byte x : b) s.append(Character.forDigit((x >> 4) & 15, 16)).append(Character.forDigit(x & 15, 16));
        return s.toString();
    }

    private static void skip(InputStream in, long n) throws IOException {
        while (n > 0) {
            long k = in.skip(n);
            if (k <= 0) { if (in.read() < 0) throw new EOFException(); k = 1; }
            n -= k;
        }
    }

    private static byte[] take(InputStream in, int n) throws IOException {
        byte[] b = new byte[n];
        for (int at = 0; at < n;) {
            int k = in.read(b, at, n - at);
            if (k < 0) throw new EOFException();
            at += k;
        }
        return b;
    }

    static byte[] all(String url, int max) throws IOException {
        try (InputStream in = open(url, -1, -1)) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            for (int n; (n = in.read(b)) > 0;) {
                o.write(b, 0, n);
                if (o.size() > max) throw new IOException("too big");
            }
            return o.toByteArray();
        }
    }

    /** جزء من ملف على الإنترنت [from, end). التحويلات نتبعها بأنفسنا ليبقى طلب الجزء معها. */
    private static InputStream open(String url, long from, long end) throws IOException {
        for (int hop = 0; hop < 6; hop++) {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(20000);
            c.setReadTimeout(30000);
            c.setInstanceFollowRedirects(false);
            c.setRequestProperty("Accept-Encoding", "identity");
            c.setRequestProperty("User-Agent", "mozakker");
            if (from >= 0) c.setRequestProperty("Range", "bytes=" + from + "-" + (end - 1));
            int code = c.getResponseCode();
            if (code >= 300 && code < 400) {
                String to = c.getHeaderField("Location");
                c.disconnect();
                if (to == null) throw new IOException("redirect");
                String next = new URL(new URL(url), to).toString();
                if (url.startsWith("https:") && !next.startsWith("https:")) throw new IOException("not https");
                url = next;
                continue;
            }
            if (code == 206 || (code == 200 && from < 0)) return c.getInputStream();
            if (code == 200) { InputStream in = c.getInputStream(); skip(in, from); return in; }
            c.disconnect();
            throw new IOException("http " + code);
        }
        throw new IOException("too many redirects");
    }
}
