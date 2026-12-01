# Landing page — Andréa Balduino | AB Marketing Estratégico

Site estático (HTML, CSS e JS, sem build). Para visualizar, abra o `public/index.html` no navegador. Para publicar, siga o `PASSO-A-PASSO.md`.

```
netlify.toml        configuração do Netlify (publica a pasta public)
PASSO-A-PASSO.md    como publicar (GitHub + Netlify), igual ao site da Geovana
public/             o site em si (é só isto que vai para a internet)
  index.html        estrutura e textos das seções
  css/style.css     visual: tema escuro + bloco TEMA CLARO no fim
  js/main.js        CONFIG (WhatsApp, redes, Analytics, formulário) + interações
  assets/img/       fotos, favicon e imagem de compartilhamento
  assets/brand/     logos e stickers da identidade
  assets/logos/     logos das clientes (originais) e web/ (versões reduzidas)
  assets/fonts/     Gelica, Poppins e Professor em WOFF
  robots.txt, sitemap.xml
id_visual/          arquivos-fonte da identidade (NÃO vai para o GitHub nem para o site)
```

## Caminhos de conversão (conforme o briefing)

| Seção | Destino |
|---|---|
| Sobre, Serviços, Palestras, Portfólio | Formulário da página (preenche origem e tipo de interesse automaticamente) |
| Publicidade e parcerias | `mailto:` com o assunto "Proposta de publicidade e parceria — Andréa Balduino" |
| Contato | Formulário + e-mail + redes + **WhatsApp (só aqui, sem botão flutuante)** |

## Pendências: onde preencher

1. **WhatsApp**: em `js/main.js`, `CONFIG.whatsapp` (só dígitos, com 55 + DDD). Enquanto estiver vazio, o botão não aparece.
2. **Redes sociais**: em `CONFIG.social`. Links vazios não aparecem.
3. **Google Analytics 4**: em `CONFIG.gaId`. Os eventos já configurados são `cta_click`, `generate_lead`, `contact_email`, `contact_partnership_email` e `contact_whatsapp`.
4. **Search Console**: descomente a `<meta name="google-site-verification">` no `index.html` e cole o código. Depois, envie o `sitemap.xml`.
5. **Endereço**: o site está configurado para `https://andreabalduino.netlify.app/`. Se mudar o nome no Netlify ou usar um domínio próprio, troque esse endereço (canonical, og:url, og:image, JSON-LD, robots.txt, sitemap.xml) pelo domínio final.
6. **Fotos**: `andrea-provisoria.webp` (hero) e `andrea-polaroid.webp` (Sobre) são recortes da apresentação da identidade. Troque pelas fotos profissionais com o mesmo nome, ou ajuste o `src`. As polaroids "bastidores" e "no palco" são placeholders: troque o `<div class="ph ...">` por um `<img>`. Use WebP com até ~200 KB.
7. **Imagem de compartilhamento**: `assets/img/og-image.jpg` (1200×630). Hoje é o slide final da apresentação.
8. **Logos de clientes**: coloque o PNG (fundo transparente) em `assets/logos/`, gere uma versão com 180 px de altura em `assets/logos/web/` e adicione um `<li>` em `.clients-set` no `index.html`. Na faixa, elas aparecem em branco e ganham a cor original ao passar o mouse.
   **Portfólio**: é um carrossel. Para adicionar um projeto, duplique um `<article class="case">`. Há um bloco comentado para resultados/métricas (`.stats`) e outro para a seção de depoimentos ("client love"). Só ative com depoimentos e números reais.
9. **Identidade visual**: a paleta oficial fica nas variáveis do topo do `css/style.css`. Os cards de Serviços usam tons claros do laranja e do rosa para garantir a leitura do texto.

## Tipografia

- **Gelica** (principal): títulos. **Poppins** (secundária): textos. **Professor** (apoio): frases manuscritas.
- **A Professor só tem letras e números.** Acentos, vírgulas, parênteses e "&" ficam em branco. Use a classe `.script` só em frases sem acento e sem pontuação (ex.: "como posso ajudar", "bora conversar").
- **Licença:** os arquivos da Gelica vieram de "fonnts.com". A Gelica é uma fonte comercial (Latinotype), e publicar no site exige **licença de webfont**. Confirme a licença com a designer da identidade antes de publicar. A Poppins é livre (OFL).

## Formulário

- Envio via **FormSubmit** (gratuito, sem backend), direto para andreabalduino.mkt@gmail.com.
  **No primeiro envio chega um e-mail de ativação. É preciso clicar em "Activate".** Só depois disso as mensagens passam a ser entregues.
- Anti-spam: campo honeypot invisível e bloqueio de envios feitos em menos de 3 segundos.
- Validação no navegador, mensagem de confirmação e consentimento LGPD obrigatório, com política de privacidade em modal.
- Campos: nome, e-mail, WhatsApp (opcional), empresa (opcional), @ (opcional), tipo de interesse, como conheceu (opcional), mensagem e consentimento. O campo oculto `origem` registra de qual seção veio o clique.
- Para trocar de serviço (Formspree, Web3Forms, backend próprio), altere `CONFIG.formEndpoint`.

## Publicação

Funciona em qualquer hospedagem estática com HTTPS gratuito: **Netlify, Vercel, Cloudflare Pages ou GitHub Pages**. Basta enviar a pasta e apontar o domínio. O SSL é automático.

## Temas claro e escuro

- O botão de sol/lua no topo alterna os temas, e a escolha fica salva no navegador da pessoa. O padrão é o **escuro**.
- Também dá para abrir o site já num tema pelo link: `?tema=claro` ou `?tema=escuro`.
- As regras do tema claro ficam no bloco `TEMA CLARO`, no fim do `css/style.css`.

## Portfólio: imagens dos projetos

Cada case tem um espaço tracejado escrito "imagem do projeto". Para preencher:

1. Salve as imagens em `assets/img/portfolio/` (WebP, proporção 4:5, até ~200 KB).
2. No `index.html`, troque `<div class="shot-ph">…</div>` dentro de `.shot-main` por `<img src="assets/img/portfolio/arquivo.webp" alt="descrição">`.
3. A carta de trás (`.shot-back`) pode receber uma segunda imagem do mesmo jeito.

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
