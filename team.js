/* Знак рубля в объёме. Нарисован мелко, и показан буквами кода. */
{
  const cv = document.getElementById("seat"), out = cv?.getContext("2d");
  if (out) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, coded = typeof CODE !== "undefined";
    const mk = () => { const c = document.createElement("canvas"); return [c, c.getContext("2d")]; }, [low, g] = mk(), [mid, gm] = mk();
    /* знак в своих мерах: высота 1, стойка, дуга и перекладина */
    const sign = new Path2D(); sign.moveTo(-.2, .5); sign.lineTo(-.2, -.425); sign.lineTo(.08, -.425); sign.arc(.08, -.17, .255, -Math.PI / 2, Math.PI / 2); sign.lineTo(-.38, .085); sign.moveTo(-.38, .315); sign.lineTo(.16, .315);
    const U = coded ? 3 : 1; let W = 1, H = 1, C = 1, Q = 1, letters = null, late = [], t = 0, last = 0, raf = 0;
    const draw = () => {
      const a = calm ? .3 : Math.sin(t * .62) * .52, co = Math.cos(a), si = Math.sin(a), k = H * .86, N = 16;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, C * U, Q * U); g.lineWidth = .14; g.lineJoin = "miter"; g.lineCap = "butt";
      for (let i = 0; i <= N; i++) {
        const z = (i / N - .5) * .2, f = i / N; g.setTransform(C * U / W * k * co, 0, 0, Q * U / H * k, C * U / W * (W / 2 + z * si * k * 1.5), Q * U / 2);
        g.strokeStyle = i === N ? "#fff" : `rgb(${34 + 30 * f | 0},${37 + 32 * f | 0},${44 + 36 * f | 0})`; g.stroke(sign);
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      /* знак складывается из падающих букв, потом по нему время от времени проходит свет */
      if (!calm) {
        for (let x = 0; x < C; x++) { const y = Math.floor((t * .95 - late[x] * .8) * Q); if (y < Q) g.clearRect(x * U, Math.max(0, y) * U, U, Q * U); }
        g.globalCompositeOperation = "source-atop";
        for (let x = 0; x < C; x++) { const y = (t * (7 + 9 * late[x]) + late[(x * 7) % C] * Q * 2) % (Q * 2); g.fillStyle = "#08090b66"; g.fillRect(x * U, (Math.floor(y) - 5) * U, U, 5 * U); }
        g.globalCompositeOperation = "source-over";
      }
      const w = cv.width, h = cv.height; out.imageSmoothingEnabled = gm.imageSmoothingEnabled = !coded; out.globalCompositeOperation = "copy"; out.drawImage(low, 0, 0, w, h);
      if (!coded) return;
      out.globalCompositeOperation = "source-in"; out.fillStyle = "#08090b"; out.fillRect(0, 0, w, h); out.globalCompositeOperation = "source-over";
      gm.globalCompositeOperation = "copy"; gm.drawImage(low, 0, 0, w, h); gm.globalCompositeOperation = "destination-in"; gm.drawImage(letters, 0, 0); out.drawImage(mid, 0, 0);
    };
    const fit = () => {
      const b = cv.getBoundingClientRect(), r = Math.min(devicePixelRatio || 1, 2); W = b.width; H = b.height;
      C = Math.min(128, Math.round(W / (W < 600 ? 4.6 : 7.4))); Q = Math.min(64, Math.round(H / (W / C * 1.75)));
      cv.width = mid.width = Math.round(W * r); cv.height = mid.height = Math.round(H * r); low.width = coded ? C * U : cv.width; low.height = coded ? Q * U : cv.height;
      if (!coded) { C = low.width; Q = low.height; } else letters = CODE.mask(C, Q, cv.width, cv.height);
      late = Array.from({ length: C }, Math.random); draw();
    };
    const loop = ms => { raf = requestAnimationFrame(loop); t += last ? Math.min(.05, (ms - last) / 1000) : 0; last = ms; draw(); };
    new ResizeObserver(fit).observe(cv); fit();
    if (!calm) new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); last = 0; if (e.isIntersecting) raf = requestAnimationFrame(loop); }).observe(cv);
  }
}
