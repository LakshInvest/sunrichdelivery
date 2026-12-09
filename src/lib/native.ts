// Native (Capacitor) bridge for the Android "live-site" APK.
// Every function is safe in a normal browser: it no-ops or falls back to web APIs.
// Plugins are loaded with dynamic imports so SSR never evaluates them.
import { supabase } from "@/integrations/supabase/client";
import { getDeviceId } from "@/lib/device";

type CapGlobal = { isNativePlatform?: () => boolean; getPlatform?: () => string };

export function isNative(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as unknown as { Capacitor?: CapGlobal }).Capacitor;
  return !!cap?.isNativePlatform?.();
}

/** Set at `npx cap sync` time by capacitor.config.ts when google-services.json exists. */
export function pushConfigured(): boolean {
  return typeof navigator !== "undefined" && /SunrichTeam\/\S+ push=on/.test(navigator.userAgent);
}

let initialised = false;
let navigateFn: ((path: string) => void) | null = null;

function routeFromUrl(url: string): string | null {
  try {
    const u = new URL(url);
    // com.sunrich.delivery://driver/abc  → host "driver", path "/abc"
    if (u.protocol === "com.sunrich.delivery:") return `/${u.host}${u.pathname}`.replace(/\/+$/, "") || "/";
    return `${u.pathname}${u.search}` || "/";
  } catch {
    return null;
  }
}

function go(path: string | null | undefined) {
  if (!path || !path.startsWith("/")) return;
  if (navigateFn) navigateFn(path);
  else window.location.assign(path);
}

/** One-time native setup: status bar, splash, back button, deep links, keyboard, notification channels. */
export async function initNative(navigate: (path: string) => void) {
  navigateFn = navigate;
  if (!isNative() || initialised) return;
  initialised = true;
  try {
    const [{ StatusBar, Style }, { SplashScreen }, { App }, { Keyboard }, { LocalNotifications }] = await Promise.all([
      import("@capacitor/status-bar"),
      import("@capacitor/splash-screen"),
      import("@capacitor/app"),
      import("@capacitor/keyboard"),
      import("@capacitor/local-notifications"),
    ]);
    void StatusBar.setStyle({ style: Style.Light }).catch(() => {});
    const login = window.location.pathname === "/login";
    void StatusBar.setOverlaysWebView({ overlay: login }).catch(() => {});
    void StatusBar.setBackgroundColor({ color: login ? "#00000000" : "#0D3278" }).catch(() => {});
    void SplashScreen.hide().catch(() => {});
    void Keyboard.setAccessoryBarVisible({ isVisible: false }).catch(() => {});

    void App.addListener("backButton", ({ canGoBack }) => {
      if (canGoBack) window.history.back();
      else void App.minimizeApp();
    });
    void App.addListener("appUrlOpen", ({ url }) => go(routeFromUrl(url)));
    void App.addListener("appStateChange", ({ isActive }) => {
      if (isActive) window.dispatchEvent(new Event("focus"));
    });

    await LocalNotifications.createChannel({ id: "trips", name: "Trips", importance: 4, visibility: 1 }).catch(() => {});
    await LocalNotifications.createChannel({ id: "alerts", name: "Alerts", importance: 5, visibility: 1, vibration: true }).catch(() => {});
    void LocalNotifications.addListener("localNotificationActionPerformed", (e) =>
      go((e.notification.extra as { route?: string } | undefined)?.route),
    );
  } catch (e) {
    console.warn("[native] init failed", e);
  }
}

let pushRegistered = false;

/** Login photo extends under a transparent status bar; other screens keep their native chrome. */
export async function setLoginStatusBar(login: boolean) {
  if (!isNative()) return;
  try {
    const { StatusBar, Style } = await import("@capacitor/status-bar");
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.setOverlaysWebView({ overlay: login });
    await StatusBar.setBackgroundColor({ color: login ? "#00000000" : "#0D3278" });
  } catch { /* Browser and unsupported native versions remain usable. */ }
}

/** Register for FCM and save the token. Skipped (with a log) when google-services.json was not bundled. */
export async function registerPush(language: string) {
  try { if (localStorage.getItem("sunrich.team.push") === "off") return; } catch { /* Default is enabled. */ }
  if (!isNative() || pushRegistered) return;
  if (!pushConfigured()) {
    console.info("[native] push skipped: google-services.json not bundled in this build");
    return;
  }
  pushRegistered = true;
  try {
    const { PushNotifications } = await import("@capacitor/push-notifications");
    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === "prompt" || perm.receive === "prompt-with-rationale") perm = await PushNotifications.requestPermissions();
    if (perm.receive !== "granted") return;
    await PushNotifications.addListener("registration", ({ value }) => {
      void supabase
        .rpc("save_my_push_token", {
          p_token: value,
          p_device_id: getDeviceId(),
          p_platform: "android",
          p_app: "delivery",
          p_language: language,
        })
        .then(({ error }) => {
          if (error) console.warn("[native] save push token failed", error.message);
        });
    });
    await PushNotifications.addListener("registrationError", (err) => console.warn("[native] push registration error", err));
    await PushNotifications.addListener("pushNotificationActionPerformed", (a) => {
      const d = (a.notification.data ?? {}) as { route?: string; trip_id?: string; order_id?: string };
      go(d.route ?? (d.order_id ? `/orders/${d.order_id}` : d.trip_id ? `/driver/${d.trip_id}` : "/alerts"));
    });
    await PushNotifications.register();
  } catch (e) {
    pushRegistered = false;
    console.warn("[native] push setup failed", e);
  }
}

type BgGeo = {
  addWatcher: (
    opts: { backgroundMessage?: string; backgroundTitle?: string; requestPermissions?: boolean; stale?: boolean; distanceFilter?: number },
    cb: (loc?: { latitude: number; longitude: number }, err?: { code?: string }) => void,
  ) => Promise<string>;
  removeWatcher: (o: { id: string }) => Promise<void>;
};

/**
 * Active-trip mode: keeps the screen on and tracks location in the background with a
 * "Trip in progress" foreground notification. Returns a stop function, or null in a browser
 * (caller then uses its own foreground timer).
 */
export async function startTripMode(
  intervalMs: number,
  onLocation: (c: { latitude: number; longitude: number }) => void,
): Promise<(() => void) | null> {
  if (!isNative()) return null;
  try {
    const [{ registerPlugin }, { KeepAwake }] = await Promise.all([
      import("@capacitor/core"),
      import("@capacitor-community/keep-awake"),
    ]);
    void KeepAwake.keepAwake().catch(() => {});
    const Bg = registerPlugin<BgGeo>("BackgroundGeolocation");
    let last = 0;
    const id = await Bg.addWatcher(
      {
        backgroundTitle: "Trip in progress",
        backgroundMessage: "Sunrich Team is sharing your location for this trip only.",
        requestPermissions: true,
        stale: false,
        distanceFilter: 25,
      },
      (loc) => {
        if (!loc) return;
        const now = Date.now();
        if (now - last < intervalMs - 2000) return;
        last = now;
        onLocation({ latitude: loc.latitude, longitude: loc.longitude });
      },
    );
    return () => {
      void Bg.removeWatcher({ id }).catch(() => {});
      void KeepAwake.allowSleep().catch(() => {});
    };
  } catch (e) {
    console.warn("[native] trip mode failed", e);
    return null;
  }
}

/** Current position: native GPS plugin in the APK, browser geolocation elsewhere. */
export async function nativeCoords(): Promise<{ latitude: number; longitude: number } | null> {
  if (!isNative()) return null;
  try {
    const { Geolocation } = await import("@capacitor/geolocation");
    const p = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
    return { latitude: p.coords.latitude, longitude: p.coords.longitude };
  } catch {
    return null;
  }
}

export type ScanResult =
  | { status: "ok"; value: string }
  | { status: "cancelled" | "denied" | "unsupported" | "error"; value?: undefined };

/**
 * The one QR scanner for every scan in the app (gate SCAN, pickup pass, material pass).
 * Opens the camera at once: isSupported → camera permission → Google scanner module
 * (installs it with `onPreparing(true)` while downloading) → scan QR only.
 */
export async function scanCode(onPreparing?: (preparing: boolean) => void): Promise<ScanResult> {
  if (!isNative()) return { status: "unsupported" };
  try {
    const { BarcodeScanner, BarcodeFormat } = await import("@capacitor-mlkit/barcode-scanning");
    const { supported } = await BarcodeScanner.isSupported();
    if (!supported) return { status: "unsupported" };
    let perm = await BarcodeScanner.checkPermissions();
    if (perm.camera !== "granted" && perm.camera !== "limited") perm = await BarcodeScanner.requestPermissions();
    if (perm.camera !== "granted" && perm.camera !== "limited") return { status: "denied" };
    const platform = (window as unknown as { Capacitor?: CapGlobal }).Capacitor?.getPlatform?.();
    if (platform === "android") {
      const { available } = await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable();
      if (!available) {
        onPreparing?.(true);
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error("scanner install timeout")), 60000);
          void BarcodeScanner.addListener("googleBarcodeScannerModuleInstallProgress", (e) => {
            // GoogleBarcodeScannerModuleInstallState: 4 = COMPLETED, 3 = CANCELED, 5 = FAILED
            if (Number(e.state) === 4) { clearTimeout(timer); resolve(); }
            if (Number(e.state) === 3 || Number(e.state) === 5) { clearTimeout(timer); reject(new Error("scanner install failed")); }
          });
          void BarcodeScanner.installGoogleBarcodeScannerModule().catch(reject);
        }).finally(() => { onPreparing?.(false); void BarcodeScanner.removeAllListeners(); });
      }
    }
    const { barcodes } = await BarcodeScanner.scan({ formats: [BarcodeFormat.QrCode] });
    const value = barcodes[0]?.rawValue?.trim();
    return value ? { status: "ok", value } : { status: "cancelled" };
  } catch (e) {
    const msg = String((e as { message?: string })?.message ?? e).toLowerCase();
    if (msg.includes("cancel")) return { status: "cancelled" };
    console.warn("[native] scan failed", e);
    return { status: "error" };
  }
}

/** Opens this app's Android settings page (used after camera permission is denied). */
export async function openScannerSettings() {
  if (!isNative()) return;
  try {
    const { BarcodeScanner } = await import("@capacitor-mlkit/barcode-scanning");
    await BarcodeScanner.openSettings();
  } catch (e) {
    console.warn("[native] open settings failed", e);
  }
}

/** Back-compat: value or null. */
export async function scanQr(): Promise<string | null> {
  const r = await scanCode();
  return r.status === "ok" ? r.value : null;
}

export async function haptic(kind: "light" | "success" | "error" = "light") {
  if (!isNative()) return;
  try {
    const { Haptics, ImpactStyle, NotificationType } = await import("@capacitor/haptics");
    if (kind === "light") await Haptics.impact({ style: ImpactStyle.Light });
    else await Haptics.notification({ type: kind === "success" ? NotificationType.Success : NotificationType.Error });
  } catch {
    // ignore
  }
}

/** Open an external link (maps, docs) in the in-app browser, or a new tab on web. */
export async function openExternal(url: string) {
  if (isNative()) {
    try {
      const { Browser } = await import("@capacitor/browser");
      await Browser.open({ url });
      return;
    } catch {
      // fall through
    }
  }
  window.open(url, "_blank", "noopener");
}

export async function shareText(title: string, text: string, url?: string) {
  if (isNative()) {
    try {
      const { Share } = await import("@capacitor/share");
      await Share.share({ title, text, ...(url ? { url } : {}) });
      return true;
    } catch {
      return false;
    }
  }
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title, text, ...(url ? { url } : {}) });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

/** Notify on network changes (native Network plugin, or browser online/offline events). */
export async function onNetworkChange(cb: (online: boolean) => void): Promise<() => void> {
  if (isNative()) {
    try {
      const { Network } = await import("@capacitor/network");
      const h = await Network.addListener("networkStatusChange", (s) => cb(s.connected));
      return () => void h.remove();
    } catch {
      // fall through
    }
  }
  const on = () => cb(true);
  const off = () => cb(false);
  window.addEventListener("online", on);
  window.addEventListener("offline", off);
  return () => {
    window.removeEventListener("online", on);
    window.removeEventListener("offline", off);
  };
}

/** Durable key/value (survives WebView storage clears on Android); localStorage on web. */
export const prefs = {
  async get(key: string): Promise<string | null> {
    if (isNative()) {
      try {
        const { Preferences } = await import("@capacitor/preferences");
        return (await Preferences.get({ key })).value;
      } catch {
        // fall through
      }
    }
    return window.localStorage.getItem(key);
  },
  async set(key: string, value: string) {
    if (isNative()) {
      try {
        const { Preferences } = await import("@capacitor/preferences");
        await Preferences.set({ key, value });
        return;
      } catch {
        // fall through
      }
    }
    window.localStorage.setItem(key, value);
  },
};

/** Save a photo to app storage so it survives offline until upload; returns the file uri or null. */
export async function saveOfflinePhoto(name: string, dataUrl: string): Promise<string | null> {
  if (!isNative()) return null;
  try {
    const { Filesystem, Directory } = await import("@capacitor/filesystem");
    const res = await Filesystem.writeFile({
      path: `offline-photos/${name}`,
      data: dataUrl.split(",")[1] ?? dataUrl,
      directory: Directory.Data,
      recursive: true,
    });
    return res.uri;
  } catch {
    return null;
  }
}

/** APK: save a PDF to cache and open the share sheet (WhatsApp, print, files). Returns false on web. */
export async function sharePdf(name: string, dataUri: string): Promise<boolean> {
  if (!isNative()) return false;
  try {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([import("@capacitor/filesystem"), import("@capacitor/share")]);
    const res = await Filesystem.writeFile({ path: `challans/${name}`, data: dataUri.split(",")[1] ?? dataUri, directory: Directory.Cache, recursive: true });
    await Share.share({ title: name, url: res.uri });
    return true;
  } catch {
    return false;
  }
}

export async function deleteOfflinePhoto(name: string) {
  if (!isNative()) return;
  try {
    const { Filesystem, Directory } = await import("@capacitor/filesystem");
    await Filesystem.deleteFile({ path: `offline-photos/${name}`, directory: Directory.Data });
  } catch {
    // ignore
  }
}

/** Convert plugin data without fetch(data:), which can be blocked by WebView policy. */
function cameraFile(p: { base64String?: string; dataUrl?: string; format: string }): File {
  const encoded = p.base64String ?? p.dataUrl?.split(",")[1];
  if (!encoded) throw new Error("Camera returned no image");
  const raw = atob(encoded);
  const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
  return new File([bytes], `photo-${Date.now()}.${p.format || "jpeg"}`, { type: `image/${p.format === "jpg" ? "jpeg" : p.format || "jpeg"}` });
}

/** Profile camera and gallery always return an unedited image to the same cropper. */
export async function chooseNativeProfilePhoto(source: "camera" | "gallery"): Promise<File | null> {
  if (!isNative()) return null;
  try {
    const { Camera, CameraResultType, CameraSource, CameraDirection } = await import("@capacitor/camera");
    const photo = await Camera.getPhoto({ resultType: CameraResultType.Base64, source: source === "camera" ? CameraSource.Camera : CameraSource.Photos, direction: CameraDirection.Front, allowEditing: false, quality: 90, width: 1600 });
    return cameraFile(photo);
  } catch (error) {
    if (/cancel/i.test(String((error as { message?: string })?.message ?? error))) return null;
    throw error;
  }
}

/** Recover the camera result if Android recreates the WebView while the camera is open. */
export async function onProfilePhotoRestored(onPhoto: (file: File) => void): Promise<() => void> {
  if (!isNative()) return () => {};
  const { App } = await import("@capacitor/app");
  const listener = await App.addListener("appRestoredResult", (result) => {
    if (result.pluginId !== "Camera" || result.methodName !== "getPhoto" || !result.success) return;
    try { onPhoto(cameraFile(result.data)); } catch { /* A failed result stays on Profile for retry. */ }
  });
  return () => { void listener.remove(); };
}

/** Take a photo with the native camera; returns a File, or null in a browser (use <input capture>). */
export async function takeNativePhoto(front = false): Promise<File | null> {
  if (!isNative()) return null;
  try {
    const { Camera, CameraResultType, CameraSource, CameraDirection } = await import("@capacitor/camera");
    const p = await Camera.getPhoto({ resultType: CameraResultType.DataUrl, source: CameraSource.Camera, quality: 70, width: 1280, ...(front ? { direction: CameraDirection.Front, allowEditing: false } : {}) });
    if (!p.dataUrl) return null;
    const blob = await (await fetch(p.dataUrl)).blob();
    return new File([blob], `photo-${Date.now()}.${p.format || "jpg"}`, { type: blob.type || "image/jpeg" });
  } catch {
    return null;
  }
}

/** Show a local notification on the "alerts" or "trips" channel. */
export async function localNotify(title: string, body: string, opts: { channel?: "trips" | "alerts"; route?: string } = {}) {
  if (!isNative()) return;
  try {
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== "granted") return;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Date.now() % 2_000_000_000),
          title,
          body,
          channelId: opts.channel ?? "alerts",
          smallIcon: "ic_stat_sunrich",
          extra: { route: opts.route },
        },
      ],
    });
  } catch {
    // ignore
  }
}

/** Push screen brightness to max while the gate pass is shown; returns a restore function. */
export async function maxBrightness(): Promise<() => void> {
  if (!isNative()) return () => {};
  try {
    const { ScreenBrightness } = await import("@capacitor-community/screen-brightness");
    const { brightness } = await ScreenBrightness.getBrightness();
    await ScreenBrightness.setBrightness({ brightness: 1 });
    return () => void ScreenBrightness.setBrightness({ brightness }).catch(() => {});
  } catch {
    return () => {};
  }
}

/**
 * Limit how much the phone's own font-size setting enlarges the app (max 115%).
 * Measures rendered text against canvas text (canvas ignores the system zoom) and
 * shrinks the root size so the effective scale stays at the cap. Browser-safe.
 */
export function capFontScale(max = 1.15) {
  if (typeof document === "undefined") return;
  const probe = document.createElement("span");
  probe.textContent = "MMMMMMMMMM";
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;font:16px Inter,sans-serif;";
  document.body.appendChild(probe);
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) { probe.remove(); return; }
  ctx.font = "16px Inter,sans-serif";
  const ratio = probe.getBoundingClientRect().width / ctx.measureText(probe.textContent).width;
  probe.remove();
  const root = document.documentElement;
  if (ratio > max + 0.02) root.style.fontSize = `${(16 * max) / ratio}px`;
  else root.style.removeProperty("font-size");
}
