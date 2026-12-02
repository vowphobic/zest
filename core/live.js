// Zest live backgrounds: animated scenes drawn behind Spotify for "live" themes.
// A theme turns one on in theme.json:  "live": { "scene": "stars", ...options }
// Scenes: lull (Lull's album-tinted WebGL backdrop), stars, hearts, petals, snow, rain,
// fireflies, synthwave, aurora, lava, image (your own picture / GIF / video).
(function () {
  const Z = window.Zest;
  if (!Z) return;

  // ------------------------------------------------------------ glass layout while a scene runs
  const css = `
#zest-live,#zest-live-media{position:fixed;inset:0;width:100vw;height:100vh;z-index:0;pointer-events:none;display:block;object-fit:cover}
#zest-live-dim{position:fixed;inset:0;z-index:0;pointer-events:none}
html.zest-live [data-testid="root"]{position:relative;z-index:1}
html.zest-live body,html.zest-live .Root__top-container,html.zest-live [data-testid="root"]>div,html.zest-live #global-nav-bar,
html.zest-live [data-testid="root"]>div>div:has(>aside[data-testid="now-playing-bar"]){background:transparent !important}
html.zest-live.encore-dark-theme,html.zest-live.encore-dark-theme .encore-base-set{
  --background-base:rgba(var(--spice-rgb-main,18,18,18),var(--zest-glass,.5)) !important;
  --background-highlight:rgba(var(--spice-rgb-text,255,255,255),.09) !important;
  --background-press:rgba(var(--spice-rgb-text,255,255,255),.05) !important}
html.zest-live #Desktop_LeftSidebar_Id>nav>div,html.zest-live #main-view .main-view-container,html.zest-live #Desktop_PanelContainer_Id,
html.zest-live aside[data-testid="now-playing-bar"]{background:rgba(var(--spice-rgb-main,18,18,18),var(--zest-glass,.7)) !important;border:1px solid rgba(255,255,255,.08)}
/* no live backdrop blur by default: blurring over an animated background redraws the blur every frame (laggy).
   The "Frosted glass" snippet turns it back on for fast PCs. */
html.zest-live #Desktop_LeftSidebar_Id{background:transparent !important}
html.zest-live aside[data-testid="now-playing-bar"]{border-radius:16px}`;
  const style = document.createElement("style");
  style.id = "zest-live-style";
  style.textContent = css;
  (document.head || document.documentElement).appendChild(style);

  // ------------------------------------------------------------ colours
  const hexRgb = (h) => { h = String(h || "").replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&"); const n = parseInt(h, 16); return Number.isFinite(n) ? [(n >> 16) & 255, (n >> 8) & 255, n & 255] : [255, 255, 255]; };
  const varRgb = (name, fb) => { const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v ? (v.startsWith("#") ? hexRgb(v) : v.split(",").map(Number)) : fb; };
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mixc = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

  // Palette from the album cover (Lull-style: dark base, primary, secondary, light, accent).
  let palette = null;
  let paletteUrl = "";
  async function albumPalette() {
    const imgs = (Z.Platform.PlayerAPI && Z.Platform.PlayerAPI.getState()?.item?.images) || [];
    const url = Z.imageUrl((imgs.find((i) => i.label === "small") || imgs[0] || {}).url);
    if (!url) return null;
    if (url === paletteUrl && palette) return palette;
    try {
      const img = new Image(); img.crossOrigin = "anonymous"; img.src = url; await img.decode();
      const c = document.createElement("canvas"); c.width = c.height = 24;
      const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, 24, 24);
      const d = g.getImageData(0, 0, 24, 24).data;
      const px = [];
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
        px.push({ c: [r, gg, b], s: mx ? (mx - mn) / mx : 0, l: (0.299 * r + 0.587 * gg + 0.114 * b) / 255, h: hue(r, gg, b) });
      }
      const vivid = px.filter((p) => p.l > 0.18 && p.s > 0.3).sort((a, b) => b.s * (0.5 + b.l) - a.s * (0.5 + a.l));
      const prim = vivid[0] ? vivid[0].c : [255, 63, 216];
      const ph = vivid[0] ? vivid[0].h : 310;
      const far = vivid.find((p) => Math.min(Math.abs(p.h - ph), 360 - Math.abs(p.h - ph)) > 45);
      const sec = far ? far.c : rotate(prim, 60);
      const avg = px.reduce((a, p) => a.map((x, i) => x + p.c[i] / px.length), [0, 0, 0]);
      const dark = mixc(avg, [8, 4, 16], 0.78);
      const light = mixc(px.slice().sort((a, b) => b.l - a.l)[0].c, [255, 255, 255], 0.35);
      palette = { dark, prim: boost(prim), sec: boost(sec), light, accent: boost(mixc(prim, sec, 0.3)) };
      paletteUrl = url;
      return palette;
    } catch { return null; }
  }
  function hue(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return 0; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; }
  function rotate(c, deg) { const [r, g, b] = c.map((x) => x / 255); const a = (deg * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a); const m = [0.213 + cs * 0.787 - sn * 0.213, 0.715 - cs * 0.715 - sn * 0.715, 0.072 - cs * 0.072 + sn * 0.928, 0.213 - cs * 0.213 + sn * 0.143, 0.715 + cs * 0.285 + sn * 0.14, 0.072 - cs * 0.072 - sn * 0.283, 0.213 - cs * 0.213 - sn * 0.787, 0.715 - cs * 0.715 + sn * 0.715, 0.072 + cs * 0.928 + sn * 0.072]; return [m[0] * r + m[1] * g + m[2] * b, m[3] * r + m[4] * g + m[5] * b, m[6] * r + m[7] * g + m[8] * b].map((x) => Math.max(0, Math.min(255, x * 255))); }
  function boost(c) { const l = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; const k = l < 0.45 ? 0.45 / Math.max(l, 0.05) : 1; return c.map((x) => Math.min(255, x * k)); }

  // ------------------------------------------------------------ Lull's WebGL backdrop (ported from Lull)
  const VERT = `#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.0-1.0,0.0,1.0);}`;
  const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;uniform float uTime;uniform float uClock;uniform vec3 uDark;uniform vec3 uPrim;uniform vec3 uSec;uniform vec3 uLight;uniform vec3 uAccent;uniform float uInt;uniform float uBass;uniform float uStars;
out vec4 outColor;
float hash12(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec2 hash22(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(0.1031,0.1030,0.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.xx+p3.yz)*p3.zy);}
float vnoise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*(3.0-2.0*f);float a=hash12(i);float b=hash12(i+vec2(1.0,0.0));float c=hash12(i+vec2(0.0,1.0));float d=hash12(i+vec2(1.0,1.0));return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float fbm(vec2 p){float v=0.0;float a=0.5;const mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){v+=a*vnoise(p);p=m*p;a*=0.5;}return v;}
float blob(vec2 p,vec2 c,float r){vec2 d=p-c;return exp(-dot(d,d)/(r*r));}
float starLayer(vec2 p,float scale,vec2 drift,float seed){vec2 g=p*scale+drift;vec2 id=floor(g);vec2 f=fract(g);float h=hash12(id+seed);if(h<0.82)return 0.0;vec2 pos=0.2+0.6*hash22(id+seed*1.7);float size=0.035+0.05*hash12(id+seed+3.1);float tw=0.55+0.45*sin(uClock*(0.5+1.3*h)+h*40.0);return (1.0-smoothstep(0.0,size,length(f-pos)))*tw*(h-0.82)*5.5;}
void main(){vec2 uv=gl_FragCoord.xy/uRes;float asp=uRes.x/uRes.y;vec2 p=vec2((uv.x-0.5)*asp,uv.y-0.5);float t=uTime;
vec2 q=vec2(fbm(p*1.4+vec2(0.0,0.11*t)),fbm(p*1.4+vec2(5.2,-0.09*t)));vec2 w=p+(q-0.45)*0.55;float n=fbm(w*1.8+vec2(-0.05*t,0.04*t)+3.0);
float swell=1.0+0.14*uBass;
vec2 c1=vec2(0.19*asp+0.07*sin(t*0.31),-0.02+0.06*cos(t*0.27));vec2 c2=vec2(-0.02*asp+0.08*cos(t*0.23),0.44+0.04*sin(t*0.37));
vec2 c3=vec2(-0.36*asp+0.06*sin(t*0.19),-0.22+0.07*cos(t*0.29));vec2 c4=vec2(0.42*asp+0.05*cos(t*0.21),0.40+0.05*sin(t*0.33));
float b1=blob(w,c1,0.56*swell);float b2=blob(w,c2,0.34*swell);float b3=blob(w,c3,0.55);float b4=blob(w,c4,0.40);
vec3 col=uDark;col=mix(col,uSec,clamp((b3+b4*0.8)*(0.55+0.6*n),0.0,1.0)*0.62);vec3 glow=mix(uPrim,uAccent,0.3);
col=mix(col,glow*0.78,clamp(b1*(0.6+0.55*n)+b2*0.4,0.0,1.0));col+=glow*pow(b1,3.0)*(0.14+0.2*uBass);col+=uLight*0.035*smoothstep(0.55,0.9,n)*(b1+b2);
vec2 vp=(uv-0.5)*vec2(1.0,1.15);float vig=1.0-smoothstep(0.18,0.98,length(vp)*1.25);col=mix(uDark*0.55,col,0.3+0.7*vig);
float l=dot(col,vec3(0.299,0.587,0.114));col=mix(vec3(l),col,0.45+0.55*uInt)*(0.5+0.6*uInt);
if(uStars>0.001){float s=starLayer(p,18.0,vec2(0.21,0.32)*t,1.0)+0.7*starLayer(p,31.0,vec2(0.14,0.22)*t,7.0);col+=mix(uLight,vec3(1.0),0.5)*s*0.5*uStars;}
col+=(hash12(gl_FragCoord.xy+fract(uClock*7.0)*97.0)-0.5)*(3.0/255.0)*smoothstep(0.0,0.03,dot(col,vec3(0.333)));outColor=vec4(max(col,0.0),1.0);}`;

  function createLullRenderer(canvas) {
    let gl = null;
    try { gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" }); } catch {}
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : (console.warn("[zest:live]", gl.getShaderInfoLog(s)), null); };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.bindVertexArray(gl.createVertexArray()); gl.useProgram(prog);
    const U = {}; for (const n of ["uRes", "uTime", "uClock", "uDark", "uPrim", "uSec", "uLight", "uAccent", "uInt", "uBass", "uStars"]) U[n] = gl.getUniformLocation(prog, n);
    const cur = { dark: [0.05, 0.02, 0.09], prim: [1, 0.25, 0.85], sec: [0.55, 0.48, 1], light: [1, 0.85, 1], accent: [1, 0.3, 0.8] };
    let target = null;
    return {
      setPalette(p) { if (p) target = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v.map((x) => x / 255)])); },
      resize(w, h) { canvas.width = Math.max(2, w | 0); canvas.height = Math.max(2, h | 0); gl.viewport(0, 0, canvas.width, canvas.height); },
      draw(t, dt, o) {
        if (target) { const k = 1 - Math.exp(-dt * 1.6); for (const key in cur) cur[key] = cur[key].map((x, i) => x + (target[key][i] - x) * k); }
        gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform1f(U.uTime, t * (o.motion || 1)); gl.uniform1f(U.uClock, t);
        gl.uniform3fv(U.uDark, cur.dark); gl.uniform3fv(U.uPrim, cur.prim); gl.uniform3fv(U.uSec, cur.sec); gl.uniform3fv(U.uLight, cur.light); gl.uniform3fv(U.uAccent, cur.accent);
        gl.uniform1f(U.uInt, o.intensity ?? 0.85); gl.uniform1f(U.uBass, o.pulse ? 0.5 + 0.5 * Math.sin(t * 2.2) : 0); gl.uniform1f(U.uStars, o.stars === false ? 0 : 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  }

  // ------------------------------------------------------------ 2D scenes
  const rnd = (a, b) => a + Math.random() * (b - a);
  const SCENES = {
    stars(c, o) {
      let stars = [], shooting = [], W = 0, H = 0, nextShoot = 2;
      const top = hexRgb(o.top || "#050816"), bottom = hexRgb(o.bottom || "#1b1640"), tint = hexRgb(o.tint || "#c9d6ff");
      return {
        resize(w, h) { W = w; H = h; const n = Math.round((w * h) / 2600); stars = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() ** 3 * 1.6 + 0.3, tw: rnd(0.5, 2.2), ph: rnd(0, 6.3), dx: rnd(-2, 2) })); },
        draw(t, dt) {
          const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rgba(top, 1)); g.addColorStop(1, rgba(bottom, 1)); c.fillStyle = g; c.fillRect(0, 0, W, H);
          const neb = c.createRadialGradient(W * 0.7, H * 0.35, 0, W * 0.7, H * 0.35, W * 0.6); neb.addColorStop(0, rgba(mixc(bottom, tint, 0.25), 0.35)); neb.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = neb; c.fillRect(0, 0, W, H);
          for (const s of stars) { s.x = (s.x + s.dx * dt + W) % W; const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.tw + s.ph)); c.fillStyle = rgba(tint, a); c.beginPath(); c.arc(s.x, s.y, s.r, 0, 6.283); c.fill(); if (s.r > 1.4) { c.fillStyle = rgba(tint, a * 0.15); c.beginPath(); c.arc(s.x, s.y, s.r * 4, 0, 6.283); c.fill(); } }
          nextShoot -= dt;
          if (nextShoot < 0) { nextShoot = rnd(2.5, 7); shooting.push({ x: rnd(W * 0.2, W), y: rnd(0, H * 0.4), vx: -rnd(500, 800), vy: rnd(180, 320), life: 1 }); }
          for (const s of shooting) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 0.9; const tail = c.createLinearGradient(s.x, s.y, s.x - s.vx * 0.12, s.y - s.vy * 0.12); tail.addColorStop(0, rgba([255, 255, 255], Math.max(0, s.life))); tail.addColorStop(1, "rgba(255,255,255,0)"); c.strokeStyle = tail; c.lineWidth = 2; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * 0.12, s.y - s.vy * 0.12); c.stroke(); }
          shooting = shooting.filter((s) => s.life > 0);
        },
      };
    },
    particles(c, o) {
      // shared engine for hearts / petals / snow / fireflies
      const kind = o.particle || "snow";
      let W = 0, H = 0, ps = [];
      const bgA = hexRgb(o.top || "#140a12"), bgB = hexRgb(o.bottom || "#2b1022"), col = hexRgb(o.color || "#ffffff"), col2 = hexRgb(o.color2 || o.color || "#ffffff");
      const make = (y) => ({ x: Math.random() * W, y: y ?? Math.random() * H, s: rnd(0.5, 1.4), vx: rnd(-12, 12), vy: kind === "hearts" || kind === "fireflies" ? -rnd(12, 40) : rnd(20, 60), rot: rnd(0, 6.3), vr: rnd(-1, 1), ph: rnd(0, 6.3), c: Math.random() < 0.5 ? col : col2 });
      function heart(x, y, s) { c.beginPath(); c.moveTo(x, y + s * 0.3); c.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3); c.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.8, x, y + s); c.bezierCurveTo(x, y + s * 0.8, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3); c.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3); c.fill(); }
      return {
        resize(w, h) { W = w; H = h; const n = Math.round((w * h) / (kind === "snow" ? 9000 : kind === "fireflies" ? 16000 : 22000)); ps = Array.from({ length: n }, () => make()); },
        draw(t, dt) {
          const g = c.createLinearGradient(0, 0, W * 0.3, H); g.addColorStop(0, rgba(bgA, 1)); g.addColorStop(1, rgba(bgB, 1)); c.fillStyle = g; c.fillRect(0, 0, W, H);
          if (o.glow !== false) { const r = c.createRadialGradient(W * 0.5, H * 1.1, 0, W * 0.5, H * 1.1, H * 0.9); r.addColorStop(0, rgba(col, 0.16)); r.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = r; c.fillRect(0, 0, W, H); }
          for (const p of ps) {
            p.x += (p.vx + Math.sin(t * 0.8 + p.ph) * 18) * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
            if (p.y > H + 30) Object.assign(p, make(-20)); if (p.y < -30) Object.assign(p, make(H + 20));
            if (p.x < -30) p.x = W + 20; if (p.x > W + 30) p.x = -20;
            c.save(); c.translate(p.x, p.y); c.rotate(kind === "petals" ? p.rot : 0);
            if (kind === "hearts") { const a = 0.35 + 0.35 * Math.sin(t * 1.5 + p.ph); c.fillStyle = rgba(p.c, a * 0.18); heart(-3 * p.s, -3 * p.s, 24 * p.s); c.fillStyle = rgba(p.c, a); heart(0, 0, 18 * p.s); }
            else if (kind === "petals") { c.fillStyle = rgba(p.c, 0.75); c.beginPath(); c.ellipse(0, 0, 7 * p.s, 4 * p.s, 0, 0, 6.283); c.fill(); c.fillStyle = rgba([255, 255, 255], 0.25); c.beginPath(); c.ellipse(-2 * p.s, -1 * p.s, 3 * p.s, 1.5 * p.s, 0, 0, 6.283); c.fill(); }
            else if (kind === "fireflies") { const a = Math.max(0, Math.sin(t * 1.2 + p.ph)); c.fillStyle = rgba(p.c, a * 0.16); c.beginPath(); c.arc(0, 0, 9 * p.s, 0, 6.283); c.fill(); c.fillStyle = rgba(p.c, a * 0.9); c.beginPath(); c.arc(0, 0, 2.2 * p.s, 0, 6.283); c.fill(); }
            else { c.fillStyle = rgba(p.c, 0.5 + 0.4 * p.s / 1.4); c.beginPath(); c.arc(0, 0, 2.6 * p.s, 0, 6.283); c.fill(); }
            if (kind === "hearts" && Math.sin(t * 3 + p.ph * 7) > 0.97) { c.fillStyle = "rgba(255,255,255,.9)"; c.fillRect(14 * p.s, -4, 2, 2); }
            c.restore();
          }
        },
      };
    },
    rain(c, o) {
      let W = 0, H = 0, drops = [], splash = [];
      const top = hexRgb(o.top || "#0a1220"), bottom = hexRgb(o.bottom || "#1a2a40"), col = hexRgb(o.color || "#9ec5ff");
      return {
        resize(w, h) { W = w; H = h; drops = Array.from({ length: Math.round((w * h) / 4200) }, () => ({ x: Math.random() * w, y: Math.random() * h, l: rnd(10, 26), v: rnd(500, 900), a: rnd(0.15, 0.45) })); },
        draw(t, dt) {
          const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rgba(top, 1)); g.addColorStop(1, rgba(bottom, 1)); c.fillStyle = g; c.fillRect(0, 0, W, H);
          for (let i = 0; i < 3; i++) { const x = (W * (0.2 + i * 0.3) + Math.sin(t * 0.1 + i) * 40), r = c.createRadialGradient(x, H * 0.95, 0, x, H * 0.95, W * 0.25); r.addColorStop(0, rgba(i === 1 ? [255, 160, 90] : col, 0.12)); r.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = r; c.fillRect(0, 0, W, H); }
          c.lineWidth = 1.2;
          for (const d of drops) { d.y += d.v * dt; d.x -= d.v * 0.12 * dt; if (d.y > H) { if (Math.random() < 0.3) splash.push({ x: d.x, y: H - rnd(0, 40), r: 0, a: 0.4 }); d.y = -d.l; d.x = Math.random() * W * 1.1; } c.strokeStyle = rgba(col, d.a); c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x + d.l * 0.12, d.y - d.l); c.stroke(); }
          for (const s of splash) { s.r += 40 * dt; s.a -= dt * 0.8; c.strokeStyle = rgba(col, Math.max(0, s.a)); c.beginPath(); c.ellipse(s.x, s.y, s.r, s.r * 0.3, 0, 0, 6.283); c.stroke(); }
          splash = splash.filter((s) => s.a > 0);
        },
      };
    },
    synthwave(c, o) {
      let W = 0, H = 0, stars = [];
      const sky1 = hexRgb(o.top || "#0b0221"), sky2 = hexRgb(o.bottom || "#3a0b4f"), grid = hexRgb(o.grid || "#ff2bd6"), sun1 = hexRgb(o.sun || "#ffd23f"), sun2 = hexRgb(o.sun2 || "#ff2b8a");
      return {
        resize(w, h) { W = w; H = h; stars = Array.from({ length: 120 }, () => ({ x: Math.random() * w, y: Math.random() * h * 0.55, r: Math.random() * 1.2 + 0.2, p: rnd(0, 6) })); },
        draw(t) {
          const hz = H * 0.62;
          const g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, rgba(sky1, 1)); g.addColorStop(1, rgba(sky2, 1)); c.fillStyle = g; c.fillRect(0, 0, W, hz);
          for (const s of stars) { c.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.5 + s.p))})`; c.fillRect(s.x, s.y, s.r, s.r); }
          const R = Math.min(W, H) * 0.2, cx = W * 0.5, cy = hz - R * 0.35;
          const sg = c.createLinearGradient(0, cy - R, 0, cy + R); sg.addColorStop(0, rgba(sun1, 1)); sg.addColorStop(1, rgba(sun2, 1));
          c.save(); c.beginPath(); c.arc(cx, cy, R, 0, 6.283); c.clip(); c.fillStyle = sg; c.fillRect(cx - R, cy - R, R * 2, R * 2);
          c.fillStyle = rgba(sky2, 1); for (let i = 0; i < 7; i++) { const y = cy + R * 0.1 + i * R * 0.13, hgt = 2 + i * 1.6; c.fillRect(cx - R, y, R * 2, hgt); } c.restore();
          const halo = c.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.6); halo.addColorStop(0, rgba(sun2, 0.35)); halo.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = halo; c.fillRect(cx - R * 1.6, cy - R * 1.6, R * 3.2, R * 3.2);
          c.fillStyle = "#07010f"; c.fillRect(0, hz, W, H - hz);
          // glow = a wide faint line under a thin bright one (much cheaper than canvas shadows)
          const off = (t * 0.6) % 1;
          for (const [lw, a] of [[5, 0.18], [1.4, 0.8]]) {
            c.strokeStyle = rgba(grid, a); c.lineWidth = lw;
            c.beginPath();
            for (let i = 0; i < 18; i++) { const z = (i + off) / 18, y = hz + (H - hz) * z * z; c.moveTo(0, y); c.lineTo(W, y); }
            for (let i = -14; i <= 14; i++) { c.moveTo(cx + i * W * 0.012, hz); c.lineTo(cx + i * W * 0.14, H); }
            c.stroke();
          }
        },
      };
    },
    aurora(c, o) {
      let W = 0, H = 0;
      const bg = hexRgb(o.top || "#020611"), cols = (o.colors || ["#3dffb0", "#38bdf8", "#a855f7"]).map(hexRgb);
      return {
        resize(w, h) { W = w; H = h; },
        draw(t) {
          c.fillStyle = rgba(bg, 1); c.fillRect(0, 0, W, H);
          c.globalCompositeOperation = "lighter";
          cols.forEach((col, k) => {
            for (let band = 0; band < 2; band++) {
              c.beginPath();
              const base = H * (0.28 + k * 0.1 + band * 0.05), amp = H * 0.08;
              c.moveTo(0, H);
              for (let x = 0; x <= W; x += 16) c.lineTo(x, base + Math.sin(x * 0.004 + t * (0.25 + k * 0.07) + band) * amp + Math.sin(x * 0.011 - t * 0.4 + k) * amp * 0.35);
              c.lineTo(W, H); c.closePath();
              const g = c.createLinearGradient(0, base - amp, 0, base + H * 0.35); g.addColorStop(0, rgba(col, 0.22)); g.addColorStop(0.4, rgba(col, 0.07)); g.addColorStop(1, "rgba(0,0,0,0)");
              c.fillStyle = g; c.fill();
            }
          });
          c.globalCompositeOperation = "source-over";
        },
      };
    },
    lava(c, o) {
      let W = 0, H = 0, blobs = [];
      const bg = hexRgb(o.top || "#12030a"), cols = (o.colors || ["#ff4d2e", "#ff9f1c", "#ff2e88"]).map(hexRgb);
      return {
        resize(w, h) { W = w; H = h; blobs = Array.from({ length: 7 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: rnd(0.15, 0.3), sx: rnd(0.02, 0.06), sy: rnd(0.03, 0.08), p: rnd(0, 6), c: cols[i % cols.length] })); },
        draw(t) {
          c.fillStyle = rgba(bg, 1); c.fillRect(0, 0, W, H);
          // soft radial gradients already look blurred; no canvas filter (that was very slow)
          for (const b of blobs) { const x = W * (0.5 + 0.45 * Math.sin(t * b.sx + b.p)), y = H * (0.5 + 0.45 * Math.sin(t * b.sy + b.p * 1.7)), r = Math.min(W, H) * b.r * 1.3; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(b.c, 0.85)); g.addColorStop(0.5, rgba(b.c, 0.35)); g.addColorStop(1, rgba(b.c, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
        },
      };
    },
  };

  // ------------------------------------------------------------ your own background (image / GIF / video)
  // Stored in IndexedDB so big GIFs/videos fit; a link is stored as text.
  const DB = { name: "zest", store: "media" };
  const idb = () => new Promise((ok, fail) => { const r = indexedDB.open(DB.name, 1); r.onupgradeneeded = () => r.result.createObjectStore(DB.store); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });
  const media = {
    async get() { try { const db = await idb(); return await new Promise((ok) => { const q = db.transaction(DB.store).objectStore(DB.store).get("background"); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); }); } catch { return null; } },
    async set(v) { const db = await idb(); await new Promise((ok, fail) => { const tx = db.transaction(DB.store, "readwrite"); tx.objectStore(DB.store).put(v, "background"); tx.oncomplete = ok; tx.onerror = () => fail(tx.error); }); },
    async clear() { try { const db = await idb(); await new Promise((ok) => { const tx = db.transaction(DB.store, "readwrite"); tx.objectStore(DB.store).delete("background"); tx.oncomplete = ok; tx.onerror = ok; }); } catch {} },
  };
  const bgSettings = () => { try { return Object.assign({ blur: 0, dim: 35, glass: 45 }, JSON.parse(localStorage.getItem("zest:bg") || "{}")); } catch { return { blur: 0, dim: 35, glass: 45 }; } };

  // ------------------------------------------------------------ engine
  let canvas = null, ctx2d = null, scene = null, lull = null, raf = 0, last = 0, t = 0, active = null, mediaEl = null, dimEl = null, mediaUrl = "", paletteTimer = 0;
  // 24 fps is smooth for slow ambient motion; drop to 10 fps when Spotify isn't the focused window
  const FRAME = 1000 / 24, FRAME_IDLE = 1000 / 10;
  const SCALE_2D = 0.75; // 2D scenes draw at 75% resolution (the browser upscales; motion hides the softness)

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (document.hidden || now - last < (document.hasFocus() ? FRAME : FRAME_IDLE) - 2) return;
    const dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now; t += dt;
    if (lull) lull.draw(t, dt, active || {});
    else if (scene) scene.draw(t, dt);
  }
  function sizeCanvas() {
    if (!canvas) return;
    const w = innerWidth, h = innerHeight;
    if (lull) lull.resize(w * 0.4, h * 0.4); // the shader is soft anyway: 40% resolution, browser upscales
    else if (scene) { canvas.width = Math.round(w * SCALE_2D); canvas.height = Math.round(h * SCALE_2D); ctx2d.setTransform(SCALE_2D, 0, 0, SCALE_2D, 0, 0); scene.resize(w, h); }
  }
  addEventListener("resize", sizeCanvas);

  async function refreshPalette() {
    if (!active || !active.album) return;
    const p = await albumPalette();
    if (!p || !active) return;
    if (lull) lull.setPalette(p);
    // album-tinted accent across Spotify, like Lull
    let s = document.getElementById("zest-live-album");
    if (!s) { s = document.createElement("style"); s.id = "zest-live-album"; }
    const hex = (c) => "#" + c.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
    s.textContent = `html.zest-live{--zest-album-1:${hex(p.prim)};--zest-album-2:${hex(p.sec)};--spice-button:${hex(p.prim)};--spice-rgb-button:${p.prim.map(Math.round).join(",")}}
html.zest-live.encore-dark-theme,html.zest-live.encore-dark-theme .encore-base-set{--essential-bright-accent:${hex(p.prim)};--text-bright-accent:${hex(p.prim)};--essential-positive:${hex(p.prim)}}
html.zest-live.encore-dark-theme .encore-bright-accent-set{--background-base:${hex(p.prim)};--background-highlight:${hex(p.prim)}}`;
    document.head.appendChild(s);
  }

  async function start(opts) {
    stop();
    active = Object.assign({}, opts);
    // "useScheme": the scene takes its colours from the theme's current colour scheme
    if (active.useScheme) {
      const cs = getComputedStyle(document.documentElement);
      const v = (n) => cs.getPropertyValue(n).trim();
      const pick = (k, n) => { if (!active[k] && v(n)) active[k] = v(n); };
      pick("top", "--spice-sidebar"); pick("bottom", "--spice-main"); pick("color", "--spice-button"); pick("color2", "--spice-notification");
      pick("tint", "--spice-text"); pick("grid", "--spice-button"); pick("sun", "--spice-notification"); pick("sun2", "--spice-button");
      if (!active.colors) active.colors = [v("--spice-button"), v("--spice-notification"), v("--spice-button-active")].filter(Boolean);
    }
    document.documentElement.classList.add("zest-live");
    // panels stay fairly solid so text is readable without (laggy) blur; "Your Background" uses its own slider
    const glass = active.scene === "image" ? bgSettings().glass / 100 : Math.max(0.68, Math.min(0.95, (active.glass ?? 45) / 100 + 0.3));
    document.documentElement.style.setProperty("--zest-glass", String(Math.max(0.05, Math.min(0.95, glass))));
    if (active.scene === "image") return startMedia();
    canvas = document.createElement("canvas");
    canvas.id = "zest-live";
    document.body.prepend(canvas);
    if (active.scene === "lull") {
      lull = createLullRenderer(canvas);
      if (!lull) { canvas.remove(); canvas = null; active.scene = "aurora"; return start(active); }
      refreshPalette();
      paletteTimer = setInterval(refreshPalette, 1500);
    } else {
      const make = SCENES[active.scene] || (["hearts", "petals", "snow", "fireflies"].includes(active.scene) ? (cc, o) => SCENES.particles(cc, { ...o, particle: active.scene }) : SCENES.stars);
      ctx2d = canvas.getContext("2d");
      scene = make(ctx2d, active);
      if (active.album) { refreshPalette(); paletteTimer = setInterval(refreshPalette, 1500); }
    }
    sizeCanvas();
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  async function startMedia() {
    const s = bgSettings();
    const stored = await media.get();
    if (!active || active.scene !== "image") return;
    let src = "", type = "";
    if (stored && stored.blob) { mediaUrl = URL.createObjectURL(stored.blob); src = mediaUrl; type = stored.blob.type || ""; }
    else if (stored && stored.url) { src = stored.url; type = /\.(mp4|webm)(\?|$)/i.test(stored.url) ? "video/mp4" : "image"; }
    dimEl = document.createElement("div");
    dimEl.id = "zest-live-dim";
    if (!src) {
      // no picture yet: soft gradient placeholder until one is chosen
      dimEl.style.background = "radial-gradient(circle at 30% 20%, rgba(var(--spice-rgb-button,30,215,96),.35), transparent 60%), linear-gradient(160deg,#16121f,#05040a)";
      document.body.prepend(dimEl);
      return;
    }
    mediaEl = type.startsWith("video") ? Object.assign(document.createElement("video"), { autoplay: true, loop: true, muted: true, playsInline: true }) : document.createElement("img");
    mediaEl.id = "zest-live-media";
    mediaEl.src = src;
    mediaEl.style.filter = s.blur ? `blur(${s.blur}px)` : "";
    mediaEl.style.transform = s.blur ? "scale(1.06)" : "";
    dimEl.style.background = `rgba(0,0,0,${(s.dim || 0) / 100})`;
    document.body.prepend(dimEl);
    document.body.prepend(mediaEl);
    if (mediaEl.play) mediaEl.play().catch(() => {});
  }

  function stop() {
    cancelAnimationFrame(raf); raf = 0;
    clearInterval(paletteTimer);
    for (const el of [canvas, mediaEl, dimEl]) if (el) el.remove();
    if (mediaUrl) URL.revokeObjectURL(mediaUrl);
    canvas = ctx2d = scene = lull = mediaEl = dimEl = null; mediaUrl = "";
    active = null;
    document.documentElement.classList.remove("zest-live");
    const s = document.getElementById("zest-live-album"); if (s) s.remove();
  }

  Z.live = {
    start, stop, refresh: () => active && start(active), active: () => active,
    createLullRenderer, albumPalette, scenes: Object.keys(SCENES).concat(["hearts", "petals", "snow", "fireflies", "lull", "image"]),
    background: {
      settings: bgSettings,
      setSettings(v) { localStorage.setItem("zest:bg", JSON.stringify(Object.assign(bgSettings(), v))); if (active && active.scene === "image") start(active); },
      async setFile(file) { await media.set({ blob: file, name: file.name }); if (active && active.scene === "image") start(active); },
      async setUrl(url) { await media.set({ url }); if (active && active.scene === "image") start(active); },
      async clear() { await media.clear(); if (active && active.scene === "image") start(active); },
      get: media.get,
    },
  };
  // keep the album palette fresh when the song changes
  Z.ready.then((P) => P.PlayerAPI.getEvents().addListener("update", () => { if (active && active.album) refreshPalette(); }));
})();
