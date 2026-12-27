/* Первый экран: ночная улица, витрина загорается по частям. Фотография и один шейдер, без библиотек. */
{
  const box = document.getElementById("street"), c = document.getElementById("gl"), root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, word = (box.dataset.sign || "Ваше название").toUpperCase();
  /* где что на картинке, в долях: ось, фасад, вывеска, земля, дверь, фонари */
  const WIDE = { w: 1920, h: 1080, src: "v/ulica-1920.webp", low: "v/ulica-1280.webp", ax: .4995, left: .197, right: .792, sign: .4665, size: .046, ground: .806, d0: .398, d1: .602, l0: .223, l1: .764, edge: .16 };
  const TALL = { w: 1088, h: 1920, src: "v/ulica-m.webp", low: "v/ulica-m.webp", ax: .504, left: .122, right: .887, sign: .4165, size: .0300, ground: .735, d0: .342, d1: .661, l0: .088, l1: .922, edge: .03 };
  const K = 4.6, f = x => x.toFixed(5);
  const FS = P => `#version 300 es
precision highp float;
uniform sampler2D img, sgn; uniform vec2 res, mouse; uniform vec4 map; uniform float t, dpr, rain; uniform vec4 on; uniform float signOn;
in vec2 p; out vec4 o;
float h1(vec2 v){ v = fract(v * vec2(.1031, .1030) + .013); v += dot(v, v.yx + 33.33); return fract((v.x + v.y) * v.x * 7.31 + v.y); }
float n2(vec2 v){ vec2 i = floor(v), f = fract(v); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+1.), f.x), f.y); }
/* круги от капель: одна капля на клетку */
vec2 ring(vec2 q, float k){ vec2 i = floor(q), r = vec2(0);
  for (int y=-1; y<=1; y++) for (int x=-1; x<=1; x++) { vec2 g = i + vec2(x,y); float a = h1(g+k), tt = fract(t*(.45+.3*a) + a*7.); vec2 d = q - g - .2 - .6*vec2(h1(g+3.1+k), h1(g+8.7+k)); float l = length(d) + 1e-4; float w = sin((l - tt*.75)*38.) * smoothstep(.12, 0., abs(l - tt*.75)) * (1.-tt)*(1.-tt); r += d/l*w; }
  return r; }
void main(){
  vec2 px = p * res, u = (px - map.xy) / map.zw;
  float g = clamp((u.y - ${f(P.ground)}) / (1. - ${f(P.ground)}), 0., 1.3);
  u.x += mouse.x * (.0025 + .010*g); u.y += mouse.y * .002;
  vec2 q = u, rg = vec2(0); float wet = smoothstep(0., .06, g);
  if (wet > 0. && rain > 0.) { float z = 1. / (.24 + g); vec2 gp = vec2((u.x - .5) * z * ${f(15 * P.w / 1920)}, z * 13.); rg = ring(gp, 0.) + .7*ring(gp*1.7 + 5., 9.); q += rg * vec2(.0032, .0045) * wet * rain; }
  vec3 lit = texture(img, clamp(q, .001, .999)).rgb;
  float lum = dot(lit, vec3(.35, .5, .15));
  vec3 dark = vec3(.36, .47, .66) * (lum / (lum + .85)) * .30 + lit * .02;
  dark *= mix(1., .7, wet);
  /* свет по частям: дверь, левое окно, правое окно, фонари */
  float x = q.x, e = mix(.010, .05, wet);
  float door = smoothstep(${f(P.d0)}-e, ${f(P.d0)}+e, x) * smoothstep(${f(P.d1)}+e, ${f(P.d1)}-e, x);
  float lw = smoothstep(${f(P.d0)}+e, ${f(P.d0)}-e, x), rw = smoothstep(${f(P.d1)}-e, ${f(P.d1)}+e, x);
  float lamp = (1. - wet) * smoothstep(${f(P.left)}+.052, ${f(P.left)}+.040, x) + (1. - wet) * smoothstep(${f(P.right)}-.052, ${f(P.right)}-.040, x);
  lamp = clamp(lamp, 0., 1.);
  float k = door*on.x + (lw*on.y + rw*on.z)*(1.-lamp) + lamp*on.w, all = max(on.x, max(on.y, on.z));
  float breath = 1. + .025*sin(t*.7 + x*9.) + .02*(n2(vec2(t*2.2, floor(x*3.)))-.5);
  vec3 col = mix(dark, lit * breath, clamp(k, 0., 1.));
  /* мокрый камень мерцает, пока идёт дождь */
  float tw = n2(vec2(u.x*${f(260 * P.w / 1920)}, g*150.) + vec2(t*.6, -t*1.7)) * n2(vec2(u.x*${f(90 * P.w / 1920)} - t*.5, g*60. + t*.9));
  col += lit * lit * wet * all * (tw - .22) * 1.4;
  col += lit * dot(rg, vec2(.4, 1.)) * wet * all * .8 * rain;
  /* вывеска: буквы, их свет на стене и на камне */
  vec2 s = vec2((q.x - ${f(P.ax)}) / ${f(P.right - P.left)} + .5, (q.y - ${f(P.sign)}) / ${f(P.size * K)} + .5);
  if (s.x > 0. && s.x < 1. && s.y > 0. && s.y < 1.) { vec3 m = texture(sgn, s).rgb;
    col += vec3(1., .56, .20) * m.g * .55 * signOn + vec3(1., .50, .16) * m.b * .30 * signOn;
    col = mix(col, mix(vec3(.15, .14, .135), vec3(1., .91, .74), signOn), m.r); }
  col += lit * vec3(1., .7, .4) * exp(-pow((x - ${f(P.ax)}) / .15, 2.)) * wet * smoothstep(1.25, .1, g) * .25 * signOn;
  /* дождь виден только против света */
  float near = textureLod(img, clamp(vec2(u.x, u.y + .02), .01, .99), 5.5).r * all, rn = 0.;
  for (int i=0; i<2; i++) { float n = float(i); vec2 v = px / dpr, r = vec2(v.x*(.55 - .2*n) + v.y*.035, v.y*(.012 - .003*n) - t*(2.3 - .5*n)); float cx = floor(r.x), a = h1(vec2(cx, n + 2.)), yy = r.y + a*13.; rn += step(.90, h1(vec2(cx, floor(yy) + n*31.))) * smoothstep(0., .5, fract(yy)) * smoothstep(1., .85, fract(yy)) * smoothstep(.5, .1, abs(fract(r.x)-.5)); }
  col += vec3(1., .86, .66) * rn * (near * .28 + .008) * rain;
  /* за краями картинки улица уходит в ночь */
  float edge = smoothstep(0., ${f(P.edge)}, u.x) * smoothstep(1., ${f(1 - P.edge)}, u.x) * smoothstep(-.02, .28, u.y) * smoothstep(1., .93, u.y);
  col = mix(vec3(.0235, .0314, .0471), col, edge);
  o = vec4(col + (h1(px + fract(t)*91.) - .5) * .012, 1.);
}`;
  const VS = `#version 300 es
in vec2 a; out vec2 p; void main(){ p = vec2(a.x*.5+.5, .5-a.y*.5); gl_Position = vec4(a, 0, 1); }`;

  /* буквы вывески: красный канал сами буквы, зелёный ближний свет, синий дальний */
  const letters = P => {
    const W = 1536, H = Math.round(W * (P.size * K * P.h) / ((P.right - P.left) * P.w)), ls = [...word], sp = .15;
    const layer = (blur, gain) => {
      const k = document.createElement("canvas"), g = k.getContext("2d", { willReadFrequently: true }); k.width = W; k.height = H; g.fillStyle = "#fff"; let s = H / K;
      const wid = () => { g.font = `${s}px "Tenor Sans"`; return ls.reduce((n, l) => n + g.measureText(l).width + s * sp, -s * sp); }, full = wid(); if (full > W * .84) s *= W * .84 / full;
      let x = (W - wid()) / 2; if (blur) g.filter = `blur(${blur * H / 300}px)`;
      for (const l of ls) { g.fillText(l, x, H / 2 + s * .35); x += g.measureText(l).width + s * sp; }
      const d = g.getImageData(0, 0, W, H).data; return i => Math.min(255, d[i + 3] * gain);
    };
    const a = layer(0, 1), b = layer(9, 1.5), d = layer(30, 2.4), o = new Uint8Array(W * H * 4);
    for (let i = 0; i < o.length; i += 4) { o[i] = a(i); o[i + 1] = b(i); o[i + 2] = d(i); o[i + 3] = 255; }
    return [W, H, o];
  };

  const gl = c.getContext("webgl2", { antialias: false, alpha: false }), flat = e => { e && console.warn(e); root.classList.add("flat"); };
  let P, u, w, h, r, q = 1, mx = 0, my = 0, tx = 0, ty = 0, t0 = 0, run = false, last = 0, slow = 0, frames = 0, seen = true;

  async function scene() {
    const N = P = innerWidth / innerHeight < .8 ? TALL : WIDE, img = new Image(); img.src = N === WIDE && innerWidth * Math.min(devicePixelRatio || 1, 1.5) <= 1300 ? N.low : N.src;
    await Promise.all([img.decode(), document.fonts.load('40px "Tenor Sans"', word).catch(() => {})]); if (P !== N) return;
    const sh = (ty, s) => { const x = gl.createShader(ty); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS(P))); gl.bindAttribLocation(pr, 0, "a"); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = (n, put) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); put(); gl.generateMipmap(gl.TEXTURE_2D); };
    tex(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img));
    const [W, H, o] = letters(P); tex(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, o));
    u = Object.fromEntries(["img", "sgn", "res", "map", "t", "on", "signOn", "mouse", "dpr", "rain"].map(n => [n, gl.getUniformLocation(pr, n)])); gl.uniform1i(u.img, 0); gl.uniform1i(u.sgn, 1);
    fit();
  }
  const fit = () => { w = box.clientWidth; h = box.clientHeight; r = Math.min(devicePixelRatio || 1, w < 760 ? 2 : 1.5) * q; c.width = Math.round(w * r); c.height = Math.round(h * r); gl.viewport(0, 0, c.width, c.height); };

  const ease = x => 1 - (1 - x) ** 3, ramp = (t, a, d) => ease(Math.min(1, Math.max(0, (t - a) / d)));
  /* лампа берётся не сразу: пара осечек, потом ровный свет */
  const spark = (t, a) => { const x = t - a; return x < 0 ? 0 : x < .07 ? .8 : x < .16 ? .1 : x < .24 ? .9 : x < .42 ? .22 : Math.min(1, .7 + (x - .42) * 1.2); };
  const place = t => {
    const push = calm ? 1 : 1 + .06 * (1 - ease(Math.min(1, t / 5.5))), tall = P === TALL;
    const sc = push * (tall ? Math.max(w / 1088, Math.min(h / 1920, w * 1.02 / ((P.right - P.left) * 1088))) : Math.min(w * .84 / ((P.right - P.left) * 1920), h * .93 / 1080)), H = P.h * sc, top = tall ? Math.max(h - H, h * .3 - .385 * H) : h * 1.035 - H;
    return [sc, w / 2 - P.ax * P.w * sc, top + (push - 1) * h * .16];
  };
  const draw = now => {
    const t = calm ? 60 : (now - t0) / 1000, [sc, X, Y] = place(t); mx += (tx - mx) * .05; my += (ty - my) * .05;
    gl.uniform2f(u.res, c.width, c.height); gl.uniform1f(u.dpr, r); gl.uniform4f(u.map, X * r, Y * r, sc * P.w * r, sc * P.h * r); gl.uniform1f(u.t, t % 600); gl.uniform1f(u.rain, calm ? 0 : 1);
    gl.uniform4f(u.on, ramp(t, .5, .9), ramp(t, 1.0, .9), ramp(t, 1.25, .9), spark(t, 1.7)); gl.uniform1f(u.signOn, spark(t, 2.2)); gl.uniform2f(u.mouse, mx, my); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = now => {
    if (!run) return; t0 ||= now;
    /* слабому телефону меньше точек, а не меньше кадров */
    if (last && now - last < 200) { slow += now - last; if (++frames === 45) { if (slow / 45 > 24 && q > .5) { q *= .75; fit(); } frames = slow = 0; } } last = now;
    draw(now); requestAnimationFrame(loop);
  };
  const go = () => { const want = u && seen && !document.hidden && !calm; if (want && !run) { run = true; last = 0; requestAnimationFrame(loop); } else if (!want) run = false; };

  if (!gl) flat(); else scene().then(() => {
    draw(performance.now()); root.classList.add("lit");
    if (matchMedia("(hover:hover)").matches) addEventListener("pointermove", e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
    addEventListener("resize", async () => { if ((innerWidth / innerHeight < .8 ? TALL : WIDE) !== P) await scene().catch(flat); fit(); draw(performance.now()); });
    c.addEventListener("webglcontextlost", () => { run = false; u = null; flat(); });
    new IntersectionObserver(e => { seen = e[0].isIntersecting; go(); }).observe(box); document.addEventListener("visibilitychange", go); go();
  }).catch(flat);
}
