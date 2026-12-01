/**
 * TextSleuth Web-Content & HTML Extractor
 * Parses HTML or fetches public web pages via CORS proxy, stripping boilerplate.
 */
(function (global) {
  'use strict';

  function looksLikeHTML(str) {
    return /<(?:html|body|article|main|div|p|h[1-6]|section|span|script)\b[^>]*>/i.test(str);
  }

  function extractFromHTML(htmlString) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlString, 'text/html');

    // Remove non-content elements
    const removeSelectors = [
      'script', 'style', 'noscript', 'svg', 'iframe',
      'nav', 'footer', 'aside', 'header', 'form', 'button'
    ];
    for (const sel of removeSelectors) {
      doc.querySelectorAll(sel).forEach(el => el.remove());
    }

    // Prefer <article> or <main> if present
    const root = doc.querySelector('article') || doc.querySelector('main') || doc.body;
    if (!root) return { title: '', text: '' };

    const title = (doc.querySelector('h1')?.textContent || doc.title || '').trim();

    // Extract block-level text cleanly
    const blocks = [];
    const blockEls = root.querySelectorAll('h1, h2, h3, h4, p, li, blockquote');
    if (blockEls.length > 0) {
      blockEls.forEach(el => {
        const t = el.textContent.replace(/\s+/g, ' ').trim();
        if (t.length > 0) blocks.push(t);
      });
    } else {
      const raw = (root.textContent || '').replace(/\s+/g, ' ').trim();
      if (raw) blocks.push(raw);
    }

    return {
      title,
      text: blocks.join('\n\n')
    };
  }

  async function fetchWebContent(rawUrl) {
    let url;
    try {
      url = new URL(rawUrl.trim());
    } catch {
      throw new Error('Please enter a valid URL starting with https:// or http://');
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error('Only HTTP and HTTPS URLs are supported.');
    }

    const proxies = [
      `https://api.allorigins.win/raw?url=${encodeURIComponent(url.href)}`,
      `https://corsproxy.io/?url=${encodeURIComponent(url.href)}`
    ];

    let lastError = null;
    for (const proxyUrl of proxies) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12000);
        const res = await fetch(proxyUrl, { signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const html = await res.text();
        const extracted = extractFromHTML(html);
        if (!extracted.text || extracted.text.length < 30) {
          throw new Error('No readable article text found on that page.');
        }
        return extracted;
      } catch (err) {
        lastError = err;
      }
    }

    throw new Error(
      `Could not fetch URL (${lastError?.message || 'CORS/network blocked'}). Paste the page text or raw HTML directly into the editor below.`
    );
  }

  global.TextSleuthWeb = {
    looksLikeHTML,
    extractFromHTML,
    fetchWebContent
  };
})(window);
