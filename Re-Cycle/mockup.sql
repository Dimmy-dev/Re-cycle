-- ============================================================================
-- Re-cycle | Hackathon Sindesei
-- Massa de dados inicial (DML / Mockup) para demonstração no DF
-- Pré-requisito: executar Re-Cycle/db.sql antes
-- ============================================================================

USE re_cycle;

START TRANSACTION;

-- ----------------------------------------------------------------------------
-- 1. MATERIAIS PRIORITÁRIOS (Códigos reais: IN IBAMA nº 13/2012 - Lista Brasileira)
-- ----------------------------------------------------------------------------
INSERT INTO materiais (id, codigo_slu, nome, pontos_por_kg, preco_kg_referencia, ativo) VALUES
  (1, '15 01 04', 'Alumínio (Latinhas)', 10.00, 7.50, TRUE),
  (2, '15 01 02', 'Plástico (PET / PEAD / PP)', 4.00, 2.80, TRUE),
  (3, '20 01 40', 'Metais Ferrosos / Sucatas', 2.00, 1.20, TRUE),
  (4, '15 01 01', 'Papelão e Aparas', 1.00, 0.75, TRUE),
  (5, '15 01 07', 'Vidro (Logística Reversa)', 0.50, 0.35, TRUE)
AS new
ON DUPLICATE KEY UPDATE
  codigo_slu = new.codigo_slu,
  pontos_por_kg = new.pontos_por_kg,
  preco_kg_referencia = new.preco_kg_referencia,
  ativo = new.ativo;

-- ----------------------------------------------------------------------------
-- 2. PERFIS DEMO (4 Papéis RBAC: 1=catador, 2=cidadao, 3=empresa_geradora, 4=recicladora)
-- Hash bcrypt de demonstração para senha padrão de teste (alinhar no FastAPI)
-- ----------------------------------------------------------------------------
INSERT INTO perfis (id, nome, email, senha_hash, role, cpf_cnpj, telefone, chave_pix, saldo_pontos, confiabilidade_score, ativo) VALUES
  (1, 'João Silva (Catador)', 'catador@recycle.df.br', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 1, '111.222.333-44', '(61) 99999-1001', 'joao.catador@recycle.df.br', 28.00, 100.00, TRUE),
  (2, 'Maria Oliveira (Cidadã)', 'cidadao@recycle.df.br', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 2, '222.333.444-55', '(61) 99999-1002', NULL, 220.00, 98.50, TRUE),
  (3, 'Restaurante Cerrado Verde', 'restaurante@recycle.df.br', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 3, '12.345.678/0001-90', '(61) 3333-2001', NULL, 180.00, 100.00, TRUE),
  (4, 'Condomínio Parque Águas Claras', 'condominio@recycle.df.br', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 3, '23.456.789/0001-10', '(61) 3333-2002', NULL, 310.00, 100.00, TRUE),
  (5, 'Recicladora Planalto DF', 'recicladora@recycle.df.br', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 4, '34.567.890/0001-20', '(61) 3333-3001', NULL, 0.00, 100.00, TRUE),
  (6, 'Café Sustentável Asa Sul', 'cafe@recycle.df.br', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 3, '45.678.901/0001-30', '(61) 3333-4001', NULL, 90.00, 100.00, TRUE)
AS new
ON DUPLICATE KEY UPDATE
  nome = new.nome,
  saldo_pontos = new.saldo_pontos,
  confiabilidade_score = new.confiabilidade_score;

-- ----------------------------------------------------------------------------
-- 3. EMPRESAS (1=geradora, 2=recicladora, 3=comercio_parceiro)
-- ----------------------------------------------------------------------------
INSERT INTO empresas (id, perfil_id, razao_social, nome_fantasia, cnpj, inscricao_estadual, cadastro_slu, licenca_ambiental, tipo_empresa, plano_saas, selo_verde) VALUES
  (1, 3, 'Cerrado Verde Alimentos Ltda', 'Restaurante Cerrado Verde', '12.345.678/0001-90', '07.123.456/001-01', 'SLU-GG-2026-001', NULL, 1, 2, TRUE),
  (2, 4, 'Condomínio Residencial Parque Águas Claras', 'Cond. Parque Águas Claras', '23.456.789/0001-10', NULL, 'SLU-GG-2026-002', NULL, 1, 1, TRUE),
  (3, 5, 'Planalto Reciclagem e Sucatas DF Ltda', 'Recicladora Planalto DF', '34.567.890/0001-20', '07.987.654/001-02', NULL, 'IBRAM-DF-LO-4491', 2, 0, TRUE),
  (4, 6, 'Café Sustentável Brasília ME', 'Café Sustentável Asa Sul', '45.678.901/0001-30', '07.555.444/001-03', NULL, NULL, 3, 1, TRUE)
AS new
ON DUPLICATE KEY UPDATE
  nome_fantasia = new.nome_fantasia,
  plano_saas = new.plano_saas,
  selo_verde = new.selo_verde;

-- ----------------------------------------------------------------------------
-- 4. LOCALIZAÇÕES NO DF (5 Pontos de Coleta MVP + Recicladora + Comércio Destaque)
-- ----------------------------------------------------------------------------
INSERT INTO localizacoes (id, perfil_id, titulo, endereco_texto, cep, regiao_df, latitude, longitude, tipo_ponto, is_destaque_mapa) VALUES
  (1, 3, 'Ponto 1 - Restaurante Cerrado Verde', 'CLS 204 Bloco A Loja 12, Asa Sul', '70234-510', 'Asa Sul', -15.80550000, -47.88950000, 1, FALSE),
  (2, 4, 'Ponto 2 - Cond. Parque Águas Claras', 'Av. das Araucárias, Lote 1500, Águas Claras', '71936-250', 'Águas Claras', -15.83480000, -48.02650000, 1, FALSE),
  (3, 2, 'Ponto 3 - Ecoponto SQN 308', 'SQN 308 Bloco D Área Comum, Asa Norte', '70747-040', 'Asa Norte', -15.75920000, -47.88510000, 1, FALSE),
  (4, 2, 'Ponto 4 - Praça Central Taguatinga', 'Quadra C 01 Lote 10, Taguatinga Centro', '72010-010', 'Taguatinga', -15.83250000, -48.05420000, 1, FALSE),
  (5, 2, 'Ponto 5 - Polo Comercial Guará II', 'QE 26 Área Especial 02, Guará II', '71060-260', 'Guará', -15.82600000, -47.97750000, 1, FALSE),
  (6, 5, 'Recicladora Planalto DF (SIA)', 'SIA Trecho 3 Lote 890, Guará/SIA', '71200-030', 'SIA', -15.80210000, -47.95880000, 3, FALSE),
  (7, 6, 'Café Sustentável Asa Sul (Parceiro)', 'CLS 109 Bloco B Loja 04, Asa Sul', '70372-520', 'Asa Sul', -15.81220000, -47.89350000, 4, TRUE)
AS new
ON DUPLICATE KEY UPDATE
  titulo = new.titulo,
  is_destaque_mapa = new.is_destaque_mapa;

-- ----------------------------------------------------------------------------
-- 5. COLETAS E ITENS (2 pendentes para o mapa + 1 validada com MTR)
-- ----------------------------------------------------------------------------
INSERT INTO coletas (id, gerador_perfil_id, catador_perfil_id, recicladora_empresa_id, localizacao_id, status, foto_url, hash_autenticacao, coletado_em, validado_em) VALUES
  (1, 3, NULL, NULL, 1, 1, NULL, NULL, NULL, NULL),
  (2, 4, NULL, NULL, 2, 1, NULL, NULL, NULL, NULL),
  (3, 2, 1, 3, 3, 6, '/uploads/balanca_lote_003.jpg', 'MTR-DF-2026-9F8A7B6C5D4E', DATE_SUB(NOW(), INTERVAL 2 HOUR), DATE_SUB(NOW(), INTERVAL 1 HOUR))
AS new
ON DUPLICATE KEY UPDATE
  status = new.status;

INSERT INTO coleta_itens (id, coleta_id, material_id, peso_estimado_kg, preco_estimado, peso_validado_kg, pontos_gerados, valor_lote_calculado) VALUES
  -- Coleta 1 (Pendente - Asa Sul): 12 kg alumínio (R$ 90,00) + 45 kg papelão (R$ 33,75) = R$ 123,75 estimados
  (1, 1, 1, 12.00, 90.00, NULL, 0.00, 0.00),
  (2, 1, 4, 45.00, 33.75, NULL, 0.00, 0.00),
  -- Coleta 2 (Pendente - Águas Claras): 20 kg plástico (R$ 56,00) + 35 kg papelão (R$ 26,25) = R$ 82,25 estimados
  (3, 2, 2, 20.00, 56.00, NULL, 0.00, 0.00),
  (4, 2, 4, 35.00, 26.25, NULL, 0.00, 0.00),
  -- Coleta 3 (Validada - Asa Norte): 8 kg alumínio (80 pts, R$ 60,00) + 10 kg plástico (40 pts, R$ 28,00)
  (5, 3, 1, 7.50, 56.25, 8.00, 80.00, 60.00),
  (6, 3, 2, 10.00, 28.00, 10.00, 40.00, 28.00)
AS new
ON DUPLICATE KEY UPDATE
  preco_estimado = new.preco_estimado,
  peso_validado_kg = new.peso_validado_kg,
  pontos_gerados = new.pontos_gerados,
  valor_lote_calculado = new.valor_lote_calculado;

-- ----------------------------------------------------------------------------
-- 6. VOUCHERS E RESGATE ATIVO (Marketplace & Retail Media)
-- ----------------------------------------------------------------------------
INSERT INTO vouchers (id, empresa_id, titulo, regras_uso, valor_desconto, consumo_minimo, custo_pontos, taxa_plataforma_pct, validade_dias, ativo) VALUES
  (1, 4, 'R$ 15,00 de desconto no Café Sustentável', 'Consumo mínimo de R$ 40,00. Válido de terça a sexta.', 15.00, 40.00, 150.00, 1.50, 30, TRUE),
  (2, 1, 'R$ 10,00 OFF em pratos executivos', 'Consumo mínimo de R$ 35,00 no almoço.', 10.00, 35.00, 100.00, 2.00, 30, TRUE)
AS new
ON DUPLICATE KEY UPDATE
  titulo = new.titulo,
  ativo = new.ativo;

-- NOTA: Em produção, `codigo_alfanumerico` é gerado dinamicamente no FastAPI (ex.: secrets);
-- aqui está fixo apenas para ter um cupom previsível para testes e idempotência do seed.
INSERT INTO resgates_voucher (id, voucher_id, perfil_id, codigo_alfanumerico, status, expira_em) VALUES
  (1, 1, 2, 'RECYCLE-DF-2026A', 1, DATE_ADD(NOW(), INTERVAL 30 DAY))
AS new
ON DUPLICATE KEY UPDATE
  status = new.status;

-- ----------------------------------------------------------------------------
-- 7. EXTRATO DE PONTOS (Ledger com paridade exata aos saldos em perfis)
-- ----------------------------------------------------------------------------
INSERT INTO pontuacao_extrato (id, perfil_id, coleta_id, resgate_id, tipo, pontos, descricao) VALUES
  (1, 2, NULL, NULL, 4, 250.00, 'Saldo inicial de histórico pré-piloto'),
  (2, 2, 3, NULL, 1, 120.00, 'Crédito coleta #3 validada na Recicladora Planalto DF (18 kg)'),
  (3, 1, 3, NULL, 2, 28.00, 'Pontuação de catador pela entrega concluída da coleta #3'),
  (4, 2, NULL, 1, 3, -150.00, 'Resgate de voucher Café Sustentável Asa Sul (RECYCLE-DF-2026A)'),
  (5, 3, NULL, NULL, 4, 180.00, 'Saldo inicial de histórico pré-piloto'),
  (6, 4, NULL, NULL, 4, 310.00, 'Saldo inicial de histórico pré-piloto'),
  (7, 6, NULL, NULL, 4, 90.00, 'Saldo inicial de histórico pré-piloto')
AS new
ON DUPLICATE KEY UPDATE
  pontos = new.pontos,
  descricao = new.descricao;

-- ----------------------------------------------------------------------------
-- 8. PAGAMENTO PIX AO CATADOR (Coleta 3 Validada - zero taxas deduzidas)
-- ----------------------------------------------------------------------------
INSERT INTO pagamentos (id, coleta_id, catador_perfil_id, recicladora_empresa_id, chave_pix_destino, link_pix, valor_lote_material, taxa_coleta_pj, bonus_rota, valor_total, status, pago_em) VALUES
  (1, 3, 1, 3, 'joao.catador@recycle.df.br', '00020126520014br.gov.bcb.pix0126joao.catador@recycle.df.br520400005303986540593.005802BR5913JOAO SILVA DF6008BRASILIA62070503***6304ABCD', 88.00, 0.00, 5.00, 93.00, 2, DATE_SUB(NOW(), INTERVAL 55 MINUTE))
AS new
ON DUPLICATE KEY UPDATE
  status = new.status,
  valor_total = new.valor_total;

COMMIT;
