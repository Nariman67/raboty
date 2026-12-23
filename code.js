/* Код на весь экран. Буквы стоят на месте, по ним падает свет. На первом экране из букв проступает большая картинка сайта. */
const CODE = (() => {
  const COLS = 128, ROWS = 64, CW = 12, CH = 21;
  const list = WORKS.filter(w => w.hero && KOD[w.id]).sort((a, b) => a.hero - b.hero);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* какой кусок снимка показывать огромным: центр по высоте и доля ширины */
  const EYE = { lion: [.33, 1], omarov: [.27, .9], m1: [.44, 1], blackroom: [.5, 1], uppercut: [.3, 1], bronson: [.17, .82] };

  /* лист с кодом одной работы: белые буквы на прозрачном, ровная сетка */
  const pages = new Map();
  const page = i => {
    if (pages.has(i)) return pages.get(i);
    const c = document.createElement("canvas"); c.width = COLS * CW; c.height = ROWS * CH;
    const g = c.getContext("2d"), face = "ui-monospace,Consolas,Menlo,monospace";
    g.font = `600 20px ${face}`; g.font = `600 ${(20 * CW / g.measureText("0").width).toFixed(2)}px ${face}`;
    g.fillStyle = "#fff"; g.textBaseline = "middle";
    const s = KOD[list[i].id];
    for (let y = 0; y < ROWS; y++) {
      const row = s.slice(y * COLS, y * COLS + COLS), Y = (y + .53) * CH;
      if (/^[\x20-\x7e]*$/.test(row)) g.fillText(row, 0, Y); else for (let x = 0; x < row.length; x++) g.fillText(row[x], x * CW, Y);
    }
    pages.set(i, c); if (pages.size > 3) pages.delete(pages.keys().next().value);
    return c;
  };
  /* трафарет из букв для других картинок страницы */
  const mask = (cols, rows, w, h, i = 0) => { const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(page(i), 0, 0, cols * CW, rows * CH, 0, 0, w, h); return c; };

  const cv = document.getElementById("rain"), g = cv.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!g || !list.length) return { page, mask, play() {} };

  const sh = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(s)); return s; };
  const pr = g.createProgram();
  g.attachShader(pr, sh(g.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"));
  g.attachShader(pr, sh(g.FRAGMENT_SHADER, `precision highp float;
    uniform vec2 R,C,M;uniform float t,p,ka,kb,q,top,foot,gap,fold;uniform sampler2D PA,PB,IA,IB;uniform vec4 FA,FB;
    float h(float n){return fract(sin(n*91.345)*47453.5453);}
    vec3 see(sampler2D s,vec4 f,vec2 m){vec2 v=f.xy+m*f.zw;return texture2D(s,v).rgb*step(0.,v.y)*step(v.y,1.);}
    void main(){
      vec2 x=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),c=floor(x/C),f=x/C-c,n=R/C,m=(c+.5)/n;
      float hd=p*n.y*1.7-h(c.x*1.7+3.)*n.y*.6,nw=p>0.?step(c.y,hd):0.;
      vec2 u=(mod(c,vec2(${COLS}.,${ROWS}.))+f)/vec2(${COLS}.,${ROWS}.);
      float a=mix(texture2D(PA,u).a,texture2D(PB,u).a,nw);
      float e2=abs(m.x-.5)*2.,far=(e2-gap)/(1.-gap);vec2 fx=x/R;float e3=abs(fx.x-.5)*2.;vec2 v=fold>.5?vec2(max(far,0.),m.y):m,z=fold>.5?vec2(max((e3-gap)/(1.-gap),0.),fx.y):fx;
      float side=fold>.5?smoothstep(-.02,.1,(e3-gap)/(1.-gap)):1.;vec3 i=mix(see(IA,FA,v)*ka,see(IB,FB,v)*kb,nw)*side,s=mix(see(IA,FA,z)*ka,see(IB,FB,z)*kb,nw)*side;i=mix(i,s,.8);
      float r=0.,w=0.;
      for(int k=0;k<3;k++){float e=float(k)*37.,len=mix(9.,30.,h(c.x+e)),per=n.y+len+h(c.x*2.+e)*60.,y=floor(mod(t*mix(5.,17.,h(c.x*3.+e))+h(c.x*5.+e)*per,per))-c.y;
        if(y>=0.){r=max(r,exp(-y*3./len));w=max(w,step(y,.5));}}
      float k=max(ka,kb),l=dot(i,vec3(.3,.59,.11));
      vec3 cool=vec3(.80,.86,.95),o=mix(cool*l,i,.94)*(1.05+.75*r)+cool*(.04+mix(.09,.17,q)*r+w*(.1+.6*l+.3*q));
      if(p>0.){float b=hd-c.y;o+=cool*step(0.,b)*(exp(-b*.9)*.9+exp(-b*.16)*.22);}
      vec2 d=(x-M)/R.y;o+=cool*.42*exp(-dot(d,d)*70.);
      float Y=x.y/R.y,X=abs(x.x/R.x-.5),low=smoothstep(foot-.03,foot+.02,Y)*(fold>.5?1.-smoothstep(.09,.17,X):1.);
      float first=mix(.13,1.,smoothstep(top-.01,top+.12,Y))*(1.-.88*low),rest=fold>.5?mix(.12,1.,smoothstep(.24,.47,X)):mix(.16,.6,smoothstep(.3,.5,X));
      o*=mix(first,rest,q);
      gl_FragColor=vec4(vec3(.031,.035,.043)+o*a+s*mix(first,rest,q)*.2,1.);}`));
  g.linkProgram(pr); g.useProgram(pr);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, "a"); g.vertexAttribPointer(g.getAttribLocation(pr, "a"), 2, g.FLOAT, false, 0, 0);
  const U = {}; for (const k of ["R", "C", "M", "t", "p", "ka", "kb", "q", "top", "foot", "gap", "fold", "PA", "PB", "IA", "IB", "FA", "FB"]) U[k] = g.getUniformLocation(pr, k);

  const tex = () => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0])); return t; };
  const put = (t, src) => { g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); };
  /* два набора: что на экране сейчас и что придёт следом */
  let A = { page: tex(), img: tex(), i: -1, on: 0 }, B = { page: tex(), img: tex(), i: -1, on: 0 };
  const pics = [];
  const fill = (s, i) => {
    if (s.i === i) return; s.i = i; s.on = 0; put(s.page, page(i));
    const im = pics[i] ||= Object.assign(new Image(), { src: `v/${list[i].id}.webp` });
    im.decode().then(() => { if (s.i === i) { put(s.img, im); s.on = 1; draw(); } }).catch(() => {});
  };

  let W = 1, H = 1, D = 1, cx = 9, cy = 16, p = 0, t = 40, last = 0, mx = -1e5, my = -1e5, tx = -1e5, ty = -1e5, raf = 0, tick = 0, sy = scrollY, push = 0, top = .3, foot = .8, gap = .15, fold = 0;
  const size = () => {
    W = cv.clientWidth; H = cv.clientHeight; const small = W < 760; D = Math.min(devicePixelRatio || 1, small ? 2 : 1.5);
    cv.width = Math.round(W * D); cv.height = Math.round(H * D); cx = Math.round((small ? 7.4 : 9) * D); cy = Math.round(cx * CH / CW);
    const e = document.querySelector(".hero-text"); top = (e.offsetTop + e.offsetHeight) / H; const n = document.getElementById("now").getBoundingClientRect(); foot = (n.top + scrollY - 10) / H;
    fold = W > H * 1.15 ? 1 : 0; gap = (foot - top) * H * .25 / (W / 2); g.viewport(0, 0, cv.width, cv.height); draw();
  };
  /* на широком экране картинка стоит дважды, лицом к телефону; на узком одна во весь экран */
  const crop = i => {
    const [y, z] = EYE[list[Math.max(0, i)].id], w = z, h = w * 390 / 844 * H / (fold ? W / 2 * (1 - gap) : W), mid = (top + 1) / 2;
    if (!fold && h > 1) { const k = 1 / h; return [.5 - w * k / 2, 0, w * k, 1]; }
    return [.5 - w / 2, y - h * mid, w, h];
  };
  function draw() {
    const k = Math.min(1, Math.max(0, 1 - scrollY / (H * .75)));
    const bind = (n, s, loc) => { g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, s); g.uniform1i(loc, n); };
    bind(0, A.page, U.PA); bind(1, B.page, U.PB); bind(2, A.img, U.IA); bind(3, B.img, U.IB);
    g.uniform2f(U.R, cv.width, cv.height); g.uniform2f(U.C, cx, cy); g.uniform2f(U.M, mx * D, my * D); g.uniform1f(U.t, t); g.uniform1f(U.p, p);
    g.uniform1f(U.ka, A.on * k); g.uniform1f(U.kb, B.on * k); g.uniform1f(U.q, 1 - k); g.uniform1f(U.top, top); g.uniform1f(U.foot, foot); g.uniform1f(U.gap, gap); g.uniform1f(U.fold, fold); g.uniform4fv(U.FA, crop(A.i)); g.uniform4fv(U.FB, crop(B.i));
    g.drawArrays(g.TRIANGLES, 0, 3); g.activeTexture(g.TEXTURE0);
  }
  /* свет идёт быстрее, когда страницу листают */
  addEventListener("scroll", () => { push = Math.min(3.5, push + Math.abs(scrollY - sy) * .006); sy = scrollY; if (calm) draw(); }, { passive: true });
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") { if (tx < 0) { mx = e.clientX; my = e.clientY; } tx = e.clientX; ty = e.clientY; } }, { passive: true });
  const DUR = 2.6; let run = false;
  const loop = ms => {
    raf = requestAnimationFrame(loop); const dt = last ? Math.min(.05, (ms - last) / 1000) : 0; last = ms; tick++;
    t += dt * (1 + push); push *= Math.exp(-dt * 2.4); mx += (tx - mx) * Math.min(1, dt * 9); my += (ty - my) * Math.min(1, dt * 9);
    if (run) { p = Math.min(1, p + dt / DUR); if (p >= 1) { [A, B] = [B, A]; p = 0; run = false; const n = (A.i + 1) % list.length; setTimeout(() => fill(B, n), 900); } }
    if (scrollY < H || tick % 2) draw();
  };
  const play = i => { fill(B, i); if (calm) { [A, B] = [B, A]; draw(); return; } if (run) return; p = 0; run = true; };
  new ResizeObserver(size).observe(cv); size(); document.fonts?.ready.then(size); play(0);
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); cancelAnimationFrame(raf); cv.hidden = true; });
  if (!calm) { raf = requestAnimationFrame(loop); document.addEventListener("visibilitychange", () => { last = 0; }); }
  document.documentElement.classList.add("rain");
  return { page, mask, play };
})();
