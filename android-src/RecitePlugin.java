package com.mozakker.app;

import android.os.Handler;
import android.os.Looper;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.exoplayer.ExoPlayer;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;

/** يصل صفحة التطبيق (recite.js) بمشغل التلاوة، ويخبرها بالآية الحالية ومكانها. */
@CapacitorPlugin(name = "MozakkerRecite")
public class RecitePlugin extends Plugin implements Player.Listener {
    private final Handler main = new Handler(Looper.getMainLooper());
    private ExoPlayer known;
    private int list = 0, tries = 0;
    private boolean heard = false;
    private final Runnable beat = new Runnable() {
        @Override
        public void run() {
            main.removeCallbacks(this);
            if (known == null || known != ReciteService.player || !known.isPlaying()) return;
            tell("time", 0);
            main.postDelayed(this, 1000);
        }
    };
    /** انقطاع قصير في الإنترنت: يكمل من نفس المكان. */
    private final Runnable again = () -> { if (known != null && known == ReciteService.player) known.prepare(); };

    private void tell(String type, int code) {
        ExoPlayer p = known;
        if (p == null || p != ReciteService.player) return;
        JSObject o = new JSObject();
        o.put("type", type);
        o.put("list", list);
        o.put("index", p.getCurrentMediaItemIndex());
        o.put("time", Math.max(0, p.getCurrentPosition()));
        o.put("playing", p.isPlaying());
        o.put("wanted", p.getPlayWhenReady());
        o.put("state", p.getPlaybackState());
        o.put("code", code);
        notifyListeners("recite", o);
    }

    @PluginMethod
    public void load(PluginCall call) {
        main.post(() -> {
            try {
                JSArray urls = call.getArray("urls"), titles = call.getArray("titles");
                String artist = call.getString("artist", "");
                List<MediaItem> items = new ArrayList<>();
                for (int i = 0; i < urls.length(); i++) {
                    MediaMetadata about = new MediaMetadata.Builder().setTitle(titles == null ? "" : titles.optString(i)).setArtist(artist).build();
                    items.add(new MediaItem.Builder().setUri(urls.getString(i)).setMediaId(String.valueOf(i)).setMediaMetadata(about).build());
                }
                int id = call.getInt("list", 0);
                long time = call.getInt("time", 0);
                ReciteService.with(getContext(), p -> {
                    if (known != p) { known = p; p.addListener(this); }
                    main.removeCallbacks(again);
                    list = id; tries = 0; heard = false;
                    p.setMediaItems(items, 0, time);
                    p.prepare();
                    call.resolve();
                });
            } catch (Exception e) {
                call.reject(String.valueOf(e.getMessage()));
            }
        });
    }

    /** ok = false: أغلق النظام المشغل، فتعيد الصفحة فتحه من نفس المكان. */
    @PluginMethod
    public void play(PluginCall call) {
        main.post(() -> {
            try {
                // إن كان المشغل لا يزال يُفتح ينتظر دوره بعد load
                ReciteService.with(getContext(), p -> {
                    JSObject o = new JSObject();
                    boolean ok = p == known && p.getMediaItemCount() > 0;
                    if (ok) p.play();
                    o.put("ok", ok);
                    call.resolve(o);
                });
            } catch (Exception e) {
                call.reject(String.valueOf(e.getMessage()));
            }
        });
    }

    @PluginMethod
    public void pause(PluginCall call) {
        main.post(() -> {
            if (ReciteService.player != null) ReciteService.player.pause();
            call.resolve();
        });
    }

    @PluginMethod
    public void seek(PluginCall call) {
        main.post(() -> {
            ExoPlayer p = ReciteService.player;
            int index = call.getInt("index", -1), time = call.getInt("time", 0);
            if (p != null) p.seekTo(index < 0 ? p.getCurrentMediaItemIndex() : index, time);
            call.resolve();
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        main.post(() -> {
            close();
            call.resolve();
        });
    }

    private void close() {
        main.removeCallbacks(again);
        ExoPlayer p = ReciteService.player;
        if (p == null) return;
        p.pause();
        p.stop();
        p.clearMediaItems();
    }

    @Override
    protected void handleOnDestroy() { close(); }

    @Override
    public void onMediaItemTransition(@Nullable MediaItem item, int reason) { if (item != null) tell("item", 0); }

    @Override
    public void onPlaybackStateChanged(int state) { if (state != Player.STATE_IDLE) tell("state", 0); }

    @Override
    public void onPlayWhenReadyChanged(boolean wanted, int reason) { tell("state", 0); }

    @Override
    public void onIsPlayingChanged(boolean playing) {
        if (playing) { heard = true; tries = 0; }
        tell("state", 0);
        if (playing) beat.run();
    }

    @Override
    public void onPlayerError(@NonNull PlaybackException e) {
        // ملف غير موجود (2004 و2005) لا ينفع معه الانتظار
        boolean net = e.errorCode >= 2000 && e.errorCode < 3000 && e.errorCode != 2004 && e.errorCode != 2005;
        if (net && heard && tries++ < 20) main.postDelayed(again, 2000);
        else tell("error", e.errorCode);
    }
}
