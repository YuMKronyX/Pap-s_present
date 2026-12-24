(() => {
  const button = document.getElementById("open-gift");
  const hint = document.querySelector(".hint");
  const status = document.getElementById("scene-status");
  const sceneElement = document.getElementById("scene");
  const placeholder = document.getElementById("scene-placeholder");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = window.matchMedia("(max-width: 700px)").matches;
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

  function initialize() {
  try {
    if (!window.THREE) throw new Error("Three.js n’a pas pu être chargé.");
    const T = window.THREE;
    const renderer = new T.WebGLRenderer({ antialias: !mobile, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    sceneElement.appendChild(renderer.domElement);

    const scene = new T.Scene();
    scene.background = new T.Color(0x142a37);
    scene.fog = new T.FogExp2(0x142a37, 0.035);
    const camera = new T.PerspectiveCamera(36, 1, 0.1, 100);
    const pointer = new T.Vector2();
    const cameraBase = new T.Vector3();
    const cameraTarget = new T.Vector3();
    const cameraStart = performance.now();
    camera.position.set(13, 9, 23);
    camera.lookAt(0, mobile ? 2.6 : 1.3, 0);

    scene.add(new T.HemisphereLight(0x9ab8d5, 0x253436, 1.25));
    const moonlight = new T.DirectionalLight(0xb9d3ff, 2.0);
    moonlight.position.set(-5, 14, 8);
    moonlight.castShadow = true;
    moonlight.shadow.mapSize.set(mobile ? 768 : 1536, mobile ? 768 : 1536);
    Object.assign(moonlight.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11 });
    moonlight.shadow.bias = -0.0003;
    moonlight.shadow.normalBias = 0.025;
    scene.add(moonlight);
    const warmLight = new T.PointLight(0xffae59, 12, 12);
    warmLight.position.set(-2.2, 2.3, 1.1);
    scene.add(warmLight);

    function texture(kind) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 256;
      const context = canvas.getContext("2d");
      context.fillStyle = kind === "wood" ? "#a49b8b" : "#c7c7c7";
      context.fillRect(0, 0, 256, 256);
      for (let i = 0; i < (kind === "wood" ? 1400 : 6500); i++) {
        const shade = Math.floor(100 + Math.random() * 130);
        context.fillStyle = `rgba(${shade},${shade},${shade},${kind === "wood" ? 0.12 : 0.18})`;
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        context.fillRect(x, y, kind === "wood" ? 3 + Math.random() * 35 : 1, kind === "wood" ? 0.5 : 1);
      }
      const result = new T.CanvasTexture(canvas);
      result.wrapS = result.wrapT = T.RepeatWrapping;
      return result;
    }
    const snowTexture = texture("snow");
    snowTexture.repeat.set(8, 8);
    const woodTexture = texture("wood");
    woodTexture.repeat.set(2, 2);
    const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: 0.82, ...extra });
    const snow = mat(0xd7e3ed, { bumpMap: snowTexture, bumpScale: 0.035, roughness: 0.95 });
    const trunk = mat(0x503b30, { bumpMap: woodTexture, bumpScale: 0.09 });
    const pine = mat(0x224436);
    const red = mat(0x9f3030);
    const gold = mat(0xf3c879, { metalness: 0.4, roughness: 0.35 });
    const dark = mat(0x473b37);
    const windowMat = mat(0xffd69a, { emissive: 0xffa43e, emissiveIntensity: 2.0 });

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

    function roundedBox(w, h, d, radius, material, x, y, z, parent) {
      const geometry = new T.BoxGeometry(w, h, d, 8, 8, 8);
      const positions = geometry.attributes.position;
      const normals = geometry.attributes.normal;
      const core = new T.Vector3();
      const offset = new T.Vector3();
      for (let i = 0; i < positions.count; i++) {
        core.set(
          T.MathUtils.clamp(positions.getX(i), -w / 2 + radius, w / 2 - radius),
          T.MathUtils.clamp(positions.getY(i), -h / 2 + radius, h / 2 - radius),
          T.MathUtils.clamp(positions.getZ(i), -d / 2 + radius, d / 2 - radius)
        );
        offset.set(positions.getX(i) - core.x, positions.getY(i) - core.y, positions.getZ(i) - core.z).normalize();
        normals.setXYZ(i, offset.x, offset.y, offset.z);
        positions.setXYZ(i, core.x + offset.x * radius, core.y + offset.y * radius, core.z + offset.z * radius);
      }
      return mesh(geometry, material, x, y, z, parent);
    }

    const village = new T.Group();
    scene.add(village);
    const environment = new T.Group();
    village.add(environment);
    const terrain = mesh(new T.PlaneGeometry(90, 90, 80, 80), snow, 0, -0.08, 0, environment);
    terrain.rotation.x = -Math.PI / 2;
    const terrainPositions = terrain.geometry.attributes.position;
    for (let i = 0; i < terrainPositions.count; i++) {
      const x = terrainPositions.getX(i);
      const y = terrainPositions.getY(i);
      const distance = Math.hypot(x, y);
      const height = Math.max(0, Math.min(1, (distance - 4.5) / 5)) *
        (0.32 * Math.sin(x * 0.46) * Math.cos(y * 0.37) + 0.15 * Math.sin(x * 0.9 + y * 0.3));
      terrainPositions.setZ(i, height);
    }
    terrain.geometry.computeVertexNormals();

    function house(x, z, scale, color) {
      const group = new T.Group();
      group.position.set(x, 0, z);
      group.scale.setScalar(scale);
      environment.add(group);
      const siding = mat(color, { bumpMap: woodTexture, bumpScale: 0.07 });
      const trim = mat(0xc8b69b, { bumpMap: woodTexture, bumpScale: 0.04 });
      box(2.2, 1.85, 1.8, siding, 0, 0.98, 0, group);
      const gable = new T.Shape();
      gable.moveTo(-1.1, 0);
      gable.lineTo(1.1, 0);
      gable.lineTo(0, 0.83);
      gable.closePath();
      mesh(new T.ExtrudeGeometry(gable, { depth: 1.8, bevelEnabled: false }), siding, 0, 1.9, -0.9, group);
      for (const side of [-1, 1]) {
        const panel = box(1.53, 0.13, 2.15, dark, side * 0.58, 2.31, 0, group);
        panel.rotation.z = -side * 0.65;
        const cap = box(1.59, 0.13, 2.2, snow, side * 0.58, 2.4, 0, group);
        cap.rotation.z = -side * 0.65;
        box(0.1, 1.85, 0.12, trim, side * 1.05, 0.98, 0.94, group);
      }
      for (let i = 0; i < 9; i++) {
        box(2.2, 0.025, 0.018, dark, 0, 0.15 + i * 0.2, 0.912, group);
        box(0.018, 0.025, 1.8, dark, 1.11, 0.15 + i * 0.2, 0, group);
      }
      box(0.35, 1.15, 0.38, mat(0x6a5246, { bumpMap: woodTexture, bumpScale: 0.06 }), -0.62, 2.85, -0.24, group);
      box(0.46, 0.12, 0.49, snow, -0.62, 3.46, -0.24, group);
      box(0.66, 1.06, 0.12, trim, 0, 0.52, 0.94, group);
      box(0.55, 0.95, 0.14, mat(0x4a2920, { bumpMap: woodTexture, bumpScale: 0.06 }), 0, 0.48, 0.99, group);
      mesh(new T.SphereGeometry(0.045, 8, 6), gold, 0.18, 0.48, 1, group);
      for (const wx of [-0.69, 0.69]) {
        box(0.48, 0.52, 0.04, windowMat, wx, 1.15, 0.925, group);
        box(0.58, 0.62, 0.05, trim, wx, 1.15, 0.91, group);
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
      environment.add(group);
      mesh(new T.CylinderGeometry(0.07, 0.19, 3.2, 9), trunk, 0, 1.6, 0, group);
      const branchCount = 8 * 3 + 7 * 3 + 6 * 3;
      const branches = new T.InstancedMesh(new T.ConeGeometry(1, 1, 7), pine, branchCount);
      const snowBranches = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), snow, branchCount);
      branches.castShadow = true;
      branches.receiveShadow = true;
      snowBranches.castShadow = true;
      snowBranches.receiveShadow = true;
      group.add(branches, snowBranches);
      const transform = new T.Object3D();
      let index = 0;
      for (let level = 0; level < 9; level++) {
        const y = 0.55 + level * 0.28;
        const length = 1.15 * (1 - level / 11);
        const count = 8 - Math.floor(level / 3);
        for (let i = 0; i < count; i++) {
          const angle = i * Math.PI * 2 / count + level * 0.8;
          const direction = new T.Vector3(Math.cos(angle), -0.24, Math.sin(angle)).normalize();
          transform.position.set(direction.x * length * 0.48, y - 0.1, direction.z * length * 0.48);
          transform.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction);
          transform.scale.set(0.17 + length * 0.16, length, 0.17 + length * 0.16);
          transform.updateMatrix();
          branches.setMatrixAt(index, transform.matrix);
          branches.setColorAt(index, new T.Color(level % 2 ? 0xb4c6b7 : 0xffffff));
          transform.position.set(direction.x * length * 0.47, y + 0.025, direction.z * length * 0.47);
          transform.rotation.set(0, -angle, 0);
          transform.scale.set(length * 0.4, 0.055, 0.12 + length * 0.04);
          transform.updateMatrix();
          snowBranches.setMatrixAt(index, transform.matrix);
          index++;
        }
      }
      mesh(new T.ConeGeometry(0.18, 0.48, 9), pine, 0, 3.04, 0, group);
      return group;
    }
    tree(-4.2, -2.5, 0.85);
    tree(-0.2, -3.4, 0.7);
    tree(3.9, -1.6, 1.03);
    tree(4.4, 1.0, 0.66);
    tree(-4.45, 2.45, 0.56);
    tree(-7.3, -4.8, 1.45);
    tree(6.8, -5.8, 1.8);
    tree(4.5, -7.6, 1.35);
    tree(-4.5, -8.3, 1.65);
    tree(-8.1, 1.5, 1.2);
    tree(8.5, 1.5, 1.5);
    const mainTree = tree(2.35, 0.35, 1.15);

    const lanternMetal = mat(0x302d28, { metalness: 0.65, roughness: 0.45 });
    const lanternGlass = mat(0xffd69a, { emissive: 0xff9b37, emissiveIntensity: 3 });
    const lamp = new T.Group();
    lamp.position.set(-1.35, 0, 1.9);
    village.add(lamp);
    mesh(new T.CylinderGeometry(0.055, 0.1, 2.2, 12), lanternMetal, 0, 1.1, 0, lamp);
    box(0.4, 0.09, 0.4, lanternMetal, 0, 2.22, 0, lamp);
    box(0.29, 0.42, 0.29, lanternGlass, 0, 2.46, 0, lamp);
    box(0.42, 0.1, 0.42, lanternMetal, 0, 2.7, 0, lamp);
    mesh(new T.ConeGeometry(0.33, 0.23, 4), snow, 0, 2.85, 0, lamp).rotation.y = Math.PI / 4;
    const lampLight = new T.PointLight(0xffa243, 12, 6);
    lampLight.position.set(0, 2.45, 0);
    lamp.add(lampLight);

    const lightVolumeMaterial = new T.ShaderMaterial({
      uniforms: { localCamera: { value: new T.Vector3() } },
      vertexShader: `
        varying vec3 localPosition;
        void main() {
          localPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 localCamera;
        varying vec3 localPosition;
        void main() {
          vec3 ray = normalize(localPosition - localCamera);
          vec3 invRay = 1.0 / ray;
          vec3 a = (vec3(-0.5) - localCamera) * invRay;
          vec3 b = (vec3(0.5) - localCamera) * invRay;
          vec3 nearHit = min(a, b);
          vec3 farHit = max(a, b);
          float start = max(max(nearHit.x, nearHit.y), max(nearHit.z, 0.0));
          float end = min(min(farHit.x, farHit.y), farHit.z);
          if (end <= start) discard;
          float stepLength = (end - start) / 8.0;
          float scattering = 0.0;
          for (int i = 0; i < 8; i++) {
            vec3 p = localCamera + ray * (start + (float(i) + 0.5) * stepLength);
            float height = 0.5 - p.y;
            float radius = 0.05 + height * 0.43;
            float beam = 1.0 - smoothstep(radius * 0.35, radius, length(p.xz));
            scattering += beam * exp(-height * 1.5) * stepLength;
          }
          gl_FragColor = vec4(1.0, 0.55, 0.22, min(scattering * 0.38, 0.22));
        }
      `,
      transparent: true,
      depthWrite: false,
      side: T.BackSide,
      toneMapped: false
    });
    const lightVolume = new T.Mesh(new T.BoxGeometry(1, 1, 1), lightVolumeMaterial);
    lightVolume.position.set(0, 1.28, 0);
    lightVolume.scale.set(2.4, 2.34, 2.4);
    lightVolume.onBeforeRender = (currentRenderer, currentScene, currentCamera) => {
      currentCamera.getWorldPosition(lightVolumeMaterial.uniforms.localCamera.value);
      lightVolume.worldToLocal(lightVolumeMaterial.uniforms.localCamera.value);
    };
    lamp.add(lightVolume);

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
    starGlow.position.set(2.35, 3.565, 0.695);
    village.add(starGlow);

    for (let i = 0; i < 25; i++) {
      const level = i / 25;
      const angle = i * 2.4;
      const radius = 0.8 * (1 - level * 0.55);
      const ornament = mesh(new T.SphereGeometry(0.065, 8, 6), i % 3 ? gold : red,
        Math.cos(angle) * radius, 0.8 + level * 2.15, Math.sin(angle) * radius, mainTree);
      ornament.castShadow = false;
    }
    const fairyLights = [];
    const fairyMaterial = new T.MeshBasicMaterial({ color: new T.Color(0xffcc75).multiplyScalar(3), toneMapped: false });
    for (let i = 0; i < 36; i++) {
      const level = i / 36;
      const angle = i * 0.75;
      const radius = 0.92 * (1 - level * 0.65);
      const light = mesh(new T.SphereGeometry(0.035, 8, 6), fairyMaterial,
        Math.cos(angle) * radius, 0.55 + level * 2.4, Math.sin(angle) * radius, mainTree);
      light.castShadow = false;
      fairyLights.push(light);
    }

    const present = new T.Group();
    present.position.set(0.1, 0, 2.85);
    present.rotation.y = -0.18;
    village.add(present);
    const giftWrap = new T.MeshPhysicalMaterial({
      color: 0x9f3030, roughness: 0.75, sheen: 0.4, sheenRoughness: 0.7,
      sheenColor: new T.Color(0xf6b8aa)
    });
    const textureLoader = new T.TextureLoader();
    for (const [file, property] of [
      ["velour_velvet_diff_1k.jpg", "map"],
      ["velour_velvet_nor_gl_1k.jpg", "normalMap"],
      ["velour_velvet_rough_1k.jpg", "roughnessMap"]
    ]) {
      textureLoader.load(`art/textures/${file}`, texture => {
        if (property === "map") {
          texture.colorSpace = T.SRGBColorSpace;
          giftWrap.color.set(0xffffff);
        }
        giftWrap[property] = texture;
        giftWrap.normalScale.set(0.25, 0.25);
        giftWrap.needsUpdate = true;
        render();
      }, undefined, error => {
        console.error(`La texture du cadeau ${file} n’a pas pu être chargée :`, error);
        status.textContent = "Certaines textures du cadeau ne sont pas disponibles ; une version simplifiée est affichée.";
      });
    }
    roundedBox(1.45, 1.08, 1.26, 0.045, giftWrap, 0, 0.57, 0, present);
    box(0.22, 1.1, 1.28, gold, 0, 0.57, 0, present);
    box(1.47, 1.1, 0.2, gold, 0, 0.57, 0, present);
    const lid = new T.Group();
    lid.position.y = 1.2;
    present.add(lid);
    roundedBox(1.58, 0.28, 1.38, 0.04, giftWrap, 0, 0, 0, lid);
    box(0.22, 0.3, 1.4, gold, 0, 0, 0, lid);
    box(1.6, 0.3, 0.2, gold, 0, 0, 0, lid);
    for (const side of [-1, 1]) {
      const vertices = [];
      const uvs = [];
      const indices = [];
      const segments = 32;
      for (let i = 0; i <= segments; i++) {
        const t = i / segments * Math.PI * 2;
        const x = side * (0.04 + 0.46 * Math.sin(t / 2));
        const y = 0.24 + 0.2 * Math.sin(t / 2) + 0.09 * Math.sin(t);
        vertices.push(x, y, -0.08, x, y, 0.08);
        uvs.push(i / segments, 0, i / segments, 1);
        if (i < segments) {
          const a = i * 2;
          indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
      geometry.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const ribbon = gold.clone();
      ribbon.side = T.DoubleSide;
      mesh(geometry, ribbon, 0, 0, 0, lid);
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
      metalness: 0.28,
      roughness: 0.18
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
      const drift = mesh(new T.SphereGeometry(0.07 + (i % 3) * 0.02, 8, 6), snow,
        Math.cos(angle) * radius - 1, 0.01, Math.sin(angle) * radius + 1.5, environment);
      drift.scale.set(1.4, 0.35, 1.8);
    }

    const flakesCount = mobile ? 480 : 700;
    const positions = new Float32Array(flakesCount * 3);
    for (let i = 0; i < flakesCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 22;
      positions[i * 3 + 1] = Math.random() * 15;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 18;
    }
    const flakeGeometry = new T.BufferGeometry();
    flakeGeometry.setAttribute("position", new T.BufferAttribute(positions, 3));
    const flakeCanvas = document.createElement("canvas");
    flakeCanvas.width = flakeCanvas.height = 32;
    const flakeContext = flakeCanvas.getContext("2d");
    const flakeGradient = flakeContext.createRadialGradient(16, 16, 0, 16, 16, 16);
    flakeGradient.addColorStop(0, "rgba(255,255,255,1)");
    flakeGradient.addColorStop(0.35, "rgba(255,255,255,0.8)");
    flakeGradient.addColorStop(1, "rgba(255,255,255,0)");
    flakeContext.fillStyle = flakeGradient;
    flakeContext.fillRect(0, 0, 32, 32);
    const flakeTexture = new T.CanvasTexture(flakeCanvas);
    const flakes = new T.Points(flakeGeometry, new T.PointsMaterial({
      color: 0xffffff, map: flakeTexture, size: 0.12, transparent: true, opacity: 0.9, depthWrite: false
    }));
    scene.add(flakes);

    let composer;
    let ambientOcclusion;
    try {
      if (!window.ThreePostprocessing) throw new Error("Les effets visuels n’ont pas pu être chargés.");
      const P = window.ThreePostprocessing;
      composer = new P.EffectComposer(renderer);
      composer.addPass(new P.RenderPass(scene, camera));
      if (!mobile) {
        ambientOcclusion = new P.SSAOPass(scene, camera, 1, 1, 12);
        ambientOcclusion.kernelRadius = 5;
        ambientOcclusion.minDistance = 0.005;
        ambientOcclusion.maxDistance = 0.12;
        composer.addPass(ambientOcclusion);
      }
      composer.addPass(new P.UnrealBloomPass(new T.Vector2(1, 1), mobile ? 0.32 : 0.45, 0.55, 0.85));
      composer.addPass(new P.OutputPass());
    } catch (error) {
      console.error("Les effets visuels ne sont pas disponibles :", error);
      status.textContent = "Certains effets visuels ne sont pas disponibles sur cet appareil.";
      if (composer) composer.dispose();
      composer = null;
    }
    function render() {
      if (composer) {
        try {
          composer.render();
          return;
        } catch (error) {
          console.error("Les effets visuels ont échoué :", error);
          status.textContent = "Certains effets visuels ne sont pas disponibles sur cet appareil.";
          composer.dispose();
          composer = null;
        }
      }
      renderer.render(scene, camera);
    }

    let reflectionTarget;
    function updateReflections() {
      const cubeTarget = new T.WebGLCubeRenderTarget(mobile ? 64 : 128);
      const cubeCamera = new T.CubeCamera(0.1, 60, cubeTarget);
      const generator = new T.PMREMGenerator(renderer);
      const shadowAutoUpdate = renderer.shadowMap.autoUpdate;
      const previousEnvironment = scene.environment;
      try {
        scene.environment = null;
        cubeCamera.position.set(0.1, 2.0, 2.85);
        renderer.shadowMap.autoUpdate = false;
        cubeCamera.update(renderer, scene);
        const nextTarget = generator.fromCubemap(cubeTarget.texture);
        scene.environment = nextTarget.texture;
        if (reflectionTarget) reflectionTarget.dispose();
        reflectionTarget = nextTarget;
        render();
      } catch (error) {
        scene.environment = previousEnvironment;
        console.error("Les reflets ne sont pas disponibles :", error);
        status.textContent = "Les reflets ne sont pas disponibles sur cet appareil.";
      } finally {
        renderer.shadowMap.autoUpdate = shadowAutoUpdate;
        cubeTarget.dispose();
        generator.dispose();
      }
    }

    let presentProgress = 0;
    let presentTarget = 0;
    let shadowProgress = -1;
    function updatePresent(progress) {
      if (progress !== shadowProgress) {
        renderer.shadowMap.needsUpdate = true;
        shadowProgress = progress;
      }
      const ease = 1 - Math.pow(1 - progress, 3);
      lid.position.y = 1.2 + ease * 0.8;
      lid.position.x = ease * 1.9;
      lid.position.z = -ease * 0.35;
      lid.rotation.z = ease * 0.65;
      heart.scale.setScalar(1.7 * ease);
      heart.position.y = 1.25 + 1.55 * ease;
      heartGlow.intensity = 5 * ease;
    }
    openPresent = () => {
      presentTarget = 1;
      if (reducedMotion) {
        presentProgress = 1;
        updatePresent(presentProgress);
        render();
      }
    };
    resetPresent = () => {
      presentTarget = 0;
      if (reducedMotion) {
        presentProgress = 0;
        updatePresent(presentProgress);
        render();
      }
    };

    let previousWidth = 0;
    let previousHeight = 0;
    function placeCamera(now = performance.now()) {
      const entrance = reducedMotion ? 1 : T.MathUtils.clamp((now - cameraStart) / 2400, 0, 1);
      const ease = 1 - Math.pow(1 - entrance, 4);
      const startScale = 1.3 - 0.3 * ease;
      const orbit = reducedMotion ? 0 : Math.sin(now * 0.00018) * 0.16;
      camera.position.set(
        cameraBase.x * startScale + orbit + pointer.x * 0.38,
        cameraBase.y + (1 - ease) * 2.6 - pointer.y * 0.28,
        cameraBase.z * startScale + pointer.y * 0.12
      );
      camera.lookAt(cameraTarget.x + pointer.x * 0.12, cameraTarget.y, cameraTarget.z);
    }

    function resize() {
      const width = sceneElement.clientWidth;
      const height = sceneElement.clientHeight;
      if (!width || !height) return;
      if (width === previousWidth && height === previousHeight) return;
      previousWidth = width;
      previousHeight = height;
      camera.aspect = width / height;
      if (mobile) {
        cameraBase.set(8.5, 7.8, 22);
        cameraTarget.set(0, 3.0, 0);
      } else {
        cameraBase.set(11.5, 6.9, 16);
        cameraTarget.set(-2.4, 1.35, 0);
      }
      placeCamera();
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      if (composer && ambientOcclusion) {
        ambientOcclusion.ssaoMaterial.uniforms.cameraProjectionMatrix.value.copy(camera.projectionMatrix);
        ambientOcclusion.ssaoMaterial.uniforms.cameraInverseProjectionMatrix.value.copy(camera.projectionMatrixInverse);
      }
      if (composer) {
        composer.setSize(width, height);
      }
      render();
    }
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", event => {
      if (reducedMotion || event.pointerType === "touch") return;
      pointer.set(event.clientX / innerWidth * 2 - 1, event.clientY / innerHeight * 2 - 1);
    }, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(resize).observe(sceneElement);
    resize();
    placeholder.hidden = true;
    if (reducedMotion && !status.textContent) {
      status.textContent = "Le mouvement réduit est activé : le cadeau s’ouvre sans animation.";
    }
    if (button.getAttribute("aria-expanded") === "true") openPresent();

    if (location.protocol === "file:") {
      status.textContent = "Aperçu simplifié hors ligne : utilise un serveur local ou le site pour voir le décor Blender.";
      setTimeout(updateReflections, 0);
    } else if (window.ThreeGLTFLoader) {
      const loader = new window.ThreeGLTFLoader();
      const model = mobile ? "art/village-mobile.glb?v=immersive-1" : "art/village.glb?v=immersive-1";
      loader.load(model, gltf => {
        gltf.scene.traverse(object => {
          if (object.isMesh) {
            object.castShadow = true;
            object.receiveShadow = true;
          }
        });
        village.add(gltf.scene);
        village.remove(environment);
        fairyLights.length = 0;
        environment.traverse(object => {
          if (object.geometry) object.geometry.dispose();
        });
        renderer.shadowMap.needsUpdate = true;
        render();
        setTimeout(updateReflections, 0);
      }, undefined, error => {
        console.error("Le décor Blender n’a pas pu être chargé :", error);
        status.textContent = "Le décor Blender n’a pas pu être chargé ; le village simplifié reste disponible.";
        setTimeout(updateReflections, 0);
      });
    } else {
      console.error("Le chargeur glTF n’est pas disponible.");
      status.textContent = "Le décor Blender n’a pas pu être chargé ; le village simplifié reste disponible.";
      setTimeout(updateReflections, 0);
    }

    renderer.domElement.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      placeholder.hidden = false;
      placeholder.querySelector("small").textContent = "Je t’aime, Maman";
      status.textContent = "La scène 3D a été interrompue. Recharge la page pour réessayer.";
    });
    renderer.domElement.addEventListener("webglcontextrestored", () => {
      previousWidth = 0;
      previousHeight = 0;
      resize();
      placeholder.hidden = true;
      status.textContent = reducedMotion ? "Le mouvement réduit est activé : le cadeau s’ouvre sans animation." : "";
      setTimeout(updateReflections, 0);
    });

    if (!reducedMotion) {
      let previous = performance.now();
      let previousShadow = 0;
      let previousFrame = 0;
      function animate(now) {
        requestAnimationFrame(animate);
        const frameInterval = mobile ? 50 : 33;
        if (document.hidden || now - previousFrame < frameInterval) return;
        previousFrame = now;
        const elapsed = Math.max(0, (now - previous) / 1000);
        const delta = Math.min(elapsed, 0.05);
        previous = now;
        if (now - previousShadow > 500) {
          renderer.shadowMap.needsUpdate = true;
          previousShadow = now;
        }
        village.rotation.y = Math.sin(now * 0.0003) * 0.1;
        placeCamera(now);
        camera.updateMatrixWorld();
        starGlow.intensity = 4 + Math.sin(now * 0.003) * 1.5;
        heart.rotation.y = Math.sin(now * 0.0015) * 0.08;
        heartMaterial.emissiveIntensity = 0.65 + Math.sin(now * 0.003) * 0.2;
        for (let i = 0; i < fairyLights.length; i++) {
          fairyLights[i].scale.setScalar(0.8 + 0.2 * Math.sin(now * 0.003 + i));
        }
        for (let i = 0; i < flakesCount; i++) {
          positions[i * 3 + 1] -= delta * (0.8 + (i % 5) * 0.12);
          positions[i * 3] += delta * Math.sin(now * 0.001 + i) * 0.09;
          if (positions[i * 3 + 1] < -1) positions[i * 3 + 1] = 14;
        }
        flakeGeometry.attributes.position.needsUpdate = true;
        presentProgress = T.MathUtils.clamp(
          presentProgress + Math.sign(presentTarget - presentProgress) * elapsed / 1.1,
          Math.min(presentProgress, presentTarget),
          Math.max(presentProgress, presentTarget)
        );
        updatePresent(presentProgress);
        heart.position.y += Math.sin(now * 0.002) * 0.07 * presentProgress;
        render();
      }
      requestAnimationFrame(animate);
    }
  } catch (error) {
    console.error("La scène 3D n’a pas pu démarrer :", error);
    placeholder.querySelector("small").textContent = "Je t’aime, Maman";
    status.textContent = "Le village 3D n’est pas disponible sur cet appareil, mais la surprise t’attend quand même. Je t’aime, Maman. ♥";
  }
  }
  requestAnimationFrame(() => setTimeout(initialize, 0));
})();
