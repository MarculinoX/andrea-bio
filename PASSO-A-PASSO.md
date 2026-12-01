# Passo a passo: publicar o site da Andréa (GitHub + Netlify)

É o mesmo processo usado no site da Geovana, só que mais simples: este site **não tem painel nem backend**, então não há senha nem variável de ambiente para configurar.

Tempo estimado: **10 a 15 minutos**, uma única vez.

**Você vai precisar de:**
- O navegador Chrome ou Edge (eles permitem arrastar pastas inteiras).
- A conta do GitHub e a conta do Netlify (as mesmas usadas no site da Geovana servem).
- Esta pasta aberta no Explorador de Arquivos: `C:\Users\Micro\Desktop\Pages\Andréa Bio`

---

## PARTE 1: Criar o repositório no GitHub

### 1.1 Criar o repositório
1. Acesse **https://github.com/new**, já logado.
2. Preencha:
   - **Repository name:** `andrea-bio`
   - Marque **Private**. O código fica oculto, mas o site continua público normalmente.
   - **Não** marque "Add a README", ".gitignore" nem "license". O repositório precisa começar vazio.
3. Clique em **Create repository**.

### 1.2 Enviar os arquivos
1. Na página que abriu, clique no link **"uploading an existing file"**.
2. No Explorador de Arquivos, abra `C:\Users\Micro\Desktop\Pages\Andréa Bio` e **selecione apenas estes itens**:

   | Enviar ✅ | NÃO enviar ❌ |
   |---|---|
   | pasta `public` | pasta `id_visual` (PDF de 67 MB e fontes originais) |
   | `netlify.toml` | |
   | `.gitignore` | |
   | `README.md` e `PASSO-A-PASSO.md` (opcional) | |

   > Para selecionar vários itens, segure **Ctrl** e clique em cada um.
   > Se o `.gitignore` não aparecer, vá em **Exibir → Mostrar → Itens ocultos**.

3. **Arraste** os itens selecionados para a área *"Drag files here…"* do GitHub.
4. Espere a lista carregar. Confira se aparecem caminhos como `public/index.html`, `public/css/style.css` e `public/assets/fonts/gelica-regular.woff`.
5. Clique no botão verde **Commit changes**.

✅ **Confira:** na página do repositório devem aparecer a pasta `public` e o arquivo `netlify.toml`, **na raiz**.
⚠️ Se aparecer `Andréa Bio/netlify.toml`, você arrastou a pasta-mãe. Apague o repositório (Settings → Delete) e refaça o passo 1.2 selecionando os itens **de dentro** da pasta.

---

## PARTE 2: Criar o site no Netlify

1. Acesse **https://app.netlify.com**.
2. Clique em **Add new site → Import an existing project → GitHub**.
3. Se pedir autorização, clique em **Authorize Netlify**. Se perguntar quais repositórios liberar, escolha **Only select repositories**, selecione `andrea-bio` (pode manter o da Geovana marcado) e clique em **Save**.
4. Clique no repositório **andrea-bio**.
5. Na tela de configurações, **deixe como está**. O `netlify.toml` já informa tudo:
   - Branch to deploy: `main`
   - Build command: *(vazio)*
   - Publish directory: `public`
6. Clique em **Deploy**.

### 2.1 Escolher o endereço
1. Depois do primeiro deploy, vá em **Site configuration → Change site name**.
2. Digite **`andreabalduino`** e salve. O site fica em **https://andreabalduino.netlify.app**.
   > Se esse nome já estiver em uso, escolha outro (ex.: `andrea-balduino`) e me avise: o endereço aparece no código em 6 lugares (`public/index.html`, `public/robots.txt` e `public/sitemap.xml`), e eles precisam ser atualizados para o compartilhamento em redes sociais funcionar direito.

### 2.2 Acompanhar a publicação
Em **Deploys**, o deploy aparece como *Building* e depois *Published*. Leva menos de 1 minuto.

---

## PARTE 3: Ativar o formulário de contato (uma vez)

O formulário usa o **FormSubmit**, que entrega as mensagens em andreabalduino.mkt@gmail.com.

1. Abra o site publicado e envie uma mensagem de teste pelo formulário.
2. Chega um e-mail do FormSubmit em **andreabalduino.mkt@gmail.com** pedindo confirmação. Clique em **Activate Form**.
   > Confira a caixa de spam e a aba "Promoções" do Gmail.
3. Envie outra mensagem de teste. Agora ela deve chegar normalmente.

---

## PARTE 4: Testar

1. **Computador:** abra `https://andreabalduino.netlify.app`.
   - O botão de sol/lua troca o tema.
   - As fitas coloridas andam conforme a rolagem.
   - O botão amarelo de "voltar ao topo" aparece depois de rolar um pouco.
2. **Celular:** abra o menu (☰) e confira se ele ocupa a tela inteira.
3. **Parcerias:** o botão "Vamos conversar sobre uma parceria" abre o e-mail com o assunto já preenchido.
4. **Compartilhamento:** cole o link no WhatsApp. Deve aparecer a prévia com a imagem da Andréa.

---

## No dia a dia (atualizações)

- **Mudanças no site:** no GitHub, abra a pasta correspondente (ex.: `public/js`), clique em **Add file → Upload files**, arraste o arquivo alterado e clique em **Commit changes**. O Netlify publica sozinho em cerca de 1 minuto.
- **Antes de publicar de vez, preencha** (ver `README.md`):
  - número de WhatsApp, links das redes e ID do Google Analytics, em `public/js/main.js` → `CONFIG`;
  - fotos profissionais e imagens dos projetos do portfólio.
- **Domínio próprio (opcional):** em **Domain management → Add a domain**. O Netlify ensina a apontar o domínio e ativa o HTTPS sozinho.

---

## Problemas comuns

| O que aparece | Causa | Solução |
|---|---|---|
| *Page not found* na página inicial | o `netlify.toml` não está na raiz | refaça o passo 1.2 selecionando os itens de dentro da pasta |
| Site sem estilo (texto puro) | a pasta `css` ficou fora de `public` | confira no GitHub se o caminho é `public/css/style.css` |
| Formulário diz que não foi possível enviar | FormSubmit ainda não ativado | faça a Parte 3 |
| Mudança não aparece | cache do navegador | recarregue com **Ctrl + F5** (no celular, feche e abra o link de novo) |
