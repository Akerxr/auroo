export function initAboutReveal() {
  const section = document.getElementById("about");
  const revealLayer = document.getElementById("aboutReveal");
  if (!section || !revealLayer) return;

  revealLayer.style.webkitMaskImage = "none";
  revealLayer.style.maskImage = "none";

  const lightOn = () => section.classList.add("about-lit");
  const lightOff = () => section.classList.remove("about-lit");

  section.addEventListener("mouseenter", lightOn);
  section.addEventListener("mouseleave", lightOff);
  section.addEventListener("touchstart", lightOn, { passive: true });
  section.addEventListener("touchend", lightOff);
  section.addEventListener("touchcancel", lightOff);
}
