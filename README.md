# NEW SOFA CLEAN — Site + Sistema de Agendamento

Site institucional e sistema de agendamento para a **NEW SOFA CLEAN** — lavagem profissional de sofás e estofados em domicílio.

- 100% estático: **HTML + CSS + JavaScript puros**, sem instalação, sem build e sem servidor.
- Funciona offline: fontes, imagens, vídeos e scripts ficam todos na própria pasta.
- Responsivo (celular, tablet e computador), acessível e com as fotos e vídeos reais da empresa.
- O cliente monta o pedido em 3 passos, vê o valor estimado na hora e envia o resumo pelo WhatsApp.
- Inclui painel local de agendamentos (`admin.html`) com filtros, busca, status e exportação em CSV.

> ℹ️ **Conteúdo real já aplicado:** contato (WhatsApp (19) 98161-0430, e-mail, Instagram), região (Americana, Sumaré, Nova Odessa e Campinas), horários (8h e 13h30), textos oficiais de premiação, especialidades e entrega, estatísticas com fatos reais, história da empresa (desde abril de 2015, sede em Nova Odessa) e depoimentos reais publicados no site oficial. O único item ainda marcado como exemplo é o texto de **formas de pagamento** — veja a seção [1.2](#12-conteúdo-que-fica-direto-no-indexhtml).

---

## Como abrir

Não precisa instalar nada nem usar terminal — basta dar dois cliques nos arquivos:

| Arquivo | O que é |
|---|---|
| `index.html` | O site (página inicial + sistema de agendamento) |
| `admin.html` | O painel de agendamentos (uso interno) |

Também funciona em qualquer navegador moderno (Edge, Chrome, Firefox, Safari) digitando o caminho do arquivo ou, depois de publicado, acessando o endereço do site.

A internet só é usada para três coisas:

1. abrir o WhatsApp (`wa.me`) ao enviar o resumo;
2. buscar o endereço automaticamente pelo CEP (API gratuita ViaCEP);
3. abrir o link do Instagram, se configurado.

Se a busca de CEP falhar (sem internet, CEP inexistente etc.), o cliente consegue preencher o endereço manualmente — o agendamento não trava.

---

## Estrutura de arquivos

```
Projeto Padrão/
├── index.html              Site completo (conteúdo, seções, sprite de ícones SVG)
├── admin.html              Painel de agendamentos
├── README.md               Este arquivo
├── css/
│   └── styles.css          Estilos do site e do painel (variáveis de cor no topo)
├── js/
│   ├── config.js           ⭐ Configuração central: WhatsApp, preços, serviços, horários
│   ├── main.js             Interações do site (menu, abas de especialidades, FAQ, galeria, lightbox, sliders...)
│   ├── booking.js          Lógica do agendamento (3 passos, cálculo, CEP, localStorage)
│   └── admin.js            Lógica do painel de agendamentos
└── assets/
    ├── fonts/              Fontes Sora e Inter (hospedadas localmente)
    ├── images/             9 fotos reais, logotipo oficial (versões colorida e branca) e favicon
    └── videos/             3 vídeos curtos (.mp4) com pôster
```

Para publicar, envie **a pasta inteira** (incluindo `assets/`, `css/` e `js/`) mantendo a mesma estrutura.

---

## 1. Personalize antes de publicar

### 1.1 Dados da empresa e serviços — `js/config.js`

Quase tudo que é "regra de negócio" está em `js/config.js`. Abra o arquivo em qualquer editor de texto (Notepad, VS Code etc.), altere os valores e salve:

| Campo | Para que serve | Valor atual |
|---|---|---|
| `whatsapp` | **Número que recebe os agendamentos.** Formato: `55` + DDD + número, só dígitos | `5519981610430` (real) |
| `whatsappDisplay` | Como o número aparece escrito na tela | `(19) 98161-0430` (real) |
| `email` | E-mail exibido no contato e no rodapé | `newsofaclean@hotmail.com` (real) |
| `instagram` | @ do Instagram (o link é montado automaticamente) | `@lavanderia_newsofaclean` (real) |
| `hours` | Texto do horário de atendimento exibido no site | `Segunda a sábado, em dois períodos: 8h e 13h30` |
| `serviceRegion` | Texto da região de atendimento | `Atendimento em domicílio em Americana, Sumaré, Nova Odessa e Campinas` |
| `comboMinItems` | A partir de quantos itens vale o desconto de combo | `2` |
| `comboDiscount` | Percentual do desconto de combo | `0.10` (= 10%) |
| `timeSlots` | Horários oferecidos no agendamento (dois períodos por dia) | `08:00, 13:30` |
| `services` | Lista de serviços: `id`, `name`, `desc`, `price`, `icon`, `tag` | 9 serviços com preços "a partir de" |

> Os dados de contato, região e horários acima são os **reais da empresa** e já estão aplicados no site. Se algum mudar, basta editar aqui.

**Exemplo — trocar o WhatsApp (caso mude no futuro):**

```js
whatsapp: "5519981610430",
whatsappDisplay: "(19) 98161-0430",
```

**Exemplo — mudar o preço de um serviço** (o valor é "a partir de", em reais, sem símbolo):

```js
{
  id: "sofa3",
  name: "Sofá 3 lugares",
  desc: "Lavagem profunda com pré-tratamento de manchas e extração de sujeira.",
  price: 250,          // <- altere aqui
  icon: "sofa",        // ícones disponíveis: sofa, armchair, bed, chair, rug, car
  tag: "Mais pedido"   // selo opcional; deixe "" para nenhum
}
```

Os cards da seção "Nossos serviços", a lista de escolha do agendamento, o cálculo do valor e a lista do rodapé são todos gerados a partir de `services` — não é preciso editar o HTML.

**Exemplo — mudar os horários disponíveis:**

```js
timeSlots: ["08:00", "10:00", "13:00", "15:00", "17:00"],
```

> Observação: os horários são a grade de opções; a duração real de cada atendimento é confirmada com o cliente pelo WhatsApp. O texto `hours` é apenas informativo na tela.

### 1.2 Conteúdo que fica direto no `index.html`

Estes itens **não** vêm do `config.js` — se quiser, edite no `index.html` (use a busca do editor, `Ctrl+F`, pelo trecho indicado):

| Item | Onde está | O que fazer |
|---|---|---|
| **Logotipo oficial** | cabeçalho e rodapé do `index.html`, topo do `admin.html`, favicon e `assets/images/logo-new-sofa-clean*.png` | É a mesma marca do site atual da empresa (versão branca sobre fundo escuro e colorida sobre fundo claro). Para trocar, substitua os arquivos mantendo os nomes. |
| **Premiação 2019 e 2020** | seção `#premiacao`, card do hero (`.float-card--award`) e bloco `award` do JSON-LD | Texto oficial da empresa já aplicado. Se a premiação mudar, atualize os anos, as cidades e o texto aqui e no rodapé. |
| **Especialidades** (Estofados, Colchões e box, Couro, Tapetes, Tapetes persas) | seção `#especialidades` (`.spec-tabs` + `.spec-panel`) e bloco `.delivery-band` | Textos oficiais já aplicados. Para editar uma aba, procure o `data-spec-panel` correspondente. Os números dos cards coloridos (100%, 15 cm, 3, 95%, 0 gotas) resumem os textos oficiais. |
| **Estatísticas** `2019–2020`, `15 cm`, `ANVISA`, `0 gotas` | seção `#diferenciais` (bloco `.stats-row`) | Substituíram os valores de exemplo por fatos reais dos textos oficiais. Para trocar, edite os `<strong>` e `<span>` do bloco (o `15` tem contador animado via `data-counter`). |
| **Selo do topo** `Premiada em 2019 e 2020` | card flutuante `.float-card--award` (hero) | Derivado da premiação oficial. |
| **História da empresa** (desde abril de 2015, sede em Nova Odessa) | seção `#sobre` e bloco `address` / `foundingDate` do JSON-LD | Vieram do site oficial da empresa. Confirme o endereço antes de publicar e atualize se mudar. |
| **Depoimentos** (Amanda, Magda, Aline, Márcia, Renato, Bruna) | seção `#depoimentos` | São avaliações reais publicadas no site oficial da empresa (texto revisado apenas na ortografia). Ideal confirmar com o cliente que podem continuar publicadas. |
| **Formas de pagamento** (`Pix, dinheiro e cartões...`) | pergunta 8 do FAQ, JSON-LD `FAQPage` e lista do rodapé | **Único texto ainda não confirmado**: ajuste se a empresa não aceitar alguma forma (ou acrescente outras). |
| **Perguntas frequentes** (11 perguntas) | seção `#faq` e bloco `FAQPage` do JSON-LD | As respostas seguem os textos oficiais. Ao alterar uma pergunta, atualize também o JSON-LD para manter o Google alinhado. |
| **Textos institucionais** (hero, "Como funciona", "Por que escolher") | ao longo do `index.html` | Revise tom, prazos e promessas. |
| **Número de itens da galeria / vídeos** | seções `#resultados`, "Registros reais" e "Vídeos" | As mídias estão em `assets/images` e `assets/videos`; para trocar, substitua os arquivos mantendo os nomes (ou atualize os caminhos no HTML). |

> O campo `paymentMethods` existe em `js/config.js` apenas como referência — não é usado para renderizar os textos do site.

---

## 2. Como funciona o agendamento

O fluxo fica na seção **"Agendar"** (`#agendar`) do `index.html` e é controlado por `js/booking.js`:

**Passo 1 — Serviços**
- Lista os serviços do `config.js` com botões de `− / +` para escolher quantidades.
- Mostra em tempo real: subtotal, desconto de combo (**10% a partir de 2 itens**, configurável) e total estimado.
- Os cards de serviço da página têm o botão "Agendar" que já pré-seleciona o serviço e leva ao formulário.

**Passo 2 — Data, horário e endereço**
- Data mínima = hoje; máxima = hoje + 120 dias (ajustável em `js/booking.js`, procure por `120`).
- **Domingos não têm horários** (empresa fechada) — regra `isSunday` em `js/booking.js`.
- Horários já ocupados por outro agendamento **feito neste mesmo navegador** aparecem desabilitados (a checagem é local; veja a limitação na seção 3).
- Endereço com máscara de CEP e preenchimento automático via **ViaCEP** (rua, bairro, cidade, UF). O cliente só completa número e complemento.

**Passo 3 — Seus dados**
- Nome, WhatsApp e e-mail (opcional), com validação e máscara de telefone.
- Observações (ex.: tipo de mancha, retrátil etc.), aceite de contato e resumo do pedido.

**Ao confirmar**
1. O pedido é salvo no **`localStorage`** do navegador, na chave `nsc_bookings_v1`, com status inicial **`pendente`** e um protocolo no formato `NSC-AAAAMMDD-XXXX` (ex.: `NSC-20261229-A1B2`).
2. A tela de sucesso mostra o protocolo, o resumo e um botão **"Enviar resumo pelo WhatsApp"**, que abre uma conversa em `https://wa.me/<seu-numero>?text=...` com todas as informações do pedido já formatadas (cliente, itens, data, horário, endereço, total estimado, protocolo).
3. **O WhatsApp é o canal oficial de confirmação**: o site não envia mensagens sozinho — ele abre o WhatsApp com o texto pronto e o cliente só precisa tocar em "enviar".

**Meus agendamentos** (botão na seção de agendamento)
- Lista os agendamentos salvos neste navegador, com status, protocolo e resumo.
- Permite reenviar o resumo pelo WhatsApp, cancelar (o horário é liberado) e excluir do histórico (apenas cancelados ou concluídos).

**Regras e limites (importante entender)**
- Tudo é salvo **apenas no navegador do cliente** (`localStorage`). Se ele trocar de celular, limpar os dados do navegador ou usar outro navegador, o histórico local não aparece.
- Por isso o pedido **sempre** deve ser enviado pelo WhatsApp — é o comprovante que chega para a empresa.
- O bloqueio de horário é local: dois clientes diferentes conseguem escolher o mesmo horário no site; a equipe resolve isso na confirmação pelo WhatsApp.
- Para uma agenda compartilhada de verdade entre vários dispositivos, é necessário um backend/banco de dados (veja a seção 4).

---

## 3. Painel de agendamentos — `admin.html`

Abra `admin.html` no mesmo navegador/computador em que os agendamentos foram feitos. O painel lê a mesma chave `nsc_bookings_v1` do `localStorage`.

O que ele oferece:

- **Indicadores:** total de pedidos, aguardando confirmação, concluídos e valor estimado dos pedidos ativos (cancelados não entram na soma).
- **Filtros por status** com contagem: Todos, Pendentes, Confirmados, Concluídos, Cancelados.
- **Busca** por nome, telefone (com ou sem máscara), protocolo, e-mail, bairro, rua, cidade, serviços ou observações — ignora acentos (buscar "niteroi" encontra "Niterói").
- **Alterar status** de cada pedido direto na tabela: Pendente → Confirmado → Concluído (ou Cancelado). A mudança fica salva na hora.
- **WhatsApp do cliente:** botão que abre uma conversa com o número informado, já com uma mensagem de apresentação e o resumo do agendamento.
- **Excluir** um agendamento (com confirmação).
- **Exportar CSV** dos pedidos visíveis (respeita filtro e busca): separador `;`, com BOM UTF-8 (abre direto no Excel em português), arquivo `new-sofa-clean-agendamentos-AAAA-MM-DD.csv`. Colunas: Protocolo, Criado em, Status, Cliente, WhatsApp, E-mail, Serviços, Subtotal, Desconto, Total estimado, Data, Horário, CEP, Rua, Número, Complemento, Bairro, Cidade, UF, Observações.
- **Atualizar** recarrega os dados e sincroniza se outra aba alterar os agendamentos.
- **Novo agendamento** leva ao site; **Ver site** também.

### Limitação importante do painel

O `admin.html` é um **painel local**:

- Mostra somente os agendamentos feitos **naquele navegador/computador**. Um pedido feito no celular de um cliente não aparece sozinho no seu computador.
- Não tem login/senha — qualquer pessoa com acesso ao seu navegador consegue abrir. Se for publicar o site, não divulgue o endereço do painel; ele não expõe dados de terceiros porque os dados não estão no servidor.
- **Fluxo recomendado hoje:** o cliente envia o resumo pelo WhatsApp → você confirma → se quiser, registra o status no painel do seu computador para controle próprio e exporta o CSV para planilha.
- **Para gestão online compartilhada** (vários celulares/computadores, cliente vendo status, notificações automáticas) será necessário conectar um backend/banco de dados — por exemplo Supabase, Firebase ou Google Sheets + Apps Script. A estrutura dos pedidos já está pronta no objeto salvo (`items`, `customer`, `address`, `date`, `slot`, `total`, `status`, `protocol`...), o que facilita essa evolução.

---

## 4. Como testar

### Teste rápido do site

1. Abra `index.html` e confira: menu, seção "Premiação", "Especialidades" (clique nas 5 abas — Estofados, Colchões e box, Couro, Tapetes e Tapetes persas — e teste também com as setas do teclado), faixa de "Retirada e entrega", "Antes e depois" (arraste o divisor), galeria com filtros e lightbox, vídeos, "Sobre", FAQ (11 perguntas) e depoimentos.
2. Vá em **Agendar** e monte um pedido com 2 itens diferentes — veja o desconto de 10% aparecer no resumo.
3. Escolha uma data (menos domingo), um dos horários (**08:00** ou **13:30**), preencha um CEP da região (ex.: `13010-000`, Campinas) e veja o endereço ser preenchido sozinho; complete número e dados pessoais.
4. Clique em **Confirmar agendamento** → tela de sucesso com protocolo → botão do WhatsApp abre a conversa com o resumo no número **(19) 98161-0430**.
5. Abra **Meus agendamentos** → o pedido aparece como "Pendente"; teste reenviar, cancelar e excluir.
6. Abra `admin.html` → o pedido aparece na lista; teste filtros, busca, mudar status, exportar CSV e excluir.

### Teste em celular

- Publique (seção 5) e abra no celular, ou use o modo dispositivo do navegador (F12 → ícone de celular).
- Verifique o menu hambúrguer, o formulário em 3 passos e o botão flutuante do WhatsApp.

### Observação sobre horários

- Para testar o bloqueio de horário, faça dois agendamentos no mesmo navegador com a mesma data e horário: na segunda vez, o horário já aparece desabilitado. Em outro navegador ele apareceria disponível (limite local, explicado acima).
- Domingos ficam sem horários de propósito.

---

## 5. Publicação

O site é estático, então pode ser publicado gratuitamente em poucos minutos:

| Opção | Como |
|---|---|
| **Netlify Drop** | Acesse `app.netlify.com/drop` e arraste a pasta do projeto para a página. |
| **Vercel** | Importe o projeto/repositório; não precisa de build (é só HTML estático). |
| **GitHub Pages** | Envie os arquivos para um repositório e ative o Pages nas configurações. |
| **Hospedagem comum (FTP/cPanel)** | Envie a pasta para `public_html` ou equivalente. |

Depois de publicar:

1. Teste no celular (o agendamento, o link do WhatsApp e o CEP).
2. Se usar domínio próprio, configure o DNS na plataforma escolhida.
3. Lembre-se: o `admin.html` publicado continua sendo **local** — os dados ficam no navegador de quem usa o painel, não no servidor.

---

## 6. Créditos, mídia e fontes

- **Fotos e vídeos:** material real da NEW SOFA CLEAN (2 fotos + 7 vídeos originais do atendimento), tratados e otimizados para a web (recortes de antes/depois/durante, cortes curtos em MP4 e pôsteres).
- **Fontes:** [Sora](https://fonts.google.com/specimen/Sora) e [Inter](https://fonts.google.com/specimen/Inter), distribuídas sob a [SIL Open Font License 1.1](https://openfontlicense.org/) — os arquivos `assets/fonts/sora.woff2` e `assets/fonts/inter.woff2` podem ser usados livremente no site.
- **Ícones:** SVG inline próprios, incluídos no `index.html` (sem dependências externas).
- **Bibliotecas:** nenhuma — todo o código é HTML, CSS e JavaScript escritos para este projeto.

---

## 7. Dicas e próximos passos

- Contato, região, horários, premiação, especialidades, estatísticas e depoimentos já estão com dados reais. Antes de divulgar o link, confirme apenas as **formas de pagamento** e o **endereço** da sede (vieram do site oficial) com o responsável.
- Se quiser receber os pedidos também por e-mail ou planilha, o próximo passo natural é um backend simples (Supabase, Google Apps Script + Sheets etc.) salvando os mesmos campos do objeto de agendamento.
- Guarde uma cópia da pasta original: para atualizar textos basta editar `index.html`, `js/config.js` ou `css/styles.css` — não há etapa de compilação.
- Sempre que alterar `js/config.js`, recarregue a página com `Ctrl+F5` para limpar o cache do navegador.
