import { api, requireAuth, logout } from "./api.js";

const sessionUser = requireAuth([4, 1]);

if (sessionUser) {
  const empresaNomeEl = document.getElementById("empresa-nome");
  const planoSaasEl = document.getElementById("plano-saas");
  const seloVerdeEl = document.getElementById("selo-verde");
  const logoutBtn = document.getElementById("btn-logout");

  const voucherForm = document.getElementById("voucher-form");
  const tituloInput = document.getElementById("voucher-titulo");
  const descontoInput = document.getElementById("voucher-desconto");
  const custoInput = document.getElementById("voucher-custo");
  const validadeInput = document.getElementById("voucher-validade");
  const regrasInput = document.getElementById("voucher-regras");
  const criarBtn = document.getElementById("btn-criar-voucher");
  const feedbackEl = document.getElementById("voucher-feedback");

  const vouchersListEl = document.getElementById("empresa-vouchers-list");

  const PLANOS = {
    0: "Plano Gratuito",
    1: "Plano Mensal Básico (R$ 99/mês)",
    2: "Plano Mensal Pro (R$ 299/mês)",
  };

  let empresaIdAtual = null;

  if (empresaNomeEl) {
    empresaNomeEl.textContent = sessionUser.nome || "Empresa Parceira";
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => logout(true));
  }

  function showFeedback(text, isError = false) {
    if (!feedbackEl) return;
    feedbackEl.textContent = text;
    feedbackEl.style.borderColor = isError ? "#BA1A1A" : "var(--color-primary)";
    feedbackEl.hidden = false;
  }

  function clearChildren(node) {
    while (node && node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function renderVouchers(vouchers) {
    if (!vouchersListEl) return;
    clearChildren(vouchersListEl);

    const filtrados =
      sessionUser.role === 4 && empresaIdAtual !== null
        ? vouchers.filter((v) => Number(v.empresa_id) === Number(empresaIdAtual))
        : vouchers;

    if (!filtrados || filtrados.length === 0) {
      const p = document.createElement("p");
      p.textContent = "Nenhum cupom ativo cadastrado pela sua empresa ainda.";
      vouchersListEl.appendChild(p);
      return;
    }

    filtrados.forEach((v) => {
      const card = document.createElement("article");
      card.className = "status-box";
      card.style.display = "flex";
      card.style.flexDirection = "column";
      card.style.gap = "0.25rem";

      const title = document.createElement("strong");
      title.textContent = `#${v.id} — ${v.titulo}`;

      const info = document.createElement("p");
      info.textContent = `Desconto: R$ ${Number(v.valor_desconto).toFixed(2)} | Custo: ${Number(v.custo_pontos).toFixed(0)} pts | Validade: ${v.validade_dias} dias`;

      const regras = document.createElement("p");
      regras.textContent = v.regras_uso ? `Regras: ${v.regras_uso}` : "Sem regras adicionais.";

      card.appendChild(title);
      card.appendChild(info);
      card.appendChild(regras);
      vouchersListEl.appendChild(card);
    });
  }

  async function carregarVouchers() {
    try {
      const vouchers = await api.listarVouchers();
      renderVouchers(vouchers);
    } catch (err) {
      showFeedback(`Erro ao carregar cupons: ${err.message}`, true);
    }
  }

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
          `${res.mensagem} Cupom #${res.voucher_id}: "${res.titulo}" (${Number(res.custo_pontos).toFixed(0)} pts).`,
          false
        );
        voucherForm.reset();
        if (validadeInput) validadeInput.value = "30";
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

      if (empresaNomeEl) {
        const display = me?.nome_fantasia || me?.nome || sessionUser.nome;
        empresaNomeEl.textContent = `${display} (${me?.email || ""})`;
      }

      if (planoSaasEl) {
        const planoTexto = PLANOS[Number(me?.plano_saas)] || "Plano Mensal Ativo";
        planoSaasEl.textContent = planoTexto;
      }

      if (seloVerdeEl) {
        seloVerdeEl.textContent = me?.selo_verde
          ? 'Selo Ativo: "Comércio Amigo do Catador"'
          : "Selo Verde: Pendente";
      }
    } catch (err) {
      showFeedback(`Erro ao carregar dados da empresa: ${err.message}`, true);
    }

    await carregarVouchers();
  })();
}
