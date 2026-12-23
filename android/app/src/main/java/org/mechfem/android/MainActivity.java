package org.mechfem.android;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.print.PrintAttributes;
import android.print.PrintJob;
import android.print.PrintManager;
import android.util.Base64;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import com.chaquo.python.Python;
import com.chaquo.python.android.AndroidPlatform;
import org.json.JSONObject;
import java.io.*;
import java.util.Map;
import java.util.HashMap;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends Activity {
    private static final String ORIGIN = "https://app.mechfem.local";
    private static final int OPEN = 100, SAVE = 101, FONT_FA = 102, FONT_EN = 103;
    private static final int LIMIT = 25 * 1024 * 1024;
    private static final Map<String,String> CONTACT = pairs(
        "repo","https://github.com/revengeramh/MechFEM",
        "releases","https://github.com/revengeramh/MechFEM/releases",
        "issues","https://github.com/revengeramh/MechFEM/issues",
        "email","mailto:amirmasoodhadi@gmail.com",
        "telegram","https://t.me/masterofanything");
    private static Map<String,String> pairs(String... values) {
        Map<String,String> result = new HashMap<>();
        for(int i=0;i<values.length;i+=2)result.put(values[i],values[i+1]);
        return Collections.unmodifiableMap(result);
    }
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final Handler handler = new Handler(Looper.getMainLooper());
    private WebView web;
    private ValueCallback<Uri[]> fileCallback;
    private String saveId;
    private byte[] saveBytes;
    private PrintJob printJob;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        FrameLayout root = new FrameLayout(this);
        web = new WebView(this); root.addView(web);
        setContentView(root);
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        root.requestApplyInsets();
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true); // explicit system-selected upload only
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setBlockNetworkLoads(true);
        settings.setMediaPlaybackRequiresUserGesture(true);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        web.addJavascriptInterface(new Host(), "AndroidMechFEM");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
                return !localPage(r.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView w, String url) {
                return !localPage(Uri.parse(url));
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!"https".equals(u.getScheme()) || !"app.mechfem.local".equals(u.getHost()))
                    return empty();
                String path = u.getPath();
                if (path == null || !path.matches("/[a-zA-Z0-9_.-]+") || path.contains("..")) return empty();
                if(path.equals("/font-fa.ttf") || path.equals("/font-en.ttf")) {
                    try { return new WebResourceResponse("font/ttf",null,new FileInputStream(new File(getFilesDir(),path.substring(1)))); }
                    catch(IOException e){return empty();}
                }
                String mime = path.endsWith(".js") ? "application/javascript" :
                    path.endsWith(".css") ? "text/css" :
                    path.endsWith(".html") ? "text/html" : "application/octet-stream";
                try {
                    WebResourceResponse response = new WebResourceResponse(mime,"UTF-8",getAssets().open("ui"+path));
                    response.setResponseHeaders(pairs("X-Content-Type-Options","nosniff",
                        "Content-Security-Policy","default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"));
                    return response;
                } catch (IOException e) { return empty(); }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                try { startActivityForResult(params.createIntent(), OPEN); }
                catch (Exception ex) { fileCallback = null; cb.onReceiveValue(null); }
                return true;
            }
            @Override public boolean onJsAlert(WebView v,String url,String msg,JsResult result) {
                new AlertDialog.Builder(MainActivity.this).setMessage(msg)
                    .setPositiveButton(android.R.string.ok,(d,a)->result.confirm())
                    .setOnCancelListener(d->result.cancel()).show();return true;
            }
            @Override public boolean onJsConfirm(WebView v,String url,String msg,JsResult result) {
                new AlertDialog.Builder(MainActivity.this).setMessage(msg)
                    .setPositiveButton(android.R.string.ok,(d,a)->result.confirm())
                    .setNegativeButton(android.R.string.cancel,(d,a)->result.cancel())
                    .setOnCancelListener(d->result.cancel()).show();return true;
            }
        });
        web.loadUrl(ORIGIN+"/studio.html");
    }
    private static boolean localPage(Uri u) {
        return "https".equals(u.getScheme()) && "app.mechfem.local".equals(u.getHost())
            && ("/studio.html".equals(u.getPath()) || "/english.html".equals(u.getPath()));
    }
    private WebResourceResponse empty() {
        return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",pairs(),
            new ByteArrayInputStream(new byte[0]));
    }
    private void js(String script) {
        if (!isDestroyed() && web != null) web.evaluateJavascript(script,null);
    }
    private void respond(String json) {
        runOnUiThread(()->js("window.mechfemMobileReceive("+JSONObject.quote(json)+")"));
    }
    public final class Host {
        @JavascriptInterface public void message(String raw) {
            if (raw == null || raw.length() > 6_000_000) { respond("{\"error\":\"invalid\"}"); return; }
            try {
                JSONObject payload = new JSONObject(raw);
                if ("ocr".equals(payload.optString("action"))) {
                    byte[] bytes=Base64.decode(payload.getString("image"),Base64.DEFAULT);
                    BitmapFactory.Options bounds=new BitmapFactory.Options();
                    bounds.inJustDecodeBounds=true;
                    BitmapFactory.decodeByteArray(bytes,0,bytes.length,bounds);
                    if(bounds.outWidth<=0||bounds.outHeight<=0||(long)bounds.outWidth*bounds.outHeight>16_000_000L){
                        respond("{\"error\":\"image\"}");return;
                    }
                    Bitmap image=BitmapFactory.decodeByteArray(bytes,0,bytes.length);
                    if(image==null) {
                        respond("{\"error\":\"image\"}");return;
                    }
                    var recognizer=TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
                    recognizer.process(InputImage.fromBitmap(image,0))
                        .addOnSuccessListener(result->{
                            try { respond(new JSONObject().put("text",result.getText()).toString()); }
                            catch(Exception e){respond("{\"error\":\"invalid\"}");}
                        })
                        .addOnFailureListener(e->respond("{\"error\":\"ocr\"}"))
                        .addOnCompleteListener(task->{recognizer.close();image.recycle();});
                    return;
                }
            }catch(Exception e){respond("{\"error\":\"invalid\"}");return;}
            worker.execute(()->{
                try {
                    if (!Python.isStarted()) Python.start(new AndroidPlatform(MainActivity.this));
                    String json=Python.getInstance().getModule("mobile_engine").callAttr("respond",raw).toString();
                    respond(json);
                } catch (Exception e) { respond("{\"error\":\"invalid\"}"); }
            });
        }
        @JavascriptInterface public void contact(String key) {
            String dest = CONTACT.get(key);
            if (dest == null) return;
            runOnUiThread(()->{
                try { startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(dest))); }
                catch (Exception e) { Toast.makeText(MainActivity.this,"No app for this link",Toast.LENGTH_SHORT).show(); }
            });
        }
        @JavascriptInterface public void save(String id,String name,String mime,String encoded) {
            if (id == null || encoded == null || encoded.length()>LIMIT*4L/3L+4 || name == null ||
                !name.matches("[a-zA-Z0-9._-]{1,100}")) {
                runOnUiThread(()->js("window.projectFinished("+JSONObject.quote(id==null?"":id)+",false)")); return;
            }
            runOnUiThread(()->{
                if (saveId != null) { js("window.projectFinished("+JSONObject.quote(id)+",false)"); return; }
                try {
                    saveBytes=Base64.decode(encoded,Base64.DEFAULT);
                    if (saveBytes.length>LIMIT) throw new IllegalArgumentException();
                    saveId=id;
                    Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType(mime==null||mime.isEmpty()?"application/octet-stream":mime);
                    intent.putExtra(Intent.EXTRA_TITLE,name);
                    startActivityForResult(intent,SAVE);
                } catch (Exception e) { saveId=null;saveBytes=null;js("window.projectFinished("+JSONObject.quote(id)+",false)"); }
            });
        }
        @JavascriptInterface public void chooseFont(String lang) {
            if(!"fa".equals(lang)&&!"en".equals(lang))return;
            runOnUiThread(()->{
                Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(intent,"fa".equals(lang)?FONT_FA:FONT_EN); }
                catch(Exception ignored){}
            });
        }
        @JavascriptInterface public boolean hasFont(String lang) {
            return ("fa".equals(lang)||"en".equals(lang))&&new File(getFilesDir(),"font-"+lang+".ttf").isFile();
        }
        @JavascriptInterface public void print() {
            runOnUiThread(()->{
                if(printJob!=null) return;
                try {
                    PrintManager pm=(PrintManager)getSystemService(PRINT_SERVICE);
                    printJob=pm.print("MechFEM report",web.createPrintDocumentAdapter("MechFEM-report"),
                        new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                            .setColorMode(PrintAttributes.COLOR_MODE_COLOR).build());
                    handler.postDelayed(MainActivity.this::pollPrint,500);
                } catch(Exception e){js("window.mechfemMobilePrintFinished(false)");}
            });
        }
    }
    private void pollPrint(){
        if(printJob==null||isDestroyed())return;
        if(printJob.isCompleted()||printJob.isFailed()||printJob.isCancelled()){
            boolean ok=printJob.isCompleted();printJob=null;js("window.mechfemMobilePrintFinished("+ok+")");
        }else handler.postDelayed(this::pollPrint,700);
    }
    @Override protected void onActivityResult(int request,int result,Intent data) {
        super.onActivityResult(request,result,data);
        if((request==FONT_FA||request==FONT_EN) && result==RESULT_OK && data!=null && data.getData()!=null) {
            String lang=request==FONT_FA?"fa":"en";
            Uri uri=data.getData();
            worker.execute(()->{
                File tmp=new File(getFilesDir(),"font-"+lang+".tmp");
                boolean ok=false;
                try(InputStream in=getContentResolver().openInputStream(uri);
                    OutputStream out=new FileOutputStream(tmp)){
                    if(in==null)throw new IOException();
                    byte[] buffer=new byte[8192];int n,total=0;
                    while((n=in.read(buffer))!=-1){total+=n;if(total>10*1024*1024)throw new IOException();out.write(buffer,0,n);}
                    out.flush();
                    android.graphics.Typeface.createFromFile(tmp);
                    android.system.Os.rename(tmp.getAbsolutePath(),new File(getFilesDir(),"font-"+lang+".ttf").getAbsolutePath());
                    ok=true;
                }catch(Exception ignored){}finally{tmp.delete();}
                boolean done=ok;
                runOnUiThread(()->js("window.mechfemMobileFontFinished("+JSONObject.quote(lang)+","+done+")"));
            });
        } else if(request==OPEN && fileCallback!=null){
            ValueCallback<Uri[]> cb=fileCallback;fileCallback=null;
            cb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));
        } else if(request==SAVE && saveId!=null) {
            String id=saveId;byte[] bytes=saveBytes;saveId=null;saveBytes=null;
            Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
            if(uri==null){js("window.projectFinished("+JSONObject.quote(id)+",false)");return;}
            worker.execute(()->{
                boolean ok=false;
                try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
                    if(out!=null){out.write(bytes);ok=true;}
                }catch(IOException ignored){}
                boolean done=ok;
                runOnUiThread(()->js("window.projectFinished("+JSONObject.quote(id)+","+done+")"));
            });
        }
    }
    @Override public void onBackPressed() {
        js("(()=>{window.mechfemAndroidBack?.()})()");
    }
    @Override protected void onDestroy(){
        handler.removeCallbacksAndMessages(null);worker.shutdownNow();
        if(web!=null){web.removeJavascriptInterface("AndroidMechFEM");web.destroy();web=null;}
        super.onDestroy();
    }
}
