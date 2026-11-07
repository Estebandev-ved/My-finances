# Compila el APK. Pone esta carpeta en el PATH para que Bubblewrap encuentre gradlew.bat.
$env:Path = "$PSScriptRoot;$env:Path"
$env:JAVA_HOME = 'C:\jdk17'
Set-Location $PSScriptRoot
$utf8 = New-Object Text.UTF8Encoding($false)

# Gradle deja un proceso abierto que bloquea los archivos de la compilación anterior: se cierra antes de regenerar.
if (Test-Path .\gradlew.bat) { .\gradlew.bat --stop | Out-Null }

# La app web lee ?apk=VERSIÓN al abrirse desde el APK para avisar cuando hay un APK más nuevo.
$manifest = [IO.File]::ReadAllText("$PSScriptRoot\twa-manifest.json")
$version = [regex]::Match($manifest, '"appVersion":\s*"([^"]+)"').Groups[1].Value
$manifest = [regex]::Replace($manifest, '"startUrl":\s*"[^"]*"', "`"startUrl`": `"/?apk=$version`"")
[IO.File]::WriteAllText("$PSScriptRoot\twa-manifest.json", $manifest, $utf8)

# Regenera el proyecto desde twa-manifest.json
npx bubblewrap update --skipVersionUpgrade --manifest=./twa-manifest.json

# 1) Apaga la minificación (R8): con ella la app se cierra al abrir ("Component class R.u does not exist").
$gradle = Join-Path $PSScriptRoot 'app\build.gradle'
[IO.File]::WriteAllText($gradle, [IO.File]::ReadAllText($gradle).Replace('minifyEnabled true', 'minifyEnabled false'), $utf8)

# 2) Widget de la pantalla de inicio (archivos en android\extras): se copian al proyecto y se declara en el manifiesto.
$main = Join-Path $PSScriptRoot 'app\src\main'
Copy-Item "$PSScriptRoot\extras\res\*" "$main\res" -Recurse -Force
Copy-Item "$PSScriptRoot\extras\java\QuickWidget.java" "$main\java\app\myfinance\twa\" -Force
Copy-Item "$PSScriptRoot\extras\java\QuickWidgetSmall.java" "$main\java\app\myfinance\twa\" -Force
Copy-Item "$PSScriptRoot\extras\java\WidgetLinkActivity.java" "$main\java\app\myfinance\twa\" -Force
$androidManifest = Join-Path $main 'AndroidManifest.xml'
$xml = [IO.File]::ReadAllText($androidManifest)
if ($xml -notmatch 'QuickWidget') {
    $receiver = '<receiver android:name=".QuickWidget" android:exported="true" android:label="Myfinance"><intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE"/></intent-filter><meta-data android:name="android.appwidget.provider" android:resource="@xml/myfinance_widget_info"/></receiver>'
    $xml = $xml.Replace('</application>', "$receiver`r`n    </application>")
}
# Widget compacto 2x2 (se puede elegir al vincular)
if ($xml -notmatch 'QuickWidgetSmall') {
    $small = '<receiver android:name=".QuickWidgetSmall" android:exported="true" android:label="Myfinance compacto"><intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE"/></intent-filter><meta-data android:name="android.appwidget.provider" android:resource="@xml/myfinance_widget_small_info"/></receiver>'
    $xml = $xml.Replace('</application>', "$small`r`n    </application>")
}
# Vinculación del widget: Ajustes de la app abre myfinance://link?code=… y esta actividad guarda el código
if ($xml -notmatch 'WidgetLinkActivity') {
    $link = '<activity android:name=".WidgetLinkActivity" android:exported="true" android:theme="@android:style/Theme.Translucent.NoTitleBar" android:excludeFromRecents="true"><intent-filter><action android:name="android.intent.action.VIEW"/><category android:name="android.intent.category.DEFAULT"/><category android:name="android.intent.category.BROWSABLE"/><data android:scheme="myfinance" android:host="link"/></intent-filter></activity>'
    $xml = $xml.Replace('</application>', "$link`r`n    </application>")
}
# El widget consulta la racha en la nube: necesita internet
if ($xml -notmatch 'android.permission.INTERNET') {
    $xml = [regex]::Replace($xml, '(<manifest[^>]*>)', '$1' + "`r`n    <uses-permission android:name=`"android.permission.INTERNET`"/>", 1)
}
[IO.File]::WriteAllText($androidManifest, $xml, $utf8)

npx bubblewrap build --skipPwaValidation
