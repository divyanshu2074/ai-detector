/**
 * TextSleuth Pure Rule-Based & Algorithmic Redrafter (De-AI Engine)
 * Zero AI / Zero ML — Deterministic linguistic & statistical transformations.
 */
(function (global) {
  'use strict';

  const { AI_PHRASES, CONTRACTION_MAP, FORMAL_STARTERS } = global.TextSleuthLexicon;

  // Match capitalization of original matched substring
  function matchCase(original, replacement) {
    if (!replacement) return '';
    if (original === original.toUpperCase() && original.length > 1) {
      return replacement.toUpperCase();
    }
    if (original[0] === original[0].toUpperCase()) {
      return replacement[0].toUpperCase() + replacement.slice(1);
    }
    return replacement;
  }

  // Capitalize first letter of each sentence after transformations
  function fixSentenceCapitalization(text) {
    return text
      .replace(/(^|[.!?]\s+|\n+)([a-z])/g, (m, p1, p2) => p1 + p2.toUpperCase())
      .replace(/\s+([,.;:!?])/g, '$1')
      .replace(/ {2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  // Replace AI clichés and filler phrases
  function replaceCliches(text, intensity) {
    let out = text;
    const minWeight = intensity === 'light' ? 2.2 : intensity === 'balanced' ? 1.5 : 1.0;

    for (const item of AI_PHRASES) {
      if (item.weight < minWeight) continue;
      out = out.replace(item.pattern, function (match, g1) {
        let rep = item.replace;
        if (g1 !== undefined) {
          rep = rep.replace('$1', g1);
        }
        if (rep === '') return '';
        return matchCase(match, rep);
      });
    }
    return out;
  }

  // Trim repetitive formal sentence starters (e.g., "Moreover, " -> "" or casual opener)
  function trimFormalTransitions(text, intensity) {
    const sentences = text.split(/(?<=[.!?])\s+/);
    let trimmedCount = 0;

    const updated = sentences.map((s, idx) => {
      const m = s.match(/^([A-Za-z]+),?\s+(.*)$/);
      if (!m) return s;
      const starter = m[1].toLowerCase();
      if (!FORMAL_STARTERS.has(starter)) return s;

      // In aggressive mode, strip almost all; in balanced, strip every other or >1
      if (intensity === 'aggressive' || (intensity === 'balanced' && (idx % 2 === 1 || trimmedCount > 0))) {
        trimmedCount++;
        const rest = m[2];
        return rest.charAt(0).toUpperCase() + rest.slice(1);
      }
      return s;
    });

    return updated.join(' ');
  }

  // Naturalize stiff uncontracted forms
  function applyContractions(text) {
    let out = text;
    for (const { re, rep } of CONTRACTION_MAP) {
      out = out.replace(re, match => matchCase(match, rep));
    }
    return out;
  }

  // Normalize excessive em-dashes
  function normalizeDashes(text) {
    let dashIndex = 0;
    return text.replace(/\s*(?:—|--)\s*/g, () => {
      dashIndex++;
      // Keep an occasional dash for human rhythm, convert others to commas
      return dashIndex % 3 === 0 ? ' — ' : ', ';
    });
  }

  // Algorithmic sentence burstiness restructuring (split long uniform sentences, merge occasional short ones)
  function varyBurstiness(paragraph, intensity) {
    const sentences = paragraph.split(/(?<=[.!?])\s+/).filter(Boolean);
    if (sentences.length < 2) return paragraph;

    const result = [];
    const splitThreshold = intensity === 'aggressive' ? 19 : 23;

    for (let i = 0; i < sentences.length; i++) {
      let s = sentences[i].trim();
      const wordCount = s.split(/\s+/).length;

      // Split long compound sentences at natural conjunctions or semicolons
      if (wordCount >= splitThreshold) {
        const splitMatch = s.match(/^(.{35,}?)(?:;\s+|,\s+(?:and|but|which|while|so)\s+)(.{25,})$/i);
        if (splitMatch) {
          const part1 = splitMatch[1].replace(/[,;]$/, '').trim() + '.';
          let part2 = splitMatch[2].trim();
          // If we split on ", which ", turn "which ..." into "This ..."
          if (/^which\b/i.test(s.slice(splitMatch[1].length))) {
            part2 = 'This ' + part2;
          }
          part2 = part2.charAt(0).toUpperCase() + part2.slice(1);
          result.push(part1, part2);
          continue;
        }
      }

      // In aggressive/balanced mode, occasionally merge two consecutive medium-short sentences
      if (
        intensity !== 'light' &&
        i + 1 < sentences.length &&
        wordCount >= 7 && wordCount <= 12 &&
        sentences[i + 1].split(/\s+/).length <= 12 &&
        i % 3 === 1
      ) {
        const next = sentences[i + 1].trim();
        const merged = s.replace(/[.!?]+$/, '') + ', and ' + next.charAt(0).toLowerCase() + next.slice(1);
        result.push(merged);
        i++; // skip next
        continue;
      }

      result.push(s);
    }

    return result.join(' ');
  }

  // Main redraft entry point
  function redraft(rawText, options = {}) {
    const {
      intensity = 'balanced',
      cliches = true,
      contractions = true,
      burstiness = true,
      transitions = true,
      dashes = true
    } = options;

    if (!rawText || !rawText.trim()) {
      return { text: '', changesCount: 0 };
    }

    const paragraphs = rawText.split(/\n\s*\n/);
    const processedParagraphs = paragraphs.map(para => {
      let p = para.trim();
      if (!p) return '';

      if (cliches) p = replaceCliches(p, intensity);
      if (transitions) p = trimFormalTransitions(p, intensity);
      if (contractions) p = applyContractions(p);
      if (dashes) p = normalizeDashes(p);
      if (burstiness) p = varyBurstiness(p, intensity);

      return fixSentenceCapitalization(p);
    }).filter(Boolean);

    const finalText = processedParagraphs.join('\n\n');
    return { text: finalText };
  }

  // Word-level LCS diff for Before / After visualization
  function computeWordDiff(oldText, newText) {
    const a = oldText.split(/(\s+)/);
    const b = newText.split(/(\s+)/);

    // Guard for very large texts: fall back to sentence-level diff
    if (a.length * b.length > 250000) {
      return computeSentenceDiff(oldText, newText);
    }

    const m = a.length;
    const n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));

    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (a[i] === b[j]) {
          dp[i][j] = dp[i + 1][j + 1] + 1;
        } else {
          dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
    }

    const ops = [];
    let i = 0, j = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) {
        ops.push({ type: 'same', text: a[i] });
        i++; j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        ops.push({ type: 'del', text: a[i] });
        i++;
      } else {
        ops.push({ type: 'add', text: b[j] });
        j++;
      }
    }
    while (i < m) ops.push({ type: 'del', text: a[i++] });
    while (j < n) ops.push({ type: 'add', text: b[j++] });

    return ops;
  }

  function computeSentenceDiff(oldText, newText) {
    const a = oldText.split(/(?<=[.!?])\s+/);
    const b = newText.split(/(?<=[.!?])\s+/);
    const bSet = new Set(b);
    const aSet = new Set(a);
    const ops = [];
    for (const s of a) {
      if (bSet.has(s)) ops.push({ type: 'same', text: s + ' ' });
      else ops.push({ type: 'del', text: s + ' ' });
    }
    for (const s of b) {
      if (!aSet.has(s)) ops.push({ type: 'add', text: s + ' ' });
    }
    return ops;
  }

  global.TextSleuthRedrafter = {
    redraft,
    computeWordDiff
  };
})(window);
