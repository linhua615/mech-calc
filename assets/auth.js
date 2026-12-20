// 账号、收藏、计算历史与云同步。
// 仅使用 Supabase 的 anon public key；所有表都通过 RLS 限制为用户本人读写。
(function () {
  const cfg = window.MC_CONFIG || {};
  const enabled = !!(window.supabase && cfg.supabaseUrl && cfg.supabaseAnonKey);
  let sb = null;
  let user = null;
  let profile = null;
  let favSet = new Set();
  const authListeners = new Set();

  if (enabled) {
    sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true }
    });

    sb.auth.onAuthStateChange((_event, session) => {
      user = session && session.user ? session.user : null;
      if (user && window.mcIdentify) window.mcIdentify(user.id);
      emitAuth();
      if (user) {
        refreshFavorites();
        refreshProfile();
      } else {
        profile = null;
        favSet = new Set();
        paintFavButtons();
      }
    });
  }

  const ready = enabled
    ? sb.auth.getUser().then(({ data }) => {
        user = data.user || null;
        if (user && window.mcIdentify) window.mcIdentify(user.id);
        emitAuth();
        if (user) return Promise.all([refreshFavorites(), refreshProfile()]);
      }).catch(() => {})
    : Promise.resolve();

  function emitAuth() {
    authListeners.forEach(fn => {
      try { fn(user); } catch (e) { console.error(e); }
    });
    renderBar();
  }

  function onAuthChange(fn) {
    authListeners.add(fn);
    fn(user);
    return () => authListeners.delete(fn);
  }

  function renderBar() {
    const slot = document.querySelector('[data-mc-bar]');
    if (!slot) return;
    if (!enabled) {
      slot.innerHTML = '';
      return;
    }
    const here = location.pathname.split('/').pop() + location.search;
    if (user) {
      const name = (user.email || '我的').split('@')[0];
      const crown = profile && profile.role === 'super_admin' ? '👑' : '★';
      slot.innerHTML = `<a class="account-link" href="me.html">${crown} ${escapeHtml(name)}</a>`;
    } else {
      const redirect = encodeURIComponent(here || 'index.html');
      slot.innerHTML = `<a class="account-link" href="me.html?redirect=${redirect}">登录 / 收藏同步</a>`;
    }
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function isMissingDrawingTableError(error) {
    const message = String(error && (error.message || error.details) || '');
    return error?.code === '42P01' ||
      error?.code === 'PGRST205' ||
      /drawing_sessions/i.test(message) &&
      /(does not exist|could not find the table|schema cache|relation .* does not exist)/i.test(message);
  }

  async function signIn(email, password) {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw friendlyAuthError(error);
    return data;
  }

  async function signUp(email, password, metadata) {
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: new URL('me.html', location.href).href,
        data: metadata || {}
      }
    });
    if (error) throw friendlyAuthError(error);
    return data;
  }

  async function signOut() {
    const { error } = await sb.auth.signOut();
    if (error) throw error;
  }

  function friendlyAuthError(error) {
    const msg = error && error.message ? error.message : String(error);
    const map = [
      [/Invalid login credentials/i, '邮箱或密码不正确。'],
      [/User already registered/i, '这个邮箱已经注册过，直接登录即可。'],
      [/Email not confirmed/i, '邮箱还没确认，请先点击确认邮件中的链接；或在 Supabase 关闭邮箱确认。'],
      [/Password should be at least/i, '密码至少需要 6 位。'],
      [/Failed to fetch|NetworkError|timeout/i, '连接 Supabase 失败，可能是网络问题，请稍后重试或检查项目 URL。']
    ];
    const hit = map.find(([re]) => re.test(msg));
    const e = new Error(hit ? hit[1] : msg);
    e.raw = msg;
    return e;
  }

  async function refreshProfile() {
    if (!enabled || !user) {
      profile = null;
      renderBar();
      return null;
    }
    const { data, error } = await sb
      .from('profiles')
      .select('email,role')
      .eq('id', user.id)
      .maybeSingle();

    if (error) {
      profile = { email: user.email || '', role: 'user' };
    } else {
      profile = data || { email: user.email || '', role: 'user' };
    }
    emitAuth();
    document.dispatchEvent(new CustomEvent('mc:profile-changed'));
    return profile;
  }

  async function refreshFavorites() {
    if (!enabled || !user) {
      favSet = new Set();
      paintFavButtons();
      return [];
    }
    const { data, error } = await sb
      .from('favorites')
      .select('tool_id')
      .eq('user_id', user.id);
    if (error) throw error;
    favSet = new Set((data || []).map(r => r.tool_id));
    paintFavButtons();
    document.dispatchEvent(new CustomEvent('mc:favorites-changed'));
    return Array.from(favSet);
  }

  function isFavorite(toolId) {
    return favSet.has(toolId);
  }

  function paintFavButtons(root) {
    (root || document).querySelectorAll('[data-fav]').forEach(btn => {
      const id = btn.dataset.fav;
      const active = favSet.has(id);
      btn.classList.toggle('active', active);
      btn.textContent = active ? '★ 已收藏' : '☆ 收藏';
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  async function toggleFavorite(toolId) {
    if (!enabled) {
      location.href = 'me.html?setup=1';
      return false;
    }
    if (!user) {
      const back = encodeURIComponent(location.pathname.split('/').pop() + location.search);
      location.href = `me.html?redirect=${back}`;
      return false;
    }
    const active = favSet.has(toolId);
    // 乐观更新，失败再回滚。
    if (active) favSet.delete(toolId); else favSet.add(toolId);
    paintFavButtons();
    try {
      if (active) {
        const { error } = await sb.from('favorites').delete()
          .eq('user_id', user.id).eq('tool_id', toolId);
        if (error) throw error;
      } else {
        const { error } = await sb.from('favorites').insert({ user_id: user.id, tool_id: toolId });
        if (error) throw error;
      }
      window.mcTrack && mcTrack(active ? 'favorite_remove' : 'favorite_add', { tool: toolId });
      document.dispatchEvent(new CustomEvent('mc:favorites-changed'));
      return !active;
    } catch (e) {
      if (active) favSet.add(toolId); else favSet.delete(toolId);
      paintFavButtons();
      throw e;
    }
  }

  async function listFavorites() {
    if (!user) return [];
    const { data, error } = await sb.from('favorites')
      .select('tool_id,created_at').order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async function addHistory(record) {
    if (!enabled || !user) throw new Error('NOT_LOGGED_IN');
    const row = {
      user_id: user.id,
      tool_id: record.tool_id,
      title: record.title || record.tool_id,
      inputs: record.inputs || {},
      summary: record.summary || ''
    };
    const { data, error } = await sb.from('calc_history').insert(row).select('id').single();
    if (error) throw error;
    return data;
  }

  async function listHistory(limit) {
    if (!user) return [];
    const { data, error } = await sb.from('calc_history')
      .select('id,tool_id,title,summary,created_at')
      .order('created_at', { ascending: false })
      .limit(limit || 50);
    if (error) throw error;
    return data || [];
  }

  async function removeHistory(id) {
    if (!user) return;
    const { error } = await sb.from('calc_history').delete().eq('id', id).eq('user_id', user.id);
    if (error) throw error;
  }

  async function exportMyData() {
    if (!user) throw new Error('NOT_LOGGED_IN');
    const [profileRes, favoritesRes, historyRes, stateRes, drawingRes] = await Promise.all([
      sb.from('profiles').select('id,email,role,created_at,updated_at').eq('id', user.id).maybeSingle(),
      sb.from('favorites').select('tool_id,created_at').eq('user_id', user.id).order('created_at', { ascending: false }),
      sb.from('calc_history').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
      sb.from('tool_state').select('tool_id,inputs,updated_at').eq('user_id', user.id).order('updated_at', { ascending: false }),
      sb.from('drawing_sessions').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
    ]);
    const requiredError = [profileRes, favoritesRes, historyRes, stateRes].find(r => r.error);
    if (requiredError) throw requiredError.error;
    const drawingMissing = drawingRes.error && isMissingDrawingTableError(drawingRes.error);
    if (drawingRes.error && !drawingMissing) throw drawingRes.error;
    return {
      exported_at: new Date().toISOString(),
      user: { id: user.id, email: user.email },
      profile: profileRes.data || null,
      favorites: favoritesRes.data || [],
      calc_history: historyRes.data || [],
      tool_state: stateRes.data || [],
      drawing_sessions: drawingMissing ? [] : (drawingRes.data || [])
    };
  }

  async function clearMyBusinessData() {
    if (!user) throw new Error('NOT_LOGGED_IN');
    const tables = ['favorites', 'calc_history', 'tool_state', 'drawing_sessions'];
    for (const table of tables) {
      const { error } = await sb.from(table).delete().eq('user_id', user.id);
      const missingDrawingTable = table === 'drawing_sessions' && error && isMissingDrawingTableError(error);
      if (error && !missingDrawingTable) throw error;
    }
    favSet = new Set();
    paintFavButtons();
    document.dispatchEvent(new CustomEvent('mc:favorites-changed'));
  }

  async function getDrawingQuota() {
    if (!user) throw new Error('NOT_LOGGED_IN');
    const { data, error } = await sb.rpc('drawing_quota_today', { p_daily_limit: 2 });
    if (error) throw error;
    return data;
  }

  async function askDrawingTeacher(payload) {
    if (!enabled || !user) throw new Error('NOT_LOGGED_IN');
    const { data, error } = await sb.functions.invoke('drawing-teacher', { body: payload });
    if (error) {
      let serverData = null;
      try {
        if (error.context && typeof error.context.json === 'function') {
          serverData = await error.context.json();
        }
      } catch (_) { /* 保留原始错误 */ }
      const e = new Error(serverData?.error || error.message || '工图老师服务调用失败');
      e.code = serverData?.code || error.name || 'FUNCTION_ERROR';
      e.quota = serverData?.quota || null;
      throw e;
    }
    if (data && data.error) {
      const e = new Error(data.error);
      e.code = data.code || 'FUNCTION_ERROR';
      e.quota = data.quota || null;
      throw e;
    }
    return data;
  }

  async function listDrawingSessions(limit) {
    if (!user) return [];
    const { data, error } = await sb.from('drawing_sessions')
      .select('id,question_type,question,image_name,answer,model,created_at')
      .order('created_at', { ascending: false })
      .limit(limit || 20);
    if (error) throw error;
    return data || [];
  }

  async function saveDrawingSession(record) {
    if (!user) throw new Error('NOT_LOGGED_IN');
    const row = {
      user_id: user.id,
      question_type: record.questionType || 'general',
      question: record.question || '',
      image_name: record.imageName || '',
      answer: record.answer || '',
      model: record.model || ''
    };
    const { data, error } = await sb.from('drawing_sessions')
      .insert(row)
      .select('id,created_at')
      .single();
    if (error) throw error;
    return data;
  }

  async function deleteDrawingSession(id) {
    if (!user) return;
    const { error } = await sb.from('drawing_sessions')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) throw error;
  }

  async function getState(toolId) {
    if (!enabled || !user) return null;
    const { data, error } = await sb.from('tool_state')
      .select('inputs,updated_at')
      .eq('user_id', user.id)
      .eq('tool_id', toolId)
      .maybeSingle();
    if (error) throw error;
    return data ? data.inputs : null;
  }

  let stateTimer = null;
  function saveStateDebounced(toolId, inputs, delay) {
    if (!enabled || !user) return;
    clearTimeout(stateTimer);
    stateTimer = setTimeout(async () => {
      try {
        await sb.from('tool_state').upsert({
          user_id: user.id,
          tool_id: toolId,
          inputs,
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id,tool_id' });
      } catch (e) { /* 自动保存失败不打扰计算 */ }
    }, delay || 1200);
  }

  function assertSuperAdmin() {
    if (!enabled || !user) throw new Error('NOT_LOGGED_IN');
    if (!profile || profile.role !== 'super_admin') {
      throw new Error('FORBIDDEN: 当前账号没有管理员权限');
    }
  }

  async function countTable(table) {
    const { count, error } = await sb
      .from(table)
      .select('*', { count: 'exact', head: true });
    if (error) throw error;
    return count || 0;
  }

  async function adminOverview() {
    assertSuperAdmin();

    const [
      userCount,
      favoriteCount,
      historyCount,
      stateCount,
      usersRes,
      historyRes,
      favoritesRes
    ] = await Promise.all([
      countTable('profiles'),
      countTable('favorites'),
      countTable('calc_history'),
      countTable('tool_state'),
      sb.from('profiles')
        .select('id,email,role,created_at,updated_at')
        .order('created_at', { ascending: false })
        .limit(50),
      sb.from('calc_history')
        .select('id,user_id,tool_id,title,summary,created_at')
        .order('created_at', { ascending: false })
        .limit(12),
      sb.from('favorites')
        .select('id,user_id,tool_id,created_at')
        .order('created_at', { ascending: false })
        .limit(12)
    ]);

    if (usersRes.error) throw usersRes.error;
    if (historyRes.error) throw historyRes.error;
    if (favoritesRes.error) throw favoritesRes.error;

    return {
      counts: {
        users: userCount,
        favorites: favoriteCount,
        history: historyCount,
        states: stateCount
      },
      users: usersRes.data || [],
      recentHistory: historyRes.data || [],
      recentFavorites: favoritesRes.data || []
    };
  }

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-fav]');
    if (!btn) return;
    e.preventDefault();
    toggleFavorite(btn.dataset.fav).catch(err => {
      alert('收藏失败：' + (err.message || err));
    });
  });

  window.MC = {
    enabled,
    ready,
    get user() { return user; },
    get profile() { return profile; },
    get role() { return profile && profile.role ? profile.role : 'user'; },
    get isAdmin() { return profile && profile.role === 'super_admin'; },
    onAuthChange,
    signIn, signUp, signOut,
    refreshProfile, refreshFavorites, isFavorite, applyFavButtons: paintFavButtons, toggleFavorite,
    listFavorites, addHistory, listHistory, removeHistory,
    exportMyData, clearMyBusinessData,
    getState, saveStateDebounced,
    getDrawingQuota, askDrawingTeacher, listDrawingSessions,
    saveDrawingSession, deleteDrawingSession,
    adminOverview
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderBar);
  } else {
    renderBar();
  }
})();
