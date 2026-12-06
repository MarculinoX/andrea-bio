/* =========================================================
   API do site no Netlify: liga o núcleo (../nucleo.mjs) ao Netlify Blobs.
   Variáveis de ambiente (Site configuration → Environment variables):
     ADMIN_SENHA                     senha do painel (obrigatória)
     WHATSAPP_NUMERO, WHATSAPP_APIKEY aviso de novo contato no WhatsApp (CallMeBot) — opcional
     TELEGRAM_TOKEN, TELEGRAM_CHAT_ID aviso de novo contato no Telegram — opcional
   ========================================================= */
import { getStore } from "@netlify/blobs";
import { criarApi } from "../nucleo.mjs";

const env = (nome) => globalThis.Netlify?.env?.get(nome) ?? process.env[nome] ?? "";

const handler = criarApi({
  store: (name) => getStore({ name, consistency: "strong" }),
  senha: () => env("ADMIN_SENHA"),
  env,
});

export default (req) => handler(req);

export const config = { path: "/api/*" };
