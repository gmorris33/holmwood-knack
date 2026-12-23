/* =========================================================
   HOLMWOOD ESTIMATING - Knack custom JavaScript
   Loaded from GitHub (gmorris33/holmwood-knack) by the loader
   in the Knack JavaScript box. Edit here, not in Knack.
   ========================================================= */

/* ---- HW-JS-01: version check | v1.3 | 2026-12-23 ---- */
var HW_VERSION = 'v1.3 (2026-12-23)';
console.log('[HW] knack.js loaded', HW_VERSION);
var HW_BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/knack\.js.*$/, '') : '';

/* ---- HW-JS-02: config (view and field keys) | v1.1 ---- */
var HW = {
  jobsScene: 'scene_1',
  jobScene: 'scene_4',
  rateScene: 'scene_5',
  jobView: 'view_5',      // Job details
  estView: 'view_6',      // Estimate Lines grid
  reqView: 'view_7',      // Client Requirements grid
  f: {
    jobRef: 'field_57', jobTitle: 'field_58', jobType: 'field_60', status: 'field_61',
    margin: 'field_64', vat: 'field_65', client: 'field_117',
    lineDesc: 'field_93', qty: 'field_96', rate: 'field_97', lineType: 'field_98', sort: 'field_99',
    section: 'field_121', amount: 'field_125',
    req: 'field_106', reqStatus: 'field_108'
  },
  company: {
    name: 'Holmwood Construction Ltd',
    address: '49 Kingsbury Gardens, Dunstable LU5 4PX',
    contact: '01727 227535 · hertfordshirebuilder.com'
  }
};

/* ---- HW-JS-03: helpers | v1.1 ---- */
function hwMoney(n) {
  return '£' + (Math.round(n * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function hwNum(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
function hwRaw(rec, key) { return rec[key + '_raw'] !== undefined ? rec[key + '_raw'] : rec[key]; }
function hwRecords(viewKey) {
  var v = Knack.views[viewKey];
  if (!v || !v.model || !v.model.data) { return []; }
  return v.model.data.toJSON ? v.model.data.toJSON() : v.model.data;
}
function hwJob() {
  var v = Knack.views[HW.jobView];
  return (v && v.model && v.model.toJSON) ? v.model.toJSON() : {};
}
function hwSectionName(rec) {
  var raw = rec[HW.f.section + '_raw'];
  return (raw && raw[0] && raw[0].identifier) ? raw[0].identifier : 'Unassigned';
}
function hwEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function hwScene() { return (Knack.router && Knack.router.current_scene_key) || ''; }

/* ---- HW-JS-04: estimate grid - section groups + subtotals + chips | v1.2 ---- */
function hwSectionTotals(recs) {
  var totals = {};
  recs.forEach(function (r) { var s = hwSectionName(r); totals[s] = (totals[s] || 0) + hwNum(hwRaw(r, HW.f.amount)); });
  return totals;
}
function hwDecorateEstimate() {
  var recs = hwRecords(HW.estView);
  var $tbody = $('#' + HW.estView + ' table.kn-table-table tbody');
  if (!$tbody.length || !recs.length) { return; }
  $tbody.find('tr.hw-group, tr.hw-subtotal, tr.hw-grand').remove();

  var byId = {};
  recs.forEach(function (r) { byId[r.id] = r; });
  var totals = hwSectionTotals(recs);
  var cols = $tbody.find('tr[id]:first td').length || 9;

  var rows = $tbody.find('tr[id]').get().filter(function (tr) { return byId[tr.id]; });
  rows.sort(function (a, b) {
    var ra = byId[a.id], rb = byId[b.id], sa = hwSectionName(ra), sb = hwSectionName(rb);
    if (sa !== sb) { return sa < sb ? -1 : 1; }
    return hwNum(hwRaw(ra, HW.f.sort)) - hwNum(hwRaw(rb, HW.f.sort));
  });
  rows.forEach(function (tr) { $tbody.append(tr); });

  var current = null, $lastRow = null;
  rows.forEach(function (tr) {
    var r = byId[tr.id], s = hwSectionName(r), $tr = $(tr);
    if (s !== current) {
      if ($lastRow) { $lastRow.after(hwSubtotalRow(current, totals[current], cols)); }
      $tr.before('<tr class="hw-group" id="hw-sec-' + hwEsc(s.charAt(0)) + '"><td colspan="' + cols + '">' + hwEsc(s) + '</td></tr>');
      current = s;
    }
    var t = r[HW.f.lineType], $cell = $tr.find('td.' + HW.f.lineType);
    if (t === 'Prov Sum') { $cell.html('<span class="hw-chip hw-chip-prov">PROV SUM</span>'); }
    if (t === 'No Allowance') { $cell.html('<span class="hw-chip hw-chip-none">NO ALLOWANCE</span>'); $tr.addClass('hw-row-warn'); }
    $lastRow = $tr;
  });
  if ($lastRow) { $lastRow.after(hwSubtotalRow(current, totals[current], cols)); }

  $tbody.find('tr.kn-table-totals').hide();
  var grand = 0; Object.keys(totals).forEach(function (k) { grand += totals[k]; });
  $tbody.append('<tr class="hw-grand"><td colspan="' + (cols - 1) + '">Estimate cost total (ex VAT, before margin)</td><td>' + hwMoney(grand) + '</td></tr>');
}
function hwSubtotalRow(section, total, cols) {
  return '<tr class="hw-subtotal"><td colspan="' + (cols - 1) + '">' + hwEsc(section) + ' subtotal</td><td>' + hwMoney(total) + '</td></tr>';
}

/* ---- HW-JS-05: requirements grid - status colours | v1.0 ---- */
function hwDecorateRequirements() {
  $('#' + HW.reqView + ' td.' + HW.f.reqStatus).each(function () {
    var t = $.trim($(this).text());
    var cls = { 'Priced': 'hw-ok', 'Partly Priced': 'hw-part', 'Not Priced': 'hw-bad', 'Excluded': 'hw-muted' }[t];
    if (cls) { $(this).find('span').first().addClass('hw-status ' + cls); }
  });
}

/* ---- HW-JS-06: numbers used by the panels | v1.1 ---- */
function hwNumbers() {
  var lines = hwRecords(HW.estView), reqs = hwRecords(HW.reqView), job = hwJob();
  var cost = 0, prov = 0, provN = 0, none = [];
  lines.forEach(function (r) {
    var amt = hwNum(hwRaw(r, HW.f.amount));
    cost += amt;
    if (r[HW.f.lineType] === 'Prov Sum') { prov += amt; provN++; }
    if (r[HW.f.lineType] === 'No Allowance') { none.push(r[HW.f.lineDesc]); }
  });
  var margin = hwNum(hwRaw(job, HW.f.margin)), vat = hwNum(hwRaw(job, HW.f.vat));
  var mAmt = Math.round(cost * margin) / 100, exVat = cost + mAmt, vAmt = Math.round(exVat * vat) / 100;
  return {
    lines: lines, reqs: reqs, job: job, totals: hwSectionTotals(lines),
    cost: cost, prov: prov, provN: provN, none: none,
    margin: margin, vat: vat, mAmt: mAmt, exVat: exVat, vAmt: vAmt, total: exVat + vAmt,
    notPriced: reqs.filter(function (r) { return r[HW.f.reqStatus] === 'Not Priced'; }),
    partly: reqs.filter(function (r) { return r[HW.f.reqStatus] === 'Partly Priced'; }),
    excluded: reqs.filter(function (r) { return r[HW.f.reqStatus] === 'Excluded'; })
  };
}

/* ---- HW-JS-08: sidebar (all pages) | v1.0 ---- */
function hwSidebar() {
  if (!$('#hw-side').length) {
    $('body').addClass('hw-has-side').append(
      '<aside id="hw-side" aria-label="Main">' +
        '<div class="hw-brand"><div class="hw-logo"><img src="' + HW_BASE + 'logo.png" alt="Holmwood Construction"></div><div class="hw-sub">Estimating</div></div>' +
        '<a href="#home" data-scenes="scene_1,scene_4,scene_3">Jobs</a>' +
        '<a href="#rate-library" data-scenes="scene_5">Rate library</a>' +
      '</aside>');
  }
  var sc = hwScene();
  $('#hw-side a').each(function () {
    $(this).toggleClass('is-active', String($(this).data('scenes') || '').split(',').indexOf(sc) > -1);
  });
}

/* ---- HW-JS-09: job page - header, tabs, panes | v1.0 ---- */
function hwJobLayout() {
  var $scene = $('#' + HW.jobView).closest('.kn-scene');
  if (!$scene.length) { return; }
  var job = hwJob();

  if (!$('#hw-job').length) {
    $scene.prepend(
      '<div id="hw-job">' +
        '<div class="hw-head">' +
          '<div><div class="hw-crumb"><a href="#home">Jobs</a> › <span id="hw-ref"></span></div>' +
          '<h1 id="hw-title"></h1><div class="hw-subline" id="hw-subline"></div></div>' +
          '<div class="hw-head-right"><span class="hw-pill" id="hw-status"></span>' +
          '<button type="button" class="hw-btn" data-tab="est">Build estimate →</button></div>' +
        '</div>' +
        '<div class="hw-tabs" role="tablist">' +
          '<button type="button" role="tab" data-tab="job">1 Job &amp; site</button>' +
          '<button type="button" role="tab" data-tab="est">2 Estimate</button>' +
          '<button type="button" role="tab" data-tab="quote">3 Quote</button>' +
        '</div>' +
        '<div class="hw-pane" data-pane="job"><div class="hw-two"><div class="hw-col" id="hw-job-left"></div><div class="hw-col" id="hw-job-right"></div></div></div>' +
        '<div class="hw-pane" data-pane="est"><div class="hw-est"><div class="hw-rail" id="hw-rail"></div><div class="hw-col" id="hw-est-main"></div></div></div>' +
        '<div class="hw-pane" data-pane="quote"><div class="hw-quote-wrap" id="hw-quote"></div></div>' +
      '</div>');
    $('#' + HW.jobView).appendTo('#hw-job-left');
    $('#' + HW.reqView).appendTo('#hw-job-right');
    $('#' + HW.estView).appendTo('#hw-est-main');
    $scene.find('.kn-view').filter(function () { return !$(this).closest('#hw-job').length; }).appendTo('#hw-job-left');
    $('#hw-job').on('click', '[data-tab]', function () { hwShowTab($(this).data('tab')); });
    var saved = null;
    try { saved = sessionStorage.getItem('hw-tab'); } catch (e) { saved = null; }
    hwShowTab(saved || 'job');
  }

  $('#hw-ref').text(job[HW.f.jobRef] || '');
  $('#hw-title').text(job[HW.f.jobTitle] || '');
  var client = hwRaw(job, HW.f.client);
  var clientName = (client && client[0] && client[0].identifier) ? client[0].identifier : '';
  $('#hw-subline').text([job[HW.f.jobType], clientName].filter(Boolean).join(' · '));
  $('#hw-status').text('Status: ' + (job[HW.f.status] || ''));
}
function hwShowTab(tab) {
  try { sessionStorage.setItem('hw-tab', tab); } catch (e) { /* ignore */ }
  $('#hw-job .hw-tabs [data-tab]').each(function () { $(this).attr('aria-selected', $(this).data('tab') === tab ? 'true' : 'false'); });
  $('#hw-job .hw-pane').each(function () { $(this).toggle($(this).data('pane') === tab); });
}

/* ---- HW-JS-10: requirements count + estimate rail | v1.0 ---- */
function hwRail(n) {
  $('#' + HW.reqView + ' .view-header .hw-count').remove();
  $('#' + HW.reqView + ' .view-header h2').append(' <span class="hw-count">' + n.notPriced.length + ' of ' + n.reqs.length + ' not priced</span>');

  var secs = Object.keys(n.totals).sort().map(function (s) {
    var zero = n.totals[s] === 0;
    return '<a href="#" class="hw-sec' + (zero ? ' hw-zero' : '') + '" data-sec="' + hwEsc(s.charAt(0)) + '"><span>' + hwEsc(s) + '</span><span>' + Math.round(n.totals[s]).toLocaleString('en-GB') + '</span></a>';
  }).join('');

  $('#hw-rail').html(
    '<div class="hw-card hw-costbox"><div class="hw-muted-sm">Cost total (ex VAT, before margin)</div><div class="hw-big">' + hwMoney(n.cost) + '</div></div>' +
    '<div class="hw-card hw-secs">' + secs + '</div>' +
    '<div class="hw-card hw-checks"><h2>Checks before quoting</h2>' +
      '<div class="hw-check"><strong>' + n.notPriced.length + ' client requirements not priced</strong><br>' + hwEsc(n.notPriced.map(function (r) { return r[HW.f.req]; }).join(', ')) + '</div>' +
      (n.partly.length ? '<div class="hw-check"><strong>' + n.partly.length + ' partly priced</strong><br>' + hwEsc(n.partly.map(function (r) { return r[HW.f.req]; }).join(', ')) + '</div>' : '') +
      '<div class="hw-check"><strong>No allowance in ' + n.none.length + ' place' + (n.none.length === 1 ? '' : 's') + '</strong><br>' + hwEsc(n.none.join(', ')) + '</div>' +
      '<div class="hw-check"><strong>Provisional sums ' + hwMoney(n.prov) + '</strong><br>About ' + (n.cost ? Math.round(n.prov / n.cost * 100) : 0) + '% of the cost total.</div>' +
    '</div>');
  $('#hw-rail .hw-sec').off('click').on('click', function (e) {
    e.preventDefault();
    var el = document.getElementById('hw-sec-' + $(this).data('sec'));
    if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
}

/* ---- HW-JS-11: quote tab - branded estimate | v1.0 ---- */
function hwQuote(n) {
  var f = 1 + n.margin / 100, sub = 0;
  var rows = Object.keys(n.totals).sort().map(function (s) {
    var v = Math.round(n.totals[s] * f * 100) / 100; sub += v;
    return '<tr><td>' + hwEsc(s.charAt(0)) + '</td><td>' + hwEsc(s.slice(2)) + '</td><td class="hw-r">' + (v ? hwMoney(v).slice(1) : '<span class="hw-muted-sm">Excluded</span>') + '</td></tr>';
  }).join('');
  sub = Math.round(sub * 100) / 100;
  var vat = Math.round(sub * n.vat) / 100;
  var notIncl = n.none.concat(n.excluded.map(function (r) { return r[HW.f.req]; }));
  var job = n.job, client = hwRaw(job, HW.f.client);
  var clientName = (client && client[0] && client[0].identifier) ? client[0].identifier : '';

  $('#hw-quote').html(
    '<div class="hw-quote-side hw-card"><h2>Pricing</h2>' +
      '<div class="hw-row"><span>Cost total</span><strong>' + hwMoney(n.cost) + '</strong></div>' +
      '<div class="hw-row"><span>Margin ' + n.margin + '%</span><strong>' + hwMoney(n.mAmt) + '</strong></div>' +
      '<div class="hw-row"><span>VAT ' + n.vat + '%</span><strong>' + hwMoney(vat) + '</strong></div>' +
      '<p class="hw-muted-sm">Margin and VAT % are set on the job record.</p>' +
    '</div>' +
    '<article class="hw-doc">' +
      '<div class="hw-doc-head"><img src="' + HW_BASE + 'logo.png" alt="Holmwood Construction">' +
        '<div class="hw-doc-co">' + hwEsc(HW.company.name) + '<br>' + hwEsc(HW.company.address) + '<br>' + hwEsc(HW.company.contact) + '</div></div>' +
      '<div class="hw-doc-meta"><div><div class="hw-doc-h">Estimate</div><div>' + hwEsc(job[HW.f.jobTitle] || '') + '</div></div>' +
        '<div>' + (clientName ? '<span class="hw-muted-sm">For</span> ' + hwEsc(clientName) + '<br>' : '') + '<span class="hw-muted-sm">Ref</span> ' + hwEsc(job[HW.f.jobRef] || '') + '</div></div>' +
      '<table class="hw-doc-table"><thead><tr><th>Ref</th><th>Section</th><th class="hw-r">Amount £</th></tr></thead><tbody>' + rows + '</tbody>' +
        '<tfoot><tr><td></td><td class="hw-r">Subtotal</td><td class="hw-r">' + hwMoney(sub).slice(1) + '</td></tr>' +
        '<tr><td></td><td class="hw-r">VAT ' + n.vat + '%</td><td class="hw-r">' + hwMoney(vat).slice(1) + '</td></tr>' +
        '<tr class="hw-doc-total"><td></td><td class="hw-r">Total</td><td class="hw-r">' + hwMoney(sub + vat) + '</td></tr></tfoot></table>' +
      '<div class="hw-doc-notes"><strong>Provisional sums included:</strong> ' + hwMoney(n.prov) + ' (before margin).<br>' +
        '<strong>Not included:</strong> ' + hwEsc(notIncl.join(', ')) + '.</div>' +
    '</article>');
}

/* ---- HW-JS-07: wiring | v1.2 ---- */
function hwRefresh() {
  hwSidebar();
  if (hwScene() !== HW.jobScene || !$('#' + HW.estView).length) { return; }
  hwJobLayout();
  hwDecorateEstimate();
  hwDecorateRequirements();
  var n = hwNumbers();
  if (n.lines.length) { hwRail(n); hwQuote(n); }
}
$(document).on('knack-view-render.' + HW.estView + ' knack-view-render.' + HW.reqView + ' knack-view-render.' + HW.jobView, function () {
  setTimeout(hwRefresh, 50);
});
$(document).on('knack-cell-update.' + HW.estView + ' knack-cell-update.' + HW.reqView, function () {
  setTimeout(hwRefresh, 300);
});
$(document).on('knack-scene-render.any', function () { setTimeout(hwRefresh, 100); });
// this file loads after Knack may already have rendered the page, so run once now too
setTimeout(hwRefresh, 200);
