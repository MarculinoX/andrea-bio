/* =========================================================
   Painel da Andréa Balduino (/admin)
   - Cada aba edita uma seção do site, na ordem em que aparece na página.
   - As alterações ficam guardadas aqui até clicar em "Salvar e publicar".
   - Contatos: respostas do formulário do site.
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (t = "") => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const PADRAO = window.AB_PADRAO;

  /* ---------- sessão e API ---------- */
  let token = sessionStorage.getItem("ab-token") || "";
  const api = async (caminho, opts = {}) => {
    const r = await fetch("/api/" + caminho, {
      ...opts,
      headers: { ...(opts.headers || {}), ...(token ? { authorization: "Bearer " + token } : {}) },
    });
    const dados = await r.json().catch(() => ({}));
    if (r.status === 401 && caminho !== "login") { sair("Sua sessão expirou. Entre novamente."); throw new Error("sessão"); }
    if (!r.ok) throw new Error(dados.erro || "Algo deu errado (" + r.status + ")");
    return dados;
  };

  const toast = (msg, erro = false) => {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.toggle("erro", erro);
    t.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => t.classList.remove("show"), erro ? 5000 : 2600);
  };

  /* ---------- conteúdo ---------- */
  const mesclar = (padrao, salvo) => {
    if (Array.isArray(padrao)) return Array.isArray(salvo) ? salvo : clone(padrao);
    if (padrao && typeof padrao === "object") {
      const o = clone(padrao);
      if (salvo && typeof salvo === "object" && !Array.isArray(salvo)) {
        for (const k of Object.keys(salvo)) o[k] = k in padrao ? mesclar(padrao[k], salvo[k]) : salvo[k];
      }
      return o;
    }
    return salvo === undefined || salvo === null ? padrao : salvo;
  };
  let C = null;          // conteúdo em edição
  let publicado = "";    // JSON do que está no ar (para saber se há alterações)
  let contatos = [];
  let avisos = null; // { whatsapp: bool, telegram: bool }
  const pegar = (caminho) => caminho.split(".").reduce((o, k) => (o == null ? o : o[k]), C);
  const definir = (caminho, valor) => {
    const partes = caminho.split(".");
    const ult = partes.pop();
    const alvo = partes.reduce((o, k) => o[k], C);
    alvo[ult] = valor;
  };

  /* ---------- definição das abas ---------- */
  const MD = "Formatação: <code>**negrito**</code> <code>==grifo colorido==</code> <code>*itálico colorido*</code> <code>__sublinhado__</code>";
  const INTERESSES = ["Contratação de serviços", "Projetos e consultorias"];
  const ABAS = [
    { id: "geral", nome: "Geral e contatos", ajuda: "Aviso do topo, e-mail, WhatsApp e redes sociais. O botão de WhatsApp e as redes só aparecem no site quando preenchidos.", campos: [
      { p: "geral.avisoTopo", r: "Aviso da faixa do topo", t: "text" },
      { duas: [
        { p: "geral.email", r: "E-mail profissional", t: "email" },
        { p: "geral.whatsapp", r: "WhatsApp (com DDD)", t: "tel", dica: "Só números, ex.: 88999998888. Vazio esconde o botão." },
      ] },
      { p: "geral.whatsappMsg", r: "Mensagem que já vem escrita no WhatsApp", t: "text" },
      { duas: [
        { p: "geral.instagram", r: "Instagram (link completo)", t: "url", dica: "Ex.: https://instagram.com/seuperfil" },
        { p: "geral.linkedin", r: "LinkedIn (link completo)", t: "url" },
      ] },
      { duas: [
        { p: "geral.tiktok", r: "TikTok (link completo)", t: "url" },
        { p: "geral.youtube", r: "YouTube (link completo)", t: "url" },
      ] },
    ] },
    { id: "inicio", nome: "Início", ajuda: "O topo do site: nome, apresentação e foto principal.", campos: [
      { p: "inicio.foto", r: "Foto principal", t: "img" },
      { p: "inicio.fotoAlt", r: "Descrição da foto (para leitores de tela e Google)", t: "text" },
      { p: "inicio.saudacao", r: "Frase acima do nome", t: "text" },
      { duas: [{ p: "inicio.nome1", r: "Nome (1ª linha)", t: "text" }, { p: "inicio.nome2", r: "Sobrenome (2ª linha, colorido)", t: "text" }] },
      { p: "inicio.cargo", r: "Cargo / identificação", t: "text" },
      { p: "inicio.titulo", r: "Frase de posicionamento", t: "md" },
      { p: "inicio.texto", r: "Breve apresentação", t: "md" },
      { p: "inicio.nota", r: "Frase pequena abaixo dos botões", t: "text" },
      { duas: [{ p: "inicio.chip1", r: "Etiqueta 1 (sobre a foto)", t: "text" }, { p: "inicio.chip2", r: "Etiqueta 2", t: "text" }] },
      { p: "inicio.chip3", r: "Etiqueta 3", t: "text" },
    ] },
    { id: "faixas", nome: "Faixas coloridas", ajuda: "As duas fitas cruzadas abaixo do topo, que se movem com a rolagem. Uma frase por linha.", campos: [
      { p: "faixas.roxa", r: "Faixa roxa", t: "linhas" },
      { p: "faixas.amarela", r: "Faixa amarela", t: "linhas" },
    ] },
    { id: "praQuem", nome: "Pra quem", ajuda: "A lista \"Meu trabalho faz sentido pra você que:\". Um item por linha.", campos: [
      { p: "praQuem.rotulo", r: "Frase pequena acima do título", t: "text" },
      { p: "praQuem.titulo", r: "Título", t: "md" },
      { p: "praQuem.itens", r: "Itens (um por linha)", t: "linhas", md: true },
    ] },
    { id: "sobre", nome: "Sobre mim", ajuda: "Trajetória, fotos, os três selos e o manifesto.", campos: [
      { p: "sobre.rotulo", r: "Frase pequena acima do título", t: "text" },
      { p: "sobre.titulo", r: "Título", t: "md" },
      { p: "sobre.destaque", r: "Parágrafo de destaque", t: "textarea" },
      { p: "sobre.paragrafos", r: "Outros parágrafos", t: "lista", singular: "parágrafo", texto: true, novo: () => "" },
      { p: "sobre.fotos", r: "Fotos (polaroids)", t: "lista", fixo: true, singular: "foto", titulo: (it, i) => it.legenda || `Foto ${i + 1}`, campos: [
        { k: "imagem", r: "Imagem", t: "img", dica: "Sem imagem, aparece um quadro colorido com a marca." },
        { k: "legenda", r: "Legenda", t: "text" },
      ] },
      { p: "sobre.selos", r: "Selos (Interpretar, Posicionar, Conectar)", t: "lista", fixo: true, singular: "selo", titulo: (it) => it.titulo, campos: [
        { k: "titulo", r: "Título (também gira em volta do selo)", t: "text" },
        { k: "texto", r: "Texto", t: "md" },
      ] },
      { p: "sobre.manifestoRotulo", r: "Manifesto: etiqueta", t: "text" },
      { p: "sobre.manifestoTexto", r: "Manifesto: texto", t: "textarea" },
      { p: "sobre.manifestoFrase", r: "Manifesto: frase grande", t: "md" },
    ] },
    { id: "servicos", nome: "Serviços", ajuda: "Os cards de serviços. A ordem aqui é a ordem no site; ícones e cores se alternam sozinhos.", campos: [
      { p: "servicos.rotulo", r: "Frase pequena acima do título", t: "text" },
      { p: "servicos.titulo", r: "Título", t: "md" },
      { p: "servicos.texto", r: "Texto de abertura", t: "md" },
      { p: "servicos.itens", r: "Serviços", t: "lista", singular: "serviço", titulo: (it) => it.titulo,
        novo: () => ({ titulo: "Novo serviço", subtitulo: "", texto: "", tags: "", interesse: INTERESSES[0] }), campos: [
          { duas: [{ k: "titulo", r: "Nome do serviço", t: "text" }, { k: "subtitulo", r: "Subtítulo (opcional)", t: "text" }] },
          { k: "texto", r: "Descrição", t: "md" },
          { k: "tags", r: "Etiquetas (separadas por vírgula)", t: "text", dica: "Ex.: Diagnóstico, Público, Narrativa de marca" },
          { k: "interesse", r: "O botão \"Quero este\" preenche no formulário", t: "select", opcoes: INTERESSES },
        ] },
    ] },
    { id: "palestras", nome: "Palestras", ajuda: "Temas e formatos de palestras, minicursos e oficinas. Também aparecem como opções no formulário.", campos: [
      { p: "palestras.rotulo", r: "Frase pequena acima do título", t: "text" },
      { p: "palestras.titulo", r: "Título", t: "md" },
      { p: "palestras.texto", r: "Texto de abertura", t: "textarea" },
      { duas: [{ p: "palestras.temas", r: "Temas (um por linha)", t: "linhas" }, { p: "palestras.formatos", r: "Formatos (um por linha)", t: "linhas" }] },
      { p: "palestras.nota", r: "Texto do cartão de formatos", t: "textarea" },
    ] },
    { id: "parcerias", nome: "Parcerias", ajuda: "Publicidade e parcerias. O botão desta seção abre o e-mail com o assunto abaixo.", campos: [
      { p: "parcerias.rotulo", r: "Frase pequena acima do título", t: "text" },
      { p: "parcerias.titulo", r: "Título", t: "md" },
      { p: "parcerias.texto", r: "Texto", t: "md" },
      { p: "parcerias.formatos", r: "Formatos (um por linha)", t: "linhas" },
      { p: "parcerias.assunto", r: "Assunto do e-mail", t: "text" },
    ] },
    { id: "portfolio", nome: "Portfólio", ajuda: "Os cases do carrossel. Imagem principal e uma segunda imagem opcional (aparece atrás).", campos: [
      { p: "portfolio.rotulo", r: "Frase pequena acima do título", t: "text" },
      { p: "portfolio.titulo", r: "Título", t: "md" },
      { p: "portfolio.cases", r: "Cases", t: "lista", singular: "case", titulo: (it) => it.nome,
        novo: () => ({ categoria: "", nome: "Novo case", descricao: "", participacao: "", resultados: "", imagem: "", imagem2: "" }), campos: [
          { duas: [{ k: "nome", r: "Nome do cliente / projeto", t: "text" }, { k: "categoria", r: "Categoria (etiqueta)", t: "text", dica: "Ex.: Projetos e estratégias · SEO local" }] },
          { k: "descricao", r: "Descrição do projeto", t: "md" },
          { k: "participacao", r: "Participação (separada por vírgula)", t: "text", dica: "Ex.: Estratégia, Segmentação, Otimização" },
          { k: "resultados", r: "Resultados (opcional, um por linha: número | descrição)", t: "textarea", dica: "Ex.: +120% | alcance em 3 meses" },
          { duas: [{ k: "imagem", r: "Imagem principal", t: "img" }, { k: "imagem2", r: "Segunda imagem (opcional)", t: "img" }] },
        ] },
    ] },
    { id: "clientes", nome: "Logos de clientes", ajuda: "Faixa de logos abaixo do portfólio. Use PNG com fundo transparente: no site a logo aparece branca e fica colorida ao passar o mouse.", campos: [
      { p: "clientes", r: "Logos", t: "lista", singular: "logo", titulo: (it) => it.nome, novo: () => ({ nome: "", logo: "" }), campos: [
        { k: "nome", r: "Nome do cliente", t: "text" },
        { k: "logo", r: "Logo", t: "img", logo: true },
      ] },
    ] },
    { id: "contato", nome: "Contato", ajuda: "Textos da seção de contato e a mensagem que aparece depois que alguém envia o formulário.", campos: [
      { p: "contato.rotulo", r: "Frase pequena acima do título", t: "text" },
      { p: "contato.titulo", r: "Título", t: "md" },
      { p: "contato.texto", r: "Texto", t: "textarea" },
      { p: "contato.passos", r: "Como funciona (passos)", t: "lista", singular: "passo", titulo: (it) => it.titulo, novo: () => ({ titulo: "", texto: "" }), campos: [
        { k: "titulo", r: "Título", t: "text" },
        { k: "texto", r: "Texto", t: "text" },
      ] },
      { p: "contato.obrigadoTitulo", r: "Após o envio: título", t: "text" },
      { p: "contato.obrigadoTexto", r: "Após o envio: texto", t: "md" },
      { p: "contato.obrigadoProjeto", r: "Após o envio: prazo para serviços e projetos", t: "md" },
      { p: "contato.obrigadoEvento", r: "Após o envio: prazo para palestras e eventos", t: "md" },
      { p: "contato.obrigadoOutro", r: "Após o envio: outros assuntos", t: "md" },
    ] },
    { id: "formulario", nome: "Formulário", ajuda: "Opções de resposta do formulário de contato. Uma opção por linha.", campos: [
      { p: "formulario.investimentoProjeto", r: "Investimento: serviços e projetos", t: "linhas" },
      { p: "formulario.investimentoEvento", r: "Investimento: palestras e eventos", t: "linhas" },
      { duas: [{ p: "formulario.inicio", r: "Quando quer começar", t: "linhas" }, { p: "formulario.comoConheceu", r: "Como conheceu meu trabalho", t: "linhas" }] },
    ] },
    { sep: true },
    { id: "contatos", nome: "Contatos", especial: true },
  ];
  let atual = "geral";
  let filtro = "todos";
  const abertos = new Set();

  /* ---------- menu ---------- */
  const desenhaMenu = () => {
    $("#menu").innerHTML = ABAS.map((a) => {
      if (a.sep) return '<div class="sep"></div>';
      const badge = a.id === "contatos" && naoLidos() ? `<span class="badge">${naoLidos()}</span>` : "";
      return `<button type="button" data-id="${a.id}" aria-current="${a.id === atual}">${esc(a.nome)}${badge}</button>`;
    }).join("");
  };
  $("#menu").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-id]");
    if (!b) return;
    atual = b.dataset.id;
    desenhaMenu();
    desenha();
    if (atual === "contatos") carregarContatos();
    scrollTo({ top: 0 });
  });

  /* ---------- campos ---------- */
  const srcPrevia = (u) => (u && u.startsWith("assets/") ? "../" + u : u);
  function campoHTML(def, caminho, valor) {
    const rot = `<span>${esc(def.r)}</span>`;
    const dica = def.dica ? `<small>${esc(def.dica)}</small>` : "";
    const attrs = `data-p="${esc(caminho)}" data-t="${def.t}"`;
    switch (def.t) {
      case "md":
        return `<label class="campo">${rot}<textarea ${attrs}>${esc(valor)}</textarea><span class="dica-md">${MD}</span>${dica}</label>`;
      case "textarea":
        return `<label class="campo">${rot}<textarea ${attrs}>${esc(valor)}</textarea>${dica}</label>`;
      case "linhas":
        return `<label class="campo">${rot}<textarea class="linhas" ${attrs}>${esc((Array.isArray(valor) ? valor : []).join("\n"))}</textarea>${def.md ? `<span class="dica-md">${MD}</span>` : ""}${dica}</label>`;
      case "select":
        return `<label class="campo">${rot}<select ${attrs}>${def.opcoes.map((o) => `<option ${o === valor ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>${dica}</label>`;
      case "img":
        return `<div class="campo">${rot}
          <div class="upload" data-upload="${esc(caminho)}" ${def.logo ? 'data-logo="1"' : ""}>
            <div class="previa">${valor ? `<img src="${esc(srcPrevia(valor))}" alt="">` : "sem imagem"}</div>
            <div>
              <div class="acoes-img">
                <label class="btn small">Enviar imagem<input type="file" accept="image/jpeg,image/png,image/webp" hidden></label>
                ${valor ? `<button type="button" class="btn small danger" data-acao="tirar-img" data-alvo="${esc(caminho)}">Remover</button>` : ""}
              </div>
              <span class="estado">${def.dica ? esc(def.dica) : "JPG, PNG ou WEBP. Fotos grandes são reduzidas automaticamente."}</span>
            </div>
          </div></div>`;
      case "lista":
        return listaHTML(def, caminho, Array.isArray(valor) ? valor : []);
      default: {
        const tipo = { email: "email", url: "url", tel: "tel" }[def.t] || "text";
        return `<label class="campo">${rot}<input type="${tipo}" ${attrs} value="${esc(valor)}">${dica}</label>`;
      }
    }
  }

  function listaHTML(def, caminho, itens) {
    const corpo = itens.map((it, i) => {
      const p = `${caminho}.${i}`;
      const titulo = def.texto ? (String(it).slice(0, 70) || "(vazio)") : (def.titulo ? def.titulo(it, i) : "") || `${def.singular} ${i + 1}`;
      const camposItem = def.texto
        ? campoHTML({ r: "Texto", t: "md" }, p, it)
        : def.campos.map((c) => grupo(c, (k) => `${p}.${k}`, (k) => it[k])).join("");
      return `<details class="item" ${abertos.has(p) ? "open" : ""} data-det="${esc(p)}">
        <summary><span class="n">${i + 1}</span><span class="t">${esc(titulo)}</span>
          <span class="mini">
            <button type="button" title="Mover para cima" data-acao="subir" data-lista="${esc(caminho)}" data-i="${i}" ${i === 0 ? "disabled" : ""}>▲</button>
            <button type="button" title="Mover para baixo" data-acao="descer" data-lista="${esc(caminho)}" data-i="${i}" ${i === itens.length - 1 ? "disabled" : ""}>▼</button>
            ${def.fixo ? "" : `<button type="button" title="Excluir" data-acao="excluir" data-lista="${esc(caminho)}" data-i="${i}">✕</button>`}
          </span>
        </summary>
        <div class="item-campos">${camposItem}</div>
      </details>`;
    }).join("");
    return `<div class="campo"><span>${esc(def.r)}</span>
      <div class="lista">${corpo || '<p class="vazio">Nada aqui ainda.</p>'}
        ${def.fixo ? "" : `<button type="button" class="btn small add" data-acao="adicionar" data-lista="${esc(caminho)}">+ Adicionar ${esc(def.singular)}</button>`}
      </div></div>`;
  }

  // Um campo, ou dois lado a lado ({ duas: [...] })
  function grupo(def, caminhoDe, valorDe) {
    if (def.duas) return `<div class="duas">${def.duas.map((d) => grupo(d, caminhoDe, valorDe)).join("")}</div>`;
    const chave = def.p || def.k;
    return campoHTML(def, caminhoDe(chave), valorDe(chave));
  }

  const defLista = (caminho) => {
    let achado = null;
    const busca = (lst) => lst.forEach((d) => {
      if (d.duas) return busca(d.duas);
      if (d.t === "lista" && d.p === caminho) achado = d;
    });
    ABAS.forEach((a) => a.campos && busca(a.campos));
    return achado;
  };

  /* ---------- telas ---------- */
  function desenha() {
    const aba = ABAS.find((a) => a.id === atual);
    $("#secaoTitulo").textContent = aba.nome;
    $(".conteudo").classList.toggle("largo", Boolean(aba.especial));
    if (aba.especial) return desenhaContatos();
    $("#secaoAjuda").textContent = aba.ajuda || "";
    $("#secaoAcoes").innerHTML = `<button type="button" class="btn small ghost" data-acao="restaurar">Restaurar textos originais desta seção</button>`;
    $("#secaoCorpo").innerHTML = `<div class="campos">${aba.campos.map((c) => grupo(c, (k) => k, (k) => pegar(k))).join("")}</div>`;
  }

  /* ---------- edição ---------- */
  const converter = (el) => {
    if (el.dataset.t === "linhas") return el.value.split("\n").map((l) => l.trim()).filter(Boolean);
    return el.value;
  };
  $("#secaoCorpo").addEventListener("input", (e) => {
    const el = e.target.closest("[data-p]");
    if (!el) return;
    definir(el.dataset.p, converter(el));
    atualizaBarra();
  });
  $("#secaoCorpo").addEventListener("change", (e) => {
    const el = e.target.closest("select[data-p]");
    if (el) { definir(el.dataset.p, el.value); atualizaBarra(); }
  });
  $("#secaoCorpo").addEventListener("toggle", (e) => {
    const d = e.target.closest("details[data-det]");
    if (!d) return;
    if (d.open) abertos.add(d.dataset.det); else abertos.delete(d.dataset.det);
  }, true);

  $("#secaoCorpo").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-acao]");
    if (!b) return;
    const acao = b.dataset.acao;
    if (b.closest("summary")) e.preventDefault(); // os botões do resumo não abrem/fecham o item

    if (["adicionar", "excluir", "subir", "descer"].includes(acao)) {
      const caminho = b.dataset.lista;
      const def = defLista(caminho);
      const lista = pegar(caminho);
      const i = Number(b.dataset.i);
      if (acao === "adicionar") {
        lista.push(def.novo ? def.novo() : {});
        abertos.add(`${caminho}.${lista.length - 1}`);
      } else if (acao === "excluir") {
        const nome = def.texto ? "este parágrafo" : `“${(def.titulo && def.titulo(lista[i], i)) || def.singular}”`;
        if (!confirm(`Excluir ${nome}? A mudança só vai para o site quando você salvar.`)) return;
        lista.splice(i, 1);
      } else {
        const j = acao === "subir" ? i - 1 : i + 1;
        [lista[i], lista[j]] = [lista[j], lista[i]];
        const aberto = abertos.has(`${caminho}.${i}`);
        abertos.delete(`${caminho}.${i}`);
        if (aberto) abertos.add(`${caminho}.${j}`);
      }
      desenha();
      atualizaBarra();
      return;
    }
    if (acao === "tirar-img") {
      definir(b.dataset.alvo, "");
      desenha();
      atualizaBarra();
      return;
    }
    if (acao === "restaurar") {
      if (!confirm("Voltar esta seção para os textos originais? A mudança só vai para o site quando você salvar.")) return;
      C[atual] = clone(PADRAO[atual]);
      desenha();
      atualizaBarra();
    }
  });

  /* ---------- upload de imagens (reduz fotos grandes antes de enviar) ---------- */
  const reduzir = async (arquivo, max) => {
    if (!/^image\/(jpeg|png|webp)$/.test(arquivo.type)) throw new Error("Use uma imagem JPG, PNG ou WEBP.");
    try {
      const bmp = await createImageBitmap(arquivo);
      const escala = Math.min(1, max / Math.max(bmp.width, bmp.height));
      if (escala === 1 && arquivo.size < 400 * 1024) return arquivo;
      const cv = document.createElement("canvas");
      cv.width = Math.round(bmp.width * escala);
      cv.height = Math.round(bmp.height * escala);
      cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
      const blob = await new Promise((r) => cv.toBlob(r, "image/webp", 0.86));
      return blob && blob.size < arquivo.size ? blob : arquivo;
    } catch {
      return arquivo;
    }
  };
  $("#secaoCorpo").addEventListener("change", async (e) => {
    const input = e.target.closest('input[type="file"]');
    if (!input || !input.files[0]) return;
    const box = input.closest("[data-upload]");
    const estado = $(".estado", box);
    const arquivo = input.files[0];
    try {
      estado.textContent = "preparando…";
      const img = await reduzir(arquivo, box.dataset.logo ? 900 : 1800);
      if (img.size > 5 * 1024 * 1024) throw new Error("Imagem maior que 5 MB, mesmo depois de reduzida.");
      estado.textContent = "enviando…";
      const r = await api("upload?nome=" + encodeURIComponent(arquivo.name), { method: "POST", headers: { "content-type": img.type }, body: img });
      definir(box.dataset.upload, r.url);
      desenha();
      atualizaBarra();
      toast("Imagem enviada. Clique em “Salvar e publicar” para ir ao site.");
    } catch (err) {
      if (err.message !== "sessão") estado.textContent = "Erro: " + err.message;
    }
  });

  /* ---------- salvar / descartar ---------- */
  const alterado = () => C && JSON.stringify(C) !== publicado;
  const atualizaBarra = () => { $("#barraSalvar").hidden = !alterado(); };
  const urlsUpload = (obj) => new Set((JSON.stringify(obj || {}).match(/\/api\/arquivo\/[A-Za-z0-9._-]+/g) || []));

  $("#btnSalvar").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const antes = publicado ? JSON.parse(publicado) : null;
    try {
      const r = await api("conteudo", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(C) });
      publicado = JSON.stringify(C);
      atualizaBarra();
      marcarSalvo(r.atualizado);
      toast("Salvo e publicado ✓ O site já mostra as mudanças.");
      // apaga imagens que deixaram de ser usadas
      const usadas = urlsUpload(C);
      urlsUpload(antes).forEach((u) => { if (!usadas.has(u)) api(u.replace("/api/", ""), { method: "DELETE" }).catch(() => {}); });
    } catch (err) {
      if (err.message !== "sessão") toast("Não foi possível salvar: " + err.message, true);
    } finally { btn.disabled = false; }
  });
  $("#btnDescartar").addEventListener("click", () => {
    if (!confirm("Descartar todas as alterações que ainda não foram publicadas?")) return;
    C = JSON.parse(publicado);
    desenha();
    atualizaBarra();
  });
  window.addEventListener("beforeunload", (e) => { if (alterado()) { e.preventDefault(); e.returnValue = ""; } });
  const marcarSalvo = (iso) => {
    $("#estadoSalvo").textContent = iso ? "Publicado em " + new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "";
  };

  /* ---------- contatos ---------- */
  const valorDe = (c, rotulo) => (c.campos || []).find(([r]) => r === rotulo)?.[1] || "";

  /* ---------- Responder por e-mail: Gmail no navegador (computador) ou app do Gmail (celular) ---------- */
  const SISTEMA = /Android/i.test(navigator.userAgent) ? "android"
    : (/iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) ? "ios" : "computador";
  const enc = encodeURIComponent;
  const linksEmail = (c) => {
    const para = valorDe(c, "E-mail");
    const nome = valorDe(c, "Nome").split(" ")[0];
    const assunto = "Seu contato pelo site — Andréa Balduino";
    const corpo = `Olá${nome ? ", " + nome : ""}!\n\nObrigada pelo seu contato pelo site.\n\n\n\nUm abraço,\nAndréa Balduino`;
    const conta = (C && C.geral && C.geral.email) || ""; // abre o Gmail já na conta profissional, se ela estiver logada
    const web = `https://mail.google.com/mail/?${conta ? `authuser=${enc(conta)}&` : ""}view=cm&fs=1&to=${enc(para)}&su=${enc(assunto)}&body=${enc(corpo)}`;
    return {
      web,
      outro: `mailto:${para}?subject=${enc(assunto)}&body=${enc(corpo)}`,
      app: SISTEMA === "ios"
        ? `googlegmail://co?to=${enc(para)}&subject=${enc(assunto)}&body=${enc(corpo)}`
        : `intent:${para}?subject=${enc(assunto)}&body=${enc(corpo)}#Intent;scheme=mailto;package=com.google.android.gm;S.browser_fallback_url=${enc(web)};end`,
      para,
    };
  };
  const botoesEmail = (c) => {
    const L = linksEmail(c);
    if (!L.para) return "";
    const celular = SISTEMA !== "computador";
    const principal = celular
      ? `<a class="btn small primary" href="${esc(L.app)}" data-gmail-app>Responder no Gmail</a>`
      : `<a class="btn small primary" href="${esc(L.web)}" target="_blank" rel="noopener">Responder no Gmail</a>`;
    return `${principal}
      <details class="mais-email">
        <summary class="btn small">Outras opções ▾</summary>
        <div class="mais-email-lista">
          <a href="${esc(L.web)}" target="_blank" rel="noopener">Gmail no navegador</a>
          ${celular ? `<a href="${esc(L.app)}" data-gmail-app>App do Gmail</a>` : ""}
          <a href="${esc(L.outro)}">Outro app de e-mail</a>
          <button type="button" data-c-acao="copiar-email" data-id="${esc(c.id)}">Copiar endereço de e-mail</button>
        </div>
      </details>`;
  };
  // iPhone: se o app do Gmail não abrir (não instalado), avisa como seguir
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-gmail-app]");
    if (!a || SISTEMA !== "ios") return;
    setTimeout(() => { if (document.visibilityState === "visible") toast("O app do Gmail não abriu? Use “Outras opções → Gmail no navegador”.", true); }, 1800);
  });
  // fecha o menu "Outras opções" ao clicar fora
  document.addEventListener("click", (e) => {
    $$("details.mais-email[open]").forEach((d) => { if (!d.contains(e.target)) d.open = false; });
  });
  /* =========================================================
     CONTATOS EM QUADRO (kanban)
     - Colunas = etapas (editáveis: nome, cor, ordem; dá para criar e excluir).
     - A 1ª etapa é a "entrada": os contatos novos chegam nela.
     - Arrastar: no computador, o card inteiro; no celular, pela alça ⠿.
     - Clique no card: ficha completa, anotações e ações.
     ========================================================= */
  const ROTULO_RAMO = { projeto: "Serviços e projetos", evento: "Palestras e eventos", outro: "Outros assuntos" };
  const CORES_ETAPA = { rosa: "#E861A4", lilas: "#B57BE6", amarelo: "#F5B820", laranja: "#FF7031", roxo: "#8534BF", verde: "#2E9E62", azul: "#3D7FD9", cinza: "#8C7F96" };
  const ETAPAS_PADRAO = [
    { id: "nao-lido", nome: "Não lido", cor: "rosa" },
    { id: "lido", nome: "Lido", cor: "lilas" },
    { id: "respondido", nome: "Respondido", cor: "amarelo" },
    { id: "fechado", nome: "Fechado", cor: "verde" },
    { id: "sem-retorno", nome: "Sem retorno", cor: "cinza" },
  ];
  let etapas = clone(ETAPAS_PADRAO);
  let busca = "";
  let tipo = "todos";
  let fichaAberta = null;

  const entrada = () => etapas[0] && etapas[0].id;
  const etapaDe = (c) => {
    if (etapas.some((e) => e.id === c.etapa)) return c.etapa;
    if (c.lido) return (etapas.find((e) => e.id === "lido") || etapas[1] || etapas[0]).id; // contatos antigos já lidos
    return entrada();
  };
  const corDe = (e) => CORES_ETAPA[e.cor] || CORES_ETAPA.lilas;
  const naoLidos = () => contatos.filter((c) => etapaDe(c) === entrada()).length;
  const ha = (iso) => {
    const s = (Date.now() - new Date(iso)) / 1000;
    if (s < 60) return "agora";
    if (s < 3600) return `há ${Math.floor(s / 60)} min`;
    if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
    const d = Math.floor(s / 86400);
    if (d === 1) return "ontem";
    if (d < 7) return `há ${d} dias`;
    return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  };
  const visivel = (c) => {
    if (tipo !== "todos" && c.ramo !== tipo) return false;
    if (!busca) return true;
    const alvo = (c.campos || []).map(([, v]) => v).join(" ").toLowerCase();
    return alvo.includes(busca.toLowerCase());
  };

  async function carregarContatos() {
    try {
      contatos = await api("contatos");
      const salvas = await api("etapas").catch(() => null);
      if (Array.isArray(salvas) && salvas.length) etapas = salvas;
      avisos = await api("notificacoes").catch(() => null);
      desenhaMenu();
      if (atual === "contatos") desenhaContatos();
    } catch (err) {
      if (err.message !== "sessão") toast("Não consegui carregar os contatos: " + err.message, true);
    }
  }
  const salvarEtapas = async () => {
    try { etapas = await api("etapas", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(etapas) }); }
    catch (err) { if (err.message !== "sessão") toast("Não consegui salvar as etapas: " + err.message, true); }
  };
  const atualizarContato = (c, dados) =>
    api("contatos/" + encodeURIComponent(c.id), { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(dados) });

  async function mover(c, etapaId) {
    if (!c || etapaDe(c) === etapaId) return;
    const antes = { etapa: c.etapa, lido: c.lido };
    c.etapa = etapaId;
    c.lido = etapaId !== entrada();
    desenhaMenu();
    desenhaQuadro(c.id);
    if (fichaAberta === c.id) desenhaFicha(c);
    try { await atualizarContato(c, { etapa: c.etapa, lido: c.lido }); }
    catch (err) {
      Object.assign(c, antes); desenhaMenu(); desenhaQuadro();
      if (err.message !== "sessão") toast("Não consegui mover: " + err.message, true);
    }
  }

  /* ---------- tela ---------- */
  function desenhaContatos() {
    $("#secaoAjuda").textContent = "Arraste os cards entre as etapas para organizar seus contatos. Clique em um card para ver tudo e fazer anotações.";
    $("#secaoAcoes").innerHTML = `
      <button type="button" class="btn small" data-k="atualizar">↻ Atualizar</button>
      <button type="button" class="btn small" data-k="csv" ${contatos.length ? "" : "disabled"}>Baixar planilha</button>
      <button type="button" class="btn small primary" data-k="nova-etapa">+ Nova etapa</button>`;
    const semana = contatos.filter((c) => Date.now() - new Date(c.data) < 7 * 86400e3).length;
    const estado = (on) => (on ? '<b class="on">ativo</b>' : '<b class="off">desligado</b>');
    const temAviso = avisos && (avisos.whatsapp || avisos.telegram);
    const tipos = [["todos", "Todos"], ["projeto", "Serviços e projetos"], ["evento", "Palestras e eventos"], ["outro", "Outros"]];
    $("#secaoCorpo").innerHTML = `
      <div class="k-resumo">
        <div class="k-num k-num-rosa"><img src="../assets/brand/coracao.png" alt=""><b>${naoLidos()}</b><span>novos para ver</span></div>
        <div class="k-num k-num-amarelo"><img src="../assets/brand/estrela-ab.png" alt=""><b>${semana}</b><span>nesta semana</span></div>
        <div class="k-num k-num-lilas"><img src="../assets/brand/balao.png" alt=""><b>${contatos.length}</b><span>no total</span></div>
        <details class="k-avisos">
          <summary>Avisos no celular: WhatsApp ${estado(avisos?.whatsapp)} · Telegram ${estado(avisos?.telegram)}</summary>
          <p>Quando chega um contato novo, você recebe uma mensagem com o nome, o assunto e o link do painel.${temAviso ? "" : ' Para ativar, siga a parte "Avisos no celular" do PASSO-A-PASSO.'}</p>
          <button type="button" class="btn small" data-k="teste-aviso" ${temAviso ? "" : "disabled"}>Enviar aviso de teste</button>
        </details>
      </div>
      <div class="k-barra">
        <label class="k-busca"><span aria-hidden="true">⌕</span><input type="search" placeholder="Buscar por nome, e-mail, empresa…" value="${esc(busca)}" data-k-busca aria-label="Buscar contato"></label>
        <div class="k-tipos">${tipos.map(([id, nome]) => `<button type="button" class="chip-tipo" data-k-tipo="${id}" aria-pressed="${tipo === id}">${nome}</button>`).join("")}</div>
      </div>
      <div class="quadro" id="quadro"></div>`;
    desenhaQuadro();
  }

  function cardHTML(c, destaque) {
    const nome = valorDe(c, "Nome") || "(sem nome)";
    const invest = valorDe(c, "Investimento disponível");
    const empresa = valorDe(c, "Empresa / marca") || valorDe(c, "Evento / instituição");
    return `<article class="kcard ${destaque ? "chegou" : ""}" data-id="${esc(c.id)}" tabindex="0" aria-label="Contato de ${esc(nome)}">
      <div class="kcard-topo">
        <span class="alca" title="Arrastar" aria-hidden="true">⠿</span>
        <strong>${esc(nome)}</strong>
        <span class="kcard-ha" title="${esc(new Date(c.data).toLocaleString("pt-BR"))}">${ha(c.data)}</span>
      </div>
      ${empresa ? `<p class="kcard-sub">${esc(empresa)}</p>` : ""}
      <div class="kcard-tags"><span class="tag ${esc(c.ramo)}">${esc(c.interesse || ROTULO_RAMO[c.ramo] || "Contato")}</span></div>
      ${invest ? `<p class="kcard-invest">${esc(invest)}</p>` : ""}
      ${c.nota ? `<p class="kcard-nota" title="${esc(c.nota)}">✎ ${esc(c.nota.slice(0, 70))}${c.nota.length > 70 ? "…" : ""}</p>` : ""}
    </article>`;
  }

  function desenhaQuadro(destaqueId) {
    const q = $("#quadro");
    if (!q) return;
    const rolagem = q.scrollLeft;
    q.innerHTML = etapas.map((e, i) => {
      const daEtapa = contatos.filter((c) => etapaDe(c) === e.id).sort((a, b) => (a.data < b.data ? 1 : -1));
      const mostrados = daEtapa.filter(visivel);
      return `<section class="coluna" data-etapa="${esc(e.id)}" style="--cor:${corDe(e)}">
        <header class="coluna-topo">
          <span class="ponto"></span>
          <h3 class="coluna-nome" data-k="renomear" data-etapa="${esc(e.id)}" title="Clique para renomear">${esc(e.nome)}</h3>
          <span class="contador">${mostrados.length}${mostrados.length !== daEtapa.length ? `/${daEtapa.length}` : ""}</span>
          ${i === 0 ? '<span class="selo-entrada" title="Os contatos novos chegam aqui">entrada</span>' : ""}
          <details class="coluna-menu">
            <summary aria-label="Opções da etapa ${esc(e.nome)}">⋯</summary>
            <div class="coluna-menu-lista">
              <button type="button" data-k="renomear" data-etapa="${esc(e.id)}">Renomear</button>
              <div class="cores">${Object.keys(CORES_ETAPA).map((cor) => `<button type="button" class="cor ${e.cor === cor ? "on" : ""}" style="--c:${CORES_ETAPA[cor]}" data-k="cor" data-cor="${cor}" data-etapa="${esc(e.id)}" title="${cor}"></button>`).join("")}</div>
              <button type="button" data-k="esquerda" data-etapa="${esc(e.id)}" ${i === 0 ? "disabled" : ""}>← Mover para a esquerda</button>
              <button type="button" data-k="direita" data-etapa="${esc(e.id)}" ${i === etapas.length - 1 ? "disabled" : ""}>Mover para a direita →</button>
              <button type="button" class="perigo" data-k="excluir-etapa" data-etapa="${esc(e.id)}" ${etapas.length === 1 ? "disabled" : ""}>Excluir etapa</button>
            </div>
          </details>
        </header>
        <div class="coluna-corpo">
          ${mostrados.map((c) => cardHTML(c, c.id === destaqueId)).join("") || `<div class="coluna-vazia"><img src="../assets/brand/brilho-lilas.png" alt=""><span>${daEtapa.length ? "Nenhum card neste filtro" : "Arraste um card para cá"}</span></div>`}
        </div>
      </section>`;
    }).join("");
    q.scrollLeft = rolagem;
  }

  /* ---------- ficha do contato ---------- */
  let fichaDialog = null;
  function desenhaFicha(c) {
    if (!fichaDialog) {
      fichaDialog = document.createElement("dialog");
      fichaDialog.className = "ficha";
      document.body.appendChild(fichaDialog);
      fichaDialog.addEventListener("close", () => { fichaAberta = null; });
      fichaDialog.addEventListener("click", (e) => { if (e.target === fichaDialog) fichaDialog.close(); }); // clique fora fecha
    }
    fichaAberta = c.id;
    const tel = valorDe(c, "WhatsApp / telefone").replace(/\D/g, "");
    const wa = tel.length >= 10 ? (tel.length <= 11 ? "55" + tel : tel) : "";
    const atualE = etapaDe(c);
    fichaDialog.innerHTML = `
      <div class="ficha-topo">
        <div>
          <span class="tag ${esc(c.ramo)}">${esc(c.interesse || ROTULO_RAMO[c.ramo] || "Contato")}</span>
          <h3>${esc(valorDe(c, "Nome") || "(sem nome)")}</h3>
          <p class="meta">Chegou ${esc(new Date(c.data).toLocaleString("pt-BR", { dateStyle: "long", timeStyle: "short" }))}${c.origem ? ` · veio de: ${esc(c.origem)}` : ""}</p>
        </div>
        <button type="button" class="fechar" data-k="fechar-ficha" aria-label="Fechar">✕</button>
      </div>
      <div class="ficha-etapas" role="group" aria-label="Etapa">
        ${etapas.map((e) => `<button type="button" style="--cor:${corDe(e)}" data-k="mover" data-etapa="${esc(e.id)}" data-id="${esc(c.id)}" aria-pressed="${e.id === atualE}">${esc(e.nome)}</button>`).join("")}
      </div>
      <div class="lead-acoes ficha-acoes">
        ${botoesEmail(c)}
        ${wa ? `<a class="btn small" href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
        <button type="button" class="btn small" data-c-acao="copiar" data-id="${esc(c.id)}">Copiar respostas</button>
      </div>
      <dl class="ficha-dados">${(c.campos || []).map(([r, v]) => `<dt>${esc(r)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
      <label class="ficha-nota">
        <span>Anotações <small>(só você vê; salva sozinho)</small></span>
        <textarea data-k-nota="${esc(c.id)}" placeholder="Ex.: liguei dia 10, mandar proposta na sexta…">${esc(c.nota || "")}</textarea>
        <small class="nota-estado" aria-live="polite"></small>
      </label>
      <div class="ficha-rodape">
        <button type="button" class="btn small danger" data-c-acao="apagar" data-id="${esc(c.id)}">Apagar contato</button>
      </div>`;
    if (!fichaDialog.open) fichaDialog.showModal();
  }

  /* anotações: salvam sozinhas (pausa ao digitar ou ao sair do campo) */
  let tNota = null;
  const salvarNota = async (ta) => {
    const c = contatos.find((x) => x.id === ta.dataset.kNota);
    if (!c || c.nota === ta.value) return;
    const estado = ta.parentElement.querySelector(".nota-estado");
    estado.textContent = "salvando…";
    try {
      await atualizarContato(c, { nota: ta.value });
      c.nota = ta.value;
      estado.textContent = "salvo ✓";
      desenhaQuadro();
    } catch (err) { estado.textContent = "não salvou: " + err.message; }
  };
  document.addEventListener("input", (e) => {
    const ta = e.target.closest("[data-k-nota]");
    if (ta) { clearTimeout(tNota); tNota = setTimeout(() => salvarNota(ta), 900); return; }
    const b = e.target.closest("[data-k-busca]");
    if (b) { busca = b.value.trim(); desenhaQuadro(); }
  });
  document.addEventListener("focusout", (e) => {
    const ta = e.target.closest && e.target.closest("[data-k-nota]");
    if (ta) { clearTimeout(tNota); salvarNota(ta); }
  });

  /* ---------- renomear etapa (no próprio título) ---------- */
  function renomear(id) {
    const h = $(`.coluna[data-etapa="${CSS.escape(id)}"] .coluna-nome`);
    const e = etapas.find((x) => x.id === id);
    if (!h || !e) return;
    $$("details.coluna-menu[open]").forEach((d) => (d.open = false));
    const input = document.createElement("input");
    input.className = "coluna-nome-input";
    input.value = e.nome;
    input.maxLength = 40;
    h.replaceWith(input);
    input.focus();
    input.select();
    let feito = false;
    const concluir = async (salvar) => {
      if (feito) return;
      feito = true;
      const novo = input.value.trim();
      if (salvar && novo && novo !== e.nome) { e.nome = novo; desenhaQuadro(); await salvarEtapas(); toast("Etapa renomeada ✓"); }
      else desenhaQuadro();
    };
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") { ev.preventDefault(); concluir(true); }
      if (ev.key === "Escape") concluir(false);
    });
    input.addEventListener("blur", () => concluir(true));
  }

  /* ---------- cliques do quadro e da ficha ---------- */
  document.addEventListener("click", async (e) => {
    // fecha menus de etapa ao clicar fora
    $$("details.coluna-menu[open]").forEach((d) => { if (!d.contains(e.target)) d.open = false; });

    const t = e.target.closest("[data-k-tipo]");
    if (t) { tipo = t.dataset.kTipo; $$("[data-k-tipo]").forEach((b) => b.setAttribute("aria-pressed", String(b === t))); desenhaQuadro(); return; }

    const card = e.target.closest(".kcard");
    if (card && !e.target.closest("button, a, summary") && !ignorarClique) {
      const c = contatos.find((x) => x.id === card.dataset.id);
      if (c) desenhaFicha(c);
      return;
    }

    const b = e.target.closest("[data-k]");
    if (!b) return;
    const e1 = etapas.find((x) => x.id === b.dataset.etapa);
    const i = etapas.indexOf(e1);
    switch (b.dataset.k) {
      case "atualizar": await carregarContatos(); toast("Quadro atualizado"); break;
      case "csv": baixarCSV(); break;
      case "fechar-ficha": fichaDialog && fichaDialog.close(); break;
      case "mover": await mover(contatos.find((x) => x.id === b.dataset.id), b.dataset.etapa); break;
      case "renomear": renomear(b.dataset.etapa); break;
      case "cor": e1.cor = b.dataset.cor; desenhaQuadro(); await salvarEtapas(); break;
      case "esquerda": case "direita": {
        const j = b.dataset.k === "esquerda" ? i - 1 : i + 1;
        if (j < 0 || j >= etapas.length) return;
        [etapas[i], etapas[j]] = [etapas[j], etapas[i]];
        desenhaMenu(); desenhaQuadro(); await salvarEtapas();
        if (j === 0 || i === 0) toast(`“${etapas[0].nome}” agora é a etapa de entrada dos contatos novos.`);
        break;
      }
      case "nova-etapa": {
        const usadas = etapas.map((x) => x.cor);
        const cor = Object.keys(CORES_ETAPA).find((k) => !usadas.includes(k)) || "lilas";
        const nova = { id: "etapa-" + Date.now().toString(36), nome: "Nova etapa", cor };
        etapas.push(nova);
        desenhaQuadro();
        await salvarEtapas();
        const q = $("#quadro"); if (q) q.scrollLeft = q.scrollWidth;
        renomear(nova.id);
        break;
      }
      case "excluir-etapa": {
        if (etapas.length === 1) return;
        const dentro = contatos.filter((c) => etapaDe(c) === e1.id);
        const destino = etapas.find((x) => x.id !== e1.id);
        const msg = dentro.length
          ? `Excluir a etapa “${e1.nome}”? Os ${dentro.length} contato(s) dela vão para “${destino.nome}”.`
          : `Excluir a etapa “${e1.nome}”?`;
        if (!confirm(msg)) return;
        etapas.splice(i, 1);
        await salvarEtapas();
        for (const c of dentro) { c.etapa = destino.id; c.lido = destino.id !== entrada(); atualizarContato(c, { etapa: c.etapa, lido: c.lido }).catch(() => {}); }
        desenhaMenu(); desenhaQuadro();
        toast("Etapa excluída");
        break;
      }
      case "teste-aviso": {
        b.disabled = true;
        try {
          const r = await api("notificacoes/teste", { method: "POST" });
          const nomes = { whatsapp: "WhatsApp", telegram: "Telegram" };
          const falhas = Object.entries(r).filter(([, v]) => v !== "ok");
          if (falhas.length) toast("Não chegou no " + falhas.map(([k, v]) => `${nomes[k]} (${v})`).join(", "), true);
          else toast("Aviso de teste enviado ✓ Confira o celular.");
        } catch (err) { if (err.message !== "sessão") toast(err.message, true); }
        b.disabled = false;
        break;
      }
    }
  });
  // teclado: Enter abre a ficha do card focado
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const card = e.target.closest && e.target.closest(".kcard");
    if (card) { const c = contatos.find((x) => x.id === card.dataset.id); if (c) desenhaFicha(c); }
  });

  /* ações da ficha: copiar, copiar e-mail, apagar */
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-c-acao]");
    if (!b) return;
    const c = contatos.find((x) => x.id === b.dataset.id);
    try {
      switch (b.dataset.cAcao) {
        case "copiar-email":
          await navigator.clipboard.writeText(valorDe(c, "E-mail"));
          b.closest("details").open = false;
          toast("E-mail copiado ✓"); break;
        case "copiar":
          await navigator.clipboard.writeText([`${c.interesse} — ${new Date(c.data).toLocaleString("pt-BR")}`, ...(c.campos || []).map(([r, v]) => `${r}: ${v}`), c.nota ? `Anotações: ${c.nota}` : ""].filter(Boolean).join("\n"));
          toast("Copiado ✓"); break;
        case "apagar":
          if (!confirm(`Apagar o contato de ${valorDe(c, "Nome") || "esta pessoa"}? Não dá para desfazer.`)) return;
          await api("contatos/" + encodeURIComponent(c.id), { method: "DELETE" });
          contatos = contatos.filter((x) => x.id !== c.id);
          fichaDialog && fichaDialog.close();
          desenhaMenu(); desenhaContatos(); toast("Contato apagado"); break;
      }
    } catch (err) { if (err.message !== "sessão") toast(err.message, true); }
  });

  /* ---------- arrastar e soltar (mouse e toque) ---------- */
  let arrasto = null;
  let ignorarClique = false;
  document.addEventListener("pointerdown", (e) => {
    const card = e.target.closest(".kcard");
    if (!card || e.button !== 0 || e.target.closest("button, a, input, textarea, summary")) return;
    const pelaAlca = Boolean(e.target.closest(".alca"));
    if (e.pointerType !== "mouse" && !pelaAlca) return; // no toque, arrasta só pela alça (o resto rola a tela)
    const r = card.getBoundingClientRect();
    arrasto = { card, id: card.dataset.id, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, iniciado: false, alvo: null };
    if (pelaAlca) { e.preventDefault(); iniciarArrasto(e); }
  });
  function iniciarArrasto(e) {
    const r = arrasto.card.getBoundingClientRect();
    const g = arrasto.card.cloneNode(true);
    g.classList.add("fantasma");
    g.style.width = r.width + "px";
    document.body.appendChild(g);
    arrasto.fantasma = g;
    arrasto.iniciado = true;
    arrasto.card.classList.add("arrastando");
    document.body.classList.add("arrastando-card");
    moverFantasma(e);
  }
  function moverFantasma(e) {
    const g = arrasto.fantasma;
    g.style.left = e.clientX - arrasto.dx + "px";
    g.style.top = e.clientY - arrasto.dy + "px";
    g.hidden = true;
    const col = document.elementFromPoint(e.clientX, e.clientY)?.closest(".coluna");
    g.hidden = false;
    if (arrasto.alvo !== col) {
      arrasto.alvo?.classList.remove("receber");
      col?.classList.add("receber");
      arrasto.alvo = col;
    }
    // rola o quadro quando o card chega perto da borda
    const q = $("#quadro");
    if (q) {
      const qr = q.getBoundingClientRect();
      if (e.clientX > qr.right - 60) q.scrollLeft += 18;
      else if (e.clientX < qr.left + 60) q.scrollLeft -= 18;
    }
  }
  document.addEventListener("pointermove", (e) => {
    if (!arrasto) return;
    if (!arrasto.iniciado) {
      if (Math.hypot(e.clientX - arrasto.x0, e.clientY - arrasto.y0) < 6) return;
      iniciarArrasto(e);
    }
    e.preventDefault();
    moverFantasma(e);
  });
  const terminarArrasto = async (soltou) => {
    if (!arrasto) return;
    const a = arrasto;
    arrasto = null;
    if (!a.iniciado) return;
    a.fantasma.remove();
    a.card.classList.remove("arrastando");
    a.alvo?.classList.remove("receber");
    document.body.classList.remove("arrastando-card");
    ignorarClique = true;
    setTimeout(() => (ignorarClique = false), 50);
    if (soltou && a.alvo) {
      const c = contatos.find((x) => x.id === a.id);
      const destino = etapas.find((x) => x.id === a.alvo.dataset.etapa);
      if (c && destino && etapaDe(c) !== destino.id) { await mover(c, destino.id); toast(`Movido para “${destino.nome}”`); }
    }
  };
  document.addEventListener("pointerup", () => terminarArrasto(true));
  document.addEventListener("pointercancel", () => terminarArrasto(false));

  function baixarCSV() {
    const rotulos = [];
    contatos.forEach((c) => (c.campos || []).forEach(([r]) => { if (!rotulos.includes(r)) rotulos.push(r); }));
    const nomeEtapa = (c) => (etapas.find((e) => e.id === etapaDe(c)) || {}).nome || "";
    const cab = ["Data", "Etapa", "Interesse", "Origem", ...rotulos, "Anotações"];
    const cel = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const linhas = contatos.map((c) => [new Date(c.data).toLocaleString("pt-BR"), nomeEtapa(c), c.interesse, c.origem, ...rotulos.map((r) => valorDe(c, r)), c.nota || ""].map(cel).join(";"));
    const blob = new Blob(["﻿" + [cab.map(cel).join(";"), ...linhas].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `contatos-site-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------- login / início ---------- */
  async function carregar() {
    const r = await fetch("/api/conteudo", { cache: "no-store" });
    const salvo = r.ok ? await r.json() : null;
    C = mesclar(PADRAO, salvo);
    delete C.atualizado;
    publicado = JSON.stringify(C);
    marcarSalvo(salvo && salvo.atualizado);
    $("#telaLogin").hidden = true;
    $("#telaApp").hidden = false;
    desenhaMenu();
    desenha();
    await carregarContatos(); // também confere se a sessão ainda vale
  }
  function sair(msg = "") {
    token = "";
    sessionStorage.removeItem("ab-token");
    $("#telaApp").hidden = true;
    $("#telaLogin").hidden = false;
    $("#erroLogin").textContent = msg;
  }
  $("#sair").addEventListener("click", () => {
    if (alterado() && !confirm("Há alterações não publicadas. Sair mesmo assim?")) return;
    publicado = JSON.stringify(C); // não pergunta de novo ao fechar a aba
    sair();
  });
  $("#formLogin").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = e.submitter;
    btn.disabled = true;
    $("#erroLogin").textContent = "";
    try {
      const r = await api("login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ senha: $("#senha").value }) });
      token = r.token;
      sessionStorage.setItem("ab-token", token);
      $("#senha").value = "";
      await carregar();
    } catch (err) {
      $("#erroLogin").textContent = err.message;
    } finally { btn.disabled = false; }
  });

  if (token) carregar().catch(() => sair());
})();
