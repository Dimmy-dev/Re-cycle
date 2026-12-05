import { api, requireAuth, logout } from "./api.js";

const sessionUser = requireAuth([2, 1]);

if (sessionUser) {
  const catadorNomeEl = document.getElementById("catador-nome");
  const userInitialsEl = document.getElementById("user-initials");
  const logoutBtn = document.getElementById("btn-logout");
  const filtroRegiao = document.getElementById("filtro-regiao");
  const atualizarBtn = document.getElementById("btn-atualizar");
  const ultimaAtualizacaoEl = document.getElementById("ultima-atualizacao");

  const heroPotencialEl = document.getElementById("hero-potencial");
  const heroAndamentoEl = document.getElementById("hero-andamento");
  const resumoDisponiveisEl = document.getElementById("resumo-disponiveis");
  const resumoAndamentoEl = document.getElementById("resumo-andamento");
  const resumoPotencialEl = document.getElementById("resumo-potencial");

  const feedbackBox = document.getElementById("catador-feedback");
  const feedbackText = document.getElementById("catador-feedback-text");
  const fecharFeedbackBtn = document.getElementById("btn-fechar-feedback");

  const emAndamentoSection = document.getElementById("em-andamento-section");
  const emAndamentoList = document.getElementById("em-andamento-list");
  const emAndamentoCount = document.getElementById("em-andamento-count");

  const disponiveisList = document.getElementById("disponiveis-list");
  const disponiveisCount = document.getElementById("disponiveis-count");

  let toastTimer = null;

  function getInitials(name, fallback = "CT") {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return fallback;
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function setUserHeader(name) {
    if (catadorNomeEl) catadorNomeEl.textContent = name || "Catador";
    if (userInitialsEl) userInitialsEl.textContent = getInitials(name, "CT");
  }

  setUserHeader(sessionUser.nome);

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

  function formatKg(value) {
    return `${Number(value || 0).toLocaleString("pt-BR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 2,
    })} kg`;
  }

  function updateTimestamp() {
    if (!ultimaAtualizacaoEl) return;
    const agora = new Date();
    const hora = agora.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
    ultimaAtualizacaoEl.textContent = `Atualizado às ${hora}`;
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

  function createPinSvg() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "w-4 h-4 text-muted-ink shrink-0 mt-0.5");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z");
    const circle = document.createElementNS(ns, "circle");
    circle.setAttribute("cx", "12");
    circle.setAttribute("cy", "10");
    circle.setAttribute("r", "3");

    svg.appendChild(path);
    svg.appendChild(circle);
    return svg;
  }

  function updateSummaryAndCounters() {
    const andamentoCards = emAndamentoList
      ? Array.from(emAndamentoList.querySelectorAll("article[data-coleta-id]"))
      : [];
    const disponiveisCards = disponiveisList
      ? Array.from(disponiveisList.querySelectorAll("article[data-coleta-id]"))
      : [];

    const totalEmAndamento =
      andamentoCards.length +
      disponiveisCards.filter((c) => c.dataset.status === "2").length;

    const totalDisponiveisAbertas = disponiveisCards.filter(
      (c) => c.dataset.status === "1"
    ).length;

    const potencialDisponivel = disponiveisCards
      .filter((c) => c.dataset.status === "1")
      .reduce((acc, c) => acc + Number(c.dataset.ganho || 0), 0);

    if (emAndamentoCount) {
      const n = andamentoCards.length;
      emAndamentoCount.textContent = n === 1 ? "1 ativa" : `${n} ativas`;
      if (emAndamentoSection) {
        emAndamentoSection.classList.toggle("hidden", n === 0);
      }
    }

    if (disponiveisCount) {
      const n = disponiveisCards.length;
      disponiveisCount.textContent = n === 1 ? "1 coleta" : `${n} coletas`;
    }

    if (resumoDisponiveisEl) resumoDisponiveisEl.textContent = String(totalDisponiveisAbertas);
    if (resumoAndamentoEl) resumoAndamentoEl.textContent = String(totalEmAndamento);
    if (resumoPotencialEl) resumoPotencialEl.textContent = formatBRL(potencialDisponivel);

    if (heroAndamentoEl) heroAndamentoEl.textContent = String(totalEmAndamento);
    if (heroPotencialEl) heroPotencialEl.textContent = formatBRL(potencialDisponivel);
  }

  function createSkeletonCard() {
    const card = document.createElement("div");
    card.className = "dashboard-card p-5 flex flex-col justify-between gap-4 animate-pulse min-h-[240px]";
    card.setAttribute("aria-hidden", "true");

    const top = document.createElement("div");
    top.className = "flex items-start justify-between gap-4";

    const left = document.createElement("div");
    left.className = "space-y-2 flex-1";
    const l1 = document.createElement("div");
    l1.className = "h-5 w-32 bg-slate-200 rounded-sm";
    const l2 = document.createElement("div");
    l2.className = "h-4 w-44 bg-slate-100 rounded-sm";
    left.appendChild(l1);
    left.appendChild(l2);

    const right = document.createElement("div");
    right.className = "space-y-1.5 text-right";
    const r1 = document.createElement("div");
    r1.className = "h-7 w-24 bg-slate-200 rounded-sm ml-auto";
    const r2 = document.createElement("div");
    r2.className = "h-3 w-16 bg-slate-100 rounded-sm ml-auto";
    right.appendChild(r1);
    right.appendChild(r2);

    top.appendChild(left);
    top.appendChild(right);

    const mid = document.createElement("div");
    mid.className = "flex gap-2";
    const c1 = document.createElement("div");
    c1.className = "h-7 w-28 bg-slate-100 rounded-sm";
    const c2 = document.createElement("div");
    c2.className = "h-7 w-24 bg-slate-100 rounded-sm";
    mid.appendChild(c1);
    mid.appendChild(c2);

    const btn = document.createElement("div");
    btn.className = "h-[52px] w-full bg-slate-200 rounded mt-auto";

    card.appendChild(top);
    card.appendChild(mid);
    card.appendChild(btn);
    return card;
  }

  function renderLoadingSkeletons(listEl) {
    if (!listEl) return;
    clearChildren(listEl);
    listEl.appendChild(createSkeletonCard());
    listEl.appendChild(createSkeletonCard());
  }

  function createEmptyState(message, hint, showResetRegion = false) {
    const box = document.createElement("div");
    box.className = "col-span-full dashboard-card p-7 text-center space-y-3";

    const title = document.createElement("p");
    title.className = "font-display font-bold text-base text-deep-slate";
    title.textContent = message;

    const desc = document.createElement("p");
    desc.className = "text-sm text-muted-ink text-pretty max-w-md mx-auto";
    desc.textContent = hint;

    box.appendChild(title);
    box.appendChild(desc);

    if (showResetRegion && filtroRegiao) {
      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className =
        "inline-flex items-center justify-center min-h-[44px] px-4 rounded border border-slate-300 bg-white hover:bg-slate-50 text-deep-slate font-bold text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-recycle-green cursor-pointer";
      resetBtn.textContent = "Ver todas as regiões do DF";
      resetBtn.addEventListener("click", () => {
        filtroRegiao.value = "";
        carregarDisponiveis();
      });
      box.appendChild(resetBtn);
    }

    return box;
  }

  function createErrorState(message, onRetry) {
    const box = document.createElement("div");
    box.className = "col-span-full bg-error-tint border border-error/25 rounded p-5 space-y-3";

    const title = document.createElement("p");
    title.className = "font-display font-bold text-base text-on-error";
    title.textContent = "Não foi possível carregar o radar";

    const desc = document.createElement("p");
    desc.className = "text-sm text-on-error/90 text-pretty";
    desc.textContent = message;

    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className =
      "inline-flex items-center justify-center min-h-[44px] px-4 rounded bg-white border border-error/30 hover:bg-red-50 text-on-error font-bold text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error cursor-pointer";
    retryBtn.textContent = "Tentar novamente";
    retryBtn.addEventListener("click", onRetry);

    box.appendChild(title);
    box.appendChild(desc);
    box.appendChild(retryBtn);
    return box;
  }

  function createColetaCard(coleta, containerList) {
    let statusAtual = Number(coleta.status);

    const card = document.createElement("article");
    card.dataset.coletaId = String(coleta.id);
    card.dataset.ganho = String(Number(coleta.ganho_estimado_total || 0));
    card.dataset.status = String(statusAtual);

    // Bloco 1: Região + #ID | Ganho estimado em destaque de projetor
    const headerRow = document.createElement("div");
    headerRow.className = "flex items-start justify-between gap-3";

    const titleGroup = document.createElement("div");
    titleGroup.className = "min-w-0 space-y-1";

    const regiaoRow = document.createElement("div");
    regiaoRow.className = "flex flex-wrap items-center gap-2";

    const regiaoTitle = document.createElement("h3");
    regiaoTitle.className = "font-display font-bold text-lg text-deep-slate leading-tight";
    regiaoTitle.textContent = coleta.regiao_df || "Distrito Federal";

    const idSpan = document.createElement("span");
    idSpan.className = "text-xs font-bold text-muted-ink tabular-nums";
    idSpan.textContent = `#${coleta.id}`;

    const statusTag = document.createElement("span");
    statusTag.className =
      "hidden text-xs font-bold px-2 py-0.5 rounded-sm bg-warm-amber-tint text-on-amber-tint";
    statusTag.textContent = "Em andamento";

    regiaoRow.appendChild(regiaoTitle);
    regiaoRow.appendChild(idSpan);
    regiaoRow.appendChild(statusTag);
    titleGroup.appendChild(regiaoRow);

    const ganhoGroup = document.createElement("div");
    ganhoGroup.className = "shrink-0 text-right";

    const ganhoValor = document.createElement("p");
    ganhoValor.className =
      "font-display font-black text-2xl text-recycle-green leading-none tabular-nums";
    ganhoValor.textContent = formatBRL(coleta.ganho_estimado_total);

    const ganhoLegenda = document.createElement("p");
    ganhoLegenda.className = "text-[11px] font-bold text-muted-ink mt-1";
    ganhoLegenda.textContent = "Est. ferro-velho";

    ganhoGroup.appendChild(ganhoValor);
    ganhoGroup.appendChild(ganhoLegenda);

    headerRow.appendChild(titleGroup);
    headerRow.appendChild(ganhoGroup);

    // Bloco 2: Localização com ícone SVG discreto
    const localBlock = document.createElement("div");
    localBlock.className = "flex items-start gap-2 pt-3 border-t border-slate-100";

    const localTextWrap = document.createElement("div");
    localTextWrap.className = "min-w-0 space-y-0.5";

    const localTitulo = document.createElement("p");
    localTitulo.className = "text-sm font-bold text-deep-slate";
    localTitulo.textContent = coleta.local_titulo || "Ponto de descarte";

    const enderecoEl = document.createElement("p");
    enderecoEl.className = "text-sm text-muted-ink text-pretty";
    enderecoEl.textContent = coleta.endereco_texto || "Endereço não informado";

    localTextWrap.appendChild(localTitulo);
    localTextWrap.appendChild(enderecoEl);

    localBlock.appendChild(createPinSvg());
    localBlock.appendChild(localTextWrap);

    // Bloco 3: Materiais + Peso total e gerador
    const materiaisBlock = document.createElement("div");
    materiaisBlock.className = "space-y-2";

    const itensList = document.createElement("ul");
    itensList.className = "flex flex-wrap gap-1.5";
    itensList.setAttribute("aria-label", "Materiais da coleta");

    if (Array.isArray(coleta.itens) && coleta.itens.length > 0) {
      coleta.itens.forEach((item) => {
        const li = document.createElement("li");
        li.className =
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-slate-50 border border-slate-200 text-xs text-deep-slate tabular-nums";

        const nomeSpan = document.createElement("span");
        nomeSpan.className = "font-bold";
        nomeSpan.textContent = item.material_nome;

        const sepSpan = document.createElement("span");
        sepSpan.className = "text-slate-400";
        sepSpan.setAttribute("aria-hidden", "true");
        sepSpan.textContent = "·";

        const pesoSpan = document.createElement("span");
        pesoSpan.className = "text-muted-ink";
        pesoSpan.textContent = formatKg(item.peso_estimado_kg);

        li.appendChild(nomeSpan);
        li.appendChild(sepSpan);
        li.appendChild(pesoSpan);
        itensList.appendChild(li);
      });
    } else {
      const li = document.createElement("li");
      li.className = "text-xs text-muted-ink";
      li.textContent = "Sem itens informados";
      itensList.appendChild(li);
    }

    const resumoMeta = document.createElement("p");
    resumoMeta.className = "text-xs text-muted-ink tabular-nums";
    resumoMeta.textContent = `Peso total: ${formatKg(coleta.peso_total_kg)} · Gerador: ${coleta.gerador_nome || "Usuário"}`;

    materiaisBlock.appendChild(itensList);
    materiaisBlock.appendChild(resumoMeta);

    // Bloco 4: Ação de 1 clique ancorada na base
    const footerWrap = document.createElement("div");
    footerWrap.className = "mt-auto pt-2";

    const actionBtn = document.createElement("button");
    actionBtn.type = "button";
    footerWrap.appendChild(actionBtn);

    function syncVisualState() {
      card.dataset.status = String(statusAtual);

      if (statusAtual === 1) {
        card.className =
          "dashboard-card dashboard-card-interactive p-5 flex flex-col gap-3.5 h-full";
        statusTag.classList.add("hidden");
        actionBtn.textContent = "Aceitar Coleta";
        actionBtn.className =
          "w-full min-h-[52px] px-4 rounded bg-recycle-green hover:bg-recycle-green-hover text-white font-bold text-base transition-colors duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-recycle-green focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer";
      } else {
        card.className =
          "dashboard-card dashboard-card-interactive border-l-4 border-l-warm-amber p-5 flex flex-col gap-3.5 h-full";
        statusTag.classList.remove("hidden");
        actionBtn.textContent = "Confirmar Coleta Limpa";
        actionBtn.className =
          "w-full min-h-[52px] px-4 rounded bg-warm-amber hover:bg-warm-amber-hover text-white font-bold text-base transition-colors duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-amber focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer";
      }
    }

    syncVisualState();

    actionBtn.addEventListener("click", async () => {
      actionBtn.disabled = true;

      if (statusAtual === 1) {
        actionBtn.textContent = "Aceitando coleta...";
        try {
          const res = await api.aceitarColeta(coleta.id);
          statusAtual = 2;
          syncVisualState();
          updateSummaryAndCounters();
          showFeedback(`Coleta #${res.coleta_id} aceita. ${res.mensagem}`, false);
        } catch (err) {
          syncVisualState();
          showFeedback(err.message || "Não foi possível aceitar a coleta.", true);
        } finally {
          actionBtn.disabled = false;
        }
        return;
      }

      if (statusAtual === 2) {
        actionBtn.textContent = "Confirmando coleta limpa...";
        try {
          const res = await api.concluirColeta(coleta.id);
          card.remove();
          const pts = Number(res.pontos_creditados_gerador || 0).toLocaleString("pt-BR", {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
          });
          showFeedback(
            `Coleta #${res.coleta_id} concluída. ${pts} pontos creditados ao gerador.`,
            false
          );

          updateSummaryAndCounters();

          if (containerList && containerList.querySelectorAll("article[data-coleta-id]").length === 0) {
            if (containerList === disponiveisList) {
              const regiao = filtroRegiao ? filtroRegiao.value : "";
              containerList.appendChild(
                createEmptyState(
                  regiao ? `Nenhuma coleta disponível em ${regiao}` : "Nenhuma coleta disponível no momento",
                  "Todas as coletas desta visualização foram atendidas. Troque a região ou atualize o radar.",
                  Boolean(regiao)
                )
              );
            }
          }
        } catch (err) {
          syncVisualState();
          showFeedback(err.message || "Não foi possível concluir a coleta.", true);
        } finally {
          actionBtn.disabled = false;
        }
      }
    });

    card.appendChild(headerRow);
    card.appendChild(localBlock);
    card.appendChild(materiaisBlock);
    card.appendChild(footerWrap);
    return card;
  }

  function renderLista(listEl, coletas, emptyTitle, emptyHint, showResetRegion = false) {
    if (!listEl) return;
    clearChildren(listEl);

    if (!coletas || coletas.length === 0) {
      if (listEl === disponiveisList) {
        listEl.appendChild(createEmptyState(emptyTitle, emptyHint, showResetRegion));
      }
      updateSummaryAndCounters();
      return;
    }

    coletas.forEach((c) => {
      listEl.appendChild(createColetaCard(c, listEl));
    });
    updateSummaryAndCounters();
  }

  async function carregarDisponiveis() {
    const regiao = filtroRegiao ? filtroRegiao.value : "";
    renderLoadingSkeletons(disponiveisList);

    try {
      const coletas = await api.listarColetasDisponiveis(regiao);
      const emptyTitle = regiao
        ? `Nenhuma coleta disponível em ${regiao}`
        : "Nenhuma coleta disponível no DF";
      const emptyHint = regiao
        ? "Tente selecionar outra região administrativa ou visualize todas as regiões."
        : "Assim que um cidadão ou comércio solicitar uma retirada, ela aparecerá aqui.";

      renderLista(disponiveisList, coletas, emptyTitle, emptyHint, Boolean(regiao));
      updateTimestamp();
    } catch (err) {
      clearChildren(disponiveisList);
      if (disponiveisList) {
        disponiveisList.appendChild(
          createErrorState(
            err.message || "Verifique sua conexão e tente novamente.",
            () => carregarDisponiveis()
          )
        );
      }
      updateSummaryAndCounters();
    }
  }

  async function carregarEmAndamento() {
    try {
      const minhas = await api.listarMinhasColetas();
      renderLista(emAndamentoList, minhas, "", "");
      updateTimestamp();
    } catch (err) {
      showFeedback(`Erro ao carregar coletas em andamento: ${err.message}`, true);
    }
  }

  if (filtroRegiao) {
    filtroRegiao.addEventListener("change", carregarDisponiveis);
  }

  if (atualizarBtn) {
    atualizarBtn.addEventListener("click", async () => {
      atualizarBtn.disabled = true;
      try {
        await Promise.all([carregarEmAndamento(), carregarDisponiveis()]);
      } finally {
        atualizarBtn.disabled = false;
      }
    });
  }

  // Carga inicial
  (async () => {
    try {
      const me = await api.getMe();
      if (me?.nome) setUserHeader(me.nome);
    } catch (err) {
      showFeedback(`Aviso ao validar perfil: ${err.message}`, true);
    }

    await Promise.all([carregarEmAndamento(), carregarDisponiveis()]);
  })();
}
