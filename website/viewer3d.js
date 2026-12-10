import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Sky } from 'three/addons/objects/Sky.js';
import {
  createNintendoGrassTexture,
  createResortWaterTexture,
  createStylizedCloud,
  createRealisticSkyClouds,
  createGlowSpriteTexture,
  addGrandAceDomeShell,
  createFloatingBalloonsGroup,
  createFestiveFireworksSystem,
  createSwayingGrassSystem,
  createResortPathwaysSystem,
  createFestivalIslandDecorations,
  createLushFestivalVegetation,
  createSailingBoatsSystem,
  createFestivalAirplanesSystem,
  createWalkingVisitorsSystem
} from './procedural-assets.js';
import { ModelInspectModalViewer } from './model-inspector.js';

/* =========================================================================
   TennisIslandCinematicViewer: 메가 테니스 아일랜드 & 3대 경기장 시네마틱 뷰어
========================================================================= */
class TennisIslandCinematicViewer {
  constructor(canvasContainerId) {
    this.container = document.getElementById(canvasContainerId);
    if (!this.container) return;

    this.clock = new THREE.Clock();
    this.textureLoader = new THREE.TextureLoader();

    this.scene = null;
    this.camera = null;
    this.renderer = null;

    // Groups
    this.islandGroup = new THREE.Group();
    this.leftStadiumGroup = new THREE.Group();
    this.topRightStadiumGroup = new THREE.Group();
    this.bottomRightStadiumGroup = new THREE.Group();

    // 3개 경기장 각각의 중심 좌표 (테니스, 볼링, 검술)
    this.tennisStadiumCenter = new THREE.Vector3(-160, 1.2, 0);
    this.bowlingStadiumCenter = new THREE.Vector3(130, 1.2, -150);
    this.swordStadiumCenter = new THREE.Vector3(130, 1.2, 150);
    this.leftStadiumCenter = this.tennisStadiumCenter;

    // 3개 경기장 전체가 여유롭게 프레임에 안착하는 와이드 시네마틱 앵글
    this.skyCamPos = new THREE.Vector3(25, 205, 435);
    this.skyLookAt = new THREE.Vector3(-30, 20, -10);

    this.currentCamPos = new THREE.Vector3().copy(this.skyCamPos);
    this.targetCamPos = new THREE.Vector3().copy(this.skyCamPos);
    this.currentLookAt = new THREE.Vector3().copy(this.skyLookAt);
    this.targetLookAt = new THREE.Vector3().copy(this.skyLookAt);

    this.scrollProgress = 0;
    this.particles = null;
    this.balloonsSystem = null;
    this.fireworksSystem = null;

    // Time of Day (시간대) 상태 관리
    this.currentTod = 'day'; // 'day' | 'sunset' | 'night'
    this.hemiLight = null;
    this.sunLight = null;
    this.fillLight = null;
    this.skyCanvas = null;
    this.skyCtx = null;
    this.skyTexture = null;

    // 경기장 투광 조명 및 은은한 렌즈 글로우 스프라이트 리스트
    this.stadiumFloodLights = [];
    this.stadiumGlowSprites = [];
    this.stadiumCrownGlowSprites = [];
    this.stadiumCoreLights = [];
    this.stadiumBulbMaterial = null;
    this.stadiumLightMaterials = [];
    this.resortPathways = null;
    this.festivalDecorations = null;
    this.skyClouds = null;
    this.foamRings = [];
    this.sunCoronaSprite = null;
    this.sailingBoatsSystem = null;
    this.airplanesSystem = null;
    this.walkingVisitorsSystem = null;

    this.initScene();
    this.initEmotionalSky();
    this.initVastOceanAndMegaIsland();
    this.initAtmosphereParticles();
    this.initLights();
    this.loadThreeStadiums();
    this.setTimeOfDay('day');
    this.initEventListeners();

    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.add(this.islandGroup);

    // 맑고 쨍한 원경 대기 원근감 (섬·바다·부속섬 전체가 뿌연 안개 없이 쨍하게 보이고 먼 수평선만 부드럽게 융합)
    this.scene.fog = new THREE.Fog(0x3baef8, 2100, 6800);

    const width = window.innerWidth;
    const height = window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 5500);
    this.camera.position.copy(this.skyCamPos);
    this.camera.lookAt(this.skyLookAt);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    // [그래픽 업그레이드] 텍스처 sRGB 색공간 보정 + 최대 이방성 필터링
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const rawLoad = this.textureLoader.load.bind(this.textureLoader);
    this.textureLoader.load = (url, onLoad, onProgress, onError) => {
      const tex = rawLoad(url, onLoad, onProgress, onError);
      if (!/normal/i.test(String(url))) tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      return tex;
    };

    // [그래픽 업그레이드] 후처리: MSAA 4x + HDR 블룸 + 쨍한 시네마틱 컬러 그레이딩
    const rt = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      samples: 4
    });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(width, height);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.24, 0.62, 1.05);
    this.composer.addPass(this.bloomPass);

    // [그래픽 업그레이드] 퍼셉추얼(sRGB 감마 공간) 바이브런스 + 그림자 디테일 보존 필름 S-커브
    this.gradePass = new ShaderPass({
      uniforms: {
        tDiffuse: { value: null },
        tint: { value: new THREE.Vector3(1.02, 1.01, 0.99) },
        shadowTint: { value: new THREE.Vector3(0.0, 0.008, 0.022) },
        sat: { value: 1.18 },
        contrast: { value: 1.08 },
        vignette: { value: 0.05 }
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec3 tint;
        uniform vec3 shadowTint;
        uniform float sat;
        uniform float contrast;
        uniform float vignette;
        varying vec2 vUv;
        void main() {
          vec3 c = max(texture2D(tDiffuse, vUv).rgb, 0.0);
          // 감마(퍼셉추얼) 공간으로 변환 후 대비/채도 보정하여 선형 암부 뭉개짐(Black Crush) 완벽 방지
          vec3 p = pow(c, vec3(1.0 / 2.2));
          float l = dot(p, vec3(0.2126, 0.7152, 0.0722));
          float maxC = max(p.r, max(p.g, p.b));
          float minC = min(p.r, min(p.g, p.b));
          float chroma = maxC - minC;
          float vibBoost = 1.0 + (sat - 1.0) * (1.0 - smoothstep(0.45, 0.98, chroma) * 0.42);
          p = mix(vec3(l), p, vibBoost);
          // 투명하고 시원한 야외 그림자 톤 유지 (어두운 곳을 뭉개지 않고 살려줌)
          p += shadowTint * (1.0 - smoothstep(0.05, 0.55, l));
          p *= tint;
          // 부드러운 퍼셉추얼 S-커브 대비 (중간톤 0.5 기준)
          p = clamp((p - 0.5) * contrast + 0.5, 0.0, 1.8);
          float d = length(vUv - 0.5);
          p *= 1.0 - vignette * smoothstep(0.40, 0.94, d);
          c = pow(max(p, 0.0), vec3(2.2));
          gl_FragColor = vec4(c, 1.0);
        }`
    });
    this.composer.addPass(this.gradePass);
    this.gradeTargets = {
      day:    { tint: [1.02, 1.01, 0.99], shadow: [0.002, 0.012, 0.026], sat: 1.18, contrast: 1.09, vig: 0.05 },
      sunset: { tint: [1.06, 0.98, 0.92], shadow: [0.022, 0.008, 0.032], sat: 1.20, contrast: 1.10, vig: 0.14 },
      night:  { tint: [0.95, 1.01, 1.10], shadow: [0.004, 0.016, 0.044], sat: 1.15, contrast: 1.10, vig: 0.24 }
    };
    this.composer.addPass(new OutputPass());

    // 시간대별 HDR 블룸 (낮은 하이라이트만 깔끔하게 반짝이고, 노을/밤은 축제 조명이 화려하게)
    this.bloomTargets = { day: 0.16, sunset: 0.36, night: 0.78 };
    this.bloomThresholds = { day: 1.22, sunset: 0.92, night: 0.78 };
  }

  /* ACESFilmic 노출에 완벽하게 보정된 고대비 지중해/열대 대기 스카이 셰이더 돔 */
  createCalibratedSkyDome() {
    const skyGeo = new THREE.SphereGeometry(4300, 36, 24);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uZenithColor:  { value: new THREE.Color(0x0046b8) },
        uMidColor:     { value: new THREE.Color(0x0e8bf0) },
        uHorizonColor: { value: new THREE.Color(0x70d8ff) },
        uGroundColor:  { value: new THREE.Color(0x004b94) },
        uSunColor:     { value: new THREE.Color(0xfff1c9) },
        uSunDir:       { value: new THREE.Vector3(0.5, 0.5, 0.5) },
        uSunStrength:  { value: 1.0 }
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uZenithColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uGroundColor;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform float uSunStrength;
        varying vec3 vWorldDir;
        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = dir.y;
          // 수평선 아래는 깊은 바다 반사 컬러, 위는 지중해 코발트 대기 그라디언트
          vec3 col;
          if (h >= 0.0) {
            float tMid = smoothstep(0.0, 0.24, h);
            float tZen = smoothstep(0.18, 0.72, h);
            col = mix(uHorizonColor, uMidColor, tMid);
            col = mix(col, uZenithColor, tZen);
          } else {
            col = mix(uHorizonColor, uGroundColor, smoothstep(0.0, -0.22, h));
          }
          // 태양 방향 미(Mie) 산란 광륜 + 또렷한 태양 원반
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float sunHalo = pow(sunDot, 12.0) * 0.26 * uSunStrength;
          float sunGlow = pow(sunDot, 140.0) * 0.95 * uSunStrength;
          float sunDisc = smoothstep(0.9986, 0.9994, sunDot) * 2.2 * uSunStrength;
          // 수평선 햇빛 산란 띠
          float horizonBand = exp(-abs(h) * 14.0) * pow(sunDot, 3.0) * 0.22 * uSunStrength;
          col += uSunColor * (sunHalo + sunGlow + sunDisc + horizonBand);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    return new THREE.Mesh(skyGeo, skyMat);
  }

  /* 쨍한 열대 코발트 스카이 + 태양 광륜 + 볼륨 뭉게구름 + 밤하늘 별 */
  initEmotionalSky() {
    this.scene.background = null;
    this.sky = this.createCalibratedSkyDome();
    this.scene.add(this.sky);

    // 반사/IBL용 환경맵(PMREM): 보정된 동일 스카이 돔을 캡처하여 과노출 없는 리얼 하늘 반사 생성
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.skyEnvScene = new THREE.Scene();
    this.skyEnv = this.createCalibratedSkyDome();
    this.skyEnvScene.add(this.skyEnv);
    this.envRT = null;
    this.sunDir = new THREE.Vector3();

    // 밤하늘 별
    const starCount = 3500;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const u = Math.random(), v = Math.random() * 0.92 + 0.04;
      const th = u * Math.PI * 2, ph = Math.acos(v);
      const r = 3600;
      starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = r * Math.cos(ph);
      starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xffffff, size: 2.6, sizeAttenuation: false,
      transparent: true, opacity: 0, depthWrite: false, fog: false
    });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.scene.add(this.stars);

    // 태양 광륜 코로나 스프라이트 (실제 태양 방향과 일치하는 리얼 렌즈 글로우)
    const coronaTex = createGlowSpriteTexture();
    this.sunCoronaMat = new THREE.SpriteMaterial({
      map: coronaTex,
      color: 0xfff6d6,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false
    });
    this.sunCoronaSprite = new THREE.Sprite(this.sunCoronaMat);
    this.sunCoronaSprite.scale.set(560, 560, 1);
    this.scene.add(this.sunCoronaSprite);

    // 사실적인 볼륨감의 태양광 뭉게구름 (먼 하늘을 유유히 흘러감)
    this.skyClouds = createRealisticSkyClouds();
    this.cloudsGroup = this.skyClouds.group;
    this.scene.add(this.cloudsGroup);
  }

  /* [그래픽 업그레이드] 실제 하늘 PMREM 환경맵(IBL)을 씬 전체·바다·섬·경기장 재질에 사실적 반사로 적용 */
  applyEnvironmentDetail() {
    if (!this.envRT) return;
    const env = this.envRT.texture;
    this.scene.environment = env;
    const envStrength = this.currentTod === 'day' ? 0.56 : this.currentTod === 'sunset' ? 0.55 : 0.38;
    if ('environmentIntensity' in this.scene) {
      this.scene.environmentIntensity = envStrength;
    }
    if (this.waterMesh) {
      this.waterMesh.material.envMap = env;
      this.waterMesh.material.envMapIntensity = this.currentTod === 'day' ? 0.68 : this.currentTod === 'sunset' ? 1.0 : 0.82;
      this.waterMesh.material.needsUpdate = true;
    }
    this.islandGroup.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) {
          m.envMap = env;
          m.envMapIntensity = envStrength;
          m.needsUpdate = true;
        } else if (m.isMeshPhongMaterial) {
          m.envMap = env;
          m.reflectivity = 0.12;
          m.needsUpdate = true;
        }
      });
    });
  }

  /* 타일링되는 절차적 물결 노말맵 생성 */
  createWaterNormalMap() {
    const N = 256;
    const h = new Float32Array(N * N);
    const waves = [
      [3, 2, 1.0, 0.0], [5, 7, 0.6, 1.3], [9, 4, 0.35, 2.1],
      [12, 11, 0.2, 0.7], [2, 9, 0.5, 3.4], [17, 6, 0.12, 4.2]
    ];
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        let v = 0;
        for (const [fx, fy, a, p] of waves) {
          v += a * Math.sin((x / N) * Math.PI * 2 * fx + (y / N) * Math.PI * 2 * fy + p);
        }
        h[y * N + x] = v;
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = N;
    canvas.height = N;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(N, N);
    const k = 6.0;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const dx = h[y * N + ((x + 1) % N)] - h[y * N + ((x - 1 + N) % N)];
        const dy = h[((y + 1) % N) * N + x] - h[((y - 1 + N) % N) * N + x];
        let nx = -dx * k / N * 10, ny = -dy * k / N * 10, nz = 1;
        const len = Math.hypot(nx, ny, nz);
        nx /= len; ny /= len; nz /= len;
        const i = (y * N + x) * 4;
        img.data[i] = (nx * 0.5 + 0.5) * 255;
        img.data[i + 1] = (ny * 0.5 + 0.5) * 255;
        img.data[i + 2] = (nz * 0.5 + 0.5) * 255;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  /* 입체 조각 3D 열대 축제 섬 + 투명 에메랄드 산호 바다 + 해안 파도 거품 + 랜드마크 & 숲 */
  initVastOceanAndMegaIsland() {
    // 1. 수심 그라디언트가 살아있는 크리스탈 열대 바다 (섬 근처는 맑은 카리브 터콰이즈, 원경은 깊은 코발트 사파이어)
    const oceanGeo = new THREE.PlaneGeometry(11000, 11000, 110, 110);
    const oPos = oceanGeo.attributes.position;
    const oCols = new Float32Array(oPos.count * 3);
    const shallowCol = new THREE.Color(0x28f0ff); // 눈부신 산호초 얕은 물 터콰이즈
    const midCol     = new THREE.Color(0x0c98ed); // 맑고 화사한 지중해 아쿠아 블루
    const deepCol    = new THREE.Color(0x0a5ec2); // 청량한 코발트 블루 원양
    const tmpC = new THREE.Color();

    for (let i = 0; i < oPos.count; i++) {
      const ox = oPos.getX(i);
      const oy = oPos.getY(i); // 회전 전 Y가 월드 -Z
      const dist = Math.hypot(ox, oy);
      if (dist < 640) {
        const t = THREE.MathUtils.clamp((dist - 360) / 280, 0, 1);
        tmpC.copy(shallowCol).lerp(midCol, t);
      } else {
        const t = THREE.MathUtils.clamp((dist - 640) / 1800, 0, 1);
        tmpC.copy(midCol).lerp(deepCol, t);
      }
      oCols[i * 3] = tmpC.r;
      oCols[i * 3 + 1] = tmpC.g;
      oCols[i * 3 + 2] = tmpC.b;
    }
    oceanGeo.setAttribute('color', new THREE.BufferAttribute(oCols, 3));

    const waterTex = createResortWaterTexture();
    const waterNormal = this.createWaterNormalMap();
    waterNormal.repeat.set(76, 76);
    const oceanMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: waterTex,
      normalMap: waterNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.14,
      metalness: 0.06,
      clearcoat: 0.65,
      clearcoatRoughness: 0.08,
      specularIntensity: 0.9,
      envMapIntensity: 0.56,
      transparent: true,
      opacity: 0.97
    });
    this.waterNormalMap = waterNormal;
    this.waterMesh = new THREE.Mesh(oceanGeo, oceanMat);
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.y = -0.85;
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    // 유기적인 해안선 반경 계산 함수
    const getCoastRadius = (theta, baseRadius, noiseScale = 0.14, seed = 2) => {
      const wave =
        Math.sin(theta * 3 + seed) * 0.18 +
        Math.cos(theta * 5 + seed * 1.5) * 0.10 +
        Math.sin(theta * 7 - seed) * 0.05;
      return baseRadius * (1 + wave * noiseScale);
    };

    // 2. 축제 도로 & 중앙 분수 광장 시스템 (지형 평탄화 마스크 계산을 위해 먼저 생성)
    this.resortPathways = createResortPathwaysSystem();
    this.islandGroup.add(this.resortPathways.group);

    // 3대 경기장 & 랜드마크 평탄화 안전 영역
    const stadiumAreas = [
      { x: -160, z: 0,    radius: 95 },
      { x: 130,  z: -150, radius: 94 },
      { x: 130,  z: 150,  radius: 94 }
    ];
    const flatLandmarks = [
      { x: 0,    z: 0,    radius: 48 }, // 중앙 분수 축제 광장
      { x: -105, z: 208,  radius: 26 }, // 대관람차 파크
      { x: -6,   z: 202,  radius: 25 }, // 페스티벌 빅탑 스테이지
      { x: -242, z: -172, radius: 18 }  // 해안 등대
    ];

    // 메인 섬 3D 지형 높이 함수 (경기장/도로/광장은 y=0 완벽 평탄, 외곽 빈 초원은 완만한 자연 구릉 + 해변 경사)
    const getMainIslandHeight = (x, z) => {
      const r = Math.hypot(x, z);
      const theta = Math.atan2(z, x);
      const coastR = getCoastRadius(theta, 412, 0.16, 2.2);
      const rn = r / coastR;

      // 해안선 모래사장 -> 수중 경사 (rn: 0.85 ~ 1.0)
      if (rn >= 0.85) {
        const t = THREE.MathUtils.clamp((rn - 0.85) / 0.15, 0, 1);
        const s = t * t * (3 - 2 * t);
        return -s * 2.45;
      }

      // 평탄화 가중치 계산 (경기장, 도로, 랜드마크 근처는 0으로 부드럽게 블렌딩)
      let hillMask = 1.0;
      for (const sc of stadiumAreas) {
        const d = Math.hypot(x - sc.x, z - sc.z);
        if (d < sc.radius + 26) {
          hillMask *= THREE.MathUtils.smoothstep(d, sc.radius - 4, sc.radius + 26);
        }
      }
      for (const lm of flatLandmarks) {
        const d = Math.hypot(x - lm.x, z - lm.z);
        if (d < lm.radius + 22) {
          hillMask *= THREE.MathUtils.smoothstep(d, lm.radius - 2, lm.radius + 22);
        }
      }
      if (this.resortPathways && this.resortPathways.isPointOnRoad(x, z, 15.0)) {
        hillMask = 0.0;
      }
      // 해안선 직전에는 다시 완만하게 낮아짐
      hillMask *= 1.0 - THREE.MathUtils.smoothstep(rn, 0.72, 0.85);

      if (hillMask <= 0.001) return 0.0;

      // 자연스러운 다중 파동 리조트 언덕 (최대 높이 ~7.5유닛)
      const hNoise =
        Math.sin(x * 0.014 + 0.6) * Math.cos(z * 0.015 - 0.4) * 4.2 +
        Math.sin((x + z) * 0.022) * 2.0 +
        Math.cos((x - z) * 0.018) * 1.4 +
        2.4;
      return Math.max(0.0, hNoise) * hillMask;
    };

    // 3. 고해상도 입체 3D 메인 섬 지형 메쉬 (월드 UV 정규화 + 잔디/모래 2텍스처 스플래팅 + NaN 완벽 수정)
    const buildSculptedIslandMesh = (baseR, noiseScale, seed, radialSegs, angularSegs, heightFn, isSubIsland = false) => {
      const positions = [];
      const uvs = [];
      const colors = [];
      const beachMasks = [];
      const indices = [];

      const grassLush   = new THREE.Color(0x4cc43b); // 싱그럽고 화사한 여름 리조트 잔디
      const grassDeep   = new THREE.Color(0x2d9432); // 깊은 에메랄드 그린
      const grassSunlit = new THREE.Color(0x82de48); // 햇살 받는 언덕 능선 잔디
      const sandDry     = new THREE.Color(0xfce3b6); // 눈부신 열대 백사장
      const sandWet     = new THREE.Color(0xd8b077); // 물에 젖은 해안선 모래
      const cTmp = new THREE.Color();

      // ★ 핵심 버그 수정: 중심 버텍스에도 rn=0 전달 (부속 섬 NaN 경계구 & 블룸 검정 아티팩트 완벽 제거!)
      const cy0 = heightFn(0, 0, 0);
      positions.push(0, Number.isFinite(cy0) ? cy0 : 0, 0);
      uvs.push(0, 0);
      colors.push(grassLush.r, grassLush.g, grassLush.b);
      beachMasks.push(0.0);

      for (let ri = 1; ri <= radialSegs; ri++) {
        const rn = ri / radialSegs;
        const rnCurved = Math.pow(rn, 0.88);
        for (let ai = 0; ai < angularSegs; ai++) {
          const theta = (ai / angularSegs) * Math.PI * 2;
          const coastR = getCoastRadius(theta, baseR, noiseScale, seed);
          const r = rnCurved * coastR;
          const x = Math.cos(theta) * r;
          const z = Math.sin(theta) * r;
          const rawY = heightFn(x, z, rnCurved);
          const y = Number.isFinite(rawY) ? rawY : 0;

          positions.push(x, y, z);
          uvs.push(x / 34.0, z / 34.0);

          const stripe = Math.sin((x + z) * 0.042) * 0.5 + 0.5;
          const patch = Math.sin(x * 0.017) * Math.cos(z * 0.019) * 0.5 + 0.5;
          cTmp.copy(grassDeep).lerp(grassLush, 0.35 + stripe * 0.42);
          cTmp.lerp(grassSunlit, patch * 0.25 + THREE.MathUtils.clamp(y / 10.0, 0, 0.42));

          const beachStart = isSubIsland ? 0.76 : 0.815;
          let bt = 0.0;
          if (rnCurved > beachStart) {
            bt = THREE.MathUtils.smoothstep(rnCurved, beachStart, beachStart + 0.075);
            const wetT = THREE.MathUtils.smoothstep(rnCurved, beachStart + 0.095, 0.99);
            const sandC = sandDry.clone().lerp(sandWet, wetT);
            cTmp.lerp(sandC, bt);
          }
          colors.push(cTmp.r, cTmp.g, cTmp.b);
          beachMasks.push(bt);
        }
      }

      for (let ai = 0; ai < angularSegs; ai++) {
        const next = (ai + 1) % angularSegs;
        indices.push(0, 1 + next, 1 + ai);
      }
      for (let ri = 1; ri < radialSegs; ri++) {
        const rStart = 1 + (ri - 1) * angularSegs;
        const nStart = 1 + ri * angularSegs;
        for (let ai = 0; ai < angularSegs; ai++) {
          const next = (ai + 1) % angularSegs;
          const a = rStart + ai, b = rStart + next;
          const c = nStart + ai, d = nStart + next;
          indices.push(a, b, d,  a, d, c);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geo.setAttribute('aBeachMask', new THREE.Float32BufferAttribute(beachMasks, 1));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    const grassTex = this.textureLoader.load('assets/textures/grass_diffuse.jpg');
    grassTex.wrapS = THREE.RepeatWrapping;
    grassTex.wrapT = THREE.RepeatWrapping;
    const grassNormal = this.textureLoader.load('assets/textures/grass_normal.jpg');
    grassNormal.wrapS = THREE.RepeatWrapping;
    grassNormal.wrapT = THREE.RepeatWrapping;
    const sandTex = this.textureLoader.load('assets/textures/sand_diffuse.jpg');
    sandTex.wrapS = THREE.RepeatWrapping;
    sandTex.wrapT = THREE.RepeatWrapping;

    const islandTerrainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: grassTex,
      normalMap: grassNormal,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 0.84,
      metalness: 0.0
    });

    // 잔디(grass_diffuse)와 해변 모래(sand_diffuse)의 리얼 2텍스처 스플래팅 셰이더
    islandTerrainMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSandMap = { value: sandTex };
      shader.vertexShader = `
        attribute float aBeachMask;
        varying float vBeachMask;
        ${shader.vertexShader}
      `.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vBeachMask = aBeachMask;
        `
      );
      shader.fragmentShader = `
        uniform sampler2D uSandMap;
        varying float vBeachMask;
        ${shader.fragmentShader}
      `.replace(
        '#include <map_fragment>',
        `
        #ifdef USE_MAP
          vec4 grassSample = texture2D( map, vMapUv );
          vec4 sandSample = texture2D( uSandMap, vMapUv * 1.45 );
          vec4 sampledDiffuseColor = mix( grassSample, sandSample, clamp(vBeachMask, 0.0, 1.0) );
          diffuseColor *= sampledDiffuseColor;
        #endif
        `
      );
    };

    const mainIslandGeo = buildSculptedIslandMesh(412, 0.16, 2.2, 46, 144, (x, z) => getMainIslandHeight(x, z), false);
    const mainIslandMesh = new THREE.Mesh(mainIslandGeo, islandTerrainMat);
    mainIslandMesh.receiveShadow = true;
    mainIslandMesh.castShadow = true;
    this.islandGroup.add(mainIslandMesh);

    // 3.5 해안선 찰랑이는 하얀 파도 거품 링 & 얕은 라군 글로우 (Coastal Surf Foam)
    const createFoamBand = (baseR, noiseScale, seed, cx = 0, cz = 0) => {
      const segs = 128;
      const fPos = [];
      const fCols = [];
      const fIdx = [];
      const foamCol = new THREE.Color(0xffffff);
      const aquaCol = new THREE.Color(0x5ef2ff);

      for (let i = 0; i <= segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        const rMid = getCoastRadius(th, baseR, noiseScale, seed) * 0.945;
        const rIn = rMid - 6.5;
        const rOut = rMid + 14.0;
        const cos = Math.cos(th), sin = Math.sin(th);

        fPos.push(cos * rIn,  0, sin * rIn);
        fPos.push(cos * rMid, 0, sin * rMid);
        fPos.push(cos * rOut, 0, sin * rOut);

        fCols.push(foamCol.r, foamCol.g, foamCol.b);
        fCols.push(foamCol.r, foamCol.g, foamCol.b);
        fCols.push(aquaCol.r, aquaCol.g, aquaCol.b);
      }
      for (let i = 0; i < segs; i++) {
        const a = i * 3, b = a + 1, c = a + 2;
        const d = a + 3, e = a + 4, f = a + 5;
        fIdx.push(a, d, b,  b, d, e);
        fIdx.push(b, e, c,  c, e, f);
      }
      const fGeo = new THREE.BufferGeometry();
      fGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
      fGeo.setAttribute('color', new THREE.Float32BufferAttribute(fCols, 3));
      fGeo.setIndex(fIdx);

      const fMat = new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.42,
        depthWrite: false
      });
      const fMesh = new THREE.Mesh(fGeo, fMat);
      fMesh.position.set(cx, -0.72, cz);
      this.islandGroup.add(fMesh);
      this.foamRings.push({ mesh: fMesh, mat: fMat, baseScale: 1.0, phase: seed });
    };
    createFoamBand(412, 0.16, 2.2, 0, 0);

    // 4. 바람에 물결치는 5,200개 3D 잔디 & 들꽃 풀밭 (버그 수정 완료 + 지형 높이 완벽 밀착)
    this.swayingGrassSystem = createSwayingGrassSystem(
      stadiumAreas,
      (x, z) => this.resortPathways.isPointOnRoad(x, z, 2.2),
      getMainIslandHeight
    );
    this.islandGroup.add(this.swayingGrassSystem.mesh);

    // 4.5 축제 섬 랜드마크 & 해안 리조트 데코레이션 (대관람차, 빅탑 스테이지, 등대, 마리나 부두, 비치 파라솔, 해안 바위)
    this.festivalDecorations = createFestivalIslandDecorations(getMainIslandHeight);
    this.islandGroup.add(this.festivalDecorations.group);

    // 4.7 풍성한 다종 열대 활엽수 & 개화 꽃나무(Flame Tree) & 꽃 관목 군락
    const lushVegetation = createLushFestivalVegetation(
      stadiumAreas,
      (x, z, m) => this.resortPathways.isPointOnRoad(x, z, m),
      getMainIslandHeight
    );
    this.islandGroup.add(lushVegetation);

    // 5. 주변을 둘러싼 입체 열대 부속 섬 5개 (언덕 + 백사장 + 파도 거품)
    const subIslands = [
      { x: -465, z: -265, r: 92,  seed: 4 },
      { x: -415, z: 325,  r: 105, seed: 5 },
      { x: 405,  z: -330, r: 115, seed: 6 },
      { x: 450,  z: 275,  r: 95,  seed: 7 },
      { x: 15,   z: 495,  r: 82,  seed: 8 }
    ];

    subIslands.forEach((isle) => {
      const subGeo = buildSculptedIslandMesh(
        isle.r, 0.14, isle.seed, 20, 64,
        (x, z, rn) => {
          if (rn >= 0.78) {
            const t = THREE.MathUtils.clamp((rn - 0.78) / 0.22, 0, 1);
            return -t * t * 2.5;
          }
          const dome = Math.cos((rn / 0.78) * Math.PI * 0.5);
          return dome * (9.5 + (isle.seed % 3) * 3.0) + Math.sin(x * 0.04) * Math.cos(z * 0.04) * 1.8;
        },
        true
      );
      const subMesh = new THREE.Mesh(subGeo, islandTerrainMat);
      subMesh.position.set(isle.x, 0, isle.z);
      subMesh.receiveShadow = true;
      subMesh.castShadow = true;
      this.islandGroup.add(subMesh);
      createFoamBand(isle.r, 0.14, isle.seed, isle.x, isle.z);
    });

    // 6. 리얼 3D 열대 야자수 가로수, 숲 & 부속 섬 야자수 (palm_tree.glb + tropical_tree.glb)
    const gltfLoader = new GLTFLoader();
    const landmarkAvoid = [
      { x: -105, z: 208, r: 26 },
      { x: -6,   z: 202, r: 25 },
      { x: -242, z: -172, r: 18 }
    ];
    const isNearLandmark = (x, z) => landmarkAvoid.some((lm) => Math.hypot(x - lm.x, z - lm.z) < lm.r);

    gltfLoader.load('assets/models/trees/palm_tree.glb', (gltf) => {
      const palmTemplate = gltf.scene;
      palmTemplate.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.roughness = 0.52;
            child.material.side = THREE.DoubleSide;
          }
        }
      });

      // 6-A. 도로변 & 광장 야자수 가로수
      if (this.resortPathways && this.resortPathways.roadsideTreePositions) {
        this.resortPathways.roadsideTreePositions.forEach((pos) => {
          const distToLeft = Math.hypot(pos.x - (-160), pos.z);
          const distToTopRight = Math.hypot(pos.x - 130, pos.z - (-150));
          const distToBottomRight = Math.hypot(pos.x - 130, pos.z - 150);
          if (distToLeft < 88 || distToTopRight < 86 || distToBottomRight < 86) return;
          if (isNearLandmark(pos.x, pos.z)) return;

          const ty = getMainIslandHeight(pos.x, pos.z);
          const treeInstance = palmTemplate.clone(true);
          const scale = 2.9 + Math.random() * 1.45;
          treeInstance.scale.set(scale, scale * (0.92 + Math.random() * 0.28), scale);
          treeInstance.position.set(pos.x, ty - 0.15, pos.z);
          treeInstance.rotation.y = Math.random() * Math.PI * 2;
          treeInstance.rotation.z = (Math.random() - 0.5) * 0.14;
          this.islandGroup.add(treeInstance);
        });
      }

      // 6-B. 섬 전역 해안가 및 리조트 언덕 야자수 군락 (풍성하게 125그루)
      for (let i = 0; i < 145; i++) {
        const angle = Math.random() * Math.PI * 2;
        const r = 75 + Math.pow(Math.random(), 0.72) * 290;
        const tx = Math.cos(angle) * r;
        const tz = Math.sin(angle) * r;

        const distToLeft = Math.hypot(tx - (-160), tz);
        const distToTopRight = Math.hypot(tx - 130, tz - (-150));
        const distToBottomRight = Math.hypot(tx - 130, tz - 150);
        if (distToLeft < 96 || distToTopRight < 94 || distToBottomRight < 94) continue;
        if (isNearLandmark(tx, tz)) continue;
        if (this.resortPathways && this.resortPathways.isPointOnRoad(tx, tz, 9.5)) continue;

        const ty = getMainIslandHeight(tx, tz);
        if (ty < -0.5) continue;

        const treeInstance = palmTemplate.clone(true);
        const scale = 3.1 + Math.random() * 2.0;
        treeInstance.scale.set(scale, scale * (0.9 + Math.random() * 0.3), scale);
        treeInstance.position.set(tx, ty - 0.2, tz);
        treeInstance.rotation.y = Math.random() * Math.PI * 2;
        treeInstance.rotation.z = (Math.random() - 0.5) * 0.16;
        this.islandGroup.add(treeInstance);
      }

      // 6-C. 주변 부속 섬 5곳에도 아기자기한 야자수 숲 배치
      subIslands.forEach((isle) => {
        for (let k = 0; k < 7; k++) {
          const a = (k / 7) * Math.PI * 2 + Math.random() * 0.4;
          const dist = (0.18 + Math.random() * 0.42) * isle.r;
          const sx = isle.x + Math.cos(a) * dist;
          const sz = isle.z + Math.sin(a) * dist;
          const rn = dist / isle.r;
          const sy = Math.cos((rn / 0.78) * Math.PI * 0.5) * (9.5 + (isle.seed % 3) * 3.0);
          const treeInstance = palmTemplate.clone(true);
          const scale = 3.2 + Math.random() * 1.8;
          treeInstance.scale.set(scale, scale, scale);
          treeInstance.position.set(sx, sy - 0.5, sz);
          treeInstance.rotation.y = Math.random() * Math.PI * 2;
          treeInstance.rotation.z = (Math.random() - 0.5) * 0.18;
          this.islandGroup.add(treeInstance);
        }
      });
    }, undefined, (err) => {
      console.error('Failed to load palm_tree.glb:', err);
    });

    // 7. 바다 위를 실제로 항해하는 유람선 · 럭셔리 세일링 요트 · 스피드보트 선단
    this.sailingBoatsSystem = createSailingBoatsSystem();
    this.boatsGroup = this.sailingBoatsSystem.group;
    this.scene.add(this.boatsGroup);

    // 8. 도로·중앙 축제 광장·대관람차·스테이지를 활기차게 걸어 다니는 축제 방문객 96명
    this.walkingVisitorsSystem = createWalkingVisitorsSystem(
      this.resortPathways ? this.resortPathways.routeCurves : [],
      getMainIslandHeight
    );
    this.islandGroup.add(this.walkingVisitorsSystem.group);
  }

  initAtmosphereParticles() {
    // 1. 닌텐도 스위치 스포츠 감성 알록달록 하늘 풍선 & 열기구 (Floating Balloons)
    this.balloonsSystem = createFloatingBalloonsGroup();
    this.islandGroup.add(this.balloonsSystem.group);

    // 2. 하늘에 쉼 없이 펑펑 터지는 축제 폭죽 (Continuous Fireworks)
    this.fireworksSystem = createFestiveFireworksSystem();
    this.scene.add(this.fireworksSystem.group);

    // 3. 하늘을 선회하는 축제 프로펠러 비행기 편대 (스카이 배너 & 연기 궤적)
    this.airplanesSystem = createFestivalAirplanesSystem();
    this.scene.add(this.airplanesSystem.group);
  }

  /* 사실적인 태양 직사광 + 하늘 바운스 + 고해상도 크리스피 섀도우 라이팅 */
  initLights() {
    const hemiLight = new THREE.HemisphereLight(0x5ec8ff, 0x3b7a38, 0.92);
    this.scene.add(hemiLight);
    this.hemiLight = hemiLight;

    const sunLight = new THREE.DirectionalLight(0xfff1d4, 3.6);
    sunLight.position.set(240, 390, 260);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 4096;
    sunLight.shadow.mapSize.height = 4096;
    sunLight.shadow.radius = 2.0;
    sunLight.shadow.camera.near = 60;
    sunLight.shadow.camera.far = 1150;
    sunLight.shadow.bias = -0.00035;
    sunLight.shadow.normalBias = 0.08;
    const d = 395;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    this.scene.add(sunLight);
    this.sunLight = sunLight;

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.36);
    fillLight.position.set(-240, 170, -240);
    this.scene.add(fillLight);
    this.fillLight = fillLight;

    // 조명 전구 발광 머티리얼
    this.stadiumBulbMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.1,
      roughness: 0.1,
      metalness: 0.1
    });
  }

  /* =========================================================================
     스타디움 조명 타워 & 렌즈 글로우 스프라이트 (Fake Glow Sprite)
     - 부자연스러운 스팟라이트/빛기둥/바닥 스팟 경계선 제거!
     - 램프 헤드에 은은한 글로우 스프라이트로 실제 불빛이 켜진 듯한 자연스러운 효과
     - 부드러운 무지향성 주변광(PointLight)으로 관중석과 코트를 화사하게 유지
  ========================================================================= */
  addStadiumLightingSystem(stadiumUnit) {
    const towerConfigs = [
      { x: -24, z: -33, rotY: Math.PI * 0.25 },
      { x:  24, z: -33, rotY: -Math.PI * 0.25 },
      { x: -24, z:  33, rotY: Math.PI * 0.75 },
      { x:  24, z:  33, rotY: -Math.PI * 0.75 },
    ];

    const poleGeo = new THREE.CylinderGeometry(0.38, 0.62, 18, 12);
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.35,
      metalness: 0.75
    });

    const headGeo = new THREE.BoxGeometry(4.4, 2.2, 1.3);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.3,
      metalness: 0.8
    });

    const visorGeo = new THREE.BoxGeometry(4.6, 0.35, 1.6);
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.2,
      metalness: 0.9
    });

    const bulbGeo = new THREE.SphereGeometry(0.55, 12, 12);
    const glowTex = createGlowSpriteTexture();

    // 0. 스타디움 돔 상부 오큘러스 크라운 글로우 스프라이트 (멀리서 봐도 어둡지 않은 몽환적인 아레나 헤일로)
    const crownGlowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const crownGlowSprite = new THREE.Sprite(crownGlowMat);
    crownGlowSprite.position.set(0, 52, 0);
    crownGlowSprite.scale.set(45.0, 45.0, 1.0);
    stadiumUnit.add(crownGlowSprite);
    this.stadiumCrownGlowSprites.push({ sprite: crownGlowSprite, mat: crownGlowMat });

    // 0.5. 스타디움 내부 코트 코어 조명 (PointLight: 오큘러스 천장 위로 빛이 솟아오름)
    const coreLight = new THREE.PointLight(0xfffae6, 0.1, 150, 1.0);
    coreLight.position.set(0, 22, 0);
    stadiumUnit.add(coreLight);
    this.stadiumCoreLights.push(coreLight);

    towerConfigs.forEach((cfg) => {
      const tower = new THREE.Group();
      tower.position.set(cfg.x, 8, cfg.z);
      tower.rotation.y = cfg.rotY;

      // 1. 견고한 수직 라이트 마운트 폴 (y: 0 ~ 18)
      const pole = new THREE.Mesh(poleGeo, metalMat);
      pole.position.y = 9;
      pole.castShadow = true;
      tower.add(pole);

      // 2. 조명 타워 헤드 (y: 18 위치, 코트 안쪽을 향해 38도 아래로 숙임)
      const headGroup = new THREE.Group();
      headGroup.position.y = 18;
      headGroup.rotation.x = 0.38;

      const headBox = new THREE.Mesh(headGeo, headMat);
      headGroup.add(headBox);

      // 상단 바이저 (차광판 엣지 캡)
      const visor = new THREE.Mesh(visorGeo, visorMat);
      visor.position.set(0, 1.15, 0.15);
      headGroup.add(visor);

      // 3. 고휘도 4구 LED 램프 전구
      const bulbPositions = [
        { x: -1.3, y: 0.45 },
        { x:  1.3, y: 0.45 },
        { x: -1.3, y: -0.45 },
        { x:  1.3, y: -0.45 },
      ];

      bulbPositions.forEach((bp) => {
        const bulb = new THREE.Mesh(bulbGeo, this.stadiumBulbMaterial);
        bulb.position.set(bp.x, bp.y, 0.65);
        headGroup.add(bulb);
      });

      // 4. 부드러운 옴니 주변광 PointLight (경계선 없는 자연스러운 광원)
      const floodLight = new THREE.PointLight(0xfffae6, 0.05, 110, 1.2);
      floodLight.position.set(0, 0, 1.5);
      headGroup.add(floodLight);
      this.stadiumFloodLights.push(floodLight);

      // 5. ★★★ 렌즈 글로우 스프라이트 (Fake Glow Sprite) ★★★
      // 카메라 각도에 상관없이 조명 램프가 영롱하게 켜진 느낌을 주는 부드러운 글로우
      const glowMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const glowSprite = new THREE.Sprite(glowMat);
      glowSprite.position.set(0, 0, 1.8);
      glowSprite.scale.set(6.0, 6.0, 1.0);
      headGroup.add(glowSprite);
      this.stadiumGlowSprites.push({ sprite: glowSprite, mat: glowMat });

      tower.add(headGroup);
      stadiumUnit.add(tower);
    });
  }

  /* 시간대 (Time of Day) 3단 순환 전환 시스템: day ➔ sunset ➔ night ➔ day */
  /* =========================================================================
     시간대 부드러운 전환 (기본 2초)
     - 최종 값은 기존 _applyTimeOfDay 가 계산하고, 그 직전/직후 값을 스냅샷으로 찍어
       animate() 에서 from → to 로 보간한다. (하늘/태양/조명/안개/바다/경기장 불빛 등)
  ========================================================================= */
  _collectTweenables() {
    const list = [];
    const num = (o, p) => { if (o && typeof o[p] === 'number') list.push({ t: 'n', o, p }); };
    const col = (c) => { if (c && c.isColor) list.push({ t: 'c', c }); };
    const vec = (v) => { if (v && v.isVector3) list.push({ t: 'v', v }); };

    if (this.sky && this.sky.material && this.sky.material.uniforms) {
      const u = this.sky.material.uniforms;
      col(u.uZenithColor.value);
      col(u.uMidColor.value);
      col(u.uHorizonColor.value);
      col(u.uGroundColor.value);
      col(u.uSunColor.value);
      vec(u.uSunDir.value);
      num(u.uSunStrength, 'value');
    }
    if (this.renderer) num(this.renderer, 'toneMappingExposure');
    if (this.starMat) num(this.starMat, 'opacity');

    if (this.hemiLight) { col(this.hemiLight.color); col(this.hemiLight.groundColor); num(this.hemiLight, 'intensity'); }
    [this.sunLight, this.fillLight].forEach((l) => {
      if (!l) return;
      col(l.color); num(l, 'intensity'); vec(l.position);
    });
    if (this.scene.fog) col(this.scene.fog.color);
    if (this.waterMesh) {
      const m = this.waterMesh.material;
      col(m.color); num(m, 'roughness'); num(m, 'specularIntensity');
    }

    const light = (l) => { col(l.color); num(l, 'intensity'); num(l, 'distance'); };
    const glow = (it) => { col(it.mat.color); num(it.mat, 'opacity'); vec(it.sprite.scale); };
    this.stadiumFloodLights.forEach(light);
    this.stadiumCoreLights.forEach(light);
    this.stadiumGlowSprites.forEach(glow);
    this.stadiumCrownGlowSprites.forEach(glow);

    if (this.resortPathways) {
      const lb = this.resortPathways.lampBulbMaterial;
      if (lb) { col(lb.emissive); num(lb, 'emissiveIntensity'); }
      const fb = this.resortPathways.fairyBulbMaterial;
      if (fb) { col(fb.emissive); num(fb, 'emissiveIntensity'); }
      if (this.resortPathways.fountainLight) light(this.resortPathways.fountainLight);
      if (this.resortPathways.fountainGlowMat) {
        col(this.resortPathways.fountainGlowMat.color);
        num(this.resortPathways.fountainGlowMat, 'opacity');
      }
      (this.resortPathways.streetLamps || []).forEach((lamp) => {
        if (lamp.glowMat) { col(lamp.glowMat.color); num(lamp.glowMat, 'opacity'); }
        if (lamp.sprite) vec(lamp.sprite.scale);
        if (lamp.light) light(lamp.light);
      });
      (this.resortPathways.fairyGlowSprites || []).forEach((fg) => {
        if (fg.glowMat) num(fg.glowMat, 'opacity');
      });
      (this.resortPathways.festivalBoothLanterns || []).forEach((bl) => {
        if (bl.glowMat) num(bl.glowMat, 'opacity');
      });
    }
    if (this.sunCoronaMat) {
      col(this.sunCoronaMat.color);
      num(this.sunCoronaMat, 'opacity');
    }
    if (this.stadiumBulbMaterial) { col(this.stadiumBulbMaterial.emissive); num(this.stadiumBulbMaterial, 'emissiveIntensity'); }
    this.stadiumLightMaterials.forEach((m) => { col(m.emissive); num(m, 'emissiveIntensity'); });
    this.islandGroup.traverse((child) => {
      if (child.isMesh && (child.name || '').toLowerCase().includes('stadium_led_ring')) col(child.material.color);
    });
    return list;
  }

  _snapshotTweenables(list) {
    return list.map((it) => (it.t === 'n' ? it.o[it.p] : it.t === 'c' ? it.c.clone() : it.v.clone()));
  }

  _writeTweenables(list, a, b, k) {
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      if (it.t === 'n') it.o[it.p] = a[i] + (b[i] - a[i]) * k;
      else if (it.t === 'c') it.c.copy(a[i]).lerp(b[i], k);
      else it.v.copy(a[i]).lerp(b[i], k);
    }
  }

  setTimeOfDay(mode = 'day', duration = 2.0) {
    // 최초 1회(초기화)는 즉시 적용
    if (!this._todReady) {
      this._applyTimeOfDay(mode);
      this._todReady = true;
      return;
    }
    if (mode === this.currentTod && !this._todTween) return;

    const items = this._collectTweenables();
    const from = this._snapshotTweenables(items); // 진행 중인 전환이 있으면 그 중간값이 시작점
    this._todTween = null;

    this._applyTimeOfDay(mode);                   // 최종값 계산 (환경맵/별/그림자 방향 등 포함)
    const to = this._snapshotTweenables(items);

    if (duration <= 0) return;
    this._writeTweenables(items, from, to, 0);    // 시작점으로 되돌리고 서서히 이동
    this._todTween = { items, from, to, t: 0, dur: duration };
  }

  cycleTimeOfDay() {
    const modes = ['day', 'sunset', 'night'];
    const nextIdx = (modes.indexOf(this.currentTod) + 1) % modes.length;
    this.setTimeOfDay(modes[nextIdx]);
    return this.currentTod;
  }

  _applyTimeOfDay(mode = 'day') {
    this.currentTod = mode;

    // 0. 보정된 물리 대기 스카이 돔 (과노출 없이 깊고 쨍한 코발트 낮 / 황금 노을 / 별빛 야경)
    if (this.sky) {
      const P = {
        day: {
          elev: 35, azim: 118, exp: 1.12, sunStr: 1.0,
          zenith: 0x0456cf, mid: 0x1999f7, horizon: 0x8ce2ff, ground: 0x0b64ba, sunCol: 0xfff5d4
        },
        sunset: {
          elev: 10.5, azim: 214, exp: 1.08, sunStr: 1.2,
          zenith: 0x261d6e, mid: 0xb83b7a, horizon: 0xff8c42, ground: 0x4b2352, sunCol: 0xffbf5c
        },
        night: {
          elev: -10, azim: 150, exp: 1.04, sunStr: 0.0,
          zenith: 0x030a22, mid: 0x091c45, horizon: 0x163678, ground: 0x030c24, sunCol: 0x7aaeff
        }
      }[mode] || null;

      if (P) {
        const phi = THREE.MathUtils.degToRad(90 - P.elev);
        const theta = THREE.MathUtils.degToRad(P.azim);
        this.sunDir.setFromSphericalCoords(1, phi, theta);
        [this.sky, this.skyEnv].forEach((sk) => {
          const u = sk.material.uniforms;
          u.uZenithColor.value.setHex(P.zenith);
          u.uMidColor.value.setHex(P.mid);
          u.uHorizonColor.value.setHex(P.horizon);
          u.uGroundColor.value.setHex(P.ground);
          u.uSunColor.value.setHex(P.sunCol);
          u.uSunDir.value.copy(this.sunDir);
          u.uSunStrength.value = P.sunStr;
        });
        if (this.renderer) this.renderer.toneMappingExposure = P.exp;
        if (this.starMat) this.starMat.opacity = mode === 'night' ? 0.95 : 0;

        // 태양 코로나 위치 & 색상 동기화
        if (this.sunCoronaSprite && this.sunCoronaMat) {
          this.sunCoronaSprite.position.copy(this.sunDir).multiplyScalar(2950);
          if (mode === 'day') {
            this.sunCoronaMat.color.setHex(0xfff5d0);
            this.sunCoronaMat.opacity = 0.62;
          } else if (mode === 'sunset') {
            this.sunCoronaMat.color.setHex(0xff8c38);
            this.sunCoronaMat.opacity = 0.92;
          } else {
            this.sunCoronaMat.opacity = 0.0;
          }
        }

        // 사실적 뭉게구름 시간대별 채색
        if (this.skyClouds) {
          if (mode === 'day') this.skyClouds.setTimeOfDayTint(0xffffff, 0.95);
          else if (mode === 'sunset') this.skyClouds.setTimeOfDayTint(0xff9e66, 0.92);
          else this.skyClouds.setTimeOfDayTint(0x203568, 0.28);
        }

        // 태양 광원 방향을 하늘의 태양과 일치 (낮은 입체적인 31도 측광 그림자!)
        if (this.sunLight) {
          if (mode === 'night') {
            this.sunLight.position.set(-140, 260, -380);
            if (this.fillLight) this.fillLight.position.set(220, 160, 340);
          } else {
            this.sunLight.position.copy(this.sunDir).multiplyScalar(490);
            if (this.fillLight) this.fillLight.position.set(-260, 160, -220);
          }
        }

        if (this.pmrem) {
          if (this.envRT) this.envRT.dispose();
          this.envRT = this.pmrem.fromScene(this.skyEnvScene, 0.02);
          this.applyEnvironmentDetail();
        }
      }
    }

    // 1. 스카이 캔버스 그라디언트 갱신 (레거시, 대기 하늘 사용 시 미표시)
    if (false && this.skyCanvas && this.skyCtx && this.skyTexture) {
      const ctx = this.skyCtx;
      const grad = ctx.createLinearGradient(0, 0, 0, 512);

      if (mode === 'day') {
        grad.addColorStop(0, '#004ea8');    // Deep Vivid Nintendo Cobalt
        grad.addColorStop(0.32, '#0284c7'); // Mediterranean Azure
        grad.addColorStop(0.65, '#38bdf8'); // Sparkling Tropical Cyan
        grad.addColorStop(0.86, '#bae6fd'); // Soft Pastel Horizon
        grad.addColorStop(0.94, '#fed7aa'); // Warm Golden Sunset Tint
        grad.addColorStop(1, '#ffffff');    // Brilliant Horizon
      } else if (mode === 'sunset') {
        grad.addColorStop(0, '#2e0854');    // Deep Twilight Violet
        grad.addColorStop(0.25, '#581c87'); // Royal Purple
        grad.addColorStop(0.52, '#c026d3'); // Radiant Magenta Sunset
        grad.addColorStop(0.76, '#ea580c'); // Fiery Orange
        grad.addColorStop(0.90, '#f59e0b'); // Golden Amber Horizon
        grad.addColorStop(1, '#fef08a');    // Glowing Warm Sunlight
      } else if (mode === 'night') {
        grad.addColorStop(0, '#020617');    // Deep Space Midnight Navy
        grad.addColorStop(0.28, '#0f172a'); // Rich Slate Midnight
        grad.addColorStop(0.58, '#1e1b4b'); // Electric Indigo Night
        grad.addColorStop(0.82, '#0284c7'); // Vibrant Cyberpunk Horizon Glow
        grad.addColorStop(1, '#38bdf8');    // Neon Cyan Horizon Rim
      }

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);
      this.skyTexture.needsUpdate = true;

      // 반사용 환경맵 갱신 (바다에 하늘이 비치도록)
      if (this.pmrem && this.skyEnvScene) {
        if (this.envRT) this.envRT.dispose();
        this.envRT = this.pmrem.fromScene(this.skyEnvScene, 0.02);
        if (this.waterMesh) {
          this.waterMesh.material.envMap = this.envRT.texture;
          this.waterMesh.material.needsUpdate = true;
        }
      }
    }

    // 2. 환경 조명 & 앰비언스 & 포그 갱신 (화사하고 투명한 야외 하늘 반사광 + 또렷한 측광 그림자 밸런스)
    if (this.hemiLight && this.sunLight && this.fillLight) {
      if (mode === 'day') {
        this.hemiLight.color.setHex(0x80d4ff);
        this.hemiLight.groundColor.setHex(0x4ea346);
        this.hemiLight.intensity = 1.22;

        this.sunLight.color.setHex(0xfff4d8);
        this.sunLight.intensity = 3.55;

        this.fillLight.color.setHex(0x63ccff);
        this.fillLight.intensity = 0.52;

        if (this.scene.fog) this.scene.fog.color.setHex(0x52c2ff);
        if (this.waterMesh) {
          this.waterMesh.material.color.setHex(0xffffff);
          this.waterMesh.material.roughness = 0.13;
          this.waterMesh.material.specularIntensity = 0.95;
        }
      } else if (mode === 'sunset') {
        this.hemiLight.color.setHex(0xff8ca8);
        this.hemiLight.groundColor.setHex(0xb05e2e);
        this.hemiLight.intensity = 1.32;

        this.sunLight.color.setHex(0xff8438);
        this.sunLight.intensity = 3.75;

        this.fillLight.color.setHex(0xb87dff);
        this.fillLight.intensity = 0.78;

        if (this.scene.fog) this.scene.fog.color.setHex(0xf7997c);
        if (this.waterMesh) {
          this.waterMesh.material.color.setHex(0xc8deff);
          this.waterMesh.material.roughness = 0.11;
          this.waterMesh.material.specularIntensity = 1.0;
        }
      } else if (mode === 'night') {
        this.hemiLight.color.setHex(0x4b70f5);
        this.hemiLight.groundColor.setHex(0x162952);
        this.hemiLight.intensity = 0.92;

        this.sunLight.color.setHex(0x96c2ff);
        this.sunLight.intensity = 2.05;

        this.fillLight.color.setHex(0x5d70fa);
        this.fillLight.intensity = 0.85;

        if (this.scene.fog) this.scene.fog.color.setHex(0x0a183b);
        if (this.waterMesh) {
          this.waterMesh.material.color.setHex(0x3a6fa8);
          this.waterMesh.material.roughness = 0.13;
          this.waterMesh.material.specularIntensity = 1.0;
        }
      }
    }

    // 3. 조명탑 주변광 & 렌즈 글로우 스프라이트 & 스타디움 돔 크라운 글로우 제어
    if (mode === 'day') {
      this.stadiumFloodLights.forEach((light) => {
        light.color.setHex(0xfffae6);
        light.intensity = 0.05;
        light.distance = 90;
      });
      this.stadiumGlowSprites.forEach((item) => {
        item.mat.opacity = 0.0;
        item.sprite.scale.set(6.0, 6.0, 1.0);
      });
      this.stadiumCrownGlowSprites.forEach((item) => {
        item.mat.opacity = 0.0;
      });
      this.stadiumCoreLights.forEach((light) => {
        light.color.setHex(0xfffae6);
        light.intensity = 0.1;
      });
    } else if (mode === 'sunset') {
      this.stadiumFloodLights.forEach((light) => {
        light.color.setHex(0xffaa44);
        light.intensity = 0.45;
        light.distance = 130;
      });
      this.stadiumGlowSprites.forEach((item) => {
        item.mat.color.setHex(0xffaa44);
        item.mat.opacity = 0.55;
        item.sprite.scale.set(10.0, 10.0, 1.0);
      });
      this.stadiumCrownGlowSprites.forEach((item) => {
        item.mat.color.setHex(0xf59e0b);
        item.mat.opacity = 0.28;
        item.sprite.scale.set(55.0, 55.0, 1.0);
      });
      this.stadiumCoreLights.forEach((light) => {
        light.color.setHex(0xffa834);
        light.intensity = 0.7;
        light.distance = 150;
      });
    } else if (mode === 'night') {
      // 밤 시간대: 멀리서 봐도 너무 어둡지 않게 은은하고 영롱한 스타디움 돔 글로우 & 코어 조명 강화
      this.stadiumFloodLights.forEach((light) => {
        light.color.setHex(0xffe2b0);
        light.intensity = 2.6;
        light.distance = 200;
      });
      this.stadiumGlowSprites.forEach((item) => {
        item.mat.color.setHex(0xe2f1ff);
        item.mat.opacity = 0.90; // 조명탑 렌즈 글로우
        item.sprite.scale.set(16.0, 16.0, 1.0);
      });
      this.stadiumCrownGlowSprites.forEach((item) => {
        item.mat.color.setHex(0x67e8f9); // 스타디움 돔 상공의 소프트 스카이블루 아레나 헤일로
        item.mat.opacity = 0.52; // 과하지 않고 자연스러운 원경 조명 효과
        item.sprite.scale.set(70.0, 70.0, 1.0);
      });
      this.stadiumCoreLights.forEach((light) => {
        light.color.setHex(0x38bdf8);
        light.intensity = 3.2;
        light.distance = 210;
      });
    }

    // 3.5 길목 가로등 (Street Lamps) 밤 시간대 발광 & 조명 제어 ("가는 길목 주변에 가로등도 있어서 밤에는 밝게 빛나도록")
    if (this.resortPathways && this.resortPathways.lampBulbMaterial) {
      if (mode === 'day') {
        this.resortPathways.lampBulbMaterial.emissive.setHex(0xfffae6);
        this.resortPathways.lampBulbMaterial.emissiveIntensity = 0.05;
        this.resortPathways.streetLamps.forEach((lamp) => {
          if (lamp.glowMat) lamp.glowMat.opacity = 0.0;
          if (lamp.light) lamp.light.intensity = 0.0;
        });
      } else if (mode === 'sunset') {
        this.resortPathways.lampBulbMaterial.emissive.setHex(0xffaa44);
        this.resortPathways.lampBulbMaterial.emissiveIntensity = 0.75;
        this.resortPathways.streetLamps.forEach((lamp) => {
          if (lamp.glowMat) {
            lamp.glowMat.color.setHex(0xffaa44);
            lamp.glowMat.opacity = 0.55;
            lamp.sprite.scale.set(8.0, 8.0, 1.0);
          }
          if (lamp.light) {
            lamp.light.color.setHex(0xffaa44);
            lamp.light.intensity = 0.65;
            lamp.light.distance = 42;
          }
        });
      } else if (mode === 'night') {
        // 밤에는 가로등이 영롱한 온백색/골든 앰버로 밝게 빛남
        this.resortPathways.lampBulbMaterial.emissive.setHex(0xfff3b0);
        this.resortPathways.lampBulbMaterial.emissiveIntensity = 2.0;
        this.resortPathways.streetLamps.forEach((lamp) => {
          if (lamp.glowMat) {
            lamp.glowMat.color.setHex(0xffe680);
            lamp.glowMat.opacity = 0.95;
            lamp.sprite.scale.set(12.5, 12.5, 1.0);
          }
          if (lamp.light) {
            lamp.light.color.setHex(0xffd27a);
            lamp.light.intensity = 3.0;
            lamp.light.distance = 70;
          }
        });
      }

      // 축제 페어리 스트링 라이트, 부스 등불, 중앙 분수대 조명 제어
      const isNight = mode === 'night';
      const isSunset = mode === 'sunset';
      if (this.resortPathways.fairyBulbMaterial) {
        this.resortPathways.fairyBulbMaterial.emissive.setHex(isNight ? 0xffd166 : 0xffb703);
        this.resortPathways.fairyBulbMaterial.emissiveIntensity = isNight ? 2.4 : isSunset ? 1.15 : 0.12;
      }
      (this.resortPathways.fairyGlowSprites || []).forEach((fg) => {
        if (fg.glowMat) fg.glowMat.opacity = isNight ? 0.78 : isSunset ? 0.42 : 0.0;
      });
      (this.resortPathways.festivalBoothLanterns || []).forEach((bl) => {
        if (bl.glowMat) bl.glowMat.opacity = isNight ? 0.92 : isSunset ? 0.5 : 0.0;
      });
      if (this.resortPathways.fountainLight) {
        this.resortPathways.fountainLight.intensity = isNight ? 3.4 : isSunset ? 1.3 : 0.0;
        this.resortPathways.fountainLight.color.setHex(isNight ? 0x38e8ff : 0xffcf70);
      }
      if (this.resortPathways.fountainGlowMat) {
        this.resortPathways.fountainGlowMat.opacity = isNight ? 0.65 : isSunset ? 0.28 : 0.0;
        this.resortPathways.fountainGlowMat.color.setHex(isNight ? 0x67e8f9 : 0xffcf70);
      }
      if (this.resortPathways.fountainWaterMat) {
        this.resortPathways.fountainWaterMat.emissiveIntensity = isNight ? 0.55 : isSunset ? 0.22 : 0.06;
      }
    }

    // 축제 랜드마크(대관람차/스테이지/등대) · 열기구 버너 · 폭죽 · 유람선 · 비행기 항법등 시간대 반응
    if (this.festivalDecorations && this.festivalDecorations.setTimeOfDay) {
      this.festivalDecorations.setTimeOfDay(mode);
    }
    if (this.balloonsSystem && this.balloonsSystem.setTimeOfDay) {
      this.balloonsSystem.setTimeOfDay(mode);
    }
    if (this.fireworksSystem && this.fireworksSystem.setTimeOfDay) {
      this.fireworksSystem.setTimeOfDay(mode);
    }
    if (this.sailingBoatsSystem && this.sailingBoatsSystem.setTimeOfDay) {
      this.sailingBoatsSystem.setTimeOfDay(mode);
    }
    if (this.airplanesSystem && this.airplanesSystem.setTimeOfDay) {
      this.airplanesSystem.setTimeOfDay(mode);
    }

    // 4. 고휘도 LED 전구 머티리얼 발광 조율
    if (this.stadiumBulbMaterial) {
      if (mode === 'day') {
        this.stadiumBulbMaterial.emissive.setHex(0xffffff);
        this.stadiumBulbMaterial.emissiveIntensity = 0.1;
      } else if (mode === 'sunset') {
        this.stadiumBulbMaterial.emissive.setHex(0xffa834);
        this.stadiumBulbMaterial.emissiveIntensity = 0.45;
      } else if (mode === 'night') {
        this.stadiumBulbMaterial.emissive.setHex(0xffffff);
        this.stadiumBulbMaterial.emissiveIntensity = 1.35;
      }
    }

    // 5. FBX 모델 내 Light 메쉬 머티리얼 발광 조율
    this.stadiumLightMaterials.forEach((mat) => {
      if (mode === 'day') {
        mat.emissive.setHex(0xfffae6);
        mat.emissiveIntensity = 0.1;
      } else if (mode === 'sunset') {
        mat.emissive.setHex(0xff9922);
        mat.emissiveIntensity = 0.45;
      } else if (mode === 'night') {
        mat.emissive.setHex(0xffffff);
        mat.emissiveIntensity = 1.2;
      }
    });

    // 6. 돔 LED 링 발광 색상 조율
    this.islandGroup.traverse((child) => {
      if (child.isMesh) {
        const name = (child.name || '').toLowerCase();
        if (name.includes('stadium_led_ring')) {
          if (mode === 'day') child.material.color.setHex(0x38bdf8);
          else if (mode === 'sunset') child.material.color.setHex(0xfbbf24);
          else if (mode === 'night') child.material.color.setHex(0x00f5ff);
        }
      }
    });
  }

  /* 3대 경기장 배치 및 로드 */
  loadThreeStadiums() {
    const fbxLoader = new FBXLoader();

    const courtTex = this.textureLoader.load('assets/models/court/Texture/Tennis__Tennis_AlbedoTransparency.png');
    const chairMainTex = this.textureLoader.load('assets/models/court/Texture/Tennis__Chair_Main1_AlbedoTransparency.png');
    const chairRearTex = this.textureLoader.load('assets/models/court/Texture/Tennis__Chair_rear_AlbedoTransparency.png');
    const extraTex = this.textureLoader.load('assets/models/court/Texture/Tennis__Extra1_AlbedoTransparency.png');

    const back1Tex = this.textureLoader.load('assets/models/court/Texture/Tennis_Back_Back_1_AlbedoTransparency.png');
    const back2Tex = this.textureLoader.load('assets/models/court/Texture/Tennis_Back_Back_2_AlbedoTransparency.png');
    const lightTex = this.textureLoader.load('assets/models/court/Texture/Tennis_Back_Light_AlbedoTransparency.png');
    const opTex = this.textureLoader.load('assets/models/court/Texture/Tennis_Back_Back_1_OP_AlbedoTransparency.png');

    const buildStadiumUnit = (onReady) => {
      const stadiumUnit = new THREE.Group();

      fbxLoader.load('assets/models/court/Tennis_.fbx', (courtFbx) => {
        courtFbx.rotation.y = Math.PI / 2;
        courtFbx.traverse((child) => {
          if (child.isMesh) {
            child.receiveShadow = true;
            const name = (child.name || '').toLowerCase();
            const isFloor = !name.includes('chair') && !name.includes('extra') && !name.includes('net') && !name.includes('post');
            child.castShadow = !isFloor;

            if (name.includes('chair_main')) {
              child.material = new THREE.MeshStandardMaterial({ map: chairMainTex, roughness: 0.5, side: THREE.DoubleSide });
            } else if (name.includes('chair_rear')) {
              child.material = new THREE.MeshStandardMaterial({ map: chairRearTex, roughness: 0.5, side: THREE.DoubleSide });
            } else if (name.includes('extra')) {
              child.material = new THREE.MeshStandardMaterial({ map: extraTex, roughness: 0.5, side: THREE.DoubleSide });
            } else {
              child.material = new THREE.MeshStandardMaterial({
                map: courtTex,
                roughness: 0.65,
                side: THREE.DoubleSide,
                polygonOffset: true,
                polygonOffsetFactor: -1.0,
                polygonOffsetUnits: -1.0
              });
            }
          }
        });
        const box = new THREE.Box3().setFromObject(courtFbx);
        const center = box.getCenter(new THREE.Vector3());
        courtFbx.position.x -= center.x;
        courtFbx.position.y -= box.min.y;
        courtFbx.position.y += 0.06; // 코트 바닥이 아래층 바닥/지형과 겹치거나 Z-fighting 생기지 않도록 미세 부양
        courtFbx.position.z -= center.z;
        stadiumUnit.add(courtFbx);

        fbxLoader.load('assets/models/court/Tennis_Back.fbx', (standsFbx) => {
          standsFbx.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
              const name = (child.name || '').toLowerCase();
              const matName = (child.material && child.material.name ? child.material.name : '').toLowerCase();
              const isLight = name.includes('light') || matName.includes('light');

              if (isLight) {
                const lightMat = new THREE.MeshStandardMaterial({
                  map: lightTex,
                  emissive: new THREE.Color(0xfffae6),
                  emissiveIntensity: 0.35,
                  roughness: 0.2,
                  metalness: 0.1,
                  side: THREE.DoubleSide
                });
                child.material = lightMat;
                this.stadiumLightMaterials.push(lightMat);
              } else if (name.includes('back_2') || name.includes('back2')) {
                child.material = new THREE.MeshStandardMaterial({ map: back2Tex, roughness: 0.6, side: THREE.DoubleSide });
              } else if (name.includes('op')) {
                child.material = new THREE.MeshStandardMaterial({ map: opTex, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide });
              } else {
                child.material = new THREE.MeshStandardMaterial({ map: back1Tex, roughness: 0.6, side: THREE.DoubleSide });
              }
            }
          });
          // 경기장 내부(관중석: Tennis_Back.fbx) 90도 회전 및 사이즈 약간 확대
          standsFbx.rotation.y = Math.PI / 2;
          standsFbx.scale.set(1.08, 1.05, 1.08);

          const b = new THREE.Box3().setFromObject(standsFbx);
          const c = b.getCenter(new THREE.Vector3());
          standsFbx.position.x -= c.x;
          standsFbx.position.y -= b.min.y;
          standsFbx.position.z -= c.z;
          stadiumUnit.add(standsFbx);

          // 1. ACE DOME: 거대 돔형 외벽 껍데기 래퍼
          addGrandAceDomeShell(stadiumUnit);

          // 2. 스타디움 조명 타워 & 렌즈 글로우 스프라이트 장착
          this.addStadiumLightingSystem(stadiumUnit);

          onReady(stadiumUnit);
        });
      });
    };

    // 1. Left Stadium (Main focus stadium at x: -160, y: 1.2, z: 0)
    buildStadiumUnit((unit) => {
      this.leftStadiumGroup.add(unit);
      this.leftStadiumGroup.position.copy(this.leftStadiumCenter);
      this.islandGroup.add(this.leftStadiumGroup);

      const preloader = document.getElementById('initial-preloader');
      if (preloader) {
        preloader.classList.add('fade-out');
        setTimeout(() => preloader.remove(), 800);
      }
    });

    // 2. Top-Right Stadium (Bowling at x: 130, y: 1.2, z: -150 - 테니스와 동일한 y: 1.2 높이로 잔디 바닥 겹침 제거)
    buildStadiumUnit((unit) => {
      this.topRightStadiumGroup.add(unit);
      this.topRightStadiumGroup.position.copy(this.bowlingStadiumCenter);
      this.topRightStadiumGroup.rotation.y = -Math.PI / 4;
      this.islandGroup.add(this.topRightStadiumGroup);
    });

    // 3. Bottom-Right Stadium (Swordplay at x: 130, y: 1.2, z: 150 - 테니스와 동일한 y: 1.2 높이로 잔디 바닥 겹침 제거)
    buildStadiumUnit((unit) => {
      this.bottomRightStadiumGroup.add(unit);
      this.bottomRightStadiumGroup.position.copy(this.swordStadiumCenter);
      this.bottomRightStadiumGroup.rotation.y = Math.PI / 4;
      this.islandGroup.add(this.bottomRightStadiumGroup);
    });
  }

  /* =========================================================================
     3대 경기장 순차 완결 투어 시네마틱 카메라 궤적:
     - Step 0 (p: 0.00 ~ 0.04): 첫 화면 와이드 스카이뷰 (낮)
     - Step 1 ~ 3 (p: 0.04 ~ 0.28): 🎾 테니스 경기장 내부 3스텝 완결 공전 (낮)
     - 전환 1 (p: 0.28 ~ 0.40): 테니스 ➔ 볼링 경기장 상공 완만한 시네마틱 활공 (노을로 전환)
     - Step 4 ~ 6 (p: 0.40 ~ 0.62): 🎳 볼링 경기장 내부 3스텝 완결 공전 (노을)
     - 전환 2 (p: 0.62 ~ 0.74): 볼링 ➔ 검술 경기장 상공 완만한 시네마틱 활공 (밤으로 전환)
     - Step 7 ~ 9 (p: 0.74 ~ 0.92): ⚔️ 검술 경기장 내부 3스텝 완결 공전 (밤)
     - 전환 3 (p: 0.92 ~ 1.00): 검술 ➔ 3대 경기장 전체 조망 항공뷰로 완만하게 상승
     - Step 10 (p: 1.00): 🏆 3대 경기장 전체 조망 항공뷰 피날레 (밤)
  ========================================================================= */
  updateCameraForScroll(p) {
    this.scrollProgress = Math.max(0, Math.min(1, p));
    const orbit = this._orbitTime || 0;

    // -------------------------------------------------------------
    // 1. 오프닝 스카이뷰 -> Step 1: 🎾 테니스 경기장 외경 인트로 (p: 0.00 ~ 0.08)
    // -------------------------------------------------------------
    if (this.scrollProgress <= 0.08) {
      const f = this.scrollProgress / 0.08;
      const easeF = f * f * (3 - 2 * f);

      const center = this.tennisStadiumCenter;
      // 스카이뷰(Hero)에서 보이는 방향과 정확히 일치하는 직선 줌인 벡터
      // skyCamPos(25, 205, 435) -> tennisStadiumCenter(-160, 1.2, 0)
      // dx: -185, dy: -203.8, dz: -435 (각도 불변 일직선 줌인)
      const introPos = new THREE.Vector3(
        center.x + 68.0,  // -92.0
        78.0,
        center.z + 160.0  // +160.0
      );
      const introLook = new THREE.Vector3(center.x, center.y + 6.0, center.z);

      this.targetCamPos.lerpVectors(this.skyCamPos, introPos, easeF);
      this.targetLookAt.lerpVectors(this.skyLookAt, introLook, easeF);
    }
    // -------------------------------------------------------------
    // 2. 🎾 테니스 경기장 내부 완결 진입 & 공전 (Step 2 ~ 4, p: 0.08 ~ 0.28)
    // -------------------------------------------------------------
    else if (this.scrollProgress <= 0.28) {
      const t = (this.scrollProgress - 0.08) / 0.20;
      const angle = t * Math.PI * 1.5 - 0.2;
      const radius = 24.5 - t * 2.5;
      const height = 7.8 + Math.sin(t * Math.PI) * 3.8;

      const camX = this.tennisStadiumCenter.x + Math.sin(angle) * radius;
      const camZ = this.tennisStadiumCenter.z + Math.cos(angle) * radius;

      this.targetCamPos.set(camX, height, camZ);
      this.targetLookAt.copy(this.tennisStadiumCenter);
    }
    // -------------------------------------------------------------
    // 3. 전환 1: 테니스 ➔ Step 5: 🎳 볼링 경기장 외경 인트로 (p: 0.28 ~ 0.44)
    // -------------------------------------------------------------
    else if (this.scrollProgress <= 0.44) {
      const rawT = (this.scrollProgress - 0.28) / 0.16;
      const s = rawT * rawT * (3 - 2 * rawT);

      const p0 = new THREE.Vector3(-176, 14, 15);
      const p1 = new THREE.Vector3(-20, 82, -80);

      // 볼링 외경 인트로 목표 위치 (더 멀리 떨어지고 더 높은 뷰에서 천천히 선회)
      const centerB = this.bowlingStadiumCenter;
      const angleB = -1.0; // 회전 없이 안정적인 뷰
      const p2 = new THREE.Vector3(
        centerB.x + Math.sin(angleB) * 135.0,
        78.0,
        centerB.z + Math.cos(angleB) * 135.0
      );

      const oneMinusS = 1 - s;
      const posX = oneMinusS * oneMinusS * p0.x + 2 * oneMinusS * s * p1.x + s * s * p2.x;
      const posY = oneMinusS * oneMinusS * p0.y + 2 * oneMinusS * s * p1.y + s * s * p2.y;
      const posZ = oneMinusS * oneMinusS * p0.z + 2 * oneMinusS * s * p1.z + s * s * p2.z;
      this.targetCamPos.set(posX, posY, posZ);

      const look0 = this.tennisStadiumCenter;
      const look1 = new THREE.Vector3(0, 15, -75);
      const look2 = new THREE.Vector3(centerB.x, centerB.y + 4.0, centerB.z);
      const lookX = oneMinusS * oneMinusS * look0.x + 2 * oneMinusS * s * look1.x + s * s * look2.x;
      const lookY = oneMinusS * oneMinusS * look0.y + 2 * oneMinusS * s * look1.y + s * s * look2.y;
      const lookZ = oneMinusS * oneMinusS * look0.z + 2 * oneMinusS * s * look1.z + s * s * look2.z;
      this.targetLookAt.set(lookX, lookY, lookZ);
    }
    // -------------------------------------------------------------
    // 4. 🎳 볼링 경기장 내부 완결 진입 & 공전 (Step 6 ~ 8, p: 0.44 ~ 0.64)
    // -------------------------------------------------------------
    else if (this.scrollProgress <= 0.64) {
      const t = (this.scrollProgress - 0.44) / 0.20;
      const angle = t * Math.PI * 1.5 - Math.PI * 0.35;
      const radius = 25.0 - t * 2.0;
      const height = 8.0 + Math.sin(t * Math.PI) * 3.6;

      const camX = this.bowlingStadiumCenter.x + Math.sin(angle) * radius;
      const camZ = this.bowlingStadiumCenter.z + Math.cos(angle) * radius;

      this.targetCamPos.set(camX, height, camZ);
      this.targetLookAt.copy(this.bowlingStadiumCenter);
    }
    // -------------------------------------------------------------
    // 5. 전환 2: 볼링 ➔ Step 9: ⚔️ 검술 경기장 외경 인트로 (p: 0.64 ~ 0.78)
    // -------------------------------------------------------------
    else if (this.scrollProgress <= 0.78) {
      const rawT = (this.scrollProgress - 0.64) / 0.14;
      const s = rawT * rawT * (3 - 2 * rawT);

      const p0 = new THREE.Vector3(144, 15, -135);
      const p1 = new THREE.Vector3(185, 84, 0);

      // 검술 외경 인트로 목표 위치 (더 멀리 떨어지고 더 높은 뷰에서 천천히 선회)
      const centerS = this.swordStadiumCenter;
      const angleS = 0.8; // 회전 없이 안정적인 뷰
      const p2 = new THREE.Vector3(
        centerS.x + Math.sin(angleS) * 135.0,
        78.0,
        centerS.z + Math.cos(angleS) * 135.0
      );

      const oneMinusS = 1 - s;
      const posX = oneMinusS * oneMinusS * p0.x + 2 * oneMinusS * s * p1.x + s * s * p2.x;
      const posY = oneMinusS * oneMinusS * p0.y + 2 * oneMinusS * s * p1.y + s * s * p2.y;
      const posZ = oneMinusS * oneMinusS * p0.z + 2 * oneMinusS * s * p1.z + s * s * p2.z;
      this.targetCamPos.set(posX, posY, posZ);

      const look0 = this.bowlingStadiumCenter;
      const look1 = new THREE.Vector3(145, 12, 0);
      const look2 = new THREE.Vector3(centerS.x, centerS.y + 4.0, centerS.z);
      const lookX = oneMinusS * oneMinusS * look0.x + 2 * oneMinusS * s * look1.x + s * s * look2.x;
      const lookY = oneMinusS * oneMinusS * look0.y + 2 * oneMinusS * s * look1.y + s * s * look2.y;
      const lookZ = oneMinusS * oneMinusS * look0.z + 2 * oneMinusS * s * look1.z + s * s * look2.z;
      this.targetLookAt.set(lookX, lookY, lookZ);
    }
    // -------------------------------------------------------------
    // 6. ⚔️ 검술 경기장 내부 완결 진입 & 공전 (Step 10 ~ 12, p: 0.78 ~ 0.94)
    // -------------------------------------------------------------
    else if (this.scrollProgress <= 0.94) {
      const t = (this.scrollProgress - 0.78) / 0.16;
      const angle = t * Math.PI * 1.5 + Math.PI * 0.22;
      const radius = 24.5 - t * 2.0;
      const height = 8.0 + Math.sin(t * Math.PI) * 3.6;

      const camX = this.swordStadiumCenter.x + Math.sin(angle) * radius;
      const camZ = this.swordStadiumCenter.z + Math.cos(angle) * radius;

      this.targetCamPos.set(camX, height, camZ);
      this.targetLookAt.copy(this.swordStadiumCenter);
    }
    // -------------------------------------------------------------
    // 7. 전환 3: Step 13 🏆 3대 경기장 항공뷰 피날레 (p: 0.94 ~ 1.00)
    // -------------------------------------------------------------
    else {
      const rawT = (this.scrollProgress - 0.94) / 0.06;
      const s = rawT * rawT * (3 - 2 * rawT);

      const p0 = new THREE.Vector3(142, 18, 160);
      const p1 = new THREE.Vector3(80, 140, 330);
      const p2 = this.skyCamPos;

      const oneMinusS = 1 - s;
      const posX = oneMinusS * oneMinusS * p0.x + 2 * oneMinusS * s * p1.x + s * s * p2.x;
      const posY = oneMinusS * oneMinusS * p0.y + 2 * oneMinusS * s * p1.y + s * s * p2.y;
      const posZ = oneMinusS * oneMinusS * p0.z + 2 * oneMinusS * s * p1.z + s * s * p2.z;
      this.targetCamPos.set(posX, posY, posZ);

      const look0 = this.swordStadiumCenter;
      const look1 = new THREE.Vector3(0, 30, 0);
      const look2 = this.skyLookAt;
      const lookX = oneMinusS * oneMinusS * look0.x + 2 * oneMinusS * s * look1.x + s * s * look2.x;
      const lookY = oneMinusS * oneMinusS * look0.y + 2 * oneMinusS * s * look1.y + s * s * look2.y;
      const lookZ = oneMinusS * oneMinusS * look0.z + 2 * oneMinusS * s * look1.z + s * s * look2.z;
      this.targetLookAt.set(lookX, lookY, lookZ);
    }
  }

  initEventListeners() {
    window.addEventListener('resize', () => {
      if (!this.renderer || !this.camera) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      if (this.composer) {
        this.composer.setSize(w, h);
        this.bloomPass.setSize(w, h);
      }
    });
  }

  animate() {
    requestAnimationFrame(this.animate);
    const delta = this.clock.getDelta();
    const elapsed = this.clock.getElapsedTime();
    this._orbitTime = (this._orbitTime || 0) + delta;

    // 1. 솜사탕 구름 부드러운 자전
    if (this.cloudsGroup) {
      this.cloudsGroup.rotation.y += delta * 0.007;
    }

    // 2. 카툰 에메랄드 수면 파도 웨이브 & 텍스처 흐름 애니메이션
    if (this.waterMesh) {
      if (this.waterMesh.material && this.waterMesh.material.map) {
        this.waterMesh.material.map.offset.x = (this.waterMesh.material.map.offset.x + delta * 0.012) % 1;
        this.waterMesh.material.map.offset.y = (this.waterMesh.material.map.offset.y + delta * 0.008) % 1;
      }
      this.waterMesh.material.opacity = 0.93 + Math.sin(elapsed * 1.5) * 0.02;
      if (this.waterNormalMap) {
        this.waterNormalMap.offset.x = (this.waterNormalMap.offset.x - delta * 0.018) % 1;
        this.waterNormalMap.offset.y = (this.waterNormalMap.offset.y + delta * 0.011) % 1;
      }
    }

    // 3. 바다 위를 항해하는 유람선·요트·스피드보트 & 정박 요트 업데이트
    if (this.sailingBoatsSystem && this.sailingBoatsSystem.update) {
      this.sailingBoatsSystem.update(elapsed);
    }

    // 3.5 하늘을 선회하는 축제 비행기 편대 (배너 펄럭임 & 연기 궤적)
    if (this.airplanesSystem && this.airplanesSystem.update) {
      this.airplanesSystem.update(elapsed, Math.min(delta, 0.05));
    }

    // 3.7 도로·광장·축제 파크를 걸어 다니는 축제 방문객들 업데이트
    if (this.walkingVisitorsSystem && this.walkingVisitorsSystem.update) {
      this.walkingVisitorsSystem.update(elapsed);
    }

    // 4. 알록달록 하늘 풍선 유유히 둥둥 부유
    if (this.balloonsSystem) {
      this.balloonsSystem.update(elapsed);
    }

    // 5. 밤낮 가리지 않고 하늘에 계속 펑펑 터지는 축제 폭죽
    if (this.fireworksSystem) {
      this.fireworksSystem.update(delta);
    }

    // 6. 바람에 살랑살랑 흔들리는 조그마한 3D 잔디 풀밭 애니메이션
    if (this.swayingGrassSystem) {
      this.swayingGrassSystem.update(elapsed);
    }

    // 7. 중앙 축제 분수대 물줄기 & 대관람차/등대 회전 & 해안 파도 거품 일렁임
    if (this.resortPathways && this.resortPathways.update) {
      this.resortPathways.update(elapsed);
    }
    if (this.festivalDecorations && this.festivalDecorations.update) {
      this.festivalDecorations.update(elapsed);
    }
    if (this.foamRings && this.foamRings.length > 0) {
      this.foamRings.forEach((fr) => {
        const pulse = Math.sin(elapsed * 1.45 + fr.phase);
        const s = 1.0 + pulse * 0.012;
        fr.mesh.scale.set(s, 1, s);
        fr.mat.opacity = (this.currentTod === 'night' ? 0.22 : 0.44) + pulse * 0.1;
      });
    }

    // 경기장 간 이동 시 어지럽지 않도록 여유롭고 부드러운 시네마틱 댐핑 (0.042)
    const lerpFactor = this.scrollProgress <= 0.04 ? 0.065 : 0.042;
    this.currentCamPos.lerp(this.targetCamPos, lerpFactor);
    this.currentLookAt.lerp(this.targetLookAt, lerpFactor);

    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    // 시간대 전환 보간 (2초, ease in-out)
    if (this._todTween) {
      const tw = this._todTween;
      tw.t += delta;
      const p = Math.min(tw.t / tw.dur, 1);
      const k = p * p * (3 - 2 * p);
      this._writeTweenables(tw.items, tw.from, tw.to, k);
      if (p >= 1) this._todTween = null;
    }

    // 경기장 FBX가 비동기로 늘어나므로 로드 후 한 번 더 환경 반사 적용
    this._envFrames = (this._envFrames || 0) + 1;
    if (this._envFrames === 240 || this._envFrames === 900) this.applyEnvironmentDetail();

    if (this.composer) {
      const kb = 1 - Math.exp(-delta * 1.6);
      const tb = this.bloomTargets[this.currentTod] ?? 0.3;
      this.bloomPass.strength += (tb - this.bloomPass.strength) * kb;
      const g = this.gradeTargets[this.currentTod];
      if (g && this.gradePass) {
        const u = this.gradePass.uniforms;
        u.tint.value.lerp(new THREE.Vector3(...g.tint), kb);
        u.shadowTint.value.lerp(new THREE.Vector3(...g.shadow), kb);
        u.sat.value += (g.sat - u.sat.value) * kb;
        u.contrast.value += (g.contrast - u.contrast.value) * kb;
        u.vignette.value += (g.vig - u.vignette.value) * kb;
      }
      const th = this.bloomThresholds[this.currentTod] ?? 1.0;
      this.bloomPass.threshold += (th - this.bloomPass.threshold) * kb;
      this.composer.render(delta);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}

export { TennisIslandCinematicViewer, ModelInspectModalViewer };
