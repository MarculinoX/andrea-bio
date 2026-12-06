/* =========================================================
   PRÉVIA LOCAL do site + painel, antes de publicar.
   Roda só no seu computador (http://localhost:8888), com a mesma API
   do Netlify (netlify/nucleo.mjs). Os dados ficam na pasta ".local"
   do projeto, separados do site publicado.

   Como usar: dê dois cliques em "ver-site-local.bat" (na pasta do projeto).
   Senha do painel LOCAL: andrea-local   (só vale nesta prévia)
   ========================================================= */
import http from "node:http";
import { readFile, writeFile, mkdir, unlink, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { exec } from "node:child_process";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLICO = path.join(RAIZ, "public");
const DADOS = path.join(RAIZ, ".local");
export const SENHA_LOCAL = process.env.SENHA_LOCAL || "andrea-local";

const TIPOS = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".svg": "image/svg+xml", ".woff": "font/woff", ".woff2": "font/woff2",
  ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".ico": "image/x-icon",
};

/* Armazenamento em arquivos, com a mesma interface do Netlify Blobs */
const nomeSeguro = (k) => String(k).replace(/[^A-Za-z0-9._-]/g, "_");
const store = (nome) => {
  const pasta = path.join(DADOS, nomeSeguro(nome));
  const arq = (k) => path.join(pasta, nomeSeguro(k));
  const ler = async (k) => {
    try {
      const meta = JSON.parse(await readFile(arq(k) + ".meta.json", "utf8"));
      return { data: await readFile(arq(k)), metadata: meta };
    } catch { return null; }
  };
  return {
    async get(k, o = {}) { const v = await ler(k); if (!v) return null; return o.type === "json" ? JSON.parse(v.data.toString("utf8")) : v.data; },
    async getWithMetadata(k) { return ler(k); },
    async set(k, data, o = {}) { await mkdir(pasta, { recursive: true }); await writeFile(arq(k), Buffer.from(data)); await writeFile(arq(k) + ".meta.json", JSON.stringify(o.metadata || {})); },
    async setJSON(k, obj) { await this.set(k, Buffer.from(JSON.stringify(obj))); },
    async delete(k) { await unlink(arq(k)).catch(() => {}); await unlink(arq(k) + ".meta.json").catch(() => {}); },
    async list() {
      const nomes = await readdir(pasta).catch(() => []);
      return { blobs: nomes.filter((n) => !n.endsWith(".meta.json")).map((key) => ({ key })) };
    },
  };
};

export async function iniciar(porta = Number(process.env.PORTA) || 8888) {
  const { criarApi } = await import(pathToFileURL(path.join(RAIZ, "netlify", "nucleo.mjs")).href);
  const api = criarApi({ store, senha: () => SENHA_LOCAL, env: (n) => process.env[n] || "" }); // avisos no celular: só se as variáveis existirem

  const servidor = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (url.pathname.startsWith("/api/")) {
        const partes = [];
        for await (const c of req) partes.push(c);
        const corpo = ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(partes);
        const r = await api(new Request("http://localhost" + req.url, { method: req.method, headers: req.headers, body: corpo }));
        res.writeHead(r.status, Object.fromEntries(r.headers));
        res.end(Buffer.from(await r.arrayBuffer()));
        return;
      }
      let p = decodeURIComponent(url.pathname);
      if (p.endsWith("/")) p += "index.html";
      if (p === "/admin") { res.writeHead(301, { location: "/admin/" }); res.end(); return; }
      const arquivo = path.normalize(path.join(PUBLICO, p));
      if (!arquivo.startsWith(PUBLICO)) { res.writeHead(403); res.end(); return; }
      const dados = await readFile(arquivo);
      res.writeHead(200, { "content-type": TIPOS[path.extname(arquivo).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" });
      res.end(dados);
    } catch {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("Página não encontrada");
    }
  });

  await new Promise((ok, erro) => {
    servidor.once("error", erro);
    servidor.listen(porta, "127.0.0.1", ok); // só o seu computador acessa
  });
  return servidor;
}

/* Executado diretamente (pelo .bat): sobe o servidor e abre o navegador */
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const servidor = await iniciar();
    const porta = servidor.address().port;
    console.log("");
    console.log("  ✦ Prévia local do site da Andréa Balduino");
    console.log("");
    console.log(`  Site:   http://localhost:${porta}`);
    console.log(`  Painel: http://localhost:${porta}/admin`);
    console.log(`  Senha do painel (só nesta prévia): ${SENHA_LOCAL}`);
    console.log("");
    console.log("  Os dados desta prévia ficam na pasta .local e NÃO vão para o site publicado.");
    console.log("  Os contatos do formulário aparecem só no painel local.");
    console.log("");
    console.log("  Para encerrar, feche esta janela.");
    exec(`start "" "http://localhost:${porta}/admin"`);
  } catch (e) {
    if (e.code === "EADDRINUSE") console.log("\n  A porta 8888 já está em uso. A prévia já pode estar aberta em outra janela:\n  http://localhost:8888/admin\n");
    else console.error(e);
  }
}
