# Re-Cycle DF — Frontend Web App (Mobile-First + Desktop)

Aplicação web *Mobile-First* com layout responsivo dedicado para Desktop do MVP **Re-Cycle DF**, construída em **HTML5, CSS3 e JavaScript puro (ES Modules)** para conectar moradores, catadores e comércios parceiros do Distrito Federal à API FastAPI.

---

## 1. Estrutura de Pastas (Paths)

```text
Re-Cycle/
└── frontend/
    ├── readme.md                  # Esta documentação
    ├── index.html                 # Card 7 (Tela 2): Landing Page pública de apresentação (zero API)
    ├── login.html                 # Card 7 (Tela 1): Autenticação (Entrar / Criar conta) + atalhos 1/2/3
    ├── cidadao.html               # Card 8 (Tela 3): Painel Pessoa Física (role=3) — Descarte + Cupons + Resgates
    ├── catador.html               # Card 9 (Tela 4): Painel Catador Acessível (role=2) — Radar DF + Fluxo 1 Clique
    ├── empresa.html               # Card 10 (Tela 5): Painel Pessoa Jurídica (role=4) — Plano + Selo + Cupons
    ├── css/
    │   └── style.css              # Card 6: Design System base, tokens de marca e layout Mobile-First/Desktop
    ├── js/
    │   ├── api.js                 # Card 6: Cliente HTTP centralizado, sessão JWT/localStorage e rotas
    │   ├── login.js               # Card 7: Lógica de login/cadastro, validação e atalhos de teclado 1/2/3
    │   ├── cidadao.js             # Card 8: Saldo, formulário de descarte com prévia ao vivo, cupons e copiar código
    │   ├── catador.js             # Card 9: Filtro por região, resumo do radar, skeletons e 1 clique aceitar/concluir
    │   ├── empresa.js             # Card 10: Plano SaaS, Selo Verde, criação de cupom com prévia e listagem filtrada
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
* **ADR-02 — Identidade Visual Consistente e Anti-Vícios de IA:** Paleta fixa baseada em verde de ação (`#3EA949`), verde de apoio (`#5F9A6D` / `#4FA25B`), âmbar semântico (`#CC8615`), grafite neutro (`#404547`), fundo operacional claro (`#F8FAFC`), superfícies planas (`#FFFFFF` com borda `1px solid #E2E8F0`) e texto de alto contraste (`#0F172A`). Sem emojis como ícones, sem pills mono uppercase, bordas unificadas em `8px`, `tabular-nums` em valores/pesos/pontos, alvos de toque de `44px–52px` e respeito a `prefers-reduced-motion`.
* **ADR-03 — Responsividade Mobile-First + Split Workspace no Desktop:** As telas operacionais (`catador.html`, `cidadao.html`, `empresa.html`) funcionam em coluna única confortável no celular (`375px–430px`) e expandem no desktop (`>= 1024px`, `max-w-6xl`) para um workspace em 2 zonas com coluna esquerda fixa (`lg:sticky`) e grid de 2 colunas de cards à direita.
* **ADR-04 — Atalhos de Teclado `1`, `2`, `3` no `login.html`:** Para agilizar o pitch sem poluir a interface com botões ou tags `DEMO` visíveis, clicar fora dos campos de formulário e pressionar `1`, `2` ou `3` preenche automaticamente e-mail e senha (`secret`) das contas demo do `v2_mockup.sql` na aba *Entrar*, mantendo a autenticação 100% real pela API FastAPI.
* **ADR-05 — Separação de Scripts e Prevenção a XSS:** Toda lógica JS fica em arquivos dedicados em `js/` (zero `<script>` inline de lógica) e todos os dados dinâmicos vindos da API são renderizados exclusivamente com `document.createElement` + `textContent` (zero `innerHTML`).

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

* **Landing Page (Apresentação):** `http://127.0.0.1:5500/index.html`
* **Tela de Acesso (Login / Cadastro):** `http://127.0.0.1:5500/login.html`

---

## 4. Detalhamento dos Arquivos (CSS, JS e HTML)

### A. Estilização (`css/`)
| Arquivo | Responsabilidade |
| :--- | :--- |
| `css/style.css` | Define os tokens `:root` da identidade visual (`--color-primary: #3EA949`, `--color-secondary: #5F9A6D`, `--color-accent: #CC8615`, `--color-neutral: #7F8B91`, `--color-bg: #F8FAFC`, `--color-text: #0F172A`), fontes base e alvo mínimo de toque (`44px`). |

### B. Módulos JavaScript (`js/`)
| Arquivo | Responsabilidade |
| :--- | :--- |
| `js/api.js` | Cliente HTTP centralizado (`API_BASE_URL = "http://localhost:8000"`). Gerencia sessão no `localStorage` (`recycle_token`, `recycle_user`), normaliza `TokenResponse`, injeta `Authorization: Bearer <token>`, trata `401` (limpa sessão e redireciona para `login.html`, exceto em `/auth/login` e `/auth/register`), formata erros `422` do FastAPI/Pydantic, expõe `requireAuth(allowedRoles)`, `getDashboardByRole(role)`, `logout()` e todos os métodos `api.*`. |
| `js/login.js` | Controla abas *Entrar* e *Criar conta* (com `nome_fantasia` condicional para `role = 4 PJ`), toggle *Mostrar/Ocultar* senha, validação inline, bloqueio de duplo envio, integração com `api.login()`/`api.register()`, redirecionamento por RBAC e atalhos `1`/`2`/`3`. |
| `js/cidadao.js` | Proteção `requireAuth([3, 1])`, exibe saldo de pontos no header, carrega catálogo `GET /materiais`, calcula prévia de pontos/ganho ao vivo no formulário `POST /coletas`, lista cupons (`GET /vouchers`), efetiva resgate (`POST /vouchers/{id}/resgatar`) atualizando saldo na hora e lista resgates (`GET /vouchers/meus-resgates`) com botão `Copiar`. |
| `js/catador.js` | Proteção `requireAuth([2, 1])`, filtro por `regiao_df` (`GET /coletas/disponiveis?regiao=...`), resumo derivado do radar, seção persistente `Minhas Coletas em Andamento` (`GET /coletas/minhas`), skeleton loading e fluxo de 1 clique `Aceitar Coleta` (`PATCH /coletas/{id}/aceitar`) → `Confirmar Coleta Limpa` (`PATCH /coletas/{id}/concluir`). |
| `js/empresa.js` | Proteção `requireAuth([4, 1])`, exibe `nome_fantasia`, plano mensal (`plano_saas`) e selo **Comércio Amigo do Catador** (`selo_verde`), cria novos cupons (`POST /vouchers`) com prévia ao vivo e atualiza a lista filtrada de cupons ativos da empresa (`GET /vouchers`). |
| `js/page-guard.js` | Guarda RBAC reutilizável para futuras páginas protegidas. |
| `js/gradient-bg.js` | Controla o movimento suave (*lerp 1/20*) da esfera interativa do `BackgroundGradientAnimation` na Landing Page, respeitando `prefers-reduced-motion`. |

### C. Páginas HTML (`frontend/*.html`)

| Arquivo | Card | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `index.html` | **Card 7 (Concluído)** | Público (zero API) | Landing Page de apresentação com header `#3EA949`, Hero `#404547` + `bg-brasilia.jpg`, fluxo em 3 passos, 3 perfis em layout zig-zag, tabela real de pontuação e rodapé integrado. |
| `login.html` | **Card 7 (Concluído)** | Público | Tela de acesso com abas *Entrar* e *Criar conta*, fundo grafite + `bg-brasilia.jpg` calibrado e atalhos `1`/`2`/`3`. |
| `cidadao.html` | **Card 8 (Concluído)** | `role = 3 (PF)` ou `1 (ADMIN)` | Painel do Cidadão responsivo (5+7 colunas no desktop) com saldo no header, formulário de descarte com prévia ao vivo, catálogo de cupons e tickets resgatados copiáveis. |
| `catador.html` | **Card 9 (Concluído)** | `role = 2 (CATADOR)` ou `1 (ADMIN)` | Painel do Catador responsivo (4+8 colunas no desktop) com sidebar fixa de filtro/resumo, cards de alto contraste, ganho estimado no ferro-velho (`R$`) e botão de 1 clique (`52px`). |
| `empresa.html` | **Card 10 (Concluído)** | `role = 4 (PJ)` ou `1 (ADMIN)` | Painel do Comércio Parceiro responsivo (faixa de plano/selo + 5+7 colunas no desktop) para publicar e acompanhar cupons ativos. |

---

## 5. Atalhos de Demonstração (`login.html`)

Na tela `login.html`, clique fora dos campos de texto e pressione:

| Tecla | Perfil | E-mail Preenchido | Senha | Destino pós-login |
| :--- | :--- | :--- | :--- | :--- |
| **`1`** | **CATADOR** (`role = 2`) | `catador@recycle.df.br` | `secret` | `./catador.html` |
| **`2`** | **PF — Cidadão** (`role = 3`) | `cidadao@recycle.df.br` | `secret` | `./cidadao.html` |
| **`3`** | **PJ — Empresa** (`role = 4`) | `restaurante@recycle.df.br` | `secret` | `./empresa.html` |

---

## 6. Roteiro de Demonstração Ponta a Ponta (Pitch — 3 min)

1. **Abertura (`index.html`):** apresentar a proposta do **Re-Cycle DF**, os 3 perfis (Cidadão, Catador 100% protegido sem taxas e Comércio Parceiro) e clicar em **Login** no topo direito.
2. **Empresa (`login.html` → tecla `3` → `empresa.html`):** mostrar o **Plano Mensal Ativo** e o **Selo Comércio Amigo do Catador**; cadastrar um novo cupom (ex.: `R$ 15,00 OFF no Almoço`, `80 pts`) e mostrar que ele já aparece na lista da direita.
3. **Cidadão (`Sair` → tecla `2` → `cidadao.html`):** mostrar o novo cupom já disponível no catálogo; registrar um descarte limpo (ex.: `5 kg` de Alumínio em `Asa Sul`) destacando a prévia de pontos e ganho do catador.
4. **Catador (`Sair` → tecla `1` → `catador.html`):** filtrar por `Asa Sul`, mostrar o card com o **ganho estimado no ferro-velho (`R$`)**, clicar em **Aceitar Coleta** e em seguida em **Confirmar Coleta Limpa** (1 clique) — exibindo os pontos creditados ao gerador.
5. **Fechamento no Cidadão (`Sair` → tecla `2` → `cidadao.html`):** mostrar o saldo de pontos atualizado automaticamente, clicar em **Resgatar** no cupom criado pela empresa e usar o botão **Copiar** no código alfanumérico gerado em **Meus Cupons Resgatados**.

---

## 7. Status das Entregas (Cards 6 a 10)

* [x] **Card 6:** Base visual (`css/style.css`) e cliente HTTP JWT (`js/api.js`).
* [x] **Card 7:** Landing Page (`index.html`) e Login/Cadastro RBAC (`login.html`).
* [x] **Card 8:** Painel do Cidadão (`cidadao.html` + `js/cidadao.js`) — funcional + UI responsiva Mobile/Desktop.
* [x] **Card 9:** Painel do Catador (`catador.html` + `js/catador.js`) — funcional + UI responsiva Mobile/Desktop.
* [x] **Card 10:** Painel Empresa (`empresa.html` + `js/empresa.js`) — funcional + UI responsiva Mobile/Desktop.
