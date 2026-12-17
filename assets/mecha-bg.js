// 首页 Hero 的轻量 Three.js 粒子 + 线框齿轮背景。
(function () {
  const canvas = document.getElementById('mecha3d');
  if (!canvas || !window.THREE) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) {
    canvas.style.display = 'none';
    return;
  }

  const hero = canvas.closest('.hero') || canvas.parentElement;
  const THREE = window.THREE;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power'
    });
  } catch (e) {
    canvas.style.display = 'none';
    return;
  }

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.8);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  camera.position.z = 9;

  const world = new THREE.Group();
  scene.add(world);

  const isMobile = window.innerWidth < 768;
  const particleCount = isMobile ? 300 : 720;

  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 18;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 8;
    positions[i * 3 + 2] = -5 + Math.random() * 7;
  }

  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMaterial = new THREE.PointsMaterial({
    color: 0x7dd3fc,
    size: isMobile ? 0.052 : 0.06,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const particles = new THREE.Points(particleGeometry, particleMaterial);
  world.add(particles);

  function createGear(radius, teeth, color, opacity) {
    const gear = new THREE.Group();
    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const outline = [];
    const steps = teeth * 4;
    for (let i = 0; i <= steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      const toothPhase = i % 4;
      const r = toothPhase === 1 || toothPhase === 2 ? radius * 1.13 : radius * 0.92;
      outline.push(new THREE.Vector3(Math.cos(angle) * r, Math.sin(angle) * r, 0));
    }
    gear.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(outline), material));

    const inner = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      inner.push(new THREE.Vector3(Math.cos(a) * radius * 0.66, Math.sin(a) * radius * 0.66, 0));
    }
    gear.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(inner), material));

    const hub = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      hub.push(new THREE.Vector3(Math.cos(a) * radius * 0.18, Math.sin(a) * radius * 0.18, 0));
    }
    gear.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(hub), material));

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spoke = [
        new THREE.Vector3(Math.cos(a) * radius * 0.2, Math.sin(a) * radius * 0.2, 0),
        new THREE.Vector3(Math.cos(a) * radius * 0.64, Math.sin(a) * radius * 0.64, 0)
      ];
      gear.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(spoke), material));
    }

    return gear;
  }

  const gearA = createGear(isMobile ? 1.05 : 1.32, 18, 0x67e8f9, 0.58);
  gearA.position.set(isMobile ? 2.55 : 3.35, 0.28, -1.2);
  world.add(gearA);

  const gearB = createGear(isMobile ? 0.62 : 0.78, 14, 0x818cf8, 0.46);
  gearB.position.set(isMobile ? 3.55 : 4.55, -1.18, -2.1);
  gearB.rotation.z = 0.3;
  world.add(gearB);

  const gearC = createGear(0.46, 12, 0xfbbf24, 0.32);
  gearC.position.set(isMobile ? 0.9 : 1.85, -1.55, -1.8);
  world.add(gearC);

  const pointer = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };

  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  let width = 1;
  let height = 1;

  function resize() {
    width = Math.max(1, hero ? hero.clientWidth : window.innerWidth);
    height = Math.max(1, hero ? hero.clientHeight : window.innerHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = width < 700 ? 11.5 : 9;
    camera.updateProjectionMatrix();
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });

  let visible = true;
  if ('IntersectionObserver' in window && hero) {
    const observer = new IntersectionObserver((entries) => {
      visible = entries[0] ? entries[0].isIntersecting : true;
    }, { threshold: 0.02 });
    observer.observe(hero);
  }

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    if (!visible) return;

    const t = clock.getElapsedTime();
    target.x += (pointer.x - target.x) * 0.035;
    target.y += (pointer.y - target.y) * 0.035;

    particles.rotation.y = t * 0.018 + target.x * 0.08;
    particles.rotation.x = target.y * 0.035;

    gearA.rotation.z = t * 0.10;
    gearB.rotation.z = -t * 0.15 + 0.3;
    gearC.rotation.z = t * 0.19;

    world.rotation.y += (target.x * 0.10 - world.rotation.y) * 0.04;
    world.rotation.x += (-target.y * 0.06 - world.rotation.x) * 0.04;

    renderer.render(scene, camera);
  }

  animate();
})();
