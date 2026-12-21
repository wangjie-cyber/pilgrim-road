/* ============================================================
   ATLAS 3D — 真 3D 朝圣实景（Three.js + Blender 导出的 GLB 模型）
   - 与游戏状态同步：里程/天象/时刻/地貌/坐骑/队伍/大本营/终点
   - 世界以 L=200 为周期循环滚动，零 GC、低 draw call
   ============================================================ */
const Atlas3D = (() => {
  const TAU = Math.PI * 2;
  const L = 200;                       // world period (units)
  const K1 = TAU / L;
  const clamp01 = v => Math.max(0, Math.min(1, v));
  const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

  function roadX(z) { return 6.5 * Math.sin(K1 * z) + 2.5 * Math.sin(2 * K1 * z + 1.1); }
  function roadDX(z) { return 6.5 * K1 * Math.cos(K1 * z) + 2.5 * 2 * K1 * Math.cos(2 * K1 * z + 1.1); }
  function roadYaw(z) { return Math.atan(roadDX(z)); }
  /** lateral offset u (positive = right side when walking +Z) at local z */
  function roadPoint(z, u) {
    const yaw = roadYaw(z);
    return { x: roadX(z) + u * Math.cos(yaw), z: z - u * Math.sin(yaw), yaw };
  }

  /** convert rig-local coordinates (x right, y up, z forward) to scene coordinates */
  function rigToScene(lx, ly, lz) {
    const c = Math.cos(rig.rotation.y), s = Math.sin(rig.rotation.y);
    return { x: rig.position.x + lx * c + lz * s, y: ly, z: -lx * s + lz * c };
  }

  /* ---------- landscape palettes ---------- */
  const LAND = {
    tropical: { ground: ['#2c5636', '#3a6a40', '#4a7c4a'], road: '#8a7660', hill: 0.55, trees: 14, rocks: 4, flags: 2, yaks: 0, yakSide: 0 },
    karst:    { ground: ['#31503c', '#3d5c44', '#4b6c4e'], road: '#77726a', hill: 1.30, trees: 18, rocks: 8, flags: 1, yaks: 0 },
    south:    { ground: ['#3a5a38', '#466840', '#547848'], road: '#6f7378', hill: 0.80, trees: 12, rocks: 4, flags: 1, yaks: 0 },
    north:    { ground: ['#5a5a38', '#6a6842', '#7a764c'], road: '#74767a', hill: 0.35, trees: 8, rocks: 4, flags: 1, yaks: 0 },
    desert:   { ground: ['#8a6a46', '#9e7c50', '#b08c5c'], road: '#9a8468', hill: 1.15, trees: 0, rocks: 14, flags: 1, yaks: 0 },
    alpine:   { ground: ['#9cb0c4', '#b6c6d6', '#d2dde8'], road: '#b8c4d0', hill: 1.65, trees: 0, rocks: 12, flags: 3, yaks: 2 },
    plateau:  { ground: ['#6a6c40', '#7c7a48', '#8e8652'], road: '#7e786a', hill: 0.95, trees: 4, rocks: 7, flags: 3, yaks: 5 },
    mtn:      { ground: ['#2e4a36', '#3a5642', '#46664c'], road: '#6a6e70', hill: 1.55, trees: 20, rocks: 6, flags: 2, yaks: 0 },
    hill:     { ground: ['#3c583a', '#48643f', '#567246'], road: '#6f6c64', hill: 1.05, trees: 13, rocks: 4, flags: 1, yaks: 0 },
    plain:    { ground: ['#486038', '#566e3e', '#647e48'], road: '#6c7178', hill: 0.30, trees: 8, rocks: 3, flags: 1, yaks: 0 },
  };

  /* ---------- sky keyframes (hour, top, mid, horizon) ---------- */
  const SKY_KEYS = [
    [0.0, '#02040c', '#050814', '#0c1022'],
    [4.7, '#070918', '#121830', '#3a3454'],
    [6.1, '#181e44', '#704e74', '#ff9870'],
    [7.6, '#1c3e60', '#4a7e9e', '#e2d2be'],
    [12.0, '#184474', '#4690bc', '#bee0ea'],
    [16.4, '#1c2c54', '#66567a', '#ffa87a'],
    [18.2, '#0e1028', '#522c4e', '#ff6c5e'],
    [19.3, '#050712', '#181632', '#3a2a44'],
    [24.0, '#02040c', '#050814', '#0c1022'],
  ];
  const WX = {
    clear:    { dim: 0.00, gray: 0.00, fog: 0.00, snow: 0, rain: 0, dust: 0 },
    cloud:    { dim: 0.14, gray: 0.42, fog: 0.06, snow: 0, rain: 0, dust: 0 },
    rain:     { dim: 0.34, gray: 0.68, fog: 0.16, snow: 0, rain: 0.7, dust: 0 },
    storm:    { dim: 0.52, gray: 0.84, fog: 0.28, snow: 0, rain: 1.0, dust: 0 },
    wind:     { dim: 0.10, gray: 0.26, fog: 0.08, snow: 0, rain: 0, dust: 0.35 },
    snow:     { dim: 0.24, gray: 0.58, fog: 0.22, snow: 0.6, rain: 0, dust: 0 },
    blizzard: { dim: 0.48, gray: 0.86, fog: 0.58, snow: 1.0, rain: 0, dust: 0 },
    sand:     { dim: 0.28, gray: 0.46, fog: 0.34, snow: 0, rain: 0, dust: 1.0, tint: '#c89a5a' },
    hail:     { dim: 0.44, gray: 0.72, fog: 0.18, snow: 0.45, rain: 0.4, dust: 0 },
    fog:      { dim: 0.24, gray: 0.68, fog: 0.70, snow: 0, rain: 0, dust: 0 },
    cold:     { dim: 0.20, gray: 0.48, fog: 0.12, snow: 0.25, rain: 0, dust: 0, tint: '#9ab8d8' },
    heat:     { dim: 0.00, gray: 0.08, fog: 0.12, snow: 0, rain: 0, dust: 0.25, tint: '#ffb070' },
  };
  const MODE_SPEED = { walk: 2.5, bike: 6.4, horse: 4.8, ox: 1.7, trike: 7.0, tractor: 8.2 };

  /* ---------- module state ---------- */
  let built = false, failed = false, on = false;
  let renderer, scene, camera, canvas;
  let world, terrainMesh, roadMesh, shoulderMesh, dashMesh, edgeMesh;
  let skyMesh, skyMat, sunMesh, moonMesh, sunGlow, moonGlow, stars, cloudGroup;
  let hemi, sunLight, moonLight, lanternLight;
  let snowPts, rainLines, dustPts, fogFlash = 0;
  let tpl = {};                         // parsed model templates
  let curLand = '', curWeather = '', curMode = '';
  let pz = 0, visSpeed = 0, time = 0, animPhase = 0;
  let rig, unit, pilgrimModel, mountModel, staffHidden = false;
  let companions = [], truckModel = null, truckAnchor = null;
  let campRig = null, campFire = null, campZ = 16, campShown = false, prevAtCamp = false, prevCampKm = -1;
  let landmarkModel = null, landmarkKey = '';
  let kailash = null, kailashMats = [], kailashBase = [], kailashReveal = -1;
  let steleRig = null, showcaseRig = null, showcaseId = '', showcaseT = 0;
  let flagList = [], wheelProps = [], glowSprites = [], yakList = [];
  let pineInst = [], rockInstMesh = null;
  let interactive = [];
  let npcRig = null, npcRigId = '', npcModel = null, npcTalkK = 0;
  let followers = [];
  const NPC_POS = { x: 2.35, z: 2.3 };
  const NPC_YAW = Math.atan2(-NPC_POS.x, -NPC_POS.z);   // face the pilgrim
  const NPC_TURN = Math.atan2(NPC_POS.x, NPC_POS.z);    // pilgrim turns toward the NPC
  let cam = { yaw: 0, pitch: 0.17, dist: 9.8, tYaw: 0, tPitch: 0.17, tDist: 9.8, mode: 0, drag: false, lx: 0, ly: 0, moved: 0, idle: 0 };
  let shakeT = 0, lastWheelKm = -1, spinFx = [];
  let snapQueue = null, camOverride = null, dbgHemiMul = 1, dbgSunMul = 1, dbgSkip = {};
  const tmpV = () => new THREE.Vector3();
  const _c1 = new THREE.Color(), _c2 = new THREE.Color(), _c3 = new THREE.Color(), _c4 = new THREE.Color();
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();

  function glb(id) {
    if (!tpl[id]) tpl[id] = AtlasGLB.build(ATLAS_GLB[id]);
    return tpl[id];
  }
  function inst(id, tintName, color) {
    const g = AtlasGLB.clone(glb(id));
    if (tintName && color) AtlasGLB.tint(g, tintName, color);
    return g;
  }
  function findNode(g, name) { return g.userData.nodes ? g.userData.nodes[name] : (g.getObjectByName(name)); }

  /* ---------- terrain height ---------- */
  function hillNoise(u, z) {
    let h = 3.2 + 2.4 * Math.sin(2 * K1 * z + u * 0.05 + 0.6) + 1.6 * Math.sin(3 * K1 * z - u * 0.07 + 2.1) + 1.0 * Math.sin(5 * K1 * z + u * 0.11 + 4.0);
    h = Math.max(0.5, h) * (0.55 + 0.45 * Math.min(1, Math.abs(u) / 26));
    return h;
  }
  function terrainY(u, z, cfg) {
    const au = Math.abs(u);
    const c = cfg || LAND[curLand] || LAND.mtn;
    let y = hillNoise(u, z) * c.hill * smooth(4.6, 30, au);
    if (au > 30) y += (au - 30) * 0.30 * c.hill;
    return y - 0.08;
  }

  /* ---------- build: sky & lights ---------- */
  function buildSky() {
    const geo = new THREE.SphereGeometry(420, 24, 16);
    skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: new THREE.Color('#0a1030') }, mid: { value: new THREE.Color('#2a3a6a') }, hor: { value: new THREE.Color('#ff9a70') },
        sunDir: { value: new THREE.Vector3(0.4, 0.3, 0.5) }, sunCol: { value: new THREE.Color('#ffd0a0') }, sunI: { value: 1 },
        flash: { value: 0 },
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec3 vDir;
        uniform vec3 top, mid, hor, sunCol, sunDir;
        uniform float sunI, flash;
        void main(){
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -0.15, 1.0);
          vec3 c = mix(hor, mid, smoothstep(0.0, 0.20, h));
          c = mix(c, top, smoothstep(0.16, 0.72, h));
          float sd = max(dot(d, normalize(sunDir)), 0.0);
          c += sunCol * (pow(sd, 700.0) * 2.6 + pow(sd, 26.0) * 0.38 + pow(sd, 4.0) * 0.10) * sunI;
          c += vec3(0.55, 0.65, 0.9) * flash * (0.4 + 0.6 * h);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    skyMesh = new THREE.Mesh(geo, skyMat);
    skyMesh.frustumCulled = false;
    scene.add(skyMesh);

    // sun & moon discs (fog-free, billboarded)
    const disc = new THREE.CircleGeometry(11, 28);
    sunMesh = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ color: '#fff0d0', fog: false, transparent: true, opacity: 0.95 }));
    sunMesh.frustumCulled = false; scene.add(sunMesh);
    moonMesh = new THREE.Mesh(new THREE.CircleGeometry(7.5, 26), new THREE.MeshBasicMaterial({ color: '#e8eeff', fog: false, transparent: true, opacity: 0.9 }));
    moonMesh.frustumCulled = false; scene.add(moonMesh);

    const glowTex = makeGlowTexture();
    sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffb060', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.9 }));
    sunGlow.scale.set(150, 150, 1); scene.add(sunGlow);
    moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#8fb0ff', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.5 }));
    moonGlow.scale.set(70, 70, 1); scene.add(moonGlow);

    // stars
    const N = 620, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const rnd = mulberry32(1337);
    for (let i = 0; i < N; i++) {
      const az = rnd() * TAU, el = Math.asin(rnd() * 0.95 + 0.03);
      const r = 380;
      pos[i * 3] = Math.cos(az) * Math.cos(el) * r;
      pos[i * 3 + 1] = Math.sin(el) * r;
      pos[i * 3 + 2] = Math.sin(az) * Math.cos(el) * r;
      const b = 0.45 + rnd() * 0.55, tint = rnd();
      col[i * 3] = b * (0.8 + tint * 0.2); col[i * 3 + 1] = b * 0.9; col[i * 3 + 2] = b;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.1, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.0, depthWrite: false, fog: false }));
    stars.frustumCulled = false; scene.add(stars);

    // clouds (flattened low-poly blobs)
    cloudGroup = new THREE.Group(); scene.add(cloudGroup);
    const cGeo = new THREE.IcosahedronGeometry(1, 1);
    const cMat = new THREE.MeshBasicMaterial({ color: '#9aa8c0', transparent: true, opacity: 0.55, fog: false, depthWrite: false });
    const cr = mulberry32(4242);
    for (let i = 0; i < 9; i++) {
      const g = new THREE.Group();
      for (let k = 0; k < 4; k++) {
        const m = new THREE.Mesh(cGeo, cMat);
        m.position.set((cr() - 0.5) * 16, (cr() - 0.5) * 1.6, (cr() - 0.5) * 8);
        m.scale.set(4.5 + cr() * 5.5, 0.9 + cr() * 1.1, 3 + cr() * 3);
        g.add(m);
      }
      g.position.set((cr() - 0.5) * 260, 46 + cr() * 26, 20 + cr() * 190);
      g.userData.v = 0.4 + cr() * 0.9;
      cloudGroup.add(g);
    }
    cloudGroup.userData.mat = cMat;

    hemi = new THREE.HemisphereLight('#bcd4ff', '#2a2a26', 1.0); scene.add(hemi);
    sunLight = new THREE.DirectionalLight('#fff0d8', 2.4);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    const sc = sunLight.shadow.camera;
    sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 110; sc.updateProjectionMatrix();
    sunLight.shadow.bias = -0.0006;
    sunLight.shadow.normalBias = 0.03;
    scene.add(sunLight); scene.add(sunLight.target);
    moonLight = new THREE.DirectionalLight('#8fa8ff', 0.0); scene.add(moonLight);
    lanternLight = new THREE.PointLight('#ffb45c', 0, 9, 2); scene.add(lanternLight);
  }

  function makeGlowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.22, 'rgba(255,255,255,.72)');
    gr.addColorStop(0.5, 'rgba(255,255,255,.2)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeGlowSprite(color, size, opacity) {
    const tex = sunGlow ? sunGlow.material.map : makeGlowTexture();
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: opacity == null ? 0.75 : opacity }));
    s.scale.set(size, size, 1);
    return s;
  }

  /* ---------- build: terrain & road ---------- */
  function buildTerrain(landId) {
    const cfg = LAND[landId] || LAND.mtn;
    const NZ = 131, NU = 41;
    const z0 = -140, z1 = 360, u0 = -80, u1 = 80;
    const pos = new Float32Array(NZ * NU * 3), col = new Float32Array(NZ * NU * 3);
    const cA = new THREE.Color(cfg.ground[0]), cB = new THREE.Color(cfg.ground[1]), cC = new THREE.Color(cfg.ground[2]);
    const snowC = new THREE.Color('#eef4fa'), rockC = new THREE.Color('#6a6f78');
    const rnd = mulberry32(99);
    for (let iz = 0; iz < NZ; iz++) {
      const z = z0 + (z1 - z0) * iz / (NZ - 1);
      const rx = roadX(z);
      for (let iu = 0; iu < NU; iu++) {
        const u = u0 + (u1 - u0) * iu / (NU - 1);
        const y = terrainY(u, z, cfg);
        const i = (iz * NU + iu) * 3;
        pos[i] = rx + u; pos[i + 1] = y; pos[i + 2] = z;
        const h = Math.max(0, y);
        const t = clamp01(h / (5.2 * Math.max(0.6, cfg.hill)));
        _c1.copy(cA).lerp(cB, t);
        if (t > 0.55) _c1.lerp(cC, (t - 0.55) / 0.45);
        if (landId === 'alpine' && h > 2.6) _c1.lerp(snowC, clamp01((h - 2.6) / 3.2));
        if (landId === 'desert' && h > 3) _c1.lerp(rockC, clamp01((h - 3) / 4) * 0.5);
        if (landId === 'plateau' && h > 3.4) _c1.lerp(cC, 0.5);
        const v = 0.94 + rnd() * 0.12;
        col[i] = _c1.r * v; col[i + 1] = _c1.g * v; col[i + 2] = _c1.b * v;
      }
    }
    const idx = [];
    for (let iz = 0; iz < NZ - 1; iz++) for (let iu = 0; iu < NU - 1; iu++) {
      const a = iz * NU + iu, b = a + 1, c = a + NU, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    if (terrainMesh) { world.remove(terrainMesh); terrainMesh.geometry.dispose(); terrainMesh.material.dispose(); }
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, flatShading: true });
    terrainMesh = new THREE.Mesh(geo, mat);
    terrainMesh.receiveShadow = true;
    world.add(terrainMesh);
  }

  function buildRoad(landId) {
    const cfg = LAND[landId] || LAND.mtn;
    const roadC = new THREE.Color(cfg.road);
    const shC = roadC.clone().multiplyScalar(0.72).lerp(new THREE.Color(cfg.ground[0]), 0.35);
    function ribbon(halfW, yOff, baseColor, varAmt) {
      const NZ = 251, pos = new Float32Array(NZ * 2 * 3), col = new Float32Array(NZ * 2 * 3), idx = [];
      for (let i = 0; i < NZ; i++) {
        const z = -140 + 500 * i / (NZ - 1);
        const yaw = roadYaw(z), cx = roadX(z);
        const nx = Math.cos(yaw), nz = -Math.sin(yaw);
        for (let s = 0; s < 2; s++) {
          const u = s === 0 ? -halfW : halfW;
          const k = (i * 2 + s) * 3;
          pos[k] = cx + nx * u; pos[k + 1] = yOff; pos[k + 2] = z + nz * u;
          const edge = s === 0 ? 0.9 : 1.0;
          const seg = (i % 2 === 0 ? 1.0 : 0.94) * edge;
          const v = seg * (1 - varAmt) + varAmt * (0.9 + 0.2 * ((i * 7 + s * 3) % 5) / 5);
          col[k] = baseColor.r * v; col[k + 1] = baseColor.g * v; col[k + 2] = baseColor.b * v;
        }
        if (i < NZ - 1) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0.02, flatShading: true }));
    }
    if (shoulderMesh) { world.remove(shoulderMesh); shoulderMesh.geometry.dispose(); shoulderMesh.material.dispose(); }
    if (roadMesh) { world.remove(roadMesh); roadMesh.geometry.dispose(); roadMesh.material.dispose(); }
    shoulderMesh = ribbon(4.9, -0.04, shC, 0.12); shoulderMesh.receiveShadow = true; world.add(shoulderMesh);
    roadMesh = ribbon(3.05, 0.0, roadC, 0.08); roadMesh.receiveShadow = true; world.add(roadMesh);

    // center dashes (instanced, static in W)
    if (dashMesh) { world.remove(dashMesh); dashMesh.geometry.dispose(); dashMesh.material.dispose(); }
    const dCount = 84;
    dashMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.03, 2.4), new THREE.MeshStandardMaterial({ color: '#ffe8c0', emissive: '#ffd9a0', emissiveIntensity: 0.25, roughness: 0.7 }), dCount);
    for (let i = 0; i < dCount; i++) {
      const z = -136 + i * 6.0;
      const p = roadPoint(z, 0);
      _e.set(0, p.yaw, 0); _q.setFromEuler(_e);
      _m4.compose(_p.set(p.x, 0.035, p.z), _q, _s.set(1, 1, 1));
      dashMesh.setMatrixAt(i, _m4);
    }
    dashMesh.instanceMatrix.needsUpdate = true;
    dashMesh.receiveShadow = true;
    world.add(dashMesh);

    // edge stones (instanced)
    if (edgeMesh) { world.remove(edgeMesh); edgeMesh.geometry.dispose(); edgeMesh.material.dispose(); }
    const eCount = 124;
    edgeMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.20, 0), new THREE.MeshStandardMaterial({ color: new THREE.Color(cfg.ground[1]).multiplyScalar(1.35), roughness: 1, flatShading: true }), eCount);
    const er = mulberry32(31);
    for (let i = 0; i < eCount; i++) {
      const z = -138 + i * 4.1 + er() * 1.6;
      const side = i % 2 === 0 ? 1 : -1;
      const p = roadPoint(z, side * (3.45 + er() * 0.25));
      _e.set(er() * 3, er() * 6, er() * 3); _q.setFromEuler(_e);
      const s = 0.5 + er() * 0.9;
      _m4.compose(_p.set(p.x, 0.03, p.z), _q, _s.set(s, s * 0.6, s));
      edgeMesh.setMatrixAt(i, _m4);
    }
    edgeMesh.instanceMatrix.needsUpdate = true;
    edgeMesh.castShadow = true; edgeMesh.receiveShadow = true;
    world.add(edgeMesh);
  }

  /* ---------- build: props ---------- */
  function buildProps() {
    const rnd = mulberry32(2026);
    const wrapZ = z => ((z % L) + L) % L;

    // --- prayer flags across the road (3 lines per period, 2 copies) ---
    const flagCols = ['#ffc46b', '#66f0ff', '#ff63d6', '#a8ff8f', '#f2ead8', '#ff7a6b', '#6aa8ff'];
    const flagMats = flagCols.map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.12, roughness: 0.9, side: THREE.DoubleSide }));
    const flagGeo = new THREE.PlaneGeometry(0.46, 0.32, 1, 2);
    const flagLines = [];
    [28, 86, 148].forEach((base, li) => {
      for (let copy = 0; copy < 2; copy++) {
        const z = base + copy * L;
        const g = new THREE.Group();
        const h = 3.7;
        for (const side of [-1, 1]) {
          const p = roadPoint(z, side * 6.0);
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, h, 6), matCache('wood'));
          pole.position.set(p.x, h / 2, p.z); pole.castShadow = true; g.add(pole);
          const tip = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), matCache('amber'));
          tip.position.set(p.x, h + 0.06, p.z); g.add(tip);
        }
        const A = roadPoint(z, -6.0), B = roadPoint(z, 6.0);
        const span = Math.hypot(B.x - A.x, B.z - A.z);
        const str = new THREE.Mesh(new THREE.BoxGeometry(span, 0.035, 0.035), matCache('dark'));
        str.position.set((A.x + B.x) / 2, h - 0.18, (A.z + B.z) / 2);
        str.rotation.y = -Math.atan2(B.z - A.z, B.x - A.x);
        g.add(str);
        for (let i = 0; i < 7; i++) {
          const t = (i + 0.5) / 7;
          const sag = Math.sin(t * Math.PI) * 0.55;
          const f = new THREE.Mesh(flagGeo, flagMats[(i + li) % flagMats.length]);
          f.position.set(lerp(A.x, B.x, t), h - 0.15 - sag - 0.18, lerp(A.z, B.z, t));
          f.rotation.y = Math.atan2(B.x - A.x, B.z - A.z) + Math.PI / 2;
          f.userData = { ph: rnd() * TAU, baseY: f.position.y, rot: f.rotation.y };
          g.add(f);
          flagList.push(f);
        }
        g.userData.copy = copy;
        world.add(g); flagLines.push(g);
      }
    });

    // --- lantern posts (5 per period × 2) ---
    for (let i = 0; i < 5; i++) {
      const base = 14 + i * 40 + rnd() * 8;
      for (let copy = 0; copy < 2; copy++) {
        const z = base + copy * L;
        const side = i % 2 === 0 ? 1 : -1;
        const p = roadPoint(z, side * 7.0);
        const g = inst('lanternpost');
        g.position.set(p.x, terrainY(side * 7.0, wrapZ(z)) - 0.05, p.z);
        g.rotation.y = p.yaw + (side > 0 ? Math.PI : 0);
        g.scale.setScalar(1.05);
        const glow = makeGlowSprite('#ffb45c', 2.6, 0.75);
        glow.position.set(0.46 * 1.05, 2.28 * 1.05, 0);
        g.add(glow); glowSprites.push(glow);
        world.add(g);
      }
    }

    // --- mani stone piles (3 per period × 2) ---
    [20, 64, 118, 170].forEach((base, i) => {
      for (let copy = 0; copy < 2; copy++) {
        const z = base + copy * L;
        const side = i % 2 === 0 ? -1 : 1;
        const p = roadPoint(z, side * (6.0 + (i % 3) * 0.8));
        const g = inst('manistone');
        g.position.set(p.x, terrainY(side * 6.4, wrapZ(z)) - 0.05, p.z);
        g.rotation.y = p.yaw + i * 0.9;
        g.scale.setScalar(1.15 + (i % 3) * 0.15);
        world.add(g);
      }
    });

    // --- pines (instanced; 22 slots × 2 copies) ---
    const pineSlots = [];
    for (let i = 0; i < 24; i++) {
      const base = wrapZ(i * 8.6 + rnd() * 6);
      const side = rnd() < 0.5 ? -1 : 1;
      const u = side * (8.5 + rnd() * 32);
      pineSlots.push({ base, u, s: 0.85 + rnd() * 0.85, rot: rnd() * TAU });
    }
    const trunkGeo = new THREE.CylinderGeometry(0.12, 0.18, 1.6, 6);
    const tierGeos = [
      [new THREE.ConeGeometry(1.12, 1.6, 7), 1.75],
      [new THREE.ConeGeometry(0.88, 1.4, 7), 2.55],
      [new THREE.ConeGeometry(0.62, 1.2, 7), 3.30],
      [new THREE.ConeGeometry(0.36, 0.9, 7), 3.92],
    ];
    const nP = pineSlots.length * 2;
    const trunkInst = new THREE.InstancedMesh(trunkGeo, matCache('wood'), nP);
    const tierInst = tierGeos.map(([g], k) => new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: k % 2 === 0 ? '#2f5a3e' : '#3a6a46', roughness: 0.96, flatShading: true }), nP));
    let pi = 0;
    for (const sl of pineSlots) {
      for (let copy = 0; copy < 2; copy++) {
        const zl = sl.base + copy * L;
        const p = roadPoint(zl, sl.u);
        const y = terrainY(sl.u, sl.base) - 0.1;
        _e.set(0, sl.rot, 0); _q.setFromEuler(_e);
        _m4.compose(_p.set(p.x, y + 0.8 * sl.s, p.z), _q, _s.set(sl.s, sl.s, sl.s));
        trunkInst.setMatrixAt(pi, _m4);
        tierInst.forEach((ti, k) => {
          _m4.compose(_p.set(p.x, y + tierGeos[k][1] * sl.s, p.z), _q, _s.set(sl.s, sl.s, sl.s));
          ti.setMatrixAt(pi, _m4);
        });
        pi++;
      }
    }
    [trunkInst].concat(tierInst).forEach(m => { m.instanceMatrix.needsUpdate = true; m.castShadow = true; m.receiveShadow = true; world.add(m); });
    pineInst = [trunkInst].concat(tierInst);

    // --- rocks (instanced; 16 slots × 2) ---
    const rockSlots = [];
    for (let i = 0; i < 16; i++) {
      rockSlots.push({ base: wrapZ(i * 12.8 + rnd() * 8), u: (rnd() < 0.5 ? -1 : 1) * (6.0 + rnd() * 26), s: 0.7 + rnd() * 1.3, rot: rnd() * TAU, tilt: (rnd() - 0.5) * 0.5 });
    }
    const rockGeo = new THREE.IcosahedronGeometry(0.62, 0);
    const rockInst = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({ color: '#565b63', roughness: 1, flatShading: true }), rockSlots.length * 2);
    rockInstMesh = rockInst;
    let ri = 0;
    for (const sl of rockSlots) {
      for (let copy = 0; copy < 2; copy++) {
        const zl = sl.base + copy * L;
        const p = roadPoint(zl, sl.u);
        const y = terrainY(sl.u, sl.base) - 0.1;
        _e.set(sl.tilt, sl.rot, sl.tilt * 0.5); _q.setFromEuler(_e);
        _m4.compose(_p.set(p.x, y + 0.3 * sl.s, p.z), _q, _s.set(sl.s * 1.1, sl.s * 0.72, sl.s));
        rockInst.setMatrixAt(ri, _m4); ri++;
      }
    }
    rockInst.instanceMatrix.needsUpdate = true; rockInst.castShadow = true; rockInst.receiveShadow = true;
    world.add(rockInst);

    // --- yaks (3 slots × 2, clones) ---
    [34, 96, 156].forEach((base, i) => {
      for (let copy = 0; copy < 2; copy++) {
        const zl = base + copy * L;
        const side = i % 2 === 0 ? -1 : 1;
        const u = side * (10 + i * 2.4);
        const p = roadPoint(zl, u);
        const g = inst('yak');
        g.position.set(p.x, terrainY(u, base) - 0.08, p.z);
        g.rotation.y = 0.9 + i * 1.7 + (copy ? 0.6 : 0);
        g.scale.setScalar(1.05);
        g.userData = { baseY: g.position.y, ph: i * 1.3 + copy, baseRot: g.rotation.y };
        yakList.push(g); world.add(g);
      }
    });

    // --- roadside prayer wheel (interactive; 1 per period, 2 copies) ---
    [52].forEach(base => {
      for (let copy = 0; copy < 2; copy++) {
        const zl = base + copy * L;
        const p = roadPoint(zl, 5.6);
        const g = inst('prayerwheel');
        g.position.set(p.x, terrainY(5.6, base) - 0.05, p.z);
        g.rotation.y = p.yaw - 0.5;
        g.scale.setScalar(1.25);
        const drum = findNode(g, 'Drum');
        const glow = makeGlowSprite('#ffc46b', 2.4, 0.55); glow.position.set(0, 1.52 * 1.25, 0); g.add(glow);
        const w = { group: g, drum, spin: 0.6, ph: copy * 2.1, glow };
        wheelProps.push(w);
        interactive.push({ obj: g, kind: 'wheel', data: w });
        world.add(g);
      }
    });
  }
  const _mats = {};
  function matCache(name) {
    if (!_mats[name]) _mats[name] = new THREE.MeshStandardMaterial({ color: PALETTE3D[name] || '#888888', roughness: 0.9, flatShading: true });
    return _mats[name];
  }
  const PALETTE3D = { wood: '#5c3e29', amber: '#ffc46b', stone: '#565b63', dark: '#1b2028', cream: '#c2a078', red: '#b3261e', cyan: '#66f0ff', flag: '#ffc46b' };

  /* ---------- build: hero rig ---------- */
  function buildRig() {
    rig = new THREE.Group(); scene.add(rig);
    unit = new THREE.Group(); rig.add(unit);
    pilgrimModel = inst('pilgrim');
    unit.add(pilgrimModel);
    lanternLight.position.set(0.35, 1.3, 0.3);
    rig.add(lanternLight);

    // companions pool (max 5 visible)
    for (let i = 0; i < 5; i++) {
      const c = inst('companion');
      c.visible = false;
      rig.add(c);
      companions.push({ g: c, ph: i * 0.8, idx: i });
    }
    // truck (party >= 3)
    truckModel = inst('truck');
    truckModel.visible = false;
    rig.add(truckModel);

    // camp rig (camp + landmark + fire light)
    campRig = new THREE.Group(); campRig.visible = false; scene.add(campRig);
    const camp = inst('camp'); camp.name = 'campMain'; campRig.add(camp);
    campFire = new THREE.PointLight('#ff9f55', 0, 16, 2); campFire.position.set(1.25, 0.6, 0.75); campRig.add(campFire);
    const campGlow = makeGlowSprite('#ff9f55', 4.2, 0.7); campGlow.position.set(1.25, 0.75, 0.75); campRig.add(campGlow);
    campRig.userData = { camp, campGlow, landmark: null, landmarkKey: '' };

    // stele for the finale
    steleRig = new THREE.Group(); steleRig.visible = false; scene.add(steleRig);
    const st = inst('stele'); st.scale.setScalar(1.35);
    st.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); if (o.material.emissive) { o.material.emissive.copy(o.material.color).multiplyScalar(0.55); o.material.emissiveIntensity = Math.max(o.material.emissiveIntensity || 1, 0.5); } } });
    steleRig.add(st);

    // NPC encounter rig (child of rig: stands on the roadside ahead-right of the pilgrim)
    npcRig = new THREE.Group(); npcRig.visible = false; rig.add(npcRig);
    npcRig.position.set(NPC_POS.x, 0, NPC_POS.z);
    npcRig.rotation.y = NPC_YAW;

    // roadside followers (NPCs who chose to walk with you, max 5 visible)
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group(); g.visible = false; rig.add(g);
      followers.push({ g, id: '', model: null, ph: i * 1.15, idx: i });
    }

    // Kailash beacon (fog-free, opacity animated)
    kailash = inst('kailash');
    kailash.traverse(o => {
      if (o.isMesh) {
        o.material = o.material.clone(); o.material.fog = false; o.material.transparent = true;
        o.castShadow = false; o.receiveShadow = false;
        kailashMats.push(o.material); kailashBase.push(o.material.color.clone());
      }
    });
    kailash.position.set(-52, 0, 168);
    kailash.scale.setScalar(0.62);
    scene.add(kailash);
  }

  /* ---------- build: particles ---------- */
  function buildParticles() {
    const N = 700;
    const pos = new Float32Array(N * 3);
    const rnd = mulberry32(777);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (rnd() - 0.5) * 46; pos[i * 3 + 1] = rnd() * 18; pos[i * 3 + 2] = -12 + rnd() * 46;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const snowTex = makeGlowTexture();
    snowPts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#f2f8ff', size: 0.22, map: snowTex, transparent: true, opacity: 0.9, depthWrite: false, sizeAttenuation: true, alphaTest: 0.02 }));
    snowPts.frustumCulled = false; snowPts.visible = false; scene.add(snowPts);

    const RN = 320, rpos = new Float32Array(RN * 6);
    for (let i = 0; i < RN; i++) {
      const x = (rnd() - 0.5) * 44, y = rnd() * 18, z = -10 + rnd() * 40;
      rpos[i * 6] = x; rpos[i * 6 + 1] = y; rpos[i * 6 + 2] = z;
      rpos[i * 6 + 3] = x + 0.06; rpos[i * 6 + 4] = y - 0.85; rpos[i * 6 + 5] = z + 0.05;
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(rpos, 3));
    rainLines = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#a8c8e4', transparent: true, opacity: 0.42 }));
    rainLines.frustumCulled = false; rainLines.visible = false; scene.add(rainLines);

    const DN = 260, dpos = new Float32Array(DN * 3);
    for (let i = 0; i < DN; i++) {
      dpos[i * 3] = (rnd() - 0.5) * 50; dpos[i * 3 + 1] = 0.3 + rnd() * 9; dpos[i * 3 + 2] = -12 + rnd() * 46;
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    dustPts = new THREE.Points(dg, new THREE.PointsMaterial({ color: '#d8b488', size: 0.42, map: snowTex, transparent: true, opacity: 0.4, depthWrite: false, sizeAttenuation: true, alphaTest: 0.02 }));
    dustPts.frustumCulled = false; dustPts.visible = false; scene.add(dustPts);
  }

  /* ---------- init ---------- */
  function init() {
    if (built || failed) return built;
    try {
      canvas = document.createElement('canvas');
      canvas.id = 'atlas3d';
      document.body.insertBefore(canvas, document.body.firstChild);
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      scene = new THREE.Scene();
      scene.fog = new THREE.Fog('#8a94a8', 36, 150);
      camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 900);
      camera.position.set(0, 3, -9);
      world = new THREE.Group(); scene.add(world);

      buildSky();
      buildProps();
      buildRig();
      buildParticles();
      curLand = '';
      setLandscape('mtn');

      window.addEventListener('resize', resize);
      bindPointer();
      built = true;
    } catch (e) {
      failed = true; built = false;
      console.warn('[Atlas3D] init failed', e);
      if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
    }
    return built;
  }

  function resize() {
    if (!renderer) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }

  function setLandscape(id) {
    if (id === curLand || !world) return;
    curLand = id;
    buildTerrain(id);
    buildRoad(id);
    const cfg = LAND[id] || LAND.mtn;
    // toggle props
    pineInst.forEach(m => { m.visible = cfg.trees > 0; m.count = cfg.trees * 2; });
    if (rockInstMesh) { rockInstMesh.count = Math.max(2, cfg.rocks) * 2; }
    yakList.forEach((y, i) => { y.visible = i < cfg.yaks * 2; });
    flagList.forEach(f => { /* flags always on; more lines for plateau/alpine via opacity */ });
  }

  /* ---------- sky & light update ---------- */
  function skyAt(hour, wxId, dt) {
    const h = ((hour % 24) + 24) % 24;
    let a = SKY_KEYS[0], b = SKY_KEYS[SKY_KEYS.length - 1];
    for (let i = 0; i < SKY_KEYS.length - 1; i++) {
      if (h >= SKY_KEYS[i][0] && h <= SKY_KEYS[i + 1][0]) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
    }
    const t = clamp01((h - a[0]) / Math.max(0.001, b[0] - a[0]));
    const top = _c1.set(a[1]).lerp(_c2.set(b[1]), t);
    const mid = _c2.set(a[2]).lerp(_c3.set(b[2]), t);
    const hor = _c3.set(a[3]).lerp(_c4.set(b[3]), t);
    // NOTE: _c1.._c4 are reused; copy results out
    const topC = new THREE.Color().copy(top), midC = new THREE.Color().copy(mid), horC = new THREE.Color().copy(hor);

    const wx = WX[wxId] || WX.clear;
    const gray = new THREE.Color('#8792a6');
    if (wx.gray > 0) {
      topC.lerp(gray, wx.gray * 0.75); midC.lerp(gray, wx.gray * 0.7); horC.lerp(gray, wx.gray * 0.55);
    }
    if (wx.tint) {
      const tint = new THREE.Color(wx.tint);
      midC.lerp(tint, 0.3); horC.lerp(tint, 0.42); topC.lerp(tint, 0.12);
    }
    const dim = 1 - wx.dim;
    topC.multiplyScalar(dim); midC.multiplyScalar(dim); horC.multiplyScalar(dim);

    skyMat.uniforms.top.value.copy(topC);
    skyMat.uniforms.mid.value.copy(midC);
    skyMat.uniforms.hor.value.copy(horC);

    // day factor & sun/moon
    const dayT = clamp01((h - 5.4) / 13.8);
    const isDay = h > 5.4 && h < 19.2;
    const elev = 0.26 + 0.62 * Math.sin(dayT * Math.PI);
    const dayF = isDay ? smooth(0.0, 0.16, Math.sin(dayT * Math.PI)) : 0;
    const nightF = 1 - dayF;
    const az = Math.cos(dayT * Math.PI);
    const sDir = tmpV().set(az * 0.85, Math.max(0.03, elev) * 0.95, 0.38).normalize();
    const mDir = tmpV().set(-az * 0.7, 0.55, 0.45).normalize();

    // sun light
    const sunWarm = new THREE.Color('#ff9a58'), sunWhite = new THREE.Color('#fff2dc');
    const sunCol = new THREE.Color().copy(sunWarm).lerp(sunWhite, smooth(0.05, 0.45, elev));
    sunLight.color.copy(sunCol);
    sunLight.intensity = 2.9 * dayF * (1 - wx.dim * 0.75) * dbgSunMul;
    sunLight.position.copy(sDir).multiplyScalar(40);
    sunLight.target.position.set(0, 0, 2);
    sunLight.visible = dayF > 0.01;

    moonLight.intensity = 0.85 * nightF * (1 - wx.dim * 0.6);
    moonLight.position.copy(mDir).multiplyScalar(30);
    moonLight.visible = nightF > 0.05;

    const hemiI = 0.50 + 0.74 * dayF * (1 - wx.dim * 0.45);
    hemi.intensity = hemiI * dbgHemiMul;
    hemi.color.copy(midC).lerp(new THREE.Color('#cfe0ff'), 0.35);
    hemi.groundColor.set(LAND[curLand] ? LAND[curLand].ground[0] : '#333').multiplyScalar(0.6 + 0.4 * dayF);

    // sky uniform & celestial bodies
    skyMat.uniforms.sunDir.value.copy(sDir);
    skyMat.uniforms.sunCol.value.copy(sunCol);
    skyMat.uniforms.sunI.value = dayF * (1 - wx.gray * 0.85);
    skyMat.uniforms.flash.value = fogFlash;
    const camPos = camera.position;
    sunMesh.position.copy(sDir).multiplyScalar(390).add(camPos); sunMesh.lookAt(camPos);
    sunGlow.position.copy(sunMesh.position);
    sunMesh.visible = dayF > 0.02; sunGlow.visible = dayF > 0.02;
    sunMesh.material.opacity = 0.95 * (1 - wx.gray * 0.7); sunGlow.material.opacity = 0.85 * (1 - wx.gray * 0.7);
    sunMesh.material.color.copy(sunCol).lerp(new THREE.Color('#ffffff'), 0.4);
    moonMesh.position.copy(mDir).multiplyScalar(390).add(camPos); moonMesh.lookAt(camPos);
    moonGlow.position.copy(moonMesh.position);
    moonMesh.visible = nightF > 0.1; moonGlow.visible = nightF > 0.1;
    moonMesh.material.opacity = 0.9 * nightF * (1 - wx.gray * 0.8);
    moonGlow.material.opacity = 0.42 * nightF * (1 - wx.gray * 0.8);
    stars.material.opacity = clamp01(nightF * 1.15 - 0.15) * (1 - wx.gray * 0.9);
    stars.position.copy(camPos);

    // fog
    const fogCol = horC.clone().lerp(midC, 0.25);
    scene.fog.color.copy(fogCol);
    const fogK = wx.fog;
    scene.fog.near = lerp(34, 5, fogK);
    scene.fog.far = lerp(160, 48, fogK);

    // clouds
    const cMat = cloudGroup.userData.mat;
    cMat.color.copy(midC).lerp(new THREE.Color('#ffffff'), 0.62).lerp(gray, wx.gray * 0.4);
    cMat.opacity = 0.22 + wx.gray * 0.44;

    return { dayF, nightF, wx, topC, midC, horC, sunCol };
  }

  /* ---------- state sync ---------- */
  function syncRig() {
    if (!S) return;
    const mode = MODES[S.mode] ? S.mode : 'walk';
    const party = S.party ? S.party.members : [];
    const riding = mode !== 'walk';

    // swap mount model when mode changes
    if (curMode !== mode) {
      curMode = mode;
      if (mountModel) { unit.remove(mountModel); mountModel = null; }
      if (mode === 'bike') mountModel = inst('bike');
      else if (mode === 'horse') mountModel = inst('horse');
      else if (mode === 'ox') mountModel = inst('oxcart');
      else if (mode === 'trike') mountModel = inst('trike');
      else if (mode === 'tractor') mountModel = inst('tractor');
      if (mountModel) unit.add(mountModel);
      // pose
      const p = pilgrimModel;
      const nodes = p.userData.nodes || {};
      const staff = nodes.Staff, armL = nodes.ArmL, armR = nodes.ArmR, legL = nodes.LegL, legR = nodes.LegR;
      p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); p.scale.setScalar(1);
      if (staff) staff.visible = true;
      if (mode === 'bike') {
        p.position.set(0, 0.22, -0.30); p.scale.setScalar(0.98);
        if (staff) staff.visible = false;
        if (legL) legL.rotation.x = -1.12; if (legR) legR.rotation.x = -1.02;
        if (armL) armL.rotation.x = -1.02; if (armR) armR.rotation.x = -1.02;
        mountModel.scale.setScalar(1.08);
      } else if (mode === 'horse') {
        p.position.set(0, 0.70, 0.00); p.scale.setScalar(0.94);
        if (staff) staff.visible = false;
        if (legL) legL.rotation.x = -0.85; if (legR) legR.rotation.x = -0.85;
        if (legL) legL.rotation.z = 0.22; if (legR) legR.rotation.z = -0.22;
        if (armL) armL.rotation.x = -0.55; if (armR) armR.rotation.x = -0.55;
      } else if (mode === 'ox') {
        p.position.set(0, 0.14, -1.02); p.scale.setScalar(0.9);
        if (staff) staff.visible = false;
        if (legL) legL.rotation.x = -1.25; if (legR) legR.rotation.x = -1.25;
        if (armL) armL.rotation.x = -0.5; if (armR) armR.rotation.x = -0.5;
      } else if (mode === 'trike') {
        p.position.set(0, 0.14, 0.26); p.scale.setScalar(0.86);
        if (staff) staff.visible = false;
        if (legL) legL.rotation.x = -1.15; if (legR) legR.rotation.x = -1.15;
        if (armL) armL.rotation.x = -1.0; if (armR) armR.rotation.x = -1.0;
      } else if (mode === 'tractor') {
        p.position.set(0, 0.50, -0.52); p.scale.setScalar(0.9);
        if (staff) staff.visible = false;
        if (legL) legL.rotation.x = -1.15; if (legR) legR.rotation.x = -1.15;
        if (armL) armL.rotation.x = -0.95; if (armR) armR.rotation.x = -0.95;
      } else {
        if (legL) legL.rotation.z = 0; if (legR) legR.rotation.z = 0;
        if (armL) armL.rotation.set(0, 0, 0); if (armR) armR.rotation.set(0, 0, 0);
      }
      unit.rotation.x = 0;
      rig.userData.riding = riding;
      // 记录该坐姿下的基准高度：行走动画的起伏只能叠加在这个基准上，不能逐帧累加（否则人会一步步升天）
      p.userData.baseY = p.position.y;
    }
    if (pilgrimModel.userData.baseY == null) pilgrimModel.userData.baseY = 0;

    // companions: party members except self, up to 5
    const others = party.filter(m => !(m.pid === S.playerId || m.id === S.playerId)).slice(0, 5);
    companions.forEach((c, i) => {
      const m = others[i];
      c.g.visible = !!m && !S.finished;
      if (m) {
        const want = m.color || '#66f0ff';
        if (c.color !== want) {
          c.color = want;
          // tint scarf & sash materials on this clone
          const mats = c.g.userData.materials || [];
          const src = glb('companion').userData.materials || [];
          // build tinted clone once
          c.g.traverse(o => {
            if (!o.isMesh) return;
            const nm = o.material.name || '';
            if (nm === 'M_cyan') {
              if (!o.material.userData._ct) { o.material = o.material.clone(); o.material.userData._ct = true; }
              o.material.color.set(want); if (o.material.emissive) o.material.emissive.set(want);
            }
          });
        }
        const sideC = i % 2 === 0 ? -1 : 1;
        c.g.position.set(sideC * (1.75 + (i > 1 ? 0.6 : 0)), 0, 1.7 + i * 1.45);
        c.g.rotation.y = 0;
        c.g.scale.setScalar(0.94);
      }
    });

    // truck
    const hasTruck = party.length >= 3 && !S.finished;
    truckModel.visible = hasTruck;
    if (hasTruck) {
      truckModel.position.set(2.05, 0, 7.4 + others.length * 1.1);
      truckModel.rotation.y = 0.02;
    }

    // camp & landmark
    const theme = S.activeTheme || {};
    const isCamp = !!S.atCamp && !S.finished;
    if (isCamp && (!prevAtCamp || S.campKm !== prevCampKm)) { campZ = 15; }
    prevAtCamp = isCamp; prevCampKm = S.campKm;

    // landmark by city name
    const LM = { '拉萨': 'potala', '北京': 'gate', '喀什': 'minaret', '三亚': 'lighthouse' };
    const lmId = isCamp ? (LM[theme.name] || '') : '';
    if (campRig.userData.landmarkKey !== lmId) {
      campRig.userData.landmarkKey = lmId;
      if (campRig.userData.landmark) { campRig.remove(campRig.userData.landmark); campRig.userData.landmark = null; }
      if (lmId) {
        const lm = inst(lmId);
        lm.position.set(-27, 0, 15);
        lm.scale.setScalar(lmId === 'potala' ? 0.8 : 0.92);
        lm.rotation.y = 0.5;
        campRig.add(lm); campRig.userData.landmark = lm;
      }
    }

    // Kailash reveal
    const prog = S.totalKm > 0 ? clamp01(S.km / S.totalKm) : 0;
    const rev = S.finished ? 1.55 : 0.72 + 0.52 * Math.pow(prog, 1.25);
    if (Math.abs(rev - kailashReveal) > 0.004) {
      kailashReveal = rev;
      kailash.scale.setScalar(rev);
      const op = S.finished ? 1 : 0.46 + 0.54 * Math.pow(prog, 1.1);
      kailashMats.forEach(m => { m.opacity = op; });
    }
    kailash.visible = !S.atCamp || S.finished || prog > 0.15;

    // NPC encounter: the person stands by the road while you talk
    const talkNpc = (S.modal && (S.modal.kind === 'npc' || S.modal.kind === 'result') && S.npc && S.npc.id) ? S.npc.id : '';
    if (talkNpc && ATLAS_GLB['npc_' + talkNpc]) {
      if (npcRigId !== talkNpc) {
        if (npcModel) { npcRig.remove(npcModel); npcModel = null; }
        npcRigId = talkNpc;
        npcModel = inst('npc_' + talkNpc);
        npcModel.rotation.y = 0;
        npcRig.add(npcModel);
      }
      npcRig.visible = true;
    } else {
      npcRig.visible = false;
    }

    // roadside followers: NPCs who chose to walk with you (max 5 visible)
    const fl = (S.followers || []).filter(id => ATLAS_GLB['npc_' + id]).slice(0, 5);
    followers.forEach((f, i) => {
      const id = fl[i] || '';
      if (f.id !== id) {
        if (f.model) { f.g.remove(f.model); f.model = null; }
        f.id = id;
        if (id) { f.model = inst('npc_' + id); f.g.add(f.model); }
      }
      f.g.visible = !!id && !S.finished;
      if (id) {
        const side = i % 2 === 0 ? -1 : 1;
        f.g.position.set(side * (1.72 + (i > 1 ? 0.42 : 0)), 0, 1.05 + i * 1.25);
        f.g.rotation.y = side * -0.10;
      }
    });

    // finale
    steleRig.visible = !!S.finished;
  }

  /* ---------- animation ---------- */
  function animateRig(dt, moving, speed) {
    if (!S) return;
    const mode = curMode || 'walk';
    const ms = moving ? 1 : 0;
    const sp = mode === 'walk' ? 4.2 : (MODE_SPEED[mode] || 4) * 0.85;
    animPhase += dt * (ms ? sp * (0.7 + 0.3 * (speed / 3)) : 0.7);
    const ph = animPhase;
    const p = pilgrimModel;
    const nodes = p.userData.nodes || {};
    const legL = nodes.LegL, legR = nodes.LegR, armL = nodes.ArmL, armR = nodes.ArmR, staff = nodes.Staff;
    const baseY = p.userData.baseY || 0;

    if (mode === 'walk') {
      const sw = ms ? 1 : 0.12;
      if (legL) legL.rotation.x = Math.sin(ph) * 0.62 * sw;
      if (legR) legR.rotation.x = -Math.sin(ph) * 0.62 * sw;
      if (armL) armL.rotation.x = -Math.sin(ph) * 0.42 * sw;
      if (armR) armR.rotation.x = Math.sin(ph) * 0.30 * sw;
      if (staff) staff.rotation.x = Math.sin(ph * 0.5) * 0.03 + (ms ? 0.06 : 0);
      p.position.y = baseY + Math.abs(Math.sin(ph)) * 0.055 * ms;
      unit.rotation.x = ms ? 0.035 : 0;
    } else {
      // mount wheels / legs
      const m = mountModel;
      if (m) {
        const nd = m.userData.nodes || {};
        const spin = dt * (ms ? (speed * 0.9 + 1.2) : 0);
        const wheelRot = mode === 'bike' ? -spin / 0.36 : mode === 'trike' ? -spin / 0.30 : mode === 'tractor' ? -spin / 0.62 : 0;
        for (const k in nd) {
          if (k.indexOf('Wheel') === 0) nd[k].rotation.x += wheelRot;
        }
        if (mode === 'horse') {
          const g = 9.2;
          if (nd.LegFL) nd.LegFL.rotation.x = Math.sin(ph * 1.6) * 0.62 * ms;
          if (nd.LegBR) nd.LegBR.rotation.x = Math.sin(ph * 1.6) * 0.62 * ms;
          if (nd.LegFR) nd.LegFR.rotation.x = -Math.sin(ph * 1.6) * 0.62 * ms;
          if (nd.LegBL) nd.LegBL.rotation.x = -Math.sin(ph * 1.6) * 0.62 * ms;
          if (nd.Tail) nd.Tail.rotation.x = Math.sin(ph * 1.6) * 0.12;
          m.position.y = Math.abs(Math.sin(ph * 1.6)) * 0.08 * ms;
          unit.rotation.x = ms ? -0.02 : 0;
        } else if (mode === 'ox') {
          const ox = nd.Ox;
          if (ox) {
            ox.position.y = Math.abs(Math.sin(ph * 0.7)) * 0.03 * ms;
          }
          unit.rotation.x = 0;
        } else {
          unit.rotation.x = ms ? 0.015 : 0;
          m.position.y = ms ? Math.sin(ph * 1.3) * 0.02 : 0;
        }
      }
      p.position.y = baseY + (ms ? Math.abs(Math.sin(ph * (mode === 'horse' ? 1.6 : 1))) * 0.03 : 0);
    }

    // companions walk anim
    companions.forEach((c, i) => {
      if (!c.g.visible) return;
      const cn = c.g.userData.nodes || {};
      const cp = ph + c.ph;
      if (cn.LegL) cn.LegL.rotation.x = Math.sin(cp) * 0.58 * ms;
      if (cn.LegR) cn.LegR.rotation.x = -Math.sin(cp) * 0.58 * ms;
      if (cn.ArmL) cn.ArmL.rotation.x = -Math.sin(cp) * 0.38 * ms;
      if (cn.Wheel) cn.Wheel.rotation.y += dt * (ms ? 5.5 : 1.2);
      c.g.position.y = Math.abs(Math.sin(cp)) * 0.05 * ms;
    });
    if (truckModel.visible) {
      const tn = truckModel.userData.nodes || {};
      for (const k in tn) if (k.indexOf('Wheel') === 0) tn[k].rotation.x -= dt * (ms ? (speed * 0.9 + 1.2) / 0.30 : 0);
      truckModel.position.y = ms ? Math.abs(Math.sin(ph * 1.9)) * 0.03 : 0;
    }
    // followers walk along (simple bob & sway)
    followers.forEach((f, i) => {
      if (!f.g.visible) return;
      const cp = ph + f.ph;
      f.g.position.y = Math.abs(Math.sin(cp * 0.95)) * 0.05 * ms;
      f.g.rotation.z = Math.sin(cp * 0.95) * 0.022 * ms;
    });
    // NPC idle breathing while talking
    if (npcRig.visible) {
      npcRig.position.y = Math.sin(time * 1.5) * 0.012;
      npcRig.rotation.y = NPC_YAW + Math.sin(time * 0.8) * 0.025;
    }
  }

  function animateWorld(dt) {
    // flags
    const windK = (curWeather === 'wind' || curWeather === 'blizzard' || curWeather === 'storm' || curWeather === 'sand') ? 1.9 : 1;
    flagList.forEach((f, i) => {
      f.rotation.y = f.userData.rot + Math.sin(time * 2.2 * windK + f.userData.ph) * 0.22 * windK;
      f.rotation.x = Math.sin(time * 1.5 + f.userData.ph * 1.3) * 0.10 * windK;
    });
    // prayer wheels
    wheelProps.forEach(w => {
      w.spin += (0.5 - w.spin) * Math.min(1, dt * 1.6);
      if (w.drum) w.drum.rotation.y += dt * w.spin * 2.4;
      w.glow.material.opacity = 0.45 + Math.sin(time * 2.4 + w.ph) * 0.12;
    });
    // yaks
    yakList.forEach((y, i) => {
      if (!y.visible) return;
      y.position.y = y.userData.baseY + Math.sin(time * 0.8 + y.userData.ph) * 0.02;
      y.rotation.y = y.userData.baseRot + Math.sin(time * 0.25 + y.userData.ph) * 0.35;
    });
    // clouds drift
    cloudGroup.children.forEach(c => {
      c.position.x += c.userData.v * dt * 1.6;
      if (c.position.x > 130) c.position.x = -130;
    });
    // camp fire flicker
    if (campRig.visible) {
      const nf = campRig.userData.night == null ? 1 : campRig.userData.night;
      campFire.intensity = (5.5 + Math.sin(time * 9) * 1.3 + Math.sin(time * 17) * 0.7) * (0.25 + 0.75 * nf);
      if (campRig.userData.campGlow) campRig.userData.campGlow.material.opacity = 0.18 + 0.55 * nf;
      const camp = campRig.userData.camp;
      const fl1 = camp.userData.nodes ? camp.userData.nodes.Flame1 : null;
      const fl2 = camp.userData.nodes ? camp.userData.nodes.Flame2 : null;
      if (fl1) fl1.scale.y = 0.92 + Math.sin(time * 8) * 0.12;
      if (fl2) fl2.scale.y = 0.94 + Math.cos(time * 10) * 0.10;
    }
  }

  /* ---------- weather particles ---------- */
  function animateWeather(dt) {
    const wx = WX[curWeather] || WX.clear;
    const camPos = camera.position;
    const wind = (curWeather === 'wind' || curWeather === 'blizzard' || curWeather === 'storm' || curWeather === 'sand') ? 6 : 1.2;
    // snow
    const snowOn = wx.snow > 0.01;
    snowPts.visible = snowOn;
    if (snowOn) {
      const arr = snowPts.geometry.attributes.position.array;
      const n = arr.length / 3;
      const fall = (1.6 + wx.snow * 2.4) * dt;
      const drift = Math.sin(time * 0.7) * 1.2 + wind * 0.8;
      for (let i = 0; i < n; i++) {
        const k = i * 3;
        arr[k + 1] -= fall * (0.7 + (i % 5) * 0.12);
        arr[k] += (drift + Math.sin(time * 1.6 + i) * 0.5) * dt;
        arr[k + 2] += drift * 0.35 * dt;
        if (arr[k + 1] < -0.2) { arr[k + 1] = 17 + (i % 3); arr[k] = camPos.x + (Math.random() - 0.5) * 46; arr[k + 2] = camPos.z - 8 + Math.random() * 46; }
        if (arr[k] > camPos.x + 25) arr[k] -= 48;
      }
      snowPts.geometry.attributes.position.needsUpdate = true;
      snowPts.material.size = curWeather === 'hail' ? 0.26 : 0.18 + wx.snow * 0.07;
      snowPts.material.opacity = 0.55 + wx.snow * 0.4;
    }
    // rain
    const rainOn = wx.rain > 0.01;
    rainLines.visible = rainOn;
    if (rainOn) {
      const arr = rainLines.geometry.attributes.position.array;
      const n = arr.length / 6;
      const fall = (22 + wx.rain * 14) * dt;
      const slant = wind * 1.4 * dt;
      for (let i = 0; i < n; i++) {
        const k = i * 6;
        arr[k + 1] -= fall; arr[k + 4] -= fall;
        arr[k] += slant; arr[k + 3] += slant;
        if (arr[k + 4] < -0.5) {
          const x = camPos.x + (Math.random() - 0.5) * 44, y = 16 + Math.random() * 3, z = camPos.z - 8 + Math.random() * 42;
          arr[k] = x; arr[k + 1] = y; arr[k + 2] = z; arr[k + 3] = x + 0.06; arr[k + 4] = y - 0.9; arr[k + 5] = z + 0.05;
        }
      }
      rainLines.geometry.attributes.position.needsUpdate = true;
      rainLines.material.opacity = 0.2 + wx.rain * 0.32;
    }
    // dust / sand
    const dustOn = wx.dust > 0.01;
    dustPts.visible = dustOn;
    if (dustOn) {
      const arr = dustPts.geometry.attributes.position.array;
      const n = arr.length / 3;
      for (let i = 0; i < n; i++) {
        const k = i * 3;
        arr[k] += (8 + wx.dust * 10) * dt;
        arr[k + 1] += Math.sin(time * 2 + i) * 0.4 * dt;
        if (arr[k] > camPos.x + 26) { arr[k] = camPos.x - 26; arr[k + 2] = camPos.z - 10 + Math.random() * 44; }
      }
      dustPts.geometry.attributes.position.needsUpdate = true;
      dustPts.material.opacity = 0.2 + wx.dust * 0.35;
      dustPts.material.color.set(curWeather === 'sand' ? '#d8b488' : '#c8c0b0');
    }
  }

  /* ---------- camera ---------- */
  const CAM_PRESETS = [
    { name: '跟随', yaw: 0.20, pitch: 0.05, dist: 8.8, tz: 3.6, lz: 4.4, ly: 1.0, up: 0.02 },
    { name: '电影', yaw: 0.86, pitch: 0.09, dist: 11.4, tz: 4.0, lz: 4.6, ly: 1.05, up: 0.0 },
    { name: '近景', yaw: 2.55, pitch: 0.06, dist: 5.4, tz: 0.0, lz: 0.1, ly: 1.22, up: 0.06 },
  ];
  function applyCamPreset(i) {
    cam.mode = i % CAM_PRESETS.length;
    const p = CAM_PRESETS[cam.mode];
    cam.tYaw = p.yaw; cam.tPitch = p.pitch; cam.tDist = p.dist;
  }
  function bindPointer() {
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', e => {
      cam.drag = true; cam.lx = e.clientX; cam.ly = e.clientY; cam.moved = 0; cam.idle = 0;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    });
    canvas.addEventListener('pointermove', e => {
      if (!cam.drag) return;
      const dx = e.clientX - cam.lx, dy = e.clientY - cam.ly;
      cam.lx = e.clientX; cam.ly = e.clientY;
      cam.moved += Math.abs(dx) + Math.abs(dy);
      cam.tYaw -= dx * 0.0052;
      cam.tPitch = Math.max(-0.04, Math.min(0.85, cam.tPitch + dy * 0.0038));
      cam.idle = 0;
    });
    const up = e => {
      if (cam.drag && cam.moved < 7) { tryPick(e.clientX, e.clientY); }
      cam.drag = false;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', () => { cam.drag = false; });
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      cam.tDist = Math.max(4.0, Math.min(17, cam.tDist * (1 + e.deltaY * 0.0012)));
      cam.idle = 0;
    }, { passive: false });
    canvas.addEventListener('dblclick', () => applyCamPreset(0));
  }

  function tryPick(cx, cy) {
    if (!S || S.modal) return;
    const rect = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((cx - rect.left) / rect.width) * 2 - 1, -((cy - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, camera);
    for (const it of interactive) {
      if (it.kind !== 'wheel' || !it.obj.visible) continue;
      const hit = ray.intersectObject(it.obj, true);
      if (hit.length && hit[0].distance < 26) {
        it.data.spin = 9.5;
        if (typeof AtlasUI !== 'undefined' && AtlasUI.onWheelSpin) AtlasUI.onWheelSpin(hit[0].point, true);
        return;
      }
    }
  }

  /* ---------- per-frame render ---------- */
  function render(dt) {
    if (!built && !init()) return;
    dt = Math.min(0.08, Math.max(0.001, dt));
    time += dt;
    if (!S) { renderer.render(scene, camera); return; }

    const theme = S.activeTheme || {};
    const land = landscapeAt(S.km);
    setLandscape(land);
    curWeather = S.weather || 'clear';

    const paused = !!S.modal || document.body.classList.contains('intro-open');
    const traveling = !!S.traveling && !paused && !S.finished;
    const speedMul = 1 + Math.log2(Math.max(1, S.settings.speed || 1)) * 0.34;
    const base = MODE_SPEED[S.mode] || 2.5;
    const targetSpeed = traveling ? base * speedMul : 0;
    visSpeed += (targetSpeed - visSpeed) * Math.min(1, dt * 2.4);
    if (S.finished) visSpeed *= 0.9;
    pz += visSpeed * dt;

    // world scroll & rig
    const w = ((pz % L) + L) % L;
    world.position.z = -w;
    const yaw = roadYaw(pz);
    rig.position.set(roadX(pz), 0, 0);
    rig.rotation.y = yaw;

    // sync mount/party/camp state
    if (!dbgSkip.rig) { syncRig(); animateRig(dt, visSpeed > 0.25, visSpeed); }

    // camp placement (in scene root, near world z = campZ)
    if (S.atCamp && !S.finished) {
      campRig.visible = true;
      campZ -= dt * (S.traveling && !paused ? 0.42 : 0.05);
      if (campZ < -26) campZ = -26;
      const zl = campZ + w;
      const p = roadPoint(zl, 8.4);
      campRig.position.set(p.x, terrainY(8.4, ((zl % L) + L) % L) - 0.02, campZ);
      campRig.rotation.y = p.yaw + Math.PI * 0.02;
      if (campRig.userData.landmark) {
        const zl2 = campZ + 15 + w;
        const pl = roadPoint(zl2, -27);
        campRig.userData.landmark.position.set(pl.x - p.x, terrainY(-27, ((zl2 % L) + L) % L) - 0.1, 15);
        campRig.userData.landmark.rotation.y = 0.5 + pl.yaw;
      }
    } else campRig.visible = false;

    // stele finale
    if (S.finished) {
      const zl = 13 + w;
      const p = roadPoint(zl, 0);
      steleRig.position.set(p.x - 0.6, 0, 12);
      steleRig.rotation.y = p.yaw + Math.PI - 0.42;
    }
    // Kailash beacon follows camera horizontally at fixed offset (distant mountain)
    if (kailash) {
      if (S.finished) { kailash.position.set(rig.position.x + 13, -6.5, 100); }
      else {
        kailash.position.set(roadX(w + 168) + 40, -9.5, 175);
      }
    }

    // sky & lighting
    const skyInfo = dbgSkip.sky ? { dayF: 1, nightF: 0, wx: WX.clear, horC: new THREE.Color('#8a94a8'), topC: new THREE.Color('#000'), midC: new THREE.Color('#000') } : skyAt(S.hour, curWeather, dt);
    if (campRig) campRig.userData.night = skyInfo.nightF;
    {
      const progK = S.totalKm > 0 ? clamp01(S.km / S.totalKm) : 0;
      const hazeK = S.finished ? 0.08 : 0.52 - 0.38 * progK;
      for (let i = 0; i < kailashMats.length; i++) kailashMats[i].color.copy(kailashBase[i]).lerp(skyInfo.horC, hazeK);
    }
    if (curWeather === 'storm' && Math.random() < dt * 0.35) fogFlash = 0.9;
    fogFlash = Math.max(0, fogFlash - dt * 3.2);

    // lantern light at night
    const nightK = skyInfo.nightF;
    lanternLight.intensity = (0.5 + nightK * 2.6) * (curMode === 'walk' ? 1 : 0.5);
    lanternLight.color.set('#ffb45c');
    lanternLight.position.set(rig.position.x + 0.5, 1.35, rig.position.z + 0.4);

    // showcase model placed beside the road from the workshop
    if (showcaseRig) {
      showcaseT += dt;
      const zp = 5.0 + w;
      const sp = roadPoint(zp, 4.2);
      showcaseRig.position.set(sp.x, 0, 5.0);
      showcaseRig.rotation.y = sp.yaw - 0.5 + Math.sin(showcaseT * 0.5) * 0.4;
      if (showcaseT > 40) { scene.remove(showcaseRig); showcaseRig = null; showcaseId = ''; }
    }

    if (!dbgSkip.world) animateWorld(dt);
    if (!dbgSkip.weather) animateWeather(dt);

    // camera
    if (CAM_PRESETS[cam.mode].name === '电影' && !cam.drag) cam.tYaw = 0.72 + Math.sin(time * 0.12) * 0.5;
    cam.idle += dt;
    cam.yaw += (cam.tYaw - cam.yaw) * Math.min(1, dt * 6);
    cam.pitch += (cam.tPitch - cam.pitch) * Math.min(1, dt * 6);
    cam.dist += (cam.tDist - cam.dist) * Math.min(1, dt * 5);
    const pr = CAM_PRESETS[cam.mode];
    const tx = rig.position.x + Math.sin(yaw) * 2.6, ty = 1.45, tz = pr.tz;
    const cy = cam.yaw + 0;
    let px = tx + Math.sin(cy) * Math.cos(cam.pitch) * cam.dist;
    let py = ty + Math.sin(cam.pitch) * cam.dist + (pr.up == null ? 0.2 : pr.up);
    let pzC = tz - Math.cos(cy) * Math.cos(cam.pitch) * cam.dist;
    let lx = tx, ly = pr.ly, lz = pr.lz;

    // 路边对话：镜头平滑推到双人对话机位（NPC 在右，主角在左，背景是来路与山）
    const talking = !!(S.npc && npcRig && npcRig.visible && S.modal && (S.modal.kind === 'npc' || S.modal.kind === 'result'));
    npcTalkK += ((talking ? 1 : 0) - npcTalkK) * Math.min(1, dt * 4.4);
    if (npcTalkK > 0.002) {
      const k = npcTalkK * npcTalkK * (3 - 2 * npcTalkK);
      const sw = Math.sin(time * 0.32) * 0.22;
      const tp = rigToScene(7.4 + sw, 2.45, 0.85);
      const tl = rigToScene(1.05, 0.72, 1.2);
      px = lerp(px, tp.x, k); py = lerp(py, tp.y, k); pzC = lerp(pzC, tp.z, k);
      lx = lerp(lx, tl.x, k); ly = lerp(ly, tl.y, k); lz = lerp(lz, tl.z, k);
    }
    // 对话时主角转向路边的 NPC，结束后转回正前方
    unit.rotation.y += ((talking ? NPC_TURN : 0) - unit.rotation.y) * Math.min(1, dt * 5);
    if (!dbgSkip.cam) { camera.position.set(px, Math.max(0.45, py), pzC); camera.lookAt(lx, ly, lz); }
    if (!dbgSkip.sky) skyMesh.position.copy(camera.position);

    renderer.render(scene, camOverride || camera);

    // pending snapshot
    if (snapQueue) { const fn = snapQueue; snapQueue = null; fn(); }
  }

  /* ---------- public ---------- */
  function setOn(v) {
    if (v && !built) init();
    if (v && failed) return false;
    on = !!v && built;
    document.body.classList.toggle('mode-3d', on);
    if (on) { resize(); }
    return on;
  }
  function toggle() { return setOn(!on); }
  function supported() { if (built) return true; if (failed) return false; return true; }

  /** hero 3/4 front shot for postcards */
  function snapshot(hero) {
    if (!built) return null;
    let saved = null;
    if (hero) {
      saved = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist, ty: cam.tYaw, tp: cam.tPitch, td: cam.tDist, mode: cam.mode };
      cam.mode = 2;
      cam.yaw = cam.tYaw = 1.72; cam.pitch = cam.tPitch = 0.085; cam.dist = cam.tDist = 7.2;
      updateCameraInstant();
      renderer.render(scene, camera);
    }
    let url = null;
    try { url = canvas.toDataURL('image/jpeg', 0.9); } catch (e) { url = null; }
    if (saved) {
      cam.yaw = saved.yaw; cam.pitch = saved.pitch; cam.dist = saved.dist;
      cam.tYaw = saved.ty; cam.tPitch = saved.tp; cam.tDist = saved.td; cam.mode = saved.mode;
      updateCameraInstant();
    }
    return url;
  }
  function updateCameraInstant() {
    if (!S) return;
    const yaw = roadYaw(pz);
    const pr = CAM_PRESETS[cam.mode];
    const tx = rig.position.x + Math.sin(yaw) * 2.6, ty = 1.45, tz = pr.tz;
    const px = tx + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist;
    const py = ty + Math.sin(cam.pitch) * cam.dist + (pr.up == null ? 0.2 : pr.up);
    const pzC = tz - Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist;
    if (!dbgSkip.cam) { camera.position.set(px, Math.max(0.45, py), pzC); camera.lookAt(tx, pr.ly, pr.lz); }
    if (!dbgSkip.sky) skyMesh.position.copy(camera.position);
  }

  function showcase(id) {
    if (!built || !ATLAS_GLB[id]) return false;
    if (showcaseRig) { scene.remove(showcaseRig); showcaseRig = null; }
    const g = inst(id);
    const box = new THREE.Box3().setFromObject(g);
    const size = box.getSize(new THREE.Vector3());
    const maxD = Math.max(size.x, size.y, size.z, 0.001);
    const s = Math.min(4.2, Math.max(0.9, 3.2 / maxD));
    g.scale.setScalar(s);
    const grp = new THREE.Group();
    g.position.y = -box.min.y * s;
    grp.add(g);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(Math.max(1.2, size.x * s * 0.55), 0.035, 6, 48), new THREE.MeshBasicMaterial({ color: '#ffc46b', transparent: true, opacity: 0.7 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.04; grp.add(ring);
    const glow = makeGlowSprite('#ffc46b', 4.5, 0.45); glow.position.y = size.y * s * 0.5; grp.add(glow);
    showcaseRig = grp; showcaseId = id; showcaseT = 0;
    scene.add(grp);
    return true;
  }

  function pulseWheelProp() {
    wheelProps.forEach(w => { w.spin = 9.5; });
  }

  return {
    init, render, resize, setOn, toggle, isOn: () => on, supported,
    cycleCam: () => applyCamPreset(cam.mode + 1),
    camName: () => CAM_PRESETS[cam.mode].name,
    resetCam: () => applyCamPreset(0),
    snapshot, pulseWheelProp, showcase,
    get ready() { return built && !failed; },
    get cam() { return camera || null; },
    get _dbg() { return { renderer, scene, camera, sunLight, moonLight, hemi, rig, world, kailash, terrainMesh, skyMat, skyMesh, snowPts, npcRig, followers, unit }; },
    _setCam(c) { camOverride = c; },
    _dbgSet(o) { if (o.hemi != null) dbgHemiMul = o.hemi; if (o.sun != null) dbgSunMul = o.sun; if (o.skip) dbgSkip = o.skip; },
    get failed() { return failed; },
  };
})();
