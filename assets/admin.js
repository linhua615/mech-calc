// 超级管理员命令方块：只调用 auth.js 中预置的只读管理接口。
(function () {
  const app = document.getElementById('adminApp');

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtDate(s) {
    if (!s) return '--';
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? '--' : d.toLocaleString('zh-CN', { hour12: false });
  }

  function shortId(id) {
    return id ? String(id).slice(0, 8) : '--';
  }

  function toolTitle(id) {
    const t = (window.TOOLS || []).find(x => x.id === id);
    return t ? t.title : (id || '--');
  }

  function renderSetup() {
    app.innerHTML = `
      <div class="admin-state">
        <h2>云服务尚未配置</h2>
        <p>请先在 <code>assets/config.js</code> 中配置 Supabase，再使用管理员命令方块。</p>
        <a class="primary-btn" href="me.html">返回账号中心</a>
      </div>`;
  }

  function renderLogin() {
    app.innerHTML = `
      <div class="admin-state">
        <h2>需要管理员登录</h2>
        <p>请使用已授权为唯一超级管理员的账号登录。</p>
        <a class="primary-btn" href="me.html?redirect=admin.html">前往登录</a>
      </div>`;
  }

  function renderForbidden() {
    app.innerHTML = `
      <div class="admin-state forbidden">
        <div class="forbidden-cube" aria-hidden="true">!</div>
        <h2>无权访问命令方块</h2>
        <p>当前账号 <b>${esc(MC.user && MC.user.email)}</b> 不是 <code>super_admin</code>。</p>
        <a class="ghost-btn" href="index.html">返回首页</a>
      </div>`;
  }

  function renderShell() {
    app.innerHTML = `
      <div class="admin-stat-grid" id="adminStats">
        <div class="admin-stat"><span>注册用户</span><strong data-stat="users">--</strong><em>profiles</em></div>
        <div class="admin-stat"><span>收藏记录</span><strong data-stat="favorites">--</strong><em>favorites</em></div>
        <div class="admin-stat"><span>计算历史</span><strong data-stat="history">--</strong><em>calc_history</em></div>
        <div class="admin-stat"><span>输入状态</span><strong data-stat="states">--</strong><em>tool_state</em></div>
      </div>

      <div class="command-block">
        <div class="cmd-titlebar">
          <span class="cmd-lights"><i></i><i></i><i></i></span>
          <b>COMMAND BLOCK</b>
          <small>mc-admin / read-only</small>
        </div>
        <div class="cmd-output" id="cmdOutput" aria-live="polite"></div>
        <form class="cmd-input-row" id="cmdForm">
          <span class="cmd-prefix">mc@mech:~$</span>
          <input id="cmdInput" type="text" autocomplete="off" spellcheck="false"
                 placeholder="输入 /help 查看可用命令，回车执行">
          <button class="cmd-run" type="submit">执行</button>
        </form>
      </div>

      <div class="cmd-quick">
        <button type="button" data-cmd="/stats">/stats 总览</button>
        <button type="button" data-cmd="/users">/users 用户</button>
        <button type="button" data-cmd="/history">/history 历史</button>
        <button type="button" data-cmd="/favorites">/favorites 收藏</button>
        <button type="button" data-cmd="/whoami">/whoami 身份</button>
        <button type="button" data-cmd="/clear">/clear 清屏</button>
      </div>`;
  }

  let outputEl;
  let inputEl;
  let formEl;
  let overview = null;
  const commandHistory = [];
  let historyCursor = -1;

  function print(html, type) {
    const line = document.createElement('div');
    line.className = 'cmd-line' + (type ? ' ' + type : '');
    line.innerHTML = html;
    outputEl.appendChild(line);
    outputEl.scrollTop = outputEl.scrollHeight;
  }

  function printUserCommand(cmd) {
    print(`<span class="cmd-echo-prefix">mc@mech:~$</span> ${esc(cmd)}`, 'echo');
  }

  function table(headers, rows) {
    if (!rows.length) {
      return '<div class="cmd-empty">暂无记录。</div>';
    }
    return `
      <div class="cmd-table-wrap">
        <table class="cmd-table">
          <thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
          <tbody>${rows.join('')}</tbody>
        </table>
      </div>`;
  }

  function userMap() {
    const map = new Map();
    (overview?.users || []).forEach(u => map.set(u.id, u.email || u.id));
    return map;
  }

  function renderStats(counts) {
    Object.entries(counts || {}).forEach(([key, value]) => {
      const el = app.querySelector(`[data-stat="${key}"]`);
      if (el) el.textContent = value;
    });
  }

  function helpHtml() {
    return `
      <div class="cmd-help">
        <b>可用命令</b>
        <code>/stats</code> 重新读取全站数量<br>
        <code>/users</code> 查看最近注册用户<br>
        <code>/history</code> 查看最近计算历史<br>
        <code>/favorites</code> 查看最近收藏<br>
        <code>/whoami</code> 查看当前管理员身份<br>
        <code>/clear</code> 清空终端输出
        <p>没有开放删除、改角色、执行 SQL 或读取密钥的命令。</p>
      </div>`;
  }

  function usersHtml() {
    const rows = (overview.users || []).map(u => `
      <tr>
        <td>${esc(u.email || '--')}</td>
        <td><span class="cmd-role ${u.role === 'super_admin' ? 'super' : ''}">${esc(u.role || 'user')}</span></td>
        <td>${esc(fmtDate(u.created_at))}</td>
      </tr>`);
    return table(['邮箱', '角色', '注册时间'], rows);
  }

  function historyHtml() {
    const emails = userMap();
    const rows = (overview.recentHistory || []).map(r => `
      <tr>
        <td>${esc(fmtDate(r.created_at))}</td>
        <td>${esc(emails.get(r.user_id) || shortId(r.user_id))}</td>
        <td>${esc(toolTitle(r.tool_id))}</td>
        <td>${esc(r.summary || r.title || '')}</td>
      </tr>`);
    return table(['时间', '用户', '工具', '摘要'], rows);
  }

  function favoritesHtml() {
    const emails = userMap();
    const rows = (overview.recentFavorites || []).map(r => `
      <tr>
        <td>${esc(fmtDate(r.created_at))}</td>
        <td>${esc(emails.get(r.user_id) || shortId(r.user_id))}</td>
        <td>${esc(toolTitle(r.tool_id))}</td>
      </tr>`);
    return table(['时间', '用户', '收藏工具'], rows);
  }

  async function refreshOverview() {
    overview = await MC.adminOverview();
    renderStats(overview.counts);
    return overview;
  }

  async function runCommand(raw) {
    const cmd = raw.trim();
    if (!cmd) return;
    commandHistory.push(cmd);
    historyCursor = commandHistory.length;
    printUserCommand(cmd);

    const name = cmd.toLowerCase().split(/\s+/)[0];

    try {
      if (name === '/clear') {
        outputEl.innerHTML = '';
        return;
      }
      if (name === '/help' || name === 'help') {
        print(helpHtml());
        return;
      }
      if (name === '/whoami') {
        print(`当前身份：<b>${esc(MC.user.email)}</b><br>角色：<span class="cmd-role super">${esc(MC.role)}</span>`);
        return;
      }
      if (name === '/stats') {
        print('<span class="cmd-muted">正在从 Supabase 读取……</span>');
        await refreshOverview();
        const c = overview.counts;
        print(`用户 <b>${c.users}</b> · 收藏 <b>${c.favorites}</b> · 历史 <b>${c.history}</b> · 输入状态 <b>${c.states}</b>`, 'success');
        return;
      }
      if (name === '/users') {
        if (!overview) await refreshOverview();
        print(usersHtml());
        return;
      }
      if (name === '/history') {
        if (!overview) await refreshOverview();
        print(historyHtml());
        return;
      }
      if (name === '/favorites') {
        if (!overview) await refreshOverview();
        print(favoritesHtml());
        return;
      }
      print(`未知命令：<code>${esc(name)}</code>。输入 <code>/help</code> 查看命令列表。`, 'error');
    } catch (e) {
      print(`命令执行失败：${esc(e.message || e)}`, 'error');
    }
  }

  async function boot() {
    renderShell();
    outputEl = document.getElementById('cmdOutput');
    inputEl = document.getElementById('cmdInput');
    formEl = document.getElementById('cmdForm');

    formEl.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = inputEl.value;
      inputEl.value = '';
      runCommand(value);
    });

    document.querySelectorAll('[data-cmd]').forEach(btn => {
      btn.addEventListener('click', () => runCommand(btn.dataset.cmd));
    });

    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (!commandHistory.length) return;
        historyCursor = Math.max(0, historyCursor - 1);
        inputEl.value = commandHistory[historyCursor] || '';
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (historyCursor >= commandHistory.length) return;
        historyCursor += 1;
        inputEl.value = commandHistory[historyCursor] || '';
      }
    });

    inputEl.focus();
    print('正在校验超级管理员策略并读取概览……', 'muted');
    try {
      await refreshOverview();
      outputEl.innerHTML = '';
      print('<b class="cmd-ok">COMMAND BLOCK ONLINE</b> · 欢迎，唯一超级管理员。');
      print(helpHtml());
      print(`用户 <b>${overview.counts.users}</b> · 收藏 <b>${overview.counts.favorites}</b> · 历史 <b>${overview.counts.history}</b> · 输入状态 <b>${overview.counts.states}</b>`, 'success');
      window.mcTrack && mcTrack('admin_view', { page: 'command_block' });
    } catch (e) {
      print(`初始化失败：${esc(e.message || e)}`, 'error');
    }
  }

  MC.ready.then(() => {
    if (!MC.enabled) return renderSetup();
    if (!MC.user) return renderLogin();
    if (!MC.isAdmin) return renderForbidden();
    boot();
  }).catch(e => {
    app.innerHTML = `<div class="admin-state forbidden"><h2>初始化失败</h2><p>${esc(e.message || e)}</p></div>`;
  });
})();
