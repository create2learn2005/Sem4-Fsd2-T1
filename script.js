const UNIT_META = {
  "1": { code:"// unit_1.js — JSON", title:"Unit 1 · JSON", desc:"JSON basics, arrays, objects, parsing, stringify, object access, outputs and programming scripts." },
  "2": { code:"// unit_2.js — Node.js", title:"Unit 2 · Node.js", desc:"Modules, fs, path, events, EventEmitter, callbacks, event loop and file operations." },
  "3": { code:"// unit_3.js — HTTP & URL", title:"Unit 3 · HTTP & Servers", desc:"HTTP server, routing, URL parsing, request-response, query strings and JSON responses." },
  "all": { code:"// all_units.js — Full Revision", title:"All Units", desc:"All 118+ questions across all 3 units. Searchable, filterable, exam-ready." }
};

const LETTERS = ['A','B','C','D','E','F'];

function getParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function escapeHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// VSCode-style syntax highlighter for answer text
function syntaxHighlight(text) {
  if (!text) return '';
  const lines = text.split('\n');
  let out = '';
  lines.forEach((line, i) => {
    const num = `<span class="line-num">${i+1}</span>`;
    // Colour keywords
    let l = escapeHtml(line);
    // strings in quotes
    l = l.replace(/(&quot;[^&]*&quot;|'[^']*')/g, '<span class="syn-str">$1</span>');
    // JS keywords
    l = l.replace(/\b(var|const|let|function|return|require|if|else|for|new|class|import|export|module|async|await)\b/g, '<span class="syn-key">$1</span>');
    // Common Node/JS identifiers
    l = l.replace(/\b(console|fs|path|http|url|events|EventEmitter|JSON|Math|process|module)\b/g, '<span class="syn-fn">$1</span>');
    // Numbers
    l = l.replace(/\b(\d+\.?\d*)\b/g, '<span class="syn-val">$1</span>');
    // true/false/null/undefined
    l = l.replace(/\b(true|false|null|undefined)\b/g, '<span class="syn-bool">$1</span>');
    // Comments
    l = l.replace(/(\/\/.*$)/g, '<span class="syn-com">$1</span>');
    // Answer label lines
    if (line.startsWith('Answer:') || line.startsWith('✅')) {
      l = `<span class="syn-ok">${l}</span>`;
    }
    if (line.startsWith('Explanation:') || line.startsWith('🧠')) {
      l = `<span class="syn-com">${l}</span>`;
    }
    out += `<div>${num}${l}</div>`;
  });
  return out;
}

function buildAnswerPanel(item) {
  const answerText = `Answer:\n${item.answer}`;
  const explText = item.explanation ? `\nExplanation:\n${item.explanation}` : '';
  const fullText = answerText + explText;

  // For programming questions, also show code block
  const codeBlock = item.code
    ? `<div style="margin-top:0.5rem;background:#07050f;border:1px solid rgba(139,92,246,0.2);border-radius:8px;padding:1rem;font-family:'Fira Code',monospace;font-size:0.78rem;line-height:1.8;color:#e2e8f0;white-space:pre-wrap;overflow-x:auto;">${escapeHtml(item.code)}</div>`
    : '';

  return `
    <div class="q-answer-panel" id="ans-${item.id}">
      <div class="vscode-panel">
        <div class="vscode-tabs">
          <div class="vscode-tab active">
            <span class="vscode-tab-dot"></span>
            answer.js
          </div>
          ${item.explanation ? `<div class="vscode-tab" style="color:var(--dim)">explanation</div>` : ''}
        </div>
        <div class="vscode-body">
          <div class="ans-correct-label"><i class="fas fa-check-circle"></i> Correct Answer</div>
          ${syntaxHighlight(fullText)}
          ${codeBlock}
        </div>
      </div>
    </div>
  `;
}

function buildOptions(item) {
  if (!item.options || !item.options.length) return '';
  const correctAnswer = item.answer.toLowerCase().trim();

  let html = `<div class="q-options"><div class="options-grid" id="opts-${item.id}">`;
  item.options.forEach((opt, i) => {
    html += `
      <div class="option-item" data-idx="${i}" data-qid="${item.id}">
        <span class="opt-letter">${LETTERS[i]}</span>
        <span class="opt-text">${escapeHtml(opt)}</span>
      </div>
    `;
  });
  html += `</div></div>`;
  return html;
}

function getCorrectOptionIndex(item) {
  if (!item.options) return -1;
  const correctLower = item.answer.toLowerCase().trim();
  for (let i = 0; i < item.options.length; i++) {
    const optLower = item.options[i].toLowerCase().trim();
    if (
      optLower === correctLower ||
      optLower.includes(correctLower) ||
      correctLower.includes(optLower.substring(0, Math.min(optLower.length, 20)))
    ) {
      return i;
    }
  }
  // fallback: match by exact option content
  for (let i = 0; i < item.options.length; i++) {
    if (item.options[i].toLowerCase() === correctLower) return i;
  }
  return -1;
}

function attachOptionListeners(item, card) {
  const optsContainer = card.querySelector(`#opts-${item.id}`);
  if (!optsContainer) return;

  const correctIdx = getCorrectOptionIndex(item);
  let answered = false;

  optsContainer.querySelectorAll('.option-item').forEach(opt => {
    opt.addEventListener('click', (e) => {
      e.stopPropagation();
      if (answered) return;
      answered = true;

      const chosen = parseInt(opt.dataset.idx);
      const answerPanel = card.querySelector(`#ans-${item.id}`);
      const revealBtn = card.querySelector('.q-reveal-btn');

      // Mark all options
      optsContainer.querySelectorAll('.option-item').forEach((o, i) => {
        if (i === correctIdx) {
          o.classList.add('correct');
          o.querySelector('.opt-letter').textContent = '✓';
        } else if (i === chosen && chosen !== correctIdx) {
          o.classList.add('selected-wrong');
          o.querySelector('.opt-letter').textContent = '✗';
        } else {
          o.classList.add('wrong');
        }
      });

      // Show answer panel
      if (answerPanel) {
        answerPanel.classList.add('show');
        if (revealBtn) revealBtn.style.display = 'none';
      }
    });
  });
}

function buildCard(item) {
  const isProg = item.type === 'programming';
  const isTheory = item.type === 'theory';
  const hasMCQ = item.options && item.options.length > 0;

  let typeBadge = '';
  if (isProg) typeBadge = `<span class="badge-q bq-code">{ } code</span>`;
  else if (isTheory) typeBadge = `<span class="badge-q bq-theory">📝 theory</span>`;

  const card = document.createElement('div');
  card.className = 'q-card';
  card.dataset.qid = item.id;

  card.innerHTML = `
    <div class="q-card-left-accent"></div>
    <div class="q-header">
      <div class="q-meta">
        <span class="badge-q bq-id">Q${item.id}</span>
        <span class="badge-q bq-unit">unit_${item.unit}</span>
        <span class="badge-q bq-marks">${item.marks}m</span>
        ${item.previousYear ? `<span class="badge-q bq-pyq">⭐ PYQ</span>` : ''}
        ${typeBadge}
        <i class="fas fa-chevron-down q-chevron ms-auto"></i>
      </div>
      <div class="q-text">${escapeHtml(item.question)}</div>
    </div>
    ${buildOptions(item)}
    ${!hasMCQ ? `<button class="q-reveal-btn visible" style="display:inline-flex">
      <i class="fas fa-eye"></i> Reveal Answer
    </button>` : ''}
    ${buildAnswerPanel(item)}
  `;

  // Header click: expand/collapse
  const header = card.querySelector('.q-header');
  header.addEventListener('click', () => {
    card.classList.toggle('expanded');
    const panel = card.querySelector(`#ans-${item.id}`);
    if (!hasMCQ && panel) {
      panel.classList.toggle('show');
    }
  });

  // Reveal button for non-MCQ
  const revealBtn = card.querySelector('.q-reveal-btn');
  if (revealBtn) {
    revealBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const panel = card.querySelector(`#ans-${item.id}`);
      if (panel) {
        panel.classList.add('show');
        card.classList.add('expanded');
        revealBtn.style.display = 'none';
      }
    });
  }

  // Attach option listeners
  if (hasMCQ) attachOptionListeners(item, card);

  return card;
}

async function initPage() {
  const list = document.getElementById('questionList');
  if (!list) return;

  const unit = getParam('unit') || '1';
  const meta = UNIT_META[unit] || UNIT_META['1'];

  // Set active nav
  document.querySelectorAll('.nav-tab[data-unit]').forEach(a => {
    a.classList.toggle('active', a.dataset.unit === unit);
  });

  // Set page head
  const codeEl = document.getElementById('unitCode');
  const titleEl = document.getElementById('unitTitle');
  const descEl = document.getElementById('unitDesc');
  if (codeEl) codeEl.textContent = meta.code;
  if (titleEl) titleEl.textContent = meta.title;
  if (descEl) descEl.textContent = meta.desc;

  const searchInput = document.getElementById('searchInput');
  const marksFilter = document.getElementById('marksFilter');
  const pyqFilter = document.getElementById('pyqFilter');
  const typeFilter = document.getElementById('typeFilter');

  try {
    const res = await fetch('data.json');
    const db = await res.json();
    let questions = db.questions.filter(q => unit === 'all' || String(q.unit) === String(unit));

    function render(data) {
      list.innerHTML = '';
      if (!data.length) {
        list.innerHTML = `<div class="no-results"><i class="fas fa-terminal" style="font-size:2rem;color:var(--purple);margin-bottom:1rem;display:block"></i>No questions match your filters.<br><span style="font-size:0.75rem;color:var(--dim)">// try different keywords</span></div>`;
        return;
      }
      const frag = document.createDocumentFragment();
      data.forEach(item => frag.appendChild(buildCard(item)));
      list.appendChild(frag);
    }

    function applyFilters() {
      const s = (searchInput.value || '').toLowerCase().trim();
      const m = marksFilter.value;
      const p = pyqFilter.value;
      const t = typeFilter.value;

      const filtered = questions.filter(q => {
        const matchS = !s ||
          q.question.toLowerCase().includes(s) ||
          q.answer.toLowerCase().includes(s) ||
          (q.explanation||'').toLowerCase().includes(s);
        const matchM = m === 'all' || String(q.marks) === m;
        const matchP = p === 'all' || (p === 'yes' && q.previousYear) || (p === 'no' && !q.previousYear);
        const qType = q.type || (q.options && q.options.length ? 'mcq' : 'theory');
        const matchT = t === 'all' || qType === t || (t === 'mcq' && q.options && q.options.length);
        return matchS && matchM && matchP && matchT;
      });
      render(filtered);
    }

    searchInput.addEventListener('input', applyFilters);
    marksFilter.addEventListener('change', applyFilters);
    pyqFilter.addEventListener('change', applyFilters);
    typeFilter.addEventListener('change', applyFilters);

    render(questions);
  } catch(e) {
    list.innerHTML = `<div class="no-results"><i class="fas fa-exclamation-triangle" style="color:var(--red);font-size:1.5rem;display:block;margin-bottom:0.8rem"></i>Failed to load data.json<br><span style="font-size:0.75rem;color:var(--dim)">// run with Live Server — fetch() needs a local HTTP server</span></div>`;
  }
}

document.addEventListener('DOMContentLoaded', initPage);
