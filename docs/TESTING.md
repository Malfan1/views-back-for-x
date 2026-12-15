# Testing Views Back for X

## 0. Is X still sending views? (do this first)

**Console method**
1. Open https://x.com, press F12 → Console. If Chrome says "don't paste code", type `allow pasting` and Enter.
2. Paste the contents of [`scripts/check-views.js`](../scripts/check-views.js), Enter.
3. Scroll the feed ~10 seconds, then run `__viewsCheck()`.
4. `tweetsWithViews > 0` means the data is there. `tweetsSeen > 0` with `tweetsWithViews: 0` means X stopped sending it: the extension cannot work.

**Network tab method**
1. F12 → Network, filter `graphql`, reload the page.
2. Click `HomeTimeline` (or `TweetDetail` on a post page) → **Response**.
3. Search the response (Ctrl/Cmd+F) for `"views"`. You should see `"views":{"count":"12345","state":"EnabledWithCount"}` next to each post's `rest_id`.

## 1. Load the extension

`chrome://extensions` → Developer mode → Load unpacked → pick the repo folder. After any code change, press the ↻ button on the extension card **and reload the X tab**.

## 2. Manual checklist

Tick each one with the extension enabled. "Counter" means `1.2K` in the action bar.

**Home feed (For you and Following)**
- [ ] Counter appears under posts, after the like button, in the same grey as the other numbers.
- [ ] Scroll down 3+ screens: new posts get counters (infinite scroll).
- [ ] A reposted post and a quote post show the counter of the **original** post (the one whose time/link is in the post header).
- [ ] No post shows two counters.
- [ ] Switch For you ↔ Following: counters are correct, nothing stale.

**Profile page** (e.g. https://x.com/laki_0x)
- [ ] Posts tab, Replies tab, Media tab: counters under posts.
- [ ] Pinned post has a counter.

**Post page** (click any post)
- [ ] Counter under the main post and under each reply.
- [ ] Open a post directly by URL (full reload): counter still appears.

**Search** (https://x.com/search?q=test)
- [ ] Top and Latest tabs: counters under posts.

**Other**
- [ ] Lists and Bookmarks: counters appear.
- [ ] Themes: switch Settings → Display between Light, Dim, Lights out. The counter grey matches the other numbers each time (reload the tab after switching).
- [ ] Hover the counter: tooltip shows the exact number, e.g. `12,345 views`.
- [ ] Browser back/forward between pages: counters stay correct.
- [ ] DevTools → Network: no requests come from the extension (only x.com's own).
- [ ] DevTools → Console: no red errors mentioning `Views Back for X`.
- [ ] Popup: click the toolbar icon → name, "made by @laki_0x", the Follow button opens `https://x.com/intent/follow?screen_name=laki_0x` in a new tab, GitHub link opens.
- [ ] Welcome page opens once on first install only. Reloading/updating the extension does **not** reopen it. (To retest: remove the extension and load it again.)
- [ ] Nothing about following appears inside x.com itself.

**Number format:** exact below 100,000 (3413, 12431, 99999), then 100K, 123K, 1.3M, 12M.

## 3. If X changes its layout: what to update

| Symptom | What to check | Where |
|---|---|---|
| No counters anywhere; console says "X is not sending view counts" | X removed `views` from the responses. Re-run step 0. If views are gone, nothing can be done. | – |
| No counters, but step 0 shows views | X renamed the internal URL | `GRAPHQL_PATH` in `src/inject.js` |
| No counters, step 0 shows views, URL fine | Shape of the post object changed (`rest_id`, `legacy`, `__typename`, `views.count`) | `walk()` in `src/inject.js` |
| Counters on some posts only | X may not send views for those posts (ads, very new posts); or the id link changed | `TIME_LINK` and `findPostId()` in `src/content.js` |
| Nothing ever appears | Post container changed | `ARTICLE` (`article[data-testid="tweet"]`) in `src/content.js` |
| Counter appears in the wrong place or not at all on one post type | Action bar changed | `ACTION_BAR` (`div[role="group"]`), `REPLY_BTN`, `LIKE_BTN` in `src/content.js` |
| Wrong colour or size | | `src/content.css`; the colour is copied from the reply button in `createBadge()` |

Quick DevTools check of a selector: `document.querySelectorAll('article[data-testid="tweet"]').length` should be above 0 on a feed.
