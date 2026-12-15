/*
 * Views Back for X — content.js  (runs in the extension's isolated world, at document_start)
 *
 * Job: receive { postId: views } from inject.js, remember it in memory (a Map),
 * and show "1.2K" in the action bar of every post on screen.
 *
 * No chrome.* APIs, no network, no storage: the Map lives only until the tab is closed.
 */
(() => {
  'use strict';

  // ---- Selectors: the things to update if X changes its layout ---------------------
  const EVENT_NAME   = 'vbx:views';                    // must match inject.js
  const ARTICLE      = 'article[data-testid="tweet"]'; // one post
  const TIME_LINK    = 'a[href*="/status/"]';          // link wrapped around <time>, holds the post id
  const ACTION_BAR   = 'div[role="group"]';            // row with reply / repost / like / ...
  const REPLY_BTN    = '[data-testid="reply"]';        // used to find the right bar + copy its grey colour
  const COUNTER_TEXT = '[data-testid="app-text-transition-container"]'; // X's own number text (copy its font)
  const LIKE_BTN     = '[data-testid="like"], [data-testid="unlike"]'; // we insert right after it
  // ----------------------------------------------------------------------------------

  const MAX_STORED = 20000;           // keep memory small on very long sessions
  const viewsById = new Map();        // postId -> view count (number)

  /** 999 -> "999", 1234 -> "1.2K", 45678 -> "45K", 1300000 -> "1.3M". Truncates like X does. */
  function formatCount(n) {
    if (n < 1000) return String(n);
    const units = [[1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
    for (const [size, suffix] of units) {
      if (n >= size) {
        // Integer math avoids float surprises (e.g. 1.1 * 10 = 11.000000000000002).
        const tenths = Math.floor(n / (size / 10));          // 1234 -> 12
        return (tenths < 100 ? tenths / 10 : Math.floor(tenths / 10)) + suffix;
      }
    }
  }

  /** The post's id comes from the link around its <time> element: /user/status/123456 */
  function findPostId(article) {
    for (const time of article.querySelectorAll('time')) {
      const link = time.closest(TIME_LINK);
      const match = link && link.getAttribute('href').match(/\/status\/(\d+)/);
      if (match) return match[1];       // first <time> in the article = the post itself, not a quote
    }
    return null;
  }

  /** Find the reply/repost/like row of this post. */
  function findActionBar(article) {
    const reply = article.querySelector(REPLY_BTN);
    const bar = reply && reply.closest(ACTION_BAR);
    if (bar) return bar;
    const bars = article.querySelectorAll(ACTION_BAR);      // fallback: the last row
    return bars.length ? bars[bars.length - 1] : null;
  }

  /** Create the "1.2K" element and put it right after the like button. */
  function createBadge(bar) {
    const badge = document.createElement('div');
    badge.className = 'vbx-views';
    const num = document.createElement('span');
    num.className = 'vbx-num';
    badge.append(num);

    // Look exactly like X's own counters: copy colour and font from them (works in every theme).
    const reply = bar.querySelector(REPLY_BTN);
    const counter = bar.querySelector(COUNTER_TEXT) || reply;   // a real number text if there is one
    if (reply) badge.style.color = getComputedStyle(reply).color;
    if (counter) {
      const f = getComputedStyle(counter);
      badge.style.fontFamily = f.fontFamily;
      badge.style.fontSize = f.fontSize;
      badge.style.fontWeight = f.fontWeight;
      badge.style.lineHeight = f.lineHeight;
    }

    // Insert after the like button's top-level wrapper inside the bar; else append.
    let anchor = bar.querySelector(LIKE_BTN);
    while (anchor && anchor.parentElement !== bar) anchor = anchor.parentElement;
    if (anchor) anchor.after(badge); else bar.append(badge);
    return badge;
  }

  /** Make sure one post shows the right number (or nothing if we don't know it). */
  function decorate(article) {
    const id = findPostId(article);
    const views = id ? viewsById.get(id) : undefined;
    let badge = article.querySelector('.vbx-views');

    if (views === undefined) {          // unknown post, or X reused this <article> for another post
      if (badge) badge.remove();
      return;
    }
    if (!badge) {
      const bar = findActionBar(article);
      if (!bar) return;
      badge = createBadge(bar);
    }
    // Only touch the DOM when something changed ("update if a newer number comes in").
    if (badge.dataset.id !== id || badge.dataset.views !== String(views)) {
      badge.dataset.id = id;
      badge.dataset.views = String(views);
      badge.querySelector('.vbx-num').textContent = formatCount(views);
      badge.title = views.toLocaleString('en-US') + ' views';
    }
  }

  // ---- Scheduling: scan at most once per frame --------------------------------------
  let scheduled = false;
  function scheduleScan() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      document.querySelectorAll(ARTICLE).forEach(decorate);
    });
  }

  // New numbers from inject.js
  window.addEventListener(EVENT_NAME, (event) => {
    try {
      const batch = JSON.parse(event.detail);
      for (const id in batch) {
        viewsById.delete(id);                       // re-insert so the newest stay at the end
        viewsById.set(id, batch[id]);
      }
      while (viewsById.size > MAX_STORED) viewsById.delete(viewsById.keys().next().value);
      scheduleScan();
    } catch (e) { /* ignore malformed events */ }
  });

  // New posts appearing in the page (infinite scroll, navigation, React re-renders)
  new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.addedNodes.length) { scheduleScan(); return; }
    }
  }).observe(document, { childList: true, subtree: true });
})();
