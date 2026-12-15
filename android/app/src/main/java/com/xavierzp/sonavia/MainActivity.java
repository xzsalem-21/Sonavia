/*
 * SONAVIA · Sonido, imagen y libertad.
 * 2026 (C) Xavier Z.P. Todos los derechos reservados.
 *
 * App Android: muestra SONAVIA en un WebView y le da acceso permanente a las
 * carpetas que elijas (Storage Access Framework). Un permiso por carpeta, una
 * sola vez, sin copias: los archivos se leen desde donde están.
 */
package com.xavierzp.sonavia;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.UriPermission;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.provider.DocumentsContract;
import android.view.View;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import org.json.JSONArray;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private static final int REQ_TREE = 41;
    private static final int REQ_FILES = 42;
    private static final int BG = Color.rgb(5, 6, 13);
    private static final String[] COLS = {
            DocumentsContract.Document.COLUMN_DOCUMENT_ID,
            DocumentsContract.Document.COLUMN_DISPLAY_NAME,
            DocumentsContract.Document.COLUMN_MIME_TYPE,
            DocumentsContract.Document.COLUMN_SIZE,
            DocumentsContract.Document.COLUMN_LAST_MODIFIED
    };

    private static LocalServer server;
    private WebView web;
    private FrameLayout root;
    private String pendingPickId;
    private ValueCallback<Uri[]> fileCallback;
    private View customView;
    private WebChromeClient.CustomViewCallback customCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window w = getWindow();
        w.setStatusBarColor(BG);
        w.setNavigationBarColor(BG);

        if (server == null) {
            server = new LocalServer(getApplicationContext());
            server.start();
        }

        root = new FrameLayout(this);
        root.setBackgroundColor(BG);
        web = new WebView(this);
        web.setBackgroundColor(BG);
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setUserAgentString(s.getUserAgentString() + " SonaviaApp/2.0");

        web.addJavascriptInterface(new Bridge(), "SonaviaAndroid");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("127.0.0.1".equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"audio/*", "video/*"});
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try {
                    startActivityForResult(i, REQ_FILES);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }

            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (customView != null) { callback.onCustomViewHidden(); return; }
                customView = view;
                customCallback = callback;
                root.addView(view, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
                web.setVisibility(View.GONE);
                immersive(true);
            }

            @Override
            public void onHideCustomView() { exitFullscreen(); }
        });

        web.loadUrl(server.baseUrl() + "/index.html");
    }

    @SuppressWarnings("deprecation")
    private void immersive(boolean on) {
        View d = getWindow().getDecorView();
        d.setSystemUiVisibility(on
                ? View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                : 0);
    }

    private void exitFullscreen() {
        if (customView == null) return;
        root.removeView(customView);
        customView = null;
        web.setVisibility(View.VISIBLE);
        immersive(false);
        if (customCallback != null) customCallback.onCustomViewHidden();
        customCallback = null;
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (customView != null) { exitFullscreen(); return; }
        if (web != null && web.canGoBack()) { web.goBack(); return; }
        moveTaskToBack(true); // la música sigue sonando
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILES) {
            Uri[] out = null;
            if (resultCode == RESULT_OK && data != null) {
                ClipData clip = data.getClipData();
                if (clip != null) {
                    out = new Uri[clip.getItemCount()];
                    for (int i = 0; i < out.length; i++) out[i] = clip.getItemAt(i).getUri();
                } else if (data.getData() != null) {
                    out = new Uri[]{data.getData()};
                }
            }
            if (fileCallback != null) fileCallback.onReceiveValue(out);
            fileCallback = null;
            return;
        }
        if (requestCode == REQ_TREE) {
            String id = pendingPickId;
            pendingPickId = null;
            if (id == null) return;
            if (resultCode != RESULT_OK || data == null || data.getData() == null) { reply(id, null); return; }
            Uri tree = data.getData();
            try {
                getContentResolver().takePersistableUriPermission(tree, Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } catch (Exception ignored) { }
            try {
                JSONObject o = new JSONObject();
                o.put("uri", tree.toString());
                o.put("name", treeName(tree));
                reply(id, o.toString());
            } catch (Exception e) {
                reply(id, null);
            }
        }
    }

    /** Devuelve el resultado a JavaScript: SonaviaNative.done(id, json) */
    private void reply(final String id, final String json) {
        final String js = "window.SonaviaNative && SonaviaNative.done(" + JSONObject.quote(id) + "," + (json == null ? "null" : JSONObject.quote(json)) + ")";
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
    }

    private String treeName(Uri tree) {
        String docId = DocumentsContract.getTreeDocumentId(tree);
        Uri doc = DocumentsContract.buildDocumentUriUsingTree(tree, docId);
        try (Cursor c = getContentResolver().query(doc, new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) return c.getString(0);
        } catch (Exception ignored) { }
        int k = docId.lastIndexOf(':');
        String last = k >= 0 ? docId.substring(k + 1) : docId;
        if (last.contains("/")) last = last.substring(last.lastIndexOf('/') + 1);
        return last.isEmpty() ? "Almacenamiento" : last;
    }

    private void walk(Uri tree, String docId, String prefix, JSONArray out, int depth) throws Exception {
        if (depth > 24) return;
        Uri kids = DocumentsContract.buildChildDocumentsUriUsingTree(tree, docId);
        try (Cursor c = getContentResolver().query(kids, COLS, null, null, null)) {
            if (c == null) return;
            while (c.moveToNext()) {
                String id = c.getString(0), name = c.getString(1), mime = c.getString(2);
                if (id == null || name == null || name.startsWith(".")) continue;
                String path = prefix.isEmpty() ? name : prefix + "/" + name;
                if (DocumentsContract.Document.MIME_TYPE_DIR.equals(mime)) {
                    walk(tree, id, path, out, depth + 1);
                    continue;
                }
                if (!LocalServer.isWanted(name)) continue;
                JSONObject o = new JSONObject();
                o.put("path", path);
                o.put("name", name);
                o.put("size", c.isNull(3) ? 0 : c.getLong(3));
                o.put("mtime", c.isNull(4) ? 0 : c.getLong(4));
                o.put("uri", DocumentsContract.buildDocumentUriUsingTree(tree, id).toString());
                out.put(o);
            }
        }
    }

    /** Puente para JavaScript: window.SonaviaAndroid */
    public class Bridge {
        @JavascriptInterface
        public void pickFolder(final String id) {
            runOnUiThread(() -> {
                pendingPickId = id;
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
                try {
                    startActivityForResult(i, REQ_TREE);
                } catch (Exception e) {
                    pendingPickId = null;
                    reply(id, null);
                }
            });
        }

        @JavascriptInterface
        public boolean hasFolder(String uri) {
            if (uri == null) return false;
            for (UriPermission p : getContentResolver().getPersistedUriPermissions()) {
                if (p.isReadPermission() && uri.equals(p.getUri().toString())) return true;
            }
            return false;
        }

        @JavascriptInterface
        public void releaseFolder(String uri) {
            try {
                getContentResolver().releasePersistableUriPermission(Uri.parse(uri), Intent.FLAG_GRANT_READ_URI_PERMISSION);
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public String token() { return server.token; }

        @JavascriptInterface
        public String version() { return "2.0 · 2026 (C) Xavier Z.P."; }

        @JavascriptInterface
        public void scanFolder(final String uri, final String id) {
            new Thread(() -> {
                try {
                    Uri tree = Uri.parse(uri);
                    JSONArray out = new JSONArray();
                    walk(tree, DocumentsContract.getTreeDocumentId(tree), "", out, 0);
                    JSONObject o = new JSONObject();
                    o.put("files", out);
                    reply(id, o.toString());
                } catch (Exception e) {
                    reply(id, null);
                }
            }, "sonavia-scan").start();
        }
    }
}
