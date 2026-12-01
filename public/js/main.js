/* =========================================================
   Andréa Balduino — Landing page
   CONFIG: preencha os itens pendentes aqui.
   ========================================================= */
const CONFIG = {
  // Recebimento do formulário. Padrão: FormSubmit (gratuito, sem backend).
  // No 1º envio, chega um e-mail de ativação em andreabalduino.mkt@gmail.com:
  // clique em "Activate" e os próximos envios passam a chegar normalmente.
  formEndpoint: "https://formsubmit.co/ajax/andreabalduino.mkt@gmail.com",

  // PENDENTE: número com DDI + DDD, só dígitos. Ex.: "5588999999999".
  // Enquanto vazio, o botão de WhatsApp fica oculto.
  whatsapp: "",
  whatsappMessage: "Olá, Andréa! Vim pelo seu site e gostaria de conversar.",

  // PENDENTE: links das redes. Itens com url vazia não aparecem.
  social: [
    { label: "Instagram", url: "" },
    { label: "LinkedIn", url: "" },
    { label: "TikTok", url: "" },
    { label: "YouTube", url: "" },
  ],

  // PENDENTE: ID do Google Analytics 4 (ex.: "G-XXXXXXXXXX"). Vazio = desativado.
  gaId: "",

  // Velocidade das fitas em relação à rolagem (px de fita por px rolado).
  tapeSpeed: 0.45,
  // Velocidade do loop de logos (px por segundo).
  logoSpeed: 40,
};

document.documentElement.classList.remove("no-js");
// As animações rodam sempre, mesmo com "reduzir movimento" ativado no sistema/navegador.
// A pessoa pode desligá-las no botão ao lado do tema (html[data-motion="off"]).
const motionOff = () => document.documentElement.getAttribute("data-motion") === "off";
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* ---------- Google Analytics (carrega só se houver ID) ---------- */
if (CONFIG.gaId) {
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${CONFIG.gaId}`;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  gtag("js", new Date());
  gtag("config", CONFIG.gaId, { anonymize_ip: true });
}
const track = (name, params = {}) => { if (window.gtag) window.gtag("event", name, params); };

document.addEventListener("DOMContentLoaded", () => {
  // Cada recurso roda isolado: se um falhar, os outros continuam funcionando.
  // (O botão "voltar ao topo" tem script próprio no index.html.)
  [
    () => { document.getElementById("year").textContent = new Date().getFullYear(); },
    initTheme, initMotionToggle, initHeader, initSplitTitles, initReveal, initTapes, initLoops,
    initScrollEffects, initClickBurst, initTilt, initCarousel,
    initContactChannels, initCtas, initPrivacy, initForm,
  ].forEach((fn) => {
    try { fn(); } catch (err) { console.error(`[site] falha em ${fn.name || "init"}:`, err); }
  });
});

/* ---------- Header + menu ---------- */
function initHeader() {
  const header = document.querySelector(".site-header");
  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 24);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("menu");
  const setMenu = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
  };
  toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((a) => a.classList.toggle("is-current", a.getAttribute("href") === `#${en.target.id}`));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean).forEach((s) => spy.observe(s));
}

/* ---------- Títulos: entrada palavra por palavra ---------- */
function initSplitTitles() {
  let i = 0;
  const wrap = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const s = document.createElement("span");
          s.className = "w"; s.style.setProperty("--i", i++); s.textContent = part;
          frag.appendChild(s);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        // Elementos com fundo (mark) entram inteiros, para não quebrar o grifo.
        if (child.matches("mark")) { child.classList.add("w"); child.style.setProperty("--i", i++); }
        else wrap(child);
      }
    });
  };
  document.querySelectorAll(".split").forEach((el) => { i = 0; wrap(el); });
}

/* ---------- Entradas ao rolar ---------- */
function initReveal() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

  // Atraso escalonado entre irmãos (listas, grids)
  document.querySelectorAll(".reveal").forEach((el) => {
    const siblings = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
    const idx = siblings.indexOf(el);
    el.style.setProperty("--d", `${Math.min(idx * 80, 480)}ms`);
    io.observe(el);
  });
  document.querySelectorAll(".split").forEach((el) => io.observe(el));
}

/* ---------- Fitas cruzadas: movem com a rolagem, em sentidos opostos ---------- */
function initTapes() {
  const tracks = [...document.querySelectorAll(".tape-track")];
  if (!tracks.length) return;
  const state = tracks.map((t) => ({ el: t, set: t.querySelector(".tape-set"), dir: Number(t.dataset.dir) || 1, w: 0 }));

  // Repete o conteúdo até cobrir a largura da tela + 2 voltas (vale para qualquer zoom/largura).
  const fill = () => {
    state.forEach((s) => {
      [...s.el.querySelectorAll(".tape-set")].slice(1).forEach((n) => n.remove());
      s.w = s.set.getBoundingClientRect().width;
      const needed = Math.ceil((s.el.parentElement.offsetWidth + s.w * 2) / s.w);
      for (let k = 1; k < needed; k++) s.el.appendChild(s.set.cloneNode(true));
    });
    update();
  };

  let ticking = false;
  const update = () => {
    ticking = false;
    if (motionOff()) return; // animações desligadas: fitas ficam paradas
    const y = window.scrollY * CONFIG.tapeSpeed;
    state.forEach((s) => {
      if (!s.w) return;
      const off = ((y % s.w) + s.w) % s.w;            // 0 → largura de um conjunto
      // dir -1: rolar para baixo leva a fita para a esquerda; dir 1: para a direita.
      const x = s.dir < 0 ? -off : -s.w + off;
      s.el.style.transform = `translate3d(${x}px,0,0)`;
    });
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener("resize", debounce(fill, 150));
  document.fonts?.ready.then(fill);
  fill();
}

/* ---------- Tema claro/escuro ---------- */
function initTheme() {
  const root = document.documentElement;
  const btn = document.querySelector(".theme-toggle");
  const meta = document.querySelector('meta[name="theme-color"]');
  const apply = (theme, animate) => {
    if (animate && !motionOff()) {
      root.classList.add("theme-anim");
      setTimeout(() => root.classList.remove("theme-anim"), 600);
    }
    root.setAttribute("data-theme", theme);
    try { localStorage.setItem("ab-theme", theme); } catch (e) {}
    const light = theme === "light";
    btn.setAttribute("aria-label", light ? "Mudar para o tema escuro" : "Mudar para o tema claro");
    btn.setAttribute("aria-pressed", String(light));
    if (meta) meta.content = light ? "#F9F0E7" : "#140A1B";
  };
  apply(root.getAttribute("data-theme") === "light" ? "light" : "dark", false);
  btn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    apply(next, true);
    track("theme_toggle", { theme: next });
  });
}

/* ---------- Botão "desativar animações" (ao lado do tema) ---------- */
function initMotionToggle() {
  const root = document.documentElement;
  const btn = document.querySelector(".motion-toggle");
  if (!btn) return;
  const apply = (state) => {
    root.setAttribute("data-motion", state);
    try { localStorage.setItem("ab-motion", state); } catch (e) {}
    const off = state === "off";
    const label = off ? "Ativar animações" : "Desativar animações";
    btn.setAttribute("aria-pressed", String(off));
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
    if (off) window.abScroll?.stop();
  };
  apply(motionOff() ? "off" : "on");
  btn.addEventListener("click", () => {
    const next = motionOff() ? "on" : "off";
    apply(next);
    track("motion_toggle", { motion: next });
  });
}

/* ---------- Faixas em loop (logos, "vamos conversar?", palavra gigante) ----------
   Repete o conjunto até cobrir a largura da faixa em qualquer tela/zoom.
   O track tem 2 blocos iguais e a animação desloca exatamente 1 bloco (−50%). */
function initLoops() {
  document.querySelectorAll(".loop").forEach((loop) => {
    const trackEl = loop.querySelector(".loop-track");
    const base = trackEl.querySelector(".loop-set");
    const speed = Number(loop.dataset.speed) || CONFIG.logoSpeed;
    const build = () => {
      [...trackEl.children].slice(1).forEach((n) => n.remove());
      const setW = base.getBoundingClientRect().width;
      if (!setW) return;
      const perBlock = Math.max(1, Math.ceil(loop.offsetWidth / setW));
      for (let k = 1; k < perBlock * 2; k++) {
        const c = base.cloneNode(true);
        c.setAttribute("aria-hidden", "true");
        c.querySelectorAll("img").forEach((img) => (img.alt = ""));
        trackEl.appendChild(c);
      }
      trackEl.style.setProperty("--dur", `${(setW * perBlock) / speed}s`);
    };
    const imgs = [...base.querySelectorAll("img")];
    const ready = imgs.map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; })));
    Promise.all([...ready, document.fonts?.ready]).then(build);
    window.addEventListener("resize", debounce(build, 200));
  });
}

/* ---------- Barra de progresso + parallax dos stickers ---------- */
function initScrollEffects() {
  const bar = document.querySelector(".progress span");
  const items = [...document.querySelectorAll("[data-parallax]")];
  let ticking = false;
  const update = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.setProperty("--p", max > 0 ? (scrollY / max).toFixed(4) : 0);
    items.forEach((el) => {
      const r = el.getBoundingClientRect();
      const delta = r.top + r.height / 2 - innerHeight / 2;
      el.style.translate = `0 ${(delta * Number(el.dataset.parallax)).toFixed(1)}px`;
    });
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

/* ---------- Efeito de clique: estrelas e corações nas cores da marca ---------- */
function initClickBurst() {
  const colors = ["#FF7031", "#FFC83D", "#8534BF", "#EDB5F6", "#E861A4"];
  const shapes = ["✦", "✦", "✦", "♥", "●", "✶"];
  document.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || motionOff()) return;
    // Não atrapalha quem está digitando no formulário
    if (e.target.closest("input, textarea, select, .privacy")) return;
    const b = document.createElement("div");
    b.className = "burst";
    b.style.left = `${e.clientX}px`;
    b.style.top = `${e.clientY}px`;
    const ring = document.createElement("span");
    ring.className = "burst-ring";
    b.appendChild(ring);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const p = document.createElement("span");
      p.className = "burst-p";
      const ang = (Math.PI * 2 * i) / n + Math.random() * 0.5;
      const dist = 38 + Math.random() * 36;
      p.textContent = shapes[Math.floor(Math.random() * shapes.length)];
      p.style.setProperty("--x", `${Math.cos(ang) * dist}px`);
      p.style.setProperty("--y", `${Math.sin(ang) * dist}px`);
      p.style.setProperty("--r", `${(Math.random() - 0.5) * 240}deg`);
      p.style.setProperty("--c", colors[i % colors.length]);
      p.style.setProperty("--s", `${10 + Math.random() * 10}px`);
      b.appendChild(p);
    }
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 900);
  }, { passive: true });
}

/* ---------- Inclinação 3D com o mouse (cards e foto do topo) ---------- */
function initTilt() {
  if (!finePointer) return; // inclinação 3D só faz sentido com mouse
  const bind = (zone, target, max) => {
    zone.addEventListener("pointermove", (e) => {
      const r = zone.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      target.style.setProperty("--rx", `${((px - 0.5) * max).toFixed(2)}deg`);
      target.style.setProperty("--ry", `${((0.5 - py) * max).toFixed(2)}deg`);
      target.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      target.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    });
    zone.addEventListener("pointerleave", () => {
      target.style.setProperty("--rx", "0deg");
      target.style.setProperty("--ry", "0deg");
    });
  };
  document.querySelectorAll(".tilt").forEach((card) => bind(card, card, 10));
  const scene = document.querySelector("[data-tilt-scene]");
  if (scene) bind(scene, scene.querySelector(".hero-photo"), 14);
}

/* ---------- Portfólio: carrossel ---------- */
function initCarousel() {
  const trackEl = document.querySelector(".car-track");
  if (!trackEl) return;
  const slides = [...trackEl.children];
  const prev = document.querySelector(".car-prev");
  const next = document.querySelector(".car-next");
  const dotsWrap = document.querySelector(".car-dots");
  const dots = slides.map(() => dotsWrap.appendChild(document.createElement("span")));
  const current = () => Math.round(trackEl.scrollLeft / (slides[0].offsetWidth + 32));
  const go = (i) => {
    const idx = Math.max(0, Math.min(slides.length - 1, i));
    const left = slides[idx].offsetLeft - slides[0].offsetLeft;
    // Rolagem animada própria (index.html → window.abScroll); não depende do navegador
    if (window.abScroll) window.abScroll.elTo(trackEl, left);
    else trackEl.scrollLeft = left;
  };
  const update = () => {
    const i = current();
    dots.forEach((d, k) => d.classList.toggle("is-on", k === i));
    prev.disabled = i === 0;
    next.disabled = i === slides.length - 1;
  };
  prev.addEventListener("click", () => go(current() - 1));
  next.addEventListener("click", () => go(current() + 1));
  trackEl.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); go(current() + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(current() - 1); }
  });
  trackEl.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
  update();
}

/* ---------- Canais de contato ---------- */
function initContactChannels() {
  if (CONFIG.whatsapp) {
    const wa = document.getElementById("whatsapp-link");
    wa.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(CONFIG.whatsappMessage)}`;
    wa.addEventListener("click", () => track("contact_whatsapp"));
    document.getElementById("whatsapp-item").hidden = false;
  }
  const socialWrap = document.getElementById("social-links");
  const socials = CONFIG.social.filter((s) => s.url);
  if (socials.length) {
    socials.forEach(({ label, url }) => {
      const a = document.createElement("a");
      a.href = url; a.textContent = label; a.target = "_blank"; a.rel = "noopener";
      socialWrap.appendChild(a);
    });
  } else {
    socialWrap.closest("li").hidden = true;
  }
  document.querySelectorAll('a[href^="mailto:"]').forEach((a) =>
    a.addEventListener("click", () => track(a.closest("#parcerias") ? "contact_partnership_email" : "contact_email")));
}

/* ---------- CTAs → formulário (origem + interesse) ---------- */
function initCtas() {
  const form = document.getElementById("contact-form");
  const origem = document.getElementById("f-origem");
  document.querySelectorAll("a[data-origin]").forEach((a) => a.addEventListener("click", () => {
    origem.value = a.dataset.origin;
    const radio = form.querySelector(`input[name="interesse"][value="${a.dataset.interest}"]`);
    if (radio) radio.checked = true;
    track("cta_click", { origin: a.dataset.origin });
    setTimeout(() => document.getElementById("f-nome")?.focus({ preventScroll: true }), 800);
  }));
}

/* ---------- Política de privacidade ---------- */
function initPrivacy() {
  const dialog = document.getElementById("privacidade");
  document.querySelectorAll(".privacy-open").forEach((a) => a.addEventListener("click", (e) => {
    if (typeof dialog.showModal === "function") { e.preventDefault(); dialog.showModal(); }
  }));
}

/* ---------- Formulário: validação + envio ---------- */
function initForm() {
  const form = document.getElementById("contact-form");
  const startedAt = Date.now();
  const status = document.getElementById("form-status");
  const submitBtn = form.querySelector(".btn-submit");

  const setError = (id, msg) => {
    const el = document.getElementById(`e-${id}`);
    if (el) el.textContent = msg || "";
    const field = el && el.closest(".field");
    if (field) field.classList.toggle("has-error", Boolean(msg));
  };

  const validate = () => {
    const nome = form.nome.value.trim();
    const email = form.email.value.trim();
    const msg = form.mensagem.value.trim();
    const interesse = form.querySelector('input[name="interesse"]:checked');

    setError("nome", nome.length < 3 ? "Informe seu nome completo." : "");
    setError("email", !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? "Informe um e-mail válido." : "");
    setError("interesse", !interesse ? "Selecione o tipo de interesse." : "");
    setError("mensagem", msg.length < 10 ? "Conte um pouco mais (mínimo de 10 caracteres)." : "");
    setError("lgpd", !form.consentimento_lgpd.checked ? "É preciso autorizar o uso dos dados para enviarmos sua mensagem." : "");

    const ok = !form.querySelector(".field.has-error");
    if (!ok) form.querySelector(".field.has-error input, .field.has-error textarea")?.focus();
    return ok;
  };

  // Limpa o erro de um campo assim que a pessoa corrige.
  form.addEventListener("input", (e) => {
    const field = e.target.closest(".field.has-error");
    if (!field) return;
    field.classList.remove("has-error");
    const err = field.querySelector(".error");
    if (err) err.textContent = "";
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    status.textContent = ""; status.className = "form-status";
    if (!validate()) return;

    // Anti-spam: honeypot preenchido ou envio rápido demais → descarta em silêncio.
    if (form._honey.value || Date.now() - startedAt < 3000) { showSuccess(); return; }

    const data = Object.fromEntries(new FormData(form).entries());
    delete data._honey;
    const payload = {
      ...data,
      _subject: `Novo contato pelo site — ${data.interesse} (${data.origem})`,
      _template: "table",
      _captcha: "false",
      _replyto: data.email,
    };

    submitBtn.disabled = true;
    submitBtn.querySelector(".btn-label").textContent = "Enviando…";
    try {
      const res = await fetch(CONFIG.formEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      track("generate_lead", { interest: data.interesse, origin: data.origem });
      showSuccess(data.nome);
    } catch (err) {
      status.className = "form-status is-err";
      status.innerHTML = 'Não foi possível enviar agora. Tente novamente ou escreva para <a href="mailto:andreabalduino.mkt@gmail.com">andreabalduino.mkt@gmail.com</a>.';
      submitBtn.disabled = false;
      submitBtn.querySelector(".btn-label").textContent = "Enviar mensagem";
    }
  });

  function showSuccess(nome = "") {
    const first = nome.split(" ")[0].replace(/[<>&"]/g, "");
    form.innerHTML = `
      <div class="form-success" tabindex="-1">
        <div>
          <h3>Mensagem recebida${first ? `, ${first}` : ""}!</h3>
          <p>Obrigada pelo contato. Vou ler com atenção e retorno pelo e-mail informado em breve.</p>
        </div>
      </div>`;
    form.querySelector(".form-success").focus();
  }
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
