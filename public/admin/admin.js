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
  const naoLidos = () => contatos.filter((c) => !c.lido).length;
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
  const ROTULO_RAMO = { projeto: "Serviços e projetos", evento: "Palestras e eventos", outro: "Outros assuntos" };
  async function carregarContatos() {
    try {
      contatos = await api("contatos");
      avisos = await api("notificacoes").catch(() => null);
      desenhaMenu();
      if (atual === "contatos") desenhaContatos();
    } catch (err) {
      if (err.message !== "sessão") toast("Não consegui carregar os contatos: " + err.message, true);
    }
  }
  function desenhaContatos() {
    $("#secaoAjuda").textContent = "Respostas do formulário do site. Elas chegam somente aqui, e só você vê esta lista.";
    $("#secaoAcoes").innerHTML = `
      <button type="button" class="btn small" data-c-acao="atualizar">Atualizar</button>
      <button type="button" class="btn small" data-c-acao="csv" ${contatos.length ? "" : "disabled"}>Baixar planilha (CSV)</button>`;
    const filtros = [["todos", "Todos"], ["novos", "Não lidos"], ["projeto", "Serviços e projetos"], ["evento", "Palestras e eventos"], ["outro", "Outros"]];
    const lista = contatos.filter((c) => filtro === "todos" || (filtro === "novos" ? !c.lido : c.ramo === filtro));
    const estado = (on) => (on ? '<b class="on">ativo</b>' : '<b class="off">não configurado</b>');
    const quadroAvisos = `
      <div class="avisos">
        <div>
          <strong>Avisos no celular</strong>
          <p>Quando chega um contato novo, você recebe uma mensagem com o nome, o assunto e o link do painel.</p>
          <p class="canais">WhatsApp: ${estado(avisos?.whatsapp)} · Telegram: ${estado(avisos?.telegram)}</p>
          ${avisos && !avisos.whatsapp && !avisos.telegram ? '<p class="dica">Para ativar, siga a parte "Avisos no celular" do PASSO-A-PASSO (configuração feita uma vez no Netlify).</p>' : ""}
        </div>
        <button type="button" class="btn small" data-c-acao="teste-aviso" ${avisos && (avisos.whatsapp || avisos.telegram) ? "" : "disabled"}>Enviar aviso de teste</button>
      </div>`;
    $("#secaoCorpo").innerHTML = quadroAvisos + `
      <div class="filtros">${filtros.map(([id, nome]) => `<button type="button" class="btn small" data-filtro="${id}" aria-pressed="${filtro === id}">${nome}</button>`).join("")}</div>
      ${lista.length ? `<div class="lista">${lista.map((c) => {
        const tel = valorDe(c, "WhatsApp / telefone").replace(/\D/g, "");
        const wa = tel.length >= 10 ? (tel.length <= 11 ? "55" + tel : tel) : "";
        return `<article class="lead ${c.lido ? "" : "novo"}">
          <div class="lead-topo">
            <strong>${esc(valorDe(c, "Nome") || "(sem nome)")}</strong>
            <span class="meta">${new Date(c.data).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</span>
          </div>
          <div>${c.lido ? "" : '<span class="tag novo">novo</span> '}<span class="tag ${esc(c.ramo)}">${esc(c.interesse || ROTULO_RAMO[c.ramo] || "")}</span>${c.origem ? ` <span class="meta">· veio de: ${esc(c.origem)}</span>` : ""}</div>
          <dl>${(c.campos || []).map(([r, v]) => `<dt>${esc(r)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
          <div class="lead-acoes">
            ${botoesEmail(c)}
            ${wa ? `<a class="btn small" href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
            <button type="button" class="btn small" data-c-acao="lido" data-id="${esc(c.id)}">${c.lido ? "Marcar como não lido" : "Marcar como lido"}</button>
            <button type="button" class="btn small" data-c-acao="copiar" data-id="${esc(c.id)}">Copiar</button>
            <button type="button" class="btn small danger" data-c-acao="apagar" data-id="${esc(c.id)}">Apagar</button>
          </div>
        </article>`;
      }).join("")}</div>` : `<p class="vazio">${contatos.length ? "Nenhum contato neste filtro." : "Nenhum contato por enquanto. Quando alguém preencher o formulário do site, ele aparece aqui. ✦"}</p>`}`;
  }
  document.addEventListener("click", async (e) => {
    const f = e.target.closest("[data-filtro]");
    if (f) { filtro = f.dataset.filtro; desenhaContatos(); return; }
    const b = e.target.closest("[data-c-acao]");
    if (!b) return;
    const c = contatos.find((x) => x.id === b.dataset.id);
    try {
      switch (b.dataset.cAcao) {
        case "atualizar": await carregarContatos(); toast("Lista atualizada"); break;
        case "lido":
          await api("contatos/" + encodeURIComponent(c.id), { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ lido: !c.lido }) });
          c.lido = !c.lido; desenhaMenu(); desenhaContatos(); break;
        case "copiar-email":
          await navigator.clipboard.writeText(valorDe(c, "E-mail"));
          b.closest("details").open = false;
          toast("E-mail copiado ✓"); break;
        case "copiar":
          await navigator.clipboard.writeText([`${c.interesse} — ${new Date(c.data).toLocaleString("pt-BR")}`, ...(c.campos || []).map(([r, v]) => `${r}: ${v}`)].join("\n"));
          toast("Copiado ✓"); break;
        case "apagar":
          if (!confirm(`Apagar o contato de ${valorDe(c, "Nome") || "esta pessoa"}? Não dá para desfazer.`)) return;
          await api("contatos/" + encodeURIComponent(c.id), { method: "DELETE" });
          contatos = contatos.filter((x) => x.id !== c.id); desenhaMenu(); desenhaContatos(); toast("Contato apagado"); break;
        case "csv": baixarCSV(); break;
        case "teste-aviso": {
          b.disabled = true;
          const r = await api("notificacoes/teste", { method: "POST" });
          const nomes = { whatsapp: "WhatsApp", telegram: "Telegram" };
          const falhas = Object.entries(r).filter(([, v]) => v !== "ok");
          if (falhas.length) toast("Não chegou no " + falhas.map(([k, v]) => `${nomes[k]} (${v})`).join(", "), true);
          else toast("Aviso de teste enviado ✓ Confira o celular.");
          b.disabled = false;
          break;
        }
      }
    } catch (err) { if (err.message !== "sessão") toast(err.message, true); }
  });
  function baixarCSV() {
    const rotulos = [];
    contatos.forEach((c) => (c.campos || []).forEach(([r]) => { if (!rotulos.includes(r)) rotulos.push(r); }));
    const cab = ["Data", "Interesse", "Origem", "Lido", ...rotulos];
    const cel = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const linhas = contatos.map((c) => [new Date(c.data).toLocaleString("pt-BR"), c.interesse, c.origem, c.lido ? "sim" : "não", ...rotulos.map((r) => valorDe(c, r))].map(cel).join(";"));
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
