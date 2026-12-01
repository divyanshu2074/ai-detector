/**
 * TextSleuth Pure Mathematical & Statistical AI Detection Engine
 * Zero AI / Zero ML — Deterministic algorithms only.
 */
(function (global) {
  'use strict';

  const { AI_PHRASES, FORMAL_STARTERS, IRREGULAR_PARTICIPLES } = global.TextSleuthLexicon;

  // Helper: clamp value to [min, max]
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  // Tokenize words (lowercase alphanumeric + apostrophes)
  function tokenizeWords(text) {
    const matches = text.toLowerCase().match(/[a-z0-9]+(?:'[a-z0-9]+)*/g);
    return matches || [];
  }

  // Split text into sentences while preserving punctuation
  function splitSentences(text) {
    const cleaned = text.replace(/\s+/g, ' ').trim();
    if (!cleaned) return [];
    // Split on sentence-ending punctuation followed by space + capital/quote/number or end
    const raw = cleaned.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) || [cleaned];
    return raw.map(s => s.trim()).filter(s => s.length > 0 && tokenizeWords(s).length > 0);
  }

  // Mean & Sample/Population Standard Deviation
  function meanAndStd(arr) {
    if (!arr.length) return { mean: 0, std: 0, variance: 0 };
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    const variance = arr.reduce((sum, x) => sum + Math.pow(x - mean, 2), 0) / arr.length;
    return { mean, std: Math.sqrt(variance), variance };
  }

  // Count syllables heuristically for Flesch-Kincaid
  function countSyllables(word) {
    const w = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return 0;
    if (w.length <= 3) return 1;
    const stripped = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
    const groups = stripped.match(/[aeiouy]{1,2}/g);
    return groups ? Math.max(1, groups.length) : 1;
  }

  // Automated Readability Index (ARI) for a single sentence
  function sentenceARI(sentence) {
    const words = tokenizeWords(sentence);
    if (!words.length) return 0;
    const chars = words.reduce((s, w) => s + w.length, 0);
    return 4.71 * (chars / words.length) + 0.5 * words.length - 21.43;
  }

  // Moving-Average Type-Token Ratio (MATTR) with window W
  function computeMATTR(words, windowSize = 50) {
    if (words.length === 0) return 0;
    if (words.length <= windowSize) {
      return new Set(words).size / words.length;
    }
    let sumTTR = 0;
    const steps = words.length - windowSize + 1;
    for (let i = 0; i < steps; i++) {
      const slice = words.slice(i, i + windowSize);
      sumTTR += new Set(slice).size / windowSize;
    }
    return sumTTR / steps;
  }

  // Yule's K Characteristic: K = 10^4 * (sum(i^2 * V_i) - N) / N^2
  function computeYulesK(freqMap, N) {
    if (N <= 1) return 0;
    const spectrum = new Map();
    for (const count of freqMap.values()) {
      spectrum.set(count, (spectrum.get(count) || 0) + 1);
    }
    let sumSq = 0;
    for (const [i, vi] of spectrum.entries()) {
      sumSq += i * i * vi;
    }
    return (10000 * (sumSq - N)) / (N * N);
  }

  // Normalized Shannon Entropy: H / log2(V)
  function computeEntropy(freqMap, N) {
    const V = freqMap.size;
    if (N === 0 || V <= 1) return { H: 0, normalizedH: 1 };
    let H = 0;
    for (const count of freqMap.values()) {
      const p = count / N;
      H -= p * Math.log2(p);
    }
    return { H, normalizedH: H / Math.log2(V) };
  }

  // Zipf's Law log-log linear regression R^2 and slope
  function computeZipfFit(freqMap) {
    const freqs = Array.from(freqMap.values()).sort((a, b) => b - a);
    if (freqs.length < 5) return { r2: 0.9, slope: -1 };
    const n = freqs.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
    for (let i = 0; i < n; i++) {
      const x = Math.log10(i + 1);
      const y = Math.log10(freqs[i]);
      sumX += x;
      sumY += y;
      sumXY += x * y;
      sumX2 += x * x;
      sumY2 += y * y;
    }
    const denom = n * sumX2 - sumX * sumX;
    if (denom === 0) return { r2: 0.9, slope: -1 };
    const slope = (n * sumXY - sumX * sumY) / denom;
    const num = n * sumXY - sumX * sumY;
    const denR = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
    const r = denR === 0 ? 0 : num / denR;
    return { r2: r * r, slope };
  }

  // Bigram repetition ratio
  function computeBigramRepetition(words) {
    if (words.length < 4) return 0;
    const bigrams = new Map();
    const total = words.length - 1;
    for (let i = 0; i < total; i++) {
      const bg = words[i] + ' ' + words[i + 1];
      bigrams.set(bg, (bigrams.get(bg) || 0) + 1);
    }
    let repeated = 0;
    for (const c of bigrams.values()) {
      if (c > 1) repeated += (c - 1);
    }
    return repeated / total;
  }

  // Passive voice heuristic: (am|is|are|was|were|be|been|being) + (word ending in -ed or irregular participle)
  function countPassiveConstructions(text) {
    const words = tokenizeWords(text);
    const aux = new Set(['am', 'is', 'are', 'was', 'were', 'be', 'been', 'being']);
    let count = 0;
    for (let i = 0; i < words.length - 1; i++) {
      if (aux.has(words[i])) {
        const next = words[i + 1];
        if (next.endsWith('ed') || next.endsWith('en') || IRREGULAR_PARTICIPLES.has(next)) {
          count++;
        }
      }
    }
    return count;
  }

  // Main analysis function
  function analyze(rawText) {
    const text = (rawText || '').trim();
    const words = tokenizeWords(text);
    const sentences = splitSentences(text);
    const paragraphs = text.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

    const N = words.length;
    const freqMap = new Map();
    for (const w of words) {
      freqMap.set(w, (freqMap.get(w) || 0) + 1);
    }
    const V = freqMap.size;

    // 1. Sentence length stats (Burstiness)
    const sentLengths = sentences.map(s => tokenizeWords(s).length);
    const { mean: meanSentLen, std: stdSentLen, variance: varSentLen } = meanAndStd(sentLengths);
    const sentCV = meanSentLen > 0 ? stdSentLen / meanSentLen : 0;
    const fanoFactor = meanSentLen > 0 ? varSentLen / meanSentLen : 0;

    // Paragraph uniformity
    const paraLengths = paragraphs.map(p => tokenizeWords(p).length);
    const { mean: meanParaLen, std: stdParaLen } = meanAndStd(paraLengths);
    const paraCV = meanParaLen > 0 ? stdParaLen / meanParaLen : 0;

    // Readability variance across sentences
    const sentARIs = sentences.map(sentenceARI);
    const { std: ariStd } = meanAndStd(sentARIs);

    // Overall Flesch-Kincaid Grade Level
    const totalSyllables = words.reduce((s, w) => s + countSyllables(w), 0);
    const fkGrade = (N > 0 && sentences.length > 0)
      ? 0.39 * (N / sentences.length) + 11.8 * (totalSyllables / N) - 15.59
      : 0;

    // 2. Lexical & Information Theory
    const mattr = computeMATTR(words, 50);
    const yulesK = computeYulesK(freqMap, N);
    const { H: shannonH, normalizedH } = computeEntropy(freqMap, N);
    const hapaxCount = Array.from(freqMap.values()).filter(c => c === 1).length;
    const hapaxRatio = V > 0 ? hapaxCount / V : 0;
    const zipf = computeZipfFit(freqMap);
    const bigramRep = computeBigramRepetition(words);

    // 3. Rule-Based Cliché & Transition Fingerprints
    const matchedPhrases = [];
    let totalClicheWeight = 0;
    for (const item of AI_PHRASES) {
      const matches = text.match(item.pattern);
      if (matches && matches.length > 0) {
        totalClicheWeight += item.weight * matches.length;
        matchedPhrases.push({
          label: item.label,
          count: matches.length,
          weight: item.weight
        });
      }
    }
    const clichePer100 = N > 0 ? (totalClicheWeight / N) * 100 : 0;

    // Sentence starter symmetry & formal transition cadence
    let formalStarterCount = 0;
    let consecutiveSameStarter = 0;
    let prevStarter = '';
    for (const s of sentences) {
      const sw = tokenizeWords(s);
      const first = sw[0] || '';
      if (FORMAL_STARTERS.has(first)) formalStarterCount++;
      if (first && first === prevStarter) consecutiveSameStarter++;
      prevStarter = first;
    }
    const formalStarterRatio = sentences.length > 0 ? formalStarterCount / sentences.length : 0;

    // 4. Syntactic & Punctuation Profile
    const contractions = (text.match(/\b[a-z]+'[a-z]+\b/gi) || []).length;
    const contractionPer100 = N > 0 ? (contractions / N) * 100 : 0;
    const emDashes = (text.match(/—|--/g) || []).length;
    const emDashPer100 = N > 0 ? (emDashes / N) * 100 : 0;
    const passiveCount = countPassiveConstructions(text);
    const passiveRatio = sentences.length > 0 ? passiveCount / sentences.length : 0;

    // --- Scoring Model (Pure Deterministic Mathematical Normalization) ---
    // Dimension 1: Burstiness & Rhythm Uniformity (0-100 AI likelihood)
    // Low CV (<0.38) and low ARI std (<3.5) signal AI uniformity
    let burstinessScore = 0;
    if (sentences.length >= 3) {
      const cvScore = clamp((0.52 - sentCV) / 0.32, 0, 1) * 60;
      const ariScore = clamp((4.8 - ariStd) / 3.0, 0, 1) * 25;
      const paraScore = paragraphs.length >= 2 ? clamp((0.45 - paraCV) / 0.35, 0, 1) * 15 : 7;
      burstinessScore = clamp(cvScore + ariScore + paraScore, 0, 100);
    } else {
      burstinessScore = 40; // Neutral when too few sentences
    }

    // Dimension 2: Lexical & Entropy Profile (0-100 AI likelihood)
    // AI often has moderate-high normalized entropy (very even word spread), lower hapax ratio, higher bigram repetition
    const entropySignal = clamp((normalizedH - 0.84) / 0.12, 0, 1) * 35;
    const hapaxSignal = clamp((0.68 - hapaxRatio) / 0.30, 0, 1) * 30;
    const bigramSignal = clamp(bigramRep / 0.12, 0, 1) * 20;
    const yuleSignal = clamp((140 - yulesK) / 100, 0, 1) * 15;
    const lexicalScore = clamp(entropySignal + hapaxSignal + bigramSignal + yuleSignal, 0, 100);

    // Dimension 3: Stylistic & Cliché Density (0-100 AI likelihood)
    const clicheScore = clamp(clichePer100 * 18, 0, 65);
    const starterScore = clamp(formalStarterRatio * 120, 0, 25);
    const repeatStarterScore = sentences.length > 2 ? clamp((consecutiveSameStarter / sentences.length) * 60, 0, 10) : 0;
    const stylisticScore = clamp(clicheScore + starterScore + repeatStarterScore, 0, 100);

    // Dimension 4: Syntactic & Punctuation Profile (0-100 AI likelihood)
    // AI formal prose avoids contractions, uses more passive voice and em-dashes
    const noContractionSignal = N >= 40 ? clamp((1.2 - contractionPer100) / 1.2, 0, 1) * 45 : 15;
    const passiveSignal = clamp(passiveRatio / 0.45, 0, 1) * 30;
    const dashSignal = clamp(emDashPer100 / 1.5, 0, 1) * 25;
    const syntacticScore = clamp(noContractionSignal + passiveSignal + dashSignal, 0, 100);

    // Composite AI Score (weighted combination)
    const overallScore = Math.round(clamp(
      stylisticScore * 0.36 +
      burstinessScore * 0.30 +
      syntacticScore * 0.18 +
      lexicalScore * 0.16,
      0, 100
    ));

    // Per-Sentence Forensic Scoring
    const sentenceDetails = sentences.map((s, idx) => {
      const sw = tokenizeWords(s);
      const len = sw.length;
      const reasons = [];
      let sScore = 15; // baseline

      // Check clichés in this sentence
      let localClicheWeight = 0;
      const localMatches = [];
      for (const item of AI_PHRASES) {
        const m = s.match(item.pattern);
        if (m) {
          localClicheWeight += item.weight * m.length;
          localMatches.push(item.label);
        }
      }
      if (localClicheWeight > 0) {
        const add = clamp(localClicheWeight * 16, 0, 52);
        sScore += add;
        reasons.push(`Contains AI-favored phrase(s): "${localMatches.join('", "')}" (+${Math.round(add)}%)`);
      }

      // Formal starter
      const firstWord = sw[0] || '';
      if (FORMAL_STARTERS.has(firstWord)) {
        sScore += 18;
        reasons.push(`Opens with formal transition "${firstWord}" (+18%)`);
      }

      // Length proximity to global mean (lack of burstiness)
      if (sentences.length >= 3 && meanSentLen > 0) {
        const dev = Math.abs(len - meanSentLen) / meanSentLen;
        if (dev < 0.18 && len >= 12 && len <= 28) {
          sScore += 14;
          reasons.push(`Length (${len} words) closely hugs document mean (${meanSentLen.toFixed(1)}) (+14%)`);
        } else if (dev > 0.45) {
          sScore -= 12;
          reasons.push(`Strong length variation (${len} words vs mean ${meanSentLen.toFixed(1)}) (-12%)`);
        }
      }

      // Contraction check
      const hasContraction = /\b[a-z]+'[a-z]+\b/i.test(s);
      if (hasContraction) {
        sScore -= 14;
        reasons.push('Uses natural contraction(s) (-14%)');
      } else if (/\b(?:it is|do not|cannot|they are|we are|is not|are not)\b/i.test(s)) {
        sScore += 10;
        reasons.push('Uses uncontracted formal phrasing (+10%)');
      }

      // Passive voice check
      if (countPassiveConstructions(s) > 0) {
        sScore += 8;
        reasons.push('Contains passive voice construction (+8%)');
      }

      // Em-dash check
      if (/—|--/.test(s)) {
        sScore += 7;
        reasons.push('Uses em-dash punctuation (+7%)');
      }

      if (reasons.length === 0) {
        reasons.push('Neutral syntactic and lexical profile.');
      }

      sScore = Math.round(clamp(sScore, 0, 99));
      const category = sScore >= 65 ? 'ai' : sScore >= 35 ? 'mixed' : 'human';

      return {
        index: idx,
        text: s,
        wordCount: len,
        score: sScore,
        category,
        reasons
      };
    });

    // Build human-readable signals list
    const signals = [];
    if (matchedPhrases.length > 0) {
      signals.push({
        title: `AI Cliché & Filler Phrases (${matchedPhrases.length} types)`,
        severity: clichePer100 > 1.5 ? 'high' : 'med',
        badge: `${clichePer100.toFixed(2)} / 100w`,
        detail: matchedPhrases.slice(0, 6).map(p => `"${p.label}" (${p.count}×)`).join(', ')
      });
    }
    signals.push({
      title: 'Sentence Length Burstiness (CV)',
      severity: sentCV < 0.32 ? 'high' : sentCV < 0.44 ? 'med' : 'low',
      badge: `CV = ${sentCV.toFixed(2)}`,
      detail: sentCV < 0.35
        ? 'Uniform sentence cadence typical of autoregressive LLM generation.'
        : 'Natural human variation between short and long sentences.'
    });
    signals.push({
      title: 'Formal Transition Cadence',
      severity: formalStarterRatio > 0.25 ? 'high' : formalStarterRatio > 0.12 ? 'med' : 'low',
      badge: `${Math.round(formalStarterRatio * 100)}% of sentences`,
      detail: `${formalStarterCount} of ${sentences.length} sentences open with formal connectors (Moreover, Furthermore, etc.).`
    });
    signals.push({
      title: 'Contraction Usage',
      severity: (N >= 40 && contractionPer100 < 0.4) ? 'high' : contractionPer100 < 1.0 ? 'med' : 'low',
      badge: `${contractionPer100.toFixed(2)} / 100w`,
      detail: contractions === 0
        ? 'Zero contractions detected; formal LLM prose strongly avoids contractions.'
        : `${contractions} contraction(s) found, adding natural conversational rhythm.`
    });

    return {
      counts: {
        words: N,
        uniqueWords: V,
        sentences: sentences.length,
        paragraphs: paragraphs.length,
        chars: text.length
      },
      overallScore,
      verdict: overallScore >= 65 ? 'Likely AI-Generated' : overallScore >= 35 ? 'Mixed / Uncertain' : 'Likely Human-Written',
      dimensions: [
        {
          name: 'Stylistic & Cliché Density',
          score: Math.round(stylisticScore),
          desc: 'Weighted LLM idioms, hedging templates, and formal transition cadence.'
        },
        {
          name: 'Burstiness & Rhythm Uniformity',
          score: Math.round(burstinessScore),
          desc: 'Sentence length CV, Fano factor, paragraph symmetry, and ARI variance.'
        },
        {
          name: 'Syntactic & Punctuation Profile',
          score: Math.round(syntacticScore),
          desc: 'Contraction absence, passive voice ratio, and em-dash density.'
        },
        {
          name: 'Lexical & Information Entropy',
          score: Math.round(lexicalScore),
          desc: "Normalized Shannon entropy, Yule's K, hapax ratio, and bigram repetition."
        }
      ],
      telemetry: [
        { name: 'Sentence CV (σ/μ)', value: sentCV.toFixed(3), hint: 'Human ≥ 0.45 | AI ≤ 0.35' },
        { name: 'Fano Factor (σ²/μ)', value: fanoFactor.toFixed(2), hint: 'Higher = more bursty' },
        { name: 'Mean Sentence Len', value: `${meanSentLen.toFixed(1)} w`, hint: `Std Dev: ${stdSentLen.toFixed(1)} w` },
        { name: 'Normalized Entropy', value: normalizedH.toFixed(3), hint: `Shannon H: ${shannonH.toFixed(2)} bits` },
        { name: "Yule's K", value: yulesK.toFixed(1), hint: 'Vocabulary repetition index' },
        { name: 'MATTR (W=50)', value: mattr.toFixed(3), hint: 'Moving-avg lexical diversity' },
        { name: 'Hapax Ratio', value: `${(hapaxRatio * 100).toFixed(1)}%`, hint: 'Words used exactly once' },
        { name: "Zipf's Law R²", value: zipf.r2.toFixed(3), hint: `Slope: ${zipf.slope.toFixed(2)}` },
        { name: 'Flesch-Kincaid Grade', value: fkGrade.toFixed(1), hint: `ARI Std: ${ariStd.toFixed(2)}` },
        { name: 'Bigram Repetition', value: `${(bigramRep * 100).toFixed(1)}%`, hint: 'Repeated 2-word sequences' }
      ],
      sentences: sentenceDetails,
      signals,
      matchedPhrases
    };
  }

  global.TextSleuthAnalyzer = {
    analyze,
    tokenizeWords,
    splitSentences
  };
})(window);
