/**
 * Re-Cycle DF | BackgroundGradientAnimation (Vanilla JS — zero dependências)
 * Move suavemente o blob interativo acompanhando o ponteiro do mouse (lerp 1/20),
 * pausando em abas ocultas ou quando prefers-reduced-motion estiver ativo.
 */

const pointerEl = document.getElementById("gradient-pointer");

if (pointerEl) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let curX = 0;
  let curY = 0;
  let tgX = 0;
  let tgY = 0;
  let rafId = null;

  window.addEventListener(
    "mousemove",
    (event) => {
      tgX = event.clientX;
      tgY = event.clientY;
    },
    { passive: true }
  );

  function tick() {
    curX += (tgX - curX) / 20;
    curY += (tgY - curY) / 20;
    pointerEl.style.transform = `translate3d(${Math.round(curX)}px, ${Math.round(curY)}px, 0)`;
    rafId = requestAnimationFrame(tick);
  }

  function start() {
    if (rafId !== null || reducedMotion.matches) return;
    tick();
  }

  function stop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  reducedMotion.addEventListener("change", () => {
    stop();
    start();
  });

  start();
}
