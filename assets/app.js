// 详情页渲染器：根据 URL 里的 id 找到工具定义并生成表单/资料。
(function () {
  const app = document.getElementById('app');
  const id = new URLSearchParams(location.search).get('id');
  const meta = (window.TOOLS || []).find(t => t.id === id);

  if (!meta) {
    app.innerHTML = '<a class="back" href="index.html">← 返回首页</a><div class="panel"><h1>没有这个工具</h1><p>它可能还在开发中。</p></div>';
    return;
  }

  document.title = meta.title + ' - 机械工具箱';
  const badge = meta.kind === 'calc'
    ? '<span class="badge badge-calc">可计算</span>'
    : '<span class="badge badge-data">资料版 · 以现行标准为准</span>';

  let html = `
    <a class="back" href="index.html">← 返回全部工具</a>
    <div class="tool-head">
      <h1>${meta.title}</h1>
      <p>${meta.desc}</p>
      ${badge}
    </div>`;

  if (meta.kind === 'calc') {
    html += `
      <section class="panel">
        <div class="form-grid" id="form"></div>
      </section>
      <div class="formula" id="formula"></div>
      <div class="results" id="results"></div>
      <div class="note" id="note"></div>`;
  } else {
    html += `<section class="panel guide">${(window.GUIDES && window.GUIDES[id]) || '<p>资料整理中，敬请期待。</p>'}</section>`;
  }

  app.innerHTML = html;

  if (meta.kind === 'calc') initCalc(id);

  function initCalc(calcId) {
    const def = window.CALCS && window.CALCS[calcId];
    const formEl = document.getElementById('form');
    const formulaEl = document.getElementById('formula');
    const resultsEl = document.getElementById('results');
    const noteEl = document.getElementById('note');

    if (!def) {
      formEl.innerHTML = '<p>计算定义缺失。</p>';
      return;
    }

    formulaEl.textContent = def.formula || '';
    noteEl.innerHTML = def.note || '';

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
        input = `<input data-key="${f.key}" type="number" value="${f.value}"
          min="${f.min === undefined ? '' : f.min}" step="${f.step === undefined ? 'any' : f.step}">`;
      }
      return `<div class="field"><label>${f.label}${unit}${input}</label></div>`;
    }).join('');

    function values() {
      const v = {};
      formEl.querySelectorAll('[data-key]').forEach(el => {
        v[el.dataset.key] = el.type === 'select-one' ? el.value : parseFloat(el.value);
      });
      return v;
    }

    function render() {
      let outputs = [];
      try {
        outputs = def.compute(values()) || [];
      } catch (e) {
        outputs = [{ label: '计算出错', value: '--' }];
      }
      resultsEl.innerHTML = outputs.map(o => {
        const val = (typeof o.value === 'number' && isFinite(o.value))
          ? o.value.toFixed(o.digits === undefined ? 1 : o.digits)
          : (o.value == null || o.value === '' ? '--' : o.value);
        return `<div class="result${o.accent ? ' accent' : ''}">
          <span>${o.label}</span>
          <strong>${val}</strong><em>${o.unit || ''}</em>
        </div>`;
      }).join('');
    }

    formEl.addEventListener('input', render);
    formEl.addEventListener('change', render);
    render();
  }
})();
