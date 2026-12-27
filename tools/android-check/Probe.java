package kr.yeolmae.disposable.studyqa;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceError;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/** Unpublished, isolated test window. No native bridge, external navigation or login. */
public final class Probe extends Activity {
    WebView web;
    volatile boolean kakaoHandoff, googleHandoff;
    volatile int pageCount;
    volatile int pageError;
    volatile String rendererExit;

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
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                rendererExit = detail.didCrash() ? "crashed" : "terminated";
                frame.removeView(view);
                view.destroy();
                return true;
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
