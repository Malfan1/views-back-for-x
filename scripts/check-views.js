/*
 * STEP 1 — does x.com still send view counts?
 *
 * How to use:
 *   1. Open https://x.com (logged in) and press F12 -> "Console" tab.
 *   2. Chrome may ask you to type "allow pasting" first. Do it, then paste this whole file.
 *   3. Scroll the home feed for ~10 seconds (or open a post / search for something).
 *   4. Run:  __viewsCheck()
 *
 * Reading the result:
 *   - "tweetsWithViews" > 0   -> the data is still there, the extension will work.
 *   - "tweetsSeen" > 0 but "tweetsWithViews" is 0 -> X no longer sends views. Stop here.
 *   - "tweetsSeen" is 0       -> nothing was captured (see the note printed below), scroll more.
 *
 * It only READS responses (clones them). It never changes or blocks anything and
 * disappears when you reload the page.
 */
(() => {
  const stats = { graphqlResponses: 0, tweetsSeen: 0, tweetsWithViews: 0, sample: null, endpoints: {} };

  // Same detection rule the extension uses: an object with rest_id that looks like a tweet,
  // and a views.count next to it.
  const walk = (o) => {
    if (!o || typeof o !== 'object') return;
    if (typeof o.rest_id === 'string' && (o.legacy || o.__typename === 'Tweet')) {
      stats.tweetsSeen++;
      if (o.views && o.views.count != null) {
        stats.tweetsWithViews++;
        if (!stats.sample) stats.sample = { id: o.rest_id, views: o.views };
      }
    }
    for (const k in o) walk(o[k]);
  };

  const handle = (url, json) => {
    stats.graphqlResponses++;
    const name = (String(url).match(/graphql\/[^/]+\/([^?/]+)/) || [])[1] || 'unknown';
    stats.endpoints[name] = (stats.endpoints[name] || 0) + 1;
    walk(json);
  };

  // fetch
  const origFetch = window.fetch;
  window.fetch = function (...args) {
    const p = origFetch.apply(this, args);
    const url = String((args[0] && args[0].url) || args[0]);
    if (url.includes('/i/api/graphql/')) {
      p.then((r) => r.clone().json()).then((j) => handle(url, j)).catch(() => {});
    }
    return p;
  };

  // XMLHttpRequest
  const origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (m, url) {
    if (String(url).includes('/i/api/graphql/')) {
      this.addEventListener('load', () => {
        try { handle(url, JSON.parse(this.responseText)); } catch (e) {}
      });
    }
    return origOpen.apply(this, arguments);
  };

  window.__viewsCheck = () => {
    console.log(JSON.stringify(stats, null, 2));
    if (!stats.graphqlResponses) {
      console.warn('No graphql responses captured yet. If x.com saved a reference to fetch before this ran, ' +
        'reload the page and use the Network tab method instead (see docs/TESTING.md).');
    } else if (stats.tweetsSeen && !stats.tweetsWithViews) {
      console.warn('Posts were loaded but none had views.count: X is not sending view counts. The extension cannot work.');
    } else if (stats.tweetsWithViews) {
      console.log('OK: view counts are present in the responses.');
    }
  };
  console.log('Capturing... scroll for ~10s, then run __viewsCheck()');
})();
