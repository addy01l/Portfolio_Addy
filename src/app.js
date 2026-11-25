import { portfolio as p } from "./data/portfolio.js";
import { soundEngine } from "./audio/soundEngine.js";
import { DesktopOS } from "./os/desktopOS.js";
import { WorkstationScene, SCREEN_WIDTH, SCREEN_HEIGHT } from "./scene/workstationScene.js";

const cssContainer = document.querySelector("#css");
const webglContainer = document.querySelector("#webgl");
const hudEl = document.querySelector("#hud-controls");
const biosEl = document.querySelector("#bios-overlay");
const flatOverlay = document.querySelector("#flat-os-overlay");

let scene = null;
let os = null;
let currentMode = "loading";
let isFlatMode = false;

function renderBios() {
  biosEl.hidden = false;
  biosEl.classList.remove("is-fading");
  delete biosEl.dataset.started;

  biosEl.innerHTML = `
    <div class="bios-shell">
      <header class="bios-header">
        <div>
          <p>AADARSH SYSTEMS BIOS v2.6 (AI &amp; ML Edition)</p>
          <p>Copyright (C) 2026, Aditya Aadarsh — Dehradun, IN</p>
        </div>
        <p class="bios-tag">BUILD 08.2024-2028</p>
      </header>

      <section class="bios-body">
        <p>CPU: B.Tech CSE (AI &amp; ML) @ Shivalik College of Engineering</p>
        <p>Memory Test: 65536K OK — Backend, System Design, DevOps, GenAI</p>
        <p>Initializing 3D CRT Workstation &amp; ${p.osName}...</p>
        <div class="bios-progress"><span id="bios-bar"></span></div>
        <p id="bios-status" class="bios-status">LOADING WORKSTATION MODULES<span class="bios-cursor"></span></p>
        <p class="bios-tip">TIP: Click the monitor screen to use the OS, or click the room to change camera angle.</p>
      </section>

      <footer class="bios-footer">
        <button id="bios-start" class="bios-start-btn" type="button">
          <span>PRESS START TO BOOT WORKSTATION</span>
        </button>
      </footer>
    </div>
  `;

  const bar = biosEl.querySelector("#bios-bar");
  const status = biosEl.querySelector("#bios-status");
  setTimeout(() => {
    if (bar) bar.style.width = "100%";
    if (status) status.innerHTML = `ALL MODULES READY — CLICK START OR PRESS ENTER<span class="bios-cursor"></span>`;
  }, 450);

  const startBtn = biosEl.querySelector("#bios-start");
  const launch = () => {
    if (biosEl.dataset.started === "1") return;
    biosEl.dataset.started = "1";
    soundEngine.biosBeep();
    setTimeout(() => soundEngine.startupChime(), 160);
    biosEl.classList.add("is-fading");
    setTimeout(() => {
      biosEl.hidden = true;
      hudEl.hidden = false;
      if (scene) {
        scene.setMode("idle");
        setTimeout(() => {
          if (currentMode === "idle" && !isFlatMode) scene.setMode("desk");
        }, 850);
      }
    }, 420);
  };

  startBtn.addEventListener("click", launch);
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Enter" && biosEl.dataset.started !== "1") {
        launch();
      }
    },
    { once: true }
  );
}

function renderHud() {
  hudEl.innerHTML = `
    <div class="hud-bar">
      <div class="hud-group">
        <button type="button" data-cam="idle" class="${currentMode === "idle" && !isFlatMode ? "is-active" : ""}">Room</button>
        <button type="button" data-cam="desk" class="${currentMode === "desk" && !isFlatMode ? "is-active" : ""}">Desk</button>
        <button type="button" data-cam="monitor" class="${currentMode === "monitor" && !isFlatMode ? "is-active" : ""}">Screen</button>
        <button type="button" data-cam="orbit" class="${currentMode === "orbit" && !isFlatMode ? "is-active" : ""}">Free Orbit</button>
      </div>
      <div class="hud-group">
        <button type="button" id="hud-flat-toggle" class="${isFlatMode ? "is-active" : ""}">
          ${isFlatMode ? "3D View" : "Fullscreen OS"}
        </button>
        <button type="button" id="hud-mute">${soundEngine.muted ? "🔇 Muted" : "🔊 Sound"}</button>
      </div>
    </div>
    <p class="hud-hint">${getHintText()}</p>
  `;

  hudEl.querySelectorAll("[data-cam]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (isFlatMode) toggleFlatMode(false);
      soundEngine.clickDown();
      scene?.setMode(btn.dataset.cam);
    });
  });

  hudEl.querySelector("#hud-mute").addEventListener("click", () => {
    soundEngine.toggleMute();
    renderHud();
  });

  hudEl.querySelector("#hud-flat-toggle").addEventListener("click", () => {
    soundEngine.clickDown();
    toggleFlatMode(!isFlatMode);
  });
}

function getHintText() {
  if (isFlatMode) return "Fullscreen OS active · Click '3D View' to return to the 3D workstation";
  if (currentMode === "monitor") return "Screen focused · Drag windows or type in Terminal · Press Esc or click outside to step back";
  if (currentMode === "orbit") return "Free Orbit · Drag to rotate, scroll to zoom · Choose Desk or Screen to snap back";
  if (currentMode === "desk") return "Desk view · Click inside the monitor screen to focus AdityaOS";
  return "Room view · Click the monitor to use AdityaOS, or click the desk to zoom closer";
}

function toggleFlatMode(enable) {
  isFlatMode = enable;
  const monitorEl = scene?.getMonitorDomElement();
  if (!monitorEl || !scene) return;

  if (enable) {
    scene.setFlatMode(true);
    flatOverlay.hidden = false;
    flatOverlay.appendChild(monitorEl);
    monitorEl.classList.add("is-flat-screen");
    monitorEl.style.transform = "";
  } else {
    monitorEl.classList.remove("is-flat-screen");
    monitorEl.style.width = `${SCREEN_WIDTH}px`;
    monitorEl.style.height = `${SCREEN_HEIGHT}px`;
    flatOverlay.hidden = true;
    const cameraElement = scene.cssRenderer.domElement.firstElementChild;
    if (cameraElement) cameraElement.appendChild(monitorEl);
    scene.setFlatMode(false);
    scene.syncCssScreenTransform();
  }
  renderHud();
}

function init() {
  renderBios();

  try {
    scene = new WorkstationScene({
      webglContainer,
      cssContainer,
      onModeChange: (mode) => {
        currentMode = mode;
        renderHud();
      },
    });

    os = new DesktopOS(scene.getMonitorDomElement(), {
      soundEngine,
      onScreenInteract: () => {
        if (!isFlatMode && currentMode !== "monitor" && currentMode !== "orbit") {
          scene.setMode("monitor");
        }
      },
      onKeyActivity: () => {
        scene.triggerKeyBounce();
      },
      onStepBack: () => {
        if (isFlatMode) toggleFlatMode(false);
        scene.setMode("desk");
      },
      onReboot: () => {
        if (isFlatMode) toggleFlatMode(false);
        scene.setMode("loading");
        hudEl.hidden = true;
        renderBios();
      },
    });

    renderHud();
  } catch (err) {
    console.warn("WebGL unavailable, launching 2D OS mode:", err);
    isFlatMode = true;
    const fallbackRoot = document.createElement("div");
    flatOverlay.hidden = false;
    flatOverlay.appendChild(fallbackRoot);
    fallbackRoot.classList.add("is-flat-screen");
    os = new DesktopOS(fallbackRoot, { soundEngine });
  }
}

init();
