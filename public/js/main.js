/* =========================================================
   Andréa Balduino — Landing page
   Textos, imagens, WhatsApp e redes são editados no painel (/admin).
   Aqui ficam só configurações técnicas.
   ========================================================= */
const CONFIG = {
  // As respostas do formulário são recebidas SOMENTE no painel (aba Contatos).
  // O aviso no celular (WhatsApp/Telegram) é enviado pelo servidor; ver netlify/nucleo.mjs.
  apiContato: "/api/contato",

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
const conteudo = () => window.AB_CONTEUDO || window.AB_PADRAO || {};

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

document.addEventListener("DOMContentLoaded", async () => {
  const rodar = (fns) => fns.forEach((fn) => {
    try { fn(); } catch (err) { console.error(`[site] falha em ${fn.name || "init"}:`, err); }
  });
  // Botões do topo respondem na hora, antes de o conteúdo do painel chegar.
  rodar([() => { document.getElementById("year").textContent = new Date().getFullYear(); }, initTheme, initMotionToggle, initHeader]);

  // Conteúdo salvo no painel (/admin). Sem servidor, o HTML padrão continua valendo.
  try {
    const C = window.abConteudo && (await window.abConteudo.carregar());
    if (C) window.abConteudo.aplicar(C);
  } catch (err) { console.error("[site] falha ao aplicar conteúdo:", err); }

  // Cada recurso roda isolado: se um falhar, os outros continuam funcionando.
  // (O botão "voltar ao topo" tem script próprio no index.html.)
  rodar([
    initSplitTitles, initReveal, initTapes, initLoops,
    initScrollEffects, initClickBurst, initTilt, initCarousel,
    initContactChannels, initCtas, initPrivacy, initForm,
  ]);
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
  const g = conteudo().geral || {};
  let numero = String(g.whatsapp || "").replace(/\D/g, "");
  if (numero.length === 10 || numero.length === 11) numero = "55" + numero; // só DDD + número: adiciona o 55 do Brasil
  if (numero.length >= 12) {
    const wa = document.getElementById("whatsapp-link");
    wa.href = `https://wa.me/${numero}?text=${encodeURIComponent(g.whatsappMsg || "")}`;
    wa.addEventListener("click", () => track("contact_whatsapp"));
    document.getElementById("whatsapp-item").hidden = false;
  }
  const socialWrap = document.getElementById("social-links");
  const redes = [["Instagram", g.instagram], ["LinkedIn", g.linkedin], ["TikTok", g.tiktok], ["YouTube", g.youtube]]
    .filter(([, url]) => /^https:\/\//.test(String(url || "").trim()));
  if (redes.length) {
    redes.forEach(([label, url]) => {
      const a = document.createElement("a");
      a.href = url.trim(); a.textContent = label; a.target = "_blank"; a.rel = "noopener";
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
  // Delegado: funciona também para os cards criados pelo painel.
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[data-origin]");
    if (!a || !form) return;
    origem.value = a.dataset.origin;
    const radio = form.querySelector(`input[name="interesse"][value="${a.dataset.interest}"]`);
    if (radio) radio.checked = true;
    form.dispatchEvent(new CustomEvent("ab:etapa1"));
    track("cta_click", { origin: a.dataset.origin });
    setTimeout(() => document.getElementById("f-nome")?.focus({ preventScroll: true }), 900);
  });
}

/* ---------- Política de privacidade ---------- */
function initPrivacy() {
  const dialog = document.getElementById("privacidade");
  document.querySelectorAll(".privacy-open").forEach((a) => a.addEventListener("click", (e) => {
    if (typeof dialog.showModal === "function") { e.preventDefault(); dialog.showModal(); }
  }));
}

/* ---------- Formulário em 2 etapas: validação + envio ----------
   Etapa 1: dados de contato e interesse.
   Etapa 2: muda conforme o interesse (projeto, evento ou outro assunto).
   Envio: salva no painel (/api/contato). O servidor avisa a Andréa no celular. */
function initForm() {
  const form = document.getElementById("contact-form");
  if (!form) return;
  const C = conteudo();
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const md = window.abConteudo ? window.abConteudo.md : esc;
  const pegar = (caminho) => caminho.split(".").reduce((o, k) => (o == null ? o : o[k]), C);
  const startedAt = Date.now();
  const status = document.getElementById("form-status");
  const passos = [...form.querySelectorAll(".form-step")];
  const RAMOS = {
    "Contratação de serviços": "projeto", "Projetos e consultorias": "projeto",
    "Palestras": "evento", "Minicursos e oficinas": "evento", "Outros assuntos": "outro",
  };
  const TITULOS = { projeto: "Sobre o projeto", evento: "Sobre o evento", outro: "Sua mensagem" };

  /* --- opções que vêm do painel (investimento, prazos, serviços, temas...) --- */
  form.querySelectorAll("[data-opcoes]").forEach((el) => {
    let ops = pegar(el.dataset.opcoes);
    if (!Array.isArray(ops)) return;
    ops = ops.map((o) => (typeof o === "string" ? o : o && o.titulo)).filter(Boolean);
    if (el.dataset.extra) ops.push(el.dataset.extra);
    if (el.tagName === "SELECT") {
      el.innerHTML = `<option value="">Selecione</option>` + ops.map((o) => `<option>${esc(o)}</option>`).join("");
    } else {
      el.innerHTML = ops.map((o) => `<label class="chip"><input type="${el.dataset.tipo}" name="${el.dataset.name}" value="${esc(o)}"><span>${esc(o)}</span></label>`).join("");
    }
  });

  /* --- erros por campo --- */
  const caixa = (el) => el.closest(".field");
  const setError = (field, msg) => {
    if (!field) return;
    let p = field.querySelector(":scope > .error");
    if (!p) { p = document.createElement("p"); p.className = "error"; p.setAttribute("role", "alert"); field.appendChild(p); }
    p.textContent = msg || "";
    field.classList.toggle("has-error", Boolean(msg));
  };
  form.addEventListener("input", (e) => { const f = e.target.closest(".field.has-error"); if (f) setError(f, ""); });
  form.addEventListener("change", (e) => { const f = e.target.closest(".field.has-error"); if (f) setError(f, ""); });

  const visivel = (el) => !el.closest("[hidden]");
  const validar = (passo) => {
    let primeiro = null;
    const marcar = (field, msg) => { setError(field, msg); if (msg && !primeiro) primeiro = field; };
    passo.querySelectorAll("input[required], textarea[required], select[required]").forEach((el) => {
      if (!visivel(el) || el.type === "checkbox") return;
      const v = el.value.trim();
      let msg = "";
      if (!v) msg = "Campo obrigatório.";
      else if (el.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = "Informe um e-mail válido.";
      else if (el.minLength > 0 && v.length < el.minLength) msg = el.tagName === "TEXTAREA" ? `Conte um pouco mais (mínimo de ${el.minLength} caracteres).` : "Confira este campo.";
      marcar(caixa(el), msg);
    });
    passo.querySelectorAll("[data-required]").forEach((grupo) => {
      if (!visivel(grupo)) return;
      marcar(caixa(grupo), grupo.querySelector("input:checked") ? "" : "Escolha uma opção.");
    });
    const lgpd = passo.querySelector("#f-lgpd");
    if (lgpd && visivel(lgpd)) marcar(caixa(lgpd), lgpd.checked ? "" : "É preciso autorizar o uso dos dados para enviarmos sua mensagem.");
    if (primeiro) {
      (primeiro.querySelector("input:not([type=hidden]), textarea, select") || primeiro).focus({ preventScroll: true });
      primeiro.scrollIntoView({ block: "center", behavior: motionOff() ? "auto" : "smooth" });
      return false;
    }
    return true;
  };

  /* --- navegação entre etapas --- */
  const ramoAtual = () => RAMOS[form.querySelector('input[name="interesse"]:checked')?.value] || "outro";
  const irPara = (n) => {
    passos.forEach((p) => {
      const on = Number(p.dataset.step) === n;
      p.hidden = !on;
      p.classList.toggle("is-active", on);
    });
    form.querySelectorAll(".fp-step").forEach((b) => b.classList.toggle("is-on", Number(b.dataset.fp) <= n));
    form.classList.toggle("on-step-2", n === 2);
    if (n === 2) {
      const ramo = ramoAtual();
      form.querySelectorAll(".branch").forEach((b) => { b.hidden = b.dataset.branch !== ramo; });
      form.querySelector("[data-step2-title]").textContent = TITULOS[ramo];
    }
    const alvo = form.getBoundingClientRect().top + scrollY - 110;
    if (Math.abs(scrollY - alvo) > 200) {
      if (window.abScroll) window.abScroll.toY(alvo); else scrollTo(0, alvo);
    }
    const primeiro = passos[n - 1].querySelector(".branch:not([hidden]) input, .branch:not([hidden]) textarea, input:not([type=hidden])");
    setTimeout(() => primeiro?.focus({ preventScroll: true }), 50);
  };
  form.querySelector("[data-next]").addEventListener("click", () => {
    if (validar(passos[0])) { irPara(2); track("form_step_2", { interest: form.interesse.value }); }
  });
  form.querySelector("[data-back]").addEventListener("click", () => irPara(1));
  form.addEventListener("ab:etapa1", () => { if (!passos[0].classList.contains("is-active")) irPara(1); });
  // Enter na etapa 1 avança em vez de enviar
  passos[0].addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.tagName === "INPUT") { e.preventDefault(); form.querySelector("[data-next]").click(); }
  });

  /* --- monta as respostas (rótulo → valor): etapa 1 + o ramo escolhido na etapa 2 --- */
  const respostas = () => {
    const out = [];
    const vistos = new Set();
    form.querySelectorAll("[data-label]").forEach((el) => {
      if (el.closest(".branch[hidden]") || vistos.has(el)) return;
      vistos.add(el);
      let v = "";
      if (el.matches("input, textarea, select")) v = el.value.trim();
      else v = [...el.querySelectorAll("input:checked")].map((i) => i.value).join(", ");
      if (v) out.push([el.dataset.label, v]);
    });
    return out;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!passos[1].classList.contains("is-active")) { form.querySelector("[data-next]").click(); return; }
    status.textContent = ""; status.className = "form-status";
    if (!validar(passos[1])) return;

    const ramo = ramoAtual();
    const interesse = form.interesse.value;
    const origem = form.origem.value;
    // Anti-spam: honeypot preenchido ou envio rápido demais → descarta em silêncio.
    if (form._honey.value || Date.now() - startedAt < 3000) { sucesso(ramo, ""); return; }

    const campos = respostas();
    const lead = { ramo, interesse, origem, campos, site: form._honey.value };

    const btn = passos[1].querySelector(".btn-submit");
    btn.disabled = true;
    btn.querySelector(".btn-label").textContent = "Enviando…";
    let enviado = false;
    try {
      const r = await fetch(CONFIG.apiContato, {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(lead),
      });
      enviado = r.ok;
    } catch (err) { enviado = false; } // sem conexão ou site aberto direto do computador (sem servidor)
    if (enviado) {
      track("generate_lead", { interest: interesse, origin: origem });
      sucesso(ramo, form.nome.value.trim());
    } else {
      const g = C.geral || {};
      status.className = "form-status is-err";
      status.innerHTML = `Não foi possível enviar agora. Tente novamente ou escreva para <a href="mailto:${esc(g.email || "andreabalduino.mkt@gmail.com")}">${esc(g.email || "andreabalduino.mkt@gmail.com")}</a>.`;
      btn.disabled = false;
      btn.querySelector(".btn-label").textContent = "Enviar";
    }
  });

  function sucesso(ramo, nome) {
    const k = C.contato || {};
    const prazo = { projeto: k.obrigadoProjeto, evento: k.obrigadoEvento, outro: k.obrigadoOutro }[ramo] || "";
    const primeiro = nome.split(" ")[0];
    form.innerHTML = `
      <div class="form-success" tabindex="-1">
        <div>
          <img class="success-sticker" src="assets/brand/coracao.png" alt="" aria-hidden="true">
          <h3>${md(k.obrigadoTitulo || "Obrigada por preencher!")}${primeiro ? `<span class="success-name">${esc(primeiro)}</span>` : ""}</h3>
          <p>${md(k.obrigadoTexto || "")}</p>
          ${prazo ? `<p>${md(prazo)}</p>` : ""}
        </div>
      </div>`;
    form.querySelector(".form-success").focus();
  }
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
