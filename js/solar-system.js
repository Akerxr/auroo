import * as THREE from "three";

const PLANETS = [
  { id: "mediamora", name: "MediaMora", image: "assets/images/planet-mediamora.jpg", link: "https://www.facebook.com/MediaMora.Company", radius: 2.6, speed: 0.18, size: 0.46, tilt: 0.1 },
  { id: "artstudio", name: "ART Studio", image: "assets/images/planet-artstudio.jpg", link: "https://www.facebook.com/ART.Production.Tanta", radius: 3.4, speed: -0.13, size: 0.4, tilt: -0.15 },
  { id: "eventos", name: "Eventos Tanta", image: "assets/images/planet-eventos.jpg", link: "https://www.facebook.com/Eventos.Planning", radius: 4.2, speed: 0.1, size: 0.5, tilt: 0.08 },
  { id: "sphinx", name: "Sphinx IT Solutions", image: "assets/images/planet-sphinx.jpg", link: "https://www.facebook.com/people/Sphinx-It-Solutions/61580418782435/", radius: 5.0, speed: -0.08, size: 0.44, tilt: -0.1 },
];

export function initSolarSystem() {
  const canvas = document.getElementById("solar-canvas");
  const wrap = canvas?.closest(".solar-wrap");
  const tooltip = document.getElementById("solarTooltip");
  if (!canvas || !wrap) return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, wrap.clientWidth / wrap.clientHeight, 0.1, 100);
  camera.position.set(0, 4.2, 9.5);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const core = new THREE.PointLight(0xff2e8b, 2.2, 14);
  core.position.set(0, 0, 0);
  scene.add(core);
  const fill = new THREE.PointLight(0x5fd8ff, 1, 16);
  fill.position.set(0, 4, 4);
  scene.add(fill);

  const loader = new THREE.TextureLoader();
  const planetMeshes = [];

  // orbit rings
  PLANETS.forEach((p) => {
    const ringGeo = new THREE.RingGeometry(p.radius - 0.01, p.radius + 0.01, 128);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x9a6bff, transparent: true, opacity: 0.18, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2 + p.tilt;
    scene.add(ring);
  });

  PLANETS.forEach((p) => {
    const geo = new THREE.SphereGeometry(p.size, 48, 48);
    const tex = loader.load(p.image);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.1, emissive: 0x220022, emissiveIntensity: 0.15 });
    const mesh = new THREE.Mesh(geo, mat);
    const glowGeo = new THREE.SphereGeometry(p.size * 1.22, 32, 32);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff2e8b, transparent: true, opacity: 0.12, side: THREE.BackSide });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    mesh.add(glow);
    mesh.userData = p;
    scene.add(mesh);
    planetMeshes.push({ mesh, angle: Math.random() * Math.PI * 2, ...p });
  });

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2(-10, -10);
  let hovered = null;
  let touchMoved = false;

  function updatePointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -(((clientY - rect.top) / rect.height) * 2 - 1);
  }

  canvas.addEventListener("mousemove", (e) => {
    updatePointer(e.clientX, e.clientY);
    if (tooltip) {
      tooltip.style.left = `${e.clientX}px`;
      tooltip.style.top = `${e.clientY}px`;
    }
  });
  canvas.addEventListener("mouseleave", () => {
    pointerNDC.set(-10, -10);
    tooltip?.classList.remove("visible");
    canvas.style.cursor = "default";
  });
  canvas.addEventListener(
    "touchstart",
    (e) => {
      const t = e.touches[0];
      touchMoved = false;
      if (t) updatePointer(t.clientX, t.clientY);
    },
    { passive: true }
  );
  canvas.addEventListener(
    "touchmove",
    (e) => {
      touchMoved = true;
      const t = e.touches[0];
      if (t) updatePointer(t.clientX, t.clientY);
    },
    { passive: true }
  );

  function handleClick() {
    if (hovered) {
      window.open(hovered.link, "_blank", "noopener");
    }
  }
  canvas.addEventListener("click", handleClick);
  canvas.addEventListener("touchend", () => {
    if (!touchMoved && hovered) window.open(hovered.link, "_blank", "noopener");
  });

  function resize() {
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const delta = clock.getDelta();

    planetMeshes.forEach((p) => {
      p.angle += delta * p.speed;
      p.mesh.position.set(
        Math.cos(p.angle) * p.radius,
        Math.sin(p.angle * 0.6) * 0.3 * Math.sign(p.tilt || 1),
        Math.sin(p.angle) * p.radius * Math.cos(p.tilt)
      );
      p.mesh.rotation.y += delta * 0.4;
      const targetScale = hovered === p ? 1.35 : 1;
      p.mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.15);
    });

    raycaster.setFromCamera(pointerNDC, camera);
    const intersects = raycaster.intersectObjects(planetMeshes.map((p) => p.mesh));
    if (intersects.length > 0) {
      const match = planetMeshes.find((p) => p.mesh === intersects[0].object);
      if (match !== hovered) {
        hovered = match;
        canvas.style.cursor = "pointer";
        if (tooltip) {
          tooltip.textContent = match.name;
          tooltip.classList.add("visible");
        }
      }
    } else if (hovered) {
      hovered = null;
      canvas.style.cursor = "default";
      tooltip?.classList.remove("visible");
    }

    core.intensity = 2 + Math.sin(clock.getElapsedTime() * 2) * 0.4;

    renderer.render(scene, camera);
  }
  animate();
}
