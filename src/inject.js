/*
 * Views Back for X — inject.js  (runs in the PAGE's own JS world, at document_start)
 *
 * Job: listen to the responses x.com already downloads from /i/api/graphql/...,
 * find every post that carries a view count, and hand a small { postId: views }
 * object to content.js through a DOM event.
 *
 * What it never does: make its own requests, change a response, block anything,
 * store anything. It only reads a CLONE of each response.
 */
(() => {
  'use strict';

  // ---- Things to update if X changes its internals ---------------------------------
  const GRAPHQL_PATH = '/i/api/graphql/';   // URL fragment of X's internal data requests
  const EVENT_NAME = 'vbx:views';           // must match content.js
  // ----------------------------------------------------------------------------------

  let sawViews = false;   // have we ever found a view count on this page?
  let warned = false;     // log the "not sending views" line only once

  /**
   * Walk any JSON value. For every object that looks like a post and has
   * views.count, save postId -> views into `found`.
   * Quoted posts, retweets and "tweet": { ... } wrappers are nested objects,
   * so the recursion reaches them without special cases.
   */
  function walk(node, found, stats) {
    if (!node || typeof node !== 'object') return;

    if (typeof node.rest_id === 'string' && (node.legacy || node.__typename === 'Tweet')) {
      stats.tweets++;
      const raw = node.views && node.views.count;       // X sends it as a string: "12345"
      const count = raw == null ? NaN : Number(raw);
      if (Number.isFinite(count)) found[node.rest_id] = count;
    }

    for (const key in node) walk(node[key], found, stats);
  }

  /** Parse one graphql response body and pass the findings to content.js. */
  function handleBody(json) {
    const found = {};
    const stats = { tweets: 0 };
    walk(json, found, stats);

    if (Object.keys(found).length) {
      sawViews = true;
      // A string payload is the safest way to cross from the page world to the extension world.
      window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: JSON.stringify(found) }));
    } else if (stats.tweets && !sawViews && !warned) {
      warned = true;
      console.info('Views Back for X: X is not sending view counts on this page');
    }
  }

  const isGraphql = (url) => String(url || '').includes(GRAPHQL_PATH);

  // ---- fetch ------------------------------------------------------------------------
  const originalFetch = window.fetch;
  window.fetch = function (input, init) {
    const promise = originalFetch.apply(this, arguments);
    try {
      const url = typeof input === 'string' ? input : input && input.url;
      if (isGraphql(url)) {
        // Registered before the page gets the promise, so we always read the clone first.
        promise
          .then((res) => res.clone().json())
          .then(handleBody)
          .catch(() => {});   // never let our side raise errors in the page
      }
    } catch (e) { /* ignore */ }
    return promise;           // the page receives the untouched original promise
  };

  // ---- XMLHttpRequest ---------------------------------------------------------------
  const urls = new WeakMap();
  const originalOpen = XMLHttpRequest.prototype.open;
  const originalSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url) {
    urls.set(this, url);
    return originalOpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function () {
    if (isGraphql(urls.get(this))) {
      this.addEventListener('load', () => {
        try {
          const body = this.responseType === 'json' ? this.response : JSON.parse(this.responseText);
          handleBody(body);
        } catch (e) { /* not JSON, or unreadable: ignore */ }
      });
    }
    return originalSend.apply(this, arguments);
  };
})();
