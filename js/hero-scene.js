import * as THREE from "three";

const NOISE_GLSL = `
  vec3 mod289(vec3 x){return x - floor(x * (1.0/289.0)) * 289.0;}
  vec4 mod289(vec4 x){return x - floor(x * (1.0/289.0)) * 289.0;}
  vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
  float snoise(vec3 v){
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ *ns.x + ns.yyyy;
    vec4 y = y_ *ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }
`;

export function initHeroScene() {
  const canvas = document.getElementById("hero-canvas");
  const heroSection = document.getElementById("hero");
  const skyEl = document.getElementById("heroSky");
  const mountainsEl = document.getElementById("heroMountains");
  if (!canvas || !heroSection) return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, canvas.clientWidth / canvas.clientHeight, 0.1, 100);
  camera.position.set(0, 1.6, 6.2);
  camera.lookAt(0, 0.2, 0);
  const raycaster = new THREE.Raycaster();
  const hitPointer = new THREE.Vector2();

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  scene.add(new THREE.AmbientLight(0xffffff, 0.4));
  const key = new THREE.PointLight(0xff2e8b, 1.2, 20);
  key.position.set(2, 3, 3);
  scene.add(key);
  const fill = new THREE.PointLight(0x3d6bff, 1, 20);
  fill.position.set(-3, 1, -1);
  scene.add(fill);

  // ---------- water plane ----------
  const waterGeo = new THREE.PlaneGeometry(14, 10, 180, 140);
  const waterUniforms = {
    uTime: { value: 0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uPointerStrength: { value: 0 },
    uColorA: { value: new THREE.Color("#7a3bff") },
    uColorB: { value: new THREE.Color("#ff2e8b") },
  };
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: `
      ${NOISE_GLSL}
      uniform float uTime;
      uniform vec2 uPointer;
      uniform float uPointerStrength;
      varying float vElevation;
      void main() {
        vec3 pos = position;
        float wave = snoise(vec3(pos.x * 0.35, pos.y * 0.35, uTime * 0.18)) * 0.22;
        wave += snoise(vec3(pos.x * 0.9, pos.y * 0.9, uTime * 0.3)) * 0.08;
        float d = distance(vec2(pos.x, pos.y), uPointer * vec2(7.0, 5.0));
        float ripple = sin(d * 2.2 - uTime * 2.4) * exp(-d * 0.35) * uPointerStrength * 0.5;
        float elevation = wave + ripple;
        pos.z += elevation;
        vElevation = elevation;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying float vElevation;
      void main() {
        float mixF = clamp(vElevation * 2.2 + 0.5, 0.0, 1.0);
        vec3 color = mix(uColorA, uColorB, mixF);
        float alpha = 0.55 + vElevation * 0.6;
        gl_FragColor = vec4(color, clamp(alpha, 0.25, 0.85));
      }
    `,
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.rotation.x = -Math.PI / 2.35;
  water.position.y = -1.4;
  water.position.z = 0.5;
  scene.add(water);

  // ---------- floating oval ----------
  const ovalGeo = new THREE.IcosahedronGeometry(1, 24);
  const ovalUniforms = {
    uTime: { value: 0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uDragOffset: { value: new THREE.Vector2(0, 0) },
    uPointerStrength: { value: 0 },
    uDragStrength: { value: 0 },
    uVelocity: { value: 0 },
    uColorA: { value: new THREE.Color("#ff2e8b") },
    uColorB: { value: new THREE.Color("#5fd8ff") },
  };
  const ovalMat = new THREE.ShaderMaterial({
    uniforms: ovalUniforms,
    vertexShader: `
      ${NOISE_GLSL}
      uniform float uTime;
      uniform vec2 uPointer;
      uniform vec2 uDragOffset;
      uniform float uPointerStrength;
      uniform float uDragStrength;
      uniform float uVelocity;
      varying float vNoise;
      varying vec3 vNormal;
      void main() {
        float slow = snoise(vec3(position.x * 1.05, position.y * 1.05, uTime * 0.25));
        float tight = snoise(vec3(position.y * 2.6 + uPointer.x * 1.7, position.z * 2.6 + uPointer.y * 1.7, uTime * 0.65));
        float fragments = snoise(vec3(position.x * 5.0 + uTime, position.y * 5.0 - uPointer.x, position.z * 5.0 + uPointer.y));
        vec3 pullDir = normalize(vec3(uPointer.x * 1.3, uPointer.y * 0.9, 0.45));
        float pull = pow(max(dot(normal, pullDir), 0.0), 2.0);
        float squeeze = sin((position.x * uPointer.y - position.y * uPointer.x) * 4.6 + uTime * 1.55) * 0.12 * uDragStrength;
        float distortion = slow * (0.11 + uDragStrength * 0.38 + uVelocity * 0.18);
        distortion += tight * (0.025 + uDragStrength * 0.16 + uVelocity * 0.22);
        distortion += fragments * uVelocity * 0.2;
        distortion += pull * (0.06 + uDragStrength * 0.42 + uVelocity * 0.32);
        distortion += squeeze;
        vec3 pos = position + normal * distortion;
        vec2 dragDir = normalize(uDragOffset + vec2(0.001, 0.001));
        float frontPull = smoothstep(-0.35, 0.95, dot(normal.xy, dragDir));
        float backHold = 1.0 - frontPull;
        pos.x += uDragOffset.x * (0.2 + frontPull * 0.48) * uDragStrength;
        pos.y += uDragOffset.y * (0.14 + frontPull * 0.36) * uDragStrength;
        pos.z += backHold * uVelocity * 0.18;
        pos.x += normal.y * uPointer.x * (uDragStrength * 0.18 + uVelocity * 0.24);
        pos.y += normal.x * uPointer.y * (uDragStrength * 0.14 + uVelocity * 0.18);
        vNoise = slow + tight * 0.35 + pull * 0.5;
        vNormal = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying float vNoise;
      varying vec3 vNormal;
      void main() {
        float fresnel = pow(1.0 - abs(vNormal.z), 2.2);
        vec3 base = mix(uColorA, uColorB, clamp(vNoise * 1.5 + 0.5, 0.0, 1.0));
        vec3 color = base + fresnel * 0.5;
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
  const oval = new THREE.Mesh(ovalGeo, ovalMat);
  oval.scale.set(1.15, 0.82, 1.0);
  function getOvalHome() {
    const w = window.innerWidth;
    if (w <= 640) return { x: 0.55, y: 1.35, dragX: 0.72, dragY: 0.72 };
    if (w <= 900) return { x: 0.95, y: 1.25, dragX: 0.95, dragY: 0.82 };
    return { x: 1.6, y: 1.1, dragX: 1.35, dragY: 0.95 };
  }
  oval.position.set(getOvalHome().x, getOvalHome().y, -1.2);
  scene.add(oval);

  // subtle scatter of points behind as stars
  const starGeo = new THREE.BufferGeometry();
  const starCount = 140;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 16;
    starPos[i * 3 + 1] = Math.random() * 6 + 0.5;
    starPos[i * 3 + 2] = -4 - Math.random() * 6;
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.03, transparent: true, opacity: 0.55 });
  scene.add(new THREE.Points(starGeo, starMat));

  const pointer = { x: 0, y: 0, strength: 0, velocity: 0, drag: 0 };
  const slime = { x: 0, y: 0, stretchX: 0, stretchY: 0 };
  const targetPointer = { x: 0, y: 0 };
  const dragTarget = { x: 0, y: 0 };
  let isDraggingShape = false;
  let lastPointer = null;
  let raf = null;

  function pointerHitsOval(clientX, clientY) {
    const rect = heroSection.getBoundingClientRect();
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return false;

    hitPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    hitPointer.y = -(((clientY - rect.top) / rect.height) * 2 - 1);
    raycaster.setFromCamera(hitPointer, camera);
    return raycaster.intersectObject(oval, false).length > 0;
  }

  function setPointerFromEvent(clientX, clientY) {
    const rect = heroSection.getBoundingClientRect();
    targetPointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    targetPointer.y = -(((clientY - rect.top) / rect.height) * 2 - 1);
    if (isDraggingShape) {
      dragTarget.x = targetPointer.x;
      dragTarget.y = targetPointer.y;
    }

    if (isDraggingShape && lastPointer) {
      const dx = clientX - lastPointer.x;
      const dy = clientY - lastPointer.y;
      const dt = Math.max(16, performance.now() - lastPointer.t);
      pointer.velocity = Math.min(1.8, Math.hypot(dx, dy) / dt / 1.05);
    }
    lastPointer = { x: clientX, y: clientY, t: performance.now() };
  }

  function startShapeDrag(clientX, clientY) {
    if (!pointerHitsOval(clientX, clientY)) return;
    isDraggingShape = true;
    lastPointer = { x: clientX, y: clientY, t: performance.now() };
    setPointerFromEvent(clientX, clientY);
    heroSection.classList.add("grabbing-slime");
  }

  function stopShapeDrag() {
    isDraggingShape = false;
    heroSection.classList.remove("grabbing-slime");
  }

  window.addEventListener(
    "mousemove",
    (e) => setPointerFromEvent(e.clientX, e.clientY),
    { passive: true }
  );
  window.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches[0]) setPointerFromEvent(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true }
  );
  window.addEventListener("mousedown", (e) => startShapeDrag(e.clientX, e.clientY));
  window.addEventListener("mouseup", stopShapeDrag);
  window.addEventListener("mouseleave", stopShapeDrag);
  window.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches[0]) startShapeDrag(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true }
  );
  window.addEventListener("touchend", stopShapeDrag);
  window.addEventListener("touchcancel", stopShapeDrag);

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    pointer.x += (targetPointer.x - pointer.x) * 0.05;
    pointer.y += (targetPointer.y - pointer.y) * 0.05;
    const targetStrength = Math.min(1, Math.hypot(targetPointer.x, targetPointer.y) + 0.15);
    pointer.strength += (targetStrength - pointer.strength) * 0.04;
    pointer.drag += ((isDraggingShape ? 1 : 0) - pointer.drag) * 0.075;
    pointer.velocity *= isDraggingShape ? 0.94 : 0.9;

    const slimeTargetX = isDraggingShape ? dragTarget.x : 0;
    const slimeTargetY = isDraggingShape ? dragTarget.y : 0;
    slime.x += (slimeTargetX - slime.x) * (isDraggingShape ? 0.12 : 0.07);
    slime.y += (slimeTargetY - slime.y) * (isDraggingShape ? 0.12 : 0.07);
    slime.stretchX += ((slimeTargetX - slime.x) - slime.stretchX) * 0.16;
    slime.stretchY += ((slimeTargetY - slime.y) - slime.stretchY) * 0.16;

    waterUniforms.uTime.value = t;
    waterUniforms.uPointer.value.set(pointer.x, pointer.y);
    waterUniforms.uPointerStrength.value = pointer.strength;

    ovalUniforms.uTime.value = t;
    ovalUniforms.uPointer.value.set(pointer.x, pointer.y);
    ovalUniforms.uDragOffset.value.set(slime.stretchX, slime.stretchY);
    ovalUniforms.uPointerStrength.value = pointer.strength;
    ovalUniforms.uDragStrength.value = pointer.drag;
    ovalUniforms.uVelocity.value = pointer.velocity;

    oval.rotation.y = t * 0.15 + slime.x * 0.55 + slime.stretchX * 0.45;
    oval.rotation.x = Math.sin(t * 0.3) * 0.1 + slime.y * 0.34 + slime.stretchY * 0.28;
    const ovalHome = getOvalHome();
    oval.position.x = ovalHome.x + slime.x * ovalHome.dragX;
    oval.position.y = ovalHome.y + Math.sin(t * 0.6) * 0.12 + slime.y * ovalHome.dragY;
    oval.scale.x = 1.15 + Math.abs(slime.stretchX) * 0.76 + pointer.drag * 0.16 + pointer.velocity * 0.1;
    oval.scale.y = 0.82 + Math.abs(slime.stretchY) * 0.48 + pointer.drag * 0.08 - pointer.velocity * 0.025;
    oval.scale.z = 1 + pointer.drag * 0.2 + pointer.velocity * 0.12;

    camera.position.x = pointer.x * 0.4;
    camera.position.y = 1.6 + pointer.y * 0.2;
    camera.lookAt(0, 0.2, 0);

    if (skyEl) skyEl.style.transform = `translate3d(${pointer.x * -10}px, ${pointer.y * -6}px, 0)`;
    if (mountainsEl) mountainsEl.style.transform = `translate3d(${pointer.x * -22}px, ${pointer.y * -4}px, 0)`;

    renderer.render(scene, camera);
  }
  animate();
}
