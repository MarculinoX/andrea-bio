/* =========================================================
   Conteúdo editável (painel /admin)
   - carregar(): busca o conteúdo salvo no painel (/api/conteudo).
   - aplicar(C): escreve o conteúdo no HTML.
   O HTML já traz o conteúdo padrão (js/dados.js). Se não houver nada salvo
   ou o servidor não responder, o site fica exatamente como está no HTML.
   ========================================================= */
(function () {
  "use strict";

  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* Formatação simples: **negrito**  ==grifo==  *itálico*  __sublinhado ondulado__ */
  const md = (t) => esc(t)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/==(.+?)==/g, '<mark class="hl">$1</mark>')
    .replace(/__(.+?)__/g, '<span class="ul">$1</span>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, "$1<em>$2</em>");

  /* Só aceita imagens do próprio site, do painel (/api/arquivo) ou https */
  const imgOk = (u) => typeof u === "string" && /^(assets\/|\/api\/arquivo\/|https:\/\/)/.test(u.trim());
  const lista = (s) => String(s || "").split(",").map((x) => x.trim()).filter(Boolean);
  const arr = (a) => (Array.isArray(a) ? a : []);

  /* Junta o conteúdo salvo com o padrão (campos novos do padrão continuam aparecendo) */
  const mesclar = (padrao, salvo) => {
    if (Array.isArray(padrao)) return Array.isArray(salvo) ? salvo : padrao;
    if (padrao && typeof padrao === "object") {
      const o = { ...padrao };
      if (salvo && typeof salvo === "object" && !Array.isArray(salvo)) {
        for (const k of Object.keys(salvo)) o[k] = k in padrao ? mesclar(padrao[k], salvo[k]) : salvo[k];
      }
      return o;
    }
    return salvo === undefined || salvo === null ? padrao : salvo;
  };

  const ICONES = ["estrela-ab", "balao", "coracao", "play", "flor", "globo"];
  const CORES = ["var(--comunicacao)", "var(--estrategia)", "var(--narrativa)", "var(--inspiracao)", "var(--criatividade-light)", "var(--estrategia)"];
  const STICKERS_CASE = ["play", "globo", "balao", "coracao", "like"];
  const CORES_CASE = ["var(--narrativa)", "var(--inspiracao)", "var(--comunicacao)", "var(--estrategia)", "var(--comunicacao)"];
  const TEMAS_CLASSES = ["s-purple", "s-cream", "s-pink", "s-orange"];
  const PH_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const pegar = (C, caminho) => caminho.split(".").reduce((o, k) => (o == null ? o : o[k]), C);

  function aplicar(C) {
    /* ---- textos simples: <el data-c="secao.campo"> ---- */
    $$("[data-c]").forEach((el) => {
      const v = pegar(C, el.dataset.c);
      if (typeof v === "string") el.innerHTML = md(v);
    });
    /* ---- imagens simples: <img data-img="secao.campo"> ---- */
    $$("img[data-img]").forEach((el) => {
      const v = pegar(C, el.dataset.img);
      if (imgOk(v)) el.src = v;
      const alt = el.dataset.alt && pegar(C, el.dataset.alt);
      if (typeof alt === "string") el.alt = alt;
    });

    const g = C.geral || {};
    /* ---- e-mail e assunto das parcerias ---- */
    if (g.email) {
      $$("a[data-mail]").forEach((a) => {
        const assunto = a.dataset.mail === "parceria" ? `?subject=${encodeURIComponent(C.parcerias?.assunto || "")}` : "";
        a.href = `mailto:${g.email}${assunto}`;
        if (a.dataset.mailTexto !== undefined) a.textContent = g.email;
      });
    }

    /* ---- fitas ---- */
    const fita = (sel, itens) => {
      const set = $(sel);
      if (set && arr(itens).length) set.innerHTML = arr(itens).map((t) => `<span>${esc(t)}</span><i>✦</i>`).join("");
    };
    fita(".tape-a .tape-set", C.faixas?.roxa);
    fita(".tape-b .tape-set", C.faixas?.amarela);

    /* ---- pra quem ---- */
    const ck = $(".checklist");
    if (ck) ck.innerHTML = arr(C.praQuem?.itens).map((t) => `<li class="reveal">${md(t)}</li>`).join("");

    /* ---- sobre: parágrafos, fotos e selos ---- */
    const lead = $(".about-lead");
    if (lead) {
      $$(".about-p").forEach((p) => p.remove());
      let ref = lead;
      arr(C.sobre?.paragrafos).forEach((t) => {
        const p = document.createElement("p");
        p.className = "about-p reveal";
        p.innerHTML = md(t);
        ref.after(p);
        ref = p;
      });
    }
    const PH_POLAROID = [
      '<div class="ph ph-orange"><img src="assets/brand/ab-branco.png" alt="" width="250" height="138"></div>',
      '<div class="ph ph-orange"><img src="assets/brand/ab-branco.png" alt="" width="250" height="138"></div>',
      '<div class="ph ph-lilac"><img src="assets/brand/play.png" alt="" width="102" height="101"></div>',
    ];
    $$(".polaroid").forEach((fig, i) => {
      const f = arr(C.sobre?.fotos)[i];
      if (!f) return;
      const midia = imgOk(f.imagem)
        ? `<img src="${esc(f.imagem)}" alt="${esc(f.legenda || "Foto de Andréa Balduino")}" width="340" height="420" loading="lazy">`
        : PH_POLAROID[i] || PH_POLAROID[1];
      fig.innerHTML = `${midia}<figcaption class="script">${esc(f.legenda)}</figcaption>`;
    });
    $$(".seal").forEach((li, i) => {
      const s = arr(C.sobre?.selos)[i];
      if (!s) return;
      const h3 = $("h3", li), p = $("p", li), tp = $("textPath", li);
      if (h3) h3.textContent = s.titulo;
      if (p) p.innerHTML = md(s.texto);
      if (tp) { const t = String(s.titulo || "").toUpperCase(); tp.textContent = `${t} ✦ ${t} ✦ ${t} ✦`; }
    });

    /* ---- serviços ---- */
    const cards = $(".cards");
    if (cards && arr(C.servicos?.itens).length) {
      cards.innerHTML = arr(C.servicos.itens).map((s, i) => `
        <article class="card tilt reveal" style="--c: ${CORES[i % CORES.length]}">
          <div class="card-top"><span class="card-n">${String(i + 1).padStart(2, "0")}</span><span class="card-icon"><img src="assets/brand/${ICONES[i % ICONES.length]}.png" alt=""></span></div>
          <h3>${esc(s.titulo)}${s.subtitulo ? ` <small>${esc(s.subtitulo)}</small>` : ""}</h3>
          <p>${md(s.texto)}</p>
          <ul class="card-tags">${lista(s.tags).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
          <a href="#contato" class="card-link" data-interest="${esc(s.interesse || "Contratação de serviços")}" data-origin="Serviços — ${esc(s.titulo)}">Quero este <span aria-hidden="true">→</span></a>
        </article>`).join("");
    }

    /* ---- palestras ---- */
    const temas = $(".stickers-list");
    if (temas) temas.innerHTML = arr(C.palestras?.temas).map((t, i) => `<li class="${TEMAS_CLASSES[i % TEMAS_CLASSES.length]} reveal">${esc(t)}</li>`).join("");
    const formatos = $(".format-list");
    if (formatos) formatos.innerHTML = arr(C.palestras?.formatos).map((t) => `<li>${esc(t)}</li>`).join("");

    /* ---- parcerias ---- */
    const pf = $(".partner-formats");
    if (pf) pf.innerHTML = arr(C.parcerias?.formatos).map((t, i) => `<li><span>${String(i + 1).padStart(2, "0")}</span>${esc(t)}</li>`).join("");

    /* ---- portfólio ---- */
    const track = $(".car-track");
    if (track && arr(C.portfolio?.cases).length) {
      track.innerHTML = arr(C.portfolio.cases).map((c, i) => {
        const shot = (u, principal) => imgOk(u)
          ? `<img src="${esc(u)}" alt="${esc(c.nome)}${principal ? "" : " (detalhe)"}" loading="lazy">`
          : `<div class="shot-ph">${principal ? `${PH_ICON}<span>imagem do projeto</span>` : ""}</div>`;
        const resultados = String(c.resultados || "").split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((p) => p[0]);
        const pendente = !imgOk(c.imagem) && !c.participacao;
        return `
        <article class="case${pendente ? " case--pending" : ""}">
          <div class="case-media">
            <div class="shots" style="--clr: ${CORES_CASE[i % CORES_CASE.length]}">
              <figure class="shot shot-back">${shot(c.imagem2, false)}</figure>
              <figure class="shot shot-main">${shot(c.imagem, true)}</figure>
            </div>
            ${pendente ? "" : `<img class="sticker float st-case" src="assets/brand/${STICKERS_CASE[i % STICKERS_CASE.length]}.png" alt="" aria-hidden="true">`}
          </div>
          <div class="case-body">
            ${c.categoria ? `<span class="pill pill-lilac">${esc(c.categoria)}</span>` : ""}
            <h3 class="case-name">${esc(c.nome)}</h3>
            ${c.participacao ? '<p class="dotted-label">projeto</p>' : ""}
            <p>${md(c.descricao)}</p>
            ${lista(c.participacao).length ? `<p class="dotted-label">participação</p><ul class="case-chips">${lista(c.participacao).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
            ${resultados.length ? `<p class="dotted-label">resultados</p><ul class="stats">${resultados.map((r) => `<li><b>${esc(r[0])}</b><span>${esc(r[1] || "")}</span></li>`).join("")}</ul>` : ""}
          </div>
        </article>`;
      }).join("");
    }

    /* ---- logos de clientes ---- */
    const logos = $(".clients-set");
    const cl = arr(C.clientes).filter((c) => imgOk(c.logo));
    if (logos && cl.length) {
      logos.innerHTML = cl.map((c) => `<li><img src="${esc(c.logo)}" alt="${esc(c.nome)}" height="180" loading="lazy"></li>`).join("");
    }

    /* ---- contato: passos ---- */
    const passos = $(".steps");
    if (passos) passos.innerHTML = arr(C.contato?.passos).map((p) => `<li><b>${esc(p.titulo)}</b><span>${md(p.texto)}</span></li>`).join("");
  }

  async function carregar() {
    const padrao = window.AB_PADRAO || {};
    window.AB_CONTEUDO = padrao;
    if (!/^https?:$/.test(location.protocol)) return null; // aberto direto do computador: usa o HTML
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 2500);
      const r = await fetch("/api/conteudo", { signal: ctrl.signal, cache: "no-store" });
      clearTimeout(t);
      if (!r.ok) return null;
      const salvo = await r.json();
      if (!salvo || typeof salvo !== "object") return null;
      const C = mesclar(padrao, salvo);
      window.AB_CONTEUDO = C;
      return C;
    } catch (e) {
      return null;
    }
  }

  window.abConteudo = { carregar, aplicar, md, esc, imgOk };
})();
