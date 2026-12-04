-- ============================================================================
-- Re-cycle DF | Massa de Dados Demo (v2)
-- Pré-requisito: executar db_v2.sql antes
-- ============================================================================

USE re_cycle;

START TRANSACTION;

-- 1. MATERIAIS
INSERT INTO materiais (id, nome, pontos_por_kg, preco_kg_referencia, ativo) VALUES
  (1, 'Alumínio (Latinhas)', 10.00, 7.50, TRUE),
  (2, 'Plástico (PET / PEAD)', 4.00, 2.80, TRUE),
  (3, 'Papelão e Aparas', 2.00, 0.75, TRUE),
  (4, 'Metais Ferrosos', 2.00, 1.20, TRUE),
  (5, 'Vidro Limpo', 1.00, 0.35, TRUE);

-- 2. PERFIS (1=ADMIN, 2=CATADOR, 3=PF, 4=PJ) | Senha padrão: "secret"
INSERT INTO perfis (id, nome, email, senha_hash, role, cpf_cnpj, telefone, saldo_pontos, ativo) VALUES
  (1, 'Admin Re-Cycle', 'admin@recycle.df.br', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 1, '000.000.000-00', '(61) 99999-0000', 0.00, TRUE),
  (2, 'João Silva (Catador)', 'catador@recycle.df.br', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 2, '111.222.333-44', '(61) 99999-1001', 0.00, TRUE),
  (3, 'Maria Oliveira (Cidadã)', 'cidadao@recycle.df.br', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 3, '222.333.444-55', '(61) 99999-1002', 200.00, TRUE),
  (4, 'Restaurante Cerrado Verde', 'restaurante@recycle.df.br', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 4, '12.345.678/0001-90', '(61) 3333-2001', 0.00, TRUE),
  (5, 'Café Sustentável Asa Sul', 'cafe@recycle.df.br', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 4, '45.678.901/0001-30', '(61) 3333-4001', 0.00, TRUE);

-- 3. EMPRESAS PARCEIRAS (Financiam o App via mensalidade)
INSERT INTO empresas (id, perfil_id, razao_social, nome_fantasia, cnpj, plano_saas, selo_verde) VALUES
  (1, 4, 'Cerrado Verde Alimentos Ltda', 'Restaurante Cerrado Verde', '12.345.678/0001-90', 2, TRUE),
  (2, 5, 'Café Sustentável Brasília ME', 'Café Sustentável Asa Sul', '45.678.901/0001-30', 1, TRUE);

-- 4. LOCALIZAÇÕES NO DF
INSERT INTO localizacoes (id, perfil_id, titulo, endereco_texto, regiao_df) VALUES
  (1, 4, 'Restaurante Cerrado Verde', 'CLS 204 Bloco A Loja 12', 'Asa Sul'),
  (2, 3, 'Residência Maria Oliveira', 'Av. das Araucárias, Lote 1500', 'Águas Claras'),
  (3, 3, 'Portaria Cond. Central', 'Quadra C 01 Lote 10', 'Taguatinga'),
  (4, 3, 'Bloco D - Área Comum', 'SQN 308 Bloco D', 'Asa Norte');

-- 5. COLETAS (3 disponíveis para o radar + 1 concluída para histórico)
INSERT INTO coletas (id, gerador_perfil_id, catador_perfil_id, localizacao_id, status, aceito_em, concluido_em) VALUES
  (1, 4, NULL, 1, 1, NULL, NULL),
  (2, 3, NULL, 2, 1, NULL, NULL),
  (3, 3, NULL, 3, 1, NULL, NULL),
  (4, 3, 2, 4, 3, DATE_SUB(NOW(), INTERVAL 3 HOUR), DATE_SUB(NOW(), INTERVAL 2 HOUR));

-- 6. ITENS DAS COLETAS
INSERT INTO coleta_itens (id, coleta_id, material_id, peso_estimado_kg, preco_estimado, pontos_gerados) VALUES
  -- Coleta 1 (Asa Sul - Disponível): 10kg Alumínio (R$ 75,00) + 30kg Papelão (R$ 22,50)
  (1, 1, 1, 10.00, 75.00, 100.00),
  (2, 1, 3, 30.00, 22.50, 60.00),
  -- Coleta 2 (Águas Claras - Disponível): 15kg Plástico (R$ 42,00)
  (3, 2, 2, 15.00, 42.00, 60.00),
  -- Coleta 3 (Taguatinga - Disponível): 20kg Papelão (R$ 15,00) + 5kg Alumínio (R$ 37,50)
  (4, 3, 3, 20.00, 15.00, 40.00),
  (5, 3, 1, 5.00, 37.50, 50.00),
  -- Coleta 4 (Asa Norte - Concluída): 10kg Alumínio (100 pts)
  (6, 4, 1, 10.00, 75.00, 100.00);

-- 7. VOUCHERS ATIVOS
INSERT INTO vouchers (id, empresa_id, titulo, regras_uso, valor_desconto, custo_pontos, validade_dias, ativo) VALUES
  (1, 2, 'R$ 15,00 OFF no Café Sustentável', 'Consumo mínimo de R$ 40,00. Válido de terça a sexta.', 15.00, 150.00, 30, TRUE),
  (2, 1, 'R$ 10,00 OFF no Almoço Executivo', 'Válido para pratos executivos de segunda a sexta.', 10.00, 100.00, 30, TRUE);

-- 8. EXTRATO INICIAL DA CIDADÃ (Saldo = 200.00)
INSERT INTO pontuacao_extrato (id, perfil_id, coleta_id, resgate_id, tipo, pontos, descricao) VALUES
  (1, 3, NULL, NULL, 3, 100.00, 'Bônus de boas-vindas Re-Cycle DF'),
  (2, 3, 4, NULL, 1, 100.00, 'Coleta #4 validada pelo catador João Silva');

COMMIT;