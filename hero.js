/* Телефон с живым сайтом. Каждая следующая работа сначала падает на экран кодом, потом становится сайтом. */
import * as T from "./vendor/three.module.min.js";

const list = WORKS.filter(w => w.hero && KOD[w.id]).sort((a, b) => a.hero - b.hero), N = list.length;
const box = document.getElementById("stage"), canvas = document.getElementById("gl"), now = document.getElementById("now");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, save = navigator.connection?.saveData;
const BUILD = calm ? .01 : 2.6;

let gl;
try { gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); } catch { gl = null; }
if (gl && N) start();

function start() {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 60);
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05;

  /* отражения на корпусе: тёмная комната, две длинные лампы по бокам и одна сверху */
  const room = new T.Scene(), lamp = (x, y, z, w, h, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k * .92, k * .97, k * 1.08), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  room.add(new T.Mesh(new T.SphereGeometry(20, 16, 12), new T.MeshBasicMaterial({ color: 0x070a10, side: T.BackSide })));
  lamp(-9, 2, 3, 2.2, 14, 10); lamp(9, 2, 3, 2.2, 14, 10); lamp(0, 11, 2, 12, 2, 7);
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(room, .03).texture; pm.dispose();

  /* телефон: 0,78 × 1,64 */
  const W = .78, H = 1.64, D = .085, R = .125, B = .022;
  const rr = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
  const bodyG = new T.ExtrudeGeometry(rr(W - .03, H - .03, R - .015), { depth: D - .03, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 4, curveSegments: 20 }); bodyG.translate(0, 0, -(D - .03) / 2);
  const glassG = new T.ShapeGeometry(rr(W - .012, H - .012, R - .006), 20);
  const sw = W - B * 2, sh = H - B * 2, scrG = new T.ShapeGeometry(rr(sw, sh, R - B), 20);
  { const p = scrG.attributes.position, uv = scrG.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / sw + .5, p.getY(i) / sh + .5); }
  const steel = new T.MeshStandardMaterial({ color: 0x6b7484, metalness: 1, roughness: .25 }), black = new T.MeshBasicMaterial({ color: 0x020305 });

  /* экран: прежний сайт, по нему падает код в цветах нового, за кодом остаётся новый */
  const raw = t => { t.colorSpace = T.NoColorSpace; t.minFilter = T.LinearFilter; t.generateMipmaps = false; return t; };
  const blank = raw(new T.DataTexture(new Uint8Array([6, 7, 9, 255]), 1, 1)); blank.needsUpdate = true;
  const letters = raw(new T.CanvasTexture(CODE.mask(36, 45, 36 * 18, 45 * 32)));
  const mat = new T.ShaderMaterial({
    toneMapped: false, uniforms: { a: { value: blank }, b: { value: blank }, w: { value: letters }, p: { value: 0 } },
    vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 u;uniform sampler2D a,b,w;uniform float p;
      float h(float n){return fract(sin(n*91.345)*47453.5453);}
      void main(){vec3 c=texture2D(a,u).rgb;
        if(p>0.){vec2 n=vec2(36.,45.),q=vec2(u.x,1.-u.y)*n,k=floor(q);
          float hd=p*2.05-h(k.x+1.)*.45,d=hd-(k.y+.5)/n.y;
          if(d>0.){vec3 s=texture2D(b,u).rgb,m=texture2D(b,vec2(k.x+.5,n.y-k.y-.5)/n).rgb;float g=texture2D(w,u).a,l=dot(m,vec3(.3,.59,.11));
            vec3 z=vec3(.024,.027,.035)+g*(m*1.35+vec3(.80,.86,.95)*(.10+exp(-d*26.)*.9));c=mix(z,s,smoothstep(.42,.6,d));}
          else c*=.55+.45*smoothstep(0.,-.25,d);}
        gl_FragColor=vec4(c,1.);}` });

  const g = new T.Group(); scene.add(g); g.add(new T.Mesh(bodyG, steel));
  const pane = new T.Mesh(glassG, black); pane.position.z = D / 2 + .0008; g.add(pane);
  const scr = new T.Mesh(scrG, mat); scr.position.z = D / 2 + .002; g.add(scr);
  const shine = new T.Mesh(glassG, new T.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: .06, transparent: true, opacity: .16, blending: T.AdditiveBlending, envMapIntensity: 1.2 })); shine.position.z = D / 2 + .004; g.add(shine);

  /* картинка, а как только пойдёт видео, то видео */
  const loader = new T.TextureLoader(), films = list.map(() => ({}));
  const film = (i, move) => {
    const f = films[i];
    if (!f.pic) f.pic = raw(loader.load(`v/${list[i].id}.webp`, () => { f.ready = true; }));
    if (move && !f.v && !save) {
      const v = f.v = document.createElement("video"); v.muted = v.playsInline = true; v.preload = "auto"; v.src = `v/${list[i].id}.mp4`;
      v.addEventListener("playing", () => { if (!f.tex) f.tex = raw(new T.VideoTexture(v)); }, { once: true });
    }
    return f;
  };
  const look = f => f.tex || (f.ready ? f.pic : blank);
  let base = 0;
  const fit = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    gl.setPixelRatio(Math.min(devicePixelRatio, w < 760 ? 2 : 1.75)); gl.setSize(w, h, false);
    cam.aspect = w / h;
    /* телефон стоит ровно между текстом и подписью */
    const at = box.getBoundingClientRect().top, top = document.querySelector(".hero-text").getBoundingClientRect().bottom - at, foot = now.getBoundingClientRect().top - at;
    const part = Math.max(180, foot - top - 10) / h, full = 1.76 / part;
    cam.position.set(0, 0, full / (2 * Math.tan(cam.fov * Math.PI / 360))); cam.updateProjectionMatrix();
    base = (h / 2 - (top + foot) / 2) / h * full;
  };
  new ResizeObserver(fit).observe(box); document.fonts?.ready.then(fit); fit();

  let cur = 0, next = 0, t = 0, last = 0, clock = 0, p = 0, seen = true, mx = 0, my = 0, tx = 0, ty = 0, shown = false, tick = 0, first = calm ? 1 : 0;
  const label = i => { now.classList.add("swap"); setTimeout(() => { const w = list[i]; now.href = w.url; now.children[0].textContent = w.name; now.children[1].textContent = w.what; now.classList.remove("swap"); }, 320); };
  const go = () => { if (p || first < 1) return; next = (cur + 1) % N; const f = film(next, true); if (f.v) { try { f.v.currentTime = 0; } catch {} f.v.play().catch(() => {}); } p = .0001; clock = 0; label(next); CODE.play(next); };
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  box.addEventListener("click", go);
  new IntersectionObserver(e => { const was = seen; seen = e[0].isIntersecting; if (seen && !was) { last = 0; requestAnimationFrame(frame); } else if (!seen) films.forEach(f => f.v?.pause()); }).observe(box);
  document.addEventListener("visibilitychange", () => { last = 0; });

  function frame(ms) {
    if (!seen) return;
    const dt = last ? Math.min(.05, (ms - last) / 1000) : 0; last = ms; t += dt; tick++;
    const f = film(cur, true);
    if (shown) { clock += dt; first = Math.min(1, first + dt / BUILD); }
    if (!p && f.v?.paused && !f.v.ended && tick % 20 === 1) f.v.play().catch(() => {});
    if (!p && (f.v?.ended || clock > (f.v ? 12 : 7))) go();
    if (p) { p = Math.min(1, p + dt / BUILD); if (p >= 1) { f.v?.pause(); cur = next; p = 0; } }

    const A = mat.uniforms, busy = p > 0, n = film(busy ? next : cur, true);
    A.a.value = !busy && first < 1 ? blank : look(busy ? f : n); A.b.value = look(n); A.p.value = busy ? p : first < 1 ? first : 0;

    mx += (tx - mx) * Math.min(1, dt * 4); my += (ty - my) * Math.min(1, dt * 4);
    const idle = calm ? 0 : 1;
    g.rotation.set(Math.sin(t * .5) * .03 * idle + my * .1, Math.sin(t * .42) * .2 * idle + mx * .24, 0);
    g.position.set(0, base + Math.sin(t * .7) * .012 * idle, 0);
    gl.render(scene, cam);
    if (!shown && f.ready) { shown = true; box.classList.add("gl"); }
    requestAnimationFrame(frame);
  }
  film(1 % N, false); requestAnimationFrame(frame);
}
