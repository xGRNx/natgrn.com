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
    ms_consumer: ['Outlook.com & consumer services', 'Outlook.com และบริการผู้ใช้ทั่วไป'],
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
    posted: ['Posted', 'ประกาศแล้ว'],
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
  function when(iso) {
    var d = new Date(iso);
    var o = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
    return [d.toLocaleString('en-GB', o), d.toLocaleString('th-TH-u-ca-buddhist', o)];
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
    var out = { open: [], paused: [], notices: [] };
    items.forEach(function (i) {
      if (p.kind === 'notices') { out.notices.push(i); }
      else if (norm(i.status) === PAUSED) { out.paused.push(i); }
      else { out.open.push(i); }
    });
    out.posted = out.notices.filter(function (i) { return norm(i.status) !== 'resolved'; });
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
  function cardState(s) {
    if (s.open.length) { return ['bad', plural(s.open.length, 'open incident'), 'มีเหตุ ' + s.open.length + ' รายการ']; }
    if (s.stale) { return ['off', 'Data may be out of date', 'ข้อมูลอาจไม่ล่าสุด']; }
    if (s.posted.length) { return ['warn', plural(s.posted.length, 'notice') + ' in 24 h', 'มีประกาศใน 24 ชม. ' + s.posted.length + ' รายการ']; }
    if (s.notices.length) { return ['ok', 'Recent notices resolved', 'ประกาศล่าสุดแก้ไขแล้ว']; }
    return ['ok', 'No announced incidents', 'ไม่พบเหตุที่ประกาศ'];
  }

  function drawCards(parts) {
    var box = el('ul');
    parts.forEach(function (x) {
      var st = cardState(x.s), n = nameOf(x.p.id), a = ago(x.s.checked);
      var li = el('li', 'svc svc-' + st[0]);
      both(li.appendChild(el('h3')), n[0], n[1]);
      var line = li.appendChild(el('p', 'svc-state'));
      line.appendChild(icon(st[0]));
      both(line, st[1], st[2]);
      if (x.s.stale && st[0] !== 'off') {
        both(li.appendChild(el('p', 'svc-note')), 'Data may be out of date', 'ข้อมูลอาจไม่ล่าสุด');
      }
      if (x.s.paused.length) {
        both(li.appendChild(el('p', 'svc-note')), x.s.paused.length + ' paused', 'พักการตรวจสอบ ' + x.s.paused.length + ' รายการ');
      }
      both(li.appendChild(el('p', 'svc-time')), x.s.checked ? 'Read ' + a[0] : 'Not read yet', x.s.checked ? 'อ่านเมื่อ ' + a[1] : a[1]);
      box.appendChild(li);
    });
    if (box.innerHTML !== lastCards) {
      lastCards = box.innerHTML;
      $('cards').replaceChildren.apply($('cards'), Array.prototype.slice.call(box.childNodes));
    }
  }

  function entry(i, closed) {
    var li = el('li', 'entry'), n = nameOf(PROVIDER_OF[i.source] || i.source), st = statusText(i.status);
    var top = li.appendChild(el('p', 'entry-top'));
    both(top, n[0], n[1]);
    var place = [i.service, i.region].filter(function (v) { return v && v !== n[0]; }).join(' · ');
    if (place) { top.appendChild(el('span', '', place)); }
    if (/^[A-Z]{2}\d{5,8}$/.test(i.id || '')) { top.appendChild(el('span', '', i.id)); }

    var h = li.appendChild(el('h3')), url = safeUrl(i.url);
    var target = url ? h.appendChild(el('a')) : h;
    if (url) { target.href = url; target.rel = 'noopener'; }
    if (i.title) { var t = el('bdi', '', i.title); target.appendChild(t); }
    else { both(target, 'No title given by the source', 'ต้นทางไม่ได้ระบุหัวข้อ'); }

    var meta = li.appendChild(el('p', 'entry-meta'));
    function fact(en, th, node) {
      var s = meta.appendChild(el('span'));
      both(s, en, th);
      if (node) { s.appendChild(node); }
    }
    if (closed) {
      if (valid(i.closed_at)) { fact('Closed ', 'ปิดเมื่อ ', timeTag(i.closed_at)); }
      var d = i.first_seen_at && span(i.first_seen_at, i.closed_at);
      if (d) { fact('Seen for ' + d[0], 'เห็นเหตุนาน ' + d[1]); }
      if (norm(i.status) === 'falsepositive') { fact(st[0], st[1]); }
    } else {
      if (i.status) { fact(st[0], st[1]); }
      if (valid(i.started_at)) { fact('Started ', 'เริ่ม ', timeTag(i.started_at)); }
      if (valid(i.updated_at)) { fact('Updated ', 'อัปเดต ', timeTag(i.updated_at)); }
    }
    if (i.source === 'upenn') { fact('Third-party copy (UPenn)', 'สำเนาจากบุคคลที่สาม (UPenn)'); }
    return li;
  }
  function fill(id, items, closed) {
    var box = $(id);
    box.replaceChildren();
    items.forEach(function (i) { box.appendChild(entry(i, closed)); });
    box.hidden = !items.length;
  }

  function drawLists(parts) {
    var open = [], paused = [], notices = [];
    parts.forEach(function (x) {
      open = open.concat(x.s.open);
      paused = paused.concat(x.s.paused);
      notices = notices.concat(x.s.notices);
    });
    fill('open-list', open);
    fill('paused-list', paused);
    fill('notice-list', notices);
    fill('history-list', data.history || [], true);
    $('paused').hidden = !paused.length;
    $('paused-count').textContent = '(' + paused.length + ')';
    $('notices').hidden = !notices.length;
    $('history-none').hidden = !!(data.history || []).length;
    $('version').textContent = 'cloud-status-watch v' + (data.version || '?');
  }

  function drawSummary(parts) {
    var open = 0, posted = 0, stale = 0, kind, en, th;
    parts.forEach(function (x) { open += x.s.open.length; posted += x.s.posted.length; stale += x.s.stale ? 1 : 0; });
    var old = minutesSince(data.checked_at) > FILE_STALE_MIN;
    if (old) {
      kind = 'off'; en = 'Data may be out of date'; th = 'ข้อมูลอาจไม่ล่าสุด';
      if (open) { en += ' · last seen: ' + plural(open, 'open incident'); th += ' · ล่าสุดมีเหตุ ' + open + ' รายการ'; }
    } else if (open) {
      kind = 'bad'; en = plural(open, 'open incident'); th = 'มีเหตุ ' + open + ' รายการ';
      if (posted) { en += ' · ' + plural(posted, 'AWS notice'); th += ' · ประกาศ AWS ' + posted + ' รายการ'; }
    } else if (posted) {
      kind = 'warn'; en = plural(posted, 'AWS notice') + ' in the last 24 hours'; th = 'มีประกาศ AWS ใน 24 ชั่วโมง ' + posted + ' รายการ';
    } else if (stale) {
      kind = 'off'; en = 'Some data may be out of date'; th = 'ข้อมูลบางส่วนอาจไม่ล่าสุด';
    } else {
      kind = 'ok'; en = 'No announced incidents'; th = 'ไม่พบเหตุที่ประกาศ';
    }
    headline(kind, en, th);
    var a = ago(data.checked_at), c = $('checked');
    c.replaceChildren();
    both(c, a[0], a[1]);
    /* Do not say "none" when we cannot know. */
    $('open-none').hidden = !!open || old || stale > 0;
    $('open-unknown').hidden = !!open || !(old || stale > 0);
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
    drawCards(parts);
    if (listsToo) { drawLists(parts); }
    $('live').hidden = false;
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
