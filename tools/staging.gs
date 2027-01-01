/**
 * EASY-Pickings staging sheet.
 * Receives studies from EASY-Highlite, keeps them in this spreadsheet for review, and hands the accepted gene sets to update.py.
 *
 * Set up, once:
 *   1. In the spreadsheet: Extensions > Apps Script. Replace what is there with this file and save.
 *   2. Choose "setup" above the code and press Run. Google asks you to allow it; it can reach this spreadsheet only.
 *   3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the address that ends in /exec.
 *   4. In the spreadsheet: menu EASY-Pickings > Show the key. The address and the key go into EASY-Highlite and update.py.
 * After changing this code: Deploy > Manage deployments > Edit > New version. The address stays the same.
 *
 * "Anyone" means that the address answers without a Google sign-in. Every request needs the key, so keep the key out of public files.
 * It adds and uses its own two tabs and never reads or changes any other.
 *
 * @OnlyCurrentDoc
 */
var SETS = 'EASY-Pickings staging', FILES = 'EASY-Pickings files', STATUS = ['Waiting', 'Accept', 'Hold', 'Reject', 'In library'], PART = 45000, LARGEST = 25000000;
// columns are found by their titles, so you may move them or add your own
var COLS = [['status', 'Status', 90], ['notes', 'Your notes', 200], ['name', 'Gene set', 280], ['size', 'Genes', 60], ['question', 'Question', 240], ['means', 'What a match suggests', 320], ['other_causes', 'Other causes', 280], ['cannot_tell', 'What it cannot tell', 280], ['confirm', 'How to confirm', 280], ['genes', 'Gene list, strongest first', 320], ['similar', 'Similar sets in the library', 220], ['species', 'Species', 70], ['measured', 'Measured', 80], ['cells', 'Cells or tissue', 240], ['compared', 'Compared', 200], ['topic', 'Topic', 140], ['citation', 'Citation', 240], ['pmid', 'PMID', 80], ['data', 'Public data', 110], ['drafted_by', 'Text drafted by', 120], ['sent', 'Sent', 130], ['study', 'Study file', 240], ['library_id', 'Number in the library', 130]];
var EDIT = ['means', 'other_causes', 'cannot_tell', 'confirm'];

function onOpen() { SpreadsheetApp.getUi().createMenu('EASY-Pickings').addItem('Set up', 'setup').addItem('Show the key', 'showKey').addItem('Make a new key', 'newKey').addToUi(); }

function setup() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty('BOOK', book.getId());
  if (!key_()) newKey_();
  var s = book.getSheetByName(SETS);
  if (!s) {
    s = book.insertSheet(SETS, book.getNumSheets());
    s.getRange(1, 1, 1, COLS.length).setValues([COLS.map(function (c) { return c[1]; })]).setFontWeight('bold').setBackground('#d9eefb');
    s.setFrozenRows(1);
    COLS.forEach(function (c, i) { s.setColumnWidth(i + 1, c[2]); });
    var all = s.getRange(2, 1, s.getMaxRows() - 1, 1), color = { Accept: '#cfeccf', Hold: '#fdeebf', Reject: '#f6d0c8', 'In library': '#dfe5ec' };
    s.setConditionalFormatRules(Object.keys(color).map(function (k) { return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(k).setBackground(color[k]).setRanges([all]).build(); }));
  }
  var f = book.getSheetByName(FILES);
  if (!f) { f = book.insertSheet(FILES, book.getNumSheets()); f.getRange(1, 1, 1, 5).setValues([['Study file', 'Part', 'Parts', 'SHA-256', 'Data (do not edit)']]).setFontWeight('bold'); f.setFrozenRows(1); f.hideSheet(); }
  showKey();
}
function key_() { return PropertiesService.getScriptProperties().getProperty('KEY'); }
function newKey_() { PropertiesService.getScriptProperties().setProperty('KEY', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 40)); }
function showKey() { tell_('The key for EASY-Highlite and update.py:\n\n' + (key_() || 'none yet. Choose "Set up" first.') + '\n\nAnyone with the key and the web app address can add studies here and read those in this staging area. Keep it out of public files.'); }
function newKey() { newKey_(); showKey(); }
// the editor has no window to show, so the text goes to its log too
function tell_(t) { console.log(t); try { SpreadsheetApp.getUi().alert(t); } catch (e) { } }

function doGet() { return say_({ ok: false, message: 'This is the EASY-Pickings staging sheet. It answers EASY-Highlite and update.py only.' }); }
function doPost(e) {
  try {
    var q = JSON.parse(e.postData.contents), k = key_();
    if (!k) throw new Error('The sheet is not set up yet. Run "setup" in its script.');
    if (typeof q.key !== 'string' || q.key !== k) throw new Error('The key is not right. In the sheet: EASY-Pickings > Show the key.');
    var can = { ping: ping_, add: add_, status: status_, accepted: accepted_, file: file_, done: done_ };
    if (!Object.prototype.hasOwnProperty.call(can, String(q.op))) throw new Error('Unknown request.');
    var run = can[q.op];
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(30000)) throw new Error('The sheet is busy. Try again in a minute.');
    try { var r = run(q); SpreadsheetApp.flush(); r.ok = true; return say_(r); } finally { lock.releaseLock(); }
  } catch (x) { return say_({ ok: false, message: String(x && x.message || x) }); }
}
function say_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function tab_(name) { var id = PropertiesService.getScriptProperties().getProperty('BOOK'), b = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(id), s = b.getSheetByName(name); if (!s) throw new Error('The tab "' + name + '" is missing. Choose EASY-Pickings > Set up in the sheet.'); return s; }
function grid_(s) { var n = s.getLastRow(); return n < 2 ? [] : s.getRange(2, 1, n - 1, s.getLastColumn()).getValues(); }
// where each column is now
function where_(s) { var h = s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0].map(function (v) { return String(v).trim(); }), at = {}; COLS.forEach(function (c) { var i = h.indexOf(c[1]); if (i < 0) throw new Error('The column "' + c[1] + '" is missing in the tab "' + SETS + '".'); at[c[0]] = i; }); at.width = h.length; return at; }
// text stays text: nothing that arrives can become a formula, a number or a date
function plain_(v) { var t = String(v == null ? '' : v).slice(0, 45000); return /^[=+\-@']/.test(t) ? "'" + t : t; }
function id_(v) { if (!/^[A-Za-z0-9_]{3,140}$/.test(String(v || ''))) throw new Error('The study file has no proper name.'); return String(v); }
function rows_(s, at, id) { var o = []; grid_(s).forEach(function (r, i) { if (id == null || String(r[at.study]) === id) o.push({ row: i + 2, v: r }); }); return o; }
function drop_(s, list) { list.sort(function (a, b) { return b - a; }).forEach(function (n) { s.deleteRow(n); }); }
// a sheet must keep one row below the frozen title
function room_(s, n) { var need = s.getLastRow() + n + 1; if (s.getMaxRows() < need) s.insertRowsAfter(s.getMaxRows(), need - s.getMaxRows()); }
function label_(v) { var t = String(v).trim().toLowerCase(); return STATUS.filter(function (s) { return s.toLowerCase() === t; })[0] || (t ? 'Hold' : 'Waiting'); }

function ping_() { var s = tab_(SETS), at = where_(s), n = {}; tab_(FILES); rows_(s, at).forEach(function (r) { var k = label_(r.v[at.status]); n[k] = (n[k] || 0) + 1; }); return { book: SpreadsheetApp.getActiveSpreadsheet() ? SpreadsheetApp.getActiveSpreadsheet().getName() : '', count: n }; }

function add_(q) {
  var id = id_(q.id), file = String(q.file || ''), sets = q.sets;
  if (!/^[A-Za-z0-9+\/]+=*$/.test(file) || file.length > LARGEST) throw new Error('The study file is missing, damaged or over about 18 MB.');
  if (!/^[0-9a-f]{64}$/.test(String(q.sha256))) throw new Error('The study file has no checksum.');
  if (!Array.isArray(sets) || !sets.length || sets.length > 200) throw new Error('The study has no gene sets.');
  sets.forEach(function (s) { if (!/^[A-Za-z0-9][A-Za-z0-9_]{4,110}$/.test(String(s.name))) throw new Error('A set name may hold only letters, digits and _.'); });
  var s = tab_(SETS), f = tab_(FILES), at = where_(s), old = rows_(s, at, id), judged = old.filter(function (r) { return label_(r.v[at.status]) !== 'Waiting'; });
  if (judged.length) throw new Error(judged.length + ' of the sets of this study were already reviewed in the sheet, so it was not replaced. To send it again, set their status back to Waiting.');
  var kept = {}; old.forEach(function (r) { kept[r.v[at.name]] = r.v[at.notes]; });
  drop_(s, old.map(function (r) { return r.row; }));
  var fo = []; grid_(f).forEach(function (r, i) { if (String(r[0]) === id) fo.push(i + 2); }); drop_(f, fo);
  var parts = []; for (var i = 0; i < file.length; i += PART) parts.push(file.slice(i, i + PART));
  room_(f, parts.length); f.getRange(f.getLastRow() + 1, 1, parts.length, 5).setNumberFormat('@').setValues(parts.map(function (p, i) { return [id, String(i + 1), String(parts.length), q.sha256, 'b:' + p]; }));
  var now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm'), out = sets.map(function (x) { var r = []; for (var i = 0; i < at.width; i++) r.push(''); COLS.forEach(function (c) { r[at[c[0]]] = plain_(x[c[0]]); }); r[at.status] = 'Waiting'; r[at.notes] = plain_(kept[x.name]); r[at.sent] = now; r[at.study] = id; r[at.library_id] = ''; return r; });
  room_(s, out.length); var top = s.getLastRow() + 1, g = s.getRange(top, 1, out.length, at.width);
  g.setNumberFormat('@').setValues(out).setVerticalAlignment('top').setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
  EDIT.concat(['question']).forEach(function (k) { s.getRange(top, at[k] + 1, out.length, 1).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP); });
  s.getRange(top, at.status + 1, out.length, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUS, true).setAllowInvalid(false).build());
  return { added: out.length, replaced: old.length };
}
function status_(q) { var s = tab_(SETS), at = where_(s); return { sets: rows_(s, at, id_(q.id)).map(function (r) { return { name: String(r.v[at.name]), status: label_(r.v[at.status]), notes: String(r.v[at.notes]) }; }) }; }
// studies with sets marked Accept, with the texts as they are in the sheet now
function accepted_() { var s = tab_(SETS), at = where_(s), by = {}, o = []; rows_(s, at).forEach(function (r) { if (label_(r.v[at.status]) !== 'Accept') return; var id = String(r.v[at.study]), x = { name: String(r.v[at.name]) }; EDIT.forEach(function (k) { x[k] = String(r.v[at[k]]); }); if (!by[id]) o.push(by[id] = { id: id, sets: [] }); by[id].sets.push(x); }); return { studies: o }; }
function file_(q) { var id = id_(q.id), p = grid_(tab_(FILES)).filter(function (r) { return String(r[0]) === id; }).sort(function (a, b) { return a[1] - b[1]; }); if (!p.length || p.length !== Number(p[0][2])) throw new Error('The data of ' + id + ' are missing or incomplete in the tab "' + FILES + '". Send the study again.'); return { file: p.map(function (r) { return String(r[4]).slice(2); }).join(''), sha256: String(p[0][3]) }; }
function done_(q) { var id = id_(q.id), ids = q.sets || {}, s = tab_(SETS), at = where_(s), n = 0; rows_(s, at, id).forEach(function (r) { var k = String(r.v[at.name]); if (!Object.prototype.hasOwnProperty.call(ids, k) || label_(r.v[at.status]) !== 'Accept') return; s.getRange(r.row, at.status + 1).setValue('In library'); s.getRange(r.row, at.library_id + 1).setValue(plain_(ids[k])); n++; }); return { marked: n }; }
