package com.mozakker.app;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import androidx.annotation.NonNull;
import androidx.annotation.OptIn;
import androidx.media3.common.AudioAttributes;
import androidx.media3.common.C;
import androidx.media3.common.Player;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.database.StandaloneDatabaseProvider;
import androidx.media3.datasource.DataSource;
import androidx.media3.datasource.DefaultDataSource;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.datasource.cache.CacheDataSource;
import androidx.media3.datasource.cache.LeastRecentlyUsedCacheEvictor;
import androidx.media3.datasource.cache.SimpleCache;
import androidx.media3.exoplayer.DefaultLoadControl;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.session.DefaultMediaNotificationProvider;
import androidx.media3.session.MediaSession;
import androidx.media3.session.MediaSessionService;
import java.io.File;
import java.util.ArrayList;
import java.util.List;

/** يشغّل التلاوة بمشغل أندرويد نفسه، فلا تتأثر بانشغال صفحة التطبيق، وتستمر والشاشة مقفولة. */
@OptIn(markerClass = UnstableApi.class)
public class ReciteService extends MediaSessionService {
    interface Ready { void run(ExoPlayer player); }

    static ExoPlayer player;
    private static SimpleCache cache;
    private static final List<Ready> waiting = new ArrayList<>();
    private MediaSession session;

    /** كل الاستخدام من الخيط الرئيسي. */
    static void with(Context context, Ready task) {
        if (player != null) { task.run(player); return; }
        waiting.add(task);
        try {
            context.startService(new Intent(context, ReciteService.class));
        } catch (RuntimeException e) {
            waiting.remove(task);
            throw e;
        }
    }

    /** ما يُسمع من الإنترنت يُحفظ مؤقتًا، فتكرار الآية لا يحمّلها مرة أخرى. */
    private DataSource.Factory sources() {
        if (cache == null) cache = new SimpleCache(new File(getCacheDir(), "recite"), new LeastRecentlyUsedCacheEvictor(150L * 1024 * 1024), new StandaloneDatabaseProvider(getApplicationContext()));
        DataSource.Factory web = new CacheDataSource.Factory().setCache(cache)
            .setUpstreamDataSourceFactory(new DefaultHttpDataSource.Factory().setAllowCrossProtocolRedirects(true))
            .setFlags(CacheDataSource.FLAG_IGNORE_CACHE_ON_ERROR);
        return new DefaultDataSource.Factory(getApplicationContext(), web);
    }

    @Override
    public void onCreate() {
        super.onCreate();
        player = new ExoPlayer.Builder(getApplicationContext())
            .setMediaSourceFactory(new DefaultMediaSourceFactory(sources()))
            // يحمّل حتى ثلاث دقائق مقدمًا، ولا يبدأ إلا ومعه ما يكفي
            .setLoadControl(new DefaultLoadControl.Builder().setBufferDurationsMs(90_000, 180_000, 1_500, 4_000).build())
            .setAudioAttributes(new AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MUSIC).build(), true)
            .setHandleAudioBecomingNoisy(true)
            .setWakeMode(C.WAKE_MODE_NETWORK)
            .build();
        DefaultMediaNotificationProvider notice = new DefaultMediaNotificationProvider.Builder(this).setChannelId("recite").setChannelName(R.string.recite_channel).build();
        notice.setSmallIcon(R.drawable.ic_stat_mozakker);
        setMediaNotificationProvider(notice);
        Intent open = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_NEW_TASK);
        session = new MediaSession.Builder(this, player)
            .setSessionActivity(PendingIntent.getActivity(this, 7100, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT))
            .setCallback(new MediaSession.Callback() {
                /** من الإشعار: تشغيل وإيقاف فقط، والتنقل بين الآيات من التطبيق. */
                @NonNull
                @Override
                public MediaSession.ConnectionResult onConnect(@NonNull MediaSession s, @NonNull MediaSession.ControllerInfo who) {
                    return new MediaSession.ConnectionResult.AcceptedResultBuilder(s).setAvailablePlayerCommands(MediaSession.ConnectionResult.DEFAULT_PLAYER_COMMANDS.buildUpon()
                        .removeAll(Player.COMMAND_SEEK_TO_PREVIOUS, Player.COMMAND_SEEK_TO_PREVIOUS_MEDIA_ITEM, Player.COMMAND_SEEK_TO_NEXT, Player.COMMAND_SEEK_TO_NEXT_MEDIA_ITEM, Player.COMMAND_SEEK_TO_MEDIA_ITEM, Player.COMMAND_SEEK_BACK, Player.COMMAND_SEEK_FORWARD).build()).build();
                }
            })
            .build();
        addSession(session);
        List<Ready> tasks = new ArrayList<>(waiting);
        waiting.clear();
        for (Ready task : tasks) task.run(player);
    }

    @Override
    public MediaSession onGetSession(@NonNull MediaSession.ControllerInfo who) { return session; }

    /** عند إغلاق التطبيق من قائمة التطبيقات المفتوحة تتوقف التلاوة. */
    @Override
    public void onTaskRemoved(Intent root) { pauseAllPlayersAndStopSelf(); }

    @Override
    public void onDestroy() {
        ExoPlayer old = player;
        player = null;
        if (session != null) { session.release(); session = null; }
        if (old != null) old.release();
        super.onDestroy();
    }
}
