// Thông báo đẩy qua OneSignal (dùng chung service worker gốc của autodongnamvn.github.io)
const C = window.CV_CONFIG || {};
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
let OS = null, pendingEmail = null, onChange = () => {};
const P = window.__push = {
  iosNeedsInstall: isIOS && !standalone,
  state: supported ? Notification.permission : 'unsupported',
  login(email, cb) { onChange = cb || onChange; pendingEmail = email; if (OS) OS.login(email).catch(() => {}); },
  logout() { if (OS) OS.logout().catch(() => {}); },
  async enable() {
    try { if (OS) await OS.Notifications.requestPermission(); else await Notification.requestPermission(); } catch (e) {}
    P.state = Notification.permission; onChange();
    if (P.state === 'denied') alert('Thông báo đang bị chặn. Vào Cài đặt trình duyệt / điện thoại để cho phép lại.');
  },
};
if (C.ONESIGNAL_APP_ID && supported) {
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  const s = document.createElement('script');
  s.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js'; s.defer = true;
  document.head.appendChild(s);
  window.OneSignalDeferred.push(async OneSignal => {
    await OneSignal.init({ appId: C.ONESIGNAL_APP_ID, serviceWorkerPath: '/OneSignalSDKWorker.js', serviceWorkerParam: { scope: '/' }, notifyButton: { enable: false } });
    OS = OneSignal;
    if (pendingEmail) OneSignal.login(pendingEmail).catch(() => {});
    OneSignal.Notifications.addEventListener('permissionChange', () => { P.state = Notification.permission; onChange(); });
  });
}
