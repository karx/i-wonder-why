// Claims check (series rule: every number, spec or claim has a citation, an R mark, or is dropped).
// Walks the rendered episode and flags any element whose own text (or aria-label) contains a digit
// but has no footnote (.fn) in its block, unless it sits in a figure/table marked data-claims="caption"
// whose caption carries a footnote, or is marked data-claim="ui" (section numbers, "1 of 7", item numbers).
// Also checks the framing rule: every section question ends with "?".
// Returns a list of problems; used by tests/check.mjs.
export async function claimsProblems(page) {
  return page.evaluate(() => {
    const BLOCK = 'p,li,td,th,figcaption,dd,dt,h1,h2,h3,h4,summary,button,label,caption,legend';
    const problems = [];
    const hasFn = (el) => !!el && !!el.querySelector('.fn a');
    for (const e of document.querySelectorAll('main *')) {
      if (e.closest('svg, .sources, sup.fn, script, style')) continue;
      if (e.closest('[data-claim="ui"], .hero__byline, .hero__eyebrow')) continue;
      const own = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('') + ' ' + (e.getAttribute('aria-label') || '');
      if (!/\d/.test(own)) continue;
      const blk = e.closest(BLOCK) || e;
      if (hasFn(blk)) continue;
      const scope = e.closest('[data-claims="caption"]');
      if (scope && [...scope.querySelectorAll('figcaption, caption, .fig__cap')].some(hasFn)) continue;
      // a heading whose own item/card carries the footnote (e.g. ACME card titles)
      const card = e.closest('.acme__item, .barriers li');
      if (card && /^H[1-6]$/.test(e.tagName) && hasFn(card)) continue;
      if (e.closest('#methods')) continue; // methods prose discusses the marks themselves; checked by eye
      problems.push(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + ' :: ' + own.replace(/\s+/g, ' ').trim().slice(0, 100));
    }
    for (const q of document.querySelectorAll('.q__title .q__iw ~ *')) void q;
    for (const h of document.querySelectorAll('h2.q__title')) {
      const t = h.textContent.replace(/\s+/g, ' ').trim();
      if (h.querySelector('.q__iw') && !/\?$/.test(t)) problems.push('framing: section question is not a question :: ' + t);
    }
    return problems;
  });
}
