# Re-Cycle DF — Frontend Web App (Mobile-First)

Aplicação web *Mobile-First* (com suporte responsivo para Desktop) do MVP **Re-Cycle DF**, construída em **HTML5, CSS3 e JavaScript puro (ES Modules)** para conectar moradores, catadores e comércios parceiros do Distrito Federal à API FastAPI.

---

## 1. Estrutura de Pastas (Paths)

```text
Re-Cycle/
└── frontend/
    ├── readme.md                  # Esta documentação
    ├── index.html                 # Card 7 (Tela 2): Landing Page pública de apresentação (zero API)
    ├── login.html                 # Card 7 (Tela 1): Autenticação (Entrar / Criar conta) + atalhos 1/2/3
    ├── cidadao.html               # Card 8 (Tela 3): Painel Pessoa Física (role=3) [esqueleto RBAC pronto]
    ├── catador.html               # Card 9 (Tela 4): Painel Catador (role=2) [esqueleto RBAC pronto]
    ├── empresa.html               # Card 10 (Tela 5): Painel Pessoa Jurídica (role=4) [esqueleto RBAC pronto]
    ├── css/
    │   └── style.css              # Card 6: Design System base, tokens de marca e layout Mobile-First/Desktop
    ├── js/
    │   ├── api.js                 # Card 6: Cliente HTTP centralizado, sessão JWT/localStorage e rotas
    │   ├── login.js               # Card 7: Lógica de login/cadastro, validação e atalhos de teclado 1/2/3
    │   ├── page-guard.js          # Guarda RBAC reutilizável (data-allowed-roles + GET /auth/me + logout)
    │   └── gradient-bg.js         # BackgroundGradientAnimation interativo da Landing Page (Vanilla JS)
    └── assets/
        ├── bg-brasilia.jpg        # Silhueta arquitetônica de Brasília (Hero do index.html e fundo do login.html)
        ├── hero-reciclagem.jpg    # Imagem principal do Hero da Landing Page
        ├── perfil-cidadao.jpg     # Imagem ilustrativa do bloco Cidadão (PF)
        ├── perfil-catador.jpg     # Imagem ilustrativa do bloco Catador
        └── perfil-empresa.jpg     # Imagem ilustrativa do bloco Comércio Parceiro (PJ)
```

---

## 2. Decisões Arquiteturais (ADRs)

* **ADR-01 — HTML/JS/CSS Puro (ES Modules, Zero Build):** Sem React, Vite ou `npm`. A aplicação roda diretamente via servidor estático simples (`python -m http.server 5500`), utilizando Tailwind CSS via CDN nas telas estilizadas e módulos ES nativos (`type="module"`), eliminando tempo de setup e erros de empacotamento.
* **ADR-02 — Identidade Visual e Anti-Vícios de IA:** Paleta fixa baseada em verde de ação (`#3EA949`), verde de apoio (`#5F9A6D` / `#4FA25B`), grafite neutro (`#404547`), cinza de bordas (`#7F8B91`), fundo claro (`#F8FAFC`) e texto de alto contraste (`#0F172A`). Sem emojis como ícones, sem caixinhas/pílulas artificiais em fonte mono, bordas unificadas em `8px`, alvos de toque mínimos de `44px–48px` e respeito a `prefers-reduced-motion`.
* **ADR-03 — `index.html` como Landing Page Pública (Zero API):** Em vez de exigir login para abrir a home, o `index.html` atua como página de apresentação completa do projeto (com botão **Login** no canto direito superior levando para `login.html`), enquanto `login.js` redireciona o usuário autenticado diretamente para o painel do seu `role`.
* **ADR-04 — Atalhos de Teclado `1`, `2`, `3` no `login.html`:** Para agilizar o pitch sem poluir a interface com botões ou tags `DEMO` visíveis, clicar fora dos campos de formulário e pressionar `1`, `2` ou `3` preenche automaticamente e-mail e senha (`secret`) das contas demo do `v2_mockup.sql` na aba *Entrar*, mantendo a autenticação 100% real pela API FastAPI.
* **ADR-05 — Separação de Scripts e Prevenção a XSS:** Toda lógica JS fica em arquivos dedicados em `js/` (zero `<script>` inline de lógica) e todas as mensagens dinâmicas da API são renderizadas com `textContent` (zero `innerHTML`).

---

## 3. Como Executar (Passo a Passo)

### Passo 1: Garantir que o Backend está rodando
Siga o [backend/readme.md](../backend/readme.md) para iniciar o FastAPI em `http://localhost:8000` com o banco MySQL `re_cycle` populado (`v2_db.sql` + `v2_mockup.sql`).

### Passo 2: Subir o Servidor Estático do Frontend
Dentro da pasta `frontend/`, inicie um servidor HTTP local (necessário para carregamento de ES Modules `type="module"`):

```powershell
cd frontend
python -m http.server 5500 --bind 127.0.0.1
```

* **Landing Page (Apresentação):** `http://localhost:5500/index.html`
* **Tela de Acesso (Login / Cadastro):** `http://localhost:5500/login.html`

---

## 4. Detalhamento dos Arquivos (CSS, JS e HTML)

### A. Estilização (`css/`)
| Arquivo | Responsabilidade |
| :--- | :--- |
| `css/style.css` | Define os tokens `:root` da identidade visual (`--color-primary: #3EA949`, `--color-secondary: #5F9A6D`, `--color-accent: #CC8615`, `--color-neutral: #7F8B91`, `--color-bg: #F8FAFC`, `--color-text: #0F172A`), fontes (`--font-brand` / `--font-body`), container *Mobile-First* com expansão Desktop (`@media (min-width: 768px)`) e alvo mínimo de toque (`44px`). |

### B. Módulos JavaScript (`js/`)
| Arquivo | Responsabilidade |
| :--- | :--- |
| `js/api.js` | Cliente HTTP centralizado (`API_BASE_URL = "http://localhost:8000"`). Gerencia sessão no `localStorage` (`recycle_token`, `recycle_user`), normaliza `TokenResponse`, injeta `Authorization: Bearer <token>`, trata `401` (limpa sessão e redireciona para `login.html`, exceto nas rotas `/auth/login` e `/auth/register`), formata erros `422` do FastAPI/Pydantic, expõe `requireAuth(allowedRoles)`, `getDashboardByRole(role)`, `logout()` e os métodos `api.*` de todos os Cards (1 a 5). |
| `js/login.js` | Controla as abas *Entrar* e *Criar conta* (incluindo exibição condicional de `nome_fantasia` quando `role = 4 PJ`), toggle *Mostrar/Ocultar* senha, validação inline de campos, bloqueio contra duplo envio (*in-flight*), integração com `api.login()` e `api.register()`, redirecionamento por RBAC e os atalhos de teclado `1`, `2`, `3` fora de inputs. |
| `js/page-guard.js` | Guarda reutilizável para telas protegidas. Lê `data-allowed-roles` do `<body>`, aplica `requireAuth()`, conecta `#btn-logout` ao `logout(true)` e chama `GET /auth/me` para validar o JWT no backend e exibir os dados reais do MySQL (com fallback amigável se o servidor estiver offline). |
| `js/gradient-bg.js` | Controla o movimento suave (*lerp 1/20*) da esfera interativa do `BackgroundGradientAnimation` na Landing Page, pausando em abas ocultas (`visibilitychange`) e respeitando `prefers-reduced-motion: reduce`. |

### C. Páginas HTML (`frontend/*.html`)

| Arquivo | Card | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `index.html` | **Card 7 (Concluído)** | Público (zero API) | Landing Page de apresentação do **Re-Cycle DF**: header `#3EA949` com botão **Login** no canto direito superior, Hero assimétrico (`#404547` + `bg-brasilia.jpg` calibrado para Desktop e Mobile + `hero-reciclagem.jpg`), fluxo em 3 passos, 3 perfis em layout editorial zig-zag (`perfil-cidadao.jpg`, `perfil-catador.jpg`, `perfil-empresa.jpg`), tabela real de materiais/pontuação (`v2_mockup.sql`), `BackgroundGradientAnimation` nas cores `#5F9A6D`/`#4FA25B`/`#3EA949` sobre a área clara e rodapé integrado em `#404547`. |
| `login.html` | **Card 7 (Concluído)** | Público | Tela de acesso com header `#3EA949` à esquerda, fundo grafite `#404547` com `bg-brasilia.jpg` calibrado para Desktop (`11vw`, `32vh`, `1.7x`, `0.35`) e Mobile (`19vw`, `38vh`, `3x`, `0.7`), card branco com abas acessíveis *Entrar* (`POST /auth/login`) e *Criar conta* (`POST /auth/register` com `nome`, `role` `2/3/4`, `nome_fantasia` opcional, `email` e `senha`) e atalhos `1`/`2`/`3` fora dos campos. |
| `cidadao.html` | **Card 8 (Pendente UI)** | `role = 3 (PF)` ou `1 (ADMIN)` | Esqueleto protegido via `page-guard.js` (`data-allowed-roles="3,1"`). |
| `catador.html` | **Card 9 (Pendente UI)** | `role = 2 (CATADOR)` ou `1 (ADMIN)` | Esqueleto protegido via `page-guard.js` (`data-allowed-roles="2,1"`). |
| `empresa.html` | **Card 10 (Pendente UI)** | `role = 4 (PJ)` ou `1 (ADMIN)` | Esqueleto protegido via `page-guard.js` (`data-allowed-roles="4,1"`). |

---

## 5. Atalhos de Demonstração (`login.html`)

Na tela `login.html`, clique fora dos campos de texto e pressione:

| Tecla | Perfil | E-mail Preenchido | Senha | Destino pós-login |
| :--- | :--- | :--- | :--- | :--- |
| **`1`** | **CATADOR** (`role = 2`) | `catador@recycle.df.br` | `secret` | `./catador.html` |
| **`2`** | **PF — Cidadão** (`role = 3`) | `cidadao@recycle.df.br` | `secret` | `./cidadao.html` |
| **`3`** | **PJ — Empresa** (`role = 4`) | `restaurante@recycle.df.br` | `secret` | `./empresa.html` |

Após preencher, clique em **Acessar conta** (ou pressione `Enter`) para autenticar na API real.

---

## 6. Status das Entregas (Cards 6 e 7)

### FRONT — Card 6: Base Visual (Design System) e Cliente HTTP (`api.js`) — Concluído
* [x] Layout responsivo legível em largura mobile (`375px` a `430px` no DevTools) e adaptado para desktop (`>= 768px`).
* [x] `api.js` envia token JWT automaticamente (`Authorization: Bearer <token>`), trata `401`/`422` e limpa sessão no logout.
* [x] Web App Mobile-First com variáveis CSS da identidade visual em `css/style.css`.

### FRONT — Card 7: Tela 1 (`login.html`) e Tela 2 (`index.html`) — Concluído
* [x] Login manual, cadastro (`POST /auth/register`) e preenchimento rápido demo (`1`, `2`, `3`) autenticam na API real e salvam o JWT no `localStorage`.
* [x] Usuário é direcionado corretamente por RBAC para sua tela (`catador.html`, `cidadao.html`, `empresa.html`).
* [x] `index.html` estruturado como Landing Page pública de apresentação do web app com botão **Login** no canto direito superior.
