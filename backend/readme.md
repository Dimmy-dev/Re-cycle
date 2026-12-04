# Re-Cycle DF — Backend API

API monolítica do MVP **Re-Cycle DF**, responsável por conectar geradores de resíduos recicláveis limpos (cidadãos e empresas) a catadores autônomos no Distrito Federal, com sistema de pontuação e marketplace de cupons locais.

---

## 1. Estrutura de Pastas (Paths)

```text
Re-cycle/
├── database/
│   ├── v2_db.sql                 # DDL MySQL 8.0 (schema ativo)
│   └── v2_mockup.sql             # Seed inicial para demonstração
└── backend/
    ├── .env                      # Variáveis de ambiente locais (não versionado)
    ├── requirements.txt          # Dependências Python
    └── app/
        ├── main.py               # Entrypoint FastAPI e configuração CORS
        ├── config/
        │   ├── settings.py       # Leitura centralizada do .env
        │   └── database.py       # Gerenciador de conexão MySQL (PyMySQL)
        ├── auth/
        │   └── security.py       # Hash bcrypt, JWT e middleware RBAC
        ├── models/               # Schemas Pydantic (DTOs) e Enums
        │   ├── auth_models.py
        │   ├── coleta_models.py
        │   └── voucher_models.py
        ├── repositories/         # Camada de acesso a dados (SQL puro)
        │   ├── user_repository.py
        │   ├── coleta_repository.py
        │   └── voucher_repository.py
        ├── services/             # Regras de negócio e controle transacional
        │   ├── auth_service.py
        │   ├── coleta_service.py
        │   └── voucher_service.py
        └── routes/               # Controladores HTTP e validação de permissões
            ├── health_routes.py
            ├── auth_routes.py
            ├── coleta_routes.py
            └── voucher_routes.py
```

---

## 2. Decisões Arquiteturais (ADRs)

* **ADR-01 — Monólito em Camadas (`Routes → Services → Repositories`):** Separação estrita de responsabilidades (SOLID/POO) sem overhead de microsserviços. `Routes` trata HTTP/RBAC, `Services` orquestra regras e transações (`commit`/`rollback`), e `Repositories` isola queries SQL puras.
* **ADR-02 — FastAPI + PyMySQL sem ORM:** Escolha pelo Swagger automático (`/docs`), validação nativa via Pydantic e controle direto sobre transações atômicas em SQL puro.
* **ADR-03 — Zero Intermediação Financeira no App:** O catador vende o material diretamente ao ferro-velho fora do aplicativo (ficando com 100% do valor). A plataforma monetiza via mensalidade de empresas parceiras (`empresas.plano_saas`) que oferecem cupons de desconto em troca de pontos.
* **ADR-04 — Radar por Região Administrativa (DF):** Substituição de roteirização GPS complexa por filtragem por `regiao_df` (ex.: `Asa Sul`, `Águas Claras`, `Taguatinga`) com cálculo automático de ganho estimado (`peso_estimado_kg * preco_kg_referencia`).

---

## 3. Como Executar (Passo a Passo)

### Passo 1: Subir o Banco de Dados (MySQL 8.0)
Na raiz do projeto, execute o schema e a carga inicial:

```bash
mysql -u root -p < database/v2_db.sql
mysql -u root -p < database/v2_mockup.sql
```

### Passo 2: Configurar Variáveis de Ambiente
Crie o arquivo `backend/.env` com os parâmetros de conexão e assinatura JWT:

```env
# DATABASE
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=sua_senha_mysql
DB_NAME=re_cycle

# JWT
JWT_SECRET=sua_chave_secreta_jwt
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=480
```

> **Atenção:** Todas as variáveis acima são obrigatórias. O servidor falhará na inicialização se `DB_PORT` ou `JWT_EXPIRE_MINUTES` estiverem ausentes ou não forem numéricos.

### Passo 3: Instalar Dependências e Iniciar a API

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

* **API Base:** `http://127.0.0.1:8000`
* **Documentação Interativa (Swagger):** `http://127.0.0.1:8000/docs`

---

## 4. Autenticação, RBAC e Usuários Demo

Todas as rotas protegidas exigem o header:
```http
Authorization: Bearer <access_token>
```

### Perfis (`role`) e Credenciais de Teste (`v2_mockup.sql`)
Senha padrão para todos os usuários abaixo: **`secret`**

| Role ID | Perfil | E-mail Demo | Permissões Principais |
| :--- | :--- | :--- | :--- |
| `1` | **ADMIN** | `admin@recycle.df.br` | Acesso irrestrito a rotas de gestão e leitura |
| `2` | **CATADOR** | `catador@recycle.df.br` | Listar radar, aceitar coleta e concluir coleta (libera pontos) |
| `3` | **PF** | `cidadao@recycle.df.br` | Registrar descarte, listar cupons, resgatar cupons e ver resgates |
| `4` | **PJ** | `restaurante@recycle.df.br` | Registrar descarte e cadastrar cupons de desconto |

---

## 5. Rotas da API

| Método | Endpoint | Acesso (RBAC) | Descrição | Status Esperado |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/health` | Público | Verifica conexão ativa com o MySQL | `200 OK` |
| `POST` | `/auth/register` | Público | Cadastra novo usuário (cria empresa automaticamente se `role=4`) | `201 Created` |
| `POST` | `/auth/login` | Público | Autentica usuário e retorna token JWT | `200 OK` |
| `GET` | `/auth/me` | Autenticado | Retorna dados e saldo de pontos do usuário logado | `200 OK` |
| `GET` | `/materiais` | Público | Lista materiais ativos, pontos/kg e preço de referência/kg | `200 OK` |
| `POST` | `/coletas` | `PF`, `PJ`, `ADMIN` | Registra novo aviso de descarte no radar | `201 Created` |
| `GET` | `/coletas/disponiveis` | `CATADOR`, `ADMIN` | Lista coletas disponíveis (aceita query `?regiao=Asa Sul`) | `200 OK` |
| `GET` | `/coletas/minhas` | `CATADOR`, `ADMIN` | Lista coletas em andamento aceitas pelo catador logado | `200 OK` |
| `PATCH` | `/coletas/{id}/aceitar` | `CATADOR` | Vincula catador à coleta (`status = 2`) | `200 OK` |
| `PATCH` | `/coletas/{id}/concluir` | `CATADOR` | Finaliza coleta (`status = 3`) e credita pontos ao gerador | `200 OK` |
| `GET` | `/vouchers` | `PF`, `PJ`, `ADMIN` | Lista cupons ativos das empresas parceiras | `200 OK` |
| `POST` | `/vouchers` | `PJ`, `ADMIN` | Publica novo cupom de desconto | `201 Created` |
| `POST` | `/vouchers/{id}/resgatar` | `PF` | Debita pontos e gera código único de cupom | `200 OK` |
| `GET` | `/vouchers/meus-resgates` | `PF` | Lista histórico de cupons resgatados pelo cidadão | `200 OK` |

### Status de Coleta (`coletas.status`)
* `1` = `DISPONIVEL`
* `2` = `EM_ANDAMENTO`
* `3` = `CONCLUIDA`

---

## 6. Exemplos de Payloads e Respostas

### A. Cadastrar uma Coleta (`POST /coletas`)
**Header:** `Authorization: Bearer <TOKEN_PF_OU_PJ>`

**Request Body:**
```json
{
  "titulo_local": "Portaria Bloco B",
  "endereco_texto": "SQS 204 Bloco B",
  "regiao_df": "Asa Sul",
  "itens": [
    {
      "material_id": 1,
      "peso_estimado_kg": 5.0
    },
    {
      "material_id": 3,
      "peso_estimado_kg": 10.0
    }
  ]
}
```

**Response (`201 Created`):**
```json
{
  "coleta_id": 5,
  "status": 1,
  "regiao_df": "Asa Sul",
  "ganho_estimado_catador": 45.0,
  "pontos_previstos_gerador": 70.0,
  "mensagem": "Descarte registrado no radar com sucesso!"
}
```

---

### B. Cadastrar um Cupom (`POST /vouchers`)
**Header:** `Authorization: Bearer <TOKEN_PJ>`

**Request Body:**
```json
{
  "titulo": "R$ 20,00 OFF no Jantar",
  "regras_uso": "Consumo mínimo de R$ 50,00.",
  "valor_desconto": 20.0,
  "custo_pontos": 120.0,
  "validade_dias": 30
}
```

**Response (`201 Created`):**
```json
{
  "voucher_id": 3,
  "empresa_nome": "Restaurante Cerrado Verde",
  "titulo": "R$ 20,00 OFF no Jantar",
  "custo_pontos": 120.0,
  "mensagem": "Cupom publicado no marketplace com sucesso!"
}
```

---

### C. Resgatar um Cupom (`POST /vouchers/{voucher_id}/resgatar`)
**Header:** `Authorization: Bearer <TOKEN_PF>`  
**Request Body:** *(Vazio — o ID do cupom vai na URL, ex.: `POST /vouchers/3/resgatar`)*

**Response (`200 OK`):**
```json
{
  "resgate_id": 1,
  "codigo_alfanumerico": "REC-B65348",
  "voucher_titulo": "R$ 20,00 OFF no Jantar",
  "empresa_nome": "Restaurante Cerrado Verde",
  "pontos_debitados": 120.0,
  "saldo_restante": 140.0,
  "mensagem": "Cupom resgatado! Apresente o código no estabelecimento parceiro."
}
```

**Erro de Saldo Insuficiente (`400 Bad Request`):**
```json
{
  "detail": "Saldo insuficiente. Você possui 40 pts e o cupom custa 120 pts."
}
```