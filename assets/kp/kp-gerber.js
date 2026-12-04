/* Gerber / Excellon quick reader. Runs entirely in the browser; files are never uploaded.
   Reads: board size (outline bbox), copper layer count, drill hit count and minimum drill size. */
(function () {
  var KP = window.KP = window.KP || {};
  var LIM = { files: 300, perFile: 30 * 1024 * 1024, total: 120 * 1024 * 1024 };

  // ---------- zip (stored / deflate) ----------
  function u16(d, o) { return d.getUint16(o, true); }
  function u32(d, o) { return d.getUint32(o, true); }

  function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('nostream'));
    var ds = new DecompressionStream('deflate-raw');
    var w = ds.writable.getWriter(); w.write(bytes); w.close();
    return new Response(ds.readable).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }

  function readZip(buf) {
    var d = new DataView(buf), u8 = new Uint8Array(buf), i, eocd = -1;
    for (i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) {
      if (u32(d, i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) return Promise.reject(new Error('badzip'));
    var n = u16(d, eocd + 10), off = u32(d, eocd + 16), list = [], total = 0;
    if (n > LIM.files) return Promise.reject(new Error('toomany'));
    for (i = 0; i < n; i++) {
      if (u32(d, off) !== 0x02014b50) break;
      var method = u16(d, off + 10), csize = u32(d, off + 20), usize = u32(d, off + 24);
      var nl = u16(d, off + 28), el = u16(d, off + 30), cl = u16(d, off + 32), lo = u32(d, off + 42);
      var name = new TextDecoder().decode(u8.subarray(off + 46, off + 46 + nl));
      off += 46 + nl + el + cl;
      if (/\/$/.test(name) || /^__MACOSX\//.test(name) || /(^|\/)\./.test(name)) continue;
      if (usize > LIM.perFile) continue;
      total += usize;
      if (total > LIM.total) return Promise.reject(new Error('toobig'));
      list.push({ name: name, method: method, csize: csize, lo: lo });
    }
    return Promise.all(list.map(function (e) {
      var ds = e.lo + 30 + u16(d, e.lo + 26) + u16(d, e.lo + 28);
      var raw = u8.subarray(ds, ds + e.csize);
      var p = e.method === 0 ? Promise.resolve(raw) : e.method === 8 ? inflateRaw(raw) : Promise.resolve(null);
      return p.then(function (b) { return b ? { name: e.name.split('/').pop(), text: new TextDecoder('utf-8').decode(b) } : null; })
        .catch(function () { return null; });
    })).then(function (a) { return a.filter(Boolean); });
  }

  // ---------- Gerber ----------
  function tokens(text) {
    var out = [], i = 0, n = text.length;
    while (i < n) {
      var c = text.charAt(i);
      if (c === ' ' || c === '\n' || c === '\r' || c === '\t') { i++; continue; }
      if (c === '%') {
        var j = text.indexOf('%', i + 1); if (j < 0) j = n;
        text.slice(i + 1, j).split('*').forEach(function (t) { t = t.trim(); if (t) out.push({ ext: true, s: t }); });
        i = j + 1;
      } else {
        var k = text.indexOf('*', i); if (k < 0) k = n;
        var s = text.slice(i, k).replace(/\s+/g, ''); if (s) out.push({ ext: false, s: s });
        i = k + 1;
      }
    }
    return out;
  }

  function parseGerber(text) {
    var info = { fn: null, bbox: null, ok: false };
    var intD = 2, decD = 4, trail = false, unit = 'mm', abs = true;
    var x = 0, y = 0, mode = 1, quad = 75, hasCoord = false;
    var bb = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    function add(px, py) { if (px < bb.x0) bb.x0 = px; if (px > bb.x1) bb.x1 = px; if (py < bb.y0) bb.y0 = py; if (py > bb.y1) bb.y1 = py; }
    function num(s) {
      var neg = /^[-+]/.test(s), v = s.replace(/^[-+]/, '');
      if (v.indexOf('.') >= 0) return (neg ? -1 : 1) * parseFloat(v);
      var tot = intD + decD;
      if (trail) while (v.length < tot) v += '0'; else while (v.length < tot) v = '0' + v;
      return (neg ? -1 : 1) * parseFloat(v.slice(0, v.length - decD) + '.' + v.slice(v.length - decD));
    }
    var toks = tokens(text);
    toks.forEach(function (t) {
      var s = t.s, m;
      if (t.ext) {
        if ((m = /^FS([LT])([AI])X(\d)(\d)Y(\d)(\d)/.exec(s))) { trail = m[1] === 'T'; abs = m[2] === 'A'; intD = +m[3]; decD = +m[4]; info.ok = true; }
        else if (s === 'MOMM') unit = 'mm';
        else if (s === 'MOIN') unit = 'in';
        else if ((m = /^TF\.FileFunction,(.*)$/.exec(s))) info.fn = m[1].split(',');
        return;
      }
      if (/^G0?4/.test(s)) return;                  // comment
      var gm = /^G(\d+)/.exec(s);
      if (gm) {
        var g = +gm[1];
        if (g === 1 || g === 2 || g === 3) mode = g;
        else if (g === 74 || g === 75) quad = g;
        else if (g === 36 || g === 37) return;
        s = s.replace(/^G\d+/, '');
        var gm2 = /^G(\d+)/.exec(s); if (gm2) { var g2 = +gm2[1]; if (g2 >= 1 && g2 <= 3) mode = g2; s = s.replace(/^G\d+/, ''); }
      }
      if (!/[XYD]/.test(s)) return;
      var mx = /X([-+]?[\d.]+)/.exec(s), my = /Y([-+]?[\d.]+)/.exec(s);
      var mi = /I([-+]?[\d.]+)/.exec(s), mj = /J([-+]?[\d.]+)/.exec(s), md = /D0?([123])(?!\d)/.exec(s);
      var nx = mx ? num(mx[1]) : (abs ? x : 0), ny = my ? num(my[1]) : (abs ? y : 0);
      if (!abs) { nx = x + (mx ? num(mx[1]) : 0); ny = y + (my ? num(my[1]) : 0); }
      var op = md ? +md[1] : null;
      if (op === 1) {
        if (mode === 1 || !(mi || mj)) { if (hasCoord) add(x, y); add(nx, ny); }
        else {
          var di = mi ? num(mi[1]) : 0, dj = mj ? num(mj[1]) : 0, cands = [];
          if (quad === 75) cands = [[x + di, y + dj]];
          else [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (sg) { cands.push([x + sg[0] * Math.abs(di), y + sg[1] * Math.abs(dj)]); });
          var best = null;
          cands.forEach(function (c) {
            var r1 = Math.hypot(x - c[0], y - c[1]), r2 = Math.hypot(nx - c[0], ny - c[1]);
            var e = Math.abs(r1 - r2); if (!best || e < best.e) best = { c: c, e: e, r: r1 };
          });
          var cx = best.c[0], cy = best.c[1], r = best.r;
          var a0 = Math.atan2(y - cy, x - cx), a1 = Math.atan2(ny - cy, nx - cx);
          var ccw = mode === 3, da = a1 - a0;
          if (ccw && da <= 0) da += 2 * Math.PI;
          if (!ccw && da >= 0) da -= 2 * Math.PI;
          if (Math.abs(da) < 1e-9 && (x !== nx || y !== ny) === false) da = ccw ? 2 * Math.PI : -2 * Math.PI;   // full circle
          for (var k = 0; k <= 48; k++) { var a = a0 + da * k / 48; add(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
        }
        hasCoord = true;
      } else if (op === 3) { add(nx, ny); hasCoord = true; }
      else if (op === 2) { hasCoord = true; }
      else if (mx || my) { add(nx, ny); hasCoord = true; }
      x = nx; y = ny;
    });
    var k = unit === 'in' ? 25.4 : 1;
    if (bb.x1 > bb.x0 || bb.y1 > bb.y0) info.bbox = { w: (bb.x1 - bb.x0) * k, h: (bb.y1 - bb.y0) * k };
    return info;
  }

  // ---------- Excellon ----------
  function parseDrill(text) {
    var metric = true, hdr = true, tools = {}, cur = null, hits = {}, lines = text.split(/\r?\n/), tf = null, m, fmtDec = null;
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].trim(); if (!l) continue;
      if (/^;/.test(l)) { if ((m = /TF\.FileFunction,(.*)$/.exec(l))) tf = m[1]; continue; }
      if (/^(METRIC|M71)/.test(l)) metric = true;
      else if (/^(INCH|M72)/.test(l)) metric = false;
      if (hdr && (m = /^T(\d+).*?C([\d.]+)/.exec(l))) { tools[+m[1]] = parseFloat(m[2]); continue; }
      if (/^(%|M95)/.test(l)) { hdr = false; continue; }
      if (/^M48/.test(l)) { hdr = true; continue; }
      if ((m = /^T(\d+)$/.exec(l)) || (m = /^T(\d+)(?![\d.]*C)/.exec(l))) { cur = +m[1]; hdr = false; if (!hits[cur]) hits[cur] = 0; continue; }
      if (!hdr && cur != null && /^[XY]/.test(l)) {
        if (/G85/.test(l)) { hits[cur] += 1; } else hits[cur] += 1;
      }
    }
    var total = 0, min = Infinity;
    Object.keys(hits).forEach(function (t) {
      total += hits[t];
      var dia = tools[t]; if (dia && hits[t] > 0) { var mm = metric ? dia : dia * 25.4; if (mm < min) min = mm; }
    });
    return { holes: total, min: isFinite(min) ? min : null, fn: tf, plated: tf ? (/NonPlated|NPTH/i.test(tf) ? 'np' : (/Plated|PTH/i.test(tf) ? 'p' : null)) : null };
  }

  // ---------- classification ----------
  function nameRole(n) {
    var s = n.toLowerCase(), m;
    if (/(edge[._-]?cuts?|board[._-]?outline|outline|profile)/.test(s) || /\.(gko)$/.test(s)) return { role: 'outline', pri: 2 };
    if (/\.(gm1|gml|gm\d+)$/.test(s)) return { role: 'outline', pri: 1 };
    if (/(^|[._-])f[._]cu|top[._-]?layer|\.gtl$|\.cmp$/.test(s)) return { role: 'copper', side: 'top' };
    if (/(^|[._-])b[._]cu|bottom[._-]?layer|\.gbl$|\.sol$/.test(s)) return { role: 'copper', side: 'bottom' };
    if ((m = /in(\d+)[._]cu/.exec(s)) || (m = /inner[._-]?layer[._-]?(\d+)/.exec(s)) || (m = /\.gp?(\d+)$/.exec(s))) return { role: 'copper', side: 'inner', idx: +m[1] };
    if (/(mask|\.gts$|\.gbs$|\.stc$|\.sts$)/.test(s)) return { role: 'mask' };
    if (/(silk|legend|\.gto$|\.gbo$|\.plc$|\.pls$)/.test(s)) return { role: 'silk' };
    if (/(paste|\.gtp$|\.gbp$)/.test(s)) return { role: 'paste' };
    return { role: 'other' };
  }

  function analyze(files) {
    var res = { files: [], copper: { top: false, bottom: false, inner: {} }, maxL: 0, outline: null, outlineName: null, drills: [], warns: [], fallbackSize: null };
    var outPri = -1, anyBox = null, maxCopperBox = null;
    files.forEach(function (f) {
      var head = f.text.slice(0, 4000);
      var isDrill = /^\s*M48/.test(head) || /\.(drl|xln|exc|nc)$/i.test(f.name) || (/\.txt$/i.test(f.name) && /(^|\n)\s*(METRIC|INCH|T\d+C)/.test(head) && head.indexOf('%FS') < 0);
      var isGerber = /%FS[LT][AI]/.test(f.text.slice(0, 20000)) || /^G04/m.test(head);
      var entry = { name: f.name, role: 'other' };
      if (isDrill && !isGerber) {
        var d = parseDrill(f.text); entry.role = 'drill'; entry.detail = d; res.drills.push(d);
      } else if (isGerber) {
        var g = parseGerber(f.text), nr = nameRole(f.name), role = nr.role, side = nr.side, idx = nr.idx, pri = nr.pri || 0;
        if (g.fn) {
          var fn0 = g.fn[0];
          if (fn0 === 'Copper') {
            role = 'copper';
            var L = /^L(\d+)$/.exec(g.fn[1] || ''); if (L) res.maxL = Math.max(res.maxL, +L[1]);
            var sd = g.fn[2]; side = sd === 'Top' ? 'top' : sd === 'Bot' ? 'bottom' : 'inner'; idx = L ? +L[1] : idx;
          } else if (fn0 === 'Profile') { role = 'outline'; pri = 3; }
          else if (fn0 === 'Soldermask') role = 'mask'; else if (fn0 === 'Legend') role = 'silk'; else if (fn0 === 'Paste') role = 'paste';
          else if (fn0 === 'Plated' || fn0 === 'NonPlated') { role = 'drill'; }
        }
        entry.role = role;
        if (role === 'copper') {
          if (side === 'top') res.copper.top = true; else if (side === 'bottom') res.copper.bottom = true; else res.copper.inner[idx != null ? idx : f.name] = true;
          if (g.bbox && (!maxCopperBox || g.bbox.w * g.bbox.h > maxCopperBox.w * maxCopperBox.h)) maxCopperBox = g.bbox;
        } else if (role === 'outline' && g.bbox && pri > outPri) { outPri = pri; res.outline = g.bbox; res.outlineName = f.name; }
        if (role !== 'outline' && g.bbox && (!anyBox || g.bbox.w * g.bbox.h > anyBox.w * anyBox.h)) anyBox = g.bbox;
      }
      res.files.push(entry);
    });
    var nIn = Object.keys(res.copper.inner).length;
    var count = (res.copper.top ? 1 : 0) + (res.copper.bottom ? 1 : 0) + nIn;
    res.layers = Math.max(count, res.maxL);
    if (!res.outline && maxCopperBox) { res.fallbackSize = maxCopperBox; res.warns.push('no_outline'); }
    if (!res.drills.length) res.warns.push('no_drill');
    if (!res.layers) res.warns.push('no_copper');
    var sz = res.outline || res.fallbackSize;
    if (sz) {
      res.size = { w: Math.round(sz.w * 100) / 100, h: Math.round(sz.h * 100) / 100 };
      if (Math.max(res.size.w, res.size.h) > 500) res.warns.push('oversize');
      if (Math.min(res.size.w, res.size.h) < 5) res.warns.push('tiny');
    }
    var holes = 0, mn = Infinity;
    res.drills.forEach(function (d) { holes += d.holes; if (d.min != null && d.min < mn) mn = d.min; });
    res.holes = holes; res.minDrill = isFinite(mn) ? Math.round(mn * 1000) / 1000 : null;
    return res;
  }

  KP.gerber = { analyze: analyze, readZip: readZip, parseGerber: parseGerber, parseDrill: parseDrill };

  // ---------- UI ----------
  function init() {
    var root = document.getElementById('fc-tool') || document.getElementById('fc-inline'); if (!root) return;
    var T = KP.fc || {}, esc = KP.esc;
    var inline = !!document.getElementById('quote-form') && !!document.getElementById('fc-inline');
    var drop = document.getElementById('fc-drop'), input = document.getElementById('fc-input'), out = document.getElementById('fc-out');

    function readFiles(list) {
      var arr = Array.prototype.slice.call(list);
      if (!arr.length) return Promise.resolve([]);
      var zips = arr.filter(function (f) { return /\.zip$/i.test(f.name); });
      var loose = arr.filter(function (f) { return !/\.zip$/i.test(f.name) && f.size <= LIM.perFile; });
      var jobs = zips.map(function (z) { return z.arrayBuffer().then(readZip); });
      jobs.push(Promise.all(loose.map(function (f) { return f.text().then(function (t) { return { name: f.name, text: t }; }); })));
      return Promise.all(jobs).then(function (parts) { return [].concat.apply([], parts); });
    }

    function renderInline(r) {
      if (!r.files.length) { out.innerHTML = '<div class="notice warn">' + esc(T.empty) + '</div>'; out.hidden = false; return; }
      var layerOk = [1, 2, 4, 6, 8, 10];
      var layerFill = r.layers ? (layerOk.indexOf(r.layers) >= 0 ? r.layers : (r.layers < 10 ? r.layers + 1 : null)) : null;
      var q = {};
      if (r.size) { q.length = String(r.size.w); q.width = String(r.size.h); q.unit = 'mm'; }
      if (layerFill) q.layer = String(layerFill);
      if (r.layers && layerFill !== r.layers) r.warns.push('odd_layers');
      if (r.layers > 10) r.warns.push('too_many_layers');
      var filled = Object.keys(q).length > 0;
      if (filled && KP.fillForm) KP.fillForm(q);
      var h = '<div class="notice ' + (filled ? 'ok' : 'warn') + '"><p>' + esc(filled ? T.applied : T.applied_none) + '</p>';
      var bits = [];
      if (r.size) bits.push(esc(T.size) + ': ' + r.size.w + ' × ' + r.size.h + ' mm' + (r.outline ? '' : ' (' + esc(T.estimate) + ')'));
      if (r.layers) bits.push(esc(T.layers) + ': ' + r.layers + ' ' + esc(T.layer_unit));
      if (r.holes) bits.push(esc(T.holes) + ': ' + r.holes + (r.minDrill ? ' / ' + esc(T.min_drill) + ' ' + r.minDrill + ' mm' : ''));
      if (bits.length) h += '<p class="small">' + bits.join(' ・ ') + '</p>';
      if (r.warns.length) h += '<ul class="fc-warns">' + r.warns.map(function (k) { return '<li>' + esc(T.warn[k] || k) + '</li>'; }).join('') + '</ul>';
      h += '</div>';
      out.innerHTML = h; out.hidden = false;
      if (window.kpTrack) kpTrack('gerber_read', { layers: r.layers || 0, ok: r.size ? 1 : 0, inline: 1 });
    }

    function render(r) {
      if (inline) return renderInline(r);
      var h = '';
      if (!r.files.length) { out.innerHTML = '<div class="notice warn">' + esc(T.empty) + '</div>'; out.hidden = false; return; }
      var layerOk = [1, 2, 4, 6, 8, 10];
      var layerFill = r.layers ? (layerOk.indexOf(r.layers) >= 0 ? r.layers : (r.layers < 10 ? r.layers + 1 : null)) : null;
      var rows = [];
      rows.push([T.size, r.size ? r.size.w + ' × ' + r.size.h + ' mm' + (r.outline ? '' : ' <span class="tag tag--gray">' + esc(T.estimate) + '</span>') : '—']);
      rows.push([T.layers, r.layers ? r.layers + ' ' + esc(T.layer_unit) : '—']);
      rows.push([T.holes, r.holes ? r.holes + (r.minDrill ? ' / ' + esc(T.min_drill) + ' ' + r.minDrill + ' mm' : '') : '—']);
      h += '<h3>' + esc(T.result_h) + '</h3><table class="fc-table"><tbody>' + rows.map(function (x) { return '<tr><th>' + esc(x[0]) + '</th><td>' + x[1] + '</td></tr>'; }).join('') + '</tbody></table>';
      if (r.layers && layerFill !== r.layers) r.warns.push('odd_layers');
      if (r.layers > 10) r.warns.push('too_many_layers');
      if (r.warns.length) h += '<ul class="fc-warns">' + r.warns.map(function (k) { return '<li>' + esc(T.warn[k] || k) + '</li>'; }).join('') + '</ul>';
      if (r.size && layerFill) {
        var base = (KP.lang === 'en' ? '/en/' : '/');
        var qs = 'length=' + r.size.w + '&width=' + r.size.h + '&unit=mm&qty=10&thickness=1.6&layer=' + layerFill;
        h += '<p><a class="btn" id="fc-go" href="' + esc((KP.base || '') + base + '?' + qs) + '">' + esc(T.go) + '</a></p><p class="small muted">' + esc(T.go_note) + '</p>';
      } else if (r.size) {
        h += '<p class="small muted">' + esc(T.no_fill) + '</p>';
      }
      h += '<details class="fc-files"><summary>' + esc(T.files_h) + ' (' + r.files.length + ')</summary><ul>' + r.files.map(function (f) { return '<li><code>' + esc(f.name) + '</code> — ' + esc(T.role[f.role] || f.role) + '</li>'; }).join('') + '</ul></details>';
      out.innerHTML = h; out.hidden = false;
      if (window.kpTrack) kpTrack('gerber_read', { layers: r.layers || 0, ok: r.size ? 1 : 0 });
    }

    function handle(list) {
      out.hidden = false; out.innerHTML = '<p class="muted">' + esc(T.reading) + '</p>';
      readFiles(list).then(function (files) { render(analyze(files)); })
        .catch(function (e) {
          var k = e && e.message; out.innerHTML = '<div class="notice warn">' + esc(T.err[k] || T.err.generic) + '</div>';
        });
    }

    input.addEventListener('change', function () { handle(input.files); });
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('is-over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('is-over'); }); });
    drop.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files.length) handle(e.dataTransfer.files); });
  }
  document.addEventListener('DOMContentLoaded', init);
})();
