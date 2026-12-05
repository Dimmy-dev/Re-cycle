import { api, requireAuth, logout } from "./api.js";

const sessionUser = requireAuth([4, 1]);

if (sessionUser) {
  const empresaNomeEl = document.getElementById("empresa-nome");
  const heroEmpresaNomeEl = document.getElementById("hero-empresa-nome");
  const userInitialsEl = document.getElementById("user-initials");
  const planoSaasEl = document.getElementById("plano-saas");
  const seloVerdeEl = document.getElementById("selo-verde");
  const seloBadgeEl = document.getElementById("selo-badge");
  const heroCuponsEl = document.getElementById("hero-cupons");
  const logoutBtn = document.getElementById("btn-logout");

  const voucherForm = document.getElementById("voucher-form");
  const tituloInput = document.getElementById("voucher-titulo");
  const descontoInput = document.getElementById("voucher-desconto");
  const custoInput = document.getElementById("voucher-custo");
  const validadeInput = document.getElementById("voucher-validade");
  const regrasInput = document.getElementById("voucher-regras");
  const criarBtn = document.getElementById("btn-criar-voucher");

  const feedbackBox = document.getElementById("voucher-feedback");
  const feedbackText = document.getElementById("voucher-feedback-text");
  const fecharFeedbackBtn = document.getElementById("btn-fechar-feedback");

  const previewBox = document.getElementById("voucher-preview");
  const previewText = document.getElementById("voucher-preview-text");

  const vouchersListEl = document.getElementById("empresa-vouchers-list");
  const vouchersCountEl = document.getElementById("empresa-vouchers-count");

  const PLANOS = {
    0: "Plano Gratuito",
    1: "Plano Mensal Básico (R$ 99/mês)",
    2: "Plano Mensal Pro (R$ 299/mês)",
  };

  let empresaIdAtual = null;
  let toastTimer = null;

  function getInitials(name, fallback = "PJ") {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return fallback;
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function setEmpresaHeader(name) {
    const label = name || "Empresa Parceira";
    if (empresaNomeEl) empresaNomeEl.textContent = label;
    if (heroEmpresaNomeEl) heroEmpresaNomeEl.textContent = label;
    if (userInitialsEl) userInitialsEl.textContent = getInitials(label, "PJ");
  }

  setEmpresaHeader(sessionUser.nome);

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => logout(true));
  }

  function hideFeedback() {
    if (!feedbackBox) return;
    feedbackBox.classList.add("hidden");
    feedbackBox.classList.remove("flex");
  }

  if (fecharFeedbackBtn) {
    fecharFeedbackBtn.addEventListener("click", hideFeedback);
  }

  function formatBRL(value) {
    return Number(value || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function formatPts(value) {
    return `${Number(value || 0).toLocaleString("pt-BR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })} pts`;
  }

  function showFeedback(text, isError = false) {
    if (!feedbackBox || !feedbackText) return;
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }

    feedbackText.textContent = text;
    feedbackBox.classList.remove(
      "hidden",
      "border-l-recycle-green",
      "border-l-error",
      "bg-card-surface",
      "bg-error-tint",
      "text-deep-slate",
      "text-on-error"
    );
    feedbackBox.classList.add("flex");

    if (isError) {
      feedbackBox.classList.add("border-l-error", "bg-error-tint", "text-on-error");
    } else {
      feedbackBox.classList.add("border-l-recycle-green", "bg-card-surface", "text-deep-slate");
      toastTimer = setTimeout(hideFeedback, 6000);
    }
  }

  function clearChildren(node) {
    while (node && node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function updateVoucherPreview() {
    if (!previewBox || !previewText) return;
    const desconto = Number(descontoInput?.value || 0);
    const custo = Number(custoInput?.value || 0);
    const validade = Number(validadeInput?.value || 30);

    if (Number.isNaN(desconto) || desconto <= 0 || Number.isNaN(custo) || custo <= 0) {
      previewBox.classList.add("hidden");
      return;
    }

    previewText.textContent =
      `Prévia: ${formatBRL(desconto)} de desconto · ${formatPts(custo)} · validade de ${validade} dias`;
    previewBox.classList.remove("hidden");
  }

  function createSkeletonCard() {
    const card = document.createElement("div");
    card.className = "dashboard-card p-5 space-y-3 animate-pulse min-h-[168px] flex flex-col justify-between";
    card.setAttribute("aria-hidden", "true");

    const top = document.createElement("div");
    top.className = "flex justify-between gap-3";
    const l = document.createElement("div");
    l.className = "h-5 w-36 bg-slate-200 rounded-sm";
    const r = document.createElement("div");
    r.className = "h-6 w-16 bg-slate-200 rounded-sm";
    top.appendChild(l);
    top.appendChild(r);

    const mid = document.createElement("div");
    mid.className = "h-4 w-4/5 bg-slate-100 rounded-sm";

    const foot = document.createElement("div");
    foot.className = "h-4 w-2/3 bg-slate-100 rounded-sm mt-auto";

    card.appendChild(top);
    card.appendChild(mid);
    card.appendChild(foot);
    return card;
  }

  function renderLoadingSkeletons() {
    if (!vouchersListEl) return;
    clearChildren(vouchersListEl);
    vouchersListEl.appendChild(createSkeletonCard());
    vouchersListEl.appendChild(createSkeletonCard());
  }

  function renderVouchers(vouchers) {
    if (!vouchersListEl) return;
    clearChildren(vouchersListEl);

    const filtrados =
      sessionUser.role === 4 && empresaIdAtual !== null
        ? vouchers.filter((v) => Number(v.empresa_id) === Number(empresaIdAtual))
        : vouchers;

    const total = filtrados ? filtrados.length : 0;
    if (vouchersCountEl) {
      vouchersCountEl.textContent = total === 1 ? "1 cupom ativo" : `${total} cupons ativos`;
    }
    if (heroCuponsEl) {
      heroCuponsEl.textContent = String(total);
    }

    if (total === 0) {
      const empty = document.createElement("div");
      empty.className = "col-span-full dashboard-card p-6 text-center space-y-1";
      const t = document.createElement("p");
      t.className = "font-display font-bold text-base text-deep-slate";
      t.textContent = "Nenhum cupom ativo cadastrado ainda";
      const d = document.createElement("p");
      d.className = "text-sm text-muted-ink";
      d.textContent = "Use o formulário ao lado para publicar o primeiro cupom da sua empresa.";
      empty.appendChild(t);
      empty.appendChild(d);
      vouchersListEl.appendChild(empty);
      return;
    }

    filtrados.forEach((v) => {
      const card = document.createElement("article");
      card.className = "dashboard-card dashboard-card-interactive p-5 flex flex-col gap-3 h-full";

      // Topo: #ID + Título | Desconto em destaque
      const headerRow = document.createElement("div");
      headerRow.className = "flex items-start justify-between gap-3";

      const titleGroup = document.createElement("div");
      titleGroup.className = "min-w-0 space-y-0.5";

      const idEl = document.createElement("p");
      idEl.className = "text-xs font-bold text-muted-ink tabular-nums";
      idEl.textContent = `Cupom #${v.id}`;

      const titleEl = document.createElement("h3");
      titleEl.className = "font-display font-bold text-base text-deep-slate leading-snug";
      titleEl.textContent = v.titulo;

      titleGroup.appendChild(idEl);
      titleGroup.appendChild(titleEl);

      const descontoGroup = document.createElement("div");
      descontoGroup.className = "shrink-0 text-right";

      const descontoVal = document.createElement("p");
      descontoVal.className = "font-display font-black text-xl text-recycle-green leading-none tabular-nums";
      descontoVal.textContent = formatBRL(v.valor_desconto);

      const descontoLbl = document.createElement("p");
      descontoLbl.className = "text-[11px] font-bold text-muted-ink mt-1";
      descontoLbl.textContent = "de desconto";

      descontoGroup.appendChild(descontoVal);
      descontoGroup.appendChild(descontoLbl);

      headerRow.appendChild(titleGroup);
      headerRow.appendChild(descontoGroup);

      // Regras de uso
      const regrasEl = document.createElement("p");
      regrasEl.className = "text-xs sm:text-sm text-muted-ink text-pretty";
      regrasEl.textContent = v.regras_uso ? v.regras_uso : "Sem regras adicionais de consumo.";

      // Rodapé ancorado na base
      const footer = document.createElement("div");
      footer.className = "mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs tabular-nums";

      const custoEl = document.createElement("span");
      custoEl.className = "font-bold text-deep-slate";
      custoEl.textContent = `Custo: ${formatPts(v.custo_pontos)}`;

      const validadeEl = document.createElement("span");
      validadeEl.className = "text-muted-ink";
      validadeEl.textContent = `Validade: ${v.validade_dias} dias`;

      footer.appendChild(custoEl);
      footer.appendChild(validadeEl);

      card.appendChild(headerRow);
      card.appendChild(regrasEl);
      card.appendChild(footer);
      vouchersListEl.appendChild(card);
    });
  }

  async function carregarVouchers() {
    renderLoadingSkeletons();
    try {
      const vouchers = await api.listarVouchers();
      renderVouchers(vouchers);
    } catch (err) {
      clearChildren(vouchersListEl);
      showFeedback(`Erro ao carregar cupons: ${err.message}`, true);
    }
  }

  [descontoInput, custoInput, validadeInput].forEach((input) => {
    if (input) {
      input.addEventListener("input", updateVoucherPreview);
    }
  });

  if (voucherForm) {
    voucherForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const titulo = (tituloInput.value || "").trim();
      const valorDesconto = Number(descontoInput.value);
      const custoPontos = Number(custoInput.value);
      const validadeDias = Number(validadeInput.value || 30);
      const regrasUso = (regrasInput.value || "").trim();

      if (titulo.length < 3 || Number.isNaN(valorDesconto) || valorDesconto <= 0 || Number.isNaN(custoPontos) || custoPontos <= 0) {
        showFeedback("Preencha título (mín. 3 caracteres), desconto > 0 e custo em pontos > 0.", true);
        return;
      }

      criarBtn.disabled = true;
      criarBtn.textContent = "Publicando cupom...";

      const payload = {
        titulo,
        valor_desconto: valorDesconto,
        custo_pontos: custoPontos,
        validade_dias: validadeDias,
      };
      if (regrasUso) {
        payload.regras_uso = regrasUso;
      }

      try {
        const res = await api.criarVoucher(payload);
        showFeedback(
          `${res.mensagem} Cupom #${res.voucher_id}: "${res.titulo}" (${formatPts(res.custo_pontos)}).`,
          false
        );
        voucherForm.reset();
        if (validadeInput) validadeInput.value = "30";
        updateVoucherPreview();
        await carregarVouchers();
      } catch (err) {
        showFeedback(err.message || "Erro ao cadastrar cupom.", true);
      } finally {
        criarBtn.disabled = false;
        criarBtn.textContent = "Publicar Novo Cupom";
      }
    });
  }

  // Carga inicial
  (async () => {
    try {
      const me = await api.getMe();
      empresaIdAtual = me?.empresa_id ?? null;

      setEmpresaHeader(me?.nome_fantasia || me?.nome || sessionUser.nome);

      if (planoSaasEl) {
        const planoTexto = PLANOS[Number(me?.plano_saas)] || "Plano Mensal Ativo";
        planoSaasEl.textContent = planoTexto;
      }

      if (seloVerdeEl && seloBadgeEl) {
        seloBadgeEl.classList.remove(
          "bg-white/10",
          "border-white/20",
          "text-white",
          "bg-recycle-green/25",
          "border-recycle-green/60",
          "bg-warm-amber/25",
          "border-warm-amber/60"
        );

        if (me?.selo_verde) {
          seloVerdeEl.textContent = "Selo Ativo · Comércio Amigo do Catador";
          seloBadgeEl.classList.add("bg-recycle-green/25", "border-recycle-green/60", "text-white");
        } else {
          seloVerdeEl.textContent = "Selo Verde · Pendente";
          seloBadgeEl.classList.add("bg-warm-amber/25", "border-warm-amber/60", "text-white");
        }
      }
    } catch (err) {
      showFeedback(`Erro ao carregar dados da empresa: ${err.message}`, true);
    }

    await carregarVouchers();
  })();
}
