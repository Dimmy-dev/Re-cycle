import { api, requireAuth, logout } from "./api.js";

const sessionUser = requireAuth([3, 1]);

if (sessionUser) {
  const userNameEl = document.getElementById("user-name");
  const userInitialsEl = document.getElementById("user-initials");
  const saldoEl = document.getElementById("saldo-pontos");
  const heroResgatesEl = document.getElementById("hero-resgates");
  const logoutBtn = document.getElementById("btn-logout");

  const descarteForm = document.getElementById("descarte-form");
  const materialSelect = document.getElementById("material-id");
  const pesoInput = document.getElementById("peso-estimado");
  const regiaoSelect = document.getElementById("regiao-df");
  const tituloInput = document.getElementById("titulo-local");
  const enderecoInput = document.getElementById("endereco-texto");
  const descarteBtn = document.getElementById("btn-descartar");
  const descartePreviewBox = document.getElementById("descarte-preview");
  const descartePreviewText = document.getElementById("descarte-preview-text");

  const toastBox = document.getElementById("cidadao-toast");
  const toastText = document.getElementById("cidadao-toast-text");
  const fecharToastBtn = document.getElementById("btn-fechar-toast");

  const vouchersList = document.getElementById("vouchers-list");
  const vouchersCount = document.getElementById("vouchers-count");
  const resgatesList = document.getElementById("resgates-list");
  const resgatesCount = document.getElementById("resgates-count");

  let saldoAtual = 0;
  let materiaisMap = new Map();
  let vouchersCache = [];
  let toastTimer = null;

  function getInitials(name, fallback = "PF") {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return fallback;
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function setUserHeader(name) {
    if (userNameEl) userNameEl.textContent = name || "Cidadão";
    if (userInitialsEl) userInitialsEl.textContent = getInitials(name, "PF");
  }

  setUserHeader(sessionUser.nome);

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => logout(true));
  }

  function hideToast() {
    if (!toastBox) return;
    toastBox.classList.add("hidden");
    toastBox.classList.remove("flex");
  }

  if (fecharToastBtn) {
    fecharToastBtn.addEventListener("click", hideToast);
  }

  function formatBRL(value) {
    return Number(value || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function formatPts(value, decimals = 0) {
    return `${Number(value || 0).toLocaleString("pt-BR", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })} pts`;
  }

  function showToast(text, isError = false) {
    if (!toastBox || !toastText) return;
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }

    toastText.textContent = text;
    toastBox.classList.remove(
      "hidden",
      "border-l-recycle-green",
      "border-l-error",
      "bg-card-surface",
      "bg-error-tint",
      "text-deep-slate",
      "text-on-error"
    );
    toastBox.classList.add("flex");

    if (isError) {
      toastBox.classList.add("border-l-error", "bg-error-tint", "text-on-error");
    } else {
      toastBox.classList.add("border-l-recycle-green", "bg-card-surface", "text-deep-slate");
      toastTimer = setTimeout(hideToast, 6500);
    }
  }

  function updateSaldo(valor) {
    saldoAtual = Number(valor || 0);
    if (saldoEl) {
      const decimals = Number.isInteger(saldoAtual) ? 0 : 2;
      saldoEl.textContent = formatPts(saldoAtual, decimals);
    }
    if (vouchersCache.length > 0) {
      renderVouchers(vouchersCache);
    }
  }

  function clearChildren(node) {
    while (node && node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function createCopySvg() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "w-3.5 h-3.5");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("x", "9");
    rect.setAttribute("y", "9");
    rect.setAttribute("width", "13");
    rect.setAttribute("height", "13");
    rect.setAttribute("rx", "2");
    rect.setAttribute("ry", "2");

    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1");

    svg.appendChild(rect);
    svg.appendChild(path);
    return svg;
  }

  function updateDescartePreview() {
    if (!descartePreviewBox || !descartePreviewText) return;
    const matId = Number(materialSelect?.value || 0);
    const peso = Number(pesoInput?.value || 0);
    const mat = materiaisMap.get(matId);

    if (!mat || Number.isNaN(peso) || peso <= 0) {
      descartePreviewBox.classList.add("hidden");
      return;
    }

    const ptsPrevistos = peso * Number(mat.pontos_por_kg || 0);
    const ganhoCatador = peso * Number(mat.preco_kg_referencia || 0);

    descartePreviewText.textContent =
      `Previsto após coleta: +${formatPts(ptsPrevistos, 0)} · Ganho estimado ao catador: ${formatBRL(ganhoCatador)}`;
    descartePreviewBox.classList.remove("hidden");
  }

  function createVoucherSkeleton() {
    const card = document.createElement("div");
    card.className = "dashboard-card p-5 space-y-3 animate-pulse min-h-[196px] flex flex-col justify-between";
    card.setAttribute("aria-hidden", "true");

    const top = document.createElement("div");
    top.className = "flex justify-between gap-3";
    const l = document.createElement("div");
    l.className = "space-y-2 flex-1";
    const l1 = document.createElement("div");
    l1.className = "h-3 w-24 bg-slate-100 rounded-sm";
    const l2 = document.createElement("div");
    l2.className = "h-5 w-36 bg-slate-200 rounded-sm";
    l.appendChild(l1);
    l.appendChild(l2);

    const r = document.createElement("div");
    r.className = "h-6 w-16 bg-slate-200 rounded-sm";
    top.appendChild(l);
    top.appendChild(r);

    const mid = document.createElement("div");
    mid.className = "h-4 w-4/5 bg-slate-100 rounded-sm";

    const btn = document.createElement("div");
    btn.className = "h-[44px] w-full bg-slate-200 rounded";

    card.appendChild(top);
    card.appendChild(mid);
    card.appendChild(btn);
    return card;
  }

  function renderLoadingState() {
    if (vouchersList) {
      clearChildren(vouchersList);
      vouchersList.appendChild(createVoucherSkeleton());
      vouchersList.appendChild(createVoucherSkeleton());
    }
    if (resgatesList) {
      clearChildren(resgatesList);
      const sk = document.createElement("div");
      sk.className = "dashboard-card p-4 h-16 animate-pulse";
      sk.setAttribute("aria-hidden", "true");
      resgatesList.appendChild(sk);
    }
  }

  function renderMateriais(materiais) {
    if (!materialSelect) return;
    clearChildren(materialSelect);
    materiaisMap = new Map();

    if (!materiais || materiais.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "Nenhum material ativo encontrado";
      materialSelect.appendChild(opt);
      return;
    }

    materiais.forEach((mat) => {
      materiaisMap.set(Number(mat.id), mat);
      const opt = document.createElement("option");
      opt.value = String(mat.id);
      const pts = Number(mat.pontos_por_kg).toLocaleString("pt-BR", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      });
      opt.textContent = `${mat.nome} (${pts} pts/kg · Ref. ${formatBRL(mat.preco_kg_referencia)}/kg)`;
      materialSelect.appendChild(opt);
    });

    updateDescartePreview();
  }

  function renderVouchers(vouchers) {
    if (!vouchersList) return;
    vouchersCache = Array.isArray(vouchers) ? vouchers : [];
    clearChildren(vouchersList);

    if (vouchersCount) {
      const n = vouchersCache.length;
      vouchersCount.textContent = n === 1 ? "1 cupom" : `${n} cupons`;
    }

    if (vouchersCache.length === 0) {
      const empty = document.createElement("div");
      empty.className = "col-span-full dashboard-card p-6 text-center space-y-1";
      const t = document.createElement("p");
      t.className = "font-display font-bold text-base text-deep-slate";
      t.textContent = "Nenhum cupom ativo no momento";
      const d = document.createElement("p");
      d.className = "text-sm text-muted-ink";
      d.textContent = "Novos descontos de comércios parceiros aparecerão aqui assim que forem publicados.";
      empty.appendChild(t);
      empty.appendChild(d);
      vouchersList.appendChild(empty);
      return;
    }

    vouchersCache.forEach((v) => {
      const custo = Number(v.custo_pontos || 0);
      const temSaldo = saldoAtual >= custo;

      const card = document.createElement("article");
      card.className = "dashboard-card dashboard-card-interactive p-5 flex flex-col gap-3 h-full";

      // Topo: Empresa + Título | Desconto em destaque
      const headerRow = document.createElement("div");
      headerRow.className = "flex items-start justify-between gap-3";

      const leftInfo = document.createElement("div");
      leftInfo.className = "min-w-0 space-y-0.5";

      const empresaEl = document.createElement("p");
      empresaEl.className = "text-xs font-bold text-muted-ink truncate";
      empresaEl.textContent = v.empresa_nome || "Comércio parceiro";

      const titleEl = document.createElement("h3");
      titleEl.className = "font-display font-bold text-base text-deep-slate leading-snug";
      titleEl.textContent = v.titulo;

      leftInfo.appendChild(empresaEl);
      leftInfo.appendChild(titleEl);

      const descontoWrap = document.createElement("div");
      descontoWrap.className = "shrink-0 text-right";
      const descontoValor = document.createElement("p");
      descontoValor.className = "font-display font-black text-xl text-recycle-green leading-none tabular-nums";
      descontoValor.textContent = formatBRL(v.valor_desconto);
      const descontoLabel = document.createElement("p");
      descontoLabel.className = "text-[11px] font-bold text-muted-ink mt-1";
      descontoLabel.textContent = "de desconto";
      descontoWrap.appendChild(descontoValor);
      descontoWrap.appendChild(descontoLabel);

      headerRow.appendChild(leftInfo);
      headerRow.appendChild(descontoWrap);

      // Regras e validade
      const regrasEl = document.createElement("p");
      regrasEl.className = "text-xs sm:text-sm text-muted-ink text-pretty";
      regrasEl.textContent = v.regras_uso
        ? `${v.regras_uso} · Validade: ${v.validade_dias} dias`
        : `Validade de ${v.validade_dias} dias após o resgate.`;

      // Rodapé alinhado na base
      const footer = document.createElement("div");
      footer.className = "mt-auto pt-3 border-t border-slate-100 space-y-2.5";

      const custoRow = document.createElement("div");
      custoRow.className = "flex items-center justify-between gap-2 text-xs tabular-nums";

      const custoLabel = document.createElement("span");
      custoLabel.className = "font-bold text-deep-slate";
      custoLabel.textContent = `Custo: ${formatPts(custo, 0)}`;

      const statusSaldo = document.createElement("span");
      if (temSaldo) {
        statusSaldo.className = "text-recycle-green font-bold";
        statusSaldo.textContent = "Disponível para resgate";
      } else {
        const faltam = Math.ceil(custo - saldoAtual);
        statusSaldo.className = "text-muted-ink";
        statusSaldo.textContent = `Faltam ${formatPts(faltam, 0)}`;
      }

      custoRow.appendChild(custoLabel);
      custoRow.appendChild(statusSaldo);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = `Resgatar (${formatPts(custo, 0)})`;
      btn.className = temSaldo
        ? "w-full min-h-[46px] px-4 rounded bg-recycle-green hover:bg-recycle-green-hover text-white font-bold text-sm transition-colors duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-recycle-green focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        : "w-full min-h-[46px] px-4 rounded border border-slate-300 bg-slate-50 hover:bg-slate-100 text-muted-ink font-bold text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-recycle-green disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer";

      btn.addEventListener("click", async () => {
        btn.disabled = true;
        const originalText = btn.textContent;
        btn.textContent = "Resgatando...";
        try {
          const res = await api.resgatarVoucher(v.id);
          updateSaldo(res.saldo_restante);
          showToast(
            `Cupom resgatado. Código: ${res.codigo_alfanumerico} · ${res.voucher_titulo} (${res.empresa_nome})`,
            false
          );
          await carregarMeusResgates();
        } catch (err) {
          showToast(err.message || "Não foi possível resgatar o cupom.", true);
        } finally {
          btn.disabled = false;
          btn.textContent = originalText;
        }
      });

      footer.appendChild(custoRow);
      footer.appendChild(btn);

      card.appendChild(headerRow);
      card.appendChild(regrasEl);
      card.appendChild(footer);
      vouchersList.appendChild(card);
    });
  }

  function renderResgates(resgates) {
    if (!resgatesList) return;
    clearChildren(resgatesList);

    const lista = Array.isArray(resgates) ? resgates : [];
    if (resgatesCount) {
      resgatesCount.textContent = lista.length === 1 ? "1 resgatado" : `${lista.length} resgatados`;
    }
    if (heroResgatesEl) {
      heroResgatesEl.textContent = String(lista.length);
    }

    if (lista.length === 0) {
      const empty = document.createElement("div");
      empty.className = "dashboard-card p-5 text-sm text-muted-ink";
      empty.textContent = "Você ainda não resgatou nenhum cupom. Seus códigos aparecerão aqui após o resgate.";
      resgatesList.appendChild(empty);
      return;
    }

    lista.forEach((r) => {
      const item = document.createElement("article");
      item.className =
        "dashboard-card dashboard-card-interactive border-l-4 border-l-recycle-green p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3";

      const info = document.createElement("div");
      info.className = "min-w-0 space-y-0.5";

      const title = document.createElement("p");
      title.className = "font-display font-bold text-sm sm:text-base text-deep-slate";
      title.textContent = r.voucher_titulo;

      const meta = document.createElement("p");
      meta.className = "text-xs sm:text-sm text-muted-ink tabular-nums";
      meta.textContent = `${r.empresa_nome} · Desconto de ${formatBRL(r.valor_desconto)}`;

      info.appendChild(title);
      info.appendChild(meta);

      const codeGroup = document.createElement("div");
      codeGroup.className = "flex items-center gap-2 shrink-0";

      const codeBadge = document.createElement("code");
      codeBadge.className =
        "px-3 py-2 rounded-sm bg-slate-50 border border-slate-200 font-mono font-bold text-sm text-deep-slate tracking-wide select-all";
      codeBadge.textContent = r.codigo_alfanumerico;

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className =
        "inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-sm border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-deep-slate transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-recycle-green cursor-pointer";

      const copyLabel = document.createElement("span");
      copyLabel.textContent = "Copiar";
      copyBtn.appendChild(createCopySvg());
      copyBtn.appendChild(copyLabel);

      copyBtn.addEventListener("click", async () => {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(r.codigo_alfanumerico);
            copyLabel.textContent = "Copiado";
            setTimeout(() => {
              copyLabel.textContent = "Copiar";
            }, 2000);
          }
        } catch {
          copyLabel.textContent = "Selecione";
        }
      });

      codeGroup.appendChild(codeBadge);
      codeGroup.appendChild(copyBtn);

      item.appendChild(info);
      item.appendChild(codeGroup);
      resgatesList.appendChild(item);
    });
  }

  async function carregarMeusResgates() {
    if (sessionUser.role !== 3) {
      if (resgatesList) {
        clearChildren(resgatesList);
        const note = document.createElement("p");
        note.className = "text-sm text-muted-ink";
        note.textContent = "Histórico individual disponível para contas de Cidadão (PF).";
        resgatesList.appendChild(note);
      }
      return;
    }
    try {
      const resgates = await api.listarMeusResgates();
      renderResgates(resgates);
    } catch {
      // ignora silenciosamente se ADMIN abrir a página
    }
  }

  if (materialSelect) {
    materialSelect.addEventListener("change", updateDescartePreview);
  }
  if (pesoInput) {
    pesoInput.addEventListener("input", updateDescartePreview);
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
        showToast("Preencha material, peso maior que 0, região e endereço (mín. 3 caracteres).", true);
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
        showToast(
          `${res.mensagem} Coleta #${res.coleta_id} (${res.regiao_df}) · Previsto: ${formatPts(res.pontos_previstos_gerador, 0)}`,
          false
        );
        descarteForm.reset();
        updateDescartePreview();
      } catch (err) {
        showToast(err.message || "Erro ao registrar descarte.", true);
      } finally {
        descarteBtn.disabled = false;
        descarteBtn.textContent = "Registrar Descarte Limpo";
      }
    });
  }

  // Carga inicial em paralelo
  (async () => {
    renderLoadingState();
    try {
      const [me, materiais, vouchers] = await Promise.all([
        api.getMe(),
        api.listarMateriais(),
        api.listarVouchers(),
      ]);
      if (me?.nome) setUserHeader(me.nome);
      renderMateriais(materiais);
      vouchersCache = Array.isArray(vouchers) ? vouchers : [];
      updateSaldo(me?.saldo_pontos);
      await carregarMeusResgates();
    } catch (err) {
      showToast(`Erro ao carregar dados do backend: ${err.message}`, true);
    }
  })();
}
