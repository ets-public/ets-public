package com.adam.injectiontracker;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * The ETS home-screen widget: what's due today.
 *
 * The web app writes the text (already in the user's language) for today and the next 7 days to Capacitor
 * Preferences, key "ets-widget": {"v":1, "days":[{"d":"YYYY-MM-DD","head":"1 dose due today","sub":"This morning"}, ...],
 * "stale":"Open ETS to update"}. This picks the entry for today's date, so the widget stays right for a week without
 * the app being opened; Android refreshes it every 30 minutes (res/xml/ets_widget_info.xml) and MainActivity refreshes
 * it whenever the app writes new text. Tapping it opens the app. It never reads the log itself.
 */
public class EtsWidget extends AppWidgetProvider {

    static final String PREFS = "CapacitorStorage";      // @capacitor/preferences' default group
    static final String KEY = "ets-widget";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) manager.updateAppWidget(id, views(context));
    }

    /** Redraws every ETS widget on the home screen (called when the app writes new text). */
    static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, EtsWidget.class));
        if (ids == null || ids.length == 0) return;
        RemoteViews v = views(context);
        for (int id : ids) manager.updateAppWidget(id, v);
    }

    static RemoteViews views(Context context) {
        RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.ets_widget);
        String head = "ETS", sub = "";
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            String json = prefs.getString(KEY, "");
            if (json != null && !json.isEmpty()) {
                JSONObject o = new JSONObject(json);
                String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
                JSONArray days = o.optJSONArray("days");
                boolean found = false;
                if (days != null) for (int i = 0; i < days.length(); i++) {
                    JSONObject d = days.optJSONObject(i);
                    if (d != null && today.equals(d.optString("d"))) {
                        head = d.optString("head", "ETS");
                        sub = d.optString("sub", "");
                        found = true;
                        break;
                    }
                }
                if (!found) sub = o.optString("stale", "");
            }
        } catch (Exception e) {
            // unreadable text: show the plain ETS label rather than nothing
        }
        v.setTextViewText(R.id.ets_widget_head, head);
        v.setTextViewText(R.id.ets_widget_sub, sub);
        Intent open = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (open != null) {
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent pi = PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            v.setOnClickPendingIntent(R.id.ets_widget_root, pi);
        }
        return v;
    }
}
