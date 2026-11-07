package app.myfinance.twa;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;

/** Versión compacta (2x2) del widget: solo Rufo y la llama. Comparte datos y dibujo con QuickWidget. */
public class QuickWidgetSmall extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] appWidgetIds) {
        QuickWidget.refresh(context, manager, goAsync());
    }
}
