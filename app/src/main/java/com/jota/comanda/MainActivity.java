package com.jota.comanda;

import android.Manifest;
import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.CancellationSignal;
import android.view.Gravity;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.lang.ref.WeakReference;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {

    static final int REQ_IMPORT = 41;
    static final int REQ_UNLOCK = 42;
    static final int BG = 0xFF0E0C0F;

    private static WeakReference<MainActivity> current = new WeakReference<>(null);
    private static final Handler main = new Handler(Looper.getMainLooper());

    WebView web;
    private FrameLayout root;
    private LinearLayout lockView;
    private boolean unlocked = false;
    private long leftAt = 0;
    private boolean asking = false;
    private long lastEnd = 0;
    static final long LOCK_AFTER_MS = 60_000;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Window w = getWindow();
        w.setStatusBarColor(BG);
        w.setNavigationBarColor(BG);
        if (Build.VERSION.SDK_INT >= 30) w.setDecorFitsSystemWindows(false);

        root = new FrameLayout(this);
        root.setBackgroundColor(BG);
        web = new WebView(this);
        web.setBackgroundColor(BG);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        root.addView(buildLockView(), new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        root.setOnApplyWindowInsetsListener((v, insets) -> {
            int top, bottom;
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets s = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                android.graphics.Insets ime = insets.getInsets(WindowInsets.Type.ime());
                top = s.top;
                bottom = Math.max(s.bottom, ime.bottom);
            } else {
                top = insets.getSystemWindowInsetTop();
                bottom = insets.getSystemWindowInsetBottom();
            }
            v.setPadding(0, top, 0, bottom);
            return insets;
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        // la app solo abre sus propias pantallas: nada de archivos del teléfono ni páginas de internet
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setSaveFormData(false);
        s.setTextZoom(100);
        WebView.setWebContentsDebuggingEnabled(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return !url.startsWith("file:///android_asset/");
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(this), "Android");
        web.loadUrl("file:///android_asset/www/index.html");

        Reminder.ensureChannel(this);
        Reminder.schedule(this);
    }

    @Override
    protected void onResume() {
        super.onResume();
        current = new WeakReference<>(this);
        applySecurity();
        if (lockEnabled() && (!unlocked || (leftAt > 0 && System.currentTimeMillis() - leftAt > LOCK_AFTER_MS))) {
            lock();
        } else {
            showContent(true);
        }
        js("window.__onResume && window.__onResume()");
    }

    @Override
    protected void onPause() {
        super.onPause();
        current = new WeakReference<>(null);
    }

    @Override
    protected void onStop() {
        super.onStop();
        leftAt = System.currentTimeMillis();
    }

    // ---------- seguridad ----------

    boolean lockEnabled() {
        return Store.get(this).settings().optBoolean("lock", true);
    }

    /** Ocultar en recientes y bloquear capturas, si lo activaste. */
    void applySecurity() {
        main.post(() -> {
            boolean secure = Store.get(this).settings().optBoolean("secure", false);
            if (secure) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
        });
    }

    private View buildLockView() {
        lockView = new LinearLayout(this);
        lockView.setOrientation(LinearLayout.VERTICAL);
        lockView.setGravity(Gravity.CENTER);
        lockView.setBackgroundColor(BG);
        lockView.setVisibility(View.GONE);
        lockView.setClickable(true);
        android.widget.ImageView logo = new android.widget.ImageView(this);
        logo.setImageResource(R.drawable.logo);
        int px = (int) (150 * getResources().getDisplayMetrics().density);
        logo.setLayoutParams(new LinearLayout.LayoutParams(px, px));
        lockView.addView(logo);
        TextView t = new TextView(this);
        t.setText("Comanda");
        t.setTextColor(0xFFF1DCA7);
        t.setTextSize(30);
        t.setGravity(Gravity.CENTER);
        TextView sub = new TextView(this);
        sub.setText("Tus gastos están bloqueados");
        sub.setTextColor(0xFFB8AFA6);
        sub.setTextSize(15);
        sub.setGravity(Gravity.CENTER);
        sub.setPadding(0, 12, 0, 40);
        Button b = new Button(this);
        b.setText("Desbloquear");
        b.setAllCaps(false);
        b.setTextColor(0xFF141114);
        b.setBackgroundColor(0xFFD8B46A);
        b.setPadding(60, 24, 60, 24);
        b.setOnClickListener(v -> askUnlock());
        lockView.addView(t);
        lockView.addView(sub);
        lockView.addView(b);
        return lockView;
    }

    private void showContent(boolean show) {
        main.post(() -> {
            web.setVisibility(show ? View.VISIBLE : View.INVISIBLE);
            lockView.setVisibility(show ? View.GONE : View.VISIBLE);
        });
    }

    private void lock() {
        unlocked = false;
        showContent(false);
        // si recién cancelaste, no te vuelvo a preguntar solo: queda el botón Desbloquear
        if (System.currentTimeMillis() - lastEnd > 2000) askUnlock();
    }

    private void askUnlock() {
        if (asking) return;
        if (Build.VERSION.SDK_INT >= 30) {
            int auth = BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL;
            BiometricManager bm = getSystemService(BiometricManager.class);
            if (bm == null || bm.canAuthenticate(auth) != BiometricManager.BIOMETRIC_SUCCESS) {
                // el teléfono no tiene bloqueo de pantalla: no hay con qué pedir la huella
                unlocked = true;
                showContent(true);
                toast("Activa un bloqueo de pantalla en el teléfono para proteger Comanda");
                return;
            }
            asking = true;
            BiometricPrompt p = new BiometricPrompt.Builder(this)
                    .setTitle("Abrir Comanda")
                    .setSubtitle("Usa tu huella, cara o PIN del teléfono")
                    .setAllowedAuthenticators(auth)
                    .build();
            p.authenticate(new CancellationSignal(), getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                @Override
                public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                    asking = false;
                    unlocked = true;
                    leftAt = 0;
                    showContent(true);
                    js("window.__onResume && window.__onResume()");
                }

                @Override
                public void onAuthenticationError(int code, CharSequence msg) {
                    asking = false; // queda bloqueada; el botón vuelve a pedirla
                    lastEnd = System.currentTimeMillis();
                }
            });
        } else {
            android.app.KeyguardManager km = (android.app.KeyguardManager) getSystemService(KEYGUARD_SERVICE);
            if (km == null || !km.isDeviceSecure()) { unlocked = true; showContent(true); return; }
            @SuppressWarnings("deprecation")
            Intent i = km.createConfirmDeviceCredentialIntent("Abrir Comanda", "Usa el PIN o patrón del teléfono");
            if (i == null) { unlocked = true; showContent(true); return; }
            asking = true;
            startActivityForResult(i, REQ_UNLOCK);
        }
    }

    /** Lo llama el lector de avisos cuando entra una comanda nueva. */
    static void notifyChanged() {
        main.post(() -> {
            MainActivity a = current.get();
            if (a != null) a.js("window.__onNew && window.__onNew()");
        });
    }

    void js(String code) {
        main.post(() -> { if (web != null) web.evaluateJavascript(code, null); });
    }

    void toast(String msg) {
        main.post(() -> Toast.makeText(this, msg, Toast.LENGTH_LONG).show());
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        web.evaluateJavascript("window.__back ? window.__back() : false", value -> {
            if (!"true".equals(value)) MainActivity.super.onBackPressed();
        });
    }

    // ---------- permisos ----------

    boolean listenerEnabled() {
        String flat = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
        if (flat == null) return false;
        ComponentName me = new ComponentName(this, GastoListener.class);
        for (String part : flat.split(":")) {
            ComponentName cn = ComponentName.unflattenFromString(part);
            if (cn != null && cn.equals(me)) return true;
        }
        return false;
    }

    void openListenerSettings() {
        main.post(() -> {
            try {
                startActivity(new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS"));
            } catch (Exception e) {
                startActivity(new Intent(Settings.ACTION_SETTINGS));
            }
        });
    }

    void openAppInfo() {
        main.post(() -> {
            try {
                startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName())));
            } catch (Exception e) {
                startActivity(new Intent(Settings.ACTION_SETTINGS));
            }
        });
    }

    boolean canPostNotifications() {
        if (Build.VERSION.SDK_INT < 33) return true;
        return checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
    }

    void askPostNotifications() {
        main.post(() -> {
            if (Build.VERSION.SDK_INT >= 33) requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 9);
        });
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        js("window.__onResume && window.__onResume()");
    }

    // ---------- respaldo ----------

    void pickBackup() {
        main.post(() -> {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("*/*");
            try { startActivityForResult(i, REQ_IMPORT); }
            catch (Exception e) { toast("No encontré un selector de archivos"); }
        });
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_UNLOCK) {
            asking = false;
            lastEnd = System.currentTimeMillis();
            if (res == RESULT_OK) { unlocked = true; leftAt = 0; showContent(true); }
            return;
        }
        if (req != REQ_IMPORT || res != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        new Thread(() -> {
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = r.readLine()) != null) sb.append(line).append('\n');
                int n = Store.get(this).restore(sb.toString());
                Reminder.schedule(this);
                toast("Respaldo cargado: " + n + " movimientos");
                js("window.__onImported && window.__onImported(" + n + ")");
            } catch (Exception e) {
                toast("Ese archivo no es un respaldo de Comanda");
            }
        }).start();
    }

}
