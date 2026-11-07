package app.myfinance.twa;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/**
 * Widget de la pantalla de inicio: Rufo (feliz si hoy ya anotaste, triste si no), la llama de la racha y atajos
 * que abren Myfinance en esa pantalla. La racha viene de un documento sin montos (`widgetState/{código}`): solo
 * racha, si anotó hoy y el día. El código secreto lo guarda WidgetLinkActivity cuando la persona vincula el widget
 * desde Ajustes de la app.
 */
public class QuickWidget extends AppWidgetProvider {
    static final String PREFS = "myfinance_widget";
    private static final String BASE = "https://myfinance-gr23.web.app";
    private static final String API_KEY = BuildConfig.FIREBASE_API_KEY;
    private static final String DOC = "https://firestore.googleapis.com/v1/projects/myfinance-gr23/databases/(default)/documents/widgetState/";

    private static PendingIntent open(Context context, String path, int requestCode) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(BASE + path), context, LauncherActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(context, requestCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static String bogotaDay(long offsetDays) {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        f.setTimeZone(TimeZone.getTimeZone("America/Bogota"));
        return f.format(new Date(System.currentTimeMillis() + offsetDays * 86400000L));
    }

    /** Lee el documento del widget y lo deja en las preferencias. Devuelve false si no se pudo. */
    private static boolean fetch(Context context, String code) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(DOC + code + "?key=" + API_KEY).openConnection();
            c.setConnectTimeout(8000);
            c.setReadTimeout(8000);
            if (c.getResponseCode() != 200) return false;
            StringBuilder sb = new StringBuilder();
            BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"));
            String line;
            while ((line = r.readLine()) != null) sb.append(line);
            JSONObject fields = new JSONObject(sb.toString()).getJSONObject("fields");
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                    .putInt("streak", Integer.parseInt(fields.getJSONObject("streak").getString("integerValue")))
                    .putBoolean("logged", fields.getJSONObject("loggedToday").getBoolean("booleanValue"))
                    .putString("day", fields.getJSONObject("day").getString("stringValue"))
                    .apply();
            return true;
        } catch (Exception e) {
            return false;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    static void render(Context context, AppWidgetManager manager) {
        SharedPreferences p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        boolean linked = p.getString("code", null) != null && p.getString("day", null) != null;
        String day = p.getString("day", "");
        int streak = p.getInt("streak", 0);
        boolean loggedToday = linked && p.getBoolean("logged", false) && day.equals(bogotaDay(0));
        // Si lo último que supo el widget es de antes de ayer, la racha ya se perdió
        if (linked && day.compareTo(bogotaDay(-1)) < 0) streak = 0;

        boolean happy;
        boolean flameOn;
        String number;
        String label;
        String message;
        boolean cta = false;
        if (!linked) {
            happy = true;
            flameOn = false;
            number = "–";
            label = "tu racha";
            message = p.getString("code", null) == null ? "Abre Myfinance → Ajustes → Widget para ver tu racha aquí." : "Abre Myfinance una vez para ver tu racha.";
        } else if (loggedToday) {
            happy = true;
            flameOn = true;
            number = String.valueOf(streak);
            label = streak == 1 ? "día de racha" : "días de racha";
            message = "Hoy ya anotaste. ¡Así se hace!";
        } else if (streak > 0) {
            happy = false;
            flameOn = false;
            number = String.valueOf(streak);
            label = "racha en riesgo";
            message = "Anota un gasto o ingreso hoy para no perderla.";
            cta = true;
        } else {
            happy = true;
            flameOn = false;
            number = "0";
            label = "empieza tu racha";
            message = "Anota algo hoy y enciende la llama.";
            cta = true;
        }

        int[] big = manager.getAppWidgetIds(new ComponentName(context, QuickWidget.class));
        for (int id : big) {
            RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.widget_myfinance);
            v.setImageViewResource(R.id.widget_rufo, happy ? R.drawable.ic_rufo_happy : R.drawable.ic_rufo_sad);
            v.setImageViewResource(R.id.widget_flame, flameOn ? R.drawable.ic_flame_on : R.drawable.ic_flame_off);
            v.setTextViewText(R.id.widget_streak, number);
            v.setTextViewText(R.id.widget_streak_label, label);
            v.setTextViewText(R.id.widget_message, message);
            v.setViewVisibility(R.id.row_buttons, cta ? View.GONE : View.VISIBLE);
            v.setViewVisibility(R.id.btn_cta, cta ? View.VISIBLE : View.GONE);
            v.setOnClickPendingIntent(R.id.widget_header, open(context, linked ? "/" : "/mas/ajustes", 4));
            v.setOnClickPendingIntent(R.id.btn_streak, open(context, linked ? "/mas/logros" : "/mas/ajustes", 3));
            v.setOnClickPendingIntent(R.id.btn_income, open(context, "/nuevo?tipo=income", 1));
            v.setOnClickPendingIntent(R.id.btn_expense, open(context, "/nuevo?tipo=expense", 2));
            v.setOnClickPendingIntent(R.id.btn_cta, open(context, "/nuevo?tipo=expense", 5));
            manager.updateAppWidget(id, v);
        }
        int[] small = manager.getAppWidgetIds(new ComponentName(context, QuickWidgetSmall.class));
        for (int id : small) {
            RemoteViews v = new RemoteViews(context.getPackageName(), R.layout.widget_small);
            v.setImageViewResource(R.id.widget_rufo, happy ? R.drawable.ic_rufo_happy : R.drawable.ic_rufo_sad);
            v.setImageViewResource(R.id.widget_flame, flameOn ? R.drawable.ic_flame_on : R.drawable.ic_flame_off);
            v.setTextViewText(R.id.widget_streak, number);
            // Tocar a Rufo anota un gasto si falta anotar; si ya anotó, abre el Inicio
            v.setOnClickPendingIntent(R.id.widget_header, open(context, !linked ? "/mas/ajustes" : cta ? "/nuevo?tipo=expense" : "/", 6));
            v.setOnClickPendingIntent(R.id.btn_streak, open(context, linked ? "/mas/logros" : "/mas/ajustes", 7));
            manager.updateAppWidget(id, v);
        }
    }

    /** Dibuja con lo guardado, consulta la nube y vuelve a dibujar. */
    static void refresh(Context context, AppWidgetManager manager, final PendingResult result) {
        render(context, manager);
        final String code = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("code", null);
        if (code == null) {
            if (result != null) result.finish();
            return;
        }
        final Context app = context.getApplicationContext();
        final AppWidgetManager m = manager;
        new Thread(new Runnable() {
            @Override
            public void run() {
                if (fetch(app, code)) render(app, m);
                if (result != null) result.finish();
            }
        }).start();
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] appWidgetIds) {
        refresh(context, manager, goAsync());
    }

    /** Para refrescar desde otras clases (al vincular o al fijar un widget). */
    static void refreshAll(Context context) {
        refresh(context, AppWidgetManager.getInstance(context), null);
    }
}
