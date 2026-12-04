# Re-Cycle DF — Conexão Catador & Comunidade

> **Protótipo desenvolvido para o HackTech 2ª Edição (2026)** — iniciativa promovida pelo **Sindesei-DF** com foco em empregabilidade, inclusão produtiva, sustentabilidade (Lixo Zero) e automação logística no Distrito Federal.

---

## Sobre o Projeto

O **Re-Cycle DF** é uma plataforma web *mobile-first* que conecta moradores, restaurantes e condomínios que separam seus resíduos recicláveis limpos diretamente a catadores autônomos e carroceiros do Distrito Federal.

### O Problema
* Recicláveis misturados ao lixo comum contaminam-se e perdem até 40% do valor de revenda.
* Catadores caminham quilômetros sem previsibilidade de carga e precisam rasgar sacos na rua, expondo-se a acidentes, doenças e estigma social.

### A Solução
1. **Dignidade e Segurança:** O cidadão ou estabelecimento sinaliza no app, em poucos segundos, que possui material reciclável limpo e separado na porta — eliminando a necessidade de pontos fixos de entrega ou de revirar lixeiras.
2. **Radar Inteligente por Região:** O catador visualiza coletas disponíveis filtradas por Região Administrativa do DF (Asa Sul, Águas Claras, Taguatinga, Asa Norte, Guará), com peso estimado e previsão de ganho antes mesmo de iniciar o trajeto.
3. **100% do Lucro para o Catador:** Não há intermediação financeira nem taxas sobre o trabalhador dentro do aplicativo. O catador recolhe a carga limpa, valida a coleta em **1 clique** e vende o material diretamente ao ferro-velho de sua preferência, obtendo maior margem por quilo.
4. **Sustentabilidade Financeira (B2B + Economia Local):** Comércios parceiros e condomínios financiam a operação gratuita do app por meio de assinaturas mensais, recebendo o **Selo "Comércio Amigo do Catador"** e atraindo clientes locais através de cupons de desconto trocados pelos pontos acumulados dos cidadãos.

---

## Estrutura do Repositório e Documentação

Para instruções de instalação, arquitetura de software, contratos de API e execução local, acesse os diretórios específicos do monólito:

| Diretório / Arquivo | Descrição e Documentação |
| :--- | :--- |
| **[`backend/`](./backend/README.md)** | API REST em **Python (FastAPI)**, arquitetura em camadas (`Routes → Services → Repositories`), autenticação JWT, controle de acesso **RBAC** (`Admin`, `Catador`, `PF`, `PJ`) e guia completo de endpoints. |
| **[`frontend/`](./frontend/)** | Interface web **Mobile-First** em HTML5, Vanilla CSS e Vanilla JS (5 telas: Login/Demo Rápida, Home, Painel Cidadão PF, Painel Catador Acessível e Painel Empresa PJ). |
| **[`database/`](./database/)** | Scripts MySQL 8.0 (`v2_db.sql` e `v2_mockup.sql`) com modelagem relacional enxuta e massa de dados pronta para demonstração. |
| **`arquitetura_e_fluxogramas_da_solu_o_hackathon_df.html`** | Mapa interativo da arquitetura do produto, ciclos de engajamento/receita e comparativo *Antes vs. Depois* para apresentação. |

---

## Equipe — Team Z

| Integrante | Papel no Projeto | Responsabilidades Principais |
| :--- | :--- | :--- |
| **João Pedro de Lima** | Líder, Tech Lead & Product Owner (PO) | Visão de produto, definição de escopo MVP, arquitetura de software (SOLID/POO), modelagem de banco de dados e desenvolvimento Back-End. |
| **Dimitri Lopes** | Vice-Líder & Desenvolvedor Full-Stack | Apoio técnico na arquitetura do sistema, integração Front-End/Back-End e validação dos fluxos operacionais. |
| **Lívia Oliveira** | Analista de Produto & Requisitos | Concepção da proposta de valor, levantamento de regras de negócio, definição de jornadas dos usuários e estruturação dos fluxos do ecossistema. |
| **Andressa Bonfim** | Estrategista de Negócios & Pitch  | Estruturação do modelo de monetização B2B/ESG, análise de viabilidade no DF, métricas de impacto social e roteiro de apresentação à banca. |
| **Pedro Henrique Coelho** | Estrategista de Negócios & Pitch | Estruturação do modelo de monetização B2B/ESG, análise de viabilidade no DF, métricas de impacto social e roteiro de apresentação à banca. |
