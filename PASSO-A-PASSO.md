# Passo a passo: publicar o site da Andréa (GitHub + Netlify)

O site já está no ar em **https://andreabalduino.netlify.app**. Esta versão traz o **painel de administração**, que tem uma pequena parte "no servidor" (Netlify Functions + Netlify Blobs, os dois gratuitos), igual ao site da Geovana. Por isso, agora há uma senha para configurar.

Tempo estimado: **10 minutos**, uma única vez.

---

## PARTE 1: Atualizar os arquivos no GitHub

1. Abra o repositório **andrea-bio** no GitHub e clique em **Add file → Upload files**.
2. No Explorador de Arquivos, abra `C:\Users\Micro\Desktop\Pages\Andréa Bio` e **selecione estes itens**:

   | Enviar ✅ | NÃO enviar ❌ |
   |---|---|
   | pasta `public` | pasta `id_visual` (PDF de 67 MB e fontes originais) |
   | pasta `netlify` **(nova: é o "servidor" do painel)** | pasta `node_modules`, se existir |
   | `netlify.toml` (mudou) | |
   | `package.json` **(novo)** | |
   | `.gitignore` | |
   | `README.md` e `PASSO-A-PASSO.md` (opcional) | |

   > Para selecionar vários itens, segure **Ctrl** e clique em cada um.
   > Se o `.gitignore` não aparecer, vá em **Exibir → Mostrar → Itens ocultos**.

3. Arraste os itens para o GitHub. Arquivos com o mesmo nome são substituídos.
4. Clique em **Commit changes**.

✅ **Confira:** na raiz do repositório devem aparecer `public`, `netlify`, `netlify.toml` e `package.json`. Dentro de `netlify` devem estar `nucleo.mjs` e a pasta `functions` com o `api.mjs`.

> **Opcional:** a fonte antiga `public/assets/fonts/professor.woff` não é mais usada. Se quiser, apague-a no GitHub (abra o arquivo → ícone de lixeira → Commit changes).

O Netlify começa a publicar sozinho. Acompanhe em **Deploys**. No log devem aparecer **"Functions bundling"** e **api**.

---

## PARTE 2: Criar a senha do painel

> A senha **não** fica no código. Ela é guardada no Netlify como uma "variável de ambiente", e só o servidor tem acesso a ela.

1. Escolha uma senha com **pelo menos 12 caracteres**, misturando palavras e números. Não use a mesma do Instagram ou do e-mail.
2. No Netlify, abra o site → **Site configuration** (ou *Project configuration*) → **Environment variables**.
3. Clique em **Add a variable → Add a single variable**:
   - **Key:** `ADMIN_SENHA` (exatamente assim: maiúsculas, com underline, sem acento)
   - **Value:** a senha escolhida
   - **Scopes:** deixe **All scopes**, ou garanta que **Functions** esteja marcado
   - Se aparecer **"Contains secret values"**, marque.
4. Clique em **Create variable**.
5. Vá em **Deploys → Trigger deploy → Deploy site** e espere aparecer **Published**. A senha só passa a valer depois desse novo deploy.

---

## PARTE 3: Testar

1. **API:** abra `https://andreabalduino.netlify.app/api/conteudo`.
   - Se aparecer `null`, está funcionando (ainda não há nada salvo pelo painel).
   - Se aparecer *Page not found*, a pasta `netlify` não foi publicada. Veja "Problemas comuns".
2. **Painel:** abra `https://andreabalduino.netlify.app/admin` e entre com a senha.
3. **Primeiro salvamento:** mude qualquer texto (ex.: o aviso do topo, em *Geral e contatos*) e clique em **Salvar e publicar**. Abra o site e confira.
4. **Formulário:** envie um contato de teste pelo site. Ele deve aparecer na aba **Contatos** do painel.
   > As respostas do formulário chegam **somente no painel**. Não há mais envio por e-mail.

---

## PARTE 4: Avisos no celular quando chegar um contato (opcional, recomendado)

Quando alguém envia o formulário, a Andréa recebe uma mensagem no celular com **o nome, o assunto e o link do painel**. E-mail, telefone e respostas ficam só no painel. Escolha **um** canal, ou configure os dois.

### Opção A: WhatsApp (CallMeBot)
Gratuito e configurado pelo próprio celular da Andréa. É um serviço de terceiros (não é oficial do WhatsApp) e às vezes demora alguns segundos.

1. No celular da Andréa, abra **https://www.callmebot.com/blog/free-api-whatsapp-messages/** e siga a seção *"How to get the API Key"*:
   - salve nos contatos o número do CallMeBot indicado na página;
   - mande para ele, pelo WhatsApp, a mensagem que a página pede (*"I allow callmebot to send me messages"*);
   - em instantes chega a resposta com a **apikey** (um número).
2. No Netlify → **Environment variables**, crie duas variáveis:
   - `WHATSAPP_NUMERO`: o WhatsApp da Andréa com DDD, ex.: `88999998888` (o 55 é adicionado sozinho)
   - `WHATSAPP_APIKEY`: a apikey recebida

### Opção B: Telegram (bot próprio)
Gratuito, oficial e o mais confiável para notificações. Exige ter o Telegram instalado.

1. No Telegram, procure **@BotFather**, mande `/newbot` e escolha um nome (ex.: *Site Andréa*) e um usuário terminado em `bot` (ex.: `andrea_site_bot`). Ele responde com um **token** (algo como `123456:ABC-xyz…`).
2. Abra a conversa com o bot que você criou e toque em **Começar** (ou mande "oi").
3. No navegador, abra `https://api.telegram.org/botSEU_TOKEN/getUpdates`, trocando `SEU_TOKEN` pelo token. Procure `"chat":{"id":` e copie o número que vem depois: é o **chat id**.
4. No Netlify → **Environment variables**, crie:
   - `TELEGRAM_TOKEN`: o token do passo 1
   - `TELEGRAM_CHAT_ID`: o número do passo 3

### Depois de criar as variáveis
1. Vá em **Deploys → Trigger deploy → Deploy site**.
2. No painel, abra a aba **Contatos**. No quadro "Avisos no celular", o canal deve aparecer como **ativo**.
3. Clique em **Enviar aviso de teste** e confira o celular.

> Se o aviso falhar, o contato **não se perde**: ele continua salvo no painel.

---

## No dia a dia

- **Andréa:** entra em `/admin`, edita e clica em **Salvar e publicar**. Não precisa mexer em GitHub nem no Netlify.
- **Trocar a senha:** edite `ADMIN_SENHA` (Parte 2) e faça **Trigger deploy**.
- **Mudanças no código ou no visual (para quem mantém o site):** suba os arquivos alterados no GitHub (**Add file → Upload files**, na mesma pasta) e clique em **Commit changes**. O Netlify publica sozinho em 1 a 2 minutos. O conteúdo do painel **não** é apagado com isso.
- **Para a Andréa guardar:**
  - Site: `https://andreabalduino.netlify.app`
  - Painel: `https://andreabalduino.netlify.app/admin`
  - Senha: a que foi definida na Parte 2

---

## Problemas comuns

| O que aparece | Causa | Solução |
|---|---|---|
| `/api/conteudo` dá *Page not found* | a pasta `netlify` ou o `netlify.toml` não estão na raiz | confira a Parte 1 e faça **Trigger deploy** |
| "A senha do painel ainda não foi configurada" | variável ausente ou sem novo deploy | revise a Parte 2 (nome exato `ADMIN_SENHA`) e faça **Trigger deploy** |
| "Senha incorreta" com a senha certa | espaço extra ou letra trocada no valor | edite a variável, digite de novo e faça **Trigger deploy** |
| Deploy *Failed* | erro no build | abra o deploy, copie as últimas linhas do log e envie para quem mantém o site |
| Alterações do painel não aparecem | cache do navegador | recarregue com **Ctrl + F5** (no celular, feche e abra o link de novo) |
| "Sessão expirada" no painel | o login vale por 12 horas | é só entrar de novo |
| Imagem não envia | arquivo que não é JPG, PNG ou WEBP | salve a imagem como JPG ou PNG e tente de novo |
| Aviso no celular "não configurado" | variáveis com nome errado ou sem novo deploy | confira os nomes exatos (Parte 4) e faça **Trigger deploy** |
| Aviso de teste falha no WhatsApp | apikey errada ou a autorização do CallMeBot expirou | refaça o passo 1 da Opção A e atualize `WHATSAPP_APIKEY` |
| Aviso de teste falha no Telegram | chat id errado ou você não iniciou a conversa com o bot | refaça os passos 2 e 3 da Opção B |
