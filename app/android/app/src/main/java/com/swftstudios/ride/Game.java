package com.swftstudios.ride;

import android.Manifest;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.*;

/** The Android app: the game in one web view. It keeps the website's own address, so sign-in, saves and riding online work as in a browser,
 *  but its files come from inside the app. Only /api/ and films in the website's store go out to the internet. See docs/apps.md. */
public class Game extends Activity {
  static final String HOME = "https://" + BuildConfig.HOST;
  static final Map<String, String> TYPES = Map.of("html", "text/html", "js", "text/javascript", "css", "text/css", "json", "application/json", "webp", "image/webp", "png", "image/png", "jpg", "image/jpeg", "mp3", "audio/mpeg", "woff2", "font/woff2");
  WebView web;
  PermissionRequest asking;
  ValueCallback<Uri[]> choosing;

  @Override protected void onCreate(Bundle saved) {
    super.onCreate(saved);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    web.setBackgroundColor(Color.rgb(5, 9, 18));
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportMultipleWindows(false); s.setTextZoom(100);
    WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);
    web.setWebViewClient(new Files());
    web.setWebChromeClient(new Asks());
    web.addJavascriptInterface(new Phone(), "SteezPhone");
    if (saved == null) web.loadUrl(HOME + "/play"); else web.restoreState(saved);
  }

  class Files extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if (!"https".equals(u.getScheme()) || !BuildConfig.HOST.equals(u.getHost())) return null;
      String path = u.getPath() == null ? "/" : u.getPath();
      if (path.equals("/api/live")) return missing(); // new versions come as a new app
      if (path.startsWith("/api/")) return null; // the web view asks the server itself, with its cookies
      if (path.equals("/") || path.equals("/play")) path = "/index.html"; else if (path.equals("/library")) path = "/library.html";
      try {
        InputStream in = getAssets().open("www" + path);
        String type = TYPES.getOrDefault(path.substring(path.lastIndexOf('.') + 1), "application/octet-stream");
        return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, 200, "OK", Map.of("cache-control", "no-store", "x-content-type-options", "nosniff"), in);
      } catch (IOException e) { return path.startsWith("/media/") ? null : missing(); }
    }
    WebResourceResponse missing() { return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", Map.of("cache-control", "no-store"), new ByteArrayInputStream(new byte[0])); }

    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if ("https".equals(u.getScheme()) && BuildConfig.HOST.equals(u.getHost())) return false;
      if ("https".equals(u.getScheme()) || "mailto".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
      return true;
    }

    // The phone may close the page when it runs out of memory. Start it again instead of closing the app.
    @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
  }

  class Asks extends WebChromeClient {
    @Override public void onPermissionRequest(PermissionRequest r) {
      if (!BuildConfig.HOST.equals(r.getOrigin().getHost())) { r.deny(); return; }
      List<String> need = new ArrayList<>();
      for (String what : r.getResources()) {
        if (what.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) need.add(Manifest.permission.CAMERA);
        else if (what.equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) need.add(Manifest.permission.RECORD_AUDIO);
        else { r.deny(); return; }
      }
      need.removeIf(p -> checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED);
      if (need.isEmpty()) r.grant(r.getResources()); else { if (asking != null) asking.deny(); asking = r; requestPermissions(need.toArray(new String[0]), 1); }
    }
    @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> to, FileChooserParams p) {
      if (choosing != null) choosing.onReceiveValue(null);
      choosing = to;
      try { startActivityForResult(p.createIntent(), 2); } catch (Exception e) { choosing = null; return false; }
      return true;
    }
  }

  @Override public void onRequestPermissionsResult(int code, String[] what, int[] got) {
    if (asking == null) return;
    boolean ok = got.length > 0; for (int g : got) ok &= g == PackageManager.PERMISSION_GRANTED;
    if (ok) asking.grant(asking.getResources()); else asking.deny();
    asking = null;
  }
  @Override protected void onActivityResult(int code, int result, Intent data) {
    if (code != 2 || choosing == null) return;
    choosing.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data)); choosing = null;
  }

  /** What app/shell.js calls: saving a film or picture, and Android's share sheet. Only the game's own pages are ever loaded here. */
  class Phone {
    Uri file; OutputStream out; String type;
    @JavascriptInterface public synchronized void begin(String name, String kind) throws IOException {
      type = kind.split(";")[0];
      ContentValues v = new ContentValues();
      v.put(MediaStore.MediaColumns.DISPLAY_NAME, name.replaceAll("[^\\w .()-]", "-")); v.put(MediaStore.MediaColumns.MIME_TYPE, type); v.put(MediaStore.MediaColumns.IS_PENDING, 1);
      file = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
      if (file == null) throw new IOException("no place to save");
      out = getContentResolver().openOutputStream(file);
    }
    @JavascriptInterface public synchronized void add(String piece) throws IOException { out.write(Base64.decode(piece, Base64.DEFAULT)); }
    @JavascriptInterface public synchronized void end(boolean share) throws IOException {
      out.close();
      ContentValues v = new ContentValues(); v.put(MediaStore.MediaColumns.IS_PENDING, 0); getContentResolver().update(file, v, null, null);
      if (share) show(new Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, file).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
      else runOnUiThread(() -> Toast.makeText(Game.this, "Saved to Downloads", Toast.LENGTH_SHORT).show());
    }
    @JavascriptInterface public void share(String text) { show(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)); }
    void show(Intent i) { runOnUiThread(() -> startActivity(Intent.createChooser(i, null))); }
  }

  @SuppressWarnings("deprecation") @Override public void onWindowFocusChanged(boolean on) {
    if (on) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }
  @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
  @Override protected void onPause() { super.onPause(); web.onPause(); CookieManager.getInstance().flush(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
  @SuppressWarnings("deprecation") @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); }
}
