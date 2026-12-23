/* личная ссылка друга, готовое сообщение, карточки работ, появление при прокрутке */
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ?egor -> «от Егора». Код помнится, пока открыта вкладка. Неизвестный код тоже доходит до Наримана. */
  let code = (location.search.slice(1).split("&")[0] || "").split("=")[0].toLowerCase();
  if (!/^[a-z0-9_-]{2,20}$/.test(code) || /^(utm|yclid|gclid|fbclid|from|ref)/.test(code)) code = "";
  try { code ? sessionStorage.setItem("ot", code) : code = sessionStorage.getItem("ot") || ""; } catch {}
  const from = code && (Object.hasOwn(FRIENDS, code) ? FRIENDS[code] : code);
  const text = "Здравствуйте! " + (from ? `Я от ${from}. ` : "") + "Хочу обсудить сайт.";
  if (from) { const f = $("#from"); f.textContent = "Вы от " + from; f.hidden = false; }

  const q = encodeURIComponent(text), tg = `https://t.me/${CONTACT.telegram}?text=${q}`;
  const wa = CONTACT.whatsapp && `https://wa.me/${CONTACT.whatsapp}?text=${q}`;
  $$("[data-write]").forEach(a => { a.href = tg; a.rel = "noopener"; });

  /* кто хочет в команду: своё сообщение, имя и город человек дописывает сам */
  const join = "Здравствуйте! " + (from ? `Я от ${from}. ` : "") + "Хочу в вашу команду, на канал подписка есть.\nМеня зовут: \nМой город: ";
  $$("[data-team]").forEach(a => { a.href = `https://t.me/${CONTACT.telegram}?text=${encodeURIComponent(join)}`; a.rel = "noopener"; });
  const add = (href, label) => { const a = document.createElement("a"); a.className = "btn quiet"; a.href = href; a.textContent = label; $("#ways").append(a); };
  if (wa) add(wa, "Написать в WhatsApp");
  /* когда способов несколько, верхние кнопки ведут к выбору, а не сразу в Telegram */
  if (wa || CONTACT.phone) $$(".hero [data-write], .bar [data-write]").forEach(a => a.href = "#napisat");

  $("#grid").innerHTML = WORKS.map(w => `<a class="work" href="${w.url}" target="_blank" rel="noopener">
    <span class="phone"><img src="v/${w.id}.webp" alt="" width="390" height="844" loading="lazy" decoding="async"><video data-src="v/${w.id}.mp4" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video></span>
    <b>${w.name}</b><span class="what">${w.what}</span><span class="now-tag">${w.now}</span></a>`).join("");

  /* видео в карточках: грузятся и играют только на экране */
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, save = navigator.connection?.saveData;
  if (!save) {
    const see = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target;
      if (!e.isIntersecting) return v.pause();
      if (!v.src) { v.src = v.dataset.src; v.addEventListener("playing", () => v.classList.add("on"), { once: true }); }
      if (!calm) v.play().catch(() => {});
    }), { threshold: .35 });
    $$(".work video").forEach(v => see.observe(v));
  }

  /* карточка: снимок собран из букв кода, буквы осыпаются сверху вниз и остаётся сайт */
  const rain = typeof CODE !== "undefined" && document.documentElement.classList.contains("rain") && !calm;
  const reveal = (ph, n) => {
    const img = $("img", ph), w = ph.clientWidth, h = ph.clientHeight, r = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * r), H = Math.round(h * r), C = Math.round(w / 5.6), R = Math.round(h / 9.8);
    const mk = (a, b) => { const c = document.createElement("canvas"); c.width = a; c.height = b; return [c, c.getContext("2d")]; };
    const [lo, l] = mk(C, R); l.drawImage(img, 0, 0, C, R);
    const [c, g] = mk(W, H); g.imageSmoothingEnabled = false; g.fillStyle = "#23262c"; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter"; g.drawImage(lo, 0, 0, W, H); g.drawImage(lo, 0, 0, W, H);
    g.globalCompositeOperation = "destination-in"; g.drawImage(CODE.mask(C, R, W, H, n % 6), 0, 0);
    g.globalCompositeOperation = "destination-over"; g.fillStyle = "#08090b"; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over";
    ph.append(c); ph.classList.add("ok");
    const late = Array.from({ length: C }, () => Math.random()), done = new Float32Array(C), cw = W / C, chh = H / R; let t0 = 0;
    const step = t => {
      t0 ||= t; const k = Math.max(0, (t - t0 - 350 - (n % 4) * 130) / 1500); let left = 0;
      for (let x = 0; x < C; x++) {
        const y = Math.min(R, Math.floor((k * 1.55 - late[x] * .55) * R)); if (y < R) left = 1;
        if (y > done[x]) { g.clearRect(Math.floor(x * cw), 0, Math.ceil(cw) + 1, y * chh); if (y < R) { g.fillStyle = "#f1f3f6"; g.fillRect(x * cw + cw * .2, (y - 1) * chh, cw * .5, chh * .7); } done[x] = y; }
      }
      left ? requestAnimationFrame(step) : c.remove();
    };
    requestAnimationFrame(step);
  };
  if (rain) {
    const see = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; see.unobserve(e.target);
      $("img", e.target).decode().catch(() => {}).then(() => { try { reveal(e.target, $$(".phone").indexOf(e.target)); } catch { e.target.classList.add("ok"); } });
    }), { threshold: .3 });
    $$(".phone").forEach(p => see.observe(p));
  } else $$(".phone").forEach(p => p.classList.add("ok"));

  /* нижняя кнопка: появляется после первого экрана, прячется у последнего */
  const bar = $("#bar"), state = { hero: true, end: false, team: false };
  const edge = new IntersectionObserver(es => {
    es.forEach(e => state[e.target.classList[0]] = e.isIntersecting);
    const on = !state.hero && !state.end && !state.team; bar.classList.toggle("on", on); bar.inert = !on;
  }, { threshold: .12 });
  [".hero", ".end", ".team"].forEach(s => edge.observe($(s))); bar.inert = true;
}
