/* natgrn.com — status.js
 * Draws /status/ from /api/status (see worker/index.js). Used on that page only.
 * - Every label is written in both languages; CSS shows one, as on the other pages.
 * - Text from the feed is always added as text, never as HTML.
 * - Old data is never shown as "no incidents": each source says when it is too old.
 */
(function () {
  'use strict';
  var API = '/api/status';
  var SCHEMA = 1;
  var POLL_MS = 120000;
  var TICK_MS = 30000;
  var FILE_STALE_MIN = 30;

  var NAMES = {
    ms365: ['Microsoft 365', 'Microsoft 365'],
    ms_consumer: ['Outlook.com', 'Outlook.com'],
    azure: ['Azure', 'Azure'],
    aws: ['AWS', 'AWS'],
    claude: ['Claude', 'Claude']
  };
  var PROVIDER_OF = { upenn: 'ms365' };
  /* Microsoft waits for more information from customers: neither active nor fixed. */
  var PAUSED = 'investigationsuspended';
  var STATUS = {
    investigating: ['Investigating', 'กำลังตรวจสอบ'],
    investigationsuspended: ['Investigation suspended', 'พักการตรวจสอบ'],
    servicedegradation: ['Service degradation', 'บริการทำงานได้ไม่เต็มที่'],
    serviceinterruption: ['Service interruption', 'บริการหยุดชะงัก'],
    restoringservice: ['Restoring service', 'กำลังกู้คืนบริการ'],
    extendedrecovery: ['Extended recovery', 'อยู่ระหว่างฟื้นตัว'],
    identified: ['Identified', 'พบสาเหตุแล้ว'],
    monitoring: ['Monitoring', 'แก้แล้ว กำลังเฝ้าดู'],
    update: ['Update', 'มี update'],
    servicedisruption: ['Service disruption', 'บริการหยุดชะงัก'],
    serviceimpact: ['Service impact', 'บริการได้รับผลกระทบ'],
    informationalmessage: ['Informational', 'แจ้งเพื่อทราบ'],
    resolved: ['Resolved', 'แก้ไขแล้ว'],
    falsepositive: ['False positive', 'ตรวจแล้วไม่ใช่เหตุจริง']
  };
  var ICONS = {
    ok: 'M8.5 13.5l3 3 6-6.5',
    bad: 'M13 8v6M13 18v.1',
    warn: 'M8 13h.1M13 13h.1M18 13h.1',
    off: 'M9 13h8'
  };

  var data = null;
  var raw = '';
  var failed = false;
  var skew = 0;            /* server clock minus visitor clock, in ms */
  var lastTry = 0;
  var loading = false;
  var lastCards = '';
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- Small helpers ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text) { n.textContent = text; }
    return n;
  }
  function both(parent, en, th) {
    var a = el('span', '', en), b = el('span', '', th);
    a.lang = 'en';
    b.lang = 'th';
    parent.appendChild(a);
    parent.appendChild(b);
    return parent;
  }
  function icon(kind) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 26 26');
    svg.setAttribute('aria-hidden', 'true');
    var c = document.createElementNS(ns, 'circle');
    c.setAttribute('cx', '13'); c.setAttribute('cy', '13'); c.setAttribute('r', '10');
    var p = document.createElementNS(ns, 'path');
    p.setAttribute('d', ICONS[kind]);
    svg.appendChild(c);
    svg.appendChild(p);
    return svg;
  }
  function now() { return Date.now() + skew; }
  function minutesSince(iso) {
    var t = Date.parse(iso || '');
    return isNaN(t) ? Infinity : Math.max(0, (now() - t) / 60000);
  }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  function ago(iso) {
    var m = minutesSince(iso);
    if (m === Infinity) { return ['never', 'ยังไม่เคยอ่านได้']; }
    if (m < 1) { return ['just now', 'เมื่อสักครู่']; }
    if (m < 60) { return [Math.floor(m) + ' min ago', Math.floor(m) + ' นาทีที่แล้ว']; }
    if (m < 2880) { return [Math.floor(m / 60) + ' h ago', Math.floor(m / 60) + ' ชม. ที่แล้ว']; }
    return [Math.floor(m / 1440) + ' days ago', Math.floor(m / 1440) + ' วันที่แล้ว'];
  }
  function valid(iso) { return !isNaN(Date.parse(iso || '')); }
  /* Time only for today, day and time otherwise. */
  function sameDay(a, b) { return a.toDateString() === b.toDateString(); }
  function clock(iso) { return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); }
  function day(iso) {
    var d = new Date(iso), o = { weekday: 'short', day: 'numeric', month: 'short' };
    return [d.toLocaleDateString('en-GB', o).replace(',', ''), d.toLocaleDateString('th-TH-u-ca-buddhist', o)];
  }
  function when(iso) {
    var t = clock(iso);
    if (sameDay(new Date(iso), new Date(now()))) { return [t, t]; }
    var d = new Date(iso), o = { day: 'numeric', month: 'short' };
    /* An incident that started in another year needs the year more than the time. */
    if (d.getFullYear() !== new Date(now()).getFullYear()) { o.year = 'numeric'; t = ''; }
    return [d.toLocaleDateString('en-GB', o) + (t && ' ' + t), d.toLocaleDateString('th-TH-u-ca-buddhist', o) + (t && ' ' + t)];
  }
  function timeTag(iso) {
    var t = el('time'), w = when(iso);
    t.setAttribute('datetime', iso);
    return both(t, w[0], w[1]);
  }
  function span(fromIso, toIso) {
    var m = Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 60000);
    if (!(m > 0)) { return null; }
    if (m < 60) { return [m + ' min', m + ' นาที']; }
    if (m < 2880) {
      var h = Math.floor(m / 60), r = m % 60;
      return [h + ' h' + (r ? ' ' + r + ' min' : ''), h + ' ชม.' + (r ? ' ' + r + ' นาที' : '')];
    }
    return [Math.round(m / 1440) + ' days', Math.round(m / 1440) + ' วัน'];
  }
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z]/g, ''); }
  function statusText(s) {
    var plain = String(s || '').replace(/([a-z])([A-Z])/g, '$1 $2');
    return STATUS[norm(s)] || [plain, plain];
  }
  function safeUrl(u) { return /^https:\/\//.test(u || '') ? u : null; }
  function nameOf(id) { return NAMES[id] || [id, id]; }

  /* ---------- What the data says ---------- */
  function split(p) {
    var items = Array.isArray(p.items) ? p.items : [];
    var out = { open: [], paused: [], ongoing: [] };
    items.forEach(function (i) {
      if (norm(i.status) === PAUSED) { out.paused.push(i); }
      /* Still open, but the provider has not posted for days: shown apart from new incidents. */
      else if (i.long_running) { out.ongoing.push(i); }
      else { out.open.push(i); }
    });
    out.stale = !p.sources || !p.sources.length || p.sources.some(function (s) {
      return minutesSince(s.checked_at) > (s.stale_after_minutes || FILE_STALE_MIN);
    });
    /* The oldest reading among the sources is the honest "last checked" time. */
    out.checked = (p.sources || []).map(function (s) { return s.checked_at; }).sort(function (a, b) {
      return (Date.parse(a || '') || 0) - (Date.parse(b || '') || 0);
    })[0];
    return out;
  }

  /* ---------- Drawing ---------- */
  /* One colour per service, used on its label only. Red, green and amber are kept for status. */
  function chip(id) {
    var n = nameOf(id), c = el('span', 'chip' + (NAMES[id] ? ' chip-' + id : ''));
    return n[0] === n[1] ? (c.textContent = n[0], c) : both(c, n[0], n[1]);
  }

  function light(s) {
    if (s.open.length) { return ['bad', plural(s.open.length, 'incident'), 'มีเหตุ ' + s.open.length]; }
    if (s.stale) { return ['off', 'May be old', 'ข้อมูลอาจเก่า']; }
    if (s.ongoing.length) { return ['warn', s.ongoing.length + ' ongoing', 'เหตุต่อเนื่อง ' + s.ongoing.length]; }
    return ['ok', 'No incidents', 'ไม่พบเหตุ'];
  }

  function drawServices(parts) {
    var box = el('ul');
    parts.forEach(function (x) {
      var st = light(x.s), li = box.appendChild(el('li', 'svc'));
      var row = li.appendChild(el('div', 'svc-row'));
      row.appendChild(chip(x.p.id));
      var state = row.appendChild(el('span', 'light light-' + st[0]));
      state.appendChild(el('span', 'dot')).setAttribute('aria-hidden', 'true');
      both(state.appendChild(el('span')), st[1], st[2]);
      function sub(en, th) { both(li.appendChild(el('p', 'svc-note')), en, th); }
      if (x.p.id === 'ms_consumer') { sub('and consumer services', 'และบริการผู้ใช้ทั่วไป'); }
      if (x.s.ongoing.length && st[0] !== 'warn') { sub(x.s.ongoing.length + ' ongoing', 'เหตุต่อเนื่อง ' + x.s.ongoing.length); }
      if (x.s.stale) {
        var a = ago(x.s.checked);
        sub(x.s.checked ? 'Last read ' + a[0] : 'Not read yet', x.s.checked ? 'อ่านได้ล่าสุด ' + a[1] : a[1]);
      }
      if (x.s.paused.length) {
        var d = li.appendChild(el('details', 'fold'));
        d.id = 'paused-' + x.p.id;
        both(d.appendChild(el('summary')), 'Investigation suspended: ' + x.s.paused.length, 'พักการตรวจสอบ ' + x.s.paused.length + ' รายการ');
        var ul = d.appendChild(el('ul'));
        x.s.paused.forEach(function (i) {
          var item = ul.appendChild(el('li'));
          item.appendChild(title(i));
          var m = item.appendChild(el('p', 'meta'));
          facts(m, [place(i), code(i)]);
          if (valid(i.updated_at)) { fact(m, 'updated ', 'อัปเดต ', timeTag(i.updated_at)); }
        });
      }
    });
    if (box.innerHTML === lastCards) { return; }
    lastCards = box.innerHTML;
    /* Keep an opened list open, and the keyboard focus in place, when the rows are redrawn. */
    var old = $('cards'), focus = document.activeElement && document.activeElement.parentNode;
    var focusId = focus && focus.tagName === 'DETAILS' && old.contains(focus) ? focus.id : '';
    box.querySelectorAll('details').forEach(function (d) { d.open = !!($(d.id) && $(d.id).open); });
    old.replaceChildren.apply(old, Array.prototype.slice.call(box.childNodes));
    if (focusId && $(focusId)) { $(focusId).firstChild.focus(); }
  }

  function title(i) {
    var url = safeUrl(i.url), t = el(url ? 'a' : 'span', 'entry-title');
    if (url) { t.href = url; t.rel = 'noopener'; }
    if (i.title) { t.appendChild(el('bdi', '', i.title)); }
    else { both(t, 'No title given by the source', 'ต้นทางไม่ได้ระบุหัวข้อ'); }
    return t;
  }
  function place(i) {
    var n = nameOf(PROVIDER_OF[i.source] || i.source)[0];
    return [i.service === 'multipleservices' ? 'multiple services' : i.service, i.region].filter(function (v) {
      return v && v !== n && v !== n + ' suite';
    }).join(', ');
  }
  function code(i) { return /^[A-Z]{2}\d{5,8}$/.test(i.id || '') ? i.id : ''; }
  function fact(box, en, th, node) {
    var s = box.appendChild(el('span'));
    both(s, en, th);
    if (node) { s.appendChild(node); }
  }
  function facts(box, list) { list.forEach(function (v) { if (v) { box.appendChild(el('span', '', v)); } }); }
  function copyNote(box, i) { if (i.source === 'upenn') { fact(box, 'UPenn copy', 'สำเนาจาก UPenn'); } }

  function drawBoxes(id, listId, items, tone) {
    var list = $(listId);
    list.replaceChildren();
    items.forEach(function (i) {
      var st = statusText(i.status);
      var li = list.appendChild(el('li', 'box box-' + tone));
      var top = li.appendChild(el('p', 'box-top'));
      top.appendChild(chip(PROVIDER_OF[i.source] || i.source));
      facts(top, [place(i)]);
      if (i.status) { both(top.appendChild(el('strong')), st[0], st[1]); }
      li.appendChild(el('h3')).appendChild(title(i));
      var m = li.appendChild(el('p', 'meta'));
      if (valid(i.started_at)) { fact(m, 'started ', 'เริ่ม ', timeTag(i.started_at)); }
      if (valid(i.updated_at)) { fact(m, 'updated ', 'อัปเดต ', timeTag(i.updated_at)); }
      facts(m, [code(i)]);
      copyNote(m, i);
    });
    $(id).hidden = !items.length;
  }

  function drawHistory(items) {
    var box = $('history-list'), last = '', ul;
    box.replaceChildren();
    items.forEach(function (i) {
      if (!valid(i.closed_at)) { return; }
      var d = new Date(i.closed_at);
      if (d.toDateString() !== last) {
        last = d.toDateString();
        var g = box.appendChild(el('section', 'day')), w = day(i.closed_at);
        if (sameDay(d, new Date(now()))) { w = ['Today', 'วันนี้']; }
        both(g.appendChild(el('h3')), w[0], w[1]);
        ul = g.appendChild(el('ul'));
      }
      var li = ul.appendChild(el('li'));
      var t = li.appendChild(el('time', 'day-time', clock(i.closed_at)));
      t.setAttribute('datetime', i.closed_at);
      var body = li.appendChild(el('div')), m = body.appendChild(el('p', 'meta'));
      m.appendChild(chip(PROVIDER_OF[i.source] || i.source));
      facts(m, [place(i)]);
      var n = i.first_seen_at && span(i.first_seen_at, i.closed_at);
      if (n) { fact(m, 'detected to closed: ' + n[0], 'พบเหตุ–ปิดเหตุ ' + n[1]); }
      if (norm(i.status) === 'falsepositive') { fact(m, STATUS.falsepositive[0], STATUS.falsepositive[1]); }
      facts(m, [code(i)]);
      copyNote(m, i);
      body.appendChild(title(i));
    });
    $('history-none').hidden = !!box.childNodes.length;
  }

  function drawLists(parts) {
    var open = [], ongoing = [];
    parts.forEach(function (x) { open = open.concat(x.s.open); ongoing = ongoing.concat(x.s.ongoing); });
    drawBoxes('open', 'open-list', open, 'bad');
    drawBoxes('ongoing', 'ongoing-list', ongoing, 'warn');
    drawHistory(data.history || []);
    $('version').textContent = 'cloud-status-watch v' + (data.version || '?');
  }

  function drawSummary(parts) {
    var open = 0, ongoing = 0, stale = 0, kind, en, th;
    parts.forEach(function (x) { open += x.s.open.length; ongoing += x.s.ongoing.length; stale += x.s.stale ? 1 : 0; });
    var old = minutesSince(data.checked_at) > FILE_STALE_MIN;
    if (old) {
      kind = 'off'; en = 'Data may be out of date'; th = 'ข้อมูลอาจไม่ล่าสุด';
      if (open) { en += ' · last seen: ' + plural(open, 'open incident'); th += ' · ล่าสุดมีเหตุ ' + open + ' รายการ'; }
    } else if (open) {
      kind = 'bad'; en = plural(open, 'open incident'); th = 'มีเหตุ ' + open + ' รายการ';
      if (ongoing) { en += ' · ' + ongoing + ' ongoing'; th += ' · เหตุต่อเนื่อง ' + ongoing + ' รายการ'; }
    } else if (stale) {
      kind = 'off'; en = 'Some data may be out of date'; th = 'ข้อมูลบางส่วนอาจไม่ล่าสุด';
    } else if (ongoing) {
      kind = 'warn'; en = 'No new incidents · ' + ongoing + ' ongoing'; th = 'ไม่พบเหตุใหม่ · เหตุต่อเนื่อง ' + ongoing + ' รายการ';
    } else {
      kind = 'ok'; en = 'No announced incidents'; th = 'ไม่พบเหตุที่ประกาศ';
    }
    headline(kind, en, th);
    var a = ago(data.checked_at), c = $('checked');
    c.replaceChildren();
    both(c, a[0], a[1]);
    $('checked-line').hidden = false;
  }

  /* Only touch the live region when the message changes, so screen readers are not interrupted. */
  function headline(kind, en, th) {
    var box = $('summary');
    if (box.getAttribute('data-key') === kind + en) { return; }
    box.setAttribute('data-key', kind + en);
    box.className = 'summary summary-' + kind;
    box.replaceChildren(icon(kind));
    both(box, en, th);
  }

  function draw(listsToo) {
    $('load-error').hidden = !failed;
    if (!data) {
      if (failed) { headline('off', 'Status data is not available right now', 'ยังโหลดข้อมูลสถานะไม่ได้ในขณะนี้'); }
      return;
    }
    var parts = data.providers.map(function (p) { return { p: p, s: split(p) }; });
    drawSummary(parts);
    drawServices(parts);
    if (listsToo) { drawLists(parts); }
    $('services').hidden = false;
    $('history').hidden = false;
  }

  /* ---------- Loading ---------- */
  function load() {
    if (loading) { return; }
    loading = true;
    lastTry = Date.now();
    fetch(API, { headers: { accept: 'application/json' } }).then(function (res) {
      var served = Date.parse(res.headers.get('date') || '');
      /* Correct a visitor clock that is clearly wrong; a cached answer can be 1 minute old. */
      if (!isNaN(served)) { var off = served - Date.now(); skew = Math.abs(off) > 120000 ? off : 0; }
      return res.text().then(function (text) {
        if (!res.ok) { throw new Error(String(res.status)); }
        return text;
      });
    }).then(function (text) {
      var next = JSON.parse(text);
      if (next.schema !== SCHEMA || !Array.isArray(next.providers)) { throw new Error('format'); }
      var changed = text !== raw;
      raw = text;
      data = next;
      failed = false;
      draw(changed);
    }).catch(function () {
      failed = true;       /* keep what we have; it turns grey by itself once it is too old */
      draw(false);
    }).then(function () { loading = false; });
  }

  function tick() {
    if (document.hidden) { return; }
    if (Date.now() - lastTry >= POLL_MS) { load(); }
    if (data) { draw(false); }
  }

  load();
  setInterval(tick, TICK_MS);
  document.addEventListener('visibilitychange', tick);
})();
