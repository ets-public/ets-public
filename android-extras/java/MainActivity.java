package com.adam.injectiontracker;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    // redraws the home-screen widget when the app writes new text for it (kept in a field: Android holds the
    // listener weakly)
    private final SharedPreferences.OnSharedPreferenceChangeListener widgetListener = (p, key) -> {
        if (EtsWidget.KEY.equals(key)) EtsWidget.refreshAll(getApplicationContext());
    };

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppLockPlugin.class);
        registerPlugin(GoogleDrivePlugin.class);
        super.onCreate(savedInstanceState);
        getSharedPreferences(EtsWidget.PREFS, Context.MODE_PRIVATE).registerOnSharedPreferenceChangeListener(widgetListener);
    }

    @Override
    public void onDestroy() {
        getSharedPreferences(EtsWidget.PREFS, Context.MODE_PRIVATE).unregisterOnSharedPreferenceChangeListener(widgetListener);
        super.onDestroy();
    }
}
