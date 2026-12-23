# Knack loader (paste once into Knack: Settings > API & Code > JavaScript)

The loader asks GitHub for the latest commit on `main`, then loads `knack.css`
and `knack.js` from jsDelivr pinned to that commit, so every push shows up on
the next page refresh. If GitHub can't be reached it falls back to `@main`
(jsDelivr may cache that for up to 12 hours).

```js
/* HW-LOADER | v1.0 | 2026-12-23 - loads knack.css + knack.js from GitHub */
(function () {
  var REPO = 'gmorris33/holmwood-knack';
  function hwLoad(ref) {
    var base = 'https://cdn.jsdelivr.net/gh/' + REPO + '@' + ref + '/';
    var css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = base + 'knack.css';
    document.head.appendChild(css);
    var js = document.createElement('script');
    js.src = base + 'knack.js';
    document.head.appendChild(js);
    console.log('[HW] loader using', ref);
  }
  fetch('https://api.github.com/repos/' + REPO + '/commits/main', {
    headers: { Accept: 'application/vnd.github.sha' }
  })
    .then(function (r) { if (!r.ok) { throw new Error(r.status); } return r.text(); })
    .then(function (sha) { hwLoad(sha.trim()); })
    .catch(function (e) { console.warn('[HW] GitHub lookup failed, using @main', e); hwLoad('main'); });
})();
```

No API keys go in this repo - it is public.
