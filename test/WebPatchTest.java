package com.mozakker.app;

import com.sun.net.httpserver.HttpServer;
import java.io.*;
import java.net.InetSocketAddress;
import java.nio.file.*;
import java.security.*;
import java.util.*;

/** يجرّب التحديث الصغير من مجلد قديم لمجلد جديد: java WebPatchTest <قديم public> <قائمته> <جديد public> <مجلد update.txt وupdate.bin> [رابط حقيقي] */
public class WebPatchTest {
    static long sent; static int asked;
    static void check(boolean ok, String what) { if (!ok) throw new AssertionError(what); System.out.println("ok  " + what); }
    static void wipe(File f) { File[] in = f.listFiles(); if (in != null) for (File x : in) wipe(x); f.delete(); }
    static int same(Path a, Path b, WebPatch.Manifest m) throws IOException { int n = 0; for (String p : m.files.keySet()) { if (!Arrays.equals(Files.readAllBytes(a.resolve(p)), Files.readAllBytes(b.resolve(p)))) throw new AssertionError(p); n++; } return n; }

    public static void main(String[] a) throws Exception {
        Path old = Paths.get(a[0]), next = Paths.get(a[2]), up = Paths.get(a[3]);
        WebPatch.Manifest was = WebPatch.read(Files.readAllBytes(Paths.get(a[1]))), will = WebPatch.read(Files.readAllBytes(up.resolve("update.txt")));
        byte[] bin = Files.readAllBytes(up.resolve("update.bin"));
        boolean[] ranges = {true}; int[] cut = {0};
        HttpServer s = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        s.createContext("/go", x -> { x.getResponseHeaders().add("Location", "/bin"); x.sendResponseHeaders(302, -1); x.close(); });
        s.createContext("/bin", x -> {
            String r = x.getRequestHeaders().getFirst("Range"); int from = 0, to = bin.length; asked++;
            if (r != null && ranges[0]) { String[] f = r.substring(6).split("-"); from = Integer.parseInt(f[0]); to = Integer.parseInt(f[1]) + 1; }
            x.sendResponseHeaders(r != null && ranges[0] ? 206 : 200, to - from);
            byte[] b = Arrays.copyOfRange(bin, from, to); if (cut[0] > 0) b[b.length / 2] ^= 1;
            try (OutputStream o = x.getResponseBody()) { o.write(b); sent += b.length; } catch (IOException e) { /* المتصل اكتفى */ }
        });
        s.start();
        String url = "http://127.0.0.1:" + s.getAddress().getPort() + "/go";
        File to = new File(up.toFile(), "try"); WebPatch.Source mine = p -> Files.newInputStream(old.resolve(p));
        List<WebPatch.Entry> need = WebPatch.changed(was, will);
        System.out.println("changed " + need.size() + " files, " + WebPatch.bytes(need) / 1024 + " KB of " + bin.length / 1024 + " KB");

        long[] last = {0}; wipe(to);
        WebPatch.build(was, will, mine, url, to, (d, t) -> last[0] = d);
        check(same(next, to.toPath(), will) == will.files.size(), "every file is identical after a small update; requests " + asked + ", downloaded " + sent / 1024 + " KB");
        check(last[0] == WebPatch.bytes(need), "progress reaches the end");
        wipe(to); ranges[0] = false; WebPatch.build(was, will, mine, url, to, (d, t) -> {});
        check(same(next, to.toPath(), will) > 0, "works when the server ignores ranges"); ranges[0] = true;
        wipe(to); cut[0] = 1; boolean refused = false; try { WebPatch.build(was, will, mine, url, to, (d, t) -> {}); } catch (Exception e) { refused = true; } cut[0] = 0;
        check(refused, "a damaged download is refused");
        wipe(to); refused = false; try { WebPatch.build(was, will, p -> new ByteArrayInputStream(new byte[]{1}), url, to, (d, t) -> {}); } catch (Exception e) { refused = true; }
        check(refused, "a damaged local file is refused");
        refused = false; try { WebPatch.read("mozakker-files 1\nfile\t../x\taa\t0\t1\t1\t0\n".getBytes()); } catch (IOException e) { refused = true; }
        check(refused, "a path outside the folder is refused");

        KeyPairGenerator g = KeyPairGenerator.getInstance("RSA"); g.initialize(2048); KeyPair k = g.generateKeyPair();
        byte[] text = Files.readAllBytes(up.resolve("update.txt")); Signature sg = Signature.getInstance("SHA256withRSA"); sg.initSign(k.getPrivate()); sg.update(text); byte[] sign = sg.sign();
        check(WebPatch.signed(text, sign, k.getPublic()), "signature accepted"); text[60] ^= 1; check(!WebPatch.signed(text, sign, k.getPublic()), "changed list refused");
        if (a.length > 4) { // رابط حقيقي على GitHub فيه تحويل: نقرأ منه جزءًا
            byte[] real = WebPatch.all(a[4], 100_000_000); System.out.println("real link " + real.length + " bytes");
        }
        wipe(to); s.stop(0);
    }
}
