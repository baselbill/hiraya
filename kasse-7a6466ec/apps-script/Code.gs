/**
 * Hiraya till. Not part of the website build.
 * Deploy as a web app: Execute as Me, Who has access: Anyone.
 * Script properties, set by the owner, never committed here:
 *   PASSCODE  longer than 4 digits
 *   SYNC_KEY  long random string used to sign session tokens
 * Run setup() once after pasting this file.
 */
var SPREADSHEET_ID = '1iBy05hc4RoZK7o3cN7QbzI_X6PoypJDg-Ymvk3nzLJc';
var TOTAL_CAP = 2000;
var ORDER_LIMIT = 30;
var SESSION_MS = 12 * 60 * 60 * 1000;
var LOCK_MS = 15 * 60 * 1000;
var MENU = {"Dynamite Roll":[11,22],"Swish Roll":[11,22],"Tuna Blast":[11,22],"Hausmix Roll":[11,22],"Spicy Lachs":[10,20],"Spicy Tuna":[10,20],"Tempura Roll":[10,20],"Caterpillar Roll":[11,22],"Unagi Roll":[11,22],"Ebi Roll":[11.5,22.5],"Fruity Uramaki":[10.5,20.5],"Veggie Fotomaki":[10,20],"Combi 2":[25],"Shohuko Teller":[35],"Mix vegi ( 13stk)":[21],"24 Stück Veggie Hoso Maki":[26],"Combi 3":[30],"Nuru Mix (kein roher Fisch)":[26],"Nigiri Supreme (8stk)":[26],"Sushi Party Platters":[110,140,160],"Lachs Poke Bowl":[22],"Tuna Poke Bowl":[22],"Shrimp Poke Bowl":[22],"Veggie Poke Bowl":[20],"Lachs Bento Box":[25],"Tuna Bento Box":[25],"Fisch Sashimi":[16,16.5,31.5],"Fisch Tataki":[17,16],"Gunkan":[8],"Temaki":[11],"Fisch Tatar":[16],"Temari":[7,14],"Edamame":[7],"Miso Suppe":[7],"Wakame Salat":[6],"California Roll":[8.5,17],"Lachs Rainbow Roll":[10,19],"Veggie Uramaki":[8,16],"Tuna Rainbow Roll":[10,19.5],"Tuna-mousse Rolle":[8.5,17],"Lachs Maki":[5,10],"Lachs Avocado Maki":[5,10],"Tuna Maki":[5,10],"Tuna Avocado Maki":[5,10],"Kani Maki":[5,10],"Ebi maki":[5,10],"Nigiri Lachs":[7.5,15],"Tuna Nigiri":[8,16],"Ebi Nigiri":[7.5,15],"Avocado Nigiri":[7,14],"Mango Nigiri":[7,14],"Unagi Nigiri":[7.5,15],"Inari Nigiri":[7,14],"Tamago Nigiri":[7,14],"Avocado Maki - 6 Stück Avocado Maki":[8],"Gurken Maki - 6 Stück Gurken Maki":[8],"Mango Maki - 6 Stück Mango Maki":[8],"Tamago Maki - 6 Stück Maki":[8],"Kampyo Maki - 6 Stück Kampyo Maki":[8],"Takuan Maki - 6 Stück Takuan Maki":[8],"Wasser (Valser)":[3],"Coca Cola":[4.5],"Sprite":[4.5],"Oishi Green Tea":[4.5],"Ice Tea Lemon":[4.5],"Apfelschorle (Ramseier)":[4.5],"Thai Coco Kokoswasser":[4.5],"Focus Water":[4]};

var ORDER_HEADERS = [
  'order_id', 'order_no', 'created_at', 'date', 'time', 'type', 'customer',
  'pickup_time', 'note', 'item_count', 'total_chf', 'status', 'paid_at',
  'cancelled_at', 'lang', 'device', 'payment_method',
  'service', 'discount_chf', 'vat_chf', 'net_chf', 'cash_rounding_chf'
];
var LINE_HEADERS = [
  'order_id', 'order_no', 'date', 'line_no', 'section', 'item', 'size',
  'qty', 'unit_price_chf', 'line_total_chf', 'order_type', 'vat_rate',
  'vat_chf', 'net_chf', 'discount_chf', 'charged_chf', 'note'
];
var PAYMENT_HEADERS = [
  'payment_id', 'order_id', 'created_at', 'date', 'method', 'amount_chf',
  'tender_chf', 'change_chf', 'device'
];
var CORRECTION_HEADERS = [
  'correction_id', 'order_id', 'created_at', 'date', 'old_method', 'new_method',
  'amount_chf', 'reason', 'note', 'device'
];
var DISCOUNT_HEADERS = [
  'order_id', 'name', 'percent', 'amount_chf', 'scope', 'line_id'
];
var SHIFT_HEADERS = [
  'date', 'shift_id', 'started_at', 'closed_at', 'starting_cash', 'cash_in', 'cash_out',
  'cash_sales', 'cash_refunds', 'expected_cash', 'counted_cash', 'difference',
  'gross', 'refunds_chf', 'discounts_chf', 'net', 'card_chf', 'twint_chf', 'cash_chf',
  'vat_81_net', 'vat_81', 'vat_26_net', 'vat_26'
];
var MOVE_HEADERS = ['move_id', 'date', 'at', 'direction', 'amount_chf', 'reason'];

function setup() {
  var ss = ss_();
  var orders = ensureSheet_(ss, 'Orders', ORDER_HEADERS);
  var lines = ensureSheet_(ss, 'Order lines', LINE_HEADERS);
  var payments = ensureSheet_(ss, 'Payments', PAYMENT_HEADERS);
  var corrections = ensureSheet_(ss, 'Corrections', CORRECTION_HEADERS);
  var discounts = ensureSheet_(ss, 'Discounts', DISCOUNT_HEADERS);
  var shifts = ensureSheet_(ss, 'Shifts', SHIFT_HEADERS);
  var moves = ensureSheet_(ss, 'Cash moves', MOVE_HEADERS);
  orders.setFrozenRows(1);
  lines.setFrozenRows(1);
  payments.setFrozenRows(1);
  corrections.setFrozenRows(1);
  discounts.setFrozenRows(1);
  shifts.setFrozenRows(1);
  moves.setFrozenRows(1);
  var summary = ss.getSheetByName('Summary') || ss.insertSheet('Summary');
  summary.clear();
  summary.getRange('A1').setValue('Per day');
  summary.getRange('A2').setFormula(
    "QUERY(Orders!A:Q,\"select D, count(A), sum(K) where D is not null and L <> 'cancelled' and L <> 'refunded' group by D label D 'date', count(A) 'orders', sum(K) 'sales'\", 1)"
  );
  summary.getRange('E1').setValue('Payments are append-only. Corrections are append-only. Day totals on the till apply corrections.');
  summary.autoResizeColumns(1, 6);
  var sales = ss.getSheetByName('Sales') || ss.insertSheet('Sales');
  sales.clear();
  sales.getRange('A1').setValue('Closed shifts');
  sales.getRange('A2').setFormula(
    "QUERY(Shifts!A:W,\"select A, C, D, E, J, K, L, M, N, O, P where A is not null label A 'date'\", 1)"
  );
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    lock.waitLock(30000);
    locked = true;
    var body = parseBody_(e);
    if (!body) return json_({ ok: false, error: 'bad body' });
    if (body.action === 'unlock') return unlock_(body.passcode);
    if (!validSession_(body.session)) return json_({ ok: false, error: 'unauthorized' });
    if (body.action === 'correction') return correction_(body);
    if (body.action === 'shift') return shift_(body);
    if (body.action === 'cash-move') return cashMove_(body);
    if (body.action === 'query') return query_(body);
    return order_(body.order, body.boss_pin);
  } catch (err) {
    return json_({ ok: false, error: 'failed' });
  } finally {
    if (locked) lock.releaseLock();
  }
}

function unlock_(passcode) {
  var props = PropertiesService.getScriptProperties();
  var expected = props.getProperty('PASSCODE');
  var key = props.getProperty('SYNC_KEY');
  if (!expected || !key) return json_({ ok: false, error: 'offline' });
  var cache = CacheService.getScriptCache();
  var until = Number(cache.get('hiraya-lock-until') || '0');
  if (until > Date.now()) return json_({ ok: false, error: 'locked' });
  var given = String(passcode || '');
  if (given.length <= 4) return json_({ ok: false, error: 'short' });
  if (digest_(given) !== digest_(String(expected))) {
    var fails = Number(cache.get('hiraya-fails') || '0') + 1;
    if (fails >= 5) {
      cache.put('hiraya-lock-until', String(Date.now() + LOCK_MS), 15 * 60);
      cache.remove('hiraya-fails');
      return json_({ ok: false, error: 'locked' });
    }
    cache.put('hiraya-fails', String(fails), 15 * 60);
    return json_({ ok: false, error: 'unauthorized' });
  }
  cache.remove('hiraya-fails');
  return json_({ ok: true, session: makeSession_(key) });
}

function order_(order, bossPin) {
  var problem = validateOrder_(order);
  if (problem) return json_({ ok: false, error: problem });
  if (order.status === 'cancelled' || order.status === 'refunded') {
    var gate = guardClosed_(order.date, bossPin);
    if (gate) return json_(gate);
  }
  if (tooManyOrders_()) return json_({ ok: false, error: 'busy' });
  writeOrder_(order);
  if (order.status === 'paid' && order.payment_method) appendPayment_(order);
  return json_({ ok: true });
}

function correction_(body) {
  var row = body && body.order ? body.order : body;
  if (!row || !/^[A-Za-z0-9-]{8,80}$/.test(String(row.order_id || ''))) return json_({ ok: false, error: 'bad order_id' });
  var gate = guardClosed_(row.date, body && body.boss_pin);
  if (gate) return json_(gate);
  var reasons = ['wrong-button', 'customer-switched', 'other', 'cancel', 'refund'];
  if (reasons.indexOf(row.reason) === -1) return json_({ ok: false, error: 'bad reason' });
  if (row.reason === 'other' && !String(row.note || '').trim()) return json_({ ok: false, error: 'note required' });
  if (String(row.note || '').length > 200) return json_({ ok: false, error: 'note too long' });
  var methods = ['card', 'twint', 'cash', 'cancelled', 'refunded', ''];
  if (methods.indexOf(String(row.new_method || '')) === -1) return json_({ ok: false, error: 'bad method' });
  appendCorrection_(row);
  return json_({ ok: true });
}

function validateOrder_(order) {
  if (!order || typeof order !== 'object') return 'missing order';
  if (!/^[A-Za-z0-9-]{8,80}$/.test(String(order.order_id || ''))) return 'bad order_id';
  if (String(order.order_no || '').length > 40) return 'bad order_no';
  if (String(order.created_at || '').length > 40) return 'bad created_at';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(order.date || ''))) return 'bad date';
  if (String(order.time || '').length > 16) return 'bad time';
  if (order.type && order.type !== 'walk-in' && order.type !== 'phone') return 'bad type';
  var rated = order.service === 'dine-in' || order.service === 'takeout' || order.service === 'delivery';
  if (order.service && !rated) return 'bad service';
  var expectedRate = order.service === 'dine-in' ? 0.081 : rated ? 0.026 : 0;
  if (['open', 'paid', 'cancelled', 'refunded'].indexOf(order.status) === -1) return 'bad status';
  if (order.payment_method && ['card', 'twint', 'cash'].indexOf(order.payment_method) === -1) return 'bad method';
  if (order.lang && order.lang !== 'en' && order.lang !== 'de') return 'bad lang';
  if (String(order.customer || '').length > 120) return 'customer too long';
  if (String(order.pickup_time || '').length > 40) return 'pickup too long';
  if (String(order.note || '').length > 500) return 'note too long';
  if (String(order.device || '').length > 40) return 'device too long';
  if (!Array.isArray(order.lines) || order.lines.length > 100) return 'bad lines';
  if (order.lines.length !== Number(order.item_count)) return 'item_count mismatch';
  if (order.discounts != null) {
    if (!Array.isArray(order.discounts) || order.discounts.length > 100) return 'bad discounts';
    for (var d = 0; d < order.discounts.length; d++) {
      var disc = order.discounts[d];
      if (!disc || (disc.percent !== 10 && disc.percent !== 15)) return 'bad discount';
      if (disc.scope !== 'order' && disc.scope !== 'line') return 'bad discount';
      if (String(disc.name || '').length > 40) return 'bad discount';
    }
  }
  var sum = 0;
  var discountSum = 0;
  for (var i = 0; i < order.lines.length; i++) {
    var line = order.lines[i];
    var qty = Number(line.qty);
    var unit = Number(line.unit_price_chf);
    var lineTotal = Number(line.line_total_chf);
    var allowed = MENU[String(line.item_id || '')];
    if (!allowed) return 'unknown item';
    if (!Number.isFinite(qty) || qty < 1 || qty > 999 || Math.round(qty) !== qty) return 'bad qty';
    if (!Number.isFinite(unit) || !allowed.some(function (price) { return Math.abs(price - unit) < 0.02; })) return 'price mismatch';
    var menuLine = round2_(unit * qty);
    var discount = line.discount_chf == null || line.discount_chf === '' ? 0 : Number(line.discount_chf);
    var charged = line.charged_chf == null || line.charged_chf === '' ? lineTotal : Number(line.charged_chf);
    if (!Number.isFinite(discount) || discount < -0.02 || discount > menuLine + 0.05) return 'bad discount';
    if (!Number.isFinite(charged) || Math.abs(round2_(menuLine - discount) - round2_(charged)) > 0.05) return 'bad discount';
    if (line.charged_chf == null || line.charged_chf === '') {
      if (!Number.isFinite(lineTotal) || Math.abs(lineTotal - menuLine) > 0.02) return 'bad line total';
    }
    if (rated) {
      if (Math.abs(Number(line.vat_rate) - expectedRate) > 0.0001) return 'bad vat rate';
      var net = round2_(charged / (1 + expectedRate));
      var vat = round2_(charged - net);
      if (Math.abs(Number(line.net_chf) - net) > 0.03) return 'bad net';
      if (Math.abs(Number(line.vat_chf) - vat) > 0.03) return 'bad vat';
    }
    if (!line.item || String(line.item).length > 160) return 'bad item';
    if (String(line.note || '').length > 200) return 'line note too long';
    sum += charged;
    discountSum += discount;
  }
  var total = Number(order.total_chf);
  if (!Number.isFinite(total) || total < 0 || total > TOTAL_CAP) return 'bad total';
  if (Math.abs(round2_(sum) - round2_(total)) > 0.05) return 'total mismatch';
  if (order.discount_chf != null && order.discount_chf !== '' && Math.abs(round2_(order.discount_chf) - round2_(discountSum)) > 0.08) return 'bad discount';
  return '';
}

function writeOrder_(order) {
  var ss = ss_();
  var orders = ensureSheet_(ss, 'Orders', ORDER_HEADERS);
  var lines = ensureSheet_(ss, 'Order lines', LINE_HEADERS);
  var row = orderCells_(order);
  var found = findRow_(orders, String(order.order_id));
  if (found) orders.getRange(found, 1, 1, row.length).setValues([row]);
  else orders.appendRow(row);
  var existing = lines.getDataRange().getValues();
  for (var i = existing.length - 1; i >= 1; i--) {
    if (String(existing[i][0]) === String(order.order_id)) lines.deleteRow(i + 1);
  }
  if (!order.lines.length) return;
  var lineRows = order.lines.map(function (line, index) {
    return lineCells_(order, line, index);
  });
  lines.getRange(lines.getLastRow() + 1, 1, lineRows.length, lineRows[0].length).setValues(lineRows);
  writeDiscounts_(ss, order);
}

function orderCells_(order) {
  var rounding = Number(order.cash_rounding_chf);
  return [
    String(order.order_id), String(order.order_no || ''), String(order.created_at || ''),
    String(order.date), String(order.time || ''), order.type, String(order.customer || ''),
    String(order.pickup_time || ''), String(order.note || ''), order.lines.length,
    round2_(order.total_chf), order.status, String(order.paid_at || ''),
    String(order.cancelled_at || ''), String(order.lang || ''), String(order.device || ''),
    String(order.payment_method || ''), String(order.service || ''),
    round2_(order.discount_chf || 0), round2_(order.vat_chf || 0), round2_(order.net_chf || 0),
    Number.isFinite(rounding) ? round2_(rounding) : 0
  ];
}

function lineCells_(order, line, index) {
  return [
    String(order.order_id), String(order.order_no || ''), String(order.date), index + 1,
    String(line.section || ''), String(line.item), String(line.size || ''),
    Number(line.qty), round2_(line.unit_price_chf), round2_(line.line_total_chf),
    String(line.order_type || order.service || ''), Number(line.vat_rate || 0),
    round2_(line.vat_chf || 0), round2_(line.net_chf || 0), round2_(line.discount_chf || 0),
    round2_(line.charged_chf == null || line.charged_chf === '' ? line.line_total_chf : line.charged_chf),
    String(line.note || '')
  ];
}

function writeDiscounts_(ss, order) {
  var list = Array.isArray(order.discounts) ? order.discounts : [];
  if (!list.length) return;
  var sheet = ensureSheet_(ss, 'Discounts', DISCOUNT_HEADERS);
  if (findRow_(sheet, String(order.order_id))) return;
  var rows = list.map(function (disc) {
    return [
      String(order.order_id), String(disc.name || ''), Number(disc.percent || 0),
      round2_(disc.amount_chf || 0), String(disc.scope || ''), String(disc.line_id || '')
    ];
  });
  sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
}

function appendPayment_(order) {
  var sheet = ensureSheet_(ss_(), 'Payments', PAYMENT_HEADERS);
  var ids = sheet.getRange(1, 2, Math.max(sheet.getLastRow(), 1), 1).getValues();
  for (var i = 1; i < ids.length; i++) {
    if (String(ids[i][0]) === String(order.order_id)) return;
  }
  sheet.appendRow([
    Utilities.getUuid(), String(order.order_id), String(order.created_at || ''),
    String(order.date), String(order.payment_method), round2_(order.total_chf),
    round2_(order.tender_chf || order.total_chf), round2_(order.change_chf || 0),
    String(order.device || '')
  ]);
}

function appendCorrection_(row) {
  var sheet = ensureSheet_(ss_(), 'Corrections', CORRECTION_HEADERS);
  sheet.appendRow([
    Utilities.getUuid(), String(row.order_id), String(row.created_at || ''),
    String(row.date || ''), String(row.old_method || ''), String(row.new_method || ''),
    round2_(row.amount_chf || 0), String(row.reason || ''), String(row.note || ''),
    String(row.device || '')
  ]);
}

function guardClosed_(date, bossPin) {
  var sheet = ensureSheet_(ss_(), 'Shifts', SHIFT_HEADERS);
  var found = findRow_(sheet, String(date || ''));
  if (!found) return null;
  var closed = sheet.getRange(found, 4).getValue();
  if (closed === '' || closed == null) return null;
  var configured = PropertiesService.getScriptProperties().getProperty('BOSS_PIN');
  if (!configured) {
    return { ok: false, error: 'day-locked', message: 'This day is closed. No boss PIN is set, so it stays locked.' };
  }
  if (digest_(String(bossPin || '')) !== digest_(String(configured))) {
    return { ok: false, error: 'boss-pin', message: 'This day is closed. Enter the boss PIN.' };
  }
  return null;
}

function shift_(body) {
  var row = body && body.shift;
  if (!row || !/^\d{4}-\d{2}-\d{2}$/.test(String(row.date || ''))) return json_({ ok: false, error: 'bad date' });
  if (!/^[A-Za-z0-9-]{8,80}$/.test(String(row.shift_id || ''))) return json_({ ok: false, error: 'bad shift' });
  var sheet = ensureSheet_(ss_(), 'Shifts', SHIFT_HEADERS);
  var found = findRow_(sheet, String(row.date));
  if (found && sheet.getRange(found, 4).getValue()) {
    return json_({ ok: false, error: 'day-locked', message: 'This day is already closed.' });
  }
  var values = [
    String(row.date), String(row.shift_id), String(row.started_at || ''), String(row.closed_at || ''),
    round2_(row.starting_cash), round2_(row.cash_in), round2_(row.cash_out), round2_(row.cash_sales),
    round2_(row.cash_refunds), round2_(row.expected_cash), round2_(row.counted_cash), round2_(row.difference),
    round2_(row.gross), round2_(row.refunds_chf), round2_(row.discounts_chf), round2_(row.net),
    round2_(row.card_chf), round2_(row.twint_chf), round2_(row.cash_chf),
    round2_(row.vat_81_net), round2_(row.vat_81), round2_(row.vat_26_net), round2_(row.vat_26)
  ];
  if (found) sheet.getRange(found, 1, 1, values.length).setValues([values]);
  else sheet.appendRow(values);
  return json_({ ok: true });
}

function cashMove_(body) {
  var row = body && body.move;
  if (!row || !/^\d{4}-\d{2}-\d{2}$/.test(String(row.date || ''))) return json_({ ok: false, error: 'bad date' });
  if (row.direction !== 'in' && row.direction !== 'out') return json_({ ok: false, error: 'bad move' });
  var amount = Number(row.amount_chf);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) return json_({ ok: false, error: 'bad amount' });
  if (!String(row.reason || '').trim() || String(row.reason).length > 80) return json_({ ok: false, error: 'bad reason' });
  var shifts = ensureSheet_(ss_(), 'Shifts', SHIFT_HEADERS);
  var shiftRow = findRow_(shifts, String(row.date));
  if (shiftRow && shifts.getRange(shiftRow, 4).getValue()) {
    return json_({ ok: false, error: 'day-locked', message: 'This day is already closed.' });
  }
  var sheet = ensureSheet_(ss_(), 'Cash moves', MOVE_HEADERS);
  if (findRow_(sheet, String(row.move_id || ''))) return json_({ ok: true });
  sheet.appendRow([
    String(row.move_id || Utilities.getUuid()), String(row.date), String(row.at || ''),
    row.direction, round2_(amount), String(row.reason).trim()
  ]);
  return json_({ ok: true });
}

function query_(body) {
  var query = body && body.query || {};
  var from = String(query.from || '0000-01-01');
  var to = String(query.to || '9999-12-31');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return json_({ ok: false, error: 'bad date' });
  var ss = ss_();
  return json_({
    ok: true,
    orders: rowsBetween_(ensureSheet_(ss, 'Orders', ORDER_HEADERS), 'date', from, to),
    lines: rowsBetween_(ensureSheet_(ss, 'Order lines', LINE_HEADERS), 'date', from, to),
    corrections: rowsBetween_(ensureSheet_(ss, 'Corrections', CORRECTION_HEADERS), 'date', from, to),
    shifts: rowsBetween_(ensureSheet_(ss, 'Shifts', SHIFT_HEADERS), 'date', from, to),
    moves: rowsBetween_(ensureSheet_(ss, 'Cash moves', MOVE_HEADERS), 'date', from, to)
  });
}

function rowsBetween_(sheet, field, from, to) {
  var values = sheet.getDataRange().getValues();
  if (!values.length) return [];
  var headers = values[0].map(function (header) { return String(header || ''); });
  var index = headers.indexOf(field);
  var out = [];
  for (var i = 1; i < values.length && out.length < 2000; i++) {
    var day = cell_(index === -1 ? '' : values[i][index]).slice(0, 10);
    if (index !== -1 && (day < from || day > to)) continue;
    var obj = {};
    var blank = true;
    for (var c = 0; c < headers.length; c++) {
      if (!headers[c]) continue;
      var value = cell_(values[i][c]);
      obj[headers[c]] = value;
      if (value !== '' && value != null) blank = false;
    }
    if (!blank) out.push(obj);
  }
  return out;
}

function cell_(value) {
  if (Object.prototype.toString.call(value) === '[object Date]') {
    return Utilities.formatDate(value, 'Europe/Zurich', "yyyy-MM-dd'T'HH:mm:ss");
  }
  return value == null ? '' : String(value);
}

function tooManyOrders_() {
  var cache = CacheService.getScriptCache();
  var bucket = 'ord-' + Math.floor(Date.now() / 60000);
  var count = Number(cache.get(bucket) || '0') + 1;
  if (count > ORDER_LIMIT) return true;
  cache.put(bucket, String(count), 120);
  return false;
}

function makeSession_(key) {
  var exp = Date.now() + SESSION_MS;
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(String(exp), key));
  return exp + '.' + sig;
}

function validSession_(session) {
  var key = PropertiesService.getScriptProperties().getProperty('SYNC_KEY');
  if (!key || !session || String(session).indexOf('.') < 0) return false;
  var parts = String(session).split('.');
  var exp = Number(parts[0]);
  if (!exp || exp < Date.now()) return false;
  var sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(String(exp), key));
  return sig === parts.slice(1).join('.');
}

function digest_(value) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, value));
}

function ensureSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  var first = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
  var missing = headers.some(function (header, i) { return first[i] !== header; });
  if (missing) sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  return sheet;
}

function findRow_(sheet, orderId) {
  var ids = sheet.getRange(1, 1, sheet.getLastRow() || 1, 1).getValues();
  for (var i = 1; i < ids.length; i++) if (String(ids[i][0]) === orderId) return i + 1;
  return 0;
}

function ss_() { return SpreadsheetApp.openById(SPREADSHEET_ID); }
function round2_(n) { return Math.round(Number(n) * 100) / 100; }
function parseBody_(e) {
  var raw = e && e.postData && e.postData.contents;
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (err) { return null; }
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
