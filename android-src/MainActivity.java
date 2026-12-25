package com.mozakker.app;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.ServerPath;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle state) {
        registerPlugin(WidgetPlugin.class);
        registerPlugin(RecitePlugin.class);
        registerPlugin(UpdatePlugin.class);
        String updated = UpdatePlugin.start(this);
        if (updated != null) bridgeBuilder.setServerPath(new ServerPath(ServerPath.PathType.BASE_PATH, updated));
        super.onCreate(state);
        fitSystemBars();
    }

    /** أندرويد 15 وما بعده يرسم التطبيق خلف شريط الحالة، فنترك له مساحته بلون ثابت على كل الإصدارات. */
    private void fitSystemBars() {
        int bar = Color.parseColor("#0A3247");
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        if (Build.VERSION.SDK_INT < 35) {
            getWindow().setStatusBarColor(bar);
            getWindow().setNavigationBarColor(bar);
        }
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
        WindowInsetsControllerCompat icons = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        icons.setAppearanceLightStatusBars(false);
        icons.setAppearanceLightNavigationBars(false);
        View content = findViewById(android.R.id.content);
        content.setBackgroundColor(bar);
        ViewCompat.setOnApplyWindowInsetsListener(content, (view, insets) -> {
            Insets edge = insets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            view.setPadding(edge.left, edge.top, edge.right, edge.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(content);
    }
}
