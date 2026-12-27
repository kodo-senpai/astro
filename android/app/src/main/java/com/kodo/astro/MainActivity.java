package com.kodo.astro;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.util.ArrayList;

/**
 * MyDivineAstro Android wrapper: loads the live PWA in a WebView and adds a native speech-recognition bridge.
 * The web app calls window.AndroidApp.startVoiceInput() from its mic button; results come back through
 * window.onNativeVoice(text) / window.onNativeVoiceCancel() / window.onNativeVoiceError(code).
 */
public class MainActivity extends Activity {
    private static final String APP_URL = "https://astro-dtx.pages.dev/app/";
    private static final String APP_HOST = "astro-dtx.pages.dev";
    private static final int REQ_MIC_PERMISSION = 4101;
    private static final int REQ_VOICE_INPUT = 4102;
    private static final String OFFLINE_HTML =
            "<!doctype html><html lang='en'><head><meta charset='utf-8'>" +
            "<meta name='viewport' content='width=device-width,initial-scale=1'><title>MyDivineAstro — Offline</title>" +
            "<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;" +
            "background:#FDF3E7;color:#1B1A17;font-family:system-ui,sans-serif;padding:20px}" +
            ".c{max-width:380px;width:100%;background:#FFFDF8;border:3px solid #1B1A17;border-radius:22px;box-shadow:6px 6px 0 #1B1A17;padding:26px 22px;text-align:center}" +
            ".e{display:inline-block;font-size:.72rem;font-weight:700;letter-spacing:.06em;background:#FFD84D;border:2px solid #1B1A17;border-radius:99px;padding:3px 10px;box-shadow:2px 2px 0 #1B1A17}" +
            "h1{font-size:1.45rem;margin:14px 0 6px}p{font-size:.9rem;line-height:1.6;color:#5C5446;margin:0 0 16px}" +
            "button{font:inherit;font-weight:700;border:2.5px solid #1B1A17;border-radius:13px;background:#FF6B5E;padding:11px 18px;box-shadow:3px 3px 0 #1B1A17;cursor:pointer}" +
            "</style></head><body><div class='c'><span class='e'>OFFLINE</span><h1>No internet connection</h1>" +
            "<p>Connect to the internet once to open MyDivineAstro. After that the app works offline too.</p>" +
            "<button onclick=\"location.href='" + APP_URL + "'\">Try again</button></div></body></html>";

    private WebView webView;
    private String voiceLang = "en-IN";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window window = getWindow();
        window.setStatusBarColor(Color.parseColor("#FFD84D"));
        window.setNavigationBarColor(Color.parseColor("#FDF3E7"));
        View decor = window.getDecorView();
        int flags = decor.getSystemUiVisibility() | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        decor.setSystemUiVisibility(flags);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#FDF3E7"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(webView);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setUserAgentString(s.getUserAgentString() + " AstroAndroid/1.0");

        webView.addJavascriptInterface(new AstroBridge(), "AndroidApp");
        webView.setWebViewClient(new AstroWebViewClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                Uri origin = request.getOrigin();
                String host = origin != null && origin.getHost() != null ? origin.getHost() : "";
                if (isAppHost(host)) request.grant(request.getResources());
                else request.deny();
            }
        });

        webView.loadUrl(APP_URL);
    }

    private boolean isAppHost(String host) {
        return APP_HOST.equals(host) || host.endsWith("." + APP_HOST)
                || "localhost".equals(host) || "127.0.0.1".equals(host);
    }

    private void openExternal(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException ignored) {
            // No browser installed — nothing to do.
        }
    }

    private class AstroWebViewClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String scheme = uri.getScheme() == null ? "" : uri.getScheme();
            String host = uri.getHost() == null ? "" : uri.getHost();
            if ("https".equals(scheme) && isAppHost(host)) return false;
            if ("http".equals(scheme) || "https".equals(scheme)) {
                openExternal(uri);
                return true;
            }
            return true;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) {
                view.loadDataWithBaseURL(APP_URL, OFFLINE_HTML, "text/html", "UTF-8", null);
            }
        }
    }

    // ---------- Native voice input bridge ----------
    private class AstroBridge {
        @JavascriptInterface
        public void startVoiceInput(final String lang) {
            voiceLang = (lang != null && lang.toLowerCase().startsWith("hi")) ? "hi-IN" : "en-IN";
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    requestVoice();
                }
            });
        }
    }

    private void requestVoice() {
        if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, REQ_MIC_PERMISSION);
            return;
        }
        launchVoiceRecognizer();
    }

    private void launchVoiceRecognizer() {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        final boolean hindi = voiceLang.startsWith("hi");
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, voiceLang);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, voiceLang);
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, hindi ? "MyDivineAstro से पूछें…" : "Ask MyDivineAstro…");
        if (intent.resolveActivity(getPackageManager()) == null) {
            callJs("onNativeVoiceError", JSONObject.quote("no_speech_service"));
            return;
        }
        try {
            startActivityForResult(intent, REQ_VOICE_INPUT);
        } catch (ActivityNotFoundException e) {
            callJs("onNativeVoiceError", JSONObject.quote("no_speech_service"));
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_MIC_PERMISSION) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                launchVoiceRecognizer();
            } else {
                callJs("onNativeVoiceError", JSONObject.quote("mic_denied"));
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQ_VOICE_INPUT) return;
        if (resultCode == RESULT_OK && data != null) {
            ArrayList<String> results = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (results != null && !results.isEmpty() && results.get(0) != null && !results.get(0).trim().isEmpty()) {
                callJs("onNativeVoice", JSONObject.quote(results.get(0)));
            } else {
                callJs("onNativeVoiceCancel", "");
            }
        } else {
            callJs("onNativeVoiceCancel", "");
        }
    }

    private void callJs(final String fn, final String arg) {
        if (webView == null) return;
        final String script = "window." + fn + " && window." + fn + "(" + arg + ");";
        webView.post(new Runnable() {
            @Override
            public void run() {
                if (webView != null) webView.evaluateJavascript(script, null);
            }
        });
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidApp");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
