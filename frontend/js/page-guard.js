import { api, requireAuth, logout, getDashboardByRole } from "./api.js";

const ROLE_LABELS = {
  1: "ADMIN",
  2: "CATADOR",
  3: "PF (Cidadão)",
  4: "PJ (Empresa)",
};

const rawRoles = document.body.dataset.allowedRoles || "";
const allowedRoles = rawRoles
  .split(",")
  .map((r) => Number(r.trim()))
  .filter((n) => !Number.isNaN(n) && n > 0);

const sessionUser = requireAuth(allowedRoles);

if (sessionUser) {
  const userInfoEl = document.getElementById("user-info");
  const authStatusEl = document.getElementById("auth-status");
  const logoutBtn = document.getElementById("btn-logout");
  const goDashboardLink = document.getElementById("btn-go-dashboard");
  const healthBtn = document.getElementById("btn-test-health");
  const healthOutput = document.getElementById("health-output");

  if (userInfoEl) {
    const roleLabel = ROLE_LABELS[sessionUser.role] || `Role ${sessionUser.role}`;
    userInfoEl.textContent = `Sessão local: ${sessionUser.nome} (${roleLabel})`;
  }

  if (goDashboardLink) {
    goDashboardLink.setAttribute("href", getDashboardByRole(sessionUser.role));
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => logout(true));
  }

  if (healthBtn && healthOutput) {
    healthBtn.addEventListener("click", async () => {
      healthOutput.textContent = "Conectando ao backend...";
      try {
        const data = await api.checkHealth();
        healthOutput.textContent = JSON.stringify(data, null, 2);
      } catch (err) {
        healthOutput.textContent = `Falha na conexão: ${err.message}`;
      }
    });
  }

  // Valida o JWT no backend (GET /auth/me) e atualiza dados reais do MySQL
  (async () => {
    if (authStatusEl) authStatusEl.textContent = "Validando token com GET /auth/me...";
    try {
      const me = await api.getMe();
      if (userInfoEl) {
        const roleLabel = ROLE_LABELS[me.role] || `Role ${me.role}`;
        const extras =
          me.role === 4 && me.nome_fantasia
            ? ` | Empresa: ${me.nome_fantasia}`
            : ` | Pontos: ${me.saldo_pontos ?? 0}`;
        userInfoEl.textContent = `${me.nome} (${roleLabel}) — ${me.email}${extras}`;
      }
      if (authStatusEl) authStatusEl.textContent = "Autenticação validada no backend (GET /auth/me OK).";
    } catch (err) {
      if (authStatusEl) {
        authStatusEl.textContent = `Backend offline ou indisponível (${err.message}). Exibindo sessão local.`;
      }
    }
  })();
}
