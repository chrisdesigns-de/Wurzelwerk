package de.chrisdesigns.wurzelwerk

import android.Manifest
import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.ViewGroup
import android.webkit.GeolocationPermissions
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader

/**
 * Hauptansicht: zeigt die Wurzelwerk-Web-App aus den App-Dateien (assets/www) an.
 * Die Seite läuft unter https://appassets.androidplatform.net – so funktionieren
 * Speicher, Module und Internetabfragen wie im Browser, aber komplett offline.
 */
class MainActivity : ComponentActivity() {

    lateinit var webView: WebView
        private set

    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var pendingGeo: Pair<String, GeolocationPermissions.Callback>? = null
    private var pendingWebPermission: PermissionRequest? = null

    private val pickFile = registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        fileCallback?.onReceiveValue(if (uri != null) arrayOf(uri) else null)
        fileCallback = null
    }

    private val askLocation = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { res ->
        val granted = res.values.any { it }
        pendingGeo?.let { (origin, cb) -> cb.invoke(origin, granted, false) }
        pendingGeo = null
    }

    private val askCamera = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        pendingWebPermission?.let { req ->
            if (granted) req.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) else req.deny()
        }
        pendingWebPermission = null
    }

    val askNotifications = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        sendToWeb("notify", if (granted) "granted" else "denied")
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Ui.edgeToEdge(this)
        if (savedInstanceState == null) CrashLog.offer(this)

        val loader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
            setBackgroundColor(0xFF121413.toInt())
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.databaseEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.mediaPlaybackRequiresUserGesture = false
            settings.setGeolocationEnabled(true)
            settings.javaScriptCanOpenWindowsAutomatically = false
            settings.setSupportMultipleWindows(false)
            settings.mixedContentMode = android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW
            if (androidx.webkit.WebViewFeature.isFeatureSupported(androidx.webkit.WebViewFeature.SAFE_BROWSING_ENABLE)) {
                androidx.webkit.WebSettingsCompat.setSafeBrowsingEnabled(settings, true)
            }
            addJavascriptInterface(NativeBridge(this@MainActivity), "WurzelwerkNative")

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                    loader.shouldInterceptRequest(request.url)

                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    val url = request.url
                    if (url.scheme == "https" && url.host == APP_HOST) return false
                    // tel:, mailto:, sms:, geo: und Webseiten an andere Apps weitergeben – alles andere blockieren
                    if (url.scheme in EXTERNAL_SCHEMES) openExternal(url)
                    return true
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onGeolocationPermissionsShowPrompt(origin: String, callback: GeolocationPermissions.Callback) {
                    if (Uri.parse(origin).host != APP_HOST) { callback.invoke(origin, false, false); return }
                    if (hasLocation()) {
                        callback.invoke(origin, true, false)
                    } else {
                        pendingGeo = origin to callback
                        LocationConsent.ensure(this@MainActivity, {
                            askLocation.launch(arrayOf(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION))
                        }, {
                            pendingGeo?.let { (o, cb) -> cb.invoke(o, false, false) }
                            pendingGeo = null
                        })
                    }
                }

                override fun onPermissionRequest(request: PermissionRequest) {
                    if (request.origin?.host != APP_HOST || !request.resources.contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) {
                        request.deny(); return
                    }
                    if (ContextCompat.checkSelfPermission(this@MainActivity, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                        request.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE))
                    } else {
                        pendingWebPermission = request
                        askCamera.launch(Manifest.permission.CAMERA)
                    }
                }

                override fun onShowFileChooser(view: WebView, callback: ValueCallback<Array<Uri>>, params: WebChromeClient.FileChooserParams): Boolean {
                    fileCallback?.onReceiveValue(null)
                    fileCallback = callback
                    return try {
                        pickFile.launch("*/*"); true
                    } catch (e: ActivityNotFoundException) {
                        fileCallback = null; false
                    }
                }
            }
        }
        Ui.setContent(this, webView)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                // Die Weboberfläche entscheidet: Fenster schließen, eine Seite zurück oder App beenden
                webView.evaluateJavascript("typeof wwBack === 'function' ? wwBack() : false") { r ->
                    if (r != "true" && !isFinishing) finish()
                }
            }
        })

        if (savedInstanceState != null) webView.restoreState(savedInstanceState)
        else webView.loadUrl(START_URL + safeRoute(intent?.getStringExtra(EXTRA_ROUTE)))
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        safeRoute(intent.getStringExtra(EXTRA_ROUTE)).takeIf { it.isNotEmpty() }?.let { route ->
            if (webView.url?.startsWith(START_URL) == true) {
                webView.evaluateJavascript("location.hash=" + org.json.JSONObject.quote(route), null)
            } else {
                webView.loadUrl(START_URL + route)
            }
        }
    }

    /**
     * Nur bekannte Bereiche der App dürfen per Intent geöffnet werden. Andere Apps können
     * MainActivity starten; so lassen sich weder Daten einschleusen (#/import) noch fremde Adressen laden.
     */
    private fun safeRoute(route: String?): String {
        if (route.isNullOrEmpty()) return ""
        return if (ROUTE_OK.matches(route)) route else ""
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    fun hasLocation() = ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
        ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED

    fun requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33 && !Notifications.allowed(this)) {
            askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            sendToWeb("notify", "granted")
        }
    }

    fun openExternal(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        } catch (e: ActivityNotFoundException) {
            // keine passende App installiert
        }
    }

    /** Antwort an die Web-Oberfläche als Ereignis „wurzelwerk-native“ */
    fun sendToWeb(type: String, status: String) {
        runOnUiThread {
            webView.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('wurzelwerk-native',{detail:{type:'$type',status:'$status'}}))", null
            )
        }
    }

    /** Beliebiges Ereignis an die Web-Oberfläche (JSON-Objekt als detail) */
    fun sendJson(detail: org.json.JSONObject) {
        runOnUiThread {
            webView.evaluateJavascript("window.dispatchEvent(new CustomEvent('wurzelwerk-native',{detail:$detail}))", null)
        }
    }

    companion object {
        const val APP_HOST = "appassets.androidplatform.net"
        const val START_URL = "https://$APP_HOST/assets/www/index.html"
        private val EXTERNAL_SCHEMES = setOf("https", "http", "tel", "mailto", "sms", "smsto", "geo")
        private val ROUTE_OK = Regex("^#/(start|sos|warnungen|vorrat|rucksack|reisen|wissen|familie|kinder|wetter|blackout|kueche|einstellungen)(/[A-Za-z0-9._~%-]{1,200})?$")
        const val EXTRA_ROUTE = "route"
    }
}
