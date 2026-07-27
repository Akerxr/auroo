export function initServices() {
  const stage = document.querySelector(".path-stage");
  const cards = [...document.querySelectorAll(".service-card[data-tilt]")];
  if (!stage || cards.length === 0) return;

  let rotation = 0;
  let targetRotation = 0;
  let activeIndex = 0;
  let dragStartX = 0;
  let dragDeltaX = 0;
  let isDragging = false;
  let movedThisDrag = false;
  let blockNextClick = false;
  let lastWheelAt = 0;
  let scrollSpinCount = 0;
  let scrollSpinDirection = 0;
  let touchStartY = 0;
  let touchMovedStep = false;
  const step = 360 / cards.length;

  function normalizeAngle(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function shortestAngle(from, to) {
    return ((to - from + 540) % 360) - 180;
  }

  function snapToNearest() {
    targetRotation = Math.round(targetRotation / step) * step;
  }

  function updateTarget() {
    targetRotation = -activeIndex * step;
  }

  function moveByDirection(direction, { loop = false } = {}) {
    const nextIndex = loop
      ? (activeIndex + direction + cards.length) % cards.length
      : Math.max(0, Math.min(cards.length - 1, activeIndex + direction));
    if (nextIndex === activeIndex) return false;
    activeIndex = nextIndex;
    updateTarget();
    return true;
  }

  function consumeScrollSpin(direction) {
    if (direction !== scrollSpinDirection) {
      scrollSpinDirection = direction;
      scrollSpinCount = 0;
    }

    if (scrollSpinCount >= cards.length) return false;
    moveByDirection(direction, { loop: true });
    scrollSpinCount += 1;
    blockNextClick = true;
    return true;
  }

  function resetScrollSpinIfAway() {
    const rect = stage.getBoundingClientRect();
    const away = rect.bottom < window.innerHeight * 0.2 || rect.top > window.innerHeight * 0.8;
    if (!away) return;
    scrollSpinCount = 0;
    scrollSpinDirection = 0;
  }

  function startDrag(clientX) {
    isDragging = true;
    dragStartX = clientX;
    dragDeltaX = 0;
    movedThisDrag = false;
    stage.classList.add("dragging-hanger");
  }

  function moveDrag(clientX) {
    if (!isDragging || movedThisDrag) return;
    dragDeltaX = clientX - dragStartX;

    if (Math.abs(dragDeltaX) > 34) {
      if (moveByDirection(dragDeltaX > 0 ? 1 : -1)) {
        movedThisDrag = true;
        blockNextClick = true;
      }
    }
  }

  function endDrag() {
    if (!isDragging) return;
    isDragging = false;
    dragDeltaX = 0;
    updateTarget();
    stage.classList.remove("dragging-hanger");
  }

  function render() {
    requestAnimationFrame(render);

    if (!isDragging) snapToNearest();

    rotation += shortestAngle(rotation, targetRotation) * 0.075;
    const normalized = normalizeAngle(rotation);
    stage.style.setProperty("--hanger-rot", `${rotation}deg`);

    cards.forEach((card, index) => {
      const rect = stage.getBoundingClientRect();
      const radius = Math.min(410, Math.max(210, rect.width * 0.34));
      const angle = index * step + rotation;
      const frontDelta = Math.abs(shortestAngle(normalized, normalizeAngle(-index * step)));
      const active = frontDelta < step / 2;
      const depth = active ? 1 : 0;
      const opacity = active ? 1 : 0.52;
      const scale = active ? 1 : 0.82;
      const z = active ? radius : radius * 0.72;

      card.classList.toggle("active", active);
      card.style.opacity = opacity;
      card.style.pointerEvents = active ? "auto" : "none";
      card.style.zIndex = String(Math.round(20 + depth * 20));
      card.style.transform = `translate(-50%, -50%) rotateY(${angle}deg) translateZ(${z}px) scale(${scale})`;
    });
  }

  stage.addEventListener("mousedown", (e) => startDrag(e.clientX));
  window.addEventListener("mousemove", (e) => moveDrag(e.clientX));
  window.addEventListener("mouseup", endDrag);
  stage.addEventListener("mouseleave", endDrag);
  stage.addEventListener(
    "wheel",
    (e) => {
      const direction = e.deltaY > 0 ? 1 : -1;
      if (direction !== scrollSpinDirection) {
        scrollSpinDirection = direction;
        scrollSpinCount = 0;
      }
      if (scrollSpinCount >= cards.length) return;

      const now = performance.now();
      if (now - lastWheelAt < 520) {
        e.preventDefault();
        return;
      }

      if (!consumeScrollSpin(direction)) return;
      e.preventDefault();
      lastWheelAt = now;
    },
    { passive: false }
  );
  window.addEventListener("scroll", resetScrollSpinIfAway, { passive: true });
  stage.addEventListener(
    "touchstart",
    (e) => {
      touchMovedStep = false;
      if (e.touches[0]) touchStartY = e.touches[0].clientY;
      if (e.touches[0]) startDrag(e.touches[0].clientX);
    },
    { passive: true }
  );
  stage.addEventListener(
    "touchmove",
    (e) => {
      const t = e.touches[0];
      if (!t) return;

      const deltaY = touchStartY - t.clientY;
      const scrollDirection = deltaY > 0 ? 1 : -1;
      if (!touchMovedStep && Math.abs(deltaY) > 42 && consumeScrollSpin(scrollDirection)) {
        e.preventDefault();
        touchMovedStep = true;
      }
      if (e.touches[0]) moveDrag(e.touches[0].clientX);
    },
    { passive: false }
  );
  stage.addEventListener("touchend", endDrag);
  stage.addEventListener("touchcancel", endDrag);
  cards.forEach((card) => {
    card.addEventListener(
      "click",
      (e) => {
        if (!blockNextClick) return;
        e.preventDefault();
        blockNextClick = false;
      },
      true
    );
  });

  updateTarget();
  render();
}
