/* =========================================================
   HOLMWOOD ESTIMATING - Knack custom JavaScript
   Loaded from GitHub (gmorris33/holmwood-knack) by the loader
   in the Knack JavaScript box. Edit here, not in Knack.
   ========================================================= */

/* ---- HW-JS-01: version check | v1.2 | 2026-12-23 ---- */
var HW_VERSION = 'v1.2 (2026-12-23)';
console.log('[HW] knack.js loaded', HW_VERSION);

/* ---- HW-JS-02: config (view and field keys) | v1.0 ---- */
var HW = {
  jobScene: 'scene_4',
  jobView: 'view_5',      // Job details
  estView: 'view_6',      // Estimate Lines grid
  reqView: 'view_7',      // Client Requirements grid
  f: {
    margin: 'field_64', vat: 'field_65',
    lineDesc: 'field_93', qty: 'field_96', rate: 'field_97', lineType: 'field_98',
    section: 'field_121', amount: 'field_125',
    reqStatus: 'field_108'
  }
};

/* ---- HW-JS-03: helpers | v1.0 ---- */
function hwMoney(n) {
  return '£' + (Math.round(n * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function hwNum(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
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

/* ---- HW-JS-04: estimate grid - section groups + subtotals + chips | v1.2 ---- */
function hwDecorateEstimate() {
  var recs = hwRecords(HW.estView);
  var $tbody = $('#' + HW.estView + ' table.kn-table-table tbody');
  if (!$tbody.length || !recs.length) { return; }
  $tbody.find('tr.hw-group, tr.hw-subtotal, tr.hw-grand').remove();

  var byId = {}, totals = {};
  recs.forEach(function (r) {
    byId[r.id] = r;
    var s = hwSectionName(r);
    totals[s] = (totals[s] || 0) + hwNum(r[HW.f.amount + '_raw']);
  });
  var cols = $tbody.find('tr:first td').length || 9;
  var current = null, $lastRow = null;

  // v1.1: order rows by section, then Sort Order (field_99)
  var rows = $tbody.find('tr[id]').get().filter(function (tr) { return byId[tr.id]; });
  rows.sort(function (a, b) {
    var ra = byId[a.id], rb = byId[b.id];
    var sa = hwSectionName(ra), sb = hwSectionName(rb);
    if (sa !== sb) { return sa < sb ? -1 : 1; }
    return hwNum(ra.field_99_raw !== undefined ? ra.field_99_raw : ra.field_99) - hwNum(rb.field_99_raw !== undefined ? rb.field_99_raw : rb.field_99);
  });
  rows.forEach(function (tr) { $tbody.append(tr); });

  $tbody.find('tr[id]').each(function () {
    var r = byId[this.id];
    if (!r) { return; }
    var s = hwSectionName(r);
    if (s !== current) {
      if ($lastRow && current) { $lastRow.after(hwSubtotalRow(current, totals[current], cols)); }
      $(this).before('<tr class="hw-group"><td colspan="' + cols + '">' + hwEsc(s) + '</td></tr>');
      current = s;
    }
    var t = r[HW.f.lineType];
    var $cell = $(this).find('td.' + HW.f.lineType);
    if (t === 'Prov Sum') { $cell.html('<span class="hw-chip hw-chip-prov">PROV SUM</span>'); }
    if (t === 'No Allowance') { $cell.html('<span class="hw-chip hw-chip-none">NO ALLOWANCE</span>'); $(this).addClass('hw-row-warn'); }
    $lastRow = $(this);
  });
  if ($lastRow && current) { $lastRow.after(hwSubtotalRow(current, totals[current], cols)); }

  // v1.2: hide Knack's own summary row (it sums every number column) and add one grand total
  $tbody.find('tr.kn-table-totals').hide();
  $tbody.find('tr.hw-grand').remove();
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

/* ---- HW-JS-06: pricing + checks panel | v1.0 ---- */
function hwRenderPanel() {
  var lines = hwRecords(HW.estView), reqs = hwRecords(HW.reqView), job = hwJob();
  if (!lines.length) { return; }
  var cost = 0, prov = 0, provN = 0, none = [], zero = [];
  lines.forEach(function (r) {
    var amt = hwNum(r[HW.f.amount + '_raw']);
    cost += amt;
    if (r[HW.f.lineType] === 'Prov Sum') { prov += amt; provN++; }
    if (r[HW.f.lineType] === 'No Allowance') { none.push(r[HW.f.lineDesc]); }
  });
  var margin = hwNum(job[HW.f.margin + '_raw'] !== undefined ? job[HW.f.margin + '_raw'] : job[HW.f.margin]);
  var vat = hwNum(job[HW.f.vat + '_raw'] !== undefined ? job[HW.f.vat + '_raw'] : job[HW.f.vat]);
  var mAmt = Math.round(cost * margin) / 100, exVat = cost + mAmt;
  var vAmt = Math.round(exVat * vat) / 100, total = exVat + vAmt;

  var notPriced = reqs.filter(function (r) { return r[HW.f.reqStatus] === 'Not Priced'; });
  var partly = reqs.filter(function (r) { return r[HW.f.reqStatus] === 'Partly Priced'; });

  var html =
    '<div id="hw-panel" class="hw-panel">' +
      '<div class="hw-card hw-pricing">' +
        '<h2>Pricing</h2>' +
        '<div class="hw-row"><span>Cost total</span><strong>' + hwMoney(cost) + '</strong></div>' +
        '<div class="hw-row"><span>Margin ' + margin + '%</span><strong>' + hwMoney(mAmt) + '</strong></div>' +
        '<div class="hw-row"><span>Quote ex VAT</span><strong>' + hwMoney(exVat) + '</strong></div>' +
        '<div class="hw-row"><span>VAT ' + vat + '%</span><strong>' + hwMoney(vAmt) + '</strong></div>' +
        '<div class="hw-row hw-total"><span>Quote total</span><strong>' + hwMoney(total) + '</strong></div>' +
      '</div>' +
      '<div class="hw-card hw-checks">' +
        '<h2>Checks before quoting</h2>' +
        '<div class="hw-check"><strong>' + notPriced.length + ' client requirements not priced</strong><br>' +
          hwEsc(notPriced.map(function (r) { return r.field_106; }).join(', ')) + '</div>' +
        (partly.length ? '<div class="hw-check"><strong>' + partly.length + ' partly priced</strong><br>' +
          hwEsc(partly.map(function (r) { return r.field_106; }).join(', ')) + '</div>' : '') +
        '<div class="hw-check"><strong>No allowance: ' + none.length + ' line' + (none.length === 1 ? '' : 's') + '</strong><br>' +
          hwEsc(none.join(', ')) + '</div>' +
        '<div class="hw-check"><strong>Provisional sums ' + hwMoney(prov) + '</strong><br>' +
          provN + ' prov sum lines, ' + (cost ? Math.round(prov / cost * 100) : 0) + '% of cost total</div>' +
      '</div>' +
    '</div>';

  $('#hw-panel').remove();
  $('#' + HW.estView).before(html);
}

/* ---- HW-JS-07: wiring | v1.1 ---- */
function hwRefresh() {
  hwDecorateEstimate();
  hwDecorateRequirements();
  hwRenderPanel();
}
$(document).on('knack-view-render.' + HW.estView + ' knack-view-render.' + HW.reqView + ' knack-view-render.' + HW.jobView, function () {
  setTimeout(hwRefresh, 50);
});
$(document).on('knack-cell-update.' + HW.estView + ' knack-cell-update.' + HW.reqView, function () {
  setTimeout(hwRefresh, 300);
});
$(document).on('knack-scene-render.' + HW.jobScene, function () { setTimeout(hwRefresh, 100); });
// v1.1: this file loads after Knack may already have rendered the page, so run once now too
if ($('#' + HW.estView).length) { setTimeout(hwRefresh, 200); }
