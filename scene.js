(() => {
  const button = document.getElementById("open-gift");
  const hint = document.querySelector(".hint");
  const status = document.getElementById("scene-status");
  const sceneElement = document.getElementById("scene");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let openPresent = () => {};
  let resetPresent = () => {};

  button.addEventListener("click", () => {
    const opening = button.getAttribute("aria-expanded") !== "true";
    button.setAttribute("aria-expanded", String(opening));
    button.querySelector("span").textContent = opening ? "Refermer le cadeau" : "Ouvrir ton cadeau";
    button.setAttribute("aria-label", opening ? "Refermer le cadeau" : "Ouvrir ton cadeau");
    hint.lastChild.textContent = opening ? " Un cœur rien que pour toi" : " Appuie pour découvrir la surprise";
    if (opening) openPresent();
    else resetPresent();
  });

  try {
    if (!window.THREE) throw new Error("Three.js n’a pas pu être chargé.");
    const T = window.THREE;
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    sceneElement.appendChild(renderer.domElement);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(11, 9, 17);
    camera.lookAt(0, 1, 0);

    scene.add(new T.HemisphereLight(0xc8e8ff, 0x4a4b51, 2.0));
    const moonlight = new T.DirectionalLight(0xd6e9ff, 2.6);
    moonlight.position.set(-5, 14, 8);
    moonlight.castShadow = true;
    moonlight.shadow.mapSize.set(1024, 1024);
    Object.assign(moonlight.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
    moonlight.shadow.bias = -0.0003;
    scene.add(moonlight);
    const warmLight = new T.PointLight(0xffbb72, 35, 18);
    warmLight.position.set(1, 4, 5);
    scene.add(warmLight);

    const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: 0.82, ...extra });
    const snow = mat(0xe4f3f5);
    const snowSide = mat(0x9ab7bf);
    const trunk = mat(0x76513b);
    const pine = mat(0x235849);
    const pineDark = mat(0x194b3d);
    const red = mat(0x9f3030);
    const gold = mat(0xf3c879, { metalness: 0.4, roughness: 0.35 });
    const dark = mat(0x473b37);
    const windowMat = mat(0xffd69a, { emissive: 0xff9d42, emissiveIntensity: 1.2 });

    function mesh(geometry, material, x, y, z, parent = scene) {
      const object = new T.Mesh(geometry, material);
      object.position.set(x, y, z);
      object.castShadow = true;
      object.receiveShadow = true;
      parent.add(object);
      return object;
    }

    function box(w, h, d, material, x, y, z, parent) {
      return mesh(new T.BoxGeometry(w, h, d), material, x, y, z, parent);
    }

    const village = new T.Group();
    scene.add(village);
    mesh(new T.CylinderGeometry(6.3, 5.85, 0.85, 64), snowSide, 0, -0.5, 0, village);
    mesh(new T.CylinderGeometry(6.32, 6.3, 0.18, 64), snow, 0, -0.03, 0, village);
    mesh(new T.TorusGeometry(6.12, 0.045, 8, 80), gold, 0, -0.62, 0, village).rotation.x = Math.PI / 2;

    function house(x, z, scale, color) {
      const group = new T.Group();
      group.position.set(x, 0, z);
      group.scale.setScalar(scale);
      village.add(group);
      box(2.2, 1.85, 1.8, mat(color), 0, 0.98, 0, group);
      const roof = mesh(new T.ConeGeometry(1.95, 1.35, 4), dark, 0, 2.56, 0, group);
      roof.rotation.y = Math.PI / 4;
      const roofSnow = mesh(new T.ConeGeometry(2.04, 1.35, 4), snow, 0, 2.71, 0, group);
      roofSnow.rotation.y = Math.PI / 4;
      box(0.35, 0.85, 0.35, mat(0x986c5e), -0.62, 2.65, -0.24, group);
      box(0.44, 0.12, 0.44, snow, -0.62, 3.08, -0.24, group);
      box(0.57, 0.94, 0.08, mat(0x5a3830), 0, 0.47, 0.94, group);
      mesh(new T.SphereGeometry(0.045, 8, 6), gold, 0.18, 0.48, 1, group);
      for (const wx of [-0.69, 0.69]) {
        box(0.48, 0.52, 0.04, windowMat, wx, 1.15, 0.925, group);
        box(0.04, 0.56, 0.06, snow, wx, 1.15, 0.96, group);
        box(0.52, 0.04, 0.06, snow, wx, 1.15, 0.96, group);
        box(0.6, 0.07, 0.12, snow, wx, 1.46, 0.96, group);
      }
      box(0.04, 0.55, 0.55, windowMat, 1.115, 1.15, 0.05, group);
      box(0.06, 0.58, 0.04, snow, 1.14, 1.15, 0.05, group);
      box(0.06, 0.04, 0.59, snow, 1.14, 1.15, 0.05, group);
      return group;
    }
    house(-2.55, -1.55, 1.03, 0xb7614e);
    house(1.65, -2.45, 0.83, 0xd7b88c);
    house(-3.9, 1.05, 0.58, 0x77938b);

    function tree(x, z, scale) {
      const group = new T.Group();
      group.position.set(x, 0, z);
      group.scale.setScalar(scale);
      village.add(group);
      mesh(new T.CylinderGeometry(0.17, 0.22, 0.8, 8), trunk, 0, 0.4, 0, group);
      for (let i = 0; i < 3; i++) {
        const radius = 1.05 - i * 0.2;
        const y = 0.95 + i * 0.62;
        mesh(new T.ConeGeometry(radius, 1.55, 9), i % 2 ? pineDark : pine, 0, y, 0, group);
        mesh(new T.ConeGeometry(radius * 1.02, 0.48, 9), snow, 0, y + 0.57, 0, group);
      }
      return group;
    }
    tree(-4.2, -2.5, 0.85);
    tree(-0.2, -3.4, 0.7);
    tree(3.9, -1.6, 1.03);
    tree(4.4, 1.0, 0.66);
    tree(-4.45, 2.45, 0.56);
    const mainTree = tree(2.35, 0.35, 1.15);

    const starShape = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const angle = Math.PI / 2 + i * Math.PI / 5;
      const radius = i % 2 ? 0.14 : 0.32;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) starShape.moveTo(x, y);
      else starShape.lineTo(x, y);
    }
    starShape.closePath();
    const star = mesh(new T.ExtrudeGeometry(starShape, { depth: 0.08, bevelEnabled: false }), gold, 0, 3.12, 0, mainTree);
    star.rotation.y = 0.5;
    const starGlow = new T.PointLight(0xffd483, 5, 4);
    starGlow.position.set(0, 3.1, 0.3);
    mainTree.add(starGlow);

    for (let i = 0; i < 25; i++) {
      const level = i / 25;
      const angle = i * 2.4;
      const radius = 0.8 * (1 - level * 0.55);
      mesh(new T.SphereGeometry(0.065, 8, 6), i % 3 ? gold : red,
        Math.cos(angle) * radius, 0.8 + level * 2.15, Math.sin(angle) * radius, mainTree);
    }

    const present = new T.Group();
    present.position.set(0.1, 0, 2.85);
    present.rotation.y = -0.18;
    village.add(present);
    box(1.45, 1.08, 1.26, red, 0, 0.57, 0, present);
    box(0.22, 1.1, 1.28, gold, 0, 0.57, 0, present);
    box(1.47, 1.1, 0.2, gold, 0, 0.57, 0, present);
    const lid = new T.Group();
    lid.position.y = 1.2;
    present.add(lid);
    box(1.58, 0.28, 1.38, red, 0, 0, 0, lid);
    box(0.22, 0.3, 1.4, gold, 0, 0, 0, lid);
    box(1.6, 0.3, 0.2, gold, 0, 0, 0, lid);
    for (const side of [-1, 1]) {
      const bow = mesh(new T.TorusGeometry(0.22, 0.065, 8, 20), gold, side * 0.21, 0.23, 0, lid);
      bow.rotation.z = side * 0.65;
    }
    mesh(new T.SphereGeometry(0.11, 12, 8), gold, 0, 0.2, 0, lid);

    const heartShape = new T.Shape();
    heartShape.moveTo(0, -0.82);
    heartShape.bezierCurveTo(-0.2, -0.62, -1, -0.05, -1, 0.48);
    heartShape.bezierCurveTo(-1, 1.12, -0.18, 1.2, 0, 0.62);
    heartShape.bezierCurveTo(0.18, 1.2, 1, 1.12, 1, 0.48);
    heartShape.bezierCurveTo(1, -0.05, 0.2, -0.62, 0, -0.82);
    const heartMaterial = new T.MeshStandardMaterial({
      color: 0xf04451,
      emissive: 0x9f1029,
      emissiveIntensity: 0.7,
      metalness: 0.18,
      roughness: 0.25
    });
    const heart = mesh(
      new T.ExtrudeGeometry(heartShape, {
        depth: 0.36,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: 0.1,
        bevelThickness: 0.1,
        curveSegments: 16
      }),
      heartMaterial,
      0,
      1.25,
      0,
      present
    );
    heart.position.z = 0.06;
    heart.scale.setScalar(0);
    heart.rotation.y = 0;
    const heartGlow = new T.PointLight(0xff304b, 0, 8);
    heartGlow.position.set(0, 1.8, 1.2);
    present.add(heartGlow);

    for (let i = 0; i < 22; i++) {
      const angle = i * 2.4;
      const radius = 2.1 + (i % 3) * 0.15;
      mesh(new T.SphereGeometry(0.07 + (i % 3) * 0.02, 7, 5), snowSide,
        Math.cos(angle) * radius - 1, 0.09, Math.sin(angle) * radius + 1.5, village);
    }

    const flakesCount = 340;
    const positions = new Float32Array(flakesCount * 3);
    for (let i = 0; i < flakesCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 22;
      positions[i * 3 + 1] = Math.random() * 15;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 18;
    }
    const flakeGeometry = new T.BufferGeometry();
    flakeGeometry.setAttribute("position", new T.BufferAttribute(positions, 3));
    const flakes = new T.Points(flakeGeometry, new T.PointsMaterial({
      color: 0xffffff, size: 0.065, transparent: true, opacity: 0.8, depthWrite: false
    }));
    scene.add(flakes);

    let openingAt = 0;
    let closingAt = 0;
    openPresent = () => {
      if (reducedMotion) {
        lid.position.y = 2.1;
        lid.rotation.z = 0.6;
        heart.scale.setScalar(1.7);
        heart.position.y = 2.8;
        heartGlow.intensity = 5;
        renderer.render(scene, camera);
      } else {
        openingAt = performance.now();
        closingAt = 0;
      }
    };
    resetPresent = () => {
      if (reducedMotion) {
        lid.position.set(0, 1.2, 0);
        lid.rotation.set(0, 0, 0);
        heart.scale.setScalar(0);
        heart.position.y = 1.25;
        heartGlow.intensity = 0;
      } else {
        closingAt = performance.now();
        openingAt = 0;
      }
      if (reducedMotion) renderer.render(scene, camera);
    };

    function resize() {
      const width = sceneElement.clientWidth;
      const height = sceneElement.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.position.set(11, 9, 17);
      camera.lookAt(0, 1, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      renderer.render(scene, camera);
    }
    window.addEventListener("resize", resize);
    resize();

    if (!reducedMotion) {
      let previous = performance.now();
      function animate(now) {
        const delta = Math.min((now - previous) / 1000, 0.05);
        previous = now;
        village.rotation.y = Math.sin(now * 0.00016) * 0.09;
        starGlow.intensity = 4 + Math.sin(now * 0.003) * 1.5;
        heart.rotation.y = Math.sin(now * 0.0015) * 0.08;
        heart.position.y = 2.8 + Math.sin(now * 0.002) * 0.07;
        heartMaterial.emissiveIntensity = 0.65 + Math.sin(now * 0.003) * 0.2;
        for (let i = 0; i < flakesCount; i++) {
          positions[i * 3 + 1] -= delta * (0.4 + (i % 5) * 0.08);
          if (positions[i * 3 + 1] < -1) positions[i * 3 + 1] = 14;
        }
        flakeGeometry.attributes.position.needsUpdate = true;
        if (openingAt) {
          const progress = Math.min((now - openingAt) / 1200, 1);
          const ease = 1 - Math.pow(1 - progress, 3);
          lid.position.y = 1.2 + ease * 1.7;
          lid.position.x = ease * 0.8;
          lid.rotation.z = ease * 0.9;
          heart.scale.setScalar(1.7 * ease);
          heart.position.y = 1.25 + 1.55 * ease;
          heartGlow.intensity = 5 * ease;
          if (progress === 1) openingAt = 0;
        }
        if (closingAt) {
          const progress = Math.min((now - closingAt) / 700, 1);
          const ease = Math.pow(1 - progress, 2);
          lid.position.y = 1.2 + 1.7 * ease;
          lid.position.x = 0.8 * ease;
          lid.rotation.z = 0.9 * ease;
          heart.scale.setScalar(1.7 * ease);
          heart.position.y = 1.25 + 1.55 * ease;
          heartGlow.intensity = 5 * ease;
          if (progress === 1) {
            closingAt = 0;
            lid.position.set(0, 1.2, 0);
            lid.rotation.set(0, 0, 0);
            heart.scale.setScalar(0);
            heart.position.y = 1.25;
            heartGlow.intensity = 0;
          }
        }
        renderer.render(scene, camera);
        requestAnimationFrame(animate);
      }
      requestAnimationFrame(animate);
    }
  } catch (error) {
    console.error("La scène 3D n’a pas pu démarrer :", error);
    status.textContent = "Le village 3D n’est pas disponible sur cet appareil, mais la surprise t’attend quand même. Je t’aime, Papa. ♥";
  }
})();
