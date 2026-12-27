/* личная ссылка друга, вывеска с именем клиента, готовое сообщение, карточки работ, свет при прокрутке */
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ?egor -> «от Егора». Код помнится, пока открыта вкладка. Неизвестный код тоже доходит до Наримана. */
  let code = (location.search.slice(1).split("&")[0] || "").split("=")[0].toLowerCase();
  if (!/^[a-z0-9_-]{2,20}$/.test(code) || /^(utm|yclid|gclid|fbclid|from|ref|imya$)/.test(code)) code = "";
  try { code ? sessionStorage.setItem("ot", code) : code = sessionStorage.getItem("ot") || ""; } catch {}
  const from = code && (Object.hasOwn(FRIENDS, code) ? FRIENDS[code] : code);
  const text = "Здравствуйте! " + (from ? `Я от ${from}. ` : "") + "Хочу обсудить сайт.";
  if (from) { const f = $("#from"); f.textContent = "Вы от " + from; f.hidden = false; }

  /* ?egor&imya=Барбершоп -> на вывеске первого экрана горит имя этого заведения */
  const shop = (new URLSearchParams(location.search).get("imya") || "").replace(/[^\p{L}\p{N} .,&«»'’-]/gu, "").trim().slice(0, 22);
  if (shop) $("#street").dataset.sign = shop;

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

  $("#grid").innerHTML = WORKS.map((w, n) => `<a class="work" href="${w.url}" target="_blank" rel="noopener" style="--d:${n < 3 ? [.15, 0, .3][n] : (n - 3) * .15}s">
    <span class="phone"><span class="glass"><img src="v/${w.id}.webp" alt="" width="390" height="844" loading="lazy" decoding="async"><video data-src="v/${w.id}.mp4" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video></span><span class="mirror" aria-hidden="true"><img src="v/${w.id}.webp" alt="" width="390" height="844" loading="lazy" decoding="async"></span></span>
    <span class="under"><b>${w.name}</b><span>${w.what}</span><span>${w.now}</span></span></a>`).join("");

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

  /* свет: экраны работ, сцены с телефоном, стена и знак рубля загораются, когда до них долистали */
  const light = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("on"); light.unobserve(e.target); } }), { threshold: .3 });
  $$(".phone, [data-on]").forEach(p => light.observe(p));

  /* пять окон: на компьютере зажигаются одно за другим, на телефоне вместе со своим шагом */
  const win = $$("#arcade i"), li = $$("#five li"), narrow = matchMedia("(max-width:760px)");
  const turn = n => { win[n].classList.add("lit"); li[n].classList.add("lit"); };
  let went = false;
  const row = new IntersectionObserver(es => { if (!es[0].isIntersecting || narrow.matches || went) return; went = true; li.forEach((_, n) => setTimeout(turn, 250 + n * 520, n)); }, { threshold: .45 });
  row.observe($("#arcade"));
  const each = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && narrow.matches) turn(li.indexOf(e.target)); }), { rootMargin: "0px 0px -22% 0px", threshold: .6 });
  li.forEach((x, n) => {
    each.observe(x);
    /* навели на шаг: горит его окно, остальные притихли */
    x.addEventListener("pointerenter", e => { if (e.pointerType !== "mouse") return; went = true; li.forEach((y, k) => { turn(k); y.classList.toggle("now", k === n); win[k].style.opacity = k === n ? 0 : .72; }); });
    x.addEventListener("pointerleave", () => { x.classList.remove("now"); win.forEach(w => w.style.opacity = ""); });
  });

  /* нижняя кнопка: появляется после первого экрана, прячется у последнего */
  const bar = $("#bar"), state = { hero: true, end: false, team: false };
  const edge = new IntersectionObserver(es => {
    es.forEach(e => state[e.target.classList[0]] = e.isIntersecting);
    const on = !state.hero && !state.end && !state.team; bar.classList.toggle("on", on); bar.inert = !on;
  }, { threshold: .12 });
  [".hero", ".end", ".team"].forEach(s => edge.observe($(s))); bar.inert = true;
}
