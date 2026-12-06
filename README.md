# Landing page — Andréa Balduino | AB Marketing Estratégico

Site em HTML, CSS e JS (sem build) com um **painel de administração** em `/admin` para a Andréa editar textos, imagens e ver os contatos. O painel usa Netlify Functions + Netlify Blobs, mesma base do site da Geovana. Para publicar, siga o `PASSO-A-PASSO.md`.

Para visualizar sem servidor, abra `public/index.html` no navegador: o site mostra o conteúdo padrão. O painel e o salvamento de contatos só funcionam publicados no Netlify.

```
netlify.toml            configuração do Netlify (publica public/ e a API)
package.json            dependência da API (@netlify/blobs)
netlify/nucleo.mjs      lógica da API: conteúdo, login, imagens, contatos
netlify/functions/api.mjs  liga o núcleo ao Netlify Blobs (rota /api/*)
PASSO-A-PASSO.md        como publicar e configurar a senha (ADMIN_SENHA)
public/                 o site em si
  index.html            estrutura; textos editáveis marcados com data-c / data-img
  admin/                painel (index.html, admin.css, admin.js)
  css/style.css         visual: tema escuro + bloco TEMA CLARO
  js/dados.js           CONTEÚDO PADRÃO (vale até o 1º salvamento no painel)
  js/conteudo.js        aplica no site o conteúdo salvo no painel
  js/main.js            CONFIG técnica (Analytics, formulário) + interações
  assets/               imagens, marca, logos de clientes e fontes
  robots.txt, sitemap.xml
id_visual/              arquivos-fonte da identidade (NÃO vai para o GitHub nem para o site)
```

## Publicar (GitHub → Netlify)

Esta pasta está ligada ao repositório **github.com/MarculinoX/andrea-bio** (branch `main`). Cada envio para o GitHub faz o Netlify publicar sozinho, em cerca de 1 minuto.

- **Pelo atalho:** dê dois cliques em **`publicar-site.bat`**, escreva uma descrição curta e confirme. Na primeira vez, abre a janela de login do GitHub: entre com a conta **MarculinoX**.
- **Pelo terminal:** `git add -A`, `git commit -m "descrição"` e `git push`.
- **O que não vai:** `id_visual/`, `.local/` e `node_modules/` nunca são enviados (`.gitignore`).

## Prévia local (antes de publicar)

Dê dois cliques em **`ver-site-local.bat`**. Ele abre o painel em `http://localhost:8888/admin`; o site fica em `http://localhost:8888`. É preciso ter o Node.js instalado.

- **Senha do painel na prévia:** `andrea-local`. Ela só vale no seu computador. No site publicado, a senha é a da variável `ADMIN_SENHA` do Netlify.
- **Dados separados:** o que for editado na prévia fica na pasta `.local` e **não** vai para o site publicado, nem para o GitHub (está no `.gitignore`). Para começar a prévia do zero, apague a pasta `.local`.
- **Formulário:** na prévia, os contatos aparecem só no painel local. Os avisos no celular só funcionam no site publicado.
- **Para encerrar:** feche a janela preta. O servidor (`ferramentas/servidor-local.mjs`) usa a mesma API do Netlify (`netlify/nucleo.mjs`) e só aceita conexões do próprio computador.

## Painel de administração (/admin)

- **Acesso:** `seusite/admin`, com a senha da variável de ambiente `ADMIN_SENHA` no Netlify. O login vale por 12 horas.
- **Abas**, na ordem da página:
  - Geral e contatos (aviso do topo, e-mail, WhatsApp, redes);
  - Início;
  - Faixas coloridas;
  - Pra quem;
  - Sobre mim (parágrafos, polaroids, selos, manifesto);
  - Serviços;
  - Palestras;
  - Parcerias;
  - Portfólio (cases com até 2 imagens e resultados);
  - Logos de clientes;
  - Contato (inclui a mensagem de agradecimento);
  - Formulário (faixas de investimento e opções);
  - **Contatos**.
- **Como edita:**
  - As alterações ficam pendentes até **Salvar e publicar**. Uma barra avisa quando há algo não publicado.
  - Cada aba tem "Restaurar textos originais".
  - Formatação nos textos: `**negrito**`, `==grifo colorido==`, `*itálico colorido*`, `__sublinhado ondulado__`.
- **Imagens:** JPG, PNG ou WEBP. Fotos grandes são reduzidas no próprio navegador antes do envio (máx. 1800 px; logos, 900 px). Imagens que deixam de ser usadas são apagadas ao salvar.
- **Contatos (quadro kanban):**
  - **Etapas:** os contatos ficam em colunas, que por padrão são Não lido, Lido, Respondido, Fechado e Sem retorno.
    - É possível renomear (clique no título), trocar a cor, mover para os lados, criar e excluir etapas.
    - A primeira coluna é a "entrada": os contatos novos chegam nela, e o número no menu conta os contatos que estão lá.
    - As etapas ficam salvas no servidor, não no conteúdo público do site.
  - **Arrastar:** no computador, arraste o card inteiro; no celular, use a alça ⠿.
  - **Ficha (ao clicar no card):** todas as respostas, botões de etapa, "Responder no Gmail", WhatsApp, copiar e apagar, mais **Anotações** privadas que salvam sozinhas.
  - **No topo:** resumo (novos, nesta semana, total), busca por nome, e-mail ou empresa, e filtro por tipo.
  - **Baixar planilha (CSV):** inclui a etapa e as anotações.
- **Segurança:** a senha fica só no Netlify. A sessão é um token assinado com validade. O site sempre escapa o texto vindo do painel e só aceita imagens do próprio site, do painel ou https. O `/admin` não é indexado.

## Caminhos de conversão (conforme o briefing)

| Seção | Destino |
|---|---|
| Sobre, Serviços, Palestras, Portfólio | Formulário da página (preenche origem e tipo de interesse automaticamente) |
| Publicidade e parcerias | `mailto:` com o assunto "Proposta de publicidade e parceria — Andréa Balduino" |
| Contato | Formulário + e-mail + redes + **WhatsApp (só aqui, sem botão flutuante)** |

## Pendências: onde preencher

1. **WhatsApp, redes e e-mail:** no painel, aba *Geral e contatos*. O WhatsApp aceita só o número com DDD, e o 55 é adicionado automaticamente. Sem número, o botão não aparece.
2. **Google Analytics 4:** em `public/js/main.js`, `CONFIG.gaId`. Os eventos já configurados são `cta_click`, `form_step_2`, `generate_lead`, `contact_email`, `contact_partnership_email`, `contact_whatsapp`, `theme_toggle`, `motion_toggle` e `back_to_top`.
3. **Search Console:** descomente a `<meta name="google-site-verification">` no `index.html` e cole o código. Depois, envie o `sitemap.xml`.
4. **Endereço:** o site está configurado para `https://andreabalduino.netlify.app/`. Com domínio próprio, troque esse endereço em canonical, og:url, og:image, JSON-LD, robots.txt e sitemap.xml.
5. **Fotos, imagens do portfólio e logos:** pelo painel. A foto do topo e a primeira polaroid ainda são recortes da apresentação da identidade.
6. **Imagem de compartilhamento:** `public/assets/img/og-image.jpg` (1200×630). Hoje é o slide final da apresentação.
7. **Depoimentos:** há um bloco comentado ("client love") no `index.html`. Só ative com depoimentos reais.

## Tipografia

- **Gelica** (principal): títulos.
- **Poppins** (secundária): textos. As frases de apoio ("oi, eu sou a", "como posso ajudar"…) usam **Poppins Medium Italic** (`.script`), no lugar da antiga Professor, que foi removida.
- **Licença:** os arquivos da Gelica vieram de "fonnts.com". A Gelica é uma fonte comercial (Latinotype), e publicar no site exige **licença de webfont**. Confirme a licença com a designer da identidade. A Poppins é livre (OFL).

## Formulário (2 etapas)

- **Etapa 1, sobre você:** nome, e-mail, WhatsApp, @, o que procura e por onde conheceu.
- **Etapa 2:** muda conforme o interesse.
  - **Serviços e projetos:** empresa, nicho, produtos, propósito, objetivos, dor do público, ticket médio, quando quer começar, serviços de interesse e **faixa de investimento mensal**.
  - **Palestras e minicursos:** evento, formato, tema, data e cidade, público, modalidade e **faixa de cachê**.
  - **Outros assuntos:** só a mensagem.
- **Opções editáveis no painel:** faixas de investimento, prazos, "como conheceu", e também temas, formatos e serviços, que vêm das próprias seções do site.
- **Envio:** as respostas são recebidas **somente no painel** (aba Contatos). Não há envio por e-mail.
- **Aviso no celular:** a cada contato novo, o servidor manda uma mensagem curta com o nome, o assunto e o link do painel, por WhatsApp (CallMeBot) e/ou Telegram. Os canais são ativados por variáveis de ambiente no Netlify: `WHATSAPP_NUMERO` + `WHATSAPP_APIKEY` e/ou `TELEGRAM_TOKEN` + `TELEGRAM_CHAT_ID` (ver Parte 4 do `PASSO-A-PASSO.md`). Se o aviso falhar, o contato continua salvo. No painel, a aba Contatos mostra quais avisos estão ativos e tem um botão de teste.
- **Anti-spam e LGPD:** campo invisível anti-robô, bloqueio de envios em menos de 3 segundos e consentimento LGPD obrigatório, com política de privacidade em modal.
- **Agradecimento:** mensagem editável no painel, com prazo de retorno diferente para projetos e eventos.

## Publicação

Netlify, ligado ao repositório do GitHub. Ver `PASSO-A-PASSO.md`. A senha do painel fica na variável de ambiente `ADMIN_SENHA`.

## Temas claro e escuro

- O botão de sol/lua no topo alterna os temas, e a escolha fica salva no navegador da pessoa. O padrão é o **escuro**.
- Também dá para abrir o site já num tema pelo link: `?tema=claro` ou `?tema=escuro`.
- As regras do tema claro ficam no bloco `TEMA CLARO`, no fim do `css/style.css`.

## Movimento

- **Fitas cruzadas:** andam conforme a rolagem, em sentidos opostos, e invertem quando a pessoa sobe a página. O conteúdo é repetido automaticamente para cobrir qualquer largura ou nível de zoom. A velocidade fica em `CONFIG.tapeSpeed`.
- **Faixas em loop:** a de logos (da esquerda para a direita, pausa ao passar o mouse), a de "vamos conversar?" no rodapé e a palavra gigante de Serviços usam a classe `.loop`. O conteúdo se repete até cobrir qualquer largura. A velocidade de cada uma fica no atributo `data-speed`, em px por segundo.
- **Outros efeitos:**
  - títulos que entram palavra por palavra;
  - parallax nos stickers (`data-parallax`);
  - cards de serviço e foto do topo que inclinam com o mouse;
  - selos com texto girando;
  - borda animada no manifesto;
  - barra de progresso da leitura.
- **As animações rodam sempre**, mesmo com "reduzir movimento" ativado no Windows/macOS ou com a rolagem suave desligada no navegador.
  - A rolagem animada (botão voltar ao topo, links do menu e CTAs, carrossel) é feita pelo script no fim do `public/index.html`, quadro a quadro, sem depender do navegador. Esse script também disponibiliza `window.abScroll`.
  - Se a pessoa rolar, tocar a tela ou usar o teclado durante uma rolagem animada, a animação para.
- **Botão de animações** (ícone de brilho ✦, ao lado do sol/lua): o visitante pode desligar todas as animações. A escolha fica salva no navegador dela. Desligado, o ícone vira "pausa" rosa e:
  - loops, entradas, fitas, parallax, inclinação 3D e efeito de clique param;
  - todo o conteúdo aparece direto;
  - links e "voltar ao topo" levam ao destino sem rolagem animada.

  Também dá para abrir o site assim pelo link: `?animacoes=off` (ou `?animacoes=on`).
