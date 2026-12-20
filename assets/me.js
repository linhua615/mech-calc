// “我的”页面：登录注册、收藏列表、计算历史。
(function () {
  const root = document.getElementById('meApp');
  const params = new URLSearchParams(location.search);

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function renderMarkdownLite(src) {
    const inline = s => s
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    const lines = esc(src || '').replace(/\r/g, '').split('\n');
    let html = '';
    let listType = '';
    const closeList = () => {
      if (listType) {
        html += `</${listType}>`;
        listType = '';
      }
    };

    lines.forEach(raw => {
      const line = raw.trim();
      let match;
      if (!line) {
        closeList();
      } else if ((match = line.match(/^#{1,4}\s+(.*)$/))) {
        closeList();
        html += `<h4>${inline(match[1])}</h4>`;
      } else if ((match = line.match(/^[-*]\s+(.*)$/))) {
        if (listType !== 'ul') {
          closeList();
          html += '<ul>';
          listType = 'ul';
        }
        html += `<li>${inline(match[1])}</li>`;
      } else if ((match = line.match(/^\d+[.)]\s+(.*)$/))) {
        if (listType !== 'ol') {
          closeList();
          html += '<ol>';
          listType = 'ol';
        }
        html += `<li>${inline(match[1])}</li>`;
      } else {
        closeList();
        html += `<p>${inline(line)}</p>`;
      }
    });
    closeList();
    return html || '<p>暂无讲解内容。</p>';
  }

  const DRAWING_TYPE_NAMES = {
    general: '综合讲解',
    read: '读懂视图',
    check: '检查标注',
    model: '建模顺序',
    homework: '题目思路'
  };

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
          <label class="consent-field hidden" id="consentField">
            <input type="checkbox" name="consent">
            <span>我已阅读并同意 <a href="terms.html" target="_blank" rel="noopener">《用户协议》</a> 和 <a href="privacy.html" target="_blank" rel="noopener">《隐私政策》</a>，并理解计算结果仅用于学习参考。</span>
          </label>
          <button class="primary-btn" type="submit" id="authSubmit">登录</button>
          <p class="auth-msg" id="authMsg"></p>
        </form>
        <p class="muted">${back ? '登录后会自动返回刚才的工具。' : '登录后可跨设备同步收藏、历史和最近输入。'}</p>
      </div>`;

    const tabs = root.querySelectorAll('[data-mode]');
    const submit = document.getElementById('authSubmit');
    const msg = document.getElementById('authMsg');
    const consentField = document.getElementById('consentField');

    tabs.forEach(btn => btn.addEventListener('click', () => {
      authMode = btn.dataset.mode;
      tabs.forEach(b => b.classList.toggle('active', b === btn));
      submit.textContent = authMode === 'signin' ? '登录' : '注册并登录';
      consentField.classList.toggle('hidden', authMode !== 'signup');
      msg.textContent = '';
    }));

    document.getElementById('authForm').addEventListener('submit', async e => {
      e.preventDefault();
      const email = e.target.email.value.trim();
      const password = e.target.password.value;
      const consented = e.target.consent && e.target.consent.checked;
      if (authMode === 'signup' && !consented) {
        msg.classList.add('error');
        msg.textContent = '注册前请先阅读并勾选用户协议和隐私政策。';
        return;
      }
      submit.disabled = true;
      submit.textContent = '请稍候…';
      msg.className = 'auth-msg';
      try {
        if (authMode === 'signin') {
          await MC.signIn(email, password);
          window.mcTrack && mcTrack('login');
        } else {
          const data = await MC.signUp(email, password, {
            terms_version: 'v2026-12-20',
            privacy_version: 'v2026-12-20',
            consented_at: new Date().toISOString(),
            consent_source: 'web_register'
          });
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

  const requestedTab = params.get('tab');
  let currentTab = ['fav', 'history', 'drawings', 'privacy'].includes(requestedTab)
    ? requestedTab
    : 'fav';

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
        <button type="button" data-tab="drawings" class="${currentTab === 'drawings' ? 'active' : ''}">工图记录</button>
        <button type="button" data-tab="privacy" class="${currentTab === 'privacy' ? 'active' : ''}">隐私与数据</button>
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
      else if (currentTab === 'history') await loadHistory(box);
      else if (currentTab === 'drawings') await loadDrawings(box);
      else await loadPrivacy(box);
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

  async function loadDrawings(box) {
    box.innerHTML = `
      <div class="empty-state">
        上传零件图、教材例题或草图，获取读图、公差、建模顺序和解题步骤讲解。
        <div style="margin-top:14px"><a class="primary-btn" href="drawing-teacher.html">打开工图老师</a></div>
      </div>
      <div id="drawingList" class="teacher-history-list" style="margin-top:16px"></div>`;
    const listEl = box.querySelector('#drawingList');
    try {
      const rows = await MC.listDrawingSessions(20);
      if (!rows.length) {
        listEl.innerHTML = '<p class="muted">还没有工图提问记录。</p>';
        return;
      }
      listEl.innerHTML = rows.map(r => `
        <article class="history-card">
          <div class="history-card-head">
            <div><b>${esc(DRAWING_TYPE_NAMES[r.question_type] || '工图讲解')}</b><span>${new Date(r.created_at).toLocaleString('zh-CN')}</span></div>
            <button class="history-delete" type="button" data-drawing-del="${esc(r.id)}">删除</button>
          </div>
          ${r.question ? `<p class="history-question">${esc(r.question)}</p>` : ''}
          <details><summary>查看讲解</summary><div class="markdown-body">${renderMarkdownLite(r.answer)}</div></details>
        </article>`).join('');
      listEl.querySelectorAll('[data-drawing-del]').forEach(btn => {
        btn.addEventListener('click', async () => {
          if (!confirm('确定删除这条工图记录？')) return;
          btn.disabled = true;
          try {
            await MC.deleteDrawingSession(btn.dataset.drawingDel);
            await loadDrawings(box);
          } catch (e) {
            alert('删除失败：' + (e.message || e));
            btn.disabled = false;
          }
        });
      });
    } catch (e) {
      const message = String(e.message || e || '');
      const missing = e.code === '42P01' || e.code === 'PGRST205' ||
        (/drawing_sessions/i.test(message) &&
          /(does not exist|could not find the table|schema cache|relation .* does not exist)/i.test(message));
      listEl.innerHTML = `<p class="muted">${missing ? '工图记录表尚未初始化，请先运行 drawing-teacher-schema.sql。' : '记录加载失败：' + esc(message)}</p>`;
    }
  }

  async function loadPrivacy(box) {
    const meta = (MC.user && MC.user.user_metadata) || {};
    box.innerHTML = `
      <div class="privacy-grid">
        <article class="data-card">
          <h3>导出我的数据</h3>
          <p>下载 JSON 文件，包含账号基础信息、收藏、计算历史、最近输入状态和工图问答记录。</p>
          <button class="primary-btn" id="exportDataBtn" type="button">导出 JSON</button>
        </article>

        <article class="data-card danger">
          <h3>清空云端计算数据</h3>
          <p>删除服务器上的收藏、计算历史、输入状态和工图问答记录。此操作不可恢复，建议先导出备份。</p>
          <button class="danger-btn" id="clearDataBtn" type="button">清空收藏与历史</button>
        </article>

        <article class="data-card">
          <h3>注销登录账号</h3>
          <p>清空业务数据不会删除 Supabase 中的登录账号。账号注销和邮箱更正可按隐私政策中的方式申请。</p>
          <a class="ghost-btn" href="privacy.html#rights">查看注销说明</a>
        </article>

        <article class="data-card">
          <h3>协议与隐私版本</h3>
          <p>
            隐私政策：<b>${esc(meta.privacy_version || '当前网页版本')}</b><br>
            用户协议：<b>${esc(meta.terms_version || '当前网页版本')}</b><br>
            ${meta.consented_at ? `同意时间：${esc(new Date(meta.consented_at).toLocaleString('zh-CN'))}` : '老账号未记录线上勾选时间。'}
          </p>
          <a class="ghost-btn" href="privacy.html" target="_blank" rel="noopener">打开隐私政策</a>
        </article>
      </div>
      <div id="privacyStatus" class="data-status" hidden></div>`;

    const statusEl = box.querySelector('#privacyStatus');
    function setStatus(type, message) {
      statusEl.hidden = false;
      statusEl.className = `data-status ${type}`;
      statusEl.textContent = message;
    }

    box.querySelector('#exportDataBtn').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = '正在导出…';
      try {
        const data = await MC.exportMyData();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `mech-calc-my-data-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setStatus('ok', '导出成功，文件已开始下载。');
        window.mcTrack && mcTrack('data_export');
      } catch (err) {
        setStatus('error', '导出失败：' + (err.message || err));
      } finally {
        btn.disabled = false;
        btn.textContent = '导出 JSON';
      }
    });

    box.querySelector('#clearDataBtn').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      if (!confirm('确定清空全部收藏、计算历史、输入状态和工图记录吗？此操作不可恢复。')) return;
      if (!confirm('请再次确认：建议先导出 JSON 备份。仍要清空吗？')) return;
      btn.disabled = true;
      btn.textContent = '正在清空…';
      try {
        await MC.clearMyBusinessData();
        setStatus('ok', '云端收藏、历史、输入状态和工图记录已清空。');
        window.mcTrack && mcTrack('data_clear');
      } catch (err) {
        setStatus('error', '清空失败：' + (err.message || err));
        btn.disabled = false;
        btn.textContent = '清空收藏与历史';
      }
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
