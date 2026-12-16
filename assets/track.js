// 轻量统计事件层。
// 1) 所有事件进入 window.dataLayer，可被 GTM/自建分析读取；
// 2) 若配置 Microsoft Clarity 项目 ID，则同步为 Clarity 自定义事件；
// 3) 想接 Umami/百度统计等，可在 mcTrack 里加自己的上报地址。
window.MC_CONFIG = {
  // 免费申请：https://clarity.microsoft.com → 新建项目 → 复制 Project ID 填到这里
  clarityId: ''
};

window.dataLayer = window.dataLayer || [];

(function loadClarity() {
  const id = window.MC_CONFIG.clarityId;
  if (!id) return;
  // Clarity 官方加载片段
  (function (c, l, a, r, i, t, y) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
    t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
    y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
  })(window, document, 'clarity', 'script', id);
})();

window.mcTrack = function (eventName, props) {
  const payload = Object.assign({ event: eventName, ts: Date.now() }, props || {});
  window.dataLayer.push(payload);
  try {
    if (typeof window.clarity === 'function') window.clarity('event', eventName);
  } catch (e) { /* 统计失败不影响工具使用 */ }
  // 如需自建埋点，可在此用 navigator.sendBeacon 上报 payload。
};
