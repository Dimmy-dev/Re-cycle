import { api, requireAuth, logout } from "./api.js";

const sessionUser = requireAuth([3, 1]);

if (sessionUser) {
  const userNameEl = document.getElementById("user-name");
  const saldoEl = document.getElementById("saldo-pontos");
  const logoutBtn = document.getElementById("btn-logout");

  const descarteForm = document.getElementById("descarte-form");
  const materialSelect = document.getElementById("material-id");
  const pesoInput = document.getElementById("peso-estimado");
  const regiaoSelect = document.getElementById("regiao-df");
  const tituloInput = document.getElementById("titulo-local");
  const enderecoInput = document.getElementById("endereco-texto");
  const descarteBtn = document.getElementById("btn-descartar");
  const descarteFeedback = document.getElementById("descarte-feedback");

  const vouchersList = document.getElementById("vouchers-list");
  const resgateFeedback = document.getElementById("resgate-feedback");
  const resgatesList = document.getElementById("resgates-list");

  let saldoAtual = 0;

  if (userNameEl) {
    userNameEl.textContent = sessionUser.nome || "Cidadão";
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => logout(true));
  }

  function updateSaldo(valor) {
    saldoAtual = Number(valor || 0);
    if (saldoEl) {
      saldoEl.textContent = `${saldoAtual.toFixed(2)} pts`;
    }
  }

  function setStatus(el, text, isError = false) {
    if (!el) return;
    el.textContent = text;
    el.style.borderColor = isError ? "#BA1A1A" : "var(--color-primary)";
    el.hidden = false;
  }

  function clearChildren(node) {
    while (node && node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function renderMateriais(materiais) {
    if (!materialSelect) return;
    clearChildren(materialSelect);

    if (!materiais || materiais.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "Nenhum material ativo encontrado";
      materialSelect.appendChild(opt);
      return;
    }

    materiais.forEach((mat) => {
      const opt = document.createElement("option");
      opt.value = String(mat.id);
      const pts = Number(mat.pontos_por_kg).toFixed(2);
      const preco = Number(mat.preco_kg_referencia).toFixed(2);
      opt.textContent = `${mat.nome} (${pts} pts/kg | Ref. R$ ${preco}/kg)`;
      materialSelect.appendChild(opt);
    });
  }

  function renderVouchers(vouchers) {
    if (!vouchersList) return;
    clearChildren(vouchersList);

    if (!vouchers || vouchers.length === 0) {
      const p = document.createElement("p");
      p.textContent = "Nenhum cupom ativo no momento.";
      vouchersList.appendChild(p);
      return;
    }

    vouchers.forEach((v) => {
      const card = document.createElement("article");
      card.className = "status-box";

      const title = document.createElement("strong");
      title.textContent = v.titulo;

      const empresa = document.createElement("p");
      empresa.textContent = `Empresa: ${v.empresa_nome} | Desconto: R$ ${Number(v.valor_desconto).toFixed(2)} | Custo: ${Number(v.custo_pontos).toFixed(0)} pts`;

      const regras = document.createElement("p");
      regras.textContent = v.regras_uso ? `Regras: ${v.regras_uso}` : `Validade: ${v.validade_dias} dias`;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = `Resgatar (${Number(v.custo_pontos).toFixed(0)} pts)`;
      btn.style.marginTop = "0.5rem";

      btn.addEventListener("click", async () => {
        btn.disabled = true;
        const originalText = btn.textContent;
        btn.textContent = "Resgatando...";
        try {
          const res = await api.resgatarVoucher(v.id);
          updateSaldo(res.saldo_restante);
          setStatus(
            resgateFeedback,
            `Cupom resgatado! Código: ${res.codigo_alfanumerico} | ${res.voucher_titulo} (${res.empresa_nome}) | Saldo restante: ${Number(res.saldo_restante).toFixed(2)} pts`,
            false
          );
          await carregarMeusResgates();
        } catch (err) {
          setStatus(resgateFeedback, err.message || "Não foi possível resgatar o cupom.", true);
        } finally {
          btn.disabled = false;
          btn.textContent = originalText;
        }
      });

      card.appendChild(title);
      card.appendChild(empresa);
      card.appendChild(regras);
      card.appendChild(btn);
      vouchersList.appendChild(card);
    });
  }

  function renderResgates(resgates) {
    if (!resgatesList) return;
    clearChildren(resgatesList);

    if (!resgates || resgates.length === 0) {
      const p = document.createElement("p");
      p.textContent = "Você ainda não resgatou nenhum cupom.";
      resgatesList.appendChild(p);
      return;
    }

    resgates.forEach((r) => {
      const item = document.createElement("div");
      item.className = "status-box";
      item.textContent = `Código: ${r.codigo_alfanumerico} | ${r.voucher_titulo} (${r.empresa_nome}) — R$ ${Number(r.valor_desconto).toFixed(2)}`;
      resgatesList.appendChild(item);
    });
  }

  async function carregarMeusResgates() {
    if (sessionUser.role !== 3) return;
    try {
      const resgates = await api.listarMeusResgates();
      renderResgates(resgates);
    } catch {
      // ignora silenciosamente se ADMIN abrir a página
    }
  }

  if (descarteForm) {
    descarteForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const materialId = Number(materialSelect.value);
      const peso = Number(pesoInput.value);
      const regiao = regiaoSelect.value;
      const endereco = (enderecoInput.value || "").trim();
      const tituloLocal = (tituloInput.value || "").trim() || "Ponto de Descarte";

      if (!materialId || Number.isNaN(peso) || peso <= 0 || !regiao || endereco.length < 3) {
        setStatus(descarteFeedback, "Preencha material, peso maior que 0, região e endereço (mín. 3 caracteres).", true);
        return;
      }

      descarteBtn.disabled = true;
      descarteBtn.textContent = "Registrando descarte...";

      try {
        const res = await api.criarColeta({
          titulo_local: tituloLocal,
          endereco_texto: endereco,
          regiao_df: regiao,
          itens: [{ material_id: materialId, peso_estimado_kg: peso }],
        });
        setStatus(
          descarteFeedback,
          `${res.mensagem} Coleta #${res.coleta_id} (${res.regiao_df}) | Pontos previstos: ${Number(res.pontos_previstos_gerador).toFixed(2)} pts | Ganho estimado ao catador: R$ ${Number(res.ganho_estimado_catador).toFixed(2)}`,
          false
        );
        descarteForm.reset();
      } catch (err) {
        setStatus(descarteFeedback, err.message || "Erro ao registrar descarte.", true);
      } finally {
        descarteBtn.disabled = false;
        descarteBtn.textContent = "Registrar Descarte Limpo";
      }
    });
  }

  // Carga inicial em paralelo
  (async () => {
    try {
      const [me, materiais, vouchers] = await Promise.all([
        api.getMe(),
        api.listarMateriais(),
        api.listarVouchers(),
      ]);
      if (userNameEl && me?.nome) userNameEl.textContent = `${me.nome} (${me.email})`;
      updateSaldo(me?.saldo_pontos);
      renderMateriais(materiais);
      renderVouchers(vouchers);
      await carregarMeusResgates();
    } catch (err) {
      setStatus(descarteFeedback, `Erro ao carregar dados do backend: ${err.message}`, true);
    }
  })();
}
