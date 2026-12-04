-- ============================================================================
-- Re-cycle DF | Hackathon (MVP v2 - Sem transações financeiras no App)
-- Schema MySQL 8.0
-- ============================================================================

DROP DATABASE IF EXISTS re_cycle;

CREATE DATABASE re_cycle
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE re_cycle;

-- ============================================================================
-- BLOCO 1: IDENTIDADE E RBAC
-- ============================================================================

CREATE TABLE perfis (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  senha_hash VARCHAR(255) NOT NULL,
  role TINYINT NOT NULL COMMENT '1=ADMIN, 2=CATADOR, 3=PF, 4=PJ',
  cpf_cnpj VARCHAR(18) NULL UNIQUE,
  telefone VARCHAR(20) NULL,
  saldo_pontos DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_perfis_role (role),
  CONSTRAINT chk_perfis_role CHECK (role IN (1, 2, 3, 4)),
  CONSTRAINT chk_perfis_saldo CHECK (saldo_pontos >= 0.00)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- BLOCO 2: EMPRESAS PARCEIRAS E LOCALIZAÇÕES (DF)
-- ============================================================================

CREATE TABLE empresas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  perfil_id INT NOT NULL UNIQUE,
  razao_social VARCHAR(150) NOT NULL,
  nome_fantasia VARCHAR(120) NOT NULL,
  cnpj VARCHAR(18) NOT NULL UNIQUE,
  plano_saas TINYINT NOT NULL DEFAULT 1 COMMENT '0=gratuito, 1=basico_99, 2=pro_299',
  selo_verde BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_empresas_perfil FOREIGN KEY (perfil_id) REFERENCES perfis(id) ON DELETE CASCADE,
  CONSTRAINT chk_empresas_plano CHECK (plano_saas IN (0, 1, 2))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE localizacoes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  perfil_id INT NULL,
  titulo VARCHAR(120) NOT NULL,
  endereco_texto VARCHAR(255) NOT NULL,
  regiao_df VARCHAR(80) NOT NULL COMMENT 'Ex: Asa Sul, Águas Claras, Taguatinga, Guará',
  latitude DECIMAL(10,8) NULL,
  longitude DECIMAL(11,8) NULL,
  INDEX idx_localizacoes_regiao (regiao_df),
  CONSTRAINT fk_localizacoes_perfil FOREIGN KEY (perfil_id) REFERENCES perfis(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- BLOCO 3: MATERIAIS E OPERAÇÃO DE COLETAS (RADAR)
-- ============================================================================

CREATE TABLE materiais (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(80) NOT NULL UNIQUE,
  pontos_por_kg DECIMAL(6,2) NOT NULL,
  preco_kg_referencia DECIMAL(8,2) NOT NULL COMMENT 'Valor médio no ferro-velho para estimativa do catador',
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT chk_materiais_pontos CHECK (pontos_por_kg >= 0.00),
  CONSTRAINT chk_materiais_preco CHECK (preco_kg_referencia >= 0.00)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE coletas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  gerador_perfil_id INT NOT NULL,
  catador_perfil_id INT NULL,
  localizacao_id INT NOT NULL,
  status TINYINT NOT NULL DEFAULT 1 COMMENT '1=DISPONIVEL, 2=EM_ANDAMENTO, 3=CONCLUIDA',
  solicitado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  aceito_em TIMESTAMP NULL,
  concluido_em TIMESTAMP NULL,
  INDEX idx_coletas_status (status),
  INDEX idx_coletas_gerador (gerador_perfil_id),
  INDEX idx_coletas_catador (catador_perfil_id),
  CONSTRAINT fk_coletas_gerador FOREIGN KEY (gerador_perfil_id) REFERENCES perfis(id) ON DELETE RESTRICT,
  CONSTRAINT fk_coletas_catador FOREIGN KEY (catador_perfil_id) REFERENCES perfis(id) ON DELETE SET NULL,
  CONSTRAINT fk_coletas_localizacao FOREIGN KEY (localizacao_id) REFERENCES localizacoes(id) ON DELETE RESTRICT,
  CONSTRAINT chk_coletas_status CHECK (status IN (1, 2, 3))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE coleta_itens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  coleta_id INT NOT NULL,
  material_id INT NOT NULL,
  peso_estimado_kg DECIMAL(8,2) NOT NULL,
  preco_estimado DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT 'peso_estimado_kg * preco_kg_referencia',
  pontos_gerados DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT 'peso_estimado_kg * pontos_por_kg',
  UNIQUE KEY uq_coleta_material (coleta_id, material_id),
  CONSTRAINT fk_coleta_itens_coleta FOREIGN KEY (coleta_id) REFERENCES coletas(id) ON DELETE CASCADE,
  CONSTRAINT fk_coleta_itens_material FOREIGN KEY (material_id) REFERENCES materiais(id) ON DELETE RESTRICT,
  CONSTRAINT chk_itens_peso CHECK (peso_estimado_kg > 0.00)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- BLOCO 4: PONTUAÇÃO E CUPONS DE DESCONTO (MARKETPLACE LOCAL)
-- ============================================================================

CREATE TABLE vouchers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  empresa_id INT NOT NULL,
  titulo VARCHAR(120) NOT NULL,
  regras_uso VARCHAR(255) NULL,
  valor_desconto DECIMAL(8,2) NOT NULL,
  custo_pontos DECIMAL(10,2) NOT NULL,
  validade_dias INT NOT NULL DEFAULT 30,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  INDEX idx_vouchers_empresa_ativo (empresa_id, ativo),
  CONSTRAINT fk_vouchers_empresa FOREIGN KEY (empresa_id) REFERENCES empresas(id) ON DELETE CASCADE,
  CONSTRAINT chk_vouchers_custo CHECK (custo_pontos > 0.00),
  CONSTRAINT chk_vouchers_desconto CHECK (valor_desconto > 0.00)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE resgates_voucher (
  id INT AUTO_INCREMENT PRIMARY KEY,
  voucher_id INT NOT NULL,
  perfil_id INT NOT NULL,
  codigo_alfanumerico VARCHAR(24) NOT NULL UNIQUE,
  status TINYINT NOT NULL DEFAULT 1 COMMENT '1=ATIVO, 2=UTILIZADO',
  resgatado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expira_em TIMESTAMP NOT NULL,
  INDEX idx_resgates_perfil (perfil_id),
  CONSTRAINT fk_resgates_voucher FOREIGN KEY (voucher_id) REFERENCES vouchers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_resgates_perfil FOREIGN KEY (perfil_id) REFERENCES perfis(id) ON DELETE RESTRICT,
  CONSTRAINT chk_resgates_status CHECK (status IN (1, 2))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pontuacao_extrato (
  id INT AUTO_INCREMENT PRIMARY KEY,
  perfil_id INT NOT NULL,
  coleta_id INT NULL,
  resgate_id INT NULL,
  tipo TINYINT NOT NULL COMMENT '1=CREDITO_COLETA, 2=RESGATE_VOUCHER, 3=AJUSTE',
  pontos DECIMAL(10,2) NOT NULL,
  descricao VARCHAR(200) NOT NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_extrato_perfil (perfil_id),
  CONSTRAINT fk_extrato_perfil FOREIGN KEY (perfil_id) REFERENCES perfis(id) ON DELETE RESTRICT,
  CONSTRAINT fk_extrato_coleta FOREIGN KEY (coleta_id) REFERENCES coletas(id) ON DELETE SET NULL,
  CONSTRAINT fk_extrato_resgate FOREIGN KEY (resgate_id) REFERENCES resgates_voucher(id) ON DELETE SET NULL,
  CONSTRAINT chk_extrato_tipo CHECK (tipo IN (1, 2, 3))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;