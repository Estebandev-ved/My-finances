package app.myfinance.twa;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.widget.Toast;

import java.util.regex.Pattern;

/**
 * Recibe `myfinance://link?code=…&pin=big|small` desde la app: guarda el código secreto del widget y, si la persona
 * eligió un estilo, le pide a Android fijarlo en la pantalla de inicio (Android muestra su aviso "Agregar widget" y
 * la persona confirma). No muestra pantalla propia.
 */
public class WidgetLinkActivity extends Activity {
    private static final Pattern CODE = Pattern.compile("^[a-f0-9]{32}$");

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Uri data = getIntent() == null ? null : getIntent().getData();
        String code = data == null ? null : data.getQueryParameter("code");
        String pin = data == null ? null : data.getQueryParameter("pin");
        if (code != null && CODE.matcher(code).matches()) {
            getSharedPreferences(QuickWidget.PREFS, Context.MODE_PRIVATE).edit().putString("code", code).remove("day").apply();
            QuickWidget.refreshAll(getApplicationContext());
            boolean asked = false;
            if (pin != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                AppWidgetManager m = AppWidgetManager.getInstance(this);
                if (m.isRequestPinAppWidgetSupported()) {
                    Class<?> cls = "small".equals(pin) ? QuickWidgetSmall.class : QuickWidget.class;
                    asked = m.requestPinAppWidget(new ComponentName(this, cls), null, null);
                }
            }
            if (!asked) Toast.makeText(this, pin != null ? "Vinculado. Agrega el widget Myfinance desde tu pantalla de inicio." : "Widget vinculado", Toast.LENGTH_LONG).show();
        }
        finish();
    }
}
