// 轻量统计事件层。
// 1) 所有事件进入 window.dataLayer，可被 GTM/自建分析读取；
// 2) 配置 Microsoft Clarity 项目 ID 后，同步为 Clarity 自定义事件和标签；
// 3) 配置 Supabase 后，登录用户的收藏/历史进入云数据库。
window.MC_CONFIG = window.MC_CONFIG || {
  clarityId: '',
  supabaseUrl: '',
  supabaseAnonKey: ''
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

// 不把搜索词、邮箱、计算输入值等可能含个人信息的内容同步给第三方录屏。
const CLARITY_BLOCKED_KEYS = new Set(['keyword', 'email', 'inputs', 'outputs']);

window.mcTrack = function (eventName, props) {
  const payload = Object.assign({ event: eventName, ts: Date.now() }, props || {});
  window.dataLayer.push(payload);
  try {
    if (typeof window.clarity === 'function') {
      window.clarity('event', eventName);
      if (props) {
        Object.entries(props).slice(0, 8).forEach(([key, value]) => {
          if (CLARITY_BLOCKED_KEYS.has(key) || value == null) return;
          window.clarity('set', 'mc_' + key, String(value).slice(0, 100));
        });
      }
    }
  } catch (e) { /* 统计失败不影响工具使用 */ }
};

// 登录后只同步不可逆的用户 ID，不同步邮箱。
window.mcIdentify = function (userId) {
  try {
    if (userId && typeof window.clarity === 'function') {
      window.clarity('identify', String(userId).slice(0, 64));
    }
  } catch (e) { /* 忽略 */ }
};
