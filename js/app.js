/**
 * TextSleuth UI Controller
 */
(function () {
  'use strict';

  const { SAMPLES } = window.TextSleuthLexicon;
  const { analyze, tokenizeWords, splitSentences } = window.TextSleuthAnalyzer;
  const { redraft, computeWordDiff } = window.TextSleuthRedrafter;
  const { looksLikeHTML, extractFromHTML, fetchWebContent } = window.TextSleuthWeb;

  // DOM Elements
  const sourceText = document.getElementById('sourceText');
  const countWords = document.getElementById('countWords');
  const countSentences = document.getElementById('countSentences');
  const countChars = document.getElementById('countChars');

  const tabs = document.querySelectorAll('.tab');
  const webInputPanel = document.getElementById('webInputPanel');
  const urlInput = document.getElementById('urlInput');
  const btnFetchUrl = document.getElementById('btnFetchUrl');
  const webExtractStatus = document.getElementById('webExtractStatus');

  const btnAnalyze = document.getElementById('btnAnalyze');
  const btnRedraft = document.getElementById('btnRedraft');
  const btnSampleAI = document.getElementById('btnSampleAI');
  const btnSampleHuman = document.getElementById('btnSampleHuman');
  const btnSampleMixed = document.getElementById('btnSampleMixed');
  const btnClear = document.getElementById('btnClear');
  const fileInput = document.getElementById('fileInput');

  const resultsSection = document.getElementById('resultsSection');
  const gaugeFill = document.getElementById('gaugeFill');
  const gaugeScoreText = document.getElementById('gaugeScoreText');
  const gaugeVerdictText = document.getElementById('gaugeVerdictText');
  const verdictSummary = document.getElementById('verdictSummary');
  const dimensionBars = document.getElementById('dimensionBars');
  const metricsGrid = document.getElementById('metricsGrid');
  const sentenceHeatmap = document.getElementById('sentenceHeatmap');
  const sentenceInspector = document.getElementById('sentenceInspector');
  const signalsList = document.getElementById('signalsList');

  const redraftSection = document.getElementById('redraftSection');
  const redraftIntensity = document.getElementById('redraftIntensity');
  const btnRerunRedraft = document.getElementById('btnRerunRedraft');
  const optCliches = document.getElementById('optClichés');
  const optContractions = document.getElementById('optContractions');
  const optBurstiness = document.getElementById('optBurstiness');
  const optTransitions = document.getElementById('optTransitions');
  const optDashes = document.getElementById('optDashes');
  const beforeAfterBar = document.getElementById('beforeAfterBar');
  const redraftedText = document.getElementById('redraftedText');
  const redraftDiffView = document.getElementById('redraftDiffView');
  const redraftCleanView = document.getElementById('redraftCleanView');
  const redraftStats = document.getElementById('redraftStats');
  const subtabs = document.querySelectorAll('.subtab');
  const btnCopyRedraft = document.getElementById('btnCopyRedraft');
  const btnDownloadRedraft = document.getElementById('btnDownloadRedraft');
  const btnUseAsSource = document.getElementById('btnUseAsSource');

  const btnMethodology = document.getElementById('btnMethodology');
  const methodologyModal = document.getElementById('methodologyModal');
  const btnCloseModal = document.getElementById('btnCloseModal');
  const btnThemeToggle = document.getElementById('btnThemeToggle');
  const themeIcon = document.getElementById('themeIcon');

  let lastAnalysis = null;
  let lastCleanInput = '';

  // Theme initialization
  if (localStorage.getItem('textsleuth-theme') === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    themeIcon.textContent = '☀️';
  }

  btnThemeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('textsleuth-theme', 'light');
      themeIcon.textContent = '🌙';
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('textsleuth-theme', 'dark');
      themeIcon.textContent = '☀️';
    }
  });

  // Modal
  btnMethodology.addEventListener('click', () => methodologyModal.showModal());
  btnCloseModal.addEventListener('click', () => methodologyModal.close());
  methodologyModal.addEventListener('click', (e) => {
    if (e.target === methodologyModal) methodologyModal.close();
  });

  // Live counts
  function updateLiveCounts() {
    const text = sourceText.value;
    const words = tokenizeWords(text).length;
    const sentences = splitSentences(text).length;
    countWords.textContent = `${words} word${words === 1 ? '' : 's'}`;
    countSentences.textContent = `${sentences} sentence${sentences === 1 ? '' : 's'}`;
    countChars.textContent = `${text.length} chars`;
  }
  sourceText.addEventListener('input', updateLiveCounts);

  // Input mode tabs
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      webInputPanel.classList.toggle('hidden', tab.dataset.mode !== 'web');
    });
  });

  // Samples
  btnSampleAI.addEventListener('click', () => {
    sourceText.value = SAMPLES.ai;
    updateLiveCounts();
    runAnalysis();
  });
  btnSampleHuman.addEventListener('click', () => {
    sourceText.value = SAMPLES.human;
    updateLiveCounts();
    runAnalysis();
  });
  btnSampleMixed.addEventListener('click', () => {
    sourceText.value = SAMPLES.mixed;
    updateLiveCounts();
    runAnalysis();
  });

  btnClear.addEventListener('click', () => {
    sourceText.value = '';
    urlInput.value = '';
    webExtractStatus.classList.add('hidden');
    resultsSection.classList.add('hidden');
    redraftSection.classList.add('hidden');
    updateLiveCounts();
  });

  // File upload
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      sourceText.value = String(reader.result || '');
      updateLiveCounts();
      runAnalysis();
    };
    reader.readAsText(file);
    fileInput.value = '';
  });

  // Fetch URL
  btnFetchUrl.addEventListener('click', async () => {
    const url = urlInput.value.trim();
    if (!url) return;
    btnFetchUrl.disabled = true;
    btnFetchUrl.textContent = 'Fetching...';
    webExtractStatus.classList.remove('hidden');
    webExtractStatus.textContent = 'Fetching web page and stripping HTML boilerplate...';

    try {
      const extracted = await fetchWebContent(url);
      sourceText.value = extracted.text;
      updateLiveCounts();
      webExtractStatus.textContent = `Extracted "${extracted.title || url}" (${tokenizeWords(extracted.text).length} words).`;
      runAnalysis();
    } catch (err) {
      webExtractStatus.textContent = err.message;
    } finally {
      btnFetchUrl.disabled = false;
      btnFetchUrl.textContent = 'Fetch & Extract';
    }
  });

  // Get clean text (auto-strip HTML if user pasted HTML)
  function getCleanInputText() {
    const raw = sourceText.value.trim();
    if (!raw) return '';
    if (looksLikeHTML(raw)) {
      const extracted = extractFromHTML(raw);
      return extracted.text || raw;
    }
    return raw;
  }

  function scoreColor(score) {
    if (score >= 65) return 'var(--ai)';
    if (score >= 35) return 'var(--mixed)';
    return 'var(--human)';
  }

  // Render Analysis Results
  function runAnalysis() {
    const cleanText = getCleanInputText();
    if (!cleanText || tokenizeWords(cleanText).length < 5) {
      alert('Please enter at least 5 words to analyze.');
      return;
    }

    lastCleanInput = cleanText;
    const result = analyze(cleanText);
    lastAnalysis = result;

    resultsSection.classList.remove('hidden');

    // Update Gauge (arc length ~283)
    const pct = result.overallScore;
    const offset = 283 - (283 * pct) / 100;
    gaugeFill.style.strokeDashoffset = offset;
    gaugeFill.style.stroke = scoreColor(pct);
    gaugeScoreText.textContent = `${pct}%`;
    gaugeVerdictText.textContent = result.verdict;

    if (result.counts.words < 40) {
      verdictSummary.textContent = `Short sample (${result.counts.words} words). Longer text (100+ words) yields higher statistical confidence.`;
    } else {
      verdictSummary.textContent = `Analyzed ${result.counts.words} words across ${result.counts.sentences} sentences using deterministic statistics & rule heuristics.`;
    }

    // Dimension Bars
    dimensionBars.innerHTML = result.dimensions.map(dim => `
      <div class="dim-row">
        <div class="dim-header">
          <span>${dim.name}</span>
          <span style="color:${scoreColor(dim.score)}">${dim.score}%</span>
        </div>
        <div class="dim-track">
          <div class="dim-fill" style="width:${dim.score}%;background:${scoreColor(dim.score)}"></div>
        </div>
        <div class="dim-desc">${dim.desc}</div>
      </div>
    `).join('');

    // Telemetry Grid
    metricsGrid.innerHTML = result.telemetry.map(m => `
      <div class="metric-box">
        <div class="metric-name">${m.name}</div>
        <div class="metric-value">${m.value}</div>
        <div class="metric-hint">${m.hint}</div>
      </div>
    `).join('');

    // Sentence Heatmap
    sentenceHeatmap.innerHTML = result.sentences.map(s => `
      <span class="sent-span sent-${s.category}" data-idx="${s.index}" title="AI Signal: ${s.score}%">${escapeHTML(s.text)}</span>
    `).join(' ');

    sentenceHeatmap.querySelectorAll('.sent-span').forEach(el => {
      el.addEventListener('click', () => {
        sentenceHeatmap.querySelectorAll('.sent-span').forEach(x => x.classList.remove('selected'));
        el.classList.add('selected');
        const detail = result.sentences[Number(el.dataset.idx)];
        renderInspector(detail);
      });
    });

    if (result.sentences.length > 0) {
      const topAI = [...result.sentences].sort((a, b) => b.score - a.score)[0];
      renderInspector(topAI);
    }

    // Signals List
    signalsList.innerHTML = result.signals.map(sig => `
      <div class="signal-item">
        <div class="signal-header">
          <span>${escapeHTML(sig.title)}</span>
          <span class="signal-badge sig-${sig.severity}">${escapeHTML(sig.badge)}</span>
        </div>
        <div class="signal-detail">${escapeHTML(sig.detail)}</div>
      </div>
    `).join('');
  }

  function renderInspector(s) {
    sentenceInspector.innerHTML = `
      <h3>Sentence #${s.index + 1} &mdash; <span style="color:${scoreColor(s.score)}">${s.score}% AI Signal</span></h3>
      <div class="inspector-quote">${escapeHTML(s.text)}</div>
      <div><strong>Word Count:</strong> ${s.wordCount} words</div>
      <ul class="inspector-reasons">
        ${s.reasons.map(r => `<li>${escapeHTML(r)}</li>`).join('')}
      </ul>
    `;
  }

  // Redrafting
  function runRedraft() {
    const cleanText = getCleanInputText();
    if (!cleanText || tokenizeWords(cleanText).length < 5) {
      alert('Please enter at least 5 words to redraft.');
      return;
    }

    if (!lastAnalysis || lastCleanInput !== cleanText) {
      runAnalysis();
    }

    const options = {
      intensity: redraftIntensity.value,
      cliches: optCliches.checked,
      contractions: optContractions.checked,
      burstiness: optBurstiness.checked,
      transitions: optTransitions.checked,
      dashes: optDashes.checked
    };

    const redrafted = redraft(cleanText, options);
    const afterAnalysis = analyze(redrafted.text);

    redraftSection.classList.remove('hidden');
    redraftedText.value = redrafted.text;

    const beforeScore = lastAnalysis.overallScore;
    const afterScore = afterAnalysis.overallScore;
    const delta = afterScore - beforeScore;
    const beforeCV = lastAnalysis.telemetry[0].value;
    const afterCV = afterAnalysis.telemetry[0].value;

    beforeAfterBar.innerHTML = `
      <div class="ba-card">
        <div class="ba-label">AI Likelihood</div>
        <div class="ba-values">${beforeScore}% &rarr; <span style="color:${scoreColor(afterScore)}">${afterScore}%</span> (${delta > 0 ? '+' : ''}${delta}%)</div>
      </div>
      <div class="ba-card">
        <div class="ba-label">Burstiness (CV)</div>
        <div class="ba-values">${beforeCV} &rarr; ${afterCV}</div>
      </div>
      <div class="ba-card">
        <div class="ba-label">AI Clichés Found</div>
        <div class="ba-values">${lastAnalysis.matchedPhrases.length} &rarr; ${afterAnalysis.matchedPhrases.length}</div>
      </div>
      <div class="ba-card">
        <div class="ba-label">New Verdict</div>
        <div class="ba-values" style="color:${scoreColor(afterScore)}">${afterAnalysis.verdict}</div>
      </div>
    `;

    // Word Diff
    const diffOps = computeWordDiff(cleanText, redrafted.text);
    redraftDiffView.innerHTML = diffOps.map(op => {
      if (op.type === 'del') return `<span class="diff-del">${escapeHTML(op.text)}</span>`;
      if (op.type === 'add') return `<span class="diff-add">${escapeHTML(op.text)}</span>`;
      return escapeHTML(op.text);
    }).join('');

    redraftStats.textContent = `${afterAnalysis.counts.words} words • ${afterAnalysis.counts.sentences} sentences`;
    redraftSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // Redraft subtabs
  subtabs.forEach(st => {
    st.addEventListener('click', () => {
      subtabs.forEach(x => x.classList.remove('active'));
      st.classList.add('active');
      const isDiff = st.dataset.view === 'diff';
      redraftCleanView.classList.toggle('hidden', isDiff);
      redraftDiffView.classList.toggle('hidden', !isDiff);
    });
  });

  btnAnalyze.addEventListener('click', runAnalysis);
  btnRedraft.addEventListener('click', runRedraft);
  btnRerunRedraft.addEventListener('click', runRedraft);

  btnCopyRedraft.addEventListener('click', async () => {
    if (!redraftedText.value) return;
    await navigator.clipboard.writeText(redraftedText.value);
    const orig = btnCopyRedraft.textContent;
    btnCopyRedraft.textContent = 'Copied!';
    setTimeout(() => { btnCopyRedraft.textContent = orig; }, 1500);
  });

  btnDownloadRedraft.addEventListener('click', () => {
    if (!redraftedText.value) return;
    const blob = new Blob([redraftedText.value], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'textsleuth-redraft.txt';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  btnUseAsSource.addEventListener('click', () => {
    if (!redraftedText.value) return;
    sourceText.value = redraftedText.value;
    updateLiveCounts();
    runAnalysis();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  function escapeHTML(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  updateLiveCounts();
})();
