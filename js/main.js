import { initBrainIntro } from "./brain-intro.js";
import { initHeroScene } from "./hero-scene.js";
import { initAboutReveal } from "./about-reveal.js";
import { initSolarSystem } from "./solar-system.js";
import { initServices } from "./services.js";
import { initContact } from "./contact.js";

document.body.classList.add("lock-scroll");
document.getElementById("year").textContent = new Date().getFullYear();

// ---------- global pointer trail ----------
const trailLayer = document.createElement("div");
trailLayer.className = "site-trail";
trailLayer.setAttribute("aria-hidden", "true");
document.body.appendChild(trailLayer);

let lastTrail = null;
let lastTrailAt = 0;

function addSiteTrail(clientX, clientY, force = 0.45) {
  const now = performance.now();
  if (now - lastTrailAt < 24) return;
  lastTrailAt = now;

  const dot = document.createElement("span");
  const size = 82 + Math.min(1, force) * 138;
  dot.className = "site-trail-dot";
  dot.style.setProperty("--x", `${clientX}px`);
  dot.style.setProperty("--y", `${clientY}px`);
  dot.style.setProperty("--s", `${size}px`);
  dot.style.setProperty("--r", `${Math.random() * 90 - 45}deg`);
  trailLayer.appendChild(dot);

  window.setTimeout(() => dot.remove(), 980);
}

function trackTrail(clientX, clientY) {
  const now = performance.now();
  let force = 0.45;
  if (lastTrail) {
    const dx = clientX - lastTrail.x;
    const dy = clientY - lastTrail.y;
    const dt = Math.max(16, now - lastTrail.t);
    force = Math.min(1.15, Math.hypot(dx, dy) / dt / 1.35);
  }
  addSiteTrail(clientX, clientY, force);
  lastTrail = { x: clientX, y: clientY, t: now };
}

window.addEventListener("mousemove", (e) => trackTrail(e.clientX, e.clientY), { passive: true });
window.addEventListener(
  "touchmove",
  (e) => {
    if (e.touches[0]) trackTrail(e.touches[0].clientX, e.touches[0].clientY);
  },
  { passive: true }
);

// ---------- navbar ----------
const navbar = document.getElementById("navbar");
const navToggle = document.getElementById("navToggle");
const navLinksMobile = document.getElementById("navLinksMobile");

window.addEventListener(
  "scroll",
  () => {
    navbar.classList.toggle("scrolled", window.scrollY > 40);
  },
  { passive: true }
);

navToggle?.addEventListener("click", () => {
  navLinksMobile.classList.toggle("open");
});
navLinksMobile?.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => navLinksMobile.classList.remove("open"))
);

// ---------- cursor glow ----------
const glow = document.getElementById("cursorGlow");
if (glow && window.matchMedia("(pointer: fine)").matches) {
  window.addEventListener(
    "mousemove",
    (e) => {
      glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;
    },
    { passive: true }
  );
} else if (glow) {
  glow.style.display = "none";
}

// ---------- scroll reveal ----------
const revealEls = document.querySelectorAll(".reveal-up, .reveal-scale");
const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        io.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.2 }
);
revealEls.forEach((el) => io.observe(el));

// ---------- stat counters ----------
function animateCounters() {
  document.querySelectorAll("[data-count]").forEach((el) => {
    const target = parseInt(el.getAttribute("data-count"), 10);
    const duration = 1600;
    const start = performance.now();
    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = `+${Math.round(target * eased)}`;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}

// ---------- MediaMora analytics ----------
function initAnalyticsLab() {
  const services = {
    web: {
      title: "تصميم وتطوير المواقع",
      value: 96,
      bars: [58, 72, 96, 68, 84],
      text: "نحوّل موقعك إلى نقطة بيع ذكية وسريعة، بتجربة استخدام واضحة وواجهة تليق بعلامتك.",
    },
    brand: {
      title: "الهوية البصرية التجارية",
      value: 94,
      bars: [64, 78, 88, 94, 76],
      text: "نبني شكل العلامة من أول الانطباع حتى تفاصيل الاستخدام، عشان جمهورك يفتكرك بسرعة.",
    },
    marketing: {
      title: "التسويق الرقمي",
      value: 97,
      bars: [62, 81, 89, 93, 97],
      text: "نقرأ السوق ونحوّل البيانات لحملات دقيقة ترفع الوصول والمبيعات بدل الإنفاق العشوائي.",
    },
    video: {
      title: "المونتاج وإنتاج الفيديو",
      value: 93,
      bars: [48, 66, 79, 93, 86],
      text: "نصنع محتوى مرئي بإيقاع جذاب ورسالة واضحة، مناسب للإعلانات والسوشيال والهوية.",
    },
    photo: {
      title: "التصوير الفوتوغرافي",
      value: 95,
      bars: [54, 74, 83, 88, 95],
      text: "صور محسوبة للمنتجات والفرق والحملات، بجودة ترفع ثقة العميل وتبرز قيمة العرض.",
    },
  };

  const tabs = document.querySelectorAll(".analytics-tab");
  const chart = document.getElementById("analyticsChart");
  const bars = document.querySelectorAll("#analyticsBars span");
  const valueEl = document.getElementById("analyticsValue");
  const titleEl = document.getElementById("analyticsTitle");
  const textEl = document.getElementById("analyticsText");
  const meter = document.getElementById("analyticsMeter");
  if (!tabs.length || !chart || !bars.length || !valueEl || !titleEl || !textEl || !meter) return;

  function activate(key) {
    const item = services[key];
    if (!item) return;

    tabs.forEach((tab) => {
      const active = tab.dataset.service === key;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    bars.forEach((bar, index) => {
      bar.style.setProperty("--h", `${item.bars[index] || item.value}%`);
      bar.classList.toggle("active", index === item.bars.length - 1);
    });
    valueEl.textContent = `${item.value}%`;
    titleEl.textContent = item.title;
    textEl.textContent = item.text;
    meter.style.width = `${item.value}%`;
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => activate(tab.dataset.service));
  });
}

// ---------- init everything ----------
initHeroScene();
initAboutReveal();
initSolarSystem();
initServices();
initContact();
initAnalyticsLab();

initBrainIntro({
  onFinish: () => {
    animateCounters();
  },
});

// Fallback: if the brain model fails to load or user never interacts,
// don't trap people on the intro screen forever.
setTimeout(() => {
  const intro = document.getElementById("intro");
  if (intro && !intro.classList.contains("gone")) {
    const loader = document.getElementById("introLoader");
    loader?.classList.add("hidden");
  }
}, 6000);
