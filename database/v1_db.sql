-- ============================================================================
-- Re-cycle | Hackathon Sindesei
-- Schema MySQL 8.0 (DDL puro - sem dados iniciais / seeds)
-- Dados de teste serão carregados separadamente via mockup.sql
-- ============================================================================

CREATE DATABASE IF NOT EXISTS re_cycle
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE re_cycle;

-- ============================================================================
-- BLOCO 1: IDENTIDADE E ACESSO (PERFIS)
-- ============================================================================

CREATE TABLE IF NOT EXISTS perfis (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  senha_hash VARCHAR(255) NOT NULL,
  role TINYINT NOT NULL COMMENT '1=catador, 2=cidadao, 3=empresa_geradora, 4=recicladora',
  cpf_cnpj VARCHAR(18) NULL UNIQUE,
  telefone VARCHAR(20) NULL,
  chave_pix VARCHAR(150) NULL COMMENT 'Chave PIX do catador para repasse integral',
  saldo_pontos DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  confiabilidade_score DECIMAL(5,2) NOT NULL DEFAULT 100.00,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_perfis_role (role),
  CONSTRAINT chk_perfis_role CHECK (role IN (1, 2, 3, 4)),
  CONSTRAINT chk_perfis_score CHECK (confiabilidade_score >= 0.00 AND confiabilidade_score <= 100.00)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- BLOCO 2: PESSOAS JURÍDICAS E PONTOS GEOGRÁFICOS (EMPRESA / LOCALIZACAO)
-- ============================================================================

CREATE TABLE IF NOT EXISTS empresas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  perfil_id INT NOT NULL UNIQUE,
  razao_social VARCHAR(150) NOT NULL,
  nome_fantasia VARCHAR(120) NOT NULL,
  cnpj VARCHAR(18) NOT NULL UNIQUE,
  inscricao_estadual VARCHAR(30) NULL,
  cadastro_slu VARCHAR(50) NULL COMMENT 'Cadastro Grande Gerador SLU-DF (Lei DF 5.610/2016)',
  licenca_ambiental VARCHAR(80) NULL COMMENT 'Licença da recicladora (destinador final MTR)',
  tipo_empresa TINYINT NOT NULL COMMENT '1=geradora, 2=recicladora, 3=comercio_parceiro',
  plano_saas TINYINT NOT NULL DEFAULT 0 COMMENT '0=gratuito, 1=basico_99, 2=pro_299',
  selo_verde BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_empresas_tipo (tipo_empresa),
  CONSTRAINT fk_empresas_perfil FOREIGN KEY (perfil_id) REFERENCES perfis(id) ON DELETE RESTRICT,
  CONSTRAINT chk_empresas_tipo CHECK (tipo_empresa IN (1, 2, 3)),
  CONSTRAINT chk_empresas_plano CHECK (plano_saas IN (0, 1, 2))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS localizacoes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  perfil_id INT NULL,
  titulo VARCHAR(120) NOT NULL,
  endereco_texto VARCHAR(255) NOT NULL,
  cep VARCHAR(10) NULL,
  regiao_df VARCHAR(80) NOT NULL,
  latitude DECIMAL(10,8) NOT NULL,
  longitude DECIMAL(11,8) NOT NULL,
  tipo_ponto TINYINT NOT NULL COMMENT '1=ponto_coleta_mvp, 2=residencia, 3=recicladora, 4=comercio_voucher',
  is_destaque_mapa BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'Destaque pago (Retail Media)',
  INDEX idx_localizacoes_tipo_regiao (tipo_ponto, regiao_df),
  INDEX idx_localizacoes_coords (latitude, longitude),
  CONSTRAINT fk_localizacoes_perfil FOREIGN KEY (perfil_id) REFERENCES perfis(id) ON DELETE SET NULL,
  CONSTRAINT chk_localizacoes_tipo CHECK (tipo_ponto IN (1, 2, 3, 4))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- BLOCO 3: CATÁLOGO E OPERAÇÃO (MATERIAIS / COLETAS / COLETA_ITENS)
-- ============================================================================

CREATE TABLE IF NOT EXISTS materiais (
  id INT AUTO_INCREMENT PRIMARY KEY,
  codigo_slu VARCHAR(30) NULL COMMENT 'Código de tipologia SLU/IBAMA para MTR',
  nome VARCHAR(80) NOT NULL UNIQUE,
  pontos_por_kg DECIMAL(6,2) NOT NULL,
  preco_kg_referencia DECIMAL(8,2) NOT NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT chk_materiais_pontos CHECK (pontos_por_kg >= 0.00),
  CONSTRAINT chk_materiais_preco CHECK (preco_kg_referencia >= 0.00)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coletas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  gerador_perfil_id INT NOT NULL,
  catador_perfil_id INT NULL,
  recicladora_empresa_id INT NULL,
  localizacao_id INT NOT NULL,
  status TINYINT NOT NULL DEFAULT 1 COMMENT '1=pendente, 2=aceita, 3=em_rota, 4=divergencia, 5=entregue, 6=validado, 7=cancelada',
  foto_url VARCHAR(255) NULL,
  hash_autenticacao VARCHAR(64) NULL UNIQUE COMMENT 'Hash/QR Code único do Manifesto (MTR / SLU-DF)',
  observacao_divergencia VARCHAR(255) NULL,
  solicitado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  coletado_em TIMESTAMP NULL,
  validado_em TIMESTAMP NULL,
  INDEX idx_coletas_status_data (status, solicitado_em),
  INDEX idx_coletas_gerador (gerador_perfil_id),
  INDEX idx_coletas_catador (catador_perfil_id),
  CONSTRAINT fk_coletas_gerador FOREIGN KEY (gerador_perfil_id) REFERENCES perfis(id) ON DELETE RESTRICT,
  CONSTRAINT fk_coletas_catador FOREIGN KEY (catador_perfil_id) REFERENCES perfis(id) ON DELETE SET NULL,
  CONSTRAINT fk_coletas_recicladora FOREIGN KEY (recicladora_empresa_id) REFERENCES empresas(id) ON DELETE SET NULL,
  CONSTRAINT fk_coletas_localizacao FOREIGN KEY (localizacao_id) REFERENCES localizacoes(id) ON DELETE RESTRICT,
  CONSTRAINT chk_coletas_status CHECK (status BETWEEN 1 AND 7)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS coleta_itens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  coleta_id INT NOT NULL,
  material_id INT NOT NULL,
  peso_estimado_kg DECIMAL(8,2) NOT NULL,
  preco_estimado DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT 'peso_estimado_kg * preco_kg_referencia (exibido no mapa ao catador)',
  peso_validado_kg DECIMAL(8,2) NULL COMMENT 'Peso real aferido na balança da recicladora',
  pontos_gerados DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  valor_lote_calculado DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  INDEX idx_coleta_itens_coleta (coleta_id),
  UNIQUE KEY uq_coleta_itens_coleta_material (coleta_id, material_id),
  CONSTRAINT fk_coleta_itens_coleta FOREIGN KEY (coleta_id) REFERENCES coletas(id) ON DELETE CASCADE,
  CONSTRAINT fk_coleta_itens_material FOREIGN KEY (material_id) REFERENCES materiais(id) ON DELETE RESTRICT,
  CONSTRAINT chk_itens_peso_estimado CHECK (peso_estimado_kg > 0.00),
  CONSTRAINT chk_itens_peso_validado CHECK (peso_validado_kg IS NULL OR peso_validado_kg >= 0.00)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- BLOCO 4: PONTUAÇÃO E MARKETPLACE (PONTUACAO / VOUCHERS)
-- ============================================================================

CREATE TABLE IF NOT EXISTS vouchers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  empresa_id INT NOT NULL,
  titulo VARCHAR(120) NOT NULL,
  regras_uso VARCHAR(255) NULL,
  valor_desconto DECIMAL(8,2) NOT NULL,
  consumo_minimo DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  custo_pontos DECIMAL(10,2) NOT NULL,
  taxa_plataforma_pct DECIMAL(4,2) NOT NULL DEFAULT 1.50 COMMENT 'Take-rate 1% a 2% do marketplace',
  validade_dias INT NOT NULL DEFAULT 30,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  INDEX idx_vouchers_empresa_ativo (empresa_id, ativo),
  CONSTRAINT fk_vouchers_empresa FOREIGN KEY (empresa_id) REFERENCES empresas(id) ON DELETE RESTRICT,
  CONSTRAINT chk_vouchers_custo CHECK (custo_pontos > 0.00),
  CONSTRAINT chk_vouchers_desconto CHECK (valor_desconto > 0.00),
  CONSTRAINT chk_vouchers_validade CHECK (validade_dias > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS resgates_voucher (
  id INT AUTO_INCREMENT PRIMARY KEY,
  voucher_id INT NOT NULL,
  perfil_id INT NOT NULL,
  codigo_alfanumerico VARCHAR(24) NOT NULL UNIQUE,
  status TINYINT NOT NULL DEFAULT 1 COMMENT '1=ativo, 2=utilizado, 3=expirado',
  resgatado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expira_em TIMESTAMP NOT NULL,
  validado_em TIMESTAMP NULL,
  INDEX idx_resgates_perfil_status (perfil_id, status),
  CONSTRAINT fk_resgates_voucher FOREIGN KEY (voucher_id) REFERENCES vouchers(id) ON DELETE RESTRICT,
  CONSTRAINT fk_resgates_perfil FOREIGN KEY (perfil_id) REFERENCES perfis(id) ON DELETE RESTRICT,
  CONSTRAINT chk_resgates_status CHECK (status IN (1, 2, 3))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pontuacao_extrato (
  id INT AUTO_INCREMENT PRIMARY KEY,
  perfil_id INT NOT NULL,
  coleta_id INT NULL,
  resgate_id INT NULL,
  tipo TINYINT NOT NULL COMMENT '1=credito_coleta, 2=bonus_catador, 3=resgate_voucher, 4=ajuste',
  pontos DECIMAL(10,2) NOT NULL,
  descricao VARCHAR(200) NOT NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_extrato_perfil_data (perfil_id, criado_em),
  CONSTRAINT fk_extrato_perfil FOREIGN KEY (perfil_id) REFERENCES perfis(id) ON DELETE RESTRICT,
  CONSTRAINT fk_extrato_coleta FOREIGN KEY (coleta_id) REFERENCES coletas(id) ON DELETE SET NULL,
  CONSTRAINT fk_extrato_resgate FOREIGN KEY (resgate_id) REFERENCES resgates_voucher(id) ON DELETE SET NULL,
  CONSTRAINT chk_extrato_tipo CHECK (tipo IN (1, 2, 3, 4))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- BLOCO 5: FINANCEIRO DO CATADOR (PAGAMENTO)
-- ============================================================================

CREATE TABLE IF NOT EXISTS pagamentos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  coleta_id INT NOT NULL UNIQUE,
  catador_perfil_id INT NOT NULL,
  recicladora_empresa_id INT NOT NULL,
  chave_pix_destino VARCHAR(150) NOT NULL,
  link_pix TEXT NULL COMMENT 'Payload / link PIX direto ao catador',
  valor_lote_material DECIMAL(10,2) NOT NULL,
  taxa_coleta_pj DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  bonus_rota DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  valor_total DECIMAL(10,2) NOT NULL COMMENT 'Repasse integral ao catador (zero taxas deduzidas)',
  status TINYINT NOT NULL DEFAULT 1 COMMENT '1=pendente, 2=pago, 3=falhou',
  criado_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  pago_em TIMESTAMP NULL,
  INDEX idx_pagamentos_catador_status (catador_perfil_id, status),
  CONSTRAINT fk_pagamentos_coleta FOREIGN KEY (coleta_id) REFERENCES coletas(id) ON DELETE RESTRICT,
  CONSTRAINT fk_pagamentos_catador FOREIGN KEY (catador_perfil_id) REFERENCES perfis(id) ON DELETE RESTRICT,
  CONSTRAINT fk_pagamentos_recicladora FOREIGN KEY (recicladora_empresa_id) REFERENCES empresas(id) ON DELETE RESTRICT,
  CONSTRAINT chk_pagamentos_total CHECK (valor_total >= 0.00),
  CONSTRAINT chk_pagamentos_status CHECK (status IN (1, 2, 3))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
