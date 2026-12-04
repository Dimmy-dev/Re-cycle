/**
 * Re-Cycle DF | Cliente HTTP Centralizado (Ponte Front-End <-> FastAPI)
 *
 * Guia rápido de rotas para o desenvolvimento do Backend (Cards 1 a 5):
 *  - GET    /health                      -> Healthcheck (MySQL + API)
 *  - POST   /auth/register               -> Cadastro de usuário (Card 3)
 *  - POST   /auth/login                  -> Login JWT { access_token, user_id, nome, role } (Card 3)
 *  - GET    /auth/me                     -> Dados do perfil autenticado (Card 3)
 *  - GET    /materiais                   -> Catálogo de materiais e preços (Card 4)
 *  - POST   /coletas                     -> Criar coleta { titulo_local?, endereco_texto, regiao_df, itens: [{ material_id, peso_estimado_kg }] } [PF / PJ] (Card 4)
 *  - GET    /coletas/disponiveis?regiao= -> Radar sem GPS [CATADOR / ADMIN] (Card 4)
 *  - GET    /coletas/minhas              -> Coletas EM_ANDAMENTO do catador [CATADOR / ADMIN] (Card 4)
 *  - PATCH  /coletas/{id}/aceitar        -> Aceitar coleta [CATADOR] (Card 4)
 *  - PATCH  /coletas/{id}/concluir       -> Concluir coleta + creditar pontos [CATADOR] (Card 4)
 *  - GET    /vouchers                    -> Listar cupons ativos [PF / PJ / ADMIN] (Card 5)
 *  - POST   /vouchers                    -> Criar cupom { titulo, regras_uso?, valor_desconto, custo_pontos, validade_dias? } [PJ / ADMIN] (Card 5)
 *  - POST   /vouchers/{id}/resgatar      -> Resgatar cupom [PF] (Card 5)
 *  - GET    /vouchers/meus-resgates      -> Cupons resgatados pelo PF [PF] (Card 5)
 */

export const API_BASE_URL = "http://localhost:8000";

const STORAGE_KEYS = {
  TOKEN: "recycle_token",
  USER: "recycle_user",
};

/** Salva token JWT e normaliza dados do TokenResponse ({ access_token, user_id, nome, role }). */
export function saveSession(data) {
  if (!data) return;
  if (data.access_token) {
    localStorage.setItem(STORAGE_KEYS.TOKEN, data.access_token);
  }
  const user = data.user || (
    data.user_id !== undefined
      ? { user_id: data.user_id, nome: data.nome, role: data.role }
      : null
  );
  if (user) {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  }
}

export function getToken() {
  return localStorage.getItem(STORAGE_KEYS.TOKEN);
}

export function getUser() {
  const raw = localStorage.getItem(STORAGE_KEYS.USER);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Limpa sessão local e redireciona para a tela de login. */
export function logout(redirectToLogin = true) {
  localStorage.removeItem(STORAGE_KEYS.TOKEN);
  localStorage.removeItem(STORAGE_KEYS.USER);
  if (redirectToLogin) {
    window.location.href = "./login.html";
  }
}

/** Garante autenticação e (opcionalmente) valida role RBAC na página. */
export function requireAuth(allowedRoles = []) {
  const token = getToken();
  const user = getUser();
  if (!token || !user) {
    logout(true);
    return null;
  }
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    window.location.href = "./index.html";
    return null;
  }
  return user;
}

/** Retorna a rota de destino conforme o role RBAC (1=ADMIN, 2=CATADOR, 3=PF, 4=PJ). */
export function getDashboardByRole(role) {
  const routes = {
    1: "./index.html",
    2: "./catador.html",
    3: "./cidadao.html",
    4: "./empresa.html",
  };
  return routes[Number(role)] || "./index.html";
}

function formatApiError(payload, status) {
  if (typeof payload === "object" && payload !== null && "detail" in payload) {
    if (Array.isArray(payload.detail)) {
      return payload.detail
        .map((item) => item?.msg || JSON.stringify(item))
        .join(" | ");
    }
    if (typeof payload.detail === "string") {
      return payload.detail;
    }
  }
  return `Erro HTTP ${status}`;
}

/**
 * Wrapper fetch centralizado:
 * - Injeta Content-Type: application/json
 * - Injeta Authorization: Bearer <token> quando autenticado
 * - Redireciona para login.html se o backend responder 401 Unauthorized (exceto nas rotas de auth)
 */
export async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const isAuthEndpoint =
    endpoint === "/auth/login" || endpoint === "/auth/register";

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

  if (response.status === 401 && !isAuthEndpoint) {
    logout(true);
    throw new Error("Sessão expirada ou não autorizada (401).");
  }

  if (!response.ok) {
    throw new Error(formatApiError(payload, response.status));
  }

  return payload;
}

/** Contratos prontos por domínio para uso nas telas (Cards 7 a 10). */
export const api = {
  // Saúde da API (já ativo no backend)
  checkHealth: () => apiFetch("/health", { method: "GET" }),

  // Card 3: Autenticação & RBAC
  register: (body) =>
    apiFetch("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  login: (body) =>
    apiFetch("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  getMe: () => apiFetch("/auth/me", { method: "GET" }),

  // Card 4: Materiais e Fluxo de Coletas (Sem GPS)
  listarMateriais: () => apiFetch("/materiais", { method: "GET" }),
  criarColeta: (body) =>
    apiFetch("/coletas", { method: "POST", body: JSON.stringify(body) }),
  listarColetasDisponiveis: (regiao = "") => {
    const query = regiao ? `?regiao=${encodeURIComponent(regiao)}` : "";
    return apiFetch(`/coletas/disponiveis${query}`, { method: "GET" });
  },
  listarMinhasColetas: () => apiFetch("/coletas/minhas", { method: "GET" }),
  aceitarColeta: (id) => apiFetch(`/coletas/${id}/aceitar`, { method: "PATCH" }),
  concluirColeta: (id) =>
    apiFetch(`/coletas/${id}/concluir`, { method: "PATCH" }),

  // Card 5: Marketplace de Cupons
  listarVouchers: () => apiFetch("/vouchers", { method: "GET" }),
  criarVoucher: (body) =>
    apiFetch("/vouchers", { method: "POST", body: JSON.stringify(body) }),
  resgatarVoucher: (id) =>
    apiFetch(`/vouchers/${id}/resgatar`, { method: "POST" }),
  listarMeusResgates: () =>
    apiFetch("/vouchers/meus-resgates", { method: "GET" }),
};
