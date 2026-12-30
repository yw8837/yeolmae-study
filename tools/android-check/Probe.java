package kr.yeolmae.disposable.studyqa;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceError;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/** Unpublished, isolated test window. No native bridge, external navigation or login. */
public final class Probe extends Activity {
    WebView web;
    volatile boolean kakaoHandoff, googleHandoff;
    volatile int pageCount;
    volatile String launchScript;
    volatile int pageError;
    volatile String rendererExit;

    // Optional tests on a fresh emulator. Reuse only the public bytes of the
    // two drinks. Never hold WebView's request-dispatch thread during a delay.
    static final class SlowFile {
        final String url;
        final int limit;
        final java.util.concurrent.atomic.AtomicInteger calls = new java.util.concurrent.atomic.AtomicInteger();
        final java.util.concurrent.CountDownLatch entered, released;
        volatile long first;
        final StringBuffer events = new StringBuffer();
        final byte[] data;

        SlowFile(String filename, int limit) throws java.io.IOException {
            if (!"deck-ja-n5-01.mp3".equals(filename) && !"core-ja0-301.mp3".equals(filename))
                throw new IllegalArgumentException("Unexpected test clip");
            url = "https://study.studioyeolmae.com/voices/" + filename;
            this.limit = limit;
            entered = new java.util.concurrent.CountDownLatch(limit);
            released = new java.util.concurrent.CountDownLatch(limit);
            // Use the same published file as the player, with no app bridge,
            // redirects, cookies or cache shared with the WebView.
            java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(url).openConnection();
            c.setConnectTimeout(10000);
            c.setReadTimeout(12000);
            c.setInstanceFollowRedirects(false);
            c.setUseCaches(false);
            try {
                if (c.getResponseCode() != 200) throw new java.io.IOException("Clip HTTP " + c.getResponseCode());
                try (java.io.InputStream from=c.getInputStream()) {
                    data = from.readNBytes(65537);
                    if (data.length < 512 || data.length > 65536) throw new java.io.IOException("Unexpected clip size");
                }
            } finally {
                c.disconnect();
            }
        }

        private void log(int index, String event) {
            events.append("#" + index + " " + event + " "
                + (android.os.SystemClock.elapsedRealtime()-first) + "ms t" + Thread.currentThread().getId() + " ");
        }

        WebResourceResponse response(WebResourceRequest request) {
            if (!url.equals(request.getUrl().toString()) || !"GET".equals(request.getMethod())) return null;
            int index = calls.incrementAndGet();
            if (index == 1) first = android.os.SystemClock.elapsedRealtime();
            log(index, "request");
            if (index > limit) return null;
            entered.countDown();
            java.util.concurrent.CountDownLatch ready = new java.util.concurrent.CountDownLatch(1);
            new Thread(() -> {
                android.os.SystemClock.sleep(16500);
                log(index, "ready");
                ready.countDown();
                released.countDown();
            }, "study-delay").start();
            java.io.InputStream stream = new java.io.ByteArrayInputStream(data) {
                private void delayed() {
                    if (ready.getCount() == 0) return;
                    log(index, "read");
                    try {
                        ready.await(18, java.util.concurrent.TimeUnit.SECONDS);
                    } catch (InterruptedException interrupted) {
                        Thread.currentThread().interrupt();
                    }
                }
                @Override public int read() { delayed(); return super.read(); }
                @Override public int read(byte[] b) { return read(b, 0, b.length); }
                @Override public int read(byte[] b, int off, int len) { delayed(); return super.read(b, off, len); }
            };
            java.util.Map<String,String> headers = new java.util.HashMap<>();
            headers.put("Content-Length", Integer.toString(data.length));
            headers.put("Cache-Control", "no-store");
            return new WebResourceResponse("audio/mpeg", null, 200, "OK", headers, stream);
        }
    }

    volatile SlowFile slowFile;

    private WebResourceResponse intercept(WebResourceRequest request) {
        SlowFile file = slowFile;
        return file == null ? null : file.response(request);
    }

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        if (!Build.HARDWARE.equals("ranchu")) { finish(); return; }
        FrameLayout frame = new FrameLayout(this);
        frame.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            }
            return insets;
        });
        web = new WebView(this);
        // Keep only this disposable foreground window awake through a slow first load.
        web.setKeepScreenOn(true);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setMediaPlaybackRequiresUserGesture(true);
        if (getIntent().getBooleanExtra("slowCafe", false)) {
            android.webkit.ServiceWorkerController.getInstance().setServiceWorkerClient(new android.webkit.ServiceWorkerClient() {
                @Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                    return intercept(request);
                }
            });
        }
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return intercept(request);
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                rendererExit = detail.didCrash() ? "crashed" : "terminated";
                frame.removeView(view);
                view.destroy();
                return true;
            }
            @Override public void onPageCommitVisible(WebView view, String url) {
                if (launchScript != null && ("https://study.studioyeolmae.com/?lang=ja".equals(url)
                        || "https://study.studioyeolmae.com/".equals(url))) {
                    view.evaluateJavascript(launchScript, null);
                    launchScript = null;
                }
            }
            @Override public void onPageFinished(WebView view, String url) {
                if (url.startsWith("https://study.studioyeolmae.com/")) pageCount++;
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame() && "study.studioyeolmae.com".equals(request.getUrl().getHost()))
                    pageError = error.getErrorCode();
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                // Observe only the destination. Never load a provider page or log the query.
                if (request.isForMainFrame() && "https".equals(request.getUrl().getScheme())
                        && "kauth.kakao.com".equals(request.getUrl().getHost())
                        && "/oauth/authorize".equals(request.getUrl().getPath())) {
                    kakaoHandoff = true;
                    return true;
                }
                if (request.isForMainFrame() && "https".equals(request.getUrl().getScheme())
                        && "accounts.google.com".equals(request.getUrl().getHost())
                        && "/o/oauth2/v2/auth".equals(request.getUrl().getPath())) {
                    googleHandoff = true;
                    return true;
                }
                return !("https".equals(request.getUrl().getScheme())
                    && "study.studioyeolmae.com".equals(request.getUrl().getHost()));
            }
        });
        frame.addView(web);
        setContentView(frame);
    }
}
