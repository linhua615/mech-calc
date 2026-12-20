// 详情页渲染器：根据 URL 里的 id 找到工具定义并生成表单/资料。
(function () {
  const app = document.getElementById('app');
  const id = new URLSearchParams(location.search).get('id');
  const meta = (window.TOOLS || []).find(t => t.id === id);

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  document.body.dataset.page = 'tool';
  document.body.dataset.domain = meta
    ? (meta.domain || (meta.kind === 'calc' ? 'mech' : 'data'))
    : 'unknown';

  if (!meta) {
    app.innerHTML = '<a class="back" href="index.html">← 返回首页</a><div class="panel"><h1>没有这个工具</h1><p>它可能还在开发中。</p></div>';
    addFooter();
    return;
  }

  document.title = meta.title + ' - 机械工具箱';
  window.mcTrack && mcTrack('tool_view', { tool: id, kind: meta.kind });
  const badge = meta.kind === 'calc'
    ? `<span class="badge badge-calc">${meta.domain || 'CALC'}</span>`
    : '<span class="badge badge-data">DATA</span>';

  let html = `
    <a class="back" href="index.html">← 返回全部工具</a>
    <div class="tool-head" data-domain="${meta.domain || (meta.kind === 'calc' ? 'MECH' : 'DATA')}">
      <div class="tool-head-glow" aria-hidden="true"></div>
      <h1>${meta.title}</h1>
      <p>${meta.desc}</p>
      ${badge}
      <div class="tool-actions">
        <button class="fav-btn" type="button" data-fav="${id}" aria-pressed="false">☆ 收藏</button>
        ${meta.kind === 'calc' ? '<button class="save-history-btn" id="saveHistory" type="button">保存结果</button><button class="pdf-btn" id="exportPdf" type="button">导出 PDF</button>' : ''}
      </div>
    </div>`;

  if (meta.kind === 'calc') {
    html += `
      <div class="calc-workbench">
        <div class="calc-primary">
          <section class="panel calc-input-panel">
            <div class="panel-title">
              <span><i></i>参数输入</span>
              <small>INPUT PARAMETERS</small>
            </div>
            <div class="form-grid" id="form"></div>
          </section>
          <div class="hud-label">计算模型 / FORMULA</div>
          <div class="formula" id="formula"></div>
        </div>
        <aside class="calc-result-dock">
          <div class="hud-label">实时输出 / OUTPUT</div>
          <div class="results" id="results"></div>
          <div class="dock-hint">修改任意参数，结果与计算过程会即时刷新。</div>
        </aside>
      </div>
      <div class="hud-label calc-steps-label" id="stepsLabel">计算过程 / STEP-BY-STEP</div>
      <section class="panel calc-steps" id="steps" hidden></section>
      <div class="note" id="note"></div>
      <div id="guideExtra"></div>`;
  } else {
    html += `<section class="panel guide">${(window.GUIDES && window.GUIDES[id]) || '<p>资料整理中，敬请期待。</p>'}</section>`;
  }

  app.innerHTML = html;

  if (window.MC) {
    MC.ready.then(() => MC.applyFavButtons(app));
    document.addEventListener('mc:favorites-changed', () => MC.applyFavButtons(app));
  }

  if (meta.kind === 'calc') initCalc(id, meta);
  addFooter();

  function initCalc(calcId, toolMeta) {
    const def = window.CALCS && window.CALCS[calcId];
    const formEl = document.getElementById('form');
    const formulaEl = document.getElementById('formula');
    const resultsEl = document.getElementById('results');
    const stepsEl = document.getElementById('steps');
    const stepsLabelEl = document.getElementById('stepsLabel');
    const noteEl = document.getElementById('note');
    const guideEl = document.getElementById('guideExtra');

    if (!def) {
      formEl.innerHTML = '<p>计算定义缺失。</p>';
      if (stepsEl) stepsEl.hidden = true;
      if (stepsLabelEl) stepsLabelEl.hidden = true;
      return;
    }

    formulaEl.textContent = def.formula || '';
    noteEl.innerHTML = def.note || '';
    if (window.GUIDES && window.GUIDES[calcId]) {
      guideEl.innerHTML = `<section class="panel guide">${window.GUIDES[calcId]}</section>`;
    }

    formEl.innerHTML = def.fields.map(f => {
      const unit = f.unit ? ` <i>(${f.unit})</i>` : '';
      let input;
      if (f.type === 'select') {
        input = `<select data-key="${f.key}">` +
          f.options.map(o => {
            const v = Array.isArray(o) ? o[0] : o.value;
            const t = Array.isArray(o) ? o[1] : o.label;
            const selected = String(v) === String(f.value) ? ' selected' : '';
            return `<option value="${v}"${selected}>${t}</option>`;
          }).join('') + `</select>`;
      } else {
        const inputType = f.type === 'text' ? 'text' : 'number';
        input = `<input data-key="${f.key}" type="${inputType}" value="${f.value}"
          min="${f.min === undefined ? '' : f.min}" step="${f.step === undefined ? 'any' : f.step}">`;
      }
      return `<div class="field"><label>${f.label}${unit}${input}</label></div>`;
    }).join('');

    function values() {
      const v = {};
      formEl.querySelectorAll('[data-key]').forEach(el => {
        if (el.tagName === 'SELECT') {
          const raw = el.value;
          const num = Number(raw);
          v[el.dataset.key] = raw.trim() !== '' && Number.isFinite(num) ? num : raw;
        } else if (el.type === 'text') {
          v[el.dataset.key] = el.value;
        } else {
          v[el.dataset.key] = parseFloat(el.value);
        }
      });
      return v;
    }

    let lastOutputs = [];
    let lastSteps = [];

    function formatOutput(o) {
      if (typeof o.value === 'number' && isFinite(o.value)) {
        return o.value.toFixed(o.digits === undefined ? 1 : o.digits);
      }
      return (o.value == null || o.value === '') ? '--' : String(o.value);
    }

    function renderSteps(steps) {
      lastSteps = Array.isArray(steps) ? steps : [];
      if (!stepsEl || !stepsLabelEl) return;
      if (!lastSteps.length) {
        stepsEl.hidden = true;
        stepsLabelEl.hidden = true;
        stepsEl.innerHTML = '';
        return;
      }
      stepsEl.hidden = false;
      stepsLabelEl.hidden = false;
      stepsEl.innerHTML = lastSteps.map((step, i) => `
        <div class="calc-step">
          <div class="step-index">${i + 1}</div>
          <div class="step-body">
            <h4>${escHtml(step.title || `步骤 ${i + 1}`)}</h4>
            ${(step.lines || []).map(line => `<div class="step-line">${escHtml(line)}</div>`).join('')}
            ${step.result ? `<div class="step-result">${escHtml(step.result)}</div>` : ''}
            ${step.note ? `<p class="step-note">${escHtml(step.note)}</p>` : ''}
          </div>
        </div>`).join('');
    }

    function render() {
      const inputValues = values();
      try {
        lastOutputs = def.compute(inputValues) || [];
      } catch (e) {
        lastOutputs = [{ label: '计算出错', value: '--' }];
      }
      resultsEl.innerHTML = lastOutputs.map((o, i) => {
        const val = formatOutput(o);
        return `<div class="result${o.accent ? ' accent' : ''}" style="--i:${i}">
          <span>${o.label}</span>
          <div class="result-value"><strong>${val}</strong><em>${o.unit || ''}</em></div>
          <b class="result-corner"></b>
        </div>`;
      }).join('');

      const steps = lastOutputs.steps
        || (typeof def.explain === 'function' ? def.explain(inputValues, lastOutputs) : null);
      renderSteps(steps);
    }

    function applyValues(saved) {
      if (!saved || typeof saved !== 'object') return;
      Object.entries(saved).forEach(([key, val]) => {
        const el = formEl.querySelector(`[data-key="${key}"]`);
        if (el && val != null) el.value = val;
      });
    }

    let trackedUse = false;
    function handleChange() {
      render();
      if (!trackedUse) {
        trackedUse = true;
        window.mcTrack && mcTrack('calc_use', { tool: calcId });
      }
      if (window.MC && MC.user) MC.saveStateDebounced(calcId, values());
    }

    formEl.addEventListener('input', handleChange);
    formEl.addEventListener('change', handleChange);
    render();

    const saveBtn = document.getElementById('saveHistory');
    if (saveBtn) {
      saveBtn.addEventListener('click', async () => {
        if (!window.MC || !MC.enabled) {
          location.href = 'me.html?setup=1';
          return;
        }
        if (!MC.user) {
          const back = encodeURIComponent(location.pathname.split('/').pop() + location.search);
          location.href = `me.html?redirect=${back}`;
          return;
        }
        const oldText = saveBtn.textContent;
        saveBtn.disabled = true;
        saveBtn.textContent = '保存中…';
        try {
          const summary = lastOutputs
            .filter(o => o.value !== '--')
            .slice(0, 4)
            .map(o => `${o.label} ${formatOutput(o)}${o.unit ? ' ' + o.unit : ''}`)
            .join('；');
          await MC.addHistory({
            tool_id: calcId,
            title: toolMeta.title,
            inputs: values(),
            summary
          });
          saveBtn.textContent = '已保存 ✓';
          window.mcTrack && mcTrack('history_save', { tool: calcId });
          setTimeout(() => {
            saveBtn.textContent = oldText;
            saveBtn.disabled = false;
          }, 1800);
        } catch (e) {
          saveBtn.disabled = false;
          saveBtn.textContent = oldText;
          alert('保存失败：' + (e.message || e));
        }
      });
    }

    const pdfBtn = document.getElementById('exportPdf');
    if (pdfBtn) {
      pdfBtn.addEventListener('click', () => {
        const oldText = pdfBtn.textContent;
        pdfBtn.disabled = true;
        pdfBtn.textContent = '生成中…';
        try {
          exportPdfReport();
          window.mcTrack && mcTrack('pdf_export', { tool: calcId });
        } catch (e) {
          alert('导出失败：' + (e.message || e));
        } finally {
          setTimeout(() => {
            pdfBtn.disabled = false;
            pdfBtn.textContent = oldText;
          }, 700);
        }
      });
    }

    function exportPdfReport() {
      const escHtml = s => String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

      const inputRows = def.fields.map(f => {
        const el = formEl.querySelector(`[data-key="${f.key}"]`);
        let display = '--';
        if (el) {
          if (el.tagName === 'SELECT') {
            display = el.selectedOptions && el.selectedOptions[0]
              ? el.selectedOptions[0].textContent
              : el.value;
          } else {
            display = el.value;
            if (f.unit && el.type !== 'text') display += ' ' + f.unit;
          }
        }
        return `<tr><th>${escHtml(f.label)}</th><td>${escHtml(display)}</td></tr>`;
      }).join('');

      const outputRows = lastOutputs.map(o => `
        <tr class="${o.accent ? 'accent' : ''}">
          <td>${escHtml(o.label)}</td>
          <td class="num">${escHtml(formatOutput(o))} ${escHtml(o.unit || '')}</td>
        </tr>`).join('');

      const stepsHtml = lastSteps.length ? `
        <h2>计算过程</h2>
        <div class="pdf-steps">
          ${lastSteps.map((step, i) => `
            <div class="pdf-step">
              <b>${i + 1}. ${escHtml(step.title || '')}</b>
              ${(step.lines || []).map(line => `<div>${escHtml(line)}</div>`).join('')}
              ${step.result ? `<div class="pdf-step-result">${escHtml(step.result)}</div>` : ''}
            </div>`).join('')}
        </div>` : '';

      const now = new Date().toLocaleString('zh-CN');
      const reportHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>${escHtml(toolMeta.title)} - 计算报告</title>
<style>
  @page { margin: 16mm; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #111827; font-family: "Microsoft YaHei", system-ui, sans-serif; line-height: 1.6; }
  .head { border-bottom: 3px solid #0e7490; padding-bottom: 14px; margin-bottom: 18px; }
  .kicker { color: #0e7490; font-size: 11px; letter-spacing: .22em; font-weight: 800; }
  h1 { margin: 6px 0 4px; font-size: 25px; }
  .meta { color: #64748b; font-size: 12px; }
  h2 { font-size: 15px; margin: 20px 0 9px; padding-left: 9px; border-left: 4px solid #0891b2; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }
  th { width: 46%; background: #ecfeff; color: #164e63; font-weight: 700; }
  .outputs td.num { font-weight: 800; color: #075985; font-variant-numeric: tabular-nums; }
  .outputs tr.accent td { background: #fffbeb; }
  .outputs tr.accent td.num { color: #b45309; }
  .formula, .note { border-radius: 8px; padding: 11px 13px; font-size: 12.5px; }
  .formula { background: #f1f5f9; border: 1px solid #cbd5e1; color: #164e63; }
  .note { background: #f8fafc; border: 1px dashed #94a3b8; color: #475569; }
  .pdf-steps { display: grid; gap: 8px; }
  .pdf-step { border: 1px solid #cbd5e1; border-radius: 8px; padding: 9px 11px; font-size: 12px; color: #334155; }
  .pdf-step div { margin-top: 3px; }
  .pdf-step-result { color: #92400e; font-weight: 800; }
  .foot { margin-top: 20px; padding-top: 10px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 11px; }
  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style>
</head>
<body>
  <div class="head">
    <div class="kicker">MECH CALCULATION REPORT</div>
    <h1>${escHtml(toolMeta.title)}</h1>
    <div class="meta">生成时间：${escHtml(now)}　·　机械工具箱 mech-calc</div>
  </div>

  <h2>输入参数</h2>
  <table>${inputRows}</table>

  <h2>计算结果</h2>
  <table class="outputs">${outputRows}</table>

  ${stepsHtml}

  <h2>计算模型</h2>
  <div class="formula">${escHtml(def.formula || '')}</div>

  <h2>使用说明与限制</h2>
  <div class="note">${escHtml(def.note || '')}</div>

  <div class="foot">
    本报告由浏览器本地计算生成，仅用于学习、课程设计和结构初估，不能替代正式工程校核、现行标准和专业工程师判断。
  </div>
  <script>
    window.addEventListener('load', function () {
      setTimeout(function () { window.print(); }, 350);
    });
  <\/script>
</body>
</html>`;

      const win = window.open('', '_blank', 'width=920,height=1000');
      if (!win) throw new Error('浏览器拦截了打印窗口，请允许弹出窗口后重试');
      win.document.open();
      win.document.write(reportHtml);
      win.document.close();
      win.focus();
    }

    if (window.MC) {
      MC.ready.then(async () => {
        if (!MC.user) return;
        try {
          const saved = await MC.getState(calcId);
          if (saved) {
            applyValues(saved);
            render();
          }
        } catch (e) { /* 云端状态读取失败时使用默认值 */ }
      });
    }
  }

  function addFooter() {
    const footer = document.createElement('footer');
    footer.className = 'footer legal-footer';
    footer.innerHTML = `
      <p><a href="index.html">首页</a> · <a href="privacy.html">隐私政策</a> · <a href="terms.html">用户协议</a></p>
      <p>所有结果仅用于学习、课程设计和结构初估，不能替代正式工程校核与现行标准。</p>
      <p class="privacy-note">账号与云同步数据保存在 Supabase；登录后的计算输入会按收藏、历史和输入同步功能保存；访问统计使用 Vercount 与 Microsoft Clarity。</p>
      <p style="margin-top:6px">
        <span id="busuanzi_container_site_pv" style="display:none">本站总访问 <b id="busuanzi_value_site_pv">--</b> 次</span>
        &nbsp;·&nbsp;
        <span id="busuanzi_container_site_uv" style="display:none">访客 <b id="busuanzi_value_site_uv">--</b> 人</span>
      </p>`;
    app.appendChild(footer);

    if (!window.__counterLoaded) {
      window.__counterLoaded = true;
      const s = document.createElement('script');
      s.src = 'https://cn.vercount.one/js';
      s.defer = true;
      document.body.appendChild(s);
    }
  }
})();
