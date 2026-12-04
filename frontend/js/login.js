import { api, saveSession, getDashboardByRole } from "./api.js";

const tabEntrar = document.getElementById("tab-entrar");
const tabCriar = document.getElementById("tab-criar");
const panelEntrar = document.getElementById("panel-entrar");
const panelCriar = document.getElementById("panel-criar");
const feedback = document.getElementById("form-feedback");
const registerRole = document.getElementById("register-role");
const nomeFantasiaGroup = document.getElementById("register-nome-fantasia-group");
const actionButtons = document.querySelectorAll('button[type="submit"]');
let isAuthenticating = false;

function showFeedback(message, isError = false) {
  if (!feedback) return;
  feedback.textContent = message;
  feedback.classList.remove(
    "hidden",
    "bg-canvas-bg",
    "text-deep-slate",
    "bg-error-container",
    "text-on-error-container",
    "border-error"
  );
  if (isError) {
    feedback.classList.add("bg-error-container", "text-on-error-container", "border-error");
  } else {
    feedback.classList.add("bg-canvas-bg", "text-deep-slate");
  }
}

function setBusy(isBusy) {
  actionButtons.forEach((btn) => {
    btn.disabled = isBusy;
    btn.classList.toggle("opacity-60", isBusy);
    btn.classList.toggle("cursor-not-allowed", isBusy);
  });
}

function setFieldError(inputId, errorId, message) {
  const input = document.getElementById(inputId);
  const errEl = document.getElementById(errorId);
  if (errEl) errEl.textContent = message || "";
  if (input) {
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }
}

function activateTab(activeTab, inactiveTab, activePanel, inactivePanel) {
  activeTab.setAttribute("aria-selected", "true");
  activeTab.setAttribute("tabindex", "0");
  activeTab.classList.add("text-deep-slate", "border-sage-green");
  activeTab.classList.remove("text-muted-ink", "border-transparent");

  inactiveTab.setAttribute("aria-selected", "false");
  inactiveTab.setAttribute("tabindex", "-1");
  inactiveTab.classList.add("text-muted-ink", "border-transparent");
  inactiveTab.classList.remove("text-deep-slate", "border-sage-green");

  activePanel.removeAttribute("hidden");
  inactivePanel.setAttribute("hidden", "");
  if (feedback) feedback.classList.add("hidden");
}

if (tabEntrar && tabCriar && panelEntrar && panelCriar) {
  tabEntrar.addEventListener("click", () => activateTab(tabEntrar, tabCriar, panelEntrar, panelCriar));
  tabCriar.addEventListener("click", () => activateTab(tabCriar, tabEntrar, panelCriar, panelEntrar));
}

if (registerRole && nomeFantasiaGroup) {
  registerRole.addEventListener("change", () => {
    const isPJ = registerRole.value === "4";
    nomeFantasiaGroup.classList.toggle("hidden", !isPJ);
    nomeFantasiaGroup.classList.toggle("flex", isPJ);
  });
}

function wirePasswordToggle(buttonId, inputId) {
  const btn = document.getElementById(buttonId);
  const input = document.getElementById(inputId);
  if (!btn || !input) return;
  btn.addEventListener("click", () => {
    const isPassword = input.getAttribute("type") === "password";
    input.setAttribute("type", isPassword ? "text" : "password");
    btn.setAttribute("aria-pressed", isPassword ? "true" : "false");
    const label = btn.querySelector("span");
    if (label) label.textContent = isPassword ? "Ocultar" : "Mostrar";
  });
}

wirePasswordToggle("toggle-login-password", "login-password");
wirePasswordToggle("toggle-register-password", "register-password");

async function authenticateAndRedirect(promise, loadingText) {
  isAuthenticating = true;
  setBusy(true);
  showFeedback(loadingText, false);
  try {
    const data = await promise;
    saveSession(data);
    showFeedback(`Bem-vindo(a), ${data.nome}. Redirecionando...`, false);
    window.location.href = getDashboardByRole(data.role);
  } catch (err) {
    showFeedback(err.message || "Falha ao autenticar.", true);
  } finally {
    isAuthenticating = false;
    setBusy(false);
  }
}

const loginForm = document.getElementById("login-form");
if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = (document.getElementById("login-email").value || "").trim();
    const senha = document.getElementById("login-password").value || "";

    let valid = true;
    if (!email || !email.includes("@")) {
      setFieldError("login-email", "login-email-error", "Informe um e-mail válido.");
      valid = false;
    } else {
      setFieldError("login-email", "login-email-error", "");
    }

    if (!senha) {
      setFieldError("login-password", "login-password-error", "Informe sua senha.");
      valid = false;
    } else {
      setFieldError("login-password", "login-password-error", "");
    }

    if (!valid) return;
    await authenticateAndRedirect(api.login({ email, senha }), "Validando credenciais...");
  });
}

const registerForm = document.getElementById("register-form");
if (registerForm) {
  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const nome = (document.getElementById("register-nome").value || "").trim();
    const role = Number(document.getElementById("register-role").value);
    const nomeFantasia = (document.getElementById("register-nome-fantasia").value || "").trim();
    const email = (document.getElementById("register-email").value || "").trim();
    const senha = document.getElementById("register-password").value || "";

    let valid = true;
    if (nome.length < 2) {
      setFieldError("register-nome", "register-nome-error", "Informe seu nome (mín. 2 caracteres).");
      valid = false;
    } else {
      setFieldError("register-nome", "register-nome-error", "");
    }

    if (!email || !email.includes("@")) {
      setFieldError("register-email", "register-email-error", "Informe um e-mail válido.");
      valid = false;
    } else {
      setFieldError("register-email", "register-email-error", "");
    }

    if (senha.length < 4) {
      setFieldError("register-password", "register-password-error", "A senha deve ter pelo menos 4 caracteres.");
      valid = false;
    } else {
      setFieldError("register-password", "register-password-error", "");
    }

    if (!valid) return;

    const payload = { nome, email, senha, role };
    if (role === 4 && nomeFantasia) {
      payload.nome_fantasia = nomeFantasia;
    }

    await authenticateAndRedirect(api.register(payload), "Criando conta...");
  });
}

const DEMO_SHORTCUTS = {
  "1": { label: "Catador", email: "catador@recycle.df.br" },
  "2": { label: "Cidadão", email: "cidadao@recycle.df.br" },
  "3": { label: "Empresa", email: "restaurante@recycle.df.br" },
};

document.addEventListener("keydown", (event) => {
  if (isAuthenticating || event.ctrlKey || event.altKey || event.metaKey) return;

  const targetTag = event.target?.tagName;
  if (
    targetTag === "INPUT" ||
    targetTag === "TEXTAREA" ||
    targetTag === "SELECT" ||
    event.target?.isContentEditable
  ) {
    return;
  }

  const shortcut = DEMO_SHORTCUTS[event.key];
  if (!shortcut) return;

  if (tabEntrar && tabCriar && panelEntrar && panelCriar) {
    activateTab(tabEntrar, tabCriar, panelEntrar, panelCriar);
  }

  const emailInput = document.getElementById("login-email");
  const passInput = document.getElementById("login-password");
  if (emailInput) emailInput.value = shortcut.email;
  if (passInput) passInput.value = "secret";

  setFieldError("login-email", "login-email-error", "");
  setFieldError("login-password", "login-password-error", "");
  showFeedback(`Perfil ${shortcut.label} preenchido. Clique em "Acessar conta".`, false);

  const submitBtn = document.querySelector('#login-form button[type="submit"]');
  if (submitBtn) submitBtn.focus();
});
