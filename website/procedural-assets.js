import * as THREE from 'three';

// 소프트 렌즈 글로우 스프라이트 텍스처 (Fake Glow Sprite)
export function createGlowSpriteTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.16, 'rgba(255, 252, 235, 0.9)');
  grad.addColorStop(0.42, 'rgba(255, 236, 185, 0.36)');
  grad.addColorStop(0.74, 'rgba(255, 200, 140, 0.08)');
  grad.addColorStop(1.0, 'rgba(255, 200, 140, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* =========================================================================
   0. 고해상도 절차적 텍스처 & 스카이 구름 생성기 (sRGB 색공간 완벽 적용)
========================================================================= */

export function createNintendoGrassTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#3cb043';
  ctx.fillRect(0, 0, 512, 512);

  const tileSize = 64;
  ctx.fillStyle = '#339e3c';
  for (let y = 0; y < 512; y += tileSize) {
    for (let x = 0; x < 512; x += tileSize) {
      if ((x / tileSize + y / tileSize) % 2 === 0) {
        ctx.fillRect(x, y, tileSize, tileSize);
      }
    }
  }

  ctx.fillStyle = '#6ee765';
  for (let i = 0; i < 240; i++) {
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 3, 4 + Math.random() * 5);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(38, 38);
  texture.anisotropy = 8;
  return texture;
}

// 맑고 깊이 있는 지중해-열대 바다 수면 커스틱스 & 파동 텍스처
export function createResortWaterTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // 맑고 화사한 열대 아쿠아 베이스 (과노출 없이 쨍하고 투명한 지중해 에메랄드 톤)
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0.0, '#008ed4');
  grad.addColorStop(0.5, '#0cb5eb');
  grad.addColorStop(1.0, '#008ed4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // 유기적 수면 깊이 패치
  for (let i = 0; i < 42; i++) {
    const cx = Math.random() * 512;
    const cy = Math.random() * 512;
    const r = 32 + Math.random() * 68;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    const bright = i % 2 === 0;
    g.addColorStop(0, bright ? 'rgba(95, 235, 255, 0.14)' : 'rgba(0, 28, 78, 0.18)');
    g.addColorStop(1, 'rgba(0, 90, 160, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 미세한 수면 햇살 리플(Caustics)
  ctx.strokeStyle = 'rgba(195, 245, 255, 0.2)';
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  for (let row = 0; row < 14; row++) {
    const baseY = (row / 14) * 512;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const t = (x / 512) * Math.PI * 2;
      const y = baseY + Math.sin(t * 2 + row * 1.1) * 6 + Math.cos(t * 3 - row * 0.7) * 3.5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(46, 46);
  texture.anisotropy = 8;
  return texture;
}

// 사실적인 볼륨감의 태양광 뭉게구름 (부드러운 알파 블렌드 페인터리 스프라이트 클러스터)
export function createRealisticSkyClouds() {
  const group = new THREE.Group();
  group.name = 'realistic_sky_clouds';

  const cloudTexCanvas = document.createElement('canvas');
  cloudTexCanvas.width = 256;
  cloudTexCanvas.height = 256;
  const ctx = cloudTexCanvas.getContext('2d');

  // 햇빛을 받은 상단은 순백, 하단은 은은한 스카이블루 음영이 있는 소프트 구름 퍼프
  const puffs = [
    { x: 128, y: 120, r: 78, a: 0.92 },
    { x: 82,  y: 136, r: 58, a: 0.85 },
    { x: 174, y: 136, r: 60, a: 0.85 },
    { x: 108, y: 92,  r: 54, a: 0.88 },
    { x: 152, y: 96,  r: 50, a: 0.86 },
    { x: 128, y: 152, r: 68, a: 0.78 }
  ];

  puffs.forEach((p) => {
    const g = ctx.createRadialGradient(p.x, p.y - p.r * 0.22, p.r * 0.08, p.x, p.y, p.r);
    g.addColorStop(0.0, `rgba(255, 255, 255, ${p.a})`);
    g.addColorStop(0.55, `rgba(246, 251, 255, ${p.a * 0.72})`);
    g.addColorStop(0.82, `rgba(210, 232, 250, ${p.a * 0.28})`);
    g.addColorStop(1.0, 'rgba(200, 226, 248, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  });

  const cloudTex = new THREE.CanvasTexture(cloudTexCanvas);
  cloudTex.colorSpace = THREE.SRGBColorSpace;

  const cloudMaterials = [];
  const cloudSprites = [];

  const cloudCount = 26;
  for (let i = 0; i < cloudCount; i++) {
    const angle = (i / cloudCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
    const radius = 1050 + Math.random() * 1100;
    const height = 260 + Math.random() * 210;

    const cluster = new THREE.Group();
    cluster.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);

    const layers = 2 + (i % 3);
    for (let l = 0; l < layers; l++) {
      const mat = new THREE.SpriteMaterial({
        map: cloudTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.78 - l * 0.1,
        depthWrite: false,
        fog: true
      });
      cloudMaterials.push(mat);

      const sp = new THREE.Sprite(mat);
      const sx = 240 + Math.random() * 220;
      const sy = sx * (0.42 + Math.random() * 0.14);
      sp.scale.set(sx, sy, 1);
      sp.position.set(
        (l - (layers - 1) * 0.5) * 75,
        (Math.random() - 0.35) * 26,
        (Math.random() - 0.5) * 55
      );
      cluster.add(sp);
      cloudSprites.push(sp);
    }

    group.add(cluster);
  }

  return {
    group,
    materials: cloudMaterials,
    setTimeOfDayTint(colorHex, opacityScale = 1.0) {
      cloudMaterials.forEach((m, idx) => {
        m.color.setHex(colorHex);
        m.opacity = (0.76 - (idx % 3) * 0.09) * opacityScale;
      });
    }
  };
}

export function createStylizedCloud() {
  const cloud = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.45,
    metalness: 0.0
  });
  const puffGeo = new THREE.SphereGeometry(14, 16, 12);
  for (let i = 0; i < 4; i++) {
    const puff = new THREE.Mesh(puffGeo, cloudMat);
    puff.position.set((i - 1.5) * 12, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 6);
    const s = 0.85 + Math.random() * 0.45;
    puff.scale.set(s * 1.25, s * 0.8, s * 1.1);
    cloud.add(puff);
  }
  return cloud;
}

/* =========================================================================
   1. ACE DOME: 거대 돔 형식 외벽 껍데기 모델링 (경기장 원본 그대로 보존)
========================================================================= */
export function addGrandAceDomeShell(stadiumUnit) {
  const domeGroup = new THREE.Group();
  domeGroup.name = 'grand_ace_dome_shell';

  const segments = 64;

  // 1. 하단 광장 포디엄 외벽 튜브 (안쪽이 뻥 뚫린 링 형태: 경기장 내부 하얀 바닥 차단)
  const plazaGeo = new THREE.CylinderGeometry(73, 76, 1.8, segments, 1, true);
  const plazaMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.65,
    metalness: 0.05,
    side: THREE.DoubleSide
  });
  const plazaMesh = new THREE.Mesh(plazaGeo, plazaMat);
  plazaMesh.position.y = 0.9;
  plazaMesh.receiveShadow = true;
  domeGroup.add(plazaMesh);

  // 외벽 바깥쪽 상단 링 에이프런 (반지름 67 ~ 76: 내부 코트 영역은 100% 개방)
  const apronGeo = new THREE.RingGeometry(67, 76, segments);
  const apronMesh = new THREE.Mesh(apronGeo, plazaMat);
  apronMesh.rotation.x = -Math.PI / 2;
  apronMesh.position.y = 1.8;
  apronMesh.receiveShadow = true;
  domeGroup.add(apronMesh);

  // 2. 돔 하부 유선형 외벽 (세로 높이 28로 시원하게 증대: 위풍당당한 콜로세움 돔 파사드)
  const lowerWallGeo = new THREE.CylinderGeometry(67, 72, 28, segments, 1, true);
  const whitePanelMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.28,
    metalness: 0.08,
    side: THREE.DoubleSide
  });
  const lowerWall = new THREE.Mesh(lowerWallGeo, whitePanelMat);
  lowerWall.position.y = 15.8;
  lowerWall.castShadow = true;
  lowerWall.receiveShadow = true;
  domeGroup.add(lowerWall);

  // 3. 시그니처 블루 리본 밴드 (높이 6.0) - 닌텐도 스위치 네온 블루
  const ribbonGeo = new THREE.CylinderGeometry(67.8, 68.2, 6.0, segments, 1, true);
  const blueRibbonMat = new THREE.MeshStandardMaterial({
    color: 0x0088ff,
    roughness: 0.22,
    metalness: 0.18,
    side: THREE.DoubleSide
  });
  const ribbon = new THREE.Mesh(ribbonGeo, blueRibbonMat);
  ribbon.position.y = 25.0;
  domeGroup.add(ribbon);

  // 4. 발광 시안 LED 엣지 링 (원경 가시성을 위해 두께 최적화 및 상단 오큘러스 림 추가)
  const ledGeo = new THREE.TorusGeometry(68.0, 0.75, 8, segments);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const ledTop = new THREE.Mesh(ledGeo, ledMat);
  ledTop.name = 'stadium_led_ring';
  ledTop.rotation.x = Math.PI / 2;
  ledTop.position.y = 28.2;
  domeGroup.add(ledTop);

  const ledBot = new THREE.Mesh(ledGeo, ledMat);
  ledBot.name = 'stadium_led_ring';
  ledBot.rotation.x = Math.PI / 2;
  ledBot.position.y = 21.8;
  domeGroup.add(ledBot);

  const ledOculusGeo = new THREE.TorusGeometry(43.8, 0.7, 8, segments);
  const ledOculus = new THREE.Mesh(ledOculusGeo, ledMat);
  ledOculus.name = 'stadium_led_ring';
  ledOculus.rotation.x = Math.PI / 2;
  ledOculus.position.y = 50.6;
  domeGroup.add(ledOculus);

  // 5. 돔 상부 완만한 유선형 지붕 (원형 오큘러스 개구부로 연결, y: 29.8 ~ 50.5)
  const domeTier1Geo = new THREE.CylinderGeometry(60, 67.8, 8.0, segments, 1, true);
  const domeTier1 = new THREE.Mesh(domeTier1Geo, whitePanelMat);
  domeTier1.position.y = 33.8;
  domeTier1.castShadow = true;
  domeTier1.receiveShadow = true;
  domeGroup.add(domeTier1);

  const domeTier2Geo = new THREE.CylinderGeometry(50, 60, 8.0, segments, 1, true);
  const domeTier2 = new THREE.Mesh(domeTier2Geo, whitePanelMat);
  domeTier2.position.y = 41.8;
  domeTier2.castShadow = true;
  domeTier2.receiveShadow = true;
  domeGroup.add(domeTier2);

  const domeTier3Geo = new THREE.CylinderGeometry(43, 50, 4.5, segments, 1, true);
  const domeTier3 = new THREE.Mesh(domeTier3Geo, whitePanelMat);
  domeTier3.position.y = 48.0;
  domeTier3.castShadow = true;
  domeTier3.receiveShadow = true;
  domeGroup.add(domeTier3);

  // 6. 센터코트 스카이라이트 거대 원형 오큘러스 림
  const oculusGeo = new THREE.RingGeometry(41, 43.8, segments);
  const oculusMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.35,
    side: THREE.DoubleSide
  });
  const oculus = new THREE.Mesh(oculusGeo, oculusMat);
  oculus.rotation.x = -Math.PI / 2;
  oculus.position.y = 50.5;
  domeGroup.add(oculus);

  const glassGeo = new THREE.RingGeometry(39, 41, segments);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.5,
    roughness: 0.15,
    metalness: 0.4,
    side: THREE.DoubleSide
  });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.rotation.x = -Math.PI / 2;
  glass.position.y = 50.48;
  domeGroup.add(glass);

  // 7. 돔 외곽 원기둥 수직 건축 기둥 루버
  const colGeo = new THREE.BoxGeometry(1.1, 29.0, 2.5);
  const colMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.45,
    metalness: 0.3
  });

  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2;
    const col = new THREE.Mesh(colGeo, colMat);
    const rad = 70.8;
    col.position.set(Math.cos(angle) * rad, 15.8, Math.sin(angle) * rad);
    col.rotation.y = -angle + Math.PI / 2;
    col.castShadow = true;
    domeGroup.add(col);
  }

  // 8. 4대 메인 출입구 파빌리온
  const gateGeo = new THREE.BoxGeometry(6.0, 12.0, 4.0);
  const gateMat = new THREE.MeshStandardMaterial({ color: 0x0077e6, roughness: 0.4 });
  const gateGlassMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.8 });

  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const gate = new THREE.Group();
    const frame = new THREE.Mesh(gateGeo, gateMat);
    frame.position.y = 6.0;
    const innerGlass = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 10.0), gateGlassMat);
    innerGlass.position.set(0, 5.8, 2.01);

    gate.add(frame);
    gate.add(innerGlass);
    const grad = 71.8;
    gate.position.set(Math.cos(angle) * grad, 0, Math.sin(angle) * grad);
    gate.rotation.y = -angle + Math.PI / 2;
    domeGroup.add(gate);
  }

  stadiumUnit.add(domeGroup);
}

/* =========================================================================
   2. 축제 열기구(Hot Air Balloons) & 펄 메탈릭 축제 풍선 클러스터
========================================================================= */
function createHotAirBalloonTexture(palette) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const stripes = 12;
  const stripeW = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = palette[i % palette.length];
    ctx.fillRect(i * stripeW, 0, stripeW + 1, canvas.height);
  }

  // 수평 골드/화이트 축제 장식 띠 & 지그재그 페스티벌 패턴
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 108, 512, 10);
  ctx.fillRect(0, 146, 512, 10);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, 118, 512, 28);

  // 다이아몬드 축제 문양
  ctx.fillStyle = palette[0];
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x + 16, 121);
    ctx.lineTo(x + 28, 132);
    ctx.lineTo(x + 16, 143);
    ctx.lineTo(x + 4, 132);
    ctx.closePath();
    ctx.fill();
  }

  // 세로 봉제선 음영 (입체감)
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= stripes; i++) {
    ctx.beginPath();
    ctx.moveTo(i * stripeW, 0);
    ctx.lineTo(i * stripeW, canvas.height);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

export function createFloatingBalloonsGroup() {
  const balloonsRoot = new THREE.Group();
  balloonsRoot.name = 'floating_balloons_root';

  const glowTex = createGlowSpriteTexture();
  const balloonItems = [];
  const hotAirBurners = [];

  // ---- A. 대형 축제 열기구 7기 (섬 상공의 압도적인 축제 실루엣) ----
  // LatheGeometry로 실제 열기구 실루엣 제작
  const lathePts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24; // 0 = 하단 목, 1 = 최상단
    let r;
    if (t < 0.25) {
      r = 2.4 + (t / 0.25) * 4.8;
    } else {
      const u = (t - 0.25) / 0.75;
      r = Math.sin(u * Math.PI * 0.88 + 0.35) * 11.2;
    }
    const y = t * 23.0;
    lathePts.push(new THREE.Vector2(Math.max(0.01, r), y));
  }
  const envelopeGeo = new THREE.LatheGeometry(lathePts, 28);
  const basketGeo = new THREE.BoxGeometry(3.8, 3.0, 3.8);
  const basketRimGeo = new THREE.BoxGeometry(4.2, 0.5, 4.2);
  const basketMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.85, metalness: 0.05 });
  const basketRimMat = new THREE.MeshStandardMaterial({ color: 0x5c3818, roughness: 0.75, metalness: 0.1 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd6c3a5, roughness: 0.8 });
  const ropeGeo = new THREE.CylinderGeometry(0.08, 0.08, 5.2, 6);

  const hotAirConfigs = [
    { x: -245, y: 86,  z: 75,   scale: 1.28, palette: ['#e6194b', '#fff8eb', '#ffb703'] },
    { x: -165, y: 114, z: -145, scale: 1.40, palette: ['#0077b6', '#fff8eb', '#ff9f1c'] },
    { x: 225,  y: 96,  z: -60,  scale: 1.32, palette: ['#f75c03', '#ffd166', '#00a896'] },
    { x: 215,  y: 90,  z: 190,  scale: 1.20, palette: ['#7209b7', '#f72585', '#ffbe0b'] },
    { x: 10,   y: 126, z: -190, scale: 1.44, palette: ['#d90429', '#ffb703', '#0077b6'] },
    { x: -95,  y: 104, z: 235,  scale: 1.15, palette: ['#00b894', '#fff8eb', '#e63946'] },
    { x: 115,  y: 122, z: -260, scale: 1.36, palette: ['#fb5607', '#ffbe0b', '#3a86ff'] }
  ];

  hotAirConfigs.forEach((cfg, idx) => {
    const hab = new THREE.Group();
    const envTex = createHotAirBalloonTexture(cfg.palette);
    const envMat = new THREE.MeshPhysicalMaterial({
      map: envTex,
      roughness: 0.36,
      metalness: 0.02,
      clearcoat: 0.25,
      clearcoatRoughness: 0.3,
      emissive: new THREE.Color(0xff9b38),
      emissiveIntensity: 0.04,
      side: THREE.DoubleSide
    });

    const envelope = new THREE.Mesh(envelopeGeo, envMat);
    envelope.castShadow = true;
    envelope.receiveShadow = true;
    hab.add(envelope);

    // 위커 바스켓
    const basket = new THREE.Mesh(basketGeo, basketMat);
    basket.position.y = -4.2;
    basket.castShadow = true;
    hab.add(basket);

    const rim = new THREE.Mesh(basketRimGeo, basketRimMat);
    rim.position.y = -2.6;
    hab.add(rim);

    // 4가닥 로프
    const ropeOffsets = [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]];
    ropeOffsets.forEach(([rx, rz]) => {
      const rope = new THREE.Mesh(ropeGeo, ropeMat);
      rope.position.set(rx, -0.3, rz);
      hab.add(rope);
    });

    // 열기구 내부 버너 불꽃 글로우 (노을/밤에 주황빛으로 따뜻하게 은은히 발광)
    const burnerGlowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffaa33,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const burnerSprite = new THREE.Sprite(burnerGlowMat);
    burnerSprite.position.y = 3.0;
    burnerSprite.scale.set(16, 16, 1);
    hab.add(burnerSprite);

    hab.position.set(cfg.x, cfg.y, cfg.z);
    hab.scale.setScalar(cfg.scale);
    balloonsRoot.add(hab);

    hotAirBurners.push({ envMat, burnerGlowMat, burnerSprite, phase: idx * 1.3 });
    balloonItems.push({
      group: hab,
      baseY: cfg.y,
      amp: 4.5,
      speed: 0.48 + (idx % 3) * 0.1,
      phase: idx * 1.15,
      spin: 0.08 * (idx % 2 === 0 ? 1 : -1)
    });
  });

  // ---- B. 햇살에 반짝이는 클리어코트 축제 풍선 다발 (경기장/광장 주변 상공) ----
  const balloonColors = [
    0xff2a5f, // 크림슨 로즈
    0xffbe0b, // 골든 썬
    0x00c8ff, // 크리스탈 시안
    0x06d6a0, // 에메랄드 민트
    0xff6b35, // 선셋 코랄
    0x9b5de5, // 페스티벌 바이올렛
    0xff4d8d, // 비비드 핑크
    0x65e817  // 라임 그린
  ];

  const balloonSphereGeo = new THREE.SphereGeometry(2.2, 20, 16);
  balloonSphereGeo.scale(1.0, 1.24, 1.0);
  const knotGeo = new THREE.ConeGeometry(0.45, 0.55, 8);
  const stringMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.65
  });

  function createBalloonCluster(colors, baseScale = 1.0) {
    const cluster = new THREE.Group();
    const offsets = [
      { x: 0, y: 1.5, z: 0 },
      { x: -2.4, y: -0.6, z: 1.4 },
      { x: 2.3, y: -0.3, z: -1.2 }
    ];

    colors.forEach((colHex, i) => {
      const single = new THREE.Group();
      const mat = new THREE.MeshPhysicalMaterial({
        color: colHex,
        roughness: 0.14,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        emissive: colHex,
        emissiveIntensity: 0.08
      });
      const body = new THREE.Mesh(balloonSphereGeo, mat);
      body.castShadow = true;
      single.add(body);

      const knot = new THREE.Mesh(knotGeo, mat);
      knot.rotation.x = Math.PI;
      knot.position.y = -2.75;
      single.add(knot);

      const pts = [
        new THREE.Vector3(0, -2.9, 0),
        new THREE.Vector3(-offsets[i].x * 0.45, -6.5, -offsets[i].z * 0.45),
        new THREE.Vector3(-offsets[i].x, -11.0, -offsets[i].z)
      ];
      single.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), stringMat));

      single.position.set(offsets[i].x, offsets[i].y, offsets[i].z);
      cluster.add(single);
    });

    cluster.scale.setScalar(baseScale);
    return cluster;
  }

  const clusterAnchors = [
    { x: -58,  y: 42, z: 42 },
    { x: 56,   y: 46, z: -48 },
    { x: 48,   y: 44, z: 54 },
    { x: -135, y: 66, z: 95 },
    { x: -120, y: 74, z: -98 },
    { x: 145,  y: 72, z: -60 },
    { x: 155,  y: 68, z: 62 },
    { x: -25,  y: 52, z: 165 },
    { x: 25,   y: 56, z: -145 },
    { x: -195, y: 64, z: -42 },
    { x: 88,   y: 66, z: 195 },
    { x: -75,  y: 60, z: -130 }
  ];

  clusterAnchors.forEach((pos, idx) => {
    const cols = [
      balloonColors[idx % balloonColors.length],
      balloonColors[(idx + 2) % balloonColors.length],
      balloonColors[(idx + 5) % balloonColors.length]
    ];
    const cl = createBalloonCluster(cols, 0.9 + (idx % 3) * 0.14);
    cl.position.set(pos.x, pos.y, pos.z);
    balloonsRoot.add(cl);

    balloonItems.push({
      group: cl,
      baseY: pos.y,
      amp: 2.8,
      speed: 0.95 + (idx % 4) * 0.18,
      phase: idx * 0.9,
      spin: 0
    });
  });

  return {
    group: balloonsRoot,
    hotAirBurners,
    update(elapsed) {
      balloonItems.forEach((item) => {
        item.group.position.y = item.baseY + Math.sin(elapsed * item.speed + item.phase) * item.amp;
        item.group.rotation.z = Math.sin(elapsed * (item.speed * 0.72) + item.phase) * 0.08;
        item.group.rotation.x = Math.cos(elapsed * (item.speed * 0.58) + item.phase) * 0.05;
        if (item.spin) item.group.rotation.y += item.spin * 0.004;
      });
      // 열기구 버너의 자연스러운 불꽃 일렁임
      hotAirBurners.forEach((b) => {
        const flicker = 0.82 + 0.18 * Math.sin(elapsed * 5.2 + b.phase);
        if (b._targetEmissive !== undefined) {
          b.envMat.emissiveIntensity = b._targetEmissive * flicker;
          b.burnerGlowMat.opacity = b._targetOpacity * flicker;
        }
      });
    },
    setTimeOfDay(mode) {
      const isNight = mode === 'night';
      const isSunset = mode === 'sunset';
      const targetEmissive = isNight ? 0.65 : isSunset ? 0.32 : 0.04;
      const targetOpacity = isNight ? 0.95 : isSunset ? 0.55 : 0.12;
      hotAirBurners.forEach((b) => {
        b._targetEmissive = targetEmissive;
        b._targetOpacity = targetOpacity;
        b.envMat.emissiveIntensity = targetEmissive;
        b.burnerGlowMat.opacity = targetOpacity;
      });
    }
  };
}

/* =========================================================================
   3. 축제 폭죽 & 공중 햇살 컨페티 시스템 (Fireworks + Day Confetti)
========================================================================= */
export function createFestiveFireworksSystem() {
  const fireworksRoot = new THREE.Group();
  fireworksRoot.name = 'festive_fireworks_root';

  const sparkCanvas = document.createElement('canvas');
  sparkCanvas.width = 64;
  sparkCanvas.height = 64;
  const sCtx = sparkCanvas.getContext('2d');
  const grad = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.22, 'rgba(255, 252, 235, 0.95)');
  grad.addColorStop(0.55, 'rgba(255, 230, 175, 0.42)');
  grad.addColorStop(1.0, 'rgba(255, 220, 160, 0.0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 64, 64);
  const sparkTex = new THREE.CanvasTexture(sparkCanvas);
  sparkTex.colorSpace = THREE.SRGBColorSpace;

  const fireworkColors = [
    new THREE.Color(0xffd700),
    new THREE.Color(0x00f5ff),
    new THREE.Color(0xff1e7a),
    new THREE.Color(0x40ff30),
    new THREE.Color(0xff6b00),
    new THREE.Color(0xc43dff),
    new THREE.Color(0x38bdf8),
    new THREE.Color(0xffffff),
    new THREE.Color(0xfacc15)
  ];

  const BURST_COUNT = 8;
  const PARTICLES_PER_BURST = 95;
  const bursts = [];
  let todIntensity = 0.55; // 낮에는 깔끔하게, 노을/밤에는 화려하게

  for (let b = 0; b < BURST_COUNT; b++) {
    const geo = new THREE.BufferGeometry();
    const posArr = new Float32Array(PARTICLES_PER_BURST * 3);
    const colArr = new Float32Array(PARTICLES_PER_BURST * 3);

    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));

    const mat = new THREE.PointsMaterial({
      size: 7.5,
      map: sparkTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const pointsMesh = new THREE.Points(geo, mat);
    fireworksRoot.add(pointsMesh);

    const velocities = [];
    for (let i = 0; i < PARTICLES_PER_BURST; i++) velocities.push(new THREE.Vector3());

    bursts.push({
      mesh: pointsMesh,
      geo,
      mat,
      posArr,
      colArr,
      velocities,
      center: new THREE.Vector3(),
      life: 0,
      maxLife: 1.9 + Math.random() * 0.5,
      timer: (b / BURST_COUNT) * 1.5,
      active: false
    });
  }

  function triggerBurst(burst) {
    const targetSpots = [
      { x: -165, z: -15 },
      { x: -120, z: 55 },
      { x: 130,  z: -155 },
      { x: 95,   z: -75 },
      { x: 135,  z: 145 },
      { x: 75,   z: 85 },
      { x: 0,    z: -45 },
      { x: -45,  z: 120 }
    ];
    const spot = targetSpots[Math.floor(Math.random() * targetSpots.length)];
    const cx = spot.x + (Math.random() - 0.5) * 65;
    const cy = 128 + Math.random() * 105;
    const cz = spot.z + (Math.random() - 0.5) * 65;
    burst.center.set(cx, cy, cz);

    const primaryColor = fireworkColors[Math.floor(Math.random() * fireworkColors.length)];
    const secondaryColor = fireworkColors[Math.floor(Math.random() * fireworkColors.length)];

    for (let i = 0; i < PARTICLES_PER_BURST; i++) {
      burst.posArr[i * 3] = cx;
      burst.posArr[i * 3 + 1] = cy;
      burst.posArr[i * 3 + 2] = cz;

      const phi = Math.random() * Math.PI * 2;
      const cosTheta = Math.random() * 2 - 1;
      const sinTheta = Math.sqrt(1 - cosTheta * cosTheta);
      const speed = 26 + Math.random() * 26;

      burst.velocities[i].set(
        sinTheta * Math.cos(phi) * speed,
        cosTheta * speed + 9.0,
        sinTheta * Math.sin(phi) * speed
      );

      const sparkColor = primaryColor.clone().lerp(secondaryColor, Math.random());
      burst.colArr[i * 3] = sparkColor.r;
      burst.colArr[i * 3 + 1] = sparkColor.g;
      burst.colArr[i * 3 + 2] = sparkColor.b;
    }

    burst.geo.attributes.position.needsUpdate = true;
    burst.geo.attributes.color.needsUpdate = true;
    burst.life = 0;
    burst.active = true;
    burst.mat.opacity = todIntensity;
  }

  return {
    group: fireworksRoot,
    setTimeOfDay(mode) {
      todIntensity = mode === 'night' ? 1.0 : mode === 'sunset' ? 0.88 : 0.52;
    },
    update(delta) {
      bursts.forEach((b) => {
        if (!b.active) {
          b.timer -= delta;
          if (b.timer <= 0) triggerBurst(b);
        } else {
          b.life += delta;
          const progress = b.life / b.maxLife;
          if (progress >= 1.0) {
            b.active = false;
            b.mat.opacity = 0.0;
            b.timer = 0.18 + Math.random() * 0.55;
          } else {
            const alpha = 1.0 - progress * progress;
            const flicker = 0.86 + Math.sin(b.life * 34) * 0.14;
            b.mat.opacity = Math.max(0, alpha * flicker * todIntensity);
            b.mat.size = (todIntensity > 0.8 ? 8.2 : 6.2) * (1.0 - progress * 0.32);

            for (let i = 0; i < PARTICLES_PER_BURST; i++) {
              b.velocities[i].y -= 9.8 * 1.65 * delta;
              b.velocities[i].x *= 0.975;
              b.velocities[i].z *= 0.975;

              b.posArr[i * 3] += b.velocities[i].x * delta;
              b.posArr[i * 3 + 1] += b.velocities[i].y * delta;
              b.posArr[i * 3 + 2] += b.velocities[i].z * delta;
            }
            b.geo.attributes.position.needsUpdate = true;
          }
        }
      });
    }
  };
}

/* =========================================================================
   4. 바람에 물결치는 리얼 3D 잔디 & 들꽃 풀밭 (버그 수정 + 5,500개 멀티톤 인스턴싱)
========================================================================= */
export function createSwayingGrassSystem(stadiumCenters = [], isRoadCollision = null, getTerrainHeight = null) {
  const group = new THREE.Group();
  group.name = 'swaying_grass_and_flowers';

  const geom = new THREE.BufferGeometry();
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = [];

  const bladeCount = 4;
  for (let b = 0; b < bladeCount; b++) {
    const angle = (b / bladeCount) * Math.PI + (b % 2) * 0.25;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const w = 0.42;
    const h = 1.65 + (b % 2) * 0.45;
    const lean = 0.22;

    // 뿌리쪽은 깊은 숲그늘 그린, 끝쪽은 햇살 머금은 리얼 잔디 그린
    const cRoot = [0.14, 0.34, 0.11];
    const cTip  = [0.46, 0.72, 0.20];

    // 앞면
    positions.push(-w * cos, 0, -w * sin,  w * cos, 0, w * sin,  lean * cos, h, lean * sin);
    normals.push(-sin, 0.45, cos,  -sin, 0.45, cos,  0, 1, 0);
    uvs.push(0, 0,  1, 0,  0.5, 1);
    colors.push(...cRoot, ...cRoot, ...cTip);

    // 뒷면
    positions.push(w * cos, 0, w * sin,  -w * cos, 0, -w * sin,  lean * cos, h, lean * sin);
    normals.push(sin, 0.45, -cos,  sin, 0.45, -cos,  0, 1, 0);
    uvs.push(1, 0,  0, 0,  0.5, 1);
    colors.push(...cRoot, ...cRoot, ...cTip);
  }

  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide
  });

  // 기존 버그(\${shader.vertexShader}) 완벽 수정 + 인스턴스 월드좌표 기반 바람 파동
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    shader.vertexShader = `
      uniform float uTime;
      ${shader.vertexShader}
    `;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float hFactor = max(0.0, transformed.y);
      vec3 instPos = vec3(0.0);
      #ifdef USE_INSTANCING
        instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      #endif
      float wave = sin(uTime * 2.4 + instPos.x * 0.055 + instPos.z * 0.048);
      float gust = cos(uTime * 1.45 + instPos.x * 0.025 - instPos.z * 0.032);
      transformed.x += (wave * 0.28 + gust * 0.14) * hFactor;
      transformed.z += (gust * 0.22) * hFactor;
      `
    );
    grassMat.userData.shader = shader;
  };

  const TOTAL_TUFTS = 5200;
  const instancedMesh = new THREE.InstancedMesh(geom, grassMat, TOTAL_TUFTS);
  instancedMesh.receiveShadow = true;

  // 섬 전역의 자연스럽고 아기자기한 들꽃(Wildflower) 인스턴스 (플라스틱 구슬 느낌 제거, 은은한 보태니컬 디테일)
  const flowerGeo = new THREE.OctahedronGeometry(0.32, 0);
  const flowerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.58,
    metalness: 0.02
  });
  const TOTAL_FLOWERS = 650;
  const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, TOTAL_FLOWERS);
  flowerMesh.receiveShadow = true;

  const flowerPalette = [
    new THREE.Color(0xfffdf2), // 크림 데이지
    new THREE.Color(0xffcf40), // 햇살 들국화
    new THREE.Color(0xff7096), // 코랄 히비스커스
    new THREE.Color(0xff9f50)  // 메리골드
  ];

  const grassTints = [
    new THREE.Color(0x6ec942),
    new THREE.Color(0x52b034),
    new THREE.Color(0x3f962b),
    new THREE.Color(0x7dd44a),
    new THREE.Color(0x35872c)
  ];

  const dummy = new THREE.Object3D();
  let gCount = 0;
  let fCount = 0;

  for (let i = 0; i < TOTAL_TUFTS * 3 && gCount < TOTAL_TUFTS; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 348; // 균일한 면적 분포
    const tx = Math.cos(angle) * r;
    const tz = Math.sin(angle) * r;

    if (r < 36) continue; // 중앙 광장 영역 제외

    let collides = false;
    for (const sc of stadiumCenters) {
      if (Math.hypot(tx - sc.x, tz - sc.z) < sc.radius) {
        collides = true;
        break;
      }
    }
    if (collides) continue;
    if (isRoadCollision && isRoadCollision(tx, tz)) continue;

    const ty = getTerrainHeight ? getTerrainHeight(tx, tz) : 0.0;
    if (ty < -0.1) continue; // 모래사장 아래에는 잔디 미생성

    dummy.position.set(tx, ty - 0.05, tz);
    const scale = 0.85 + Math.random() * 0.95;
    dummy.scale.set(scale, scale * (0.85 + Math.random() * 0.45), scale);
    dummy.rotation.set((Math.random() - 0.5) * 0.1, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.1);
    dummy.updateMatrix();

    instancedMesh.setMatrixAt(gCount, dummy.matrix);
    instancedMesh.setColorAt(gCount, grassTints[gCount % grassTints.length]);
    gCount++;

    // 약 20% 확률로 잔디 곁에 화사한 들꽃 군락 생성
    if (fCount < TOTAL_FLOWERS && i % 4 === 0) {
      dummy.position.set(tx + (Math.random() - 0.5) * 1.4, ty + 0.55, tz + (Math.random() - 0.5) * 1.4);
      const fs = 0.65 + Math.random() * 0.75;
      dummy.scale.set(fs * 1.25, fs * 0.7, fs * 1.25);
      dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
      dummy.updateMatrix();
      flowerMesh.setMatrixAt(fCount, dummy.matrix);
      flowerMesh.setColorAt(fCount, flowerPalette[fCount % flowerPalette.length]);
      fCount++;
    }
  }

  instancedMesh.count = gCount;
  instancedMesh.instanceMatrix.needsUpdate = true;
  if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;

  flowerMesh.count = fCount;
  flowerMesh.instanceMatrix.needsUpdate = true;
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;

  group.add(instancedMesh);
  group.add(flowerMesh);

  return {
    mesh: group,
    update(elapsed) {
      if (grassMat.userData.shader) {
        grassMat.userData.shader.uniforms.uTime.value = elapsed;
      }
    }
  };
}

/* =========================================================================
   5. 지중해 축제 리조트 프로메나드 도로, 중앙 분수 페스티벌 광장,
      만국기 가랜드 아치, 페어리 스트링 라이트 & 축제 부스 시스템
========================================================================= */

// 고해상도 지중해 축제 테라코타 & 스톤 페이버 도로 텍스처 (sRGB 적용)
export function createResortRoadTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // 1. 따뜻한 지중해 리조트 사암(Travertine Stone) 보도 외곽
  ctx.fillStyle = '#e8d8be';
  ctx.fillRect(0, 0, 256, 512);

  // 2. 깊고 선명한 지중해 테라코타-브릭 축제 프로메나드 트랙
  const grad = ctx.createLinearGradient(20, 0, 236, 0);
  grad.addColorStop(0.0, '#b8421b');
  grad.addColorStop(0.15, '#d45524');
  grad.addColorStop(0.5, '#e0632c');
  grad.addColorStop(0.85, '#d45524');
  grad.addColorStop(1.0, '#b8421b');
  ctx.fillStyle = grad;
  ctx.fillRect(22, 0, 212, 512);

  // 3. 사실적인 석재 보도블록(Cobblestone Paver) 타일링 패턴
  const rows = 16;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const cols = 6;
    const colW = 212 / cols;
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = 22 + c * colW + offset;
      const shade = ((r * 7 + c * 13) % 5 - 2) * 5;
      ctx.fillStyle = shade > 0 ? `rgba(255,235,205,${shade * 0.015})` : `rgba(80,25,5,${-shade * 0.016})`;
      ctx.fillRect(Math.max(22, x), y + 1, colW - 2, rowH - 2);
    }
    // 가로 줄눈
    ctx.fillStyle = 'rgba(110, 38, 12, 0.22)';
    ctx.fillRect(22, y, 212, 1.5);
  }

  // 양쪽 스톤 경계 블록 줄눈
  ctx.fillStyle = 'rgba(130, 115, 95, 0.28)';
  for (let y = 0; y < 512; y += 32) {
    ctx.fillRect(0, y, 22, 1.5);
    ctx.fillRect(234, y, 22, 1.5);
  }

  // 4. 양쪽 선명한 화이트 & 골드 축제 라인
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(26, 0, 6, 512);
  ctx.fillRect(224, 0, 6, 512);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(35, 0, 3, 512);
  ctx.fillRect(218, 0, 3, 512);

  // 5. 중앙 점선 (산뜻한 아이보리 화이트)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  for (let y = 10; y < 512; y += 64) {
    ctx.fillRect(124, y, 8, 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

// 중앙 축제 선버스트 모자이크 광장 텍스처
function createFestivalPlazaTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const cx = 512, cy = 512;

  // 따뜻한 리조트 사암(Sandstone) 베이스 (과노출 방지를 위해 깊이 있는 톤)
  ctx.fillStyle = '#e3cea9';
  ctx.fillRect(0, 0, 1024, 1024);

  // 방사형 썬버스트 축제 타일 24분할
  const rays = 24;
  for (let i = 0; i < rays; i++) {
    const a0 = (i / rays) * Math.PI * 2;
    const a1 = ((i + 1) / rays) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 480, a0, a1);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#e6c99a' : '#d6682e';
    ctx.fill();
  }

  // 동심원 모자이크 링
  const rings = [
    { r: 472, w: 18, col: '#f8f2e6' },
    { r: 444, w: 30, col: '#c94c20' },
    { r: 356, w: 14, col: '#f8f2e6' },
    { r: 330, w: 20, col: '#0077b6' },
    { r: 230, w: 14, col: '#f4a226' }
  ];
  rings.forEach((rg) => {
    ctx.strokeStyle = rg.col;
    ctx.lineWidth = rg.w;
    ctx.beginPath();
    ctx.arc(cx, cy, rg.r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 중앙 대리석 원형 바닥
  const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, 224);
  g.addColorStop(0, '#f7efe0');
  g.addColorStop(0.7, '#ead9bc');
  g.addColorStop(1, '#d9be94');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.fill();

  // 석재 타일 줄눈 라인
  ctx.strokeStyle = 'rgba(120, 80, 45, 0.22)';
  ctx.lineWidth = 2;
  for (let r = 120; r <= 480; r += 45) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// 줄무늬 축제 부스/천막 텍스처
function createStripedAwningTexture(colorA, colorB = '#ffffff') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const stripes = 8;
  const sw = 256 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fillRect(i * sw, 0, sw + 1, 128);
  }
  // 하단 스캘럽(물결) 트림 포인트
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, 118, 256, 10);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

export function createResortPathwaysSystem() {
  const pathwaysGroup = new THREE.Group();
  pathwaysGroup.name = 'resort_pathways_system';

  const roadTex = createResortRoadTexture();
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide
  });

  const plazaTex = createFestivalPlazaTexture();
  const plazaMat = new THREE.MeshStandardMaterial({
    map: plazaTex,
    roughness: 0.55,
    metalness: 0.06
  });

  const curbMat = new THREE.MeshStandardMaterial({
    color: 0xf8f4ea,
    roughness: 0.45,
    metalness: 0.06
  });

  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xfcfaf5,
    roughness: 0.28,
    metalness: 0.08
  });

  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xffc300,
    roughness: 0.24,
    metalness: 0.78
  });

  const lampMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1b2a3d,
    roughness: 0.3,
    metalness: 0.85
  });

  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e1,
    emissive: 0xfffae6,
    emissiveIntensity: 0.08,
    roughness: 0.12,
    metalness: 0.05
  });

  // 페어리 스트링 라이트 발광 머티리얼 (밤/노을에 따뜻하게 반짝임)
  const fairyBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffc857,
    emissiveIntensity: 0.15,
    roughness: 0.15
  });

  const glowTex = createGlowSpriteTexture();
  const streetLamps = [];
  const fairyGlowSprites = [];
  const festivalBoothLanterns = [];
  const roadsideTreePositions = [];
  const sampledPathPoints = [];

  /* -------------------------------------------------------------
     1. 중앙 선버스트 축제 광장 & 3단 분수대 랜드마크 (Central Festival Plaza)
  ------------------------------------------------------------- */
  const plazaCylGeo = new THREE.CylinderGeometry(30.5, 31.4, 0.6, 64);
  const plazaMesh = new THREE.Mesh(plazaCylGeo, plazaMat);
  plazaMesh.position.y = 0.22;
  plazaMesh.receiveShadow = true;
  pathwaysGroup.add(plazaMesh);

  // 광장 외곽 3D 석재 연석 링
  const outerCurbTorus = new THREE.Mesh(new THREE.TorusGeometry(30.7, 0.52, 10, 64), curbMat);
  outerCurbTorus.rotation.x = Math.PI / 2;
  outerCurbTorus.position.y = 0.52;
  outerCurbTorus.castShadow = true;
  outerCurbTorus.receiveShadow = true;
  pathwaysGroup.add(outerCurbTorus);

  // 중앙 3단 축제 분수대 (Fountain Monument)
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0.5, 0);

  // 하단 분수 수조 테두리
  const basinWall = new THREE.Mesh(new THREE.CylinderGeometry(11.6, 12.4, 1.8, 36), marbleMat);
  basinWall.position.y = 0.9;
  basinWall.castShadow = true;
  basinWall.receiveShadow = true;
  fountainGroup.add(basinWall);

  const basinRim = new THREE.Mesh(new THREE.TorusGeometry(11.8, 0.55, 10, 36), goldAccentMat);
  basinRim.rotation.x = Math.PI / 2;
  basinRim.position.y = 1.85;
  fountainGroup.add(basinRim);

  // 분수대 반짝이는 에메랄드 물 표면
  const fountainWaterMat = new THREE.MeshPhysicalMaterial({
    color: 0x00d9ff,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    emissive: 0x0096c7,
    emissiveIntensity: 0.06
  });
  const basinWater = new THREE.Mesh(new THREE.CircleGeometry(11.1, 36), fountainWaterMat);
  basinWater.rotation.x = -Math.PI / 2;
  basinWater.position.y = 1.65;
  fountainGroup.add(basinWater);

  // 2단·3단 중앙 석재 기둥 & 골드 스피어
  const tier1Ped = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.6, 4.2, 20), marbleMat);
  tier1Ped.position.y = 3.2;
  tier1Ped.castShadow = true;
  fountainGroup.add(tier1Ped);

  const tier1Bowl = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 3.2, 1.3, 28), marbleMat);
  tier1Bowl.position.y = 5.4;
  tier1Bowl.castShadow = true;
  fountainGroup.add(tier1Bowl);

  const tier1Water = new THREE.Mesh(new THREE.CircleGeometry(5.8, 28), fountainWaterMat);
  tier1Water.rotation.x = -Math.PI / 2;
  tier1Water.position.y = 6.08;
  fountainGroup.add(tier1Water);

  const tier2Ped = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.0, 3.8, 16), marbleMat);
  tier2Ped.position.y = 7.6;
  tier2Ped.castShadow = true;
  fountainGroup.add(tier2Ped);

  const tier2Bowl = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 1.7, 1.0, 24), marbleMat);
  tier2Bowl.position.y = 9.5;
  tier2Bowl.castShadow = true;
  fountainGroup.add(tier2Bowl);

  // 최상단 축제 골든 트로피 스피어
  const crownOrb = new THREE.Mesh(new THREE.SphereGeometry(1.35, 18, 14), goldAccentMat);
  crownOrb.position.y = 11.4;
  crownOrb.castShadow = true;
  fountainGroup.add(crownOrb);

  // 분수대 중앙 수중 조명 & 글로우 (노을/밤에 영롱한 시안/골드 빛)
  const fountainLight = new THREE.PointLight(0x38e8ff, 0.0, 65, 1.3);
  fountainLight.position.set(0, 8.5, 0);
  fountainGroup.add(fountainLight);

  const fountainGlowMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const fountainGlow = new THREE.Sprite(fountainGlowMat);
  fountainGlow.position.set(0, 7.5, 0);
  fountainGlow.scale.set(28, 28, 1);
  fountainGroup.add(fountainGlow);

  // 분수 물줄기 애니메이션 파티클
  const FOUNTAIN_DROPS = 110;
  const fPos = new Float32Array(FOUNTAIN_DROPS * 3);
  const fSeeds = [];
  for (let i = 0; i < FOUNTAIN_DROPS; i++) {
    fSeeds.push({
      ring: i < 45 ? 0 : 1,
      angle: Math.random() * Math.PI * 2,
      phase: Math.random()
    });
  }
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const fMat = new THREE.PointsMaterial({
    color: 0xe6fbff,
    size: 1.65,
    map: glowTex,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const fountainParticles = new THREE.Points(fGeo, fMat);
  fountainGroup.add(fountainParticles);
  pathwaysGroup.add(fountainGroup);

  // 광장 주변 화려한 꽃화단(Planter) 6개 + 축제 스트라이프 부스 4채 (도로 출입구 피해서 배치)
  const boothSpecs = [
    { angle: Math.PI * 0.65,  color: '#ff3b5c' }, // 남서쪽 코랄 레드 부스
    { angle: -Math.PI * 0.65, color: '#00b4d8' }, // 북서쪽 터콰이즈 부스
    { angle: Math.PI * 0.0,   color: '#ff9f1c' }, // 동쪽 선셋 오렌지 부스
    { angle: Math.PI * 0.92,  color: '#9b5de5' }  // 서북/서남쪽 제외 -> 남쪽 보라 부스
  ];
  // 도로 출입구(서 PI, 북동 -0.9, 남동 +0.9)를 피한 6곳의 풍성한 축제 마켓 부스 링
  const safeBoothConfigs = [
    { angle: 0.0,   color: '#e6244c', dist: 39.5 },
    { angle: 1.62,  color: '#0096c7', dist: 39.5 },
    { angle: 2.38,  color: '#f77f00', dist: 39.5 },
    { angle: -1.62, color: '#00b894', dist: 39.5 },
    { angle: -2.38, color: '#9b5de5', dist: 39.5 },
    { angle: 0.36,  color: '#ffb703', dist: 45.0 }
  ];

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.78 });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.5 });

  function createFestivalBooth(stripeHex) {
    const booth = new THREE.Group();
    const roofTex = createStripedAwningTexture(stripeHex, '#ffffff');
    const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.48, side: THREE.DoubleSide });

    // 카운터 베이스
    const base = new THREE.Mesh(new THREE.BoxGeometry(8.6, 2.8, 5.2), counterMat);
    base.position.y = 1.4;
    base.castShadow = true;
    base.receiveShadow = true;
    booth.add(base);

    // 컬러 포인트 앞면 띠
    const trimMat = new THREE.MeshStandardMaterial({ color: stripeHex, roughness: 0.4 });
    const trim = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.7, 5.4), trimMat);
    trim.position.y = 2.65;
    booth.add(trim);

    // 4개 원목 기둥
    const postGeo = new THREE.CylinderGeometry(0.18, 0.2, 6.2, 8);
    [[-3.9, -2.2], [3.9, -2.2], [-3.9, 2.2], [3.9, 2.2]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(px, 3.1, pz);
      post.castShadow = true;
      booth.add(post);
    });

    // 피라미드형 줄무늬 페스티벌 천막 지붕 + 골드 피니얼
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.6, 3.6, 4), roofMat);
    roof.position.y = 7.7;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.15, 1.0, 0.82);
    roof.castShadow = true;
    roof.receiveShadow = true;
    booth.add(roof);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), goldAccentMat);
    finial.position.y = 9.6;
    booth.add(finial);

    // 부스 내부 따뜻한 등불 (노을/밤에 발광)
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), fairyBulbMat);
    lantern.position.set(0, 5.4, 0);
    booth.add(lantern);

    const lGlowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffcf70,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const lGlow = new THREE.Sprite(lGlowMat);
    lGlow.position.set(0, 5.2, 0);
    lGlow.scale.set(11, 11, 1);
    booth.add(lGlow);
    festivalBoothLanterns.push({ glowMat: lGlowMat, sprite: lGlow });

    return booth;
  }

  safeBoothConfigs.forEach((cfg) => {
    if (cfg.skip) return;
    const b = createFestivalBooth(cfg.color);
    const bx = Math.cos(cfg.angle) * cfg.dist;
    const bz = Math.sin(cfg.angle) * cfg.dist;
    b.position.set(bx, 0, bz);
    b.lookAt(0, 0, 0);
    pathwaysGroup.add(b);
  });

  // 광장 주변 장식용 야자수 포인트 (도로 출입구와 겹치지 않게 6그루)
  const plazaTreeAngles = [0.42, -0.42, 1.52, -1.52, 2.52, -2.52];
  plazaTreeAngles.forEach((ang) => {
    roadsideTreePositions.push(new THREE.Vector3(Math.cos(ang) * 35.5, 0, Math.sin(ang) * 35.5));
  });

  /* -------------------------------------------------------------
     2. 고급 페스티벌 리조트 가로등 (깃발 배너 + 꽃바구니 + 글로우 랜턴)
  ------------------------------------------------------------- */
  const poleGeo = new THREE.CylinderGeometry(0.16, 0.28, 7.6, 10);
  const baseGeo = new THREE.CylinderGeometry(0.48, 0.68, 0.65, 12);
  const armGeo = new THREE.BoxGeometry(0.16, 0.16, 1.6);
  const hoodGeo = new THREE.ConeGeometry(0.85, 0.45, 12);
  const bulbGeo = new THREE.SphereGeometry(0.42, 12, 12);
  const bannerGeo = new THREE.PlaneGeometry(1.15, 2.7);
  const bannerColors = [0xff3b5c, 0x00b4d8, 0xffbe0b, 0x06d6a0, 0xff6b35, 0x9b5de5];
  const bannerMats = bannerColors.map((c) => new THREE.MeshStandardMaterial({
    color: c,
    roughness: 0.45,
    side: THREE.DoubleSide
  }));

  function addStreetLamp(x, z, rotY = 0, hasLight = false, bannerIdx = 0) {
    const lamp = new THREE.Group();
    lamp.position.set(x, 0, z);
    lamp.rotation.y = rotY;

    const base = new THREE.Mesh(baseGeo, lampMetalMat);
    base.position.y = 0.32;
    base.castShadow = true;
    lamp.add(base);

    const goldRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 8, 14), goldAccentMat);
    goldRing.rotation.x = Math.PI / 2;
    goldRing.position.y = 0.7;
    lamp.add(goldRing);

    const pole = new THREE.Mesh(poleGeo, lampMetalMat);
    pole.position.y = 4.1;
    pole.castShadow = true;
    lamp.add(pole);

    // 세로 축제 깃발 배너 (가로등 기둥 옆에 부착)
    const bMat = bannerMats[bannerIdx % bannerMats.length];
    const banner = new THREE.Mesh(bannerGeo, bMat);
    banner.position.set(0, 5.1, -0.78);
    banner.rotation.y = Math.PI / 2;
    banner.castShadow = true;
    lamp.add(banner);

    const barGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6);
    const barTop = new THREE.Mesh(barGeo, goldAccentMat);
    barTop.rotation.x = Math.PI / 2;
    barTop.position.set(0, 6.48, -0.72);
    lamp.add(barTop);

    // 상단 램프 암 & 갓 & 발광 전구
    const arm = new THREE.Mesh(armGeo, lampMetalMat);
    arm.position.set(0, 7.6, 0.75);
    lamp.add(arm);

    const hood = new THREE.Mesh(hoodGeo, lampMetalMat);
    hood.position.set(0, 7.38, 1.48);
    lamp.add(hood);

    const bulb = new THREE.Mesh(bulbGeo, lampBulbMat);
    bulb.position.set(0, 7.0, 1.48);
    lamp.add(bulb);

    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffe680,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const glowSprite = new THREE.Sprite(glowMat);
    glowSprite.position.set(0, 7.0, 1.48);
    glowSprite.scale.set(12.0, 12.0, 1.0);
    lamp.add(glowSprite);

    let light = null;
    if (hasLight) {
      light = new THREE.PointLight(0xffd27a, 0.0, 52, 1.3);
      light.position.set(0, 6.9, 1.48);
      lamp.add(light);
    }

    pathwaysGroup.add(lamp);

    streetLamps.push({
      group: lamp,
      sprite: glowSprite,
      glowMat,
      light,
      topPos: new THREE.Vector3(x, 7.55, z)
    });
  }

  // 광장 둘레 6방향 장식 가로등 + 중앙 분수 상공으로 방사형 축제 만국기 가랜드 연결!
  const plazaLampTops = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.35;
    const lx = Math.cos(ang) * 31.4;
    const lz = Math.sin(ang) * 31.4;
    addStreetLamp(lx, lz, ang + Math.PI, i % 2 === 0, i);
    plazaLampTops.push(new THREE.Vector3(lx, 7.6, lz));
  }

  /* -------------------------------------------------------------
     3. 도로 위 & 광장 방사형 만국기 가랜드 & 페어리 스트링 라이트 생성기
  ------------------------------------------------------------- */
  const pennantColors = [0xe6194b, 0xffbe0b, 0x00a8e8, 0x06d6a0, 0xf75c03, 0x9b5de5, 0xfff8eb];
  const pennantGeo = new THREE.BufferGeometry();
  pennantGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.88, 0, 0,
     0.88, 0, 0,
     0.0, -2.2, 0
  ], 3));
  pennantGeo.computeVertexNormals();
  const pennantMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.04,
    side: THREE.DoubleSide
  });

  const allPennantTransforms = [];
  const allFairyTransforms = [];
  const cableMat = new THREE.LineBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.8 });

  function addRoadGarlandSpan(pA, pB, sag = 2.0, count = 11) {
    const curvePts = [];
    const steps = 16;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const p = new THREE.Vector3().lerpVectors(pA, pB, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      curvePts.push(p);
    }
    const lineGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
    pathwaysGroup.add(new THREE.Line(lineGeo, cableMat));

    const spanDir = new THREE.Vector3().subVectors(pB, pA);
    const yaw = Math.atan2(spanDir.x, spanDir.z) + Math.PI / 2;

    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const p = new THREE.Vector3().lerpVectors(pA, pB, t);
      p.y -= Math.sin(t * Math.PI) * sag;
      allPennantTransforms.push({ pos: p, yaw, colorIdx: (i + allPennantTransforms.length) % pennantColors.length });
      if (i % 2 === 1) {
        allFairyTransforms.push(p.clone().add(new THREE.Vector3(0, -0.25, 0)));
      }
    }
  }

  // 중앙 광장 둘레 6개 가로등 <-> 분수 상단 & 인접 가로등 간 방사형/원형 축제 만국기!
  const fountainPeak = new THREE.Vector3(0, 12.2, 0);
  for (let i = 0; i < plazaLampTops.length; i++) {
    const pA = plazaLampTops[i];
    const pB = plazaLampTops[(i + 1) % plazaLampTops.length];
    addRoadGarlandSpan(pA, pB, 2.2, 12);
    addRoadGarlandSpan(pA, fountainPeak, 1.8, 10);
  }

  // 3대 경기장 입구 환영 축제 아치 (Grand Festival Archways)
  function addFestivalWelcomeArch(x, z, rotY, accentHex) {
    const arch = new THREE.Group();
    arch.position.set(x, 0, z);
    arch.rotation.y = rotY;

    const pillarGeo = new THREE.CylinderGeometry(0.65, 0.85, 11.5, 12);
    const leftP = new THREE.Mesh(pillarGeo, marbleMat);
    leftP.position.set(-8.6, 5.75, 0);
    leftP.castShadow = true;
    arch.add(leftP);

    const rightP = new THREE.Mesh(pillarGeo, marbleMat);
    rightP.position.set(8.6, 5.75, 0);
    rightP.castShadow = true;
    arch.add(rightP);

    // 반원형 상부 리조트 아치 빔
    const arcGeo = new THREE.TorusGeometry(8.6, 0.72, 12, 32, Math.PI);
    const arcMesh = new THREE.Mesh(arcGeo, marbleMat);
    arcMesh.position.y = 11.2;
    arcMesh.castShadow = true;
    arch.add(arcMesh);

    const accentMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.3
    });
    const arcStrip = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.34, 10, 32, Math.PI), accentMat);
    arcStrip.position.set(0, 11.2, 0.55);
    arch.add(arcStrip);

    const arcStripBack = arcStrip.clone();
    arcStripBack.position.z = -0.55;
    arch.add(arcStripBack);

    // 상단 골드 스타 피니얼
    const crownStar = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), goldAccentMat);
    crownStar.position.y = 20.8;
    crownStar.castShadow = true;
    arch.add(crownStar);

    // 아치 하단 장식 전구
    for (let k = 1; k <= 7; k++) {
      const ang = (k / 8) * Math.PI;
      const gx = Math.cos(ang) * 7.8;
      const gy = 11.2 + Math.sin(ang) * 7.8;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), fairyBulbMat);
      bulb.position.set(gx, gy, 0);
      arch.add(bulb);
    }

    pathwaysGroup.add(arch);
  }

  /* -------------------------------------------------------------
     4. 입체 연석이 포함된 부드러운 곡선 리조트 프로메나드 도로 생성기
  ------------------------------------------------------------- */
  function buildRibbonMesh(rawPoints, width = 14.0) {
    const points3D = rawPoints.map((p) => new THREE.Vector3(p.x, 0, p.z));
    const curve = new THREE.CatmullRomCurve3(points3D);
    const length = curve.getLength();
    const segments = Math.max(20, Math.floor(length / 2.4));

    const positions = [];
    const uvs = [];
    const indices = [];

    const curbPositions = [];
    const curbUvs = [];
    const curbIndices = [];

    const routeSampled = [];

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const pt = curve.getPoint(t);
      const tangent = curve.getTangent(t).normalize();
      const norm = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

      routeSampled.push({ pt, norm, tangent });
      sampledPathPoints.push(pt);

      const halfW = width * 0.5;
      const leftX = pt.x + norm.x * halfW;
      const leftZ = pt.z + norm.z * halfW;
      const rightX = pt.x - norm.x * halfW;
      const rightZ = pt.z - norm.z * halfW;

      const y = 0.28;
      positions.push(leftX, y, leftZ);
      positions.push(rightX, y, rightZ);

      const v = (t * length) / 20.0;
      uvs.push(0, v, 1, v);

      // 3D 입체 스톤 연석 (상단면 + 바깥측면)
      const curbY = 0.54;
      const curbW = 1.05;
      const outLX = leftX + norm.x * curbW;
      const outLZ = leftZ + norm.z * curbW;
      curbPositions.push(outLX, 0.0, outLZ,  outLX, curbY, outLZ,  leftX, curbY, leftZ);
      curbUvs.push(0, v, 0.5, v, 1, v);

      const outRX = rightX - norm.x * curbW;
      const outRZ = rightZ - norm.z * curbW;
      curbPositions.push(rightX, curbY, rightZ,  outRX, curbY, outRZ,  outRX, 0.0, outRZ);
      curbUvs.push(0, v, 0.5, v, 1, v);
    }

    for (let i = 0; i < segments; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, c, b,  b, c, d);

      // Left curb (2 strips)
      const l0 = i * 6, l1 = l0 + 1, l2 = l0 + 2;
      const ln0 = (i + 1) * 6, ln1 = ln0 + 1, ln2 = ln0 + 2;
      curbIndices.push(l0, ln0, l1,  l1, ln0, ln1);
      curbIndices.push(l1, ln1, l2,  l2, ln1, ln2);

      // Right curb (2 strips)
      const r0 = i * 6 + 3, r1 = r0 + 1, r2 = r0 + 2;
      const rn0 = (i + 1) * 6 + 3, rn1 = rn0 + 1, rn2 = rn0 + 2;
      curbIndices.push(r0, rn0, r1,  r1, rn0, rn1);
      curbIndices.push(r1, rn1, r2,  r2, rn1, rn2);
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    roadGeo.setIndex(indices);
    roadGeo.computeVertexNormals();

    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    pathwaysGroup.add(roadMesh);

    const curbGeo = new THREE.BufferGeometry();
    curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPositions, 3));
    curbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(curbUvs, 2));
    curbGeo.setIndex(curbIndices);
    curbGeo.computeVertexNormals();

    const curbMesh = new THREE.Mesh(curbGeo, curbMat);
    curbMesh.castShadow = true;
    curbMesh.receiveShadow = true;
    pathwaysGroup.add(curbMesh);

    return { routeSampled, length, curve };
  }

  const routesData = [
    // 1) 센터 광장 ➔ 테니스 경기장 진입로
    { pts: [{ x: -29, z: 0 }, { x: -56, z: 0 }, { x: -84, z: 0 }], archAccent: 0x00c8ff },
    // 2) 센터 광장 ➔ 볼링 경기장 진입로
    { pts: [{ x: 18, z: -22 }, { x: 46, z: -56 }, { x: 76, z: -96 }], archAccent: 0xff9f1c },
    // 3) 센터 광장 ➔ 검술 경기장 진입로
    { pts: [{ x: 18, z: 22 }, { x: 46, z: 56 }, { x: 76, z: 96 }], archAccent: 0xff2a5f },
    // 4) 볼링 ➔ 검술 동쪽 해안 직통 대로
    { pts: [{ x: 130, z: -74 }, { x: 146, z: -36 }, { x: 154, z: 0 }, { x: 146, z: 36 }, { x: 130, z: 74 }], archAccent: null },
    // 5) 테니스 ➔ 볼링 북쪽 해안선 곡선 대로
    { pts: [{ x: -105, z: -55 }, { x: -75, z: -105 }, { x: -20, z: -145 }, { x: 20, z: -158 }, { x: 54, z: -150 }], archAccent: null },
    // 6) 테니스 ➔ 검술 남쪽 해안선 곡선 대로
    { pts: [{ x: -105, z: 55 }, { x: -75, z: 105 }, { x: -20, z: 145 }, { x: 20, z: 158 }, { x: 54, z: 150 }], archAccent: null }
  ];

  const routeCurves = [];

  routesData.forEach((route, rIdx) => {
    const { routeSampled, curve, length } = buildRibbonMesh(route.pts, 14.0);
    routeCurves.push({ curve, length });

    // 3대 메인 진입로 중간 지점에 축제 웰컴 아치 배치
    if (route.archAccent && routeSampled.length > 6) {
      const mid = routeSampled[Math.floor(routeSampled.length * 0.56)];
      const archRot = Math.atan2(mid.tangent.x, mid.tangent.z);
      addFestivalWelcomeArch(mid.pt.x, mid.pt.z, archRot, route.archAccent);
    }

    const lampSpacing = 26.0;
    const treeSpacing = 28.0;
    let lastLampDist = 8.0;
    let lastTreeDist = 10.0;
    let accumDist = 0;

    for (let i = 0; i < routeSampled.length; i++) {
      if (i > 0) accumDist += routeSampled[i].pt.distanceTo(routeSampled[i - 1].pt);
      const item = routeSampled[i];
      const halfW = 7.2;

      // 양쪽 대칭 페스티벌 가로등 + 도로를 가로지르는 만국기/스트링 라이트 가랜드!
      if (accumDist - lastLampDist >= lampSpacing) {
        lastLampDist = accumDist;
        const leftX = item.pt.x + item.norm.x * (halfW + 1.5);
        const leftZ = item.pt.z + item.norm.z * (halfW + 1.5);
        const rightX = item.pt.x - item.norm.x * (halfW + 1.5);
        const rightZ = item.pt.z - item.norm.z * (halfW + 1.5);

        const rotL = Math.atan2(-item.norm.x, -item.norm.z);
        const rotR = Math.atan2(item.norm.x, item.norm.z);

        const pairIdx = Math.floor(accumDist / lampSpacing) + rIdx;
        addStreetLamp(leftX, leftZ, rotL, pairIdx % 2 === 0, pairIdx);
        addStreetLamp(rightX, rightZ, rotR, pairIdx % 2 === 1, pairIdx + 2);

        // 가로등 꼭대기 사이를 잇는 축제 만국기 & 전구 줄
        addRoadGarlandSpan(
          new THREE.Vector3(leftX, 7.55, leftZ),
          new THREE.Vector3(rightX, 7.55, rightZ),
          1.75,
          10
        );
      }

      if (accumDist - lastTreeDist >= treeSpacing) {
        lastTreeDist = accumDist;
        roadsideTreePositions.push(new THREE.Vector3(
          item.pt.x + item.norm.x * (halfW + 5.2 + Math.random() * 2.0),
          0,
          item.pt.z + item.norm.z * (halfW + 5.2 + Math.random() * 2.0)
        ));
        roadsideTreePositions.push(new THREE.Vector3(
          item.pt.x - item.norm.x * (halfW + 5.2 + Math.random() * 2.0),
          0,
          item.pt.z - item.norm.z * (halfW + 5.2 + Math.random() * 2.0)
        ));
      }
    }
  });

  // 만국기 삼각 깃발 일괄 InstancedMesh 렌더링 (초고속 고프레임)
  const pennantInst = new THREE.InstancedMesh(pennantGeo, pennantMat, allPennantTransforms.length);
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  allPennantTransforms.forEach((item, idx) => {
    dummy.position.copy(item.pos);
    dummy.rotation.set(0.08, item.yaw, 0);
    dummy.scale.setScalar(1.0);
    dummy.updateMatrix();
    pennantInst.setMatrixAt(idx, dummy.matrix);
    pennantInst.setColorAt(idx, tmpColor.setHex(pennantColors[item.colorIdx]));
  });
  pennantInst.instanceMatrix.needsUpdate = true;
  if (pennantInst.instanceColor) pennantInst.instanceColor.needsUpdate = true;
  pathwaysGroup.add(pennantInst);

  // 페어리 스트링 라이트 전구 일괄 InstancedMesh
  const fairyGeo = new THREE.SphereGeometry(0.24, 6, 6);
  const fairyInst = new THREE.InstancedMesh(fairyGeo, fairyBulbMat, allFairyTransforms.length);
  allFairyTransforms.forEach((pos, idx) => {
    dummy.position.copy(pos);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1.0);
    dummy.updateMatrix();
    fairyInst.setMatrixAt(idx, dummy.matrix);

    // 일부 전구에 은은한 야간 블룸 스프라이트 추가
    if (idx % 3 === 0) {
      const fGlowMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffd573,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const sp = new THREE.Sprite(fGlowMat);
      sp.position.copy(pos);
      sp.scale.set(4.5, 4.5, 1);
      pathwaysGroup.add(sp);
      fairyGlowSprites.push({ glowMat: fGlowMat, sprite: sp });
    }
  });
  fairyInst.instanceMatrix.needsUpdate = true;
  pathwaysGroup.add(fairyInst);

  function isPointOnRoad(x, z, margin = 6.5) {
    if (Math.hypot(x, z) < 35.0 + margin) return true;
    const threshold = 7.5 + margin;
    const threshSq = threshold * threshold;
    for (let i = 0; i < sampledPathPoints.length; i++) {
      const p = sampledPathPoints[i];
      const dx = x - p.x;
      const dz = z - p.z;
      if (dx * dx + dz * dz < threshSq) return true;
    }
    return false;
  }

  return {
    group: pathwaysGroup,
    streetLamps,
    lampBulbMaterial: lampBulbMat,
    fairyBulbMaterial: fairyBulbMat,
    fairyGlowSprites,
    festivalBoothLanterns,
    fountainLight,
    fountainGlowMat,
    fountainWaterMat,
    roadsideTreePositions,
    routeCurves,
    isPointOnRoad,
    update(elapsed) {
      // 분수대 물줄기 포물선 애니메이션
      for (let i = 0; i < FOUNTAIN_DROPS; i++) {
        const s = fSeeds[i];
        const cycle = (elapsed * 0.85 + s.phase) % 1.0;
        if (s.ring === 0) {
          // 상단 중앙 물줄기
          const r = cycle * 4.8;
          const y = 10.6 + Math.sin(cycle * Math.PI) * 5.2 - cycle * 4.6;
          fPos[i * 3] = Math.cos(s.angle) * r;
          fPos[i * 3 + 1] = y;
          fPos[i * 3 + 2] = Math.sin(s.angle) * r;
        } else {
          // 외곽 12방향 아치 물줄기
          const r = 9.2 - cycle * 4.2;
          const y = 1.9 + Math.sin(cycle * Math.PI) * 5.8;
          fPos[i * 3] = Math.cos(s.angle) * r;
          fPos[i * 3 + 1] = y;
          fPos[i * 3 + 2] = Math.sin(s.angle) * r;
        }
      }
      fGeo.attributes.position.needsUpdate = true;
    }
  };
}

/* =========================================================================
   6. 축제 섬 랜드마크 & 해안 리조트 데코레이션
      - 대관람차(Ferris Wheel), 페스티벌 음악 스테이지 천막, 해안 등대,
        우드 마리나 부두, 비치 파라솔, 자연 해안 바위 절벽
========================================================================= */
export function createFestivalIslandDecorations(getTerrainHeight = null) {
  const group = new THREE.Group();
  group.name = 'festival_island_decorations';

  const glowTex = createGlowSpriteTexture();
  const animatedRefs = {
    ferrisWheelRotor: null,
    ferrisCabins: [],
    ferrisRimMat: null,
    ferrisLight: null,
    lighthouseBeaconGroup: null,
    lighthouseGlowMat: null,
    stageLight: null,
    stageAccentMat: null,
    lanternMats: []
  };

  const whiteSteelMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.25, metalness: 0.45 });
  const royalBlueSteelMat = new THREE.MeshStandardMaterial({ color: 0x0d5bd9, roughness: 0.28, metalness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.22, metalness: 0.82 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a4924, roughness: 0.78, metalness: 0.04 });

  // -------------------------------------------------------------
  // A. 남서쪽 축제 파크 대관람차 (Grand Festival Ferris Wheel) at (-105, 0, 208)
  // -------------------------------------------------------------
  const ferrisGroup = new THREE.Group();
  ferrisGroup.position.set(-105, getTerrainHeight ? getTerrainHeight(-105, 208) : 0, 208);
  ferrisGroup.rotation.y = 0.48; // 오프닝 카메라와 중앙을 향해 멋지게 사선 배치

  // 원형 광장 베이스 + 레드/골드 포인트 테두리
  const fwBase = new THREE.Mesh(
    new THREE.CylinderGeometry(16, 17.5, 1.4, 32),
    new THREE.MeshStandardMaterial({ color: 0xe6d3b3, roughness: 0.55 })
  );
  fwBase.position.y = 0.7;
  fwBase.receiveShadow = true;
  ferrisGroup.add(fwBase);

  const fwRim = new THREE.Mesh(new THREE.TorusGeometry(16.2, 0.5, 10, 36), royalBlueSteelMat);
  fwRim.rotation.x = Math.PI / 2;
  fwRim.position.y = 1.4;
  ferrisGroup.add(fwRim);

  // A-프레임 지지대 4개 (로얄 블루 스틸로 선명한 대비)
  const legGeo = new THREE.CylinderGeometry(0.7, 1.05, 34, 10);
  const legConfigs = [
    { x: -7.5, z: -4.2, rz: -0.22, rx: 0.1 },
    { x:  7.5, z: -4.2, rz:  0.22, rx: 0.1 },
    { x: -7.5, z:  4.2, rz: -0.22, rx: -0.1 },
    { x:  7.5, z:  4.2, rz:  0.22, rx: -0.1 }
  ];
  legConfigs.forEach((lc) => {
    const leg = new THREE.Mesh(legGeo, royalBlueSteelMat);
    leg.position.set(lc.x, 16.5, lc.z);
    leg.rotation.set(lc.rx, 0, lc.rz);
    leg.castShadow = true;
    ferrisGroup.add(leg);
  });

  // 회전 휠 로터
  const rotor = new THREE.Group();
  rotor.position.set(0, 31.0, 0);

  const wheelR = 23.0;
  const ferrisRimMat = new THREE.MeshStandardMaterial({
    color: 0xffb703,
    emissive: 0xff8800,
    emissiveIntensity: 0.18,
    roughness: 0.22,
    metalness: 0.65
  });
  animatedRefs.ferrisRimMat = ferrisRimMat;

  [-2.6, 2.6].forEach((zOff) => {
    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(wheelR, 0.62, 10, 48), royalBlueSteelMat);
    outerRim.position.z = zOff;
    outerRim.castShadow = true;
    rotor.add(outerRim);

    const neonRim = new THREE.Mesh(new THREE.TorusGeometry(wheelR - 2.6, 0.42, 8, 48), ferrisRimMat);
    neonRim.position.z = zOff;
    rotor.add(neonRim);
  });

  // 중앙 허브
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 7.2, 20), goldMat);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  // 14개 스포크 + 선명한 보석톤 곤돌라 캐빈
  const cabinColors = [0xe6194b, 0x0096c7, 0xffb703, 0x00b894, 0xf75c03, 0x7209b7, 0xff3b78];
  const spokeGeo = new THREE.CylinderGeometry(0.22, 0.22, wheelR * 2, 6);
  const cabinBodyGeo = new THREE.SphereGeometry(2.35, 14, 12);
  const cabinCapGeo = new THREE.ConeGeometry(2.5, 1.6, 12);

  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2;
    if (i < 7) {
      [-2.4, 2.4].forEach((zOff) => {
        const spoke = new THREE.Mesh(spokeGeo, whiteSteelMat);
        spoke.rotation.z = ang;
        spoke.position.z = zOff;
        rotor.add(spoke);
      });
    }

    const cabinPivot = new THREE.Group();
    cabinPivot.position.set(Math.cos(ang) * wheelR, Math.sin(ang) * wheelR, 0);

    const cCol = cabinColors[i % cabinColors.length];
    const cMat = new THREE.MeshPhysicalMaterial({
      color: cCol,
      roughness: 0.22,
      metalness: 0.12,
      clearcoat: 0.85,
      emissive: cCol,
      emissiveIntensity: 0.12
    });
    const cab = new THREE.Mesh(cabinBodyGeo, cMat);
    cab.position.y = -2.2;
    cab.scale.set(1.0, 1.05, 1.15);
    cab.castShadow = true;
    cabinPivot.add(cab);

    const cap = new THREE.Mesh(cabinCapGeo, whiteSteelMat);
    cap.position.y = -0.2;
    cabinPivot.add(cap);

    rotor.add(cabinPivot);
    animatedRefs.ferrisCabins.push(cabinPivot);
  }

  const ferrisLight = new THREE.PointLight(0xffb703, 0.0, 110, 1.3);
  ferrisLight.position.set(0, 31, 6);
  ferrisGroup.add(ferrisLight);
  animatedRefs.ferrisLight = ferrisLight;

  ferrisGroup.add(rotor);
  animatedRefs.ferrisWheelRotor = rotor;
  group.add(ferrisGroup);

  // -------------------------------------------------------------
  // B. 남쪽 중앙 페스티벌 서커스 파빌리온 / 뮤직 스테이지 (-6, 0, 202)
  // -------------------------------------------------------------
  const stageGroup = new THREE.Group();
  stageGroup.position.set(-6, getTerrainHeight ? getTerrainHeight(-6, 202) : 0, 202);
  stageGroup.rotation.y = 0.15;

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(16, 17, 1.5, 32), woodMat);
  deck.position.y = 0.75;
  deck.receiveShadow = true;
  stageGroup.add(deck);

  const tentTex = createStripedAwningTexture('#ff2a5f', '#ffffff');
  tentTex.repeat.set(3, 1);
  const tentRoofMat = new THREE.MeshStandardMaterial({ map: tentTex, roughness: 0.45, side: THREE.DoubleSide });
  const bigTop = new THREE.Mesh(new THREE.ConeGeometry(15.5, 11.5, 24, 1, true), tentRoofMat);
  bigTop.position.y = 12.2;
  bigTop.castShadow = true;
  bigTop.receiveShadow = true;
  stageGroup.add(bigTop);

  // 빅탑 기둥 8개
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 7.2, 8), whiteSteelMat);
    p.position.set(Math.cos(a) * 13.8, 4.4, Math.sin(a) * 13.8);
    p.castShadow = true;
    stageGroup.add(p);
  }

  // 빅탑 꼭대기 깃발
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 5.5, 8), goldMat);
  mast.position.y = 19.6;
  stageGroup.add(mast);

  const flagMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(5.0, 2.4),
    new THREE.MeshStandardMaterial({ color: 0xffbe0b, roughness: 0.4, side: THREE.DoubleSide })
  );
  flagMesh.position.set(2.5, 21.2, 0);
  stageGroup.add(flagMesh);

  const stageAccentMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: 0x00d4ff,
    emissiveIntensity: 0.25,
    roughness: 0.2
  });
  animatedRefs.stageAccentMat = stageAccentMat;
  const stageRing = new THREE.Mesh(new THREE.TorusGeometry(15.2, 0.4, 8, 36), stageAccentMat);
  stageRing.rotation.x = Math.PI / 2;
  stageRing.position.y = 6.8;
  stageGroup.add(stageRing);

  const stageLight = new THREE.PointLight(0xffcf60, 0.0, 80, 1.3);
  stageLight.position.set(0, 7.2, 0);
  stageGroup.add(stageLight);
  animatedRefs.stageLight = stageLight;

  group.add(stageGroup);

  // -------------------------------------------------------------
  // C. 북서쪽 해안 곶의 빨간 줄무늬 축제 등대 (Coastal Resort Lighthouse) at (-242, 0, -172)
  // -------------------------------------------------------------
  const lhGroup = new THREE.Group();
  lhGroup.position.set(-242, getTerrainHeight ? getTerrainHeight(-242, -172) : 0, -172);

  const lhTex = createStripedAwningTexture('#e63946', '#ffffff');
  lhTex.rotation = Math.PI / 2;
  lhTex.center.set(0.5, 0.5);
  const lhTower = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 5.6, 30, 20),
    new THREE.MeshStandardMaterial({ map: lhTex, roughness: 0.42 })
  );
  lhTower.position.y = 15;
  lhTower.castShadow = true;
  lhTower.receiveShadow = true;
  lhGroup.add(lhTower);

  const lhBalcony = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.2, 1.2, 20), whiteSteelMat);
  lhBalcony.position.y = 30.2;
  lhGroup.add(lhBalcony);

  const lhLampRoom = new THREE.Mesh(
    new THREE.CylinderGeometry(3.0, 3.0, 4.2, 16),
    new THREE.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xffd166, emissiveIntensity: 0.6, roughness: 0.1 })
  );
  lhLampRoom.position.y = 32.8;
  lhGroup.add(lhLampRoom);

  const lhRoof = new THREE.Mesh(
    new THREE.ConeGeometry(4.0, 4.2, 16),
    new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.35 })
  );
  lhRoof.position.y = 37.0;
  lhRoof.castShadow = true;
  lhGroup.add(lhRoof);

  // 회전 등대 불빛 글로우
  const beaconGroup = new THREE.Group();
  beaconGroup.position.y = 32.8;
  const lhGlowMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe899,
    transparent: true,
    opacity: 0.15,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const lhGlow = new THREE.Sprite(lhGlowMat);
  lhGlow.scale.set(28, 28, 1);
  beaconGroup.add(lhGlow);
  lhGroup.add(beaconGroup);

  animatedRefs.lighthouseBeaconGroup = beaconGroup;
  animatedRefs.lighthouseGlowMat = lhGlowMat;
  group.add(lhGroup);

  // -------------------------------------------------------------
  // D. 남쪽 해변 우드 마리나 부두 (Wooden Resort Marina Pier) + 비치 파라솔 & 카바나
  // -------------------------------------------------------------
  const pierGroup = new THREE.Group();
  pierGroup.position.set(-48, 0.55, 345);
  pierGroup.rotation.y = -0.14;

  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(11, 0.8, 72), woodMat);
  pierDeck.position.set(0, 0.2, 22);
  pierDeck.castShadow = true;
  pierDeck.receiveShadow = true;
  pierGroup.add(pierDeck);

  // 부두 나무 말뚝
  const pilingGeo = new THREE.CylinderGeometry(0.45, 0.5, 4.6, 8);
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4f311b, roughness: 0.85 });
  for (let z = -10; z <= 56; z += 11) {
    [-5.1, 5.1].forEach((xOff) => {
      const pile = new THREE.Mesh(pilingGeo, darkWoodMat);
      pile.position.set(xOff, -0.5, z);
      pile.castShadow = true;
      pierGroup.add(pile);
    });
  }
  // 부두 끝 T자 선착장
  const pierHead = new THREE.Mesh(new THREE.BoxGeometry(28, 0.8, 10), woodMat);
  pierHead.position.set(0, 0.2, 58);
  pierHead.castShadow = true;
  pierHead.receiveShadow = true;
  pierGroup.add(pierHead);
  group.add(pierGroup);

  // 컬러풀 비치 파라솔 군락 (남쪽·서쪽·동쪽 모래사장 위)
  const umbrellaColors = ['#ff2a5f', '#00b4d8', '#ffbe0b', '#06d6a0', '#ff6b35'];
  const umbrellaMats = umbrellaColors.map((c) => new THREE.MeshStandardMaterial({
    map: createStripedAwningTexture(c, '#ffffff'),
    roughness: 0.48,
    side: THREE.DoubleSide
  }));
  const umbPoleGeo = new THREE.CylinderGeometry(0.14, 0.14, 5.2, 6);
  const umbTopGeo = new THREE.ConeGeometry(4.2, 1.4, 12);
  const loungerGeo = new THREE.BoxGeometry(1.8, 0.4, 4.2);
  const loungerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });

  const beachSpots = [
    { x: -125, z: 335 }, { x: -102, z: 344 }, { x: -78, z: 348 },
    { x: -12,  z: 356 }, { x: 14,   z: 354 }, { x: 42,  z: 348 },
    { x: 68,   z: 340 }, { x: -240, z: 278 }, { x: -265, z: 255 },
    { x: 275,  z: 245 }, { x: 295,  z: 215 }, { x: 325,  z: -25 },
    { x: 328,  z: 10 },  { x: 320,  z: 45 }
  ];

  beachSpots.forEach((bs, idx) => {
    const umb = new THREE.Group();
    const by = getTerrainHeight ? getTerrainHeight(bs.x, bs.z) : -0.25;
    umb.position.set(bs.x, Math.max(-0.45, by), bs.z);

    const pole = new THREE.Mesh(umbPoleGeo, whiteSteelMat);
    pole.position.y = 2.6;
    pole.castShadow = true;
    umb.add(pole);

    const top = new THREE.Mesh(umbTopGeo, umbrellaMats[idx % umbrellaMats.length]);
    top.position.y = 5.1;
    top.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.12;
    top.castShadow = true;
    umb.add(top);

    const lounger = new THREE.Mesh(loungerGeo, loungerMat);
    lounger.position.set(1.8, 0.35, 0.5);
    lounger.rotation.y = Math.atan2(bs.x, bs.z);
    lounger.castShadow = true;
    umb.add(lounger);

    group.add(umb);
  });

  // -------------------------------------------------------------
  // E. 자연 해안 석회암 바위 클러스터 (Coastal Rocks & Headland Boulders)
  // -------------------------------------------------------------
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
  // 유기적 울퉁불퉁함 추가
  const rPosAttr = rockGeo.attributes.position;
  for (let i = 0; i < rPosAttr.count; i++) {
    const vx = rPosAttr.getX(i), vy = rPosAttr.getY(i), vz = rPosAttr.getZ(i);
    const n = 0.85 + 0.3 * Math.sin(vx * 3.1 + vy * 2.7) * Math.cos(vz * 3.4);
    rPosAttr.setXYZ(i, vx * n, vy * n * 0.68, vz * n);
  }
  rockGeo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3ab,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true
  });

  const rockClusters = [
    { x: -345, z: -135, n: 6 }, { x: -355, z: 120, n: 5 },
    { x: -245, z: -295, n: 6 }, { x: 255,  z: -290, n: 6 },
    { x: 350,  z: -135, n: 5 }, { x: 348,  z: 145, n: 5 },
    { x: 185,  z: 328,  n: 5 }, { x: -190, z: 322, n: 5 },
    { x: 15,   z: -362, n: 6 }
  ];

  const rockInstList = [];
  rockClusters.forEach((rc) => {
    for (let k = 0; k < rc.n; k++) {
      const ang = (k / rc.n) * Math.PI * 2 + Math.random() * 0.6;
      const dist = k === 0 ? 0 : 7 + Math.random() * 14;
      const rx = rc.x + Math.cos(ang) * dist;
      const rz = rc.z + Math.sin(ang) * dist;
      const s = k === 0 ? 6.5 + Math.random() * 4.0 : 2.8 + Math.random() * 4.2;
      rockInstList.push({ x: rx, z: rz, s, rotY: Math.random() * Math.PI * 2 });
    }
  });

  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockInstList.length);
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  const rDummy = new THREE.Object3D();
  const rCol = new THREE.Color();
  const rockShades = [0x909ca6, 0x7d8791, 0xa8a296, 0x6f7882];
  rockInstList.forEach((rk, i) => {
    const ry = getTerrainHeight ? getTerrainHeight(rk.x, rk.z) : -0.3;
    rDummy.position.set(rk.x, ry + rk.s * 0.22, rk.z);
    rDummy.scale.set(rk.s * 1.3, rk.s * 0.78, rk.s * 1.15);
    rDummy.rotation.set(0.1, rk.rotY, 0.08);
    rDummy.updateMatrix();
    rockInst.setMatrixAt(i, rDummy.matrix);
    rockInst.setColorAt(i, rCol.setHex(rockShades[i % rockShades.length]));
  });
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  group.add(rockInst);

  return {
    group,
    refs: animatedRefs,
    update(elapsed) {
      if (animatedRefs.ferrisWheelRotor) {
        const rot = elapsed * 0.16;
        animatedRefs.ferrisWheelRotor.rotation.z = rot;
        // 곤돌라는 중력 방향으로 항상 수직 유지
        animatedRefs.ferrisCabins.forEach((cab) => {
          cab.rotation.z = -rot;
        });
      }
      if (animatedRefs.lighthouseBeaconGroup) {
        animatedRefs.lighthouseBeaconGroup.rotation.y = elapsed * 1.1;
      }
    },
    setTimeOfDay(mode) {
      const isNight = mode === 'night';
      const isSunset = mode === 'sunset';
      if (animatedRefs.ferrisRimMat) {
        animatedRefs.ferrisRimMat.emissiveIntensity = isNight ? 2.2 : isSunset ? 0.95 : 0.15;
      }
      if (animatedRefs.ferrisLight) {
        animatedRefs.ferrisLight.intensity = isNight ? 3.2 : isSunset ? 1.2 : 0.0;
      }
      if (animatedRefs.stageAccentMat) {
        animatedRefs.stageAccentMat.emissiveIntensity = isNight ? 2.0 : isSunset ? 0.85 : 0.18;
      }
      if (animatedRefs.stageLight) {
        animatedRefs.stageLight.intensity = isNight ? 2.6 : isSunset ? 1.0 : 0.0;
      }
      if (animatedRefs.lighthouseGlowMat) {
        animatedRefs.lighthouseGlowMat.opacity = isNight ? 0.95 : isSunset ? 0.65 : 0.18;
      }
    }
  };
}

/* =========================================================================
   7. 보태니컬 잎사귀 질감의 풍성한 열대 수목 & 자연 꽃 덤불 군락
      - 로우폴리 폴리곤 느낌을 완전히 없애고 고해상도 잎사귀 클러스터 텍스처 + 범프맵 + 다층 유기적 수관으로 제작
========================================================================= */
function createBotanicalFoliageTextures() {
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = 256;
  diffCanvas.height = 256;
  const ctx = diffCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d');

  // 어두운 안쪽 잎 그림자 베이스
  ctx.fillStyle = '#3b4a38';
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, 256, 256);

  // 수백 장의 겹쳐진 열대 잎사귀 디테일 그리기 (빛을 받는 잎은 밝게, 안쪽 잎은 어둡게)
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const ang = Math.random() * Math.PI * 2;
    const rx = 6 + Math.random() * 11;
    const ry = 3.5 + Math.random() * 5.5;
    const lum = 135 + Math.floor((i / 420) * 118); // 위층 잎일수록 밝고 햇살 반사
    const tint = 215 + Math.floor(Math.random() * 40);

    // 타일 경계 래핑 처리
    for (let ox = -256; ox <= 256; ox += 256) {
      for (let oy = -256; oy <= 256; oy += 256) {
        if (x + ox < -20 || x + ox > 276 || y + oy < -20 || y + oy > 276) continue;
        ctx.save();
        ctx.translate(x + ox, y + oy);
        ctx.rotate(ang);
        ctx.fillStyle = `rgb(${Math.floor(lum * 0.92)}, ${Math.min(255, tint)}, ${Math.floor(lum * 0.85)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        bCtx.save();
        bCtx.translate(x + ox, y + oy);
        bCtx.rotate(ang);
        const bv = Math.min(255, Math.floor(60 + (i / 420) * 195));
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.beginPath();
        bCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.restore();
      }
    }
  }

  const diffTex = new THREE.CanvasTexture(diffCanvas);
  diffTex.colorSpace = THREE.SRGBColorSpace;
  diffTex.wrapS = THREE.RepeatWrapping;
  diffTex.wrapT = THREE.RepeatWrapping;
  diffTex.repeat.set(2, 2);
  diffTex.anisotropy = 8;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;
  bumpTex.repeat.set(2, 2);

  return { diffTex, bumpTex };
}

export function createLushFestivalVegetation(stadiumCenters = [], isRoadCollision = null, getTerrainHeight = null) {
  const group = new THREE.Group();
  group.name = 'lush_festival_vegetation';

  const { diffTex: foliageDiff, bumpTex: foliageBump } = createBotanicalFoliageTextures();

  // 금지 영역 (대관람차, 스테이지, 등대, 중앙 광장)
  const landmarkClearances = [
    { x: 0,    z: 0,    r: 48 },
    { x: -105, z: 208,  r: 26 },
    { x: -6,   z: 202,  r: 26 },
    { x: -242, z: -172, r: 18 }
  ];

  function isBlocked(x, z, extraMargin = 0) {
    for (const sc of stadiumCenters) {
      if (Math.hypot(x - sc.x, z - sc.z) < sc.radius + extraMargin) return true;
    }
    for (const lm of landmarkClearances) {
      if (Math.hypot(x - lm.x, z - lm.z) < lm.r + extraMargin) return true;
    }
    if (isRoadCollision && isRoadCollision(x, z, 7.5 + extraMargin)) return true;
    return false;
  }

  // ---- A. 사실적인 다층 수관 열대 활엽수 & 남국 꽃나무(Royal Poinciana / Bougainvillea) 115그루 ----
  const trunkGeo = new THREE.CylinderGeometry(0.38, 0.92, 6.8, 9);
  trunkGeo.translate(0, 3.4, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.92, metalness: 0.0 });

  // 부드럽고 둥근 고해상도 잎사귀 덩어리(Smooth Sphere + 부드러운 유기적 요철 + 잎사귀 범프맵)
  const canopyGeo = new THREE.SphereGeometry(3.2, 20, 16);
  const cPos = canopyGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const vx = cPos.getX(i), vy = cPos.getY(i), vz = cPos.getZ(i);
    const bump = 0.92 + 0.14 * Math.sin(vx * 1.15 + vz * 1.05) * Math.cos(vy * 1.35);
    cPos.setXYZ(i, vx * bump, vy * bump * 0.72, vz * bump);
  }
  canopyGeo.computeVertexNormals();

  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: foliageDiff,
    bumpMap: foliageBump,
    bumpScale: 1.4,
    roughness: 0.72,
    metalness: 0.0
  });

  const treeTransforms = [];
  const canopyTransforms = [];

  // 리얼한 깊은 열대 녹음 + 은은하고 고급스러운 플레임트리/부겐빌레아 개화수
  const lushGreens = [0x1c7a36, 0x248c3a, 0x2d9e40, 0x16662e, 0x36a844];
  const blossomCols = [0xe84855, 0xf46036, 0xf29f05, 0xd6336c];

  const MAX_TREES = 115;
  for (let attempt = 0; attempt < 950 && treeTransforms.length < MAX_TREES; attempt++) {
    const ang = Math.random() * Math.PI * 2;
    const r = 48 + Math.pow(Math.random(), 0.72) * 286;
    const tx = Math.cos(ang) * r;
    const tz = Math.sin(ang) * r;
    if (isBlocked(tx, tz, 4.2)) continue;

    const ty = getTerrainHeight ? getTerrainHeight(tx, tz) : 0;
    if (ty < -0.05) continue;

    const s = 1.2 + Math.random() * 1.1;
    const isBlossom = attempt % 6 === 0;
    const baseGreen = lushGreens[treeTransforms.length % lushGreens.length];
    const topCol = isBlossom ? blossomCols[treeTransforms.length % blossomCols.length] : baseGreen;

    treeTransforms.push({ x: tx, y: ty, z: tz, s, rotY: Math.random() * Math.PI * 2 });

    // 각 나무마다 5개의 다층 보태니컬 잎 클러스터 (하단 그늘 잎 + 상단 햇살/개화 잎)
    canopyTransforms.push({ x: tx, y: ty + 6.9 * s, z: tz, sx: 1.42 * s, sy: 1.05 * s, sz: 1.42 * s, col: topCol });
    const a1 = Math.random() * Math.PI * 2;
    for (let k = 0; k < 4; k++) {
      const ka = a1 + (k / 4) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const rad = (2.1 + Math.random() * 0.8) * s;
      canopyTransforms.push({
        x: tx + Math.cos(ka) * rad,
        y: ty + (5.2 + (k % 2) * 0.7) * s,
        z: tz + Math.sin(ka) * rad,
        sx: (0.95 + Math.random() * 0.25) * s,
        sy: (0.78 + Math.random() * 0.18) * s,
        sz: (0.95 + Math.random() * 0.25) * s,
        col: k % 2 === 0 ? topCol : baseGreen
      });
    }
  }

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeTransforms.length);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  treeTransforms.forEach((tr, i) => {
    dummy.position.set(tr.x, tr.y - 0.2, tr.z);
    dummy.scale.set(tr.s, tr.s, tr.s);
    dummy.rotation.set(0, tr.rotY, (Math.random() - 0.5) * 0.08);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  group.add(trunkInst);

  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, canopyTransforms.length);
  canopyInst.castShadow = true;
  canopyInst.receiveShadow = true;
  const col = new THREE.Color();
  canopyTransforms.forEach((cp, i) => {
    dummy.position.set(cp.x, cp.y, cp.z);
    dummy.scale.set(cp.sx, cp.sy, cp.sz);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(i, dummy.matrix);
    canopyInst.setColorAt(i, col.setHex(cp.col));
  });
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  group.add(canopyInst);

  // ---- B. 자연스러운 리조트 녹음 관목 & 히비스커스 조경 덤불 (둥글고 잎 질감 살아있는 조경) ----
  const bushGeo = new THREE.SphereGeometry(1.55, 14, 12);
  const bushMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: foliageDiff,
    bumpMap: foliageBump,
    bumpScale: 1.0,
    roughness: 0.76,
    metalness: 0.0
  });
  // 대부분 자연스러운 딥그린 관목, 약 20%만 고급스러운 꽃 덤불
  const bushCols = [0x1b7834, 0x238a3b, 0x2c9942, 0x16632c, 0x288f3d, 0xe84868, 0xf28c28];
  const bushList = [];

  for (let attempt = 0; attempt < 1100 && bushList.length < 240; attempt++) {
    const ang = Math.random() * Math.PI * 2;
    const r = 36 + Math.random() * 305;
    const bx = Math.cos(ang) * r;
    const bz = Math.sin(ang) * r;
    if (isBlocked(bx, bz, 1.2)) continue;
    const by = getTerrainHeight ? getTerrainHeight(bx, bz) : 0;
    if (by < -0.05) continue;

    bushList.push({
      x: bx, y: by, z: bz,
      s: 0.78 + Math.random() * 1.05,
      col: bushCols[bushList.length % bushCols.length]
    });
  }

  const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, bushList.length);
  bushInst.castShadow = true;
  bushInst.receiveShadow = true;
  bushList.forEach((b, i) => {
    dummy.position.set(b.x, b.y + b.s * 0.55, b.z);
    dummy.scale.set(b.s * 1.32, b.s * 0.72, b.s * 1.24);
    dummy.rotation.set(0, i * 0.9, 0);
    dummy.updateMatrix();
    bushInst.setMatrixAt(i, dummy.matrix);
    bushInst.setColorAt(i, col.setHex(b.col));
  });
  bushInst.instanceMatrix.needsUpdate = true;
  if (bushInst.instanceColor) bushInst.instanceColor.needsUpdate = true;
  group.add(bushInst);

  return group;
}

/* =========================================================================
   8. 바다 위를 실제로 항해하는 유람선 · 럭셔리 세일링 요트 · 스피드보트 & 하얀 물보라 항적
========================================================================= */
function createBoatWakeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // 보트 뒤로 퍼져 나가는 사실적인 V자 하얀 물보라(Wake) 알파 텍스처
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.35, 'rgba(230, 252, 255, 0.58)');
  grad.addColorStop(0.75, 'rgba(180, 244, 255, 0.22)');
  grad.addColorStop(1.0, 'rgba(180, 244, 255, 0.0)');

  // 중앙 거품 꼬리
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(54, 4);
  ctx.lineTo(74, 4);
  ctx.lineTo(94, 250);
  ctx.lineTo(34, 250);
  ctx.closePath();
  ctx.fill();

  // 양쪽 V자 파도 날개
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(56, 8);
  ctx.quadraticCurveTo(34, 120, 10, 244);
  ctx.moveTo(72, 8);
  ctx.quadraticCurveTo(94, 120, 118, 244);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLuxuryBoatsGroup() {
  const sys = createSailingBoatsSystem();
  return sys.group;
}

export function createSailingBoatsSystem() {
  const boatsGroup = new THREE.Group();
  boatsGroup.name = 'sailing_boats_system';

  const glowTex = createGlowSpriteTexture();
  const wakeTex = createBoatWakeTexture();

  const hullMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0.08, clearcoat: 0.92 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xc28e5a, roughness: 0.65 });
  const cabinGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x0a2540, roughness: 0.08, metalness: 0.45, clearcoat: 1.0 });
  const mastMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.75 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xffc300, roughness: 0.22, metalness: 0.78 });
  const cabinLightMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: 0xffcf60,
    emissiveIntensity: 0.12,
    roughness: 0.2
  });

  // 유선형 세일보트 선체 (앞쪽이 +Z가 되도록 구성)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 10.5);
  hullShape.quadraticCurveTo(4.2, 4.5, 3.6, -7.5);
  hullShape.lineTo(-3.6, -7.5);
  hullShape.quadraticCurveTo(-4.2, 4.5, 0, 10.5);
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 2.6,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.5,
    bevelThickness: 0.45
  });
  hullGeo.rotateX(Math.PI / 2);

  // 삼각 돛 (메인세일 + 지브)
  const mainSailGeo = new THREE.BufferGeometry();
  mainSailGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0,  0, 18.0, 0,  0, 1.5, -9.5
  ], 3));
  mainSailGeo.computeVertexNormals();

  const jibSailGeo = new THREE.BufferGeometry();
  jibSailGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 1.5, 0.5,  0, 15.0, 0.5,  0, 2.0, 8.0
  ], 3));
  jibSailGeo.computeVertexNormals();

  const wakeMat = new THREE.MeshBasicMaterial({
    map: wakeTex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const movingVessels = [];
  const mooredBoats = [];
  const vesselLights = [];

  function addWakePlane(parent, w, len, zBack) {
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(w, len), wakeMat);
    wake.rotation.x = -Math.PI / 2;
    wake.rotation.z = Math.PI; // 좁은 쪽이 보트 선미(+Z 방향)에 붙도록
    wake.position.set(0, 0.12, zBack);
    parent.add(wake);
    return wake;
  }

  function buildSailboat(accentCol, scale = 1.15, withWake = true) {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(hullGeo, hullMat);
    hull.position.y = 1.6;
    hull.castShadow = true;
    hull.receiveShadow = true;
    boat.add(hull);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 0.5, 13.5),
      new THREE.MeshStandardMaterial({ color: accentCol, roughness: 0.3 })
    );
    stripe.position.set(0, 1.0, -0.5);
    boat.add(stripe);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.3, 12.0), deckMat);
    deck.position.set(0, 2.05, -0.8);
    boat.add(deck);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.8, 5.2), cabinGlassMat);
    cabin.position.set(0, 2.8, -1.6);
    boat.add(cabin);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 20.0, 8), mastMat);
    mast.position.set(0, 11.4, 0.8);
    mast.castShadow = true;
    boat.add(mast);

    const mainSail = new THREE.Mesh(
      mainSailGeo,
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.52, side: THREE.DoubleSide })
    );
    mainSail.position.set(0, 2.8, 0.6);
    mainSail.rotation.y = 0.14;
    mainSail.castShadow = true;
    boat.add(mainSail);

    const jib = new THREE.Mesh(
      jibSailGeo,
      new THREE.MeshStandardMaterial({ color: accentCol, roughness: 0.48, side: THREE.DoubleSide })
    );
    jib.position.set(0, 2.8, 0.8);
    jib.rotation.y = -0.1;
    jib.castShadow = true;
    boat.add(jib);

    // 마스트 상단 깃발 페넌트
    const topFlag = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 1.2),
      new THREE.MeshStandardMaterial({ color: 0xffbe0b, roughness: 0.4, side: THREE.DoubleSide })
    );
    topFlag.position.set(0, 20.8, -1.2);
    topFlag.rotation.y = Math.PI / 2;
    boat.add(topFlag);

    if (withWake) addWakePlane(boat, 12, 34, -22);
    boat.scale.setScalar(scale);
    return boat;
  }

  function buildSpeedboat(accentCol, scale = 1.0) {
    const sb = new THREE.Group();
    const hull = new THREE.Mesh(hullGeo, hullMat);
    hull.scale.set(0.75, 0.72, 0.92);
    hull.position.y = 1.2;
    hull.castShadow = true;
    sb.add(hull);

    const racingStripe = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.48, 12.2),
      new THREE.MeshStandardMaterial({ color: accentCol, roughness: 0.22, metalness: 0.2 })
    );
    racingStripe.position.set(0, 0.95, -0.2);
    sb.add(racingStripe);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.4, 3.2), cabinGlassMat);
    windshield.position.set(0, 2.15, 0.8);
    windshield.rotation.x = -0.35;
    sb.add(windshield);

    const spoiler = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.35, 1.4),
      new THREE.MeshStandardMaterial({ color: accentCol, roughness: 0.25 })
    );
    spoiler.position.set(0, 3.2, -4.5);
    sb.add(spoiler);

    // 스피드보트는 시원하고 긴 하얀 물보라 항적!
    addWakePlane(sb, 14, 52, -31);
    sb.scale.setScalar(scale);
    return sb;
  }

  function buildFestivalCruiseFerry(accentCol, scale = 1.0) {
    const ferry = new THREE.Group();
    const hull = new THREE.Mesh(hullGeo, hullMat);
    hull.scale.set(1.9, 1.6, 2.0);
    hull.position.y = 2.6;
    hull.castShadow = true;
    hull.receiveShadow = true;
    ferry.add(hull);

    const band = new THREE.Mesh(
      new THREE.BoxGeometry(14.2, 1.1, 29.0),
      new THREE.MeshStandardMaterial({ color: accentCol, roughness: 0.28 })
    );
    band.position.set(0, 2.1, -1.5);
    ferry.add(band);

    // 1층 & 2층 선실 데크
    const deck1 = new THREE.Mesh(new THREE.BoxGeometry(11.6, 4.2, 22.0), hullMat);
    deck1.position.set(0, 5.2, -2.0);
    deck1.castShadow = true;
    ferry.add(deck1);

    const winStrip1 = new THREE.Mesh(new THREE.BoxGeometry(11.9, 1.4, 19.0), cabinLightMat);
    winStrip1.position.set(0, 5.4, -2.0);
    ferry.add(winStrip1);

    const deck2 = new THREE.Mesh(new THREE.BoxGeometry(9.4, 3.4, 15.0), hullMat);
    deck2.position.set(0, 8.8, -1.2);
    deck2.castShadow = true;
    ferry.add(deck2);

    const winStrip2 = new THREE.Mesh(new THREE.BoxGeometry(9.7, 1.2, 12.2), cabinGlassMat);
    winStrip2.position.set(0, 9.0, -0.5);
    ferry.add(winStrip2);

    // 골드 펀넬(굴뚝) & 상부 축제 천막
    const canopyTex = createStripedAwningTexture(accentCol === 0xe6194b ? '#e6194b' : '#0096c7', '#ffffff');
    const sunDeckRoof = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.4, 14.5),
      new THREE.MeshStandardMaterial({ map: canopyTex, roughness: 0.4 })
    );
    sunDeckRoof.position.set(0, 11.4, -1.5);
    sunDeckRoof.castShadow = true;
    ferry.add(sunDeckRoof);

    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 4.2, 12), goldTrimMat);
    funnel.position.set(0, 12.6, -4.5);
    funnel.castShadow = true;
    ferry.add(funnel);

    // 야간 선상 축제 글로우
    const fGlowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffd573,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const fGlow = new THREE.Sprite(fGlowMat);
    fGlow.position.set(0, 8.0, 0);
    fGlow.scale.set(36, 36, 1);
    ferry.add(fGlow);
    vesselLights.push(fGlowMat);

    addWakePlane(ferry, 22, 62, -46);
    ferry.scale.setScalar(scale);
    return ferry;
  }

  // ---- A. 북쪽·서쪽·동쪽 가시 해역을 실제로 항해하는 유람선 2척 (첫 화면에서도 바로 보이도록 시작 위상 최적화) ----
  const ferryRoutes = [
    {
      // 북쪽 에메랄드 수평선 해역을 좌우로 가로질러 유유히 순항 (첫 화면 좌상단 바다에서 바로 보임!)
      accent: 0xe6194b,
      scale: 1.05,
      speed: 0.020,
      phase: 0.03,
      curve: new THREE.CatmullRomCurve3([
        new THREE.Vector3(-340, -0.45, -515),
        new THREE.Vector3(-80,  -0.45, -495),
        new THREE.Vector3(195,  -0.45, -515),
        new THREE.Vector3(490,  -0.45, -485),
        new THREE.Vector3(590,  -0.45, -120),
        new THREE.Vector3(540,  -0.45, 340),
        new THREE.Vector3(110,  -0.45, 580),
        new THREE.Vector3(-340, -0.45, 510),
        new THREE.Vector3(-580, -0.45, 110),
        new THREE.Vector3(-555, -0.45, -340)
      ], true)
    },
    {
      // 우상단~동쪽~남쪽 해안을 순항하는 제2 페스티벌 크루즈선 (첫 화면 우상단 바다에서 바로 보임!)
      accent: 0x0096c7,
      scale: 0.98,
      speed: 0.018,
      phase: 0.25,
      curve: new THREE.CatmullRomCurve3([
        new THREE.Vector3(-530, -0.45, -70),
        new THREE.Vector3(-320, -0.45, -490),
        new THREE.Vector3(90,   -0.45, -555),
        new THREE.Vector3(410,  -0.45, -505),
        new THREE.Vector3(565,  -0.45, 70),
        new THREE.Vector3(360,  -0.45, 480),
        new THREE.Vector3(-120, -0.45, 560),
        new THREE.Vector3(-495, -0.45, 390)
      ], true)
    }
  ];

  ferryRoutes.forEach((fr) => {
    const mesh = buildFestivalCruiseFerry(fr.accent, fr.scale);
    boatsGroup.add(mesh);
    movingVessels.push({ mesh, curve: fr.curve, speed: fr.speed, phase: fr.phase, rollAmp: 0.025, baseY: -0.5 });
  });

  // ---- B. 섬과 부속섬 사이를 활기차게 항해하는 럭셔리 세일링 요트 6척 ----
  const outerSeaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-290, -0.45, -445),
    new THREE.Vector3(0,    -0.45, -468),
    new THREE.Vector3(245,  -0.45, -445),
    new THREE.Vector3(515,  -0.45, -180),
    new THREE.Vector3(485,  -0.45, 110),
    new THREE.Vector3(320,  -0.45, 425),
    new THREE.Vector3(-180, -0.45, 455),
    new THREE.Vector3(-485, -0.45, 150),
    new THREE.Vector3(-445, -0.45, -110)
  ], true);

  const sailSpecs = [
    { col: 0xff2a5f, phase: 0.00, speed: 0.026, scale: 1.30 },
    { col: 0xffbe0b, phase: 0.10, speed: 0.024, scale: 1.24 },
    { col: 0x00c8ff, phase: 0.21, speed: 0.028, scale: 1.28 },
    { col: 0x06d6a0, phase: 0.44, speed: 0.025, scale: 1.20 },
    { col: 0xff6b35, phase: 0.68, speed: 0.027, scale: 1.26 },
    { col: 0x9b5de5, phase: 0.90, speed: 0.026, scale: 1.24 }
  ];

  sailSpecs.forEach((ss) => {
    const mesh = buildSailboat(ss.col, ss.scale, true);
    boatsGroup.add(mesh);
    movingVessels.push({ mesh, curve: outerSeaCurve, speed: ss.speed, phase: ss.phase, rollAmp: 0.055, baseY: -0.45 });
  });

  // ---- C. 하얀 물보라를 가르며 쾌속 질주하는 스포츠 스피드보트 4척 ----
  const speedLaneNorth = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-340, -0.42, -415),
    new THREE.Vector3(-120, -0.42, -455),
    new THREE.Vector3(110,  -0.42, -445),
    new THREE.Vector3(285,  -0.42, -485),
    new THREE.Vector3(180,  -0.42, -595),
    new THREE.Vector3(-180, -0.42, -590),
    new THREE.Vector3(-380, -0.42, -510)
  ], true);

  const speedLaneWestEast = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-480, -0.42, -20),
    new THREE.Vector3(-350, -0.42, -395),
    new THREE.Vector3(180,  -0.42, -430),
    new THREE.Vector3(495,  -0.42, -65),
    new THREE.Vector3(410,  -0.42, 390),
    new THREE.Vector3(-220, -0.42, 430)
  ], true);

  const speedSpecs = [
    { col: 0xff2a5f, curve: speedLaneNorth,    phase: 0.02, speed: 0.062, scale: 1.22 },
    { col: 0xffbe0b, curve: speedLaneNorth,    phase: 0.36, speed: 0.058, scale: 1.18 },
    { col: 0x00e5ff, curve: speedLaneWestEast, phase: 0.14, speed: 0.056, scale: 1.20 },
    { col: 0xff6b35, curve: speedLaneWestEast, phase: 0.29, speed: 0.060, scale: 1.16 }
  ];

  speedSpecs.forEach((sp) => {
    const mesh = buildSpeedboat(sp.col, sp.scale);
    boatsGroup.add(mesh);
    movingVessels.push({ mesh, curve: sp.curve, speed: sp.speed, phase: sp.phase, rollAmp: 0.075, baseY: -0.42 });
  });

  // ---- D. 남쪽 마리나 부두에 정박해 흔들리는 요트 3척 ----
  const mooredSpecs = [
    { x: -82, z: 410, rot: 0.45,  col: 0xff3b5c, scale: 1.05 },
    { x: -12, z: 418, rot: -0.35, col: 0x00b4d8, scale: 1.08 },
    { x: 25,  z: 405, rot: -0.75, col: 0xffbe0b, scale: 1.0 }
  ];
  mooredSpecs.forEach((ms) => {
    const b = buildSailboat(ms.col, ms.scale, false);
    b.position.set(ms.x, -0.45, ms.z);
    b.rotation.y = ms.rot;
    boatsGroup.add(b);
    mooredBoats.push(b);
  });

  const tmpPos = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();

  return {
    group: boatsGroup,
    update(elapsed) {
      movingVessels.forEach((v, idx) => {
        const u = (elapsed * v.speed + v.phase) % 1.0;
        v.curve.getPointAt(u, tmpPos);
        v.curve.getTangentAt(u, tmpTan);
        v.mesh.position.set(tmpPos.x, v.baseY + Math.sin(elapsed * 2.2 + idx * 1.7) * 0.26, tmpPos.z);
        v.mesh.rotation.y = Math.atan2(tmpTan.x, tmpTan.z);
        v.mesh.rotation.z = Math.sin(elapsed * 1.8 + idx * 1.3) * v.rollAmp;
        v.mesh.rotation.x = Math.cos(elapsed * 2.1 + idx) * (v.rollAmp * 0.45);
      });
      mooredBoats.forEach((b, i) => {
        b.position.y = -0.45 + Math.sin(elapsed * 1.8 + i * 2.1) * 0.22;
        b.rotation.z = Math.sin(elapsed * 1.25 + i * 1.4) * 0.045;
      });
    },
    setTimeOfDay(mode) {
      const isNight = mode === 'night';
      const isSunset = mode === 'sunset';
      cabinLightMat.emissiveIntensity = isNight ? 2.2 : isSunset ? 1.1 : 0.1;
      vesselLights.forEach((m) => {
        m.opacity = isNight ? 0.85 : isSunset ? 0.42 : 0.0;
      });
    }
  };
}

/* =========================================================================
   9. 하늘을 선회하는 축제 프로펠러 비행기 편대 (배너 현수막 + 스카이 연기 궤적)
========================================================================= */
function createSkyBannerTexture(text, bgColor, accentColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // 선명한 축제 배너 배경
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 128);

  // 상하단 골드/화이트 포인트 테두리
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 512, 14);
  ctx.fillRect(0, 114, 512, 14);

  // 양 끝 축제 별 장식
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px Pretendard, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 6;
  ctx.fillText(text, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createFestivalAirplanesSystem() {
  const group = new THREE.Group();
  group.name = 'festival_airplanes_system';

  const glowTex = createGlowSpriteTexture();
  const planes = [];
  const navGlowMats = [];

  const whiteMetalMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.25, clearcoat: 0.8 });
  const canopyMat = new THREE.MeshPhysicalMaterial({ color: 0x0c4a6e, roughness: 0.08, metalness: 0.45, clearcoat: 1.0 });
  const propMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.7 });
  const propDiscMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  function buildPropellerPlane(primaryCol, stripeCol, bannerText) {
    const plane = new THREE.Group();
    const paintMat = new THREE.MeshPhysicalMaterial({
      color: primaryCol,
      roughness: 0.22,
      metalness: 0.18,
      clearcoat: 0.9
    });
    const stripeMat = new THREE.MeshStandardMaterial({ color: stripeCol, roughness: 0.25, metalness: 0.3 });

    // 1. 유선형 동체 (+Z가 전방 노즈)
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.75, 16.5, 14), paintMat);
    fuselage.rotation.x = Math.PI / 2;
    fuselage.castShadow = true;
    plane.add(fuselage);

    // 노즈 콘
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.2, 14), stripeMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 9.8;
    plane.add(nose);

    // 유리 콕핏 캐노피
    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(1.45, 14, 10), canopyMat);
    cockpit.scale.set(0.92, 0.72, 1.9);
    cockpit.position.set(0, 1.15, 2.2);
    plane.add(cockpit);

    // 2. 메인 날개 (와이드 하이윙 + 스트라이프 팁)
    const wing = new THREE.Mesh(new THREE.BoxGeometry(22.5, 0.42, 3.6), whiteMetalMat);
    wing.position.set(0, 1.35, 2.0);
    wing.castShadow = true;
    plane.add(wing);

    const wingAccent = new THREE.Mesh(new THREE.BoxGeometry(22.7, 0.48, 1.1), paintMat);
    wingAccent.position.set(0, 1.36, 2.8);
    plane.add(wingAccent);

    // 날개 지지 스트럿
    const strutGeo = new THREE.CylinderGeometry(0.12, 0.12, 5.2, 6);
    [-1, 1].forEach((side) => {
      const strut = new THREE.Mesh(strutGeo, stripeMat);
      strut.position.set(side * 3.4, 0.35, 2.0);
      strut.rotation.z = side * 0.95;
      plane.add(strut);
    });

    // 3. 꼬리 수직/수평 미익
    const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 3.2), paintMat);
    tailV.position.set(0, 1.9, -7.2);
    tailV.rotation.x = -0.22;
    plane.add(tailV);

    const tailH = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.3, 2.1), whiteMetalMat);
    tailH.position.set(0, 0.55, -7.3);
    plane.add(tailH);

    // 4. 고속 회전 프로펠러 그룹
    const propeller = new THREE.Group();
    propeller.position.set(0, 0, 11.4);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.42, 0.16), propMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 5.6, 0.16), propMat);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.85, 20), propDiscMat);
    propeller.add(blade1, blade2, disc);
    plane.add(propeller);

    // 5. 날개 끝 항법등 (좌: 빨강, 우: 초록)
    [
      { x: -11.3, col: 0xff2a55 },
      { x:  11.3, col: 0x00ff88 }
    ].forEach((nl) => {
      const nMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: nl.col,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const sp = new THREE.Sprite(nMat);
      sp.position.set(nl.x, 1.35, 2.2);
      sp.scale.set(6.5, 6.5, 1);
      plane.add(sp);
      navGlowMats.push(nMat);
    });

    // 6. 비행기 뒤로 나부끼는 축제 스카이 배너 현수막!
    let bannerGeo = null;
    let bannerBaseX = null;
    if (bannerText) {
      const towRope = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 12.0, 5),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      towRope.rotation.x = Math.PI / 2;
      towRope.position.set(0, 0, -14.2);
      plane.add(towRope);

      bannerGeo = new THREE.PlaneGeometry(34, 7.6, 14, 2);
      // 배너가 Z축(-20 ~ -54)으로 길게 이어지도록 회전
      bannerGeo.rotateY(Math.PI / 2);
      bannerBaseX = new Float32Array(bannerGeo.attributes.position.count);
      for (let i = 0; i < bannerBaseX.length; i++) {
        bannerBaseX[i] = bannerGeo.attributes.position.getX(i);
      }
      const bTex = createSkyBannerTexture(bannerText, primaryCol === 0xe6194b ? '#e6194b' : '#0088cc', '#ffd166');
      const bMat = new THREE.MeshStandardMaterial({
        map: bTex,
        roughness: 0.42,
        metalness: 0.04,
        emissive: 0xffffff,
        emissiveMap: bTex,
        emissiveIntensity: 0.18,
        side: THREE.DoubleSide
      });
      const bannerMesh = new THREE.Mesh(bannerGeo, bMat);
      bannerMesh.position.set(0, 0, -37.2);
      plane.add(bannerMesh);
    }

    // 7. 부드럽게 이어지는 에어쇼 하얀 구름 연기 궤적(Soft Feather Smoke Ribbon) 풀
    const PUFF_COUNT = 54;
    const puffs = [];
    for (let i = 0; i < PUFF_COUNT; i++) {
      const sMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const p = new THREE.Sprite(sMat);
      p.visible = false;
      group.add(p);
      puffs.push({ mesh: p, mat: sMat, age: i * 0.06, maxAge: 2.6, active: false });
    }

    return { mesh: plane, propeller, bannerGeo, bannerBaseX, puffs, puffCursor: 0, puffTimer: 0 };
  }

  // 3대의 축제 비행기 편대 (오프닝 뷰에서 항상 1~2대가 상공을 가르는 활기찬 연출)
  const planeConfigs = [
    {
      // 1호기: 중앙 상공·경기장 위를 넓게 선회하는 레드 페스티벌 배너 비행기
      primary: 0xe6194b, stripe: 0xffd166, banner: '★ VR SUPER SPORTS ★',
      cx: -25, cz: -70, rx: 285, rz: 195, alt: 126, altWave: 10,
      speed: 0.21, phase: 2.35, dir: 1, scale: 1.08
    },
    {
      // 2호기: 해안선과 부속 섬 위를 선회하는 시안 페스티벌 배너 비행기
      primary: 0x0096c7, stripe: 0xffbe0b, banner: '☀ FESTIVAL ISLAND ☀',
      cx: 15, cz: -120, rx: 365, rz: 255, alt: 112, altWave: 8,
      speed: 0.17, phase: 5.55, dir: -1, scale: 1.02
    },
    {
      // 3호기: 높은 하늘에서 하얀 에어쇼 연기를 그리며 나는 골드 곡예 비행기
      primary: 0xff9f1c, stripe: 0x0077b6, banner: null,
      cx: -10, cz: 10, rx: 215, rz: 165, alt: 152, altWave: 14,
      speed: 0.27, phase: 0.85, dir: 1, scale: 0.92
    }
  ];

  planeConfigs.forEach((cfg) => {
    const built = buildPropellerPlane(cfg.primary, cfg.stripe, cfg.banner);
    built.mesh.scale.setScalar(cfg.scale);
    group.add(built.mesh);
    planes.push({ ...built, cfg });
  });

  const posNow = new THREE.Vector3();
  const posNext = new THREE.Vector3();

  function sampleFlightPos(cfg, angle, out) {
    out.set(
      cfg.cx + Math.cos(angle) * cfg.rx,
      cfg.alt + Math.sin(angle * 2.0) * cfg.altWave,
      cfg.cz + Math.sin(angle) * cfg.rz
    );
  }

  return {
    group,
    update(elapsed, delta) {
      planes.forEach((p, idx) => {
        const c = p.cfg;
        const ang = c.phase + elapsed * c.speed * c.dir;
        sampleFlightPos(c, ang, posNow);
        sampleFlightPos(c, ang + 0.04 * c.dir, posNext);

        p.mesh.position.copy(posNow);
        p.mesh.lookAt(posNext);
        // 자연스러운 선회 뱅킹(기울기)
        p.mesh.rotateZ(-0.28 * c.dir);

        // 고속 프로펠러 회전
        p.propeller.rotation.z = elapsed * 36.0 + idx;

        // 배너 현수막 펄럭임 애니메이션
        if (p.bannerGeo && p.bannerBaseX) {
          const posAttr = p.bannerGeo.attributes.position;
          for (let i = 0; i < posAttr.count; i++) {
            const zLocal = posAttr.getZ(i); // +17(앞쪽) ~ -17(뒤쪽)
            const distFromFront = (17.0 - zLocal) / 34.0;
            const wave = Math.sin(elapsed * 8.5 - distFromFront * 7.5 + idx) * (0.3 + distFromFront * 1.45);
            posAttr.setX(i, p.bannerBaseX[i] + wave);
          }
          posAttr.needsUpdate = true;
        }

        // 부드럽게 이어지는 하얀 스카이 연기 궤적(Soft Smoke Ribbon) 생성 & 확산
        p.puffTimer += delta;
        if (p.puffTimer >= 0.045) {
          p.puffTimer = 0;
          const pf = p.puffs[p.puffCursor];
          p.puffCursor = (p.puffCursor + 1) % p.puffs.length;
          const tailOffset = new THREE.Vector3(0, 0, -9.2).applyQuaternion(p.mesh.quaternion);
          pf.mesh.position.copy(posNow).add(tailOffset);
          pf.mesh.scale.set(4.2, 4.2, 1);
          pf.age = 0;
          pf.active = true;
          pf.mesh.visible = true;
        }

        p.puffs.forEach((pf) => {
          if (!pf.active) return;
          pf.age += delta;
          const t = pf.age / pf.maxAge;
          if (t >= 1.0) {
            pf.active = false;
            pf.mesh.visible = false;
          } else {
            const s = 4.2 + t * 11.5;
            pf.mesh.scale.set(s, s, 1);
            pf.mat.opacity = (1.0 - t) * (1.0 - t) * 0.36;
          }
        });
      });
    },
    setTimeOfDay(mode) {
      const isNight = mode === 'night';
      const isSunset = mode === 'sunset';
      navGlowMats.forEach((m) => {
        m.opacity = isNight ? 0.95 : isSunset ? 0.65 : 0.25;
      });
    }
  };
}

/* =========================================================================
   10. 도로·중앙 광장·축제 파크를 활기차게 걸어 다니는 리조트 축제 방문객들 (96명)
========================================================================= */
export function createWalkingVisitorsSystem(routeCurves = [], getTerrainHeight = null) {
  const group = new THREE.Group();
  group.name = 'festival_walking_visitors';

  // 공용 경량 지오메트리 (96명 60fps 고성능 렌더링)
  const headGeo = new THREE.SphereGeometry(0.62, 10, 8);
  const torsoGeo = new THREE.CylinderGeometry(0.52, 0.68, 1.55, 8);
  const limbGeo = new THREE.CylinderGeometry(0.18, 0.16, 1.15, 6);
  limbGeo.translate(0, -0.55, 0);
  const armGeo = new THREE.CylinderGeometry(0.15, 0.13, 1.05, 6);
  armGeo.translate(0, -0.45, 0);
  const hatBrimGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.12, 10);
  const hatTopGeo = new THREE.CylinderGeometry(0.52, 0.6, 0.45, 10);
  const miniBalloonGeo = new THREE.SphereGeometry(0.62, 10, 8);
  miniBalloonGeo.scale(1.0, 1.2, 1.0);
  const miniStringGeo = new THREE.CylinderGeometry(0.03, 0.03, 2.2, 4);

  const skinMats = [0xffdfc4, 0xf0c097, 0xd89c6c, 0xffe5cc].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 })
  );
  const shirtMats = [
    0xff2a5f, 0x00b4d8, 0xffbe0b, 0x06d6a0, 0xff6b35,
    0x8338ec, 0xffffff, 0x3a86ff, 0xff5c8a, 0x2ec4b6
  ].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }));
  const pantsMats = [0x1e3a5f, 0x2b3a4a, 0xf5ebe0, 0x3d405b, 0x0077b6].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 })
  );
  const hatMats = [0xffe066, 0xffffff, 0xff4d6d, 0x00b4d8, 0xff9f1c].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 })
  );
  const hairMats = [0x221b18, 0x5c3a21, 0x8d5524, 0xd4a359].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78 })
  );
  const balloonMats = [0xff2a5f, 0xffbe0b, 0x00d4ff, 0x06d6a0, 0xff6b35, 0x9b5de5].map(
    (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.16, clearcoat: 0.9 })
  );
  const whiteStrMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const walkers = [];

  function createVisitorMesh(idx) {
    const person = new THREE.Group();

    const skinM = skinMats[idx % skinMats.length];
    const shirtM = shirtMats[(idx * 3) % shirtMats.length];
    const pantsM = pantsMats[(idx * 5) % pantsMats.length];

    // 상체
    const torso = new THREE.Mesh(torsoGeo, shirtM);
    torso.position.y = 1.95;
    torso.castShadow = true;
    person.add(torso);

    // 머리
    const head = new THREE.Mesh(headGeo, skinM);
    head.position.y = 3.25;
    head.castShadow = true;
    person.add(head);

    // 모자 또는 헤어 캡
    if (idx % 2 === 0) {
      const hm = hatMats[idx % hatMats.length];
      const brim = new THREE.Mesh(hatBrimGeo, hm);
      brim.position.y = 3.68;
      const top = new THREE.Mesh(hatTopGeo, hm);
      top.position.y = 3.92;
      person.add(brim, top);
    } else {
      const hair = new THREE.Mesh(headGeo, hairMats[idx % hairMats.length]);
      hair.scale.set(1.06, 0.85, 1.06);
      hair.position.set(0, 3.42, -0.08);
      person.add(hair);
    }

    // 관절 다리 (걷기 애니메이션)
    const leftLeg = new THREE.Mesh(limbGeo, pantsM);
    leftLeg.position.set(-0.26, 1.22, 0);
    leftLeg.castShadow = true;
    const rightLeg = new THREE.Mesh(limbGeo, pantsM);
    rightLeg.position.set(0.26, 1.22, 0);
    rightLeg.castShadow = true;
    person.add(leftLeg, rightLeg);

    // 관절 팔
    const leftArm = new THREE.Mesh(armGeo, shirtM);
    leftArm.position.set(-0.68, 2.52, 0);
    const rightArm = new THREE.Mesh(armGeo, shirtM);
    rightArm.position.set(0.68, 2.52, 0);
    person.add(leftArm, rightArm);

    // 약 25% 방문객은 손에 알록달록한 축제 풍선을 들고 다님!
    if (idx % 4 === 0) {
      const bStr = new THREE.Mesh(miniStringGeo, whiteStrMat);
      bStr.position.set(0, 0.65, 0.25);
      const bMesh = new THREE.Mesh(miniBalloonGeo, balloonMats[idx % balloonMats.length]);
      bMesh.position.set(0, 2.0, 0.25);
      rightArm.add(bStr, bMesh);
    }

    const scale = 0.88 + (idx % 4) * 0.08;
    person.scale.setScalar(scale);
    return { mesh: person, leftLeg, rightLeg, leftArm, rightArm };
  }

  let vIdx = 0;

  // ---- A. 6개 축제 연결 도로를 양방향으로 활보하는 방문객 54명 ----
  routeCurves.forEach((rc, rIdx) => {
    const countOnRoad = rIdx < 3 ? 8 : 10;
    for (let k = 0; k < countOnRoad; k++) {
      const actor = createVisitorMesh(vIdx);
      group.add(actor.mesh);
      const dir = k % 2 === 0 ? 1 : -1;
      // 도로 양쪽 보행자 레인으로 자연스럽게 분산
      const laneOffset = dir * (1.8 + (k % 3) * 1.15);
      walkers.push({
        type: 'road',
        ...actor,
        curve: rc.curve,
        length: rc.length,
        u0: (k / countOnRoad + (rIdx * 0.13)) % 1.0,
        dir,
        laneOffset,
        speed: (6.2 + (vIdx % 5) * 0.95) / Math.max(40, rc.length),
        walkFreq: 7.2 + (vIdx % 4) * 0.8,
        phase: vIdx * 1.1
      });
      vIdx++;
    }
  });

  // ---- B. 중앙 분수 축제 광장 & 마켓 부스를 거니는 방문객 24명 ----
  for (let k = 0; k < 24; k++) {
    const actor = createVisitorMesh(vIdx);
    group.add(actor.mesh);
    const dir = k % 2 === 0 ? 1 : -1;
    const radius = 15.2 + (k % 6) * 2.25;
    walkers.push({
      type: 'circle',
      ...actor,
      cx: 0,
      cz: 0,
      radius,
      baseY: 0.52,
      ang0: (k / 24) * Math.PI * 2,
      angSpeed: (dir * (5.2 + (k % 4) * 0.7)) / radius,
      walkFreq: 6.8 + (k % 3) * 0.7,
      phase: vIdx * 0.9
    });
    vIdx++;
  }

  // ---- C. 대관람차 파크 & 빅탑 음악 스테이지 주변 축제 관람객 18명 ----
  // 대관람차 둘레 산책객 8명
  for (let k = 0; k < 8; k++) {
    const actor = createVisitorMesh(vIdx);
    group.add(actor.mesh);
    const dir = k % 2 === 0 ? 1 : -1;
    const radius = 18.5 + (k % 3) * 2.6;
    walkers.push({
      type: 'circle',
      ...actor,
      cx: -105,
      cz: 208,
      radius,
      baseY: null,
      ang0: (k / 8) * Math.PI * 2,
      angSpeed: (dir * 4.8) / radius,
      walkFreq: 6.5,
      phase: vIdx * 1.2
    });
    vIdx++;
  }

  // 서커스 뮤직 스테이지 앞에서 환호하며 춤추고 돌아다니는 관객 10명
  for (let k = 0; k < 10; k++) {
    const actor = createVisitorMesh(vIdx);
    group.add(actor.mesh);
    const a = (k / 10) * Math.PI * 2;
    const rad = 18.2 + (k % 3) * 2.4;
    const px = -6 + Math.cos(a) * rad;
    const pz = 202 + Math.sin(a) * rad;
    const py = getTerrainHeight ? getTerrainHeight(px, pz) : 0.0;
    actor.mesh.position.set(px, py, pz);
    actor.mesh.lookAt(-6, py, 202);
    walkers.push({
      type: 'cheer',
      ...actor,
      baseY: py,
      walkFreq: 5.5 + (k % 4) * 0.8,
      phase: vIdx * 0.85
    });
    vIdx++;
  }

  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();

  return {
    group,
    update(elapsed) {
      walkers.forEach((w) => {
        if (w.type === 'road') {
          // 왕복(핑퐁) 순환으로 도로 양 끝에서 자연스럽게 되돌아옴
          const raw = (w.u0 + elapsed * w.speed * w.dir) % 2.0;
          const wrapped = raw < 0 ? raw + 2.0 : raw;
          let u, moveSign;
          if (wrapped <= 1.0) {
            u = wrapped;
            moveSign = 1;
          } else {
            u = 2.0 - wrapped;
            moveSign = -1;
          }
          u = THREE.MathUtils.clamp(u, 0.02, 0.98);
          w.curve.getPointAt(u, pt);
          w.curve.getTangentAt(u, tan);

          const nx = -tan.z;
          const nz = tan.x;
          const px = pt.x + nx * (w.laneOffset * moveSign);
          const pz = pt.z + nz * (w.laneOffset * moveSign);
          const bounce = Math.abs(Math.sin(elapsed * w.walkFreq + w.phase)) * 0.24;

          w.mesh.position.set(px, 0.30 + bounce, pz);
          w.mesh.rotation.y = Math.atan2(tan.x * moveSign, tan.z * moveSign);

          const swing = Math.sin(elapsed * w.walkFreq + w.phase) * 0.62;
          w.leftLeg.rotation.x = swing;
          w.rightLeg.rotation.x = -swing;
          w.leftArm.rotation.x = -swing * 0.75;
          w.rightArm.rotation.x = swing * 0.75;
        } else if (w.type === 'circle') {
          const ang = w.ang0 + elapsed * w.angSpeed;
          const px = w.cx + Math.cos(ang) * w.radius;
          const pz = w.cz + Math.sin(ang) * w.radius;
          const groundY = w.baseY !== null ? w.baseY : (getTerrainHeight ? getTerrainHeight(px, pz) : 0.0);
          const bounce = Math.abs(Math.sin(elapsed * w.walkFreq + w.phase)) * 0.22;

          w.mesh.position.set(px, groundY + bounce, pz);
          const dirSign = w.angSpeed >= 0 ? 1 : -1;
          const tx = -Math.sin(ang) * dirSign;
          const tz = Math.cos(ang) * dirSign;
          w.mesh.rotation.y = Math.atan2(tx, tz);

          const swing = Math.sin(elapsed * w.walkFreq + w.phase) * 0.58;
          w.leftLeg.rotation.x = swing;
          w.rightLeg.rotation.x = -swing;
          w.leftArm.rotation.x = -swing * 0.7;
          w.rightArm.rotation.x = swing * 0.7;
        } else if (w.type === 'cheer') {
          const hop = Math.max(0, Math.sin(elapsed * w.walkFreq + w.phase)) * 0.55;
          w.mesh.position.y = w.baseY + hop;
          const wave = Math.sin(elapsed * (w.walkFreq * 1.4) + w.phase);
          w.leftArm.rotation.x = -2.4 + wave * 0.45;
          w.rightArm.rotation.x = -2.4 - wave * 0.45;
        }
      });
    }
  };
}
