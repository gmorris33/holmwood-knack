// =============================================================================
// HOLMWOOD ESTIMATING - knack.js (loaded from GitHub gmorris33/holmwood-knack)
// Edit here, never in Knack. Knack's own views are data sources only and are
// hidden; every screen is drawn by an HW BLOCK below (Safehouse block format).
// =============================================================================

// === START HW BLOCK 0 — Config, helpers, page version (every page) ==========
// HW BLOCK 0 — v2.2 (2026-12-23): a saved Qty/Rate/status now redraws the
//   totals at once (hwApply puts the saved record into the hidden grid).
// HW BLOCK 0 — v2.1 (2026-12-23): rates with commas read right ('19,754.10'
//   was read as 19); dates shown UK style (13 Aug 2026).
// HW BLOCK 0 — v2.0 (2026-12-23): first block-format version (Glen: "everything
//   needs to be JavaScript", follow the Safehouse blocks + SH_DESIGN_STANDARD).
//   Holds the scene/view/field keys, money + escape helpers, the view-based
//   write call, and the page version top right ('Estimating v2.0').
var HW_VERSION = 'v2.6';
var HW_BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/knack\.js.*$/, '') : '';
var HW = {
  scenes: { jobs: 'scene_1', job: 'scene_4', rates: 'scene_5' },
  views: { jobs: 'view_3', job: 'view_5', est: 'view_6', req: 'view_7', rates: 'view_8', notes: 'view_9', files: 'view_10' },
  f: {
    jobRef: 'field_57', jobTitle: 'field_58', addr: 'field_59', jobType: 'field_60', status: 'field_61',
    enquiry: 'field_62', visit: 'field_63', margin: 'field_64', vat: 'field_65', client: 'field_117',
    lineDesc: 'field_93', subHead: 'field_94', unit: 'field_95', qty: 'field_96', rate: 'field_97',
    lineType: 'field_98', sort: 'field_99', section: 'field_121', amount: 'field_125',
    noteDate: 'field_74', note: 'field_75', noteSrc: 'field_76',
    fileCap: 'field_83', fileType: 'field_84', file: 'field_85', photo: 'field_86',
    req: 'field_106', area: 'field_107', reqStatus: 'field_108', reqNote: 'field_109',
    itemCode: 'field_43', itemDesc: 'field_44', itemUnit: 'field_45', itemRate: 'field_46',
    itemType: 'field_47', itemLabour: 'field_48', itemSource: 'field_49', itemSection: 'field_116'
  },
  company: { name: 'Holmwood Construction Ltd', address: '49 Kingsbury Gardens, Dunstable LU5 4PX', contact: '01727 227535 · hertfordshirebuilder.com' }
};
function hwMoney(n) { return '£' + (Math.round(n * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function hwNum(v) { var n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; }
function hwDate(rec, key) {
  // Knack's own date text (MM/DD/YYYY) is the date Roy sees; the ISO time can
  // fall on the day before, so read the text, not the timestamp.
  var r = rec[key + '_raw'], m = r && r.date ? String(r.date).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/) : null;
  if (!m) { return ''; }
  return +m[2] + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[1] - 1] + ' ' + m[3];
}
function hwRaw(rec, key) { return rec[key + '_raw'] !== undefined ? rec[key + '_raw'] : rec[key]; }
function hwConn(rec, key) { var r = rec[key + '_raw']; return (r && r[0] && r[0].identifier) ? r[0].identifier : ''; }
function hwEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function hwAddr(rec) {
  var a = rec[HW.f.addr + '_raw'];
  if (a && typeof a === 'object') { return [a.street, a.street2, a.city, a.state, a.zip].filter(Boolean).join(', '); }
  return String(rec[HW.f.addr] || '').replace(/<[^>]+>/g, ', ').replace(/(,\s*)+/g, ', ').replace(/^, |, $/g, '');
}
function hwScene() { return (Knack.router && Knack.router.current_scene_key) || ''; }
function hwRows(viewKey) {
  var v = Knack.views[viewKey];
  if (!v || !v.model || !v.model.data) { return []; }
  return v.model.data.toJSON ? v.model.data.toJSON() : v.model.data;
}
function hwRecord(viewKey) { var v = Knack.views[viewKey]; return (v && v.model && v.model.toJSON) ? v.model.toJSON() : {}; }
function hwSave(scene, view, id, data) {
  return $.ajax({
    url: 'https://api.knack.com/v1/pages/' + scene + '/views/' + view + '/records/' + id,
    type: 'PUT',
    contentType: 'application/json',
    data: JSON.stringify(data),
    headers: { 'X-Knack-Application-Id': Knack.application_id, 'X-Knack-REST-API-Key': 'knack', 'Authorization': Knack.getUserToken ? (Knack.getUserToken() || '') : '' }
  });
}
// Knack's own fetch doesn't refresh the hidden grids, so the record the save
// sends back (with Knack's recalculated Amount) is put into the grid's data.
function hwApply(viewKey, res) {
  var v = Knack.views[viewKey], rec = res && (res.record || res);
  if (v && v.model && v.model.data && rec && rec.id) {
    var m = v.model.data.get ? v.model.data.get(rec.id) : null;
    if (m && m.set) { m.set(rec); }
  }
  return res;
}
function hwPageVersion() {
  var el = document.getElementById('hw-pgver');
  if (!el) { el = document.createElement('span'); el.id = 'hw-pgver'; document.body.appendChild(el); }
  el.textContent = 'Estimating ' + HW_VERSION;
}
// === END HW BLOCK 0 ==========================================================

// === START HW BLOCK 1 — Shell: sidebar, hide Knack chrome + views (every page)
// HW BLOCK 1 — v1.0 (2026-12-23): navy sidebar with Roy's logo (Jobs, Rate
//   library), Knack header/crumbs hidden, every Knack view on our scenes hidden
//   (they only feed the blocks), one mount div per scene (#hw-mount).
function hwShell() {
  if (!$('#hw-side').length) {
    $('body').addClass('hw-on').append(
      '<aside id="hw-side" aria-label="Main">' +
        '<div class="hw-brand"><div class="hw-logo"><img src="' + HW_BASE + 'logo.png" alt="Holmwood Construction"></div><div class="hw-sub">Estimating</div></div>' +
        '<a href="#home" data-scenes="scene_1,scene_4,scene_3">Jobs</a>' +
        '<a href="#rate-library" data-scenes="scene_5">Rate library</a>' +
        '<a href="#" class="hw-soon" data-scenes="">Clients</a>' +
        '<a href="#" class="hw-soon" data-scenes="">Settings &amp; branding</a>' +
      '</aside>');
    $('#hw-side').on('click', '.hw-soon', function (e) { e.preventDefault(); });
  }
  var sc = hwScene();
  $('#hw-side a').each(function () { $(this).toggleClass('is-active', String($(this).data('scenes') || '').split(',').indexOf(sc) > -1); });
  hwPageVersion();
}
function hwMount(sceneKey) {
  var $scene = $('#kn-' + sceneKey);
  if (!$scene.length) { $scene = $('.kn-scene').first(); }
  var $m = $scene.find('#hw-mount');
  if (!$m.length) { $m = $('<div id="hw-mount"></div>'); $scene.prepend($m); }
  return $m;
}
// === END HW BLOCK 1 ==========================================================

// === START HW BLOCK 2 — Job page (scene_4): Job & site / Estimate / Quote ====
// HW BLOCK 2 — v1.1 (2026-12-23): Site notes (view_9, newest first, Voice /
//   Typed chip) and Drawings & photos (view_10, with empty slots for the
//   architect drawings, structural drawings and site photos) on Job & site.
// HW BLOCK 2 — v1.0 (2026-12-23): the approved mock-up, drawn in JS from the
//   hidden grids (view_5 job, view_6 estimate lines, view_7 requirements).
//   Qty and Rate are inputs; a change saves through the view-based API
//   (PUT pages/scene_4/views/view_6) and the totals redraw. Status on a
//   requirement is a select saved the same way (view_7).
var HW2 = { tab: 'job' };
function hw2Numbers() {
  var lines = hwRows(HW.views.est), reqs = hwRows(HW.views.req), job = hwRecord(HW.views.job);
  var totals = {}, cost = 0, prov = 0, none = [];
  lines.forEach(function (r) {
    var s = hwConn(r, HW.f.section) || 'Unassigned', amt = hwNum(hwRaw(r, HW.f.amount));
    totals[s] = (totals[s] || 0) + amt; cost += amt;
    if (r[HW.f.lineType] === 'Prov Sum') { prov += amt; }
    if (r[HW.f.lineType] === 'No Allowance') { none.push(r[HW.f.lineDesc]); }
  });
  var margin = hwNum(hwRaw(job, HW.f.margin)), vat = hwNum(hwRaw(job, HW.f.vat));
  return {
    lines: lines, reqs: reqs, job: job, totals: totals, cost: cost, prov: prov, none: none, margin: margin, vat: vat,
    notPriced: reqs.filter(function (r) { return r[HW.f.reqStatus] === 'Not Priced'; }),
    partly: reqs.filter(function (r) { return r[HW.f.reqStatus] === 'Partly Priced'; }),
    excluded: reqs.filter(function (r) { return r[HW.f.reqStatus] === 'Excluded'; })
  };
}
function hw2Render() {
  var n = hw2Numbers(), job = n.job;
  if (!job.id) { return; }
  var $m = hwMount(HW.scenes.job);
  var tabs = [['job', '1 Job &amp; site'], ['est', '2 Estimate'], ['quote', '3 Quote']];
  $m.html(
    '<div class="hw-head">' +
      '<div><div class="hw-crumb"><a href="#home">Jobs</a> › ' + hwEsc(job[HW.f.jobRef]) + '</div>' +
      '<h1>' + hwEsc(job[HW.f.jobTitle]) + '</h1>' +
      '<div class="hw-subline">' + hwEsc([job[HW.f.jobType], hwConn(job, HW.f.client)].filter(Boolean).join(' · ')) + '</div></div>' +
      '<div class="hw-head-r">' +
        (HW2.tab === 'est' ? '<div class="hw-costhead"><div class="hw-lbl-sm">Cost total (ex VAT, before margin)</div><div class="hw-big">' + hwMoney(n.cost) + '</div></div>'
          : '<span class="hw-pill">Status: ' + hwEsc(job[HW.f.status]) + '</span><button type="button" class="hw-go" data-tab="est">Build estimate →</button>') +
      '</div>' +
    '</div>' +
    '<div class="hw-tabs" role="tablist">' + tabs.map(function (t) {
      return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (HW2.tab === t[0]) + '">' + t[1] + '</button>';
    }).join('') + '</div>' +
    '<div class="hw-pane">' + (HW2.tab === 'est' ? hw2Estimate(n) : HW2.tab === 'quote' ? hw2Quote(n) : hw2JobSite(n)) + '</div>');
}
function hw2JobSite(n) {
  var j = n.job, addr = hwRaw(j, HW.f.addr);
  var addrTxt = hwAddr(j);
  function cell(l, v) { return '<div><div class="hw-lbl-sm">' + l + '</div>' + hwEsc(v) + '</div>'; }
  var rows = n.reqs.map(function (r) {
    var st = r[HW.f.reqStatus];
    var cls = { 'Priced': 'ok', 'Partly Priced': 'part', 'Not Priced': 'bad', 'Excluded': 'muted' }[st] || '';
    return '<tr><td>' + hwEsc(r[HW.f.req]) + '</td><td><select class="hw-st ' + cls + '" data-id="' + r.id + '" aria-label="Priced status">' +
      ['Priced', 'Partly Priced', 'Not Priced', 'Excluded'].map(function (o) { return '<option' + (o === st ? ' selected' : '') + '>' + o + '</option>'; }).join('') +
      '</select><div class="hw-note">' + hwEsc(r[HW.f.reqNote]) + '</div></td></tr>';
  }).join('');
  return '<div class="hw-two"><div class="hw-col">' +
    '<section class="hw-card"><h2>Job details</h2><div class="hw-grid2">' +
      cell('Client', hwConn(j, HW.f.client) || '-') + cell('Job type', j[HW.f.jobType]) +
      cell('Site address', addrTxt) + cell('Status', j[HW.f.status]) +
      cell('Enquiry received', hwDate(j, HW.f.enquiry)) + cell('Site visit', hwDate(j, HW.f.visit)) +
      cell('Margin', hwNum(hwRaw(j, HW.f.margin)) + '%') + cell('VAT', hwNum(hwRaw(j, HW.f.vat)) + '%') +
    '</div></section>' + hw2Notes() + hw2Files() + '</div>' +
    '<section class="hw-card"><div class="hw-cardhead"><h2>Client requirements</h2><span class="hw-warncount">' + n.notPriced.length + ' of ' + n.reqs.length + ' not priced</span></div>' +
      '<p class="hw-hint">Each line must link to an estimate line or be marked excluded.</p>' +
      '<table class="hw-table"><thead><tr><th style="width:58%">Requirement</th><th>Priced?</th></tr></thead><tbody>' + rows + '</tbody></table></section>' +
  '</div>';
}
function hw2Notes() {
  var notes = hwRows(HW.views.notes).slice().sort(function (a, b) {
    return ((b[HW.f.noteDate + '_raw'] || {}).unix_timestamp || 0) - ((a[HW.f.noteDate + '_raw'] || {}).unix_timestamp || 0);
  });
  return '<section class="hw-card"><div class="hw-cardhead"><h2>Site notes</h2>' +
    '<button type="button" class="hw-go sm" disabled title="Next step: Roy dictates on site, the note lands here">🎙 Dictate a note</button></div>' +
    (notes.length ? notes.map(function (n) {
      return '<div class="hw-notebox"><div class="hw-notemeta">' + hwEsc(hwDate(n, HW.f.noteDate)) +
        ' <span class="hw-chip ' + (n[HW.f.noteSrc] === 'Voice' ? 'prov' : 'none') + '">' + hwEsc((n[HW.f.noteSrc] || '').toUpperCase()) + '</span></div>' +
        '<div>' + hwEsc(n[HW.f.note]) + '</div></div>';
    }).join('') : '<p class="hw-hint">No notes yet.</p>') + '</section>';
}
function hw2Files() {
  var files = hwRows(HW.views.files);
  var slots = ['Architect drawings', 'Structural drawings', 'Site photos'];
  var tiles = files.map(function (f) {
    var ph = f[HW.f.photo + '_raw'], fl = f[HW.f.file + '_raw'];
    var url = (ph && (ph.thumb_url || ph.url)) || (fl && fl.url) || '';
    return '<a class="hw-tile" href="' + hwEsc((ph && ph.url) || (fl && fl.url) || '#') + '" target="_blank" rel="noopener">' +
      (ph && url ? '<img src="' + hwEsc(url) + '" alt="">' : '<span class="hw-tile-ic">PDF</span>') +
      '<span>' + hwEsc(f[HW.f.fileCap] || f[HW.f.fileType]) + '</span></a>';
  }).join('');
  var have = files.map(function (f) { return f[HW.f.fileType]; });
  var empty = slots.filter(function (s) { return !have.some(function (h) { return h && s.toLowerCase().indexOf(String(h).toLowerCase().split(' ')[0]) > -1; }); })
    .map(function (s) { return '<div class="hw-tile empty"><span class="hw-tile-ic">+</span><span>' + s + '</span></div>'; }).join('');
  return '<section class="hw-card"><h2>Drawings &amp; photos</h2><div class="hw-tiles">' + tiles + empty + '</div>' +
    '<p class="hw-hint">Waiting on the architect drawings and Roy\'s site notes.</p></section>';
}
function hw2Estimate(n) {
  var secs = Object.keys(n.totals).sort();
  var rail = secs.map(function (s) {
    return '<a href="#" class="hw-sec' + (n.totals[s] === 0 ? ' zero' : '') + '" data-sec="' + hwEsc(s.charAt(0)) + '"><span>' + hwEsc(s) + '</span><span>' + Math.round(n.totals[s]).toLocaleString('en-GB') + '</span></a>';
  }).join('');
  var checks =
    '<div><strong>' + n.notPriced.length + ' client requirements not priced</strong><br>' + hwEsc(n.notPriced.map(function (r) { return r[HW.f.req]; }).join(', ')) + '<br><a href="#" data-tab="job">Review list</a></div>' +
    (n.partly.length ? '<div><strong>' + n.partly.length + ' partly priced</strong><br>' + hwEsc(n.partly.map(function (r) { return r[HW.f.req]; }).join(', ')) + '</div>' : '') +
    '<div><strong>No allowance in ' + n.none.length + ' place' + (n.none.length === 1 ? '' : 's') + '</strong><br>' + hwEsc(n.none.join(', ')) + '</div>' +
    '<div><strong>Provisional sums ' + hwMoney(n.prov) + '</strong><br>About ' + (n.cost ? Math.round(n.prov / n.cost * 100) : 0) + '% of the cost total.</div>';

  var bySec = {};
  n.lines.forEach(function (r) { var s = hwConn(r, HW.f.section) || 'Unassigned'; (bySec[s] = bySec[s] || []).push(r); });
  var main = secs.map(function (s) {
    var lines = bySec[s].sort(function (a, b) { return hwNum(hwRaw(a, HW.f.sort)) - hwNum(hwRaw(b, HW.f.sort)); });
    var groups = {}, order = [];
    lines.forEach(function (r) { var g = r[HW.f.subHead] || ''; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(r); });
    return order.map(function (g) {
      return '<h3 class="hw-sechead" id="hw-sec-' + hwEsc(s.charAt(0)) + '">' + hwEsc(s) + (g ? ' · ' + hwEsc(g) : '') + '</h3>' +
        '<table class="hw-table hw-est-t"><thead><tr><th style="width:46%">Item</th><th style="width:8%">Unit</th><th class="r" style="width:14%">Qty</th><th class="r" style="width:15%">Rate £</th><th class="r" style="width:17%">Amount £</th></tr></thead><tbody>' +
        groups[g].map(function (r) {
          var t = r[HW.f.lineType];
          var chip = t === 'Prov Sum' ? ' <span class="hw-chip prov">PROV. SUM</span>' : t === 'No Allowance' ? ' <span class="hw-chip none">NO ALLOWANCE</span>' : '';
          return '<tr' + (t === 'No Allowance' ? ' class="warn"' : '') + '><td>' + hwEsc(r[HW.f.lineDesc]) + chip + '</td><td>' + hwEsc(r[HW.f.unit]) + '</td>' +
            '<td class="r"><input class="hw-in" data-id="' + r.id + '" data-f="' + HW.f.qty + '" value="' + hwNum(hwRaw(r, HW.f.qty)) + '" aria-label="Quantity" inputmode="decimal"></td>' +
            '<td class="r"><input class="hw-in w" data-id="' + r.id + '" data-f="' + HW.f.rate + '" value="' + hwNum(hwRaw(r, HW.f.rate)).toFixed(2) + '" aria-label="Rate" inputmode="decimal"></td>' +
            '<td class="r">' + hwMoney(hwNum(hwRaw(r, HW.f.amount))).slice(1) + '</td></tr>';
        }).join('') + '</tbody></table>';
    }).join('');
  }).join('');
  return '<div class="hw-est"><div class="hw-rail"><div class="hw-card hw-secs">' + rail + '</div>' +
    '<aside class="hw-card hw-checks"><h2>Checks before quoting</h2>' + checks + '</aside></div>' +
    '<div class="hw-estmain">' + main + '<div class="hw-grand"><span>Estimate cost total (ex VAT, before margin)</span><strong>' + hwMoney(n.cost) + '</strong></div></div></div>';
}
function hw2Quote(n) {
  var f = 1 + n.margin / 100, sub = 0;
  var rows = Object.keys(n.totals).sort().map(function (s) {
    var v = Math.round(n.totals[s] * f * 100) / 100; sub += v;
    return '<tr><td>' + hwEsc(s.charAt(0)) + '</td><td>' + hwEsc(s.slice(2)) + '</td><td class="r">' + (v ? hwMoney(v).slice(1) : '<span class="hw-lbl-sm">Excluded</span>') + '</td></tr>';
  }).join('');
  sub = Math.round(sub * 100) / 100;
  var vat = Math.round(sub * n.vat) / 100, j = n.job, client = hwConn(j, HW.f.client);
  var notIncl = n.none.concat(n.excluded.map(function (r) { return r[HW.f.req]; }));
  return '<div class="hw-quote">' +
    '<div class="hw-qside"><section class="hw-card"><h2>Pricing</h2>' +
      '<div class="hw-kv"><span>Cost total</span><strong>' + hwMoney(n.cost) + '</strong></div>' +
      '<div class="hw-kv"><span>Margin %</span><strong>' + n.margin + '</strong></div>' +
      '<div class="hw-kv"><span>VAT %</span><strong>' + n.vat + '</strong></div>' +
      '<p class="hw-hint">Example only. How Roy gets from cost to quote is still to confirm.</p></section>' +
      '<button type="button" class="hw-go" onclick="window.print()">Download PDF</button>' +
      '<button type="button" class="hw-ghost" disabled title="Next step">Send to Xero as quote</button></div>' +
    '<article class="hw-doc">' +
      '<div class="hw-doc-head"><img src="' + HW_BASE + 'logo.png" alt="Holmwood Construction"><div class="hw-doc-co">' + hwEsc(HW.company.name) + '<br>' + hwEsc(HW.company.address) + '<br>' + hwEsc(HW.company.contact) + '</div></div>' +
      '<div class="hw-doc-meta"><div><div class="hw-doc-h">Estimate</div>' + hwEsc(j[HW.f.jobTitle]) + '</div>' +
        '<div>' + (client ? '<span class="hw-lbl-sm">For</span> ' + hwEsc(client) + '<br>' : '') + '<span class="hw-lbl-sm">Site</span> ' + hwEsc(hwAddr(j)) + '<br><span class="hw-lbl-sm">Ref</span> ' + hwEsc(j[HW.f.jobRef]) + '</div></div>' +
      '<table class="hw-doc-t"><thead><tr><th style="width:12%">Ref</th><th>Section</th><th class="r" style="width:28%">Amount £</th></tr></thead><tbody>' + rows + '</tbody>' +
        '<tfoot><tr><td></td><td class="r">Subtotal</td><td class="r">' + hwMoney(sub).slice(1) + '</td></tr><tr><td></td><td class="r">VAT ' + n.vat + '%</td><td class="r">' + hwMoney(vat).slice(1) + '</td></tr>' +
        '<tr class="tot"><td></td><td class="r">Total</td><td class="r">' + hwMoney(sub + vat) + '</td></tr></tfoot></table>' +
      '<div class="hw-doc-notes"><strong>Provisional sums included:</strong> ' + hwMoney(n.prov) + ' (before margin).<br><strong>Not included:</strong> ' + hwEsc(notIncl.join(', ')) + '.</div>' +
    '</article></div>';
}
// events (bound once)
$(document).on('click', '#hw-mount [data-tab]', function (e) { e.preventDefault(); HW2.tab = $(this).data('tab'); hw2Render(); window.scrollTo(0, 0); });
$(document).on('click', '#hw-mount .hw-sec', function (e) {
  e.preventDefault(); var el = document.getElementById('hw-sec-' + $(this).data('sec')); if (el) { el.scrollIntoView({ behavior: 'smooth' }); }
});
$(document).on('change', '#hw-mount .hw-in', function () {
  var $i = $(this), data = {}; data[$i.data('f')] = hwNum($i.val());
  $i.addClass('saving');
  hwSave(HW.scenes.job, HW.views.est, $i.data('id'), data)
    .then(function (res) { hwApply(HW.views.est, res); })
    .then(function () { hw2Render(); })
    .fail(function (x) { $i.removeClass('saving').addClass('err'); alertless('Save failed: ' + (x && x.status)); });
});
$(document).on('change', '#hw-mount .hw-st', function () {
  var $s = $(this), data = {}; data[HW.f.reqStatus] = $s.val();
  hwSave(HW.scenes.job, HW.views.req, $s.data('id'), data)
    .then(function (res) { hwApply(HW.views.req, res); })
    .then(function () { hw2Render(); })
    .fail(function (x) { $s.addClass('err'); alertless('Save failed: ' + (x && x.status)); });
});
function alertless(msg) { console.warn('[HW]', msg); var $b = $('#hw-bar'); if (!$b.length) { $b = $('<div id="hw-bar" role="alert"></div>').appendTo('body'); } $b.text(msg).show(); setTimeout(function () { $b.fadeOut(); }, 4000); }
// === END HW BLOCK 2 ==========================================================

// === START HW BLOCK 3 — Jobs list (scene_1) ===================================
// HW BLOCK 3 — v1.0 (2026-12-23): jobs table drawn from the hidden view_3.
function hw3Render() {
  var rows = hwRows(HW.views.jobs);
  var $m = hwMount(HW.scenes.jobs);
  $m.html('<div class="hw-head"><div><h1>Jobs</h1><div class="hw-subline">' + rows.length + ' job' + (rows.length === 1 ? '' : 's') + '</div></div></div>' +
    '<section class="hw-card"><table class="hw-table"><thead><tr><th>Ref</th><th>Job</th><th>Type</th><th>Status</th><th></th></tr></thead><tbody>' +
    rows.map(function (r) {
      return '<tr><td>' + hwEsc(r[HW.f.jobRef]) + '</td><td>' + hwEsc(r[HW.f.jobTitle]) + '</td><td>' + hwEsc(r[HW.f.jobType]) + '</td><td><span class="hw-pill">' + hwEsc(r[HW.f.status]) + '</span></td>' +
        '<td class="r"><a class="hw-go sm" href="#home/job-details/' + r.id + '">Open →</a></td></tr>';
    }).join('') + '</tbody></table></section>');
}
// === END HW BLOCK 3 ==========================================================

// === START HW BLOCK 4 — Rate library (scene_5) ================================
// HW BLOCK 4 — v1.0 (2026-12-23): rate items by section from the hidden view_8;
//   Rate is an input saved through the view-based API (view_8).
function hw4Render() {
  var rows = hwRows(HW.views.rates), bySec = {}, order = [];
  rows.forEach(function (r) { var s = hwConn(r, HW.f.itemSection) || 'Unassigned'; if (!bySec[s]) { bySec[s] = []; order.push(s); } bySec[s].push(r); });
  order.sort();
  var $m = hwMount(HW.scenes.rates);
  $m.html('<div class="hw-head"><div><h1>Rate library</h1><div class="hw-subline">' + rows.length + ' standard items · seeded from the BAS schedule for 10 Paddock Wood</div></div></div>' +
    '<div class="hw-banner"><div><strong>Import your 130 priced jobs</strong><br>Upload the spreadsheets and each rate gets a history: lowest, highest and latest price used.</div></div>' +
    order.map(function (s) {
      return '<h3 class="hw-sechead">' + hwEsc(s) + '</h3><table class="hw-table"><thead><tr><th style="width:9%">Code</th><th style="width:51%">Item</th><th style="width:8%">Unit</th><th class="r" style="width:16%">Rate £</th><th style="width:16%">Type</th></tr></thead><tbody>' +
        bySec[s].map(function (r) {
          return '<tr><td>' + hwEsc(r[HW.f.itemCode]) + '</td><td>' + hwEsc(r[HW.f.itemDesc]) + '</td><td>' + hwEsc(r[HW.f.itemUnit]) + '</td>' +
            '<td class="r"><input class="hw-rin w" data-id="' + r.id + '" value="' + hwNum(hwRaw(r, HW.f.itemRate)).toFixed(2) + '" aria-label="Rate" inputmode="decimal"></td><td>' + hwEsc(r[HW.f.itemType]) + '</td></tr>';
        }).join('') + '</tbody></table>';
    }).join(''));
}
$(document).on('change', '#hw-mount .hw-rin', function () {
  var $i = $(this), data = {}; data[HW.f.itemRate] = hwNum($i.val());
  hwSave(HW.scenes.rates, HW.views.rates, $i.data('id'), data)
    .then(function (res) { hwApply(HW.views.rates, res); })
    .then(function () { hw4Render(); })
    .fail(function (x) { $i.addClass('err'); alertless('Save failed: ' + (x && x.status)); });
});
// === END HW BLOCK 4 ==========================================================

// === START HW BLOCK 5 — Wiring (every page) ===================================
// HW BLOCK 5 — v1.1 (2026-12-23): job page waits until all 5 source grids have
//   rendered ('Loading job…' until then).
// HW BLOCK 5 — v1.0 (2026-12-23): draws the right block for the scene on
//   scene render, after the source grids render, and once on load (this file
//   can arrive after Knack has drawn the page).
// a page is drawn only once every source grid on it has rendered, so it is
// never drawn from half-loaded data (no £0.00 flash on the way in)
var HW_READY = {};
function hwReady(keys) { return keys.every(function (k) { return HW_READY[k]; }); }
function hwDraw() {
  hwShell();
  var sc = hwScene();
  if (sc === HW.scenes.job && !hwReady([HW.views.job, HW.views.est, HW.views.req, HW.views.notes, HW.views.files])) {
    hwMount(HW.scenes.job).html('<p class="hw-hint" style="padding:40px 0">Loading job…</p>'); return;
  }
  if (sc === HW.scenes.job) { hw2Render(); }
  else if (sc === HW.scenes.jobs && Knack.views[HW.views.jobs]) { hw3Render(); }
  else if (sc === HW.scenes.rates && Knack.views[HW.views.rates]) { hw4Render(); }
}
$(document).on('knack-scene-render.any', function () { HW2.tab = HW2.tab || 'job'; setTimeout(hwDraw, 60); });
$(document).on('knack-view-render.any', function (e, view) { if (view && view.key) { HW_READY[view.key] = true; } setTimeout(hwDraw, 60); });
$(document).on('knack-scene-render.any', function (e, scene) { (scene && scene.views || []).forEach(function (v) { if (Knack.views[v.key] && $('#' + v.key).length) { HW_READY[v.key] = true; } }); });
// a new page starts not-ready (its grids are new objects)
$(window).on('hashchange', function () { HW_READY = {}; });
// file can arrive after Knack drew the page: anything already on screen is ready
$('.kn-view[id^="view_"]').each(function () { if (Knack.views[this.id]) { HW_READY[this.id] = true; } });
setTimeout(hwDraw, 200);
console.log('[HW] knack.js', HW_VERSION);
// === END HW BLOCK 5 ==========================================================
