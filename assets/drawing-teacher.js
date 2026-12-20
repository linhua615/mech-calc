// 工图老师前端：图片压缩、调用 Edge Function、渲染 Markdown 和历史记录。
(function () {
  'use strict';

  const MC = window.MC;
  const $ = (id) => document.getElementById(id);

  const gate = $('authGate');
  const app = $('teacherApp');
  const dropZone = $('dropZone');
  const fileInput = $('imageInput');
  const uploadEmpty = $('uploadEmpty');
  const previewWrap = $('previewWrap');
  const previewImg = $('previewImg');
  const removeImageBtn = $('removeImage');
  const typeWrap = $('questionTypes');
  const questionText = $('questionText');
  const submitBtn = $('submitBtn');
  const quotaText = $('quotaText');
  const answerEmpty = $('answerEmpty');
  const answerLoading = $('answerLoading');
  const answerContent = $('answerContent');
  const answerError = $('answerError');
  const historyList = $('historyList');

  const TYPE_LABELS = {
    general: '综合讲解',
    read: '读懂视图',
    check: '检查标注',
    model: '建模顺序',
    homework: '题目思路'
  };

  const state = {
    user: null,
    image: '',
    imageName: '',
    questionType: 'general',
    loading: false
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function inlineMarkdown(text) {
    let html = escapeHtml(text);
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    return html;
  }

  function markdownToHtml(markdown) {
    const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let listType = null;

    const closeList = () => {
      if (listType) {
        out.push(`</${listType}>`);
        listType = null;
      }
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) {
        closeList();
        continue;
      }

      const heading = line.match(/^(#{1,4})\s+(.+)$/);
      if (heading) {
        closeList();
        const level = Math.min(heading[1].length + 1, 5);
        out.push(`<h${level}>${inlineMarkdown(heading[2])}</h${level}>`);
        continue;
      }

      const unordered = line.match(/^[-*•]\s+(.+)$/);
      if (unordered) {
        if (listType !== 'ul') {
          closeList();
          out.push('<ul>');
          listType = 'ul';
        }
        out.push(`<li>${inlineMarkdown(unordered[1])}</li>`);
        continue;
      }

      const ordered = line.match(/^\d+[.、)]\s+(.+)$/);
      if (ordered) {
        if (listType !== 'ol') {
          closeList();
          out.push('<ol>');
          listType = 'ol';
        }
        out.push(`<li>${inlineMarkdown(ordered[1])}</li>`);
        continue;
      }

      closeList();
      if (/^[-=*_]{3,}$/.test(line)) {
        out.push('<hr>');
      } else {
        out.push(`<p>${inlineMarkdown(line)}</p>`);
      }
    }

    closeList();
    return out.join('');
  }

  function setAnswerState(mode) {
    answerEmpty.hidden = mode !== 'empty';
    answerLoading.hidden = mode !== 'loading';
    answerContent.hidden = mode !== 'content';
    answerError.hidden = mode !== 'error';
  }

  function showError(message) {
    answerError.textContent = message || '请求失败，请稍后重试。';
    setAnswerState('error');
  }

  function formatDate(value) {
    try {
      return new Date(value).toLocaleString('zh-CN', {
        month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
      });
    } catch (_) {
      return '';
    }
  }

  async function compressImage(file) {
    if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) {
      throw new Error('只支持 JPG、PNG 或 WebP 图片。');
    }
    if (file.size > 15 * 1024 * 1024) {
      throw new Error('原图超过 15MB，请先截图或压缩后再上传。');
    }

    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('图片读取失败，请换一张图。'));
        el.src = objectUrl;
      });

      const maxSide = 1600;
      let { width, height } = img;
      if (Math.max(width, height) > maxSide) {
        const scale = maxSide / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      let quality = 0.72;
      let blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
      while (blob && blob.size > 3_200_000 && quality > 0.45) {
        quality -= 0.1;
        blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
      }
      if (!blob) throw new Error('图片压缩失败，请使用截图重试。');

      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('图片编码失败。'));
        reader.readAsDataURL(blob);
      });

      return { dataUrl, name: file.name || 'drawing.jpg' };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  async function handleFile(file) {
    try {
      const result = await compressImage(file);
      state.image = result.dataUrl;
      state.imageName = result.name;
      previewImg.src = result.dataUrl;
      uploadEmpty.hidden = true;
      previewWrap.hidden = false;
      answerError.hidden = true;
    } catch (error) {
      window.alert(error.message);
    }
  }

  function clearImage() {
    state.image = '';
    state.imageName = '';
    fileInput.value = '';
    previewImg.removeAttribute('src');
    uploadEmpty.hidden = false;
    previewWrap.hidden = true;
  }

  async function refreshQuota() {
    if (!state.user || !MC.getDrawingQuota) return;
    try {
      const quota = await MC.getDrawingQuota();
      quotaText.textContent = `今日剩余 ${quota.remaining}/${quota.limit} 次（按天重置）`;
    } catch (error) {
      quotaText.textContent = '额度服务待数据库初始化；管理员需先运行工图老师 SQL。';
    }
  }

  async function loadHistory() {
    if (!state.user) return;
    try {
      const items = await MC.listDrawingSessions(20);
      if (!items.length) {
        historyList.innerHTML = '<p class="muted">还没有提问记录。</p>';
        return;
      }

      historyList.innerHTML = items.map(item => `
        <article class="history-card" data-id="${escapeHtml(item.id)}">
          <div class="history-card-head">
            <div>
              <b>${escapeHtml(TYPE_LABELS[item.question_type] || '工图讲解')}</b>
              <span>${escapeHtml(formatDate(item.created_at))}</span>
            </div>
            <button type="button" class="history-delete" data-delete="${escapeHtml(item.id)}">删除</button>
          </div>
          ${item.question ? `<p class="history-question">${escapeHtml(item.question)}</p>` : ''}
          <details>
            <summary>查看讲解</summary>
            <div class="markdown-body">${markdownToHtml(item.answer)}</div>
          </details>
        </article>
      `).join('');
    } catch (error) {
      const message = String(error.message || error || '');
      const missing = error.code === '42P01' || error.code === 'PGRST205' ||
        (/drawing_sessions/i.test(message) &&
          /(does not exist|could not find the table|schema cache|relation .* does not exist)/i.test(message));
      historyList.innerHTML = missing
        ? '<p class="muted">历史记录表尚未创建，运行 <code>drawing-teacher-schema.sql</code> 后可保存记录。</p>'
        : '<p class="muted">历史记录加载失败，请稍后刷新。</p>';
    }
  }

  async function submitQuestion() {
    if (state.loading) return;
    if (!state.user) {
      window.location.href = 'me.html?redirect=drawing-teacher.html';
      return;
    }
    if (!state.image) {
      showError('请先上传一张清晰的工程图、截图或照片。');
      return;
    }

    state.loading = true;
    submitBtn.disabled = true;
    submitBtn.querySelector('.btn-label').textContent = '讲解中……';
    setAnswerState('loading');

    const payload = {
      image: state.image,
      questionType: state.questionType,
      question: questionText.value.trim(),
      imageName: state.imageName
    };

    try {
      if (window.mcTrack) window.mcTrack('drawing_teacher_submit', { type: state.questionType });
      const result = await MC.askDrawingTeacher(payload);
      answerContent.innerHTML = markdownToHtml(result.answer);
      setAnswerState('content');

      if (result.quota) {
        quotaText.textContent = `今日剩余 ${result.quota.remaining}/${result.quota.limit} 次（按天重置）`;
      }

      try {
        await MC.saveDrawingSession({
          questionType: state.questionType,
          question: payload.question,
          imageName: state.imageName,
          answer: result.answer,
          model: result.model || ''
        });
        await loadHistory();
      } catch (_) {
        // 问答成功但历史表未初始化时，不影响本次结果展示。
      }
    } catch (error) {
      showError(error.message || '讲解失败，请稍后重试。');
      if (error.quota) {
        quotaText.textContent = `今日剩余 ${error.quota.remaining || 0}/${error.quota.limit} 次`;
      }
    } finally {
      state.loading = false;
      submitBtn.disabled = false;
      submitBtn.querySelector('.btn-label').textContent = '开始讲解';
    }
  }

  dropZone.addEventListener('click', (event) => {
    if (event.target.closest('.preview-remove')) return;
  });
  fileInput.addEventListener('change', () => handleFile(fileInput.files[0]));
  removeImageBtn.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    clearImage();
  });

  ['dragenter', 'dragover'].forEach(name => {
    dropZone.addEventListener(name, event => {
      event.preventDefault();
      dropZone.classList.add('dragging');
    });
  });
  ['dragleave', 'drop'].forEach(name => {
    dropZone.addEventListener(name, event => {
      event.preventDefault();
      dropZone.classList.remove('dragging');
    });
  });
  dropZone.addEventListener('drop', event => {
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    if (file) handleFile(file);
  });

  typeWrap.addEventListener('click', event => {
    const btn = event.target.closest('.type-chip');
    if (!btn) return;
    state.questionType = btn.dataset.type;
    typeWrap.querySelectorAll('.type-chip').forEach(item => item.classList.toggle('active', item === btn));
  });

  submitBtn.addEventListener('click', submitQuestion);

  historyList.addEventListener('click', async event => {
    const deleteBtn = event.target.closest('[data-delete]');
    if (!deleteBtn) return;
    const id = deleteBtn.dataset.delete;
    if (!window.confirm('确定删除这条工图记录吗？')) return;
    try {
      await MC.deleteDrawingSession(id);
      await loadHistory();
    } catch (error) {
      window.alert('删除失败：' + (error.message || error));
    }
  });

  MC.onAuthChange(user => {
    state.user = user;
    if (!MC.enabled) {
      gate.hidden = false;
      gate.querySelector('h2').textContent = '云服务未配置';
      gate.querySelector('p').textContent = '请先配置 Supabase 后再使用工图老师。';
      app.hidden = true;
      return;
    }
    gate.hidden = !!user;
    app.hidden = !user;
    if (user) {
      refreshQuota();
      loadHistory();
    }
  });

  setAnswerState('empty');
})();
