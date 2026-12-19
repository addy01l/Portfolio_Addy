import * as THREE from "three";
import { CSS3DRenderer, CSS3DObject } from "three/addons/renderers/CSS3DRenderer.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export const SCREEN_WIDTH = 1024;
export const SCREEN_HEIGHT = 768;

// 1 world unit === 1 CSS pixel so CSS3DRenderer matrix3d stays at 1.0 scale
// with zero Chromium subpixel shimmer or rasterization flicker.
const WORLD_SCREEN_W = 1024;
const WORLD_SCREEN_H = 768;
const MONITOR_CENTER_Y = 740;
const MONITOR_BASE_Z = -180;
const SCREEN_Z_OFFSET = 96; // relative to monitorHead

function makeCanvasTexture(width, height, drawFn) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createWoodTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#5b3b24";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      const y = (i / 140) * h;
      ctx.fillStyle = i % 2 === 0 ? "rgba(38, 22, 12, 0.22)" : "rgba(130, 88, 54, 0.14)";
      ctx.fillRect(0, y, w, 2 + (i % 4));
    }
    for (let i = 0; i < 16; i++) {
      ctx.strokeStyle = "rgba(30, 16, 8, 0.18)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const baseY = (i / 16) * h;
      ctx.moveTo(0, baseY);
      ctx.bezierCurveTo(w * 0.33, baseY + 14, w * 0.66, baseY - 14, w, baseY + 4);
      ctx.stroke();
    }
  });
}

function createMatTexture() {
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = "#19212b";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(71, 198, 207, 0.16)";
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    for (let x = 0; x < w; x += 6) {
      ctx.fillRect(x, 0, 2, h);
    }
  });
}

function createPosterTexture() {
  return makeCanvasTexture(384, 512, (ctx, w, h) => {
    ctx.fillStyle = "#111b27";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#47c6cf";
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    ctx.fillStyle = "#173d6c";
    ctx.fillRect(42, 48, w - 84, 180);
    ctx.strokeStyle = "#f5d56e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, 138, 54, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#47c6cf";
    ctx.beginPath();
    ctx.arc(w / 2, 138, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f0e9d9";
    ctx.font = "bold 26px monospace";
    ctx.textAlign = "center";
    ctx.fillText("ADITYA AADARSH", w / 2, 290);
    ctx.fillStyle = "#47c6cf";
    ctx.font = "18px monospace";
    ctx.fillText("AI & ML · SYSTEMS", w / 2, 330);
    ctx.fillStyle = "#9bb6c9";
    ctx.font = "15px monospace";
    ctx.fillText("FASTAPI · POSTGIS", w / 2, 380);
    ctx.fillText("FLUTTER · DOCKER", w / 2, 408);
    ctx.fillText("DEHRADUN // IN", w / 2, 456);
  });
}

function createStickyNoteTexture() {
  return makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#f7df6e";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(0,0,0,0.08)";
    ctx.fillRect(0, 0, w, 14);
    ctx.fillStyle = "#1e2a36";
    ctx.font = "bold 16px monospace";
    ctx.fillText("TODO:", 12, 38);
    ctx.font = "14px monospace";
    ctx.fillText("1. LeetCode", 12, 64);
    ctx.fillText("2. Ship ML", 12, 86);
    ctx.fillText("3. Coffee!", 12, 108);
  });
}

export class WorkstationScene {
  constructor({ webglContainer, cssContainer, onModeChange }) {
    this.webglContainer = webglContainer;
    this.cssContainer = cssContainer;
    this.onModeChange = onModeChange;

    this.mode = "loading";
    this.freeCam = false;
    this.flatMode = false;
    this.pointer = new THREE.Vector2(0, 0);
    this.clock = new THREE.Clock();
    this.frameRequest = null;
    this.eventController = new AbortController();
    this.desiredCamPos = new THREE.Vector3();
    this.desiredCamTarget = new THREE.Vector3();
    this.screenWorldPos = new THREE.Vector3();
    this.screenWorldQuat = new THREE.Quaternion();

    this.keycaps = [];
    this.steamParticles = [];
    this.ledMeshes = [];

    this.initRenderers();
    this.computeKeyframes();

    this.camPos = this.keyframes.loading.position.clone();
    this.camTarget = this.keyframes.loading.target.clone();
    this.targetCamPos = this.keyframes.loading.position.clone();
    this.targetCamTarget = this.keyframes.loading.target.clone();

    this.initLights();
    this.buildRoom();
    this.buildDeskAndProps();
    this.buildMonitorAndScreen();
    this.initControls();
    this.bindEvents();

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);
    this.syncCssScreenTransform();
    this.animate();
  }

  computeKeyframes() {
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const aspect = Math.max(this.camera.aspect, 0.45);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);

    // Ensure full CRT monitor + bezel (~1220 x 960) fits comfortably on any viewport
    const distV = (960 / 2) / Math.tan(vFov / 2);
    const distH = (1220 / 2) / Math.tan(hFov / 2);
    const monitorDist = Math.max(distV, distH) * 1.06;
    const screenWorldZ = MONITOR_BASE_Z + SCREEN_Z_OFFSET;

    const deskDistScale = aspect < 1 ? 1.45 : 1.0;

    this.keyframes = {
      loading: {
        position: new THREE.Vector3(-3800 * deskDistScale, 2400, 4400 * deskDistScale),
        target: new THREE.Vector3(0, 560, -80),
      },
      idle: {
        position: new THREE.Vector3(-2350 * deskDistScale, 1520, 2750 * deskDistScale),
        target: new THREE.Vector3(20, 560, -80),
      },
      desk: {
        position: new THREE.Vector3(0, 980, 1980 * deskDistScale),
        target: new THREE.Vector3(0, 620, -100),
      },
      monitor: {
        position: new THREE.Vector3(0, MONITOR_CENTER_Y + 12, screenWorldZ + monitorDist),
        target: new THREE.Vector3(0, MONITOR_CENTER_Y, screenWorldZ),
      },
    };
  }

  initRenderers() {
    const w = window.innerWidth;
    const h = window.innerHeight;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0f16);
    this.scene.fog = new THREE.FogExp2(0x0a0f16, 0.00008);

    this.cssScene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(35, w / h, 20, 30000);

    this.webglRenderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.webglRenderer.setSize(w, h);
    this.webglRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.webglRenderer.shadowMap.enabled = true;
    this.webglRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.webglRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.webglRenderer.toneMappingExposure = 1.08;
    this.webglContainer.appendChild(this.webglRenderer.domElement);

    this.cssRenderer = new CSS3DRenderer();
    this.cssRenderer.setSize(w, h);
    this.cssRenderer.domElement.style.position = "absolute";
    this.cssRenderer.domElement.style.top = "0";
    this.cssRenderer.domElement.style.left = "0";
    this.cssRenderer.domElement.style.pointerEvents = "none";
    this.cssContainer.appendChild(this.cssRenderer.domElement);
  }

  initLights() {
    const hemi = new THREE.HemisphereLight(0x8bb8d9, 0x1a1410, 0.72);
    this.scene.add(hemi);

    // Warm desk lamp spotlight from left (decay: 0 avoids inverse-square falloff at 1000-unit scale)
    this.lampSpot = new THREE.SpotLight(0xffcf87, 2.5, 6500, Math.PI * 0.35, 0.55, 0);
    this.lampSpot.position.set(-820, 960, -140);
    this.lampSpot.target.position.set(60, 0, 140);
    this.lampSpot.castShadow = true;
    this.lampSpot.shadow.mapSize.set(1024, 1024);
    this.lampSpot.shadow.camera.near = 100;
    this.lampSpot.shadow.camera.far = 3500;
    this.lampSpot.shadow.bias = -0.0008;
    this.scene.add(this.lampSpot);
    this.scene.add(this.lampSpot.target);

    // Cool CRT monitor bounce light onto keyboard and desk
    this.screenGlow = new THREE.PointLight(0x4dd2db, 1.4, 2400, 0.35);
    this.screenGlow.position.set(0, 680, 190);
    this.scene.add(this.screenGlow);

    // Soft rim light from back right
    const rim = new THREE.DirectionalLight(0x6b9ac4, 0.85);
    rim.position.set(1800, 1800, 1200);
    this.scene.add(rim);
  }

  buildRoom() {
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18000, 18000),
      new THREE.MeshStandardMaterial({ color: 0x111720, roughness: 0.92, metalness: 0.05 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -740;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(18000, 9000),
      new THREE.MeshStandardMaterial({ color: 0x141d29, roughness: 0.94 })
    );
    wall.position.set(0, 2100, -760);
    wall.receiveShadow = true;
    this.scene.add(wall);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(18000, 64, 32),
      new THREE.MeshStandardMaterial({ color: 0x0b1017, roughness: 0.8 })
    );
    trim.position.set(0, -708, -744);
    this.scene.add(trim);

    // Framed Wall Poster
    const posterGroup = new THREE.Group();
    posterGroup.position.set(-1040, 1180, -735);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(580, 760, 24),
      new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.6 })
    );
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(520, 700),
      new THREE.MeshStandardMaterial({ map: createPosterTexture(), roughness: 0.5 })
    );
    art.position.z = 13;
    posterGroup.add(frame, art);
    this.scene.add(posterGroup);
  }

  buildDeskAndProps() {
    const woodMat = new THREE.MeshStandardMaterial({
      map: createWoodTexture(),
      roughness: 0.62,
      metalness: 0.04,
    });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.45, metalness: 0.6 });
    const beigePlastic = new THREE.MeshStandardMaterial({ color: 0xd8d0be, roughness: 0.58, metalness: 0.05 });
    const beigeDark = new THREE.MeshStandardMaterial({ color: 0xb4ab96, roughness: 0.65 });

    // Desk tabletop (top surface at y = 0)
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(3000, 64, 1400), woodMat);
    deskTop.position.set(0, -32, 40);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    this.scene.add(deskTop);

    // Desk legs
    const legGeo = new THREE.BoxGeometry(58, 690, 58);
    [
      [-1360, -409, -560],
      [1360, -409, -560],
      [-1360, -409, 600],
      [1360, -409, 600],
    ].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Mesh(legGeo, darkMetal);
      leg.position.set(lx, ly, lz);
      leg.castShadow = true;
      this.scene.add(leg);
    });

    // Stitched Desk Mat
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(1320, 6, 480),
      new THREE.MeshStandardMaterial({ map: createMatTexture(), roughness: 0.85 })
    );
    mat.position.set(20, 3, 340);
    mat.receiveShadow = true;
    this.scene.add(mat);

    // Retro Desktop Tower PC on right
    const pcGroup = new THREE.Group();
    pcGroup.position.set(960, 260, -160);
    pcGroup.rotation.y = -0.18;
    const pcBody = new THREE.Mesh(new THREE.BoxGeometry(310, 520, 620), beigePlastic);
    pcBody.castShadow = true;
    pcBody.receiveShadow = true;
    pcGroup.add(pcBody);

    const driveBay = new THREE.Mesh(new THREE.BoxGeometry(235, 66, 16), beigeDark);
    driveBay.position.set(0, 145, 312);
    const floppySlot = new THREE.Mesh(new THREE.BoxGeometry(176, 10, 20), darkMetal);
    floppySlot.position.set(0, 60, 312);
    const pcPowerLed = new THREE.Mesh(
      new THREE.BoxGeometry(22, 10, 16),
      new THREE.MeshBasicMaterial({ color: 0x3ef27a })
    );
    pcPowerLed.position.set(-92, -135, 314);
    const pcHddLed = new THREE.Mesh(
      new THREE.BoxGeometry(22, 10, 16),
      new THREE.MeshBasicMaterial({ color: 0xffb347 })
    );
    pcHddLed.position.set(-58, -135, 314);
    this.ledMeshes.push(pcHddLed);
    pcGroup.add(driveBay, floppySlot, pcPowerLed, pcHddLed);
    this.scene.add(pcGroup);

    // Mechanical Keyboard
    const kbGroup = new THREE.Group();
    kbGroup.position.set(-80, 18, 330);
    kbGroup.rotation.x = 0.06;
    const kbCase = new THREE.Mesh(new THREE.BoxGeometry(640, 28, 236), beigePlastic);
    kbCase.castShadow = true;
    kbCase.receiveShadow = true;
    kbGroup.add(kbCase);

    const keyWhite = new THREE.MeshStandardMaterial({ color: 0xebe4d4, roughness: 0.48 });
    const keyAccent = new THREE.MeshStandardMaterial({ color: 0x47c6cf, roughness: 0.45 });
    const keyDark = new THREE.MeshStandardMaterial({ color: 0x8f8878, roughness: 0.55 });

    for (let row = 0; row < 5; row++) {
      const cols = row === 4 ? 9 : 14;
      for (let col = 0; col < cols; col++) {
        let kw = 34;
        let kx = -274 + col * 42;
        let matRef = keyWhite;
        if (row === 0 && col === 0) matRef = keyAccent;
        else if (col === 0 || col === cols - 1) matRef = keyDark;
        if (row === 4 && col === 4) {
          kw = 190;
          kx = -8;
        } else if (row === 4 && col > 4) {
          kx += 148;
        }
        if (row === 4 && (col === 2 || col === 3)) continue;

        const keycap = new THREE.Mesh(new THREE.BoxGeometry(kw, 15, 32), matRef);
        const baseY = 19;
        keycap.position.set(kx, baseY, -82 + row * 41);
        keycap.userData.baseY = baseY;
        keycap.castShadow = true;
        kbGroup.add(keycap);
        this.keycaps.push(keycap);
      }
    }
    this.scene.add(kbGroup);

    // Retro Mouse
    const mouseGroup = new THREE.Group();
    mouseGroup.position.set(410, 18, 355);
    const mouseBody = new THREE.Mesh(new THREE.BoxGeometry(98, 26, 156), beigePlastic);
    mouseBody.castShadow = true;
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 12, 12), darkMetal);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 11, -42);
    mouseGroup.add(mouseBody, wheel);
    this.scene.add(mouseGroup);

    // Articulated Desk Lamp (Left)
    const lampGroup = new THREE.Group();
    lampGroup.position.set(-1040, 0, -320);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(112, 128, 34, 24), darkMetal);
    lampBase.position.y = 17;
    lampBase.castShadow = true;
    const lowerArm = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 540, 12), darkMetal);
    lowerArm.position.set(32, 280, 20);
    lowerArm.rotation.z = -0.14;
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 500, 12), darkMetal);
    upperArm.position.set(128, 730, 80);
    upperArm.rotation.z = -0.62;
    upperArm.rotation.x = 0.25;
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(112, 168, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x203547, roughness: 0.4, metalness: 0.4, side: THREE.DoubleSide })
    );
    shade.position.set(220, 920, 140);
    shade.rotation.z = -0.72;
    shade.rotation.x = 0.28;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(36, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xffe4a8 })
    );
    bulb.position.set(232, 890, 144);
    lampGroup.add(lampBase, lowerArm, upperArm, shade, bulb);
    this.scene.add(lampGroup);

    // Coffee Mug + Rising Steam
    const mugGroup = new THREE.Group();
    mugGroup.position.set(-730, 0, 200);
    const mugBody = new THREE.Mesh(
      new THREE.CylinderGeometry(56, 50, 120, 24),
      new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.35 })
    );
    mugBody.position.y = 60;
    mugBody.castShadow = true;
    const coffee = new THREE.Mesh(
      new THREE.CircleGeometry(48, 20),
      new THREE.MeshStandardMaterial({ color: 0x2a160a, roughness: 0.2 })
    );
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 112;
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(32, 8, 10, 20, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.35 })
    );
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(54, 60, 0);
    mugGroup.add(mugBody, coffee, handle);
    this.scene.add(mugGroup);

    const steamMat = new THREE.MeshBasicMaterial({
      color: 0xdbe7ef,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });
    for (let i = 0; i < 10; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(16 + (i % 3) * 6, 8, 8), steamMat.clone());
      puff.userData = {
        phase: (i / 10) * Math.PI * 2,
        speed: 0.32 + (i % 4) * 0.06,
        originX: -730,
        originZ: 200,
      };
      this.scene.add(puff);
      this.steamParticles.push(puff);
    }

    // Potted Succulent Plant (Right front)
    const plantGroup = new THREE.Group();
    plantGroup.position.set(810, 0, 240);
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(80, 56, 112, 18),
      new THREE.MeshStandardMaterial({ color: 0xb6623c, roughness: 0.85 })
    );
    pot.position.y = 56;
    pot.castShadow = true;
    plantGroup.add(pot);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b8c64, roughness: 0.65 });
    for (let i = 0; i < 9; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(26, 96, 8), leafMat);
      const ang = (i / 9) * Math.PI * 2;
      leaf.position.set(Math.cos(ang) * 36, 132 + (i % 2) * 20, Math.sin(ang) * 36);
      leaf.rotation.z = -Math.cos(ang) * 0.45;
      leaf.rotation.x = Math.sin(ang) * 0.45;
      plantGroup.add(leaf);
    }
    this.scene.add(plantGroup);

    // Stack of Books (Left front)
    const booksGroup = new THREE.Group();
    booksGroup.position.set(-1080, 0, 220);
    booksGroup.rotation.y = 0.24;
    [
      { w: 250, h: 36, d: 344, c: 0x173d6c, y: 18 },
      { w: 232, h: 32, d: 328, c: 0x2f6b65, y: 52 },
      { w: 216, h: 28, d: 312, c: 0xb57a3c, y: 82 },
    ].forEach((b) => {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(b.w, b.h, b.d),
        new THREE.MeshStandardMaterial({ color: b.c, roughness: 0.75 })
      );
      book.position.y = b.y;
      book.castShadow = true;
      booksGroup.add(book);
    });
    this.scene.add(booksGroup);
  }

  buildMonitorAndScreen() {
    const beigeCasing = new THREE.MeshStandardMaterial({ color: 0xd9d2c0, roughness: 0.52, metalness: 0.06 });
    const innerBezelMat = new THREE.MeshStandardMaterial({ color: 0x191f26, roughness: 0.7 });

    const monitorBase = new THREE.Group();
    monitorBase.position.set(0, 0, MONITOR_BASE_Z);
    this.scene.add(monitorBase);

    // Stand foot + neck
    const foot = new THREE.Mesh(new THREE.BoxGeometry(580, 36, 460), beigeCasing);
    foot.position.set(0, 18, 0);
    foot.castShadow = true;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(112, 136, 220, 20), beigeCasing);
    neck.position.set(0, 140, -20);
    monitorBase.add(foot, neck);

    // Monitor Head
    this.monitorHead = new THREE.Group();
    this.monitorHead.position.set(0, MONITOR_CENTER_Y, 0);
    monitorBase.add(this.monitorHead);

    const barT = 84;
    const frameW = WORLD_SCREEN_W + barT * 2;
    const frameH = WORLD_SCREEN_H + barT * 2;

    // Rear CRT housing placed well behind screen plane (never overlaps or z-fights cutout)
    const rearBox = new THREE.Mesh(new THREE.BoxGeometry(frameW, frameH, 160), beigeCasing);
    rearBox.position.set(0, 0, -40);
    rearBox.castShadow = true;
    rearBox.receiveShadow = true;
    this.monitorHead.add(rearBox);

    const rearTube = new THREE.Mesh(new THREE.BoxGeometry(frameW * 0.74, frameH * 0.74, 290), beigeCasing);
    rearTube.position.set(0, -14, -265);
    rearTube.castShadow = true;
    this.monitorHead.add(rearTube);

    // Outer bezel bars framing the 1024 x 768 screen opening
    const bezelZ = SCREEN_Z_OFFSET - 8;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(frameW, barT, 120), beigeCasing);
    topBar.position.set(0, WORLD_SCREEN_H / 2 + barT / 2, bezelZ);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(frameW, barT, 120), beigeCasing);
    botBar.position.set(0, -(WORLD_SCREEN_H / 2 + barT / 2), bezelZ);
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(barT, WORLD_SCREEN_H, 120), beigeCasing);
    leftBar.position.set(-(WORLD_SCREEN_W / 2 + barT / 2), 0, bezelZ);
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(barT, WORLD_SCREEN_H, 120), beigeCasing);
    rightBar.position.set(WORLD_SCREEN_W / 2 + barT / 2, 0, bezelZ);
    this.monitorHead.add(topBar, botBar, leftBar, rightBar);

    // Dark recessed inner lip framing the screen edge
    const innerT = 14;
    const innerZ = SCREEN_Z_OFFSET + 16;
    const innerTop = new THREE.Mesh(new THREE.BoxGeometry(WORLD_SCREEN_W + innerT * 2, innerT, 34), innerBezelMat);
    innerTop.position.set(0, WORLD_SCREEN_H / 2 + innerT / 2, innerZ);
    const innerBot = new THREE.Mesh(new THREE.BoxGeometry(WORLD_SCREEN_W + innerT * 2, innerT, 34), innerBezelMat);
    innerBot.position.set(0, -(WORLD_SCREEN_H / 2 + innerT / 2), innerZ);
    const innerLeft = new THREE.Mesh(new THREE.BoxGeometry(innerT, WORLD_SCREEN_H, 34), innerBezelMat);
    innerLeft.position.set(-(WORLD_SCREEN_W / 2 + innerT / 2), 0, innerZ);
    const innerRight = new THREE.Mesh(new THREE.BoxGeometry(innerT, WORLD_SCREEN_H, 34), innerBezelMat);
    innerRight.position.set(WORLD_SCREEN_W / 2 + innerT / 2, 0, innerZ);
    this.monitorHead.add(innerTop, innerBot, innerLeft, innerRight);

    // Monitor power LED
    const powerLed = new THREE.Mesh(
      new THREE.SphereGeometry(9, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x42f58d })
    );
    powerLed.position.set(WORLD_SCREEN_W / 2 - 42, -(WORLD_SCREEN_H / 2 + 44), bezelZ + 62);
    this.monitorHead.add(powerLed);

    // Sticky note on lower-left monitor bezel
    const sticky = new THREE.Mesh(
      new THREE.PlaneGeometry(112, 112),
      new THREE.MeshStandardMaterial({ map: createStickyNoteTexture(), roughness: 0.75 })
    );
    sticky.position.set(-(WORLD_SCREEN_W / 2 + 24), -(WORLD_SCREEN_H / 2 - 58), bezelZ + 62);
    sticky.rotation.z = -0.09;
    this.monitorHead.add(sticky);

    // Screen Anchor & WebGL Cutout Plane (100% pure alpha=0 cutout, zero overlapping glass flicker)
    this.screenAnchor = new THREE.Object3D();
    this.screenAnchor.position.set(0, 0, SCREEN_Z_OFFSET);
    this.monitorHead.add(this.screenAnchor);

    const cutoutMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      opacity: 0,
      blending: THREE.NoBlending,
      side: THREE.FrontSide,
    });
    const cutoutMesh = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_SCREEN_W, WORLD_SCREEN_H), cutoutMat);
    this.screenAnchor.add(cutoutMesh);

    // CSS3D DOM Screen Mount at 1:1 pixel scale
    this.monitorDomEl = document.createElement("div");
    this.monitorDomEl.id = "monitor-os-root";
    this.monitorDomEl.style.width = `${SCREEN_WIDTH}px`;
    this.monitorDomEl.style.height = `${SCREEN_HEIGHT}px`;
    this.monitorDomEl.style.overflow = "hidden";
    this.monitorDomEl.style.background = "#007e80";
    this.monitorDomEl.style.pointerEvents = "auto";

    this.cssObject = new CSS3DObject(this.monitorDomEl);
    this.cssScene.add(this.cssObject);
  }

  getMonitorDomElement() {
    return this.monitorDomEl;
  }

  syncCssScreenTransform() {
    this.scene.updateMatrixWorld(true);
    this.screenAnchor.getWorldPosition(this.screenWorldPos);
    this.screenAnchor.getWorldQuaternion(this.screenWorldQuat);
    this.cssObject.position.copy(this.screenWorldPos);
    this.cssObject.quaternion.copy(this.screenWorldQuat);
  }

  initControls() {
    this.orbit = new OrbitControls(this.camera, this.webglRenderer.domElement);
    this.orbit.enableDamping = true;
    this.orbit.dampingFactor = 0.06;
    this.orbit.minDistance = 750;
    this.orbit.maxDistance = 6500;
    this.orbit.maxPolarAngle = Math.PI * 0.52;
    this.orbit.target.copy(this.keyframes.desk.target);
    this.orbit.enabled = false;
  }

  bindEvents() {
    const { signal } = this.eventController;
    window.addEventListener("resize", () => this.onResize(), { signal });

    window.addEventListener("pointermove", (e) => {
      this.pointer.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      this.pointer.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
    }, { passive: true, signal });

    document.addEventListener("pointerdown", (e) => {
      if (this.freeCam || this.flatMode || this.mode === "loading") return;
      if (!(e.target instanceof Element) || e.target.closest("#monitor-os-root, #hud-controls")) {
        return;
      }
      if (this.mode === "idle") {
        this.setMode("desk");
      } else if (this.mode === "monitor") {
        this.setMode("desk");
      } else if (this.mode === "desk") {
        this.setMode("idle");
      }
    }, { signal });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.mode === "monitor") {
        this.setMode("desk");
      }
    }, { signal });
  }

  setMode(mode) {
    if (mode === "orbit") {
      this.freeCam = true;
      this.mode = "orbit";
      this.orbit.enabled = true;
      this.orbit.target.copy(this.keyframes.desk.target);
      this.webglContainer.style.pointerEvents = "auto";
      this.onModeChange?.("orbit");
      return;
    }

    this.freeCam = false;
    this.orbit.enabled = false;
    this.webglContainer.style.pointerEvents = "none";

    const kf = this.keyframes[mode] || this.keyframes.idle;
    this.mode = mode;
    this.targetCamPos.copy(kf.position);
    this.targetCamTarget.copy(kf.target);
    this.onModeChange?.(mode);
  }

  setFlatMode(enabled) {
    if (this.flatMode === enabled) return;
    this.flatMode = enabled;
    if (enabled) {
      if (this.frameRequest !== null) cancelAnimationFrame(this.frameRequest);
      this.frameRequest = null;
    } else if (this.frameRequest === null) {
      this.clock.start();
      this.animate();
    }
  }

  dispose() {
    this.setFlatMode(true);
    this.eventController.abort();
    this.orbit?.dispose();
    this.webglRenderer?.dispose();
    this.scene?.traverse((object) => {
      object.geometry?.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.filter(Boolean).forEach((material) => {
        for (const value of Object.values(material)) {
          if (value?.isTexture) value.dispose();
        }
        material.dispose();
      });
    });
    this.webglRenderer?.domElement.remove();
    this.cssRenderer?.domElement.remove();
  }

  triggerKeyBounce() {
    if (!this.keycaps.length) return;
    const key = this.keycaps[Math.floor(Math.random() * this.keycaps.length)];
    key.position.y = key.userData.baseY - 7;
  }

  onResize() {
    if (!this.camera || !this.webglRenderer || !this.cssRenderer) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.webglRenderer.setSize(w, h);
    this.cssRenderer.setSize(w, h);

    this.computeKeyframes();
    if (!this.freeCam && this.keyframes[this.mode]) {
      this.targetCamPos.copy(this.keyframes[this.mode].position);
      this.targetCamTarget.copy(this.keyframes[this.mode].target);
    }
  }

  animate() {
    if (this.flatMode) {
      this.frameRequest = null;
      return;
    }
    this.frameRequest = requestAnimationFrame(() => this.animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    if (this.freeCam) {
      this.orbit.update();
    } else {
      const desiredPos = this.desiredCamPos.copy(this.targetCamPos);
      const desiredTarget = this.desiredCamTarget.copy(this.targetCamTarget);

      if (this.mode === "idle") {
        desiredPos.x += Math.sin(elapsed * 0.35) * 90 + this.pointer.x * 80;
        desiredPos.y += Math.cos(elapsed * 0.25) * 40 + this.pointer.y * 45;
      } else if (this.mode === "desk") {
        desiredPos.x += this.pointer.x * 75;
        desiredPos.y += this.pointer.y * 45;
      }
      // Monitor mode stays rock-steady (no pointer wobble) for crystal-clear reading/typing

      const lerpAlpha = 1 - Math.exp(-4.8 * dt);
      if (this.camPos.distanceToSquared(desiredPos) < 0.04) {
        this.camPos.copy(desiredPos);
      } else {
        this.camPos.lerp(desiredPos, lerpAlpha);
      }
      if (this.camTarget.distanceToSquared(desiredTarget) < 0.04) {
        this.camTarget.copy(desiredTarget);
      } else {
        this.camTarget.lerp(desiredTarget, lerpAlpha);
      }

      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camTarget);
    }

    // Keycap spring-back
    for (let i = 0; i < this.keycaps.length; i++) {
      const k = this.keycaps[i];
      if (k.position.y < k.userData.baseY) {
        k.position.y = Math.min(k.userData.baseY, k.position.y + dt * 75);
      }
    }

    // Coffee steam rise
    for (let i = 0; i < this.steamParticles.length; i++) {
      const p = this.steamParticles[i];
      const t = (elapsed * p.userData.speed + p.userData.phase) % 1;
      p.position.set(
        p.userData.originX + Math.sin(elapsed * 1.4 + p.userData.phase) * 24,
        136 + t * 220,
        p.userData.originZ + Math.cos(elapsed * 1.1 + p.userData.phase) * 16
      );
      const s = 0.7 + t * 1.3;
      p.scale.set(s, s, s);
      p.material.opacity = Math.sin(t * Math.PI) * 0.16;
    }

    // Subtle HDD LED activity
    this.ledMeshes.forEach((led, idx) => {
      const pulse = Math.sin(elapsed * 9 + idx * 3) > 0.35;
      led.material.color.setHex(pulse ? 0xffb347 : 0x5c3e14);
    });

    this.webglRenderer.render(this.scene, this.camera);
    this.cssRenderer.render(this.cssScene, this.camera);
  }
}
