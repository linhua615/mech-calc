// “我的”页面：登录注册、收藏列表、计算历史。
(function () {
  const root = document.getElementById('meApp');
  const params = new URLSearchParams(location.search);

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function safeRedirect() {
    const r = params.get('redirect') || '';
    if (/^[\w.-]+\.html(\?[^\s#]*)?$/.test(r) && !r.startsWith('//')) return r;
    return '';
  }

  function toolMeta(id) {
    return (window.TOOLS || []).find(t => t.id === id);
  }

  function renderSetup() {
    root.innerHTML = `
      <div class="setup-box">
        <h2>云同步还没有配置</h2>
        <p>登录、收藏和历史记录需要一个免费的 Supabase 后端。只做本机使用时，可以不配置，直接关闭本页。</p>
        <ol>
          <li>打开 <a href="https://supabase.com" target="_blank" rel="noopener">supabase.com</a> 注册并新建项目。</li>
          <li>进入 <b>SQL Editor</b>，运行项目里的 <a href="supabase-schema.sql" target="_blank"><code>supabase-schema.sql</code></a>。</li>
          <li>进入 <b>Project Settings → API</b>，复制 Project URL 和 <code>anon public</code> key。</li>
          <li>把它们填入 <code>assets/config.js</code>，刷新本页。</li>
          <li>在 Supabase 的 <b>Authentication → Providers → Email</b> 中，学习阶段可关闭 “Confirm email”，避免收不到确认邮件。</li>
        </ol>
        <p class="muted">注意：<code>service_role</code> 密钥不能放进网页；前端只使用 anon key，数据权限由 SQL 中的 RLS 策略控制。</p>
      </div>`;
  }

  let authMode = 'signin';

  function renderAuth() {
    const back = safeRedirect();
    root.innerHTML = `
      <div class="auth-card">
        <div class="auth-tabs">
          <button type="button" data-mode="signin" class="active">登录</button>
          <button type="button" data-mode="signup">注册</button>
        </div>
        <form id="authForm">
          <label class="field">
            <span>邮箱</span>
            <input type="email" name="email" autocomplete="email" required placeholder="you@example.com">
          </label>
          <label class="field">
            <span>密码</span>
            <input type="password" name="password" autocomplete="current-password" minlength="6" required placeholder="至少 6 位">
          </label>
          <button class="primary-btn" type="submit" id="authSubmit">登录</button>
          <p class="auth-msg" id="authMsg"></p>
        </form>
        <p class="muted">${back ? '登录后会自动返回刚才的工具。' : '登录后可跨设备同步收藏、历史和最近输入。'}</p>
      </div>`;

    const tabs = root.querySelectorAll('[data-mode]');
    const submit = document.getElementById('authSubmit');
    const msg = document.getElementById('authMsg');

    tabs.forEach(btn => btn.addEventListener('click', () => {
      authMode = btn.dataset.mode;
      tabs.forEach(b => b.classList.toggle('active', b === btn));
      submit.textContent = authMode === 'signin' ? '登录' : '注册并登录';
      msg.textContent = '';
    }));

    document.getElementById('authForm').addEventListener('submit', async e => {
      e.preventDefault();
      const email = e.target.email.value.trim();
      const password = e.target.password.value;
      submit.disabled = true;
      submit.textContent = '请稍候…';
      msg.className = 'auth-msg';
      try {
        if (authMode === 'signin') {
          await MC.signIn(email, password);
          window.mcTrack && mcTrack('login');
        } else {
          const data = await MC.signUp(email, password);
          window.mcTrack && mcTrack('sign_up');
          if (!data.session) {
            msg.textContent = '注册成功。如果开启了邮箱确认，请先点击邮件中的确认链接，再登录。';
            submit.disabled = false;
            submit.textContent = '登录';
            authMode = 'signin';
            tabs.forEach(b => b.classList.toggle('active', b.dataset.mode === 'signin'));
            return;
          }
        }
        const target = safeRedirect();
        if (target) location.href = target;
      } catch (err) {
        msg.classList.add('error');
        msg.textContent = err.message || String(err);
        submit.disabled = false;
        submit.textContent = authMode === 'signin' ? '登录' : '注册并登录';
      }
    });
  }

  let currentTab = 'fav';

  function renderAccount() {
    if (!MC.user) return renderAuth();
    root.innerHTML = `
      <div class="account-head">
        <div>
          <div class="account-title-line">
            <b>${esc(MC.user.email)}</b>
            ${MC.isAdmin ? '<span class="role-badge super">👑 唯一超级管理员</span>' : ''}
          </div>
          <span>收藏、历史和输入状态已开启云同步</span>
        </div>
        <button class="ghost-btn" id="logoutBtn" type="button">退出登录</button>
      </div>
      ${MC.isAdmin ? `
        <a class="admin-command-banner" href="admin.html">
          <span class="cmd-cube" aria-hidden="true"></span>
          <span class="admin-banner-text">
            <b>管理员命令方块</b>
            <small>用户、收藏、计算历史与云同步状态</small>
          </span>
          <span class="admin-banner-arrow">进入控制台 →</span>
        </a>` : ''}
      <div class="me-tabs">
        <button type="button" data-tab="fav" class="${currentTab === 'fav' ? 'active' : ''}">我的收藏</button>
        <button type="button" data-tab="history" class="${currentTab === 'history' ? 'active' : ''}">计算历史</button>
      </div>
      <div id="meContent" class="me-content">加载中……</div>`;

    document.getElementById('logoutBtn').addEventListener('click', async () => {
      await MC.signOut();
      window.mcTrack && mcTrack('logout');
    });

    root.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        currentTab = btn.dataset.tab;
        root.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b === btn));
        loadTab();
      });
    });

    loadTab();
  }

  async function loadTab() {
    const box = document.getElementById('meContent');
    if (!box) return;
    box.innerHTML = '<p class="muted">加载中……</p>';
    try {
      if (currentTab === 'fav') await loadFavorites(box);
      else await loadHistory(box);
    } catch (e) {
      box.innerHTML = `<p class="auth-msg error">读取失败：${esc(e.message || e)}</p>`;
    }
  }

  async function loadFavorites(box) {
    const rows = await MC.listFavorites();
    if (!rows.length) {
      box.innerHTML = '<div class="empty-state">还没有收藏。去工具卡片或工具页点 ☆ 即可同步到这里。</div>';
      return;
    }
    box.innerHTML = rows.map(r => {
      const t = toolMeta(r.tool_id);
      const title = t ? t.title : r.tool_id;
      const desc = t ? t.desc : '工具信息缺失，可能已改名。';
      return `
        <a class="me-item" href="tool.html?id=${encodeURIComponent(r.tool_id)}">
          <div><b>${esc(title)}</b><p>${esc(desc)}</p></div>
          <span class="me-open">打开 →</span>
        </a>`;
    }).join('');
  }

  async function loadHistory(box) {
    const rows = await MC.listHistory(50);
    if (!rows.length) {
      box.innerHTML = '<div class="empty-state">还没有手动保存的计算记录。在计算工具里点“保存本次结果”即可归档。<br><span class="muted">最近输入会自动同步，方便下次继续算。</span></div>';
      return;
    }
    box.innerHTML = rows.map(r => `
      <div class="me-item history-item">
        <div>
          <b>${esc(r.title)}</b>
          <time>${new Date(r.created_at).toLocaleString('zh-CN')}</time>
          <p>${esc(r.summary || '已保存输入参数')}</p>
        </div>
        <div class="history-actions">
          <a class="ghost-btn small" href="tool.html?id=${encodeURIComponent(r.tool_id)}">重新计算</a>
          <button class="danger-btn small" type="button" data-del="${esc(r.id)}">删除</button>
        </div>
      </div>`).join('');

    box.querySelectorAll('[data-del]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('确定删除这条历史记录？')) return;
        btn.disabled = true;
        try {
          await MC.removeHistory(btn.dataset.del);
          await loadHistory(box);
        } catch (e) {
          alert('删除失败：' + (e.message || e));
          btn.disabled = false;
        }
      });
    });
  }

  MC.ready.then(() => {
    if (!MC.enabled) {
      renderSetup();
      return;
    }
    MC.onAuthChange(user => {
      if (user) renderAccount();
      else renderAuth();
    });
  });
})();
