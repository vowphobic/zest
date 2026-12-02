// @name Lull Lyrics
// @description Lull's lyrics system in Spotify: word-by-word sweep, glowing held notes, spring-smooth scrolling, blur, instrumental dots and Lull's album-tinted live backdrop. Spotify's lyrics, with LRCLIB as backup. Mic button or Ctrl+Alt+L.
// @author Zest (ported from Lull)
// @icon 🎤
// @tags Lyrics, Now Playing, Lull
(async function LullLyrics() {
  const P = await Zest.ready;
  const player = P.PlayerAPI;

  // ============================================================ text + timing helpers (from Lull)
  const CJK_RE = /[぀-ヿㇰ-ㇿ㐀-䶿一-鿿豈-﫿ｦ-ﾟ]/;
  const isCJKChar = (ch) => CJK_RE.test(ch);
  const isCJKWord = (w) => !!w && w.length <= 2 && CJK_RE.test(w);
  const needsSpace = (a, b) => !(isCJKWord(a) || isCJKWord(b));
  const cleanText = (s) => String(s).replace(/[\u0000-\u0008\u000b-\u001f\u007f​-‍⁠﻿]/g, "").replace(/\s+/g, " ").trim();
  const isBlankLyric = (s) => String(s).replace(/[\s♪♫♬♩•·*\-–—_.…~()[\]]+/g, "").length === 0;
  function splitWords(text) {
    const out = [];
    for (const tok of text.split(/\s+/)) {
      if (!tok) continue;
      if (!CJK_RE.test(tok)) { out.push(tok); continue; }
      let run = "";
      for (const ch of tok) { if (CJK_RE.test(ch)) { if (run) { out.push(run); run = ""; } out.push(ch); } else run += ch; }
      if (run) out.push(run);
    }
    return out;
  }
  const VOWELS = /[aeiouyà-ÿœаеёиоуыэюяіїєαεηιουω]+/g;
  function syllables(word) {
    if (!word) return 1;
    let cjk = 0; for (const ch of word) if (CJK_RE.test(ch)) cjk++;
    if (cjk) return cjk;
    const w = word.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");
    if (!w) return 1;
    if (/^\d+$/.test(w)) return Math.min(6, w.length + 1);
    const g = w.match(VOWELS); let n = g ? g.length : 0;
    if (n > 1 && /[^aeiouy]e$/.test(w) && !/[^aeiouy]le$/.test(w)) n--;
    if (!n) n = Math.max(1, Math.round(w.length / 3));
    return Math.min(n, 8);
  }
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const clamp01 = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x);
  const r3 = (x) => Math.round(x * 1000) / 1000;
  function findActiveLine(lines, t) { let lo = 0, hi = lines.length - 1, ans = -1; while (lo <= hi) { const mid = (lo + hi) >> 1; if (lines[mid].start <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1; } return ans; }

  // spread words over a line, weighted by syllables, with punctuation pauses (Lull's interpolateWords)
  function interpolateWords(toks, start, end) {
    if (!toks.length) return [];
    const dur = Math.max(0.1, end - start), last = toks.length - 1;
    const w = toks.map((t, i) => syllables(t) + (i === last ? 0.6 : 0));
    const pauses = toks.map((t, i) => (i === last ? 0 : /[.!?…]["'”’)\]]*$/.test(t) ? 0.7 : /[,;:—–]["'”’)\]]*$/.test(t) ? 0.45 : 0));
    const total = w.reduce((a, b) => a + b, 0) + pauses.reduce((a, b) => a + b, 0);
    const tail = clamp(dur * 0.08, 0.12, 0.6);
    let sweep = Math.min(dur - tail, Math.max(total * 0.34 + 0.3, dur * 0.55));
    if (!(sweep > 0.1)) sweep = dur * 0.9;
    const k = sweep / total;
    let c = start;
    return toks.map((text, i) => { const s = c, e = s + w[i] * k; c = e + pauses[i] * k; return { text, start: r3(s), end: r3(e) }; });
  }

  const INSTRUMENTAL_GAP = 5, LAST_LINE_MAX = 8;
  // timed rows [{time, text, segs}] -> Lull lines with words + instrumental gaps
  function buildLines(rows, dur) {
    rows = rows.filter((r) => Number.isFinite(r.time)).sort((a, b) => a.time - b.time);
    const lines = [];
    for (let i = 0; i < rows.length; i++) {
      const e = rows[i];
      if (!e.text || isBlankLyric(e.text)) continue;
      let j = i + 1; while (j < rows.length && rows[j].time <= e.time + 1e-3) j++;
      const next = rows[j];
      const toks = splitWords(e.text);
      if (!toks.length) continue;
      const est = clamp(toks.reduce((s, w) => s + syllables(w), 0) * 0.36 + 1.2, 2, 9);
      let end;
      if (!next) end = dur > e.time + 0.5 ? Math.min(dur, e.time + LAST_LINE_MAX) : e.time + LAST_LINE_MAX;
      else if (!next.text || isBlankLyric(next.text)) end = next.time;
      else end = Math.min(next.time, e.time + Math.max(6, est * 2));
      let words = e.words && e.words.length ? e.words : interpolateWords(toks, e.time, end);
      lines.push({ start: r3(e.time), end: r3(Math.max(end, e.time + 0.2)), text: e.text, words });
    }
    const out = [];
    if (lines[0] && lines[0].start >= INSTRUMENTAL_GAP) out.push({ start: 0, end: lines[0].start, instrumental: true, words: [], text: "" });
    for (let i = 0; i < lines.length; i++) {
      out.push(lines[i]);
      const nx = lines[i + 1];
      if (nx && nx.start - lines[i].end >= INSTRUMENTAL_GAP) out.push({ start: lines[i].end, end: nx.start, instrumental: true, words: [], text: "" });
    }
    return out;
  }

  // LRC (incl. enhanced <mm:ss.xx> word tags), like Lull's parser
  function parseTimeTag(s) { const m = /^\s*(\d+):(\d+(?:\.\d+)?)\s*$/.exec(s); return m ? Number(m[1]) * 60 + Number(m[2]) : NaN; }
  function parseLrc(text, dur) {
    const rows = [];
    let offsetMs = 0, wordSynced = false;
    for (const raw of String(text).replace(/^﻿/, "").split(/\r\n|\n|\r/)) {
      let rest = raw; const times = [];
      for (let g = 0; g < 64; g++) { const m = /^\s*\[([^[\]]*)\]/.exec(rest); if (!m) break; const t = parseTimeTag(m[1]); if (Number.isFinite(t)) times.push(t); else { const om = /^\s*offset\s*:\s*([+-]?\d+)/i.exec(m[1]); if (om) offsetMs = Number(om[1]) || 0; } rest = rest.slice(m[0].length); }
      if (!times.length) continue;
      // enhanced word tags
      const segs = []; let last = 0, cur = { text: "", t: null }, timed = false; const RE = /<(\d+:\d+(?:\.\d+)?)>/g; let m;
      while ((m = RE.exec(rest))) { cur.text += rest.slice(last, m.index); last = m.index + m[0].length; timed = true; if (cur.text || cur.t != null) segs.push(cur); cur = { text: "", t: parseTimeTag(m[1]) }; }
      cur.text += rest.slice(last); segs.push(cur);
      const body = cleanText(segs.map((s) => s.text).join(""));
      for (const t0 of times) {
        let words = null;
        if (timed && body) {
          wordSynced = true;
          words = [];
          for (let k = 0; k < segs.length; k++) {
            const s = segs[k]; const txt = s.text.trim(); if (!txt) continue;
            const st = (s.t ?? t0) + (t0 - times[0]); const nx = segs.slice(k + 1).find((q) => q.t != null);
            const en = nx ? nx.t + (t0 - times[0]) : st + clamp(syllables(txt) * 0.3 + 0.25, 0.4, 2.5);
            for (const wtxt of txt.split(/\s+/)) words.push({ text: wtxt, start: r3(st - offsetMs / 1000), end: r3(en - offsetMs / 1000) });
          }
        }
        rows.push({ time: Math.max(0, t0 - offsetMs / 1000), text: body, words });
      }
    }
    if (!rows.some((r) => r.text)) return null;
    return { synced: true, wordSynced, lines: buildLines(rows, dur) };
  }

  // ============================================================ sources
  const cache = new Map();
  async function loadLyrics(item, durMs) {
    if (cache.has(item.uri)) return cache.get(item.uri);
    const dur = (durMs || 0) / 1000;
    let res = null;
    // 1) Spotify's own lyrics
    const sp = await Zest.getLyrics(item);
    if (sp && sp.synced) res = { source: "Spotify · " + (sp.provider || "synced"), synced: true, lines: buildLines(sp.lines.map((l) => ({ time: l.start / 1000, text: l.text })), dur) };
    // 2) LRCLIB (free lyrics database Lull uses) when Spotify has nothing synced
    if (!res && item.uri.startsWith("spotify:track:")) {
      try {
        const q = new URLSearchParams({ track_name: item.name || "", artist_name: (item.artists || [])[0]?.name || "", album_name: item.album?.name || "", duration: String(Math.round(dur)) });
        let r = await fetch("https://lrclib.net/api/get?" + q, { headers: { "Lrclib-Client": "Zest (Spotify mod)" } });
        let j = r.ok ? await r.json() : null;
        if (!j || (!j.syncedLyrics && !j.plainLyrics)) {
          r = await fetch("https://lrclib.net/api/search?" + new URLSearchParams({ track_name: item.name || "", artist_name: (item.artists || [])[0]?.name || "" }));
          const list = r.ok ? await r.json() : [];
          j = (list || []).find((x) => x.syncedLyrics && Math.abs((x.duration || 0) - dur) < 4) || (list || []).find((x) => x.syncedLyrics) || (list || [])[0] || null;
        }
        if (j && j.syncedLyrics) { const p = parseLrc(j.syncedLyrics, dur); if (p) res = { source: "LRCLIB" + (p.wordSynced ? " · word-synced" : ""), synced: true, lines: p.lines }; }
        else if (j && j.plainLyrics && !sp) res = { source: "LRCLIB · not synced", synced: false, plain: j.plainLyrics.split(/\r?\n/) };
      } catch {}
    }
    // 3) Spotify unsynced text
    if (!res && sp) res = { source: "Spotify · not synced", synced: false, plain: sp.lines.map((l) => l.text) };
    cache.set(item.uri, res);
    return res;
  }

  // ============================================================ animator (ported from Lull's LyricsAnimator)
  const INACTIVE_SCALE = 0.735, ANCHOR = 0.3, GAP_EM = 0.78, STAGGER_MS = 35, SPRING_K = 70, SPRING_C = 12.2, WIN_BEFORE = 7, WIN_AFTER = 9, BIG_JUMP = 6, BROWSE_IDLE_MS = 3000;
  const FX_NONE = 0, FX_GLOW = 1, FX_AUTO = 2;
  const lineOpacity = (d, inst, browse) => { if (inst) return d === 0 ? 1 : 0; if (d === 0) return 1; let o = d > 0 ? Math.max(0.3, 1 - 0.1 * (d - 1)) : Math.max(0.12, 0.38 - 0.07 * (-d - 1)); if (browse > 0) o += ((d > 0 ? 1 : 0.62) - o) * browse; return o; };
  const lineBlur = (d) => (d === 0 ? 0 : d > 0 ? Math.min(4, d - 0.5) : Math.min(3, 1.2 + 0.5 * (-d - 1)));

  class Animator {
    constructor(vp, lines) {
      this.vp = vp; this.data = lines; this.lines = []; this.lineEls = [];
      const els = [...vp.children].filter((c) => c.classList.contains("lyr-line"));
      this.n = Math.min(els.length, lines.length);
      for (let i = 0; i < this.n; i++) {
        const el = els[i], line = lines[i];
        this.lineEls.push(el); el.style.visibility = "hidden";
        const words = [];
        el.querySelectorAll(".lyr-w").forEach((outer, j) => {
          const lw = line.words[j];
          const fill = outer.classList.contains("lyr-fill") ? outer : outer.querySelector(".lyr-fill");
          if (!fill) return;
          words.push({ outer, fill, inner: outer.querySelector(".lyr-wi"), glow: outer.querySelector(".lyr-wg"), start: lw ? lw.start : line.start, end: lw ? lw.end : line.start,
            fx: outer.dataset.fx === "glow" ? FX_GLOW : outer.dataset.fx === "auto" ? FX_AUTO : FX_NONE, p: -1, sung: false, g: -1, sc: -1 });
        });
        const dots = [...el.querySelectorAll(".lyr-dots > i")];
        this.lines.push({ el, inst: !!line.instrumental, start: line.start, end: line.end, words, dots, dotS: new Float32Array(dots.length).fill(-1), dotO: new Float32Array(dots.length).fill(-1) });
      }
      const n = this.n, F = (v = 0) => new Float32Array(n).fill(v);
      Object.assign(this, { y: F(), vy: F(), s: F(), vs: F(), o: F(), b: F(), wy: F(NaN), ws: F(NaN), wo: F(NaN), wb: F(NaN), on: new Uint8Array(n), moving: new Uint8Array(n), freeze: new Uint8Array(n), h: F(), targetY: F(), prevTargetY: F(), switchAt: new Float64Array(n) });
      Object.assign(this, { focus: -1, prevFocus: -1, H: 0, anchor: 0, gap: 30, measured: false, snapAll: false, scroll: 0, scrollTarget: 0, lastWheel: -1e9, browse: 0 });
    }
    measure() {
      if (!this.n) return;
      const H = this.vp.clientHeight; if (H <= 0) return;
      for (let i = 0; i < this.n; i++) this.h[i] = this.lines[i].el.offsetHeight;
      const fs = parseFloat(getComputedStyle(this.lines[0].el).fontSize) || 40;
      this.gap = fs * GAP_EM; this.H = H; this.anchor = Math.round(H * ANCHOR);
      this.computeTargets(Math.max(0, this.focus), this.targetY); this.prevTargetY.set(this.targetY); this.prevFocus = this.focus; this.switchAt.fill(0);
      this.measured = true; this.snapAll = true;
    }
    scaleFor(i, f) { return i === f ? 1 : this.lines[i].inst ? 0 : INACTIVE_SCALE; }
    computeTargets(f, out) {
      const n = this.n; if (!n) return;
      out[f] = this.anchor;
      for (let i = f + 1; i < n; i++) { const a = this.scaleFor(i - 1, f), c = this.scaleFor(i, f); out[i] = out[i - 1] + this.h[i - 1] * a + this.gap * (a + c) * 0.5; }
      for (let i = f - 1; i >= 0; i--) { const a = this.scaleFor(i, f), c = this.scaleFor(i + 1, f); out[i] = out[i + 1] - this.gap * (a + c) * 0.5 - this.h[i] * a; }
    }
    wheel(dy, now) {
      if (!this.measured || !this.n) return;
      const minS = Math.min(0, this.anchor - this.targetY[this.n - 1]), maxS = Math.max(0, this.anchor - this.targetY[0]);
      this.scrollTarget = clamp(this.scrollTarget - dy, minS, maxS); this.lastWheel = now;
    }
    endBrowse() { this.lastWheel = -1e9; this.scrollTarget = 0; }
    tick(t, dt, now) {
      if (!this.measured || !this.n) return;
      const f = Math.min(this.n - 1, Math.max(0, findActiveLine(this.data, t)));
      if (f !== this.focus) this.setFocus(f, now);
      const browsing = now - this.lastWheel < BROWSE_IDLE_MS;
      if (!browsing) this.scrollTarget = 0;
      this.browse += ((browsing ? 1 : 0) - this.browse) * (1 - Math.exp(-dt * 6)); if (this.browse < 0.001) this.browse = 0;
      this.scroll += (this.scrollTarget - this.scroll) * (1 - Math.exp(-dt * (browsing ? 16 : 5))); if (Math.abs(this.scroll - this.scrollTarget) < 0.1) this.scroll = this.scrollTarget;
      this.updateFocusLine(t, now); this.updateLines(dt, now);
    }
    setFocus(f, now) {
      const old = this.focus;
      this.prevTargetY.set(this.targetY); this.prevFocus = old < 0 ? f : old; this.computeTargets(f, this.targetY);
      if (old >= 0 && this.lines[old]) this.lines[old].el.classList.remove("is-active");
      this.lines[f].el.classList.add("is-active"); this.focus = f;
      const lo = old < 0 ? 0 : Math.min(old, f), hi = old < 0 ? this.n - 1 : Math.max(old, f);
      for (let i = lo; i <= hi; i++) if (i !== f) this.setStatic(i, i < f);
      if (old < 0) { this.snapAll = true; return; }
      if (this.browse > 0.3) { const c = this.prevTargetY[old] - this.targetY[old]; this.scroll += c; this.scrollTarget += c; this.switchAt.fill(0); return; }
      if (Math.abs(f - old) > BIG_JUMP) { for (let i = 0; i < this.n; i++) if (this.on[i] && (i < f - WIN_BEFORE || i > f + WIN_AFTER)) this.freeze[i] = 1; this.switchAt.fill(0); return; }
      for (let i = 0; i < this.n; i++) { const d = Math.abs(i - f); this.switchAt[i] = d > 16 ? 0 : now + d * STAGGER_MS; }
    }
    setP(w, p) { if (Math.abs(p - w.p) < 0.0015 && !((p === 0 || p === 1) && w.p !== p)) return; w.p = p; w.fill.style.backgroundPositionX = (81 - 62 * p).toFixed(2) + "%"; }
    setFx(w, g, sc) { if (w.glow && Math.abs(g - w.g) > 0.004) { w.g = g; w.glow.style.opacity = g.toFixed(3); } if (w.inner && Math.abs(sc - w.sc) > 0.0004) { w.sc = sc; w.inner.style.transform = sc === 1 ? "" : "scale(" + sc.toFixed(4) + ")"; } }
    setStatic(i, past) {
      const L = this.lines[i]; if (!L) return;
      if (L.inst) { for (let k = 0; k < L.dots.length; k++) { L.dots[k].style.transform = ""; L.dots[k].style.opacity = ""; L.dotS[k] = -1; L.dotO[k] = -1; } return; }
      for (const w of L.words) { this.setP(w, past ? 1 : 0); if (w.sung !== past) { w.sung = past; w.outer.classList.toggle("is-sung", past); } if (w.fx) this.setFx(w, past && w.fx === FX_GLOW ? 0.3 : 0, 1); }
    }
    updateFocusLine(t, now) {
      const L = this.lines[this.focus]; if (!L) return;
      if (L.inst) return this.updateDots(L, t, now);
      for (const w of L.words) {
        const len = w.end - w.start, p = len > 1e-3 ? clamp01((t - w.start) / len) : t >= w.start ? 1 : 0;
        this.setP(w, p);
        const sung = p > 0; if (sung !== w.sung) { w.sung = sung; w.outer.classList.toggle("is-sung", sung); }
        if (!w.fx) continue;
        let g = 0, sc = 1;
        if (p > 0) {
          const after = t - w.end;
          if (w.fx === FX_GLOW) { g = p < 1 ? Math.min(1, 0.25 + p * 2) : Math.max(0.72, 1 - after * 0.5); sc = 1 + 0.05 * (p < 1 ? Math.min(1, p * 4) : Math.max(0, 1 - after / 0.4)); }
          else { const k = p < 1 ? Math.min(1, p * 3) : Math.max(0, 1 - after / 0.6); g = k; sc = 1 + 0.06 * k; }
        }
        this.setFx(w, g, sc);
      }
    }
    updateDots(L, t, now) {
      const dur = Math.max(0.5, L.end - L.start), lead = Math.min(0.6, dur * 0.15), prog = clamp01((t - L.start) / Math.max(0.3, dur - lead));
      const playing = !(player.getState() || {}).isPaused, remain = L.end - t, endK = remain < 0.35 ? clamp01(remain / 0.35) : 1;
      for (let k = 0; k < L.dots.length; k++) {
        const q = clamp01(prog * L.dots.length - k), ph = (now / 1000) * Math.PI * 2 * 0.55 - k * 0.7;
        const breathe = playing ? 0.07 * Math.sin(ph) + 0.08 * (0.5 + 0.5 * Math.sin(now / 260)) * (0.4 + 0.6 * q) : 0.03 * Math.sin(ph);
        const sc = (0.7 + 0.3 * q) * (1 + breathe) * (0.4 + 0.6 * endK), op = (0.26 + 0.74 * q) * endK;
        if (Math.abs(sc - L.dotS[k]) > 0.002) { L.dotS[k] = sc; L.dots[k].style.transform = "scale(" + sc.toFixed(3) + ")"; }
        if (Math.abs(op - L.dotO[k]) > 0.004) { L.dotO[k] = op; L.dots[k].style.opacity = op.toFixed(3); }
      }
    }
    turnOn(i, y0, s0, blurOn) { this.on[i] = 1; this.freeze[i] = 0; this.y[i] = y0; this.vy[i] = 0; this.s[i] = s0; this.vs[i] = 0; this.o[i] = 0; this.b[i] = blurOn ? 3 : 0; this.wy[i] = this.ws[i] = this.wo[i] = this.wb[i] = NaN; this.lines[i].el.style.visibility = "visible"; }
    turnOff(i) { this.on[i] = 0; this.freeze[i] = 0; const el = this.lines[i].el; el.style.visibility = "hidden"; if (this.moving[i]) { this.moving[i] = 0; el.classList.remove("is-moving"); } }
    updateLines(dt, now) {
      const n = this.n, f = this.focus, H = this.H, blurOn = true;
      const kO = 1 - Math.exp(-dt * 9), kB = 1 - Math.exp(-dt * 8), browse = this.browse, snap = this.snapAll;
      this.snapAll = false;
      const steps = dt > 0 ? Math.max(1, Math.ceil(dt * 120)) : 0, h = steps ? dt / steps : 0;
      for (let i = 0; i < n; i++) {
        let inWin = i >= f - WIN_BEFORE && i <= f + WIN_AFTER;
        if (!inWin && browse > 0.02) { const yy = this.targetY[i] + this.scroll; inWin = yy > -H * 0.6 && yy < H * 1.5; }
        if (!inWin && !this.on[i]) continue;
        if (inWin) this.freeze[i] = 0;
        const sw = snap || now >= this.switchAt[i], ff = sw || this.prevFocus < 0 ? f : this.prevFocus;
        const ty = (sw ? this.targetY[i] : this.prevTargetY[i]) + this.scroll, L = this.lines[i], d = i - ff, ts = this.scaleFor(i, ff);
        let to = 0, tb = 0;
        if (inWin) { to = lineOpacity(d, L.inst, browse); tb = blurOn && !L.inst ? lineBlur(d) * (1 - browse) : 0; }
        if (!this.on[i]) this.turnOn(i, snap ? ty : ty + (i >= f ? 26 : -26), ts, blurOn && !snap);
        let y = this.y[i], vy = this.vy[i], s = this.s[i], vs = this.vs[i];
        if (snap) { y = ty; vy = 0; s = ts; vs = 0; this.o[i] = to; this.b[i] = tb; }
        else {
          const fz = this.freeze[i] === 1;
          for (let k = 0; k < steps; k++) { if (!fz) { vy += (SPRING_K * (ty - y) - SPRING_C * vy) * h; y += vy * h; } vs += (SPRING_K * (ts - s) - SPRING_C * vs) * h; s += vs * h; }
          this.o[i] += (to - this.o[i]) * kO; this.b[i] += (tb - this.b[i]) * kB;
        }
        let o = this.o[i], b = this.b[i];
        const fz = this.freeze[i] === 1;
        const moving = (!fz && (Math.abs(ty - y) > 0.3 || Math.abs(vy) > 3)) || Math.abs(ts - s) > 0.002 || Math.abs(vs) > 0.02 || Math.abs(to - o) > 0.01 || Math.abs(tb - b) > 0.05;
        let force = false;
        if (!moving) { if (!fz) { y = ty; vy = 0; } s = ts; vs = 0; o = to; b = tb; this.o[i] = o; this.b[i] = b; if (this.moving[i]) { this.moving[i] = 0; L.el.classList.remove("is-moving"); force = true; } }
        else if (!this.moving[i]) { this.moving[i] = 1; L.el.classList.add("is-moving"); }
        this.y[i] = y; this.vy[i] = vy; this.s[i] = s; this.vs[i] = vs;
        const el = L.el;
        if (force || !(Math.abs(y - this.wy[i]) < 0.04) || !(Math.abs(s - this.ws[i]) < 0.0004)) { this.wy[i] = y; this.ws[i] = s; el.style.transform = "translate3d(0," + y.toFixed(2) + "px,0) scale(" + Math.max(0, s).toFixed(4) + ")"; }
        const oq = o < 0.003 ? 0 : o;
        if (force || !(Math.abs(oq - this.wo[i]) < 0.003)) { this.wo[i] = oq; el.style.opacity = oq.toFixed(3); }
        const bq = b < 0.06 ? 0 : b;
        if (force || !(Math.abs(bq - this.wb[i]) < 0.04) || (bq === 0 && this.wb[i] !== 0)) { this.wb[i] = bq; el.style.filter = bq ? "blur(" + bq.toFixed(2) + "px)" : ""; }
        if (!inWin) { const visible = y + this.h[i] * s > -40 && y < H + 40; if (o < 0.02 || !visible) this.turnOff(i); }
      }
    }
  }

  // ============================================================ rendering
  const median = (xs) => { if (!xs.length) return 0; const a = xs.slice().sort((p, q) => p - q); return a[a.length >> 1]; };
  function renderLine(line, i) {
    const div = document.createElement("div");
    div.className = "lyr-line" + (line.instrumental ? " lyr-line--inst" : "");
    div.dataset.i = i;
    if (line.instrumental) { div.innerHTML = '<div class="lyr-dots" aria-label="Instrumental"><i></i><i></i><i></i></div>'; return div; }
    const med = median(line.words.map((w) => w.end - w.start));
    line.words.forEach((w, j) => {
      if (j > 0 && needsSpace(line.words[j - 1].text, w.text)) div.append(" ");
      const dur = w.end - w.start;
      const auto = dur > 0.9 && dur > med * 1.6; // long held word -> glow (Lull's auto emphasis)
      if (!auto) { const s = document.createElement("span"); s.className = "lyr-w lyr-fill"; s.textContent = w.text; div.append(s); return; }
      const outer = document.createElement("span"); outer.className = "lyr-w lyr-w--auto"; outer.dataset.fx = "auto";
      const inner = document.createElement("span"); inner.className = "lyr-wi";
      const glow = document.createElement("span"); glow.className = "lyr-wg"; glow.setAttribute("aria-hidden", "true"); glow.textContent = w.text;
      const fill = document.createElement("span"); fill.className = "lyr-fill"; fill.textContent = w.text;
      inner.append(glow, fill); outer.append(inner); div.append(outer);
    });
    return div;
  }

  const style = document.createElement("style");
  style.textContent = `
#zest-lyrics{position:fixed;inset:0;z-index:9997;overflow:hidden;color:#fff;background:#07030f;font-family:"Inter Variable","Segoe UI Variable Display","Segoe UI",system-ui,sans-serif;
  --text:#fff;--accent:var(--zest-album-1,#ff3fd8);--accent-2:var(--zest-album-2,#8b7bff);--lyr-base:clamp(26px,2.9vw,54px);--lyr-off:rgba(255,255,255,.42);animation:lyr-open .5s cubic-bezier(.22,1,.36,1)}
@keyframes lyr-open{from{opacity:0;transform:scale(1.02)}}
#zest-lyrics canvas.lyr-bg{position:absolute;inset:0;width:100%;height:100%}
#zest-lyrics .lyr-cover-bg{position:absolute;inset:-10%;background-size:cover;background-position:center;filter:blur(70px) brightness(.5) saturate(1.4)}
#zest-lyrics .lyr-layout{position:relative;height:100%;display:grid;grid-template-columns:minmax(260px,32%) 1fr;gap:4vw;padding:6vh 5vw 5vh}
#zest-lyrics .lyr-card{align-self:center;padding:22px;border-radius:22px;background:rgba(255,255,255,.075);border:1px solid rgba(255,255,255,.14);
  -webkit-backdrop-filter:blur(28px);backdrop-filter:blur(28px);box-shadow:0 18px 50px rgba(10,0,25,.35),inset 0 1px 0 rgba(255,255,255,.22)}
#zest-lyrics .lyr-card img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:16px;display:block;box-shadow:0 14px 40px rgba(0,0,0,.45)}
#zest-lyrics .lyr-ctitle{margin-top:16px;font-size:22px;font-weight:800;letter-spacing:-.02em;line-height:1.15}
#zest-lyrics .lyr-cartist{margin-top:4px;font-size:15px;color:rgba(255,255,255,.72)}
#zest-lyrics .lyr-pill{display:inline-block;margin-top:12px;font-size:9px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:4px 8px;border-radius:999px;border:1px solid rgba(255,255,255,.26);color:rgba(255,255,255,.55)}
#zest-lyrics .lyr-bar{margin-top:16px;height:4px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden}
#zest-lyrics .lyr-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--accent-2),var(--accent));box-shadow:0 0 10px var(--accent)}
#zest-lyrics .lyr-x{position:absolute;top:18px;right:22px;z-index:3;width:38px;height:38px;border:1px solid rgba(255,255,255,.14);border-radius:50%;color:#fff;background:rgba(255,255,255,.08);cursor:pointer;font-size:17px}
#zest-lyrics .lyr-stage{position:relative;min-height:0;overflow:hidden;-webkit-mask-image:linear-gradient(to bottom,transparent 0%,#000 9%,#000 66%,transparent 100%);mask-image:linear-gradient(to bottom,transparent 0%,#000 9%,#000 66%,transparent 100%)}
#zest-lyrics .lyr-sync{position:absolute;inset:0}
#zest-lyrics .lyr-line{position:absolute;top:0;left:18px;right:18px;padding-right:4%;font-size:calc(var(--lyr-base) * 1.36);font-weight:800;line-height:1.12;letter-spacing:-.02em;color:var(--text);transform-origin:0 0;visibility:hidden;cursor:pointer;overflow-wrap:break-word}
#zest-lyrics .lyr-line.is-moving{will-change:transform,opacity,filter}
#zest-lyrics .lyr-line::before{content:"";position:absolute;inset:-.14em -.28em;border-radius:.34em;background:rgba(255,255,255,.07);opacity:0;transition:opacity .22s;pointer-events:none}
#zest-lyrics .lyr-line:hover::before{opacity:1}
#zest-lyrics .lyr-w{--on:var(--text);--off:var(--lyr-off);position:relative;display:inline-block;transition:transform .32s cubic-bezier(.22,1,.36,1),filter .48s cubic-bezier(.22,1,.36,1)}
#zest-lyrics .lyr-fill{position:relative;display:inline-block;padding:.16em .09em;margin:-.16em -.09em;background-image:linear-gradient(90deg,var(--on) 0%,var(--on) 46%,var(--off) 54%,var(--off) 100%);
  background-size:300% 100%;background-repeat:no-repeat;background-position:81% 0;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}
#zest-lyrics .lyr-wi{position:relative;display:inline-block;transform-origin:50% 62%}
#zest-lyrics .lyr-wg{position:absolute;left:0;top:0;white-space:nowrap;color:transparent;-webkit-text-fill-color:transparent;opacity:0;pointer-events:none;text-shadow:0 0 .2em var(--glow-a,transparent),0 0 .65em var(--glow-b,transparent)}
#zest-lyrics .lyr-line.is-active .lyr-w.is-sung{transform:translateY(-.05em)}
#zest-lyrics .lyr-line.is-active .lyr-w.lyr-fill.is-sung{filter:drop-shadow(0 0 .18em rgba(255,255,255,.3))}
#zest-lyrics .lyr-w--auto{--glow-a:color-mix(in srgb,var(--accent) 70%,#fff);--glow-b:color-mix(in srgb,var(--accent) 45%,transparent)}
#zest-lyrics .lyr-dots{display:flex;align-items:center;gap:.3em;height:.95em;padding-left:.06em}
#zest-lyrics .lyr-dots i{display:block;width:.34em;height:.34em;border-radius:50%;background:var(--text);box-shadow:0 0 .3em rgba(255,255,255,.35);opacity:.26;transform:scale(.7)}
#zest-lyrics .lyr-plain{position:absolute;inset:0;overflow-y:auto;padding:12vh 18px 30vh;scrollbar-width:none}
#zest-lyrics .lyr-plain p{margin:0 0 .55em;font-size:var(--lyr-base);font-weight:800;line-height:1.12;letter-spacing:-.02em;opacity:.8}
#zest-lyrics .lyr-msg{position:absolute;inset:0 18px;display:flex;flex-direction:column;justify-content:center;gap:10px;padding-bottom:14%}
#zest-lyrics .lyr-msg b{font-size:calc(var(--lyr-base) * .92);font-weight:800;color:rgba(255,255,255,.72)}
#zest-lyrics .lyr-msg span{font-size:13px;color:rgba(255,255,255,.48)}
#zest-lyrics .lyr-skel{position:absolute;inset:0 18px;display:flex;flex-direction:column;gap:calc(var(--lyr-base) * .55);padding-top:20%}
#zest-lyrics .lyr-skel i{display:block;height:calc(var(--lyr-base) * .78);border-radius:12px;background:rgba(255,255,255,.07);overflow:hidden;position:relative}
#zest-lyrics .lyr-skel i::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.11),transparent);transform:translateX(-100%);animation:lyr-sh 1.6s ease-in-out infinite}
#zest-lyrics .lyr-skel i:nth-child(1){width:78%}#zest-lyrics .lyr-skel i:nth-child(2){width:62%;opacity:.8}#zest-lyrics .lyr-skel i:nth-child(3){width:84%;opacity:.6}#zest-lyrics .lyr-skel i:nth-child(4){width:50%;opacity:.45}
@keyframes lyr-sh{to{transform:translateX(100%)}}
@media (max-width:900px){#zest-lyrics .lyr-layout{grid-template-columns:1fr}#zest-lyrics .lyr-card{display:none}}`;
  document.head.appendChild(style);

  // ============================================================ view
  let view = null, anim = null, raf = 0, lastNow = 0, uri = null, bg = null, palTimer = 0, ro = null;
  const $ = (s) => view && view.querySelector(s);

  function header(item) {
    const imgs = item.images || [];
    const big = Zest.imageUrl((imgs.find((i) => i.label === "large") || imgs.find((i) => i.label === "xlarge") || imgs[0] || {}).url);
    $(".lyr-card img").src = big;
    $(".lyr-cover-bg").style.backgroundImage = "url(" + JSON.stringify(big) + ")";
    $(".lyr-ctitle").textContent = item.name || "";
    $(".lyr-cartist").textContent = (item.artists || []).map((a) => a.name).join(", ");
  }

  async function load() {
    if (!view) return;
    const s = player.getState(), item = s && s.item;
    if (!item || item.uri === uri) return;
    uri = item.uri;
    header(item);
    const stage = $(".lyr-stage");
    stage.innerHTML = '<div class="lyr-skel"><i></i><i></i><i></i><i></i></div>';
    anim = null; $(".lyr-pill").textContent = "Loading…";
    const data = await loadLyrics(item, s.duration);
    if (!view || uri !== item.uri) return;
    stage.textContent = "";
    if (!data) {
      $(".lyr-pill").textContent = "No lyrics";
      stage.innerHTML = '<div class="lyr-msg"><b></b><span></span></div>';
      stage.querySelector("b").textContent = item.isLocal ? "No lyrics for local files" : "No lyrics for this one";
      stage.querySelector("span").textContent = "Neither Spotify nor LRCLIB has lyrics for this song.";
      return;
    }
    $(".lyr-pill").textContent = data.source;
    if (!data.synced) {
      const box = document.createElement("div"); box.className = "lyr-plain";
      for (const l of data.plain) { const p = document.createElement("p"); p.textContent = l || " "; box.append(p); }
      stage.append(box);
      return;
    }
    const vp = document.createElement("div");
    vp.className = "lyr-sync";
    data.lines.forEach((l, i) => vp.append(renderLine(l, i)));
    stage.append(vp);
    vp.addEventListener("click", (e) => {
      const el = e.target.closest(".lyr-line"); if (!el) return;
      const line = data.lines[Number(el.dataset.i)]; if (!line) return;
      anim && anim.endBrowse();
      player.seekTo(Math.max(0, Math.round((line.start + 0.01) * 1000)));
    });
    vp.addEventListener("wheel", (e) => { const k = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1; anim && anim.wheel((e.deltaY || e.deltaX) * k, performance.now()); }, { passive: true });
    anim = new Animator(vp, data.lines);
    anim.measure();
    if (ro) ro.disconnect();
    ro = new ResizeObserver(() => anim && anim.measure());
    ro.observe(vp);
    document.fonts && document.fonts.ready.then(() => anim && anim.measure());
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - (lastNow || now)) / 1000); lastNow = now;
    const s = player.getState();
    const t = Zest.position() / 1000;
    if (anim) anim.tick(t, dt, now);
    if (bg && bg.r) { bg.t += dt; if (now - bg.last > 33) { bg.last = now; bg.r.draw(bg.t, 0.033, { intensity: 0.9, stars: true }); } }
    const bar = $(".lyr-bar i"); if (bar && s && s.duration) bar.style.width = ((Zest.position() / s.duration) * 100).toFixed(2) + "%";
  }

  async function paintPalette() {
    const p = await Zest.live.albumPalette();
    if (!p || !view) return;
    if (bg && bg.r) bg.r.setPalette(p);
    const hex = (c) => "#" + c.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
    view.style.setProperty("--accent", hex(p.prim)); view.style.setProperty("--accent-2", hex(p.sec));
  }

  function close() {
    if (!view) return;
    cancelAnimationFrame(raf); clearInterval(palTimer); if (ro) ro.disconnect();
    view.remove(); view = null; anim = null; uri = null; bg = null;
    const b = document.getElementById("zest-lyrics-btn"); if (b) b.classList.remove("on");
  }

  function open() {
    if (view) return close();
    view = document.createElement("div");
    view.id = "zest-lyrics";
    view.setAttribute("role", "dialog");
    view.setAttribute("aria-label", "Lyrics");
    view.innerHTML = '<div class="lyr-cover-bg"></div><canvas class="lyr-bg"></canvas><button class="lyr-x" aria-label="Close lyrics">✕</button>' +
      '<div class="lyr-layout"><div class="lyr-card"><img alt=""><div class="lyr-ctitle"></div><div class="lyr-cartist"></div><div class="lyr-bar"><i></i></div><span class="lyr-pill"></span></div><div class="lyr-stage"></div></div>';
    $(".lyr-x").onclick = close;
    document.body.appendChild(view);
    // Lull's live backdrop (WebGL); falls back to the blurred cover if WebGL isn't available
    const cv = $("canvas.lyr-bg");
    const r = Zest.live && Zest.live.createLullRenderer(cv);
    if (r) { r.resize(innerWidth * 0.5, innerHeight * 0.5); bg = { r, t: 0, last: 0 }; $(".lyr-cover-bg").style.display = "none"; } else cv.remove();
    paintPalette(); palTimer = setInterval(paintPalette, 2000);
    load();
    lastNow = 0; raf = requestAnimationFrame(frame);
    const b = document.getElementById("zest-lyrics-btn"); if (b) b.classList.add("on");
  }

  addEventListener("resize", () => { if (bg && bg.r) bg.r.resize(innerWidth * 0.5, innerHeight * 0.5); });
  player.getEvents().addListener("update", () => { if (view) { load(); paintPalette(); } });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && view) { e.stopPropagation(); close(); return; }
    if (e.ctrlKey && e.altKey && !e.shiftKey && e.code === "KeyL") { e.preventDefault(); e.stopPropagation(); open(); }
  }, true);
  const MIC = '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 1a2.5 2.5 0 0 0-2.5 2.5v4a2.5 2.5 0 0 0 5 0v-4A2.5 2.5 0 0 0 8 1zm-4.5 6.5h1.25a3.25 3.25 0 0 0 6.5 0h1.25a4.5 4.5 0 0 1-3.875 4.455V14H10v1.25H6V14h1.375v-2.045A4.5 4.5 0 0 1 3.5 7.5z"/></svg>';
  Zest.topbar.add({ id: "zest-lyrics-btn", title: "Lull Lyrics (Ctrl+Alt+L)", svg: MIC, placement: "nav", onClick: open });
  Zest.Lyrics = { open, close, _load: loadLyrics, _parseLrc: parseLrc };
})();
