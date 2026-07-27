import * as THREE from "three";
import gsap from "gsap";
import {
  loadBrainScene,
  buildBrainGroup,
  makeSparkles,
  ACTIVE_COLOR,
  ACTIVE_EMISSIVE,
  MATTE_COLOR,
} from "./brain-model.js";

function activateMaterials(materials, sparkleGroup, { instant = false } = {}) {
  materials.forEach((mat, i) => {
    const proxy = { t: 0 };
    if (instant) {
      mat.color.copy(ACTIVE_COLOR);
      mat.emissive.copy(ACTIVE_EMISSIVE);
      mat.emissiveIntensity = 1.1;
    } else {
      gsap.to(proxy, {
        t: 1,
        duration: 1.6,
        delay: i * 0.01,
        ease: "power2.inOut",
        onUpdate: () => {
          mat.color.lerpColors(MATTE_COLOR, ACTIVE_COLOR, proxy.t);
          mat.emissive.lerpColors(new THREE.Color(0, 0, 0), ACTIVE_EMISSIVE, proxy.t);
          mat.emissiveIntensity = proxy.t * 1.1;
        },
      });
    }
    gsap.to(mat, {
      emissiveIntensity: 1.6,
      duration: 1.4,
      delay: instant ? 0 : 1.6,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
    });
  });

  if (sparkleGroup) {
    sparkleGroup.visible = true;
    gsap.to(sparkleGroup.material, {
      opacity: 0.85,
      duration: instant ? 0.6 : 1.2,
      delay: instant ? 0 : 0.5,
    });
  }
}

export async function initBrainIntro({ onFinish }) {
  const introEl = document.getElementById("intro");
  const canvas = document.getElementById("brain-canvas");
  const hintEl = document.getElementById("introHint");
  const loaderEl = document.getElementById("introLoader");
  const loaderFill = document.getElementById("loaderFill");
  const wordEl = document.getElementById("introWord");

  const scene = new THREE.Scene();
  const canvasSize = () => {
    const rect = canvas.getBoundingClientRect();
    return {
      width: Math.max(1, Math.round(rect.width || window.innerWidth)),
      height: Math.max(1, Math.round(rect.height || window.innerHeight)),
    };
  };
  const initialSize = canvasSize();
  const camera = new THREE.PerspectiveCamera(38, initialSize.width / initialSize.height, 0.1, 100);
  camera.position.set(0, 0, 4.9);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(initialSize.width, initialSize.height, false);

  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const dir = new THREE.DirectionalLight(0xffffff, 1.1);
  dir.position.set(3, 4, 5);
  scene.add(dir);
  const rim = new THREE.PointLight(0x7a3bff, 0.7);
  rim.position.set(-3, -2, -2);
  scene.add(rim);

  loaderFill.style.width = "20%";
  const rawScene = await loadBrainScene();
  loaderFill.style.width = "100%";
  gsap.to(loaderEl, { opacity: 0, duration: 0.5, delay: 0.2, onComplete: () => loaderEl.classList.add("hidden") });

  const { group, materials } = buildBrainGroup(rawScene);
  group.scale.setScalar(1.18);
  scene.add(group);

  const sparkles = makeSparkles({ count: 78, color: "#ff2e8b", radius: 1.28 });
  sparkles.visible = false;
  group.add(sparkles);
  const sparklesBlue = makeSparkles({ count: 48, color: "#5fd8ff", radius: 1.04 });
  sparklesBlue.visible = false;
  group.add(sparklesBlue);

  let activated = false;
  let raf = null;
  const clock = new THREE.Clock();

  function animate() {
    raf = requestAnimationFrame(animate);
    const delta = clock.getDelta();
    group.rotation.y += delta * 0.15;
    if (sparkles.visible) sparkles.rotation.y -= delta * 0.08;
    if (sparklesBlue.visible) sparklesBlue.rotation.y += delta * 0.1;
    renderer.render(scene, camera);
  }
  animate();

  function onResize() {
    if (!introEl || introEl.classList.contains("gone")) return;
    const size = canvasSize();
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
    renderer.setSize(size.width, size.height, false);
  }
  window.addEventListener("resize", onResize);

  function handleActivate() {
    if (activated) return;
    activated = true;
    gsap.to(hintEl, { opacity: 0, duration: 0.4 });
    activateMaterials(materials, sparkles);
    sparklesBlue.visible = true;
    gsap.to(sparklesBlue.material, { opacity: 0.7, duration: 1.2, delay: 0.6 });

    gsap
      .timeline({ delay: 0.85 })
      .to(group.scale, { x: 1.02, y: 1.02, z: 1.02, duration: 0.55, ease: "power2.inOut" })
      .fromTo(
        wordEl,
        { opacity: 0, scale: 0.82, filter: "blur(18px)" },
        { opacity: 1, scale: 1, filter: "blur(0px)", duration: 0.7, ease: "power3.out" },
        "-=0.18"
      )
      .to(wordEl, { opacity: 0, scale: 1.12, filter: "blur(14px)", duration: 0.55, ease: "power2.in" }, "+=0.28")
      .to(introEl, { opacity: 0, duration: 0.75, ease: "power2.inOut" }, "-=0.25")
      .call(() => {
        introEl.classList.add("gone");
        introEl.style.display = "none";
        window.removeEventListener("resize", onResize);
        cancelAnimationFrame(raf);
        renderer.dispose();
        document.body.classList.remove("lock-scroll");
        onFinish?.();
      });
  }

  canvas.addEventListener("click", handleActivate, { once: false });
  canvas.addEventListener(
    "touchend",
    (e) => {
      e.preventDefault();
      handleActivate();
    },
    { passive: false }
  );

  // Safety: allow keyboard activation too
  introEl.setAttribute("tabindex", "0");
  introEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") handleActivate();
  });
}
