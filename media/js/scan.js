(() => {
  if (!matchMedia('(pointer:fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const G = '.:-=+*#%@', CELL = 11, R = 78;
  function setup(host) {
    const imgs = host.querySelectorAll(':scope > img, :scope > picture > img, :scope > img.color');
    const img = imgs[0]; if (!img) return;
    const anchor = imgs[imgs.length - 1].closest('picture') || imgs[imgs.length - 1];
    const cv = document.createElement('canvas'); cv.className = 'scan'; cv.setAttribute('aria-hidden', 'true');
    anchor.insertAdjacentElement('afterend', cv);
    let ctx, cols = 0, rows = 0, lum = null, heat = null, dpr = 1, w = 0, h = 0, raf = 0, px = null, py = null;
    function sample() {
      const r = host.getBoundingClientRect(); w = r.width; h = r.height; if (!w || !h) return;
      dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx = cv.getContext('2d'); cols = Math.ceil(w / CELL); rows = Math.ceil(h / CELL); heat = new Float32Array(cols * rows); lum = null;
      const iw = img.naturalWidth, ih = img.naturalHeight; if (!iw) return;
      const ir = img.getBoundingClientRect(); const s = Math.max(ir.width / iw, ir.height / ih); const dw = iw * s, dh = ih * s;
      const pos = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
      const ox = ir.left - r.left + (ir.width - dw) * (isNaN(pos[0]) ? .5 : pos[0]), oy = ir.top - r.top + (ir.height - dh) * (isNaN(pos[1]) ? .5 : pos[1]);
      try { const o = document.createElement('canvas'); o.width = cols; o.height = rows; const c = o.getContext('2d', { willReadFrequently: true });
        c.fillStyle = '#000'; c.fillRect(0, 0, cols, rows); c.drawImage(img, ox / CELL, oy / CELL, dw / CELL, dh / CELL);
        const d = c.getImageData(0, 0, cols, rows).data; lum = new Float32Array(cols * rows);
        for (let i = 0; i < lum.length; i++) lum[i] = (d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114) / 255;
      } catch (e) { lum = null; }
    }
    function stamp(x, y, k) {
      const c0 = Math.max(0, ((x - R) / CELL) | 0), c1 = Math.min(cols - 1, ((x + R) / CELL) | 0), r0 = Math.max(0, ((y - R) / CELL) | 0), r1 = Math.min(rows - 1, ((y + R) / CELL) | 0);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
        const dx = c * CELL + CELL / 2 - x, dy = r * CELL + CELL / 2 - y, d = Math.sqrt(dx * dx + dy * dy) / R; if (d >= 1) continue;
        const v = (1 - d) * (1 - d) * k * (.75 + Math.random() * .5); const i = r * cols + c; heat[i] = Math.min(1, heat[i] + v);
      }
    }
    function frame() {
      raf = 0; if (!ctx) return; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      ctx.font = (CELL - 1) + 'px "IBM Plex Mono", ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      let live = false;
      for (let i = 0; i < heat.length; i++) { let v = heat[i]; if (v < .015) { heat[i] = 0; continue; }
        live = true; v *= .968; heat[i] = v; const x = (i % cols) * CELL, y = ((i / cols) | 0) * CELL;
        ctx.fillStyle = 'rgba(10,10,10,' + (v * .62).toFixed(3) + ')'; ctx.fillRect(x, y, CELL, CELL);
        const L = lum ? lum[i] : .5; const g = G[Math.min(G.length - 1, (L * G.length) | 0)];
        ctx.fillStyle = 'rgba(244,243,239,' + Math.min(1, v * 1.3).toFixed(3) + ')'; ctx.fillText(g, x + CELL / 2, y + CELL / 2 + .5);
      }
      if (live) raf = requestAnimationFrame(frame);
    }
    host.addEventListener('pointermove', e => {
      if (!heat || !cols) sample(); if (!heat) return;
      const r = host.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (px === null) { px = x; py = y; }
      const dist = Math.hypot(x - px, y - py), steps = Math.max(1, Math.ceil(dist / 14));
      for (let s = 1; s <= steps; s++) stamp(px + (x - px) * s / steps, py + (y - py) * s / steps, .42);
      px = x; py = y; if (!raf) raf = requestAnimationFrame(frame);
    });
    host.addEventListener('pointerleave', () => { px = py = null; });
    if (img.complete) sample(); else img.addEventListener('load', sample, { once: true });
    new ResizeObserver(() => sample()).observe(host);
  }


  // ambient: a real xxd-style hex dump of the content under the cursor
  (function ambient() {
    const FS = 10, LH = 14, RXB = 120, RYB = 46, BW = 70;
    const cv = document.createElement('canvas'); cv.className = 'scan-amb'; cv.setAttribute('aria-hidden', 'true');
    Object.assign(cv.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: '90' });
    document.body.appendChild(cv);
    let ctx, w, h, dpr, CW = 6, raf = 0, px = null, py = null;
    const cells = new Map(), srcs = [], srcIdx = new WeakMap(), enc = new TextEncoder();
    const FONT = FS + 'px "IBM Plex Mono", ui-monospace, monospace';
    function size() { w = innerWidth; h = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = w * dpr; cv.height = h * dpr; ctx = cv.getContext('2d'); ctx.font = FONT; CW = ctx.measureText('0').width || 6; }
    size(); addEventListener('resize', size);
    const DARK = '.band, .safe, .dark, .stats, .site-footer, .err, .mediab, .stage';
    const HOST = '.plate .img, .band, .err, .stage';
    const TEXTY = 'h1, h2, h3, h4, p, li, dt, dd, a, td, th, figcaption, label, button';
    const hx = n => n.toString(16).padStart(2, '0');
    function photoSource(host) {
      let id = srcIdx.get(host); const r = host.getBoundingClientRect();
      const cols = Math.max(1, Math.floor(r.width / CW)), rows = Math.max(1, Math.floor(r.height / LH));
      if (id === undefined || srcs[id].cols !== cols || srcs[id].rows !== rows) {
        const img = host.querySelector(':scope > img, :scope > picture > img'); let lum = null, bytes;
        try { if (img && img.naturalWidth) { const o = document.createElement('canvas'); o.width = cols; o.height = rows; const c = o.getContext('2d', { willReadFrequently: true });
          const ir = img.getBoundingClientRect(), iw = img.naturalWidth, ih = img.naturalHeight, sc = Math.max(ir.width / iw, ir.height / ih), dw = iw * sc, dh = ih * sc;
          const pos = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
          const ox = ir.left - r.left + (ir.width - dw) * (isNaN(pos[0]) ? .5 : pos[0]), oy = ir.top - r.top + (ir.height - dh) * (isNaN(pos[1]) ? .5 : pos[1]);
          c.fillStyle = '#000'; c.fillRect(0, 0, cols, rows); c.drawImage(img, ox / CW, oy / LH, dw / CW, dh / LH);
          const d = c.getImageData(0, 0, cols, rows).data; lum = new Float32Array(cols * rows); bytes = new Uint8Array(cols * rows);
          for (let i = 0; i < lum.length; i++) { const L = d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114; lum[i] = L / 255; bytes[i] = L | 0; } } } catch (e) { lum = null; }
        if (!bytes) bytes = enc.encode('LESIS');
        const s = { el: host, bytes, lum, cols, rows, photo: true };
        if (id === undefined) { id = srcs.length; srcs.push(s); srcIdx.set(host, id); } else srcs[id] = s;
      }
      const s = srcs[id]; s.r0 = Math.floor((r.top + scrollY) / LH); s.c0 = Math.floor(r.left / CW); s.nb = Math.max(1, Math.floor(r.width / CW / BW));
      return id;
    }
    function source(t) {
      const el = (t.closest(TEXTY) && t.closest(TEXTY).innerText.trim().length > 2 ? t.closest(TEXTY) : null) || t.closest('section, header, footer, main') || document.body;
      let id = srcIdx.get(el);
      if (id === undefined) { const bytes = enc.encode(el.innerText.replace(/\s+/g, ' ').trim() || 'LESIS'); id = srcs.length; srcs.push({ el, bytes }); srcIdx.set(el, id); }
      const s = srcs[id], r = s.el.getBoundingClientRect();
      s.r0 = Math.floor((r.top + scrollY) / LH); s.c0 = Math.floor(r.left / CW); s.nb = Math.max(1, Math.floor(r.width / CW / BW));
      return id;
    }
    function glyph(cell) {
      const s = srcs[cell.s], dr = cell.r - s.r0, dc = cell.c - s.c0;
      const line = Math.max(0, dr), blk = Math.max(0, Math.floor(dc / BW)), k = ((dc % BW) + BW) % BW;
      const n = s.bytes.length, base = ((line * s.nb + blk) * 16) % Math.max(16, Math.ceil(n / 16) * 16);
      if (k < 8) return [base.toString(16).padStart(8, '0')[k], .55];
      if (k === 8) return [':', .55];
      if (k === 9 || k >= 67) return [' ', 0];
      if (k < 50) { const q = k - 10, grp = (q / 5) | 0, p = q % 5; if (p === 4) return [' ', 0]; const bi = base + grp * 2 + (p >> 1); return [bi < n ? hx(s.bytes[bi])[p & 1] : ' ', 1]; }
      if (k === 50) return [' ', 0];
      const bi = base + (k - 51); if (bi >= n) return [' ', 0]; const b = s.bytes[bi]; return [b >= 32 && b < 127 ? String.fromCharCode(b) : '.', 1.25];
    }
    function stamp(x, y, sid, dark, small) {
      const ph = srcs[sid] && srcs[sid].photo; const RX = small ? 34 : ph ? 130 : RXB, RY = small ? 7 : ph ? 60 : RYB, K = small ? .1 : ph ? .32 : .2;
      const py0 = y + scrollY, rr0 = Math.floor((py0 - RY) / LH), rr1 = Math.floor((py0 + RY) / LH), cc0 = Math.floor((x - RX) / CW), cc1 = Math.floor((x + RX) / CW);
      for (let r = rr0; r <= rr1; r++) for (let c = Math.max(0, cc0); c <= cc1; c++) {
        const dx = (c * CW + CW / 2 - x) / RX, dy = (r * LH + LH / 2 - py0) / RY, d = Math.sqrt(dx * dx + dy * dy); if (d >= 1) continue;
        const key = r * 4096 + c; let cell = cells.get(key);
        if (!cell) { cell = { r, c, v: 0, s: sid, d: dark }; cells.set(key, cell); }
        else if (cell.v < .05) { cell.s = sid; cell.d = dark; }
        cell.v = Math.min(small ? .45 : 1, cell.v + (1 - d) * (1 - d) * K);
      }
    }
    function frame() {
      raf = 0; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.font = FONT; ctx.textBaseline = 'middle';
      const oy = scrollY;
      for (const [key, cell] of cells) {
        cell.v *= .945; if (cell.v < .02) { cells.delete(key); continue; }
        const y = cell.r * LH + LH / 2 - oy; if (y < -LH || y > h + LH) continue;
        const [g, m] = glyph(cell); const src = srcs[cell.s];
        if (src.photo) {
          const lc = cell.c - src.c0, lr = cell.r - src.r0; const L = src.lum && lc >= 0 && lr >= 0 && lc < src.cols && lr < src.rows ? src.lum[lr * src.cols + lc] : .5;
          ctx.fillStyle = 'rgba(10,10,10,' + (cell.v * .5).toFixed(3) + ')'; ctx.fillRect(cell.c * CW, y - LH / 2, CW + .5, LH);
          if (!m || g === ' ') continue;
          ctx.fillStyle = 'rgba(244,243,239,' + Math.min(1, cell.v * m * (.3 + .9 * L)).toFixed(3) + ')'; ctx.fillText(g, cell.c * CW, y); continue;
        }
        if (!m || g === ' ') continue;
        const a = Math.min(1, cell.v * m);
        ctx.fillStyle = cell.d ? 'rgba(244,243,239,' + (a * .62).toFixed(3) + ')' : 'rgba(10,10,10,' + (a * .44).toFixed(3) + ')';
        ctx.fillText(g, cell.c * CW, y);
      }
      if (cells.size) raf = requestAnimationFrame(frame);
    }
    addEventListener('scroll', () => { if (cells.size && !raf) raf = requestAnimationFrame(frame); }, { passive: true });
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const t = e.target instanceof Element ? e.target : null; if (!t) return;
      const host = t.closest(HOST); const onText = !!(t.closest(TEXTY) && t.closest(TEXTY).innerText.trim().length > 2);
      const usePhoto = host && !onText;
      const sid = usePhoto ? photoSource(host) : source(t), dark = !!t.closest(DARK), small = onText;
      const x = e.clientX, y = e.clientY; if (px === null) { px = x; py = y; }
      const dist = Math.hypot(x - px, y - py), steps = Math.max(1, Math.ceil(dist / 16));
      for (let s = 1; s <= steps; s++) stamp(px + (x - px) * s / steps, py + (y - py) * s / steps, sid, dark, small);
      px = x; py = y; if (!raf) raf = requestAnimationFrame(frame);
    }, { passive: true });
    document.addEventListener('pointerleave', () => { px = py = null; });
  })();
  const go = () => {};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();