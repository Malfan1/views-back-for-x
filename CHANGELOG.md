# Changelog

All notable changes to this project are listed here. Format based on [Keep a Changelog](https://keepachangelog.com/), versions follow [SemVer](https://semver.org/).

## [1.0.0] - 2026-12-15

### Added
- View count (bar-chart icon + `1.2K`, decimal separator follows your X language) under every post on x.com / twitter.com, read from the responses x.com already loads (`/i/api/graphql/...`).
- Works on the home feed, profiles, post pages, search, lists and bookmarks.
- Number format like X: `999`, `1.2K`, `45K`, `1.3M`.
- One `console.info` line when X is not sending view counts.
- Popup with author info, a Follow link and the GitHub link.
- Welcome page, opened once on first install only.
