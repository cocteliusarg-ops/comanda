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
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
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
    static final int REQ_CAMARA = 43;
    static final int REQ_GALERIA = 44;
    private long fotoPara = 0;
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
    volatile String irA = "";
    private volatile byte[] respaldoPendiente = null;

    /** Lo llama la pantalla con la contraseña del respaldo elegido. */
    int restaurarPendiente(String clave) {
        byte[] b = respaldoPendiente;
        if (b == null) return -2;
        try {
            int n = Respaldo.restaurar(this, b, clave);
            respaldoPendiente = null;
            Reminder.schedule(this);
            ComandaWidget.refrescar(this);
            return n;
        } catch (Respaldo.ClaveIncorrecta e) {
            return -1;
        } catch (Exception e) {
            respaldoPendiente = null;
            return -2;
        }
    }
    static final long LOCK_AFTER_MS = 60_000;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        leerIr(getIntent());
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
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return !HOST.equals(req.getUrl().getHost()); // no se abre ninguna página de afuera
            }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                return serve(req.getUrl());
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(this), "Android");
        loadApp();

        Reminder.ensureChannel(this);
        Reminder.schedule(this);
    }

    // ---------- pantallas: las del APK o las actualizadas ----------

    static final String HOST = "appassets.androidplatform.net";
    private volatile boolean webOk = false;

    void loadApp() {
        webOk = false;
        main.post(() -> web.loadUrl("https://" + HOST + "/index.html"));
        if (Updater.activeWebDir(this) != null) {
            // si las pantallas nuevas no avisan que arrancaron, vuelvo a las del APK
            main.postDelayed(() -> {
                if (!webOk && Updater.activeWebDir(this) != null) {
                    Updater.rollback(this);
                    toast("La actualización de pantallas falló; volví a la versión anterior");
                    loadApp();
                }
            }, 12000);
        }
    }

    void webReady() { webOk = true; }

    private WebResourceResponse serve(Uri uri) {
        if (!HOST.equals(uri.getHost())) {
            return new WebResourceResponse("text/plain", "utf-8", 403, "Bloqueado", null, new java.io.ByteArrayInputStream(new byte[0]));
        }
        String path = uri.getPath() == null || uri.getPath().equals("/") ? "/index.html" : uri.getPath();
        if (path.contains("..")) return null;
        String mime = mime(path);
        try {
            java.io.File dir = Updater.activeWebDir(this);
            InputStream in;
            if (dir != null && new java.io.File(dir, path).isFile()) in = Updater.open(new java.io.File(dir, path));
            else in = getAssets().open("www" + path);
            WebResourceResponse r = new WebResourceResponse(mime, mime.startsWith("text") || mime.contains("javascript") ? "utf-8" : null, in);
            java.util.Map<String, String> h = new java.util.HashMap<>();
            h.put("Cache-Control", "no-store");
            h.put("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'none'; frame-src 'none'");
            r.setResponseHeaders(h);
            return r;
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "No existe", null, new java.io.ByteArrayInputStream(new byte[0]));
        }
    }

    private static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".json")) return "application/json";
        return "application/octet-stream";
    }

    /** Revisa GitHub cada 6 horas como mucho; si hay pantallas nuevas, las aplica. */
    void autoUpdate(boolean force) {
        long last = Updater.prefs(this).getLong("ultima", 0);
        if (!force && System.currentTimeMillis() - last < 6 * 3600_000L) return;
        new Thread(() -> {
            org.json.JSONObject r = Updater.check(this);
            String st = r.optString("estado");
            if ("pantallas".equals(st)) {
                toast("Comanda se actualizó");
                loadApp();
            }
            js("window.__onUpdate && window.__onUpdate(" + org.json.JSONObject.quote(r.toString()) + ")");
        }).start();
    }

    void installUpdate() {
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            toast("Permite que Comanda instale sus actualizaciones y vuelve a tocar Instalar");
            main.post(() -> {
                try {
                    startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
                } catch (Exception ignored) {}
            });
            return;
        }
        toast("Descargando la versión nueva…");
        new Thread(() -> {
            String r = Updater.installApk(this);
            if (!"ok".equals(r)) toast("No pude descargar la versión nueva. Prueba de nuevo más tarde.");
        }).start();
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
        autoUpdate(false);
        Cotiz.actualizar(this, false, (ok) -> { if (ok) js("window.__onCotiz && window.__onCotiz(true)"); });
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
            try { askBiometric(); }
            catch (Exception e) { asking = false; askKeyguard(); }
        } else {
            askKeyguard();
        }
    }

    private void askBiometric() {
        {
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
        }
    }

    /** Si la huella no se puede usar, pido el PIN o patrón del teléfono. */
    private void askKeyguard() {
        {
            android.app.KeyguardManager km = (android.app.KeyguardManager) getSystemService(KEYGUARD_SERVICE);
            if (km == null || !km.isDeviceSecure()) { unlocked = true; showContent(true); return; }
            @SuppressWarnings("deprecation")
            Intent i = km.createConfirmDeviceCredentialIntent("Abrir Comanda", "Usa el PIN o patrón del teléfono");
            if (i == null) { unlocked = true; showContent(true); return; }
            asking = true;
            startActivityForResult(i, REQ_UNLOCK);
        }
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        leerIr(i);
    }

    /** Un aviso puede pedir abrir una pestaña (por ejemplo, Mes para los vencimientos). */
    private void leerIr(Intent i) {
        String t = i == null ? null : i.getStringExtra("ir");
        if (t != null && t.matches("hoy|mes|bancos|ajustes")) irA = t;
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

    /** Foto del ticket: con la cámara o desde la galería. Queda solo en el teléfono. */
    void tomarFoto(long id, boolean camara) {
        main.post(() -> {
            fotoPara = id;
            try {
                if (camara) {
                    //noinspection ResultOfMethodCallIgnored
                    Fotos.temporal(this).delete();
                    Intent i = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
                    i.putExtra(android.provider.MediaStore.EXTRA_OUTPUT, FotoProvider.CAMARA);
                    i.setClipData(android.content.ClipData.newRawUri("", FotoProvider.CAMARA));
                    i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivityForResult(i, REQ_CAMARA);
                } else {
                    Intent i = android.os.Build.VERSION.SDK_INT >= 33
                            ? new Intent(android.provider.MediaStore.ACTION_PICK_IMAGES)
                            : new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE);
                    if (android.os.Build.VERSION.SDK_INT >= 33) i.setType("image/*");
                    startActivityForResult(i, REQ_GALERIA);
                }
            } catch (Exception e) {
                toast(camara ? "No encontré la cámara" : "No encontré la galería");
                js("window.__onFoto && window.__onFoto(" + id + ", false)");
            }
        });
    }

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
        if (req == REQ_CAMARA || req == REQ_GALERIA) {
            final long id = fotoPara;
            fotoPara = 0;
            final Uri src = req == REQ_CAMARA ? Uri.fromFile(Fotos.temporal(this)) : (data == null ? null : data.getData());
            if (res != RESULT_OK || src == null || id <= 0 || (req == REQ_CAMARA && !Fotos.temporal(this).exists())) {
                js("window.__onFoto && window.__onFoto(" + id + ", false)");
                return;
            }
            new Thread(() -> {
                boolean ok = Fotos.guardar(this, src, id);
                if (!ok) toast("No pude guardar la foto");
                js("window.__onFoto && window.__onFoto(" + id + ", " + ok + ")");
            }).start();
            return;
        }
        if (req != REQ_IMPORT || res != RESULT_OK || data == null || data.getData() == null) return;
        Uri uri = data.getData();
        new Thread(() -> {
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
                byte[] buf = new byte[65536];
                int k;
                long total = 0;
                while ((k = in.read(buf)) > 0) {
                    total += k;
                    if (total > Respaldo.MAXIMO) throw new Exception("muy grande");
                    bo.write(buf, 0, k);
                }
                byte[] bytes = bo.toByteArray();
                if (Respaldo.esCifrado(bytes)) {
                    respaldoPendiente = bytes;
                    js("window.__onBackupPass && window.__onBackupPass()");
                    return;
                }
                int n = Store.get(this).restore(new String(bytes, StandardCharsets.UTF_8));
                Reminder.schedule(this);
                toast("Respaldo cargado: " + n + " movimientos");
                js("window.__onImported && window.__onImported(" + n + ")");
            } catch (Exception e) {
                toast("Ese archivo no es un respaldo de Comanda");
            }
        }).start();
    }

}
