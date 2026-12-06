/* =========================================================
   Núcleo da API do site (mesma base do site da Geovana).
   - conteúdo do site (lido por todos, salvo só com login)
   - login do painel (senha na variável de ambiente ADMIN_SENHA)
   - upload de imagens
   - contatos enviados pelo formulário
   Recebe o armazenamento por parâmetro: no Netlify usa o Netlify Blobs
   (netlify/functions/api.mjs); nos testes locais, um armazenamento em memória.
   ========================================================= */
import { createHmac, timingSafeEqual } from "node:crypto";

const SESSAO_HORAS = 12;
const MAX_UPLOAD = 5.5 * 1024 * 1024; // limite das funções do Netlify é ~6 MB
const MAX_CONTEUDO = 400 * 1024;
const TIPOS_IMG = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });

const slug = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "arquivo";
const texto = (v, max = 2000) => String(v ?? "").slice(0, max);

/* Limpa o conteúdo salvo pelo painel: só textos, listas e objetos simples.
   (O site sempre escapa o HTML ao exibir; isto só limita tamanho e formato.) */
const limparConteudo = (v, nivel = 0) => {
  if (nivel > 6) return null;
  if (typeof v === "string") return v.slice(0, 6000);
  if (typeof v === "number" || typeof v === "boolean") return v;
  if (Array.isArray(v)) return v.slice(0, 80).map((x) => limparConteudo(x, nivel + 1));
  if (v && typeof v === "object") {
    const o = {};
    for (const [k, x] of Object.entries(v).slice(0, 80)) {
      if (/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(k)) o[k] = limparConteudo(x, nivel + 1);
    }
    return o;
  }
  return null;
};

/* ---------- Avisos no celular quando chega um contato novo ----------
   Canais opcionais, ativados pelas variáveis de ambiente do Netlify:
   - WhatsApp (CallMeBot):  WHATSAPP_NUMERO + WHATSAPP_APIKEY
   - Telegram (bot próprio): TELEGRAM_TOKEN + TELEGRAM_CHAT_ID
   A mensagem leva só o nome, o interesse e o link do painel: e-mail,
   telefone e respostas ficam apenas no painel. */
const numeroWhats = (n) => {
  let d = String(n || "").replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return d ? "+" + d : "";
};
const canais = (env) => ({
  whatsapp: Boolean(numeroWhats(env("WHATSAPP_NUMERO")) && env("WHATSAPP_APIKEY")),
  telegram: Boolean(env("TELEGRAM_TOKEN") && env("TELEGRAM_CHAT_ID")),
});
const comTempo = async (url, opts = {}, ms = 6000) => {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { ...opts, signal: ctrl.signal });
    const corpo = await r.text().catch(() => "");
    if (!r.ok) throw new Error(`HTTP ${r.status} ${corpo.slice(0, 120)}`);
    return corpo;
  } finally { clearTimeout(t); }
};
async function notificar(env, texto) {
  const ativos = canais(env);
  const envios = {};
  if (ativos.whatsapp) {
    const q = new URLSearchParams({ phone: numeroWhats(env("WHATSAPP_NUMERO")), text: texto, apikey: String(env("WHATSAPP_APIKEY")).trim() });
    envios.whatsapp = comTempo(`https://api.callmebot.com/whatsapp.php?${q}`);
  }
  if (ativos.telegram) {
    envios.telegram = comTempo(`https://api.telegram.org/bot${String(env("TELEGRAM_TOKEN")).trim()}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: String(env("TELEGRAM_CHAT_ID")).trim(), text: texto, disable_web_page_preview: true }),
    });
  }
  const nomes = Object.keys(envios);
  const res = await Promise.allSettled(Object.values(envios));
  return Object.fromEntries(nomes.map((n, i) => [n, res[i].status === "fulfilled" ? "ok" : String(res[i].reason?.message || res[i].reason)]));
}

export function criarApi({ store, senha, env = () => "" }) {
  const senhaAdmin = () => String(senha() || "").trim();
  const assinar = (exp) => createHmac("sha256", senhaAdmin()).update("painel-ab:" + exp).digest("base64url");
  const criarToken = () => { const exp = Date.now() + SESSAO_HORAS * 3600e3; return exp + "." + assinar(exp); };
  const tokenValido = (req) => {
    if (!senhaAdmin()) return false;
    const [exp, sig] = (req.headers.get("authorization") || "").replace(/^Bearer /, "").split(".");
    if (!exp || !sig || Number(exp) < Date.now()) return false;
    const a = Buffer.from(sig), b = Buffer.from(assinar(exp));
    return a.length === b.length && timingSafeEqual(a, b);
  };
  const senhaConfere = (tentativa) => {
    const a = Buffer.from(String(tentativa || "")), b = Buffer.from(senhaAdmin());
    return b.length > 0 && a.length === b.length && timingSafeEqual(a, b);
  };

  return async (req) => {
    const url = new URL(req.url);
    const [r0, r1] = url.pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean);
    const m = req.method;

    try {
      /* ----- conteúdo público ----- */
      if (r0 === "conteudo" && m === "GET") {
        const dados = await store("site").get("conteudo", { type: "json" });
        return json(dados ?? null, 200, { "cache-control": "public, max-age=0, must-revalidate" });
      }

      /* ----- login ----- */
      if (r0 === "login" && m === "POST") {
        if (!senhaAdmin()) return json({ erro: "A senha do painel ainda não foi configurada no Netlify (ADMIN_SENHA)." }, 500);
        const { senha: tentativa } = await req.json().catch(() => ({}));
        if (!senhaConfere(tentativa)) {
          await new Promise((r) => setTimeout(r, 900)); // atrasa tentativas por força bruta
          return json({ erro: "Senha incorreta." }, 401);
        }
        return json({ token: criarToken() });
      }

      /* ----- imagens enviadas pelo painel: leitura pública ----- */
      if (r0 === "arquivo" && r1 && m === "GET") {
        const res = await store("uploads").getWithMetadata(r1, { type: "arrayBuffer" });
        if (!res) return new Response("Arquivo não encontrado", { status: 404 });
        const md = res.metadata || {};
        return new Response(res.data, {
          headers: {
            "content-type": md.contentType || "application/octet-stream",
            "cache-control": "public, max-age=31536000, immutable",
            "x-content-type-options": "nosniff",
          },
        });
      }

      /* ----- formulário de contato: envio público ----- */
      if (r0 === "contato" && m === "POST") {
        const b = await req.json().catch(() => ({}));
        if (b.site) return json({ ok: true }); // armadilha anti-robô
        const campos = (Array.isArray(b.campos) ? b.campos : []).slice(0, 40)
          .filter((c) => Array.isArray(c) && c.length === 2)
          .map(([rotulo, valor]) => [texto(rotulo, 80).trim(), texto(valor, 4000).trim()])
          .filter(([rotulo, valor]) => rotulo && valor);
        const email = campos.find(([r]) => r === "E-mail")?.[1] || "";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ erro: "Informe um e-mail válido." }, 400);
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const interesse = texto(b.interesse, 60);
        await store("contatos").setJSON(id, {
          ramo: texto(b.ramo, 20),
          interesse,
          origem: texto(b.origem, 120),
          campos,
          data: new Date().toISOString(),
          lido: false,
          etapa: "", // vazio = primeira coluna do quadro (entrada)
          nota: "",
        });
        // Aviso no celular. Uma falha aqui nunca impede o contato de ser salvo.
        try {
          const nome = campos.find(([r]) => r === "Nome")?.[1] || "Alguém";
          const investimento = campos.find(([r]) => r === "Investimento disponível")?.[1];
          await notificar(env, [
            "✦ Novo contato pelo site!",
            `${nome.slice(0, 60)} · ${interesse || "Contato"}`,
            investimento ? `Investimento: ${investimento.slice(0, 60)}` : "",
            `Veja no painel: ${url.origin}/admin`,
          ].filter(Boolean).join("\n"));
        } catch (e) { console.error("Falha ao notificar:", e); }
        return json({ ok: true });
      }

      /* ================= daqui para baixo: só com login ================= */
      if (!tokenValido(req)) return json({ erro: "Sessão expirada. Entre novamente." }, 401);

      if (r0 === "conteudo" && m === "PUT") {
        const bruto = await req.text();
        if (bruto.length > MAX_CONTEUDO) return json({ erro: "Conteúdo grande demais." }, 413);
        let dados;
        try { dados = JSON.parse(bruto); } catch { return json({ erro: "Conteúdo inválido." }, 400); }
        const limpo = limparConteudo(dados) || {};
        limpo.atualizado = new Date().toISOString();
        await store("site").setJSON("conteudo", limpo);
        return json({ ok: true, atualizado: limpo.atualizado });
      }

      if (r0 === "upload" && m === "POST") {
        const tipo = (req.headers.get("content-type") || "").split(";")[0].trim();
        if (!TIPOS_IMG[tipo]) return json({ erro: "Formato não aceito. Use JPG, PNG ou WEBP." }, 400);
        const buf = await req.arrayBuffer();
        if (buf.byteLength > MAX_UPLOAD) return json({ erro: "Imagem grande demais (máx. 5 MB)." }, 413);
        const base = slug(texto(url.searchParams.get("nome") || "imagem", 120).replace(/\.[^.]+$/, ""));
        const chave = `${Date.now().toString(36)}-${base}.${TIPOS_IMG[tipo]}`;
        await store("uploads").set(chave, buf, { metadata: { contentType: tipo } });
        return json({ url: `/api/arquivo/${chave}`, chave });
      }

      if (r0 === "arquivo" && r1 && m === "DELETE") {
        await store("uploads").delete(r1);
        return json({ ok: true });
      }

      /* ----- avisos no celular: quais canais estão ativos / mensagem de teste ----- */
      if (r0 === "notificacoes" && !r1 && m === "GET") return json(canais(env));
      if (r0 === "notificacoes" && r1 === "teste" && m === "POST") {
        const ativos = canais(env);
        if (!ativos.whatsapp && !ativos.telegram) return json({ erro: "Nenhum aviso configurado no Netlify ainda." }, 400);
        const resultado = await notificar(env, `✦ Teste do painel: os avisos de novos contatos estão funcionando!\n${url.origin}/admin`);
        return json(resultado);
      }

      /* ----- etapas do quadro de contatos (colunas do kanban) ----- */
      if (r0 === "etapas" && m === "GET") {
        return json((await store("config").get("etapas", { type: "json" })) ?? null);
      }
      if (r0 === "etapas" && m === "PUT") {
        const b = await req.json().catch(() => null);
        const etapas = (Array.isArray(b) ? b : []).slice(0, 12).map((e) => ({
          id: texto(e?.id, 40).replace(/[^a-z0-9-]/gi, ""),
          nome: texto(e?.nome, 40).trim() || "Etapa",
          cor: texto(e?.cor, 20).replace(/[^a-z-]/gi, ""),
        })).filter((e) => e.id);
        if (!etapas.length) return json({ erro: "O quadro precisa de pelo menos uma etapa." }, 400);
        await store("config").setJSON("etapas", etapas);
        return json(etapas);
      }

      if (r0 === "contatos" && !r1 && m === "GET") {
        const s = store("contatos");
        const { blobs } = await s.list();
        const itens = await Promise.all(blobs.map(async (b) => ({ id: b.key, ...(await s.get(b.key, { type: "json" })) })));
        itens.sort((a, b) => (a.data < b.data ? 1 : -1));
        return json(itens);
      }

      if (r0 === "contatos" && r1 && m === "PATCH") {
        const s = store("contatos");
        const atual = await s.get(r1, { type: "json" });
        if (!atual) return json({ erro: "Contato não encontrado." }, 404);
        const b = await req.json().catch(() => ({}));
        const novo = { ...atual };
        if ("lido" in b) novo.lido = Boolean(b.lido);
        if ("etapa" in b) novo.etapa = texto(b.etapa, 40);
        if ("nota" in b) novo.nota = texto(b.nota, 3000);
        await s.setJSON(r1, novo);
        return json({ ok: true });
      }

      if (r0 === "contatos" && r1 && m === "DELETE") {
        await store("contatos").delete(r1);
        return json({ ok: true });
      }

      return json({ erro: "Rota não encontrada" }, 404);
    } catch (e) {
      console.error(e);
      return json({ erro: "Erro no servidor: " + e.message }, 500);
    }
  };
}
