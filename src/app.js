import { soundEngine } from "./audio/soundEngine.js";
import { DesktopOS } from "./os/desktopOS.js";
import { WorkstationScene, SCREEN_WIDTH, SCREEN_HEIGHT } from "./scene/workstationScene.js";

const cssContainer = document.querySelector("#css");
const webglContainer = document.querySelector("#webgl");
const hudEl = document.querySelector("#hud-controls");
const flatOverlay = document.querySelector("#flat-os-overlay");

let scene = null;
let os = null;
let currentMode = "loading";
let isFlatMode = false;
let cssScreenParent = null;

function renderHud() {
  hudEl.innerHTML = `
    <div class="hud-bar">
      ${scene ? `<div class="hud-group">
        <button type="button" data-cam="idle" class="${currentMode === "idle" && !isFlatMode ? "is-active" : ""}">Room</button>
        <button type="button" data-cam="desk" class="${currentMode === "desk" && !isFlatMode ? "is-active" : ""}">Desk</button>
        <button type="button" data-cam="monitor" class="${currentMode === "monitor" && !isFlatMode ? "is-active" : ""}">Screen</button>
        <button type="button" data-cam="orbit" class="${currentMode === "orbit" && !isFlatMode ? "is-active" : ""}">Free Orbit</button>
      </div>` : ""}
      <div class="hud-group">
        ${scene ? `<button type="button" id="hud-flat-toggle" class="${isFlatMode ? "is-active" : ""}">
          ${isFlatMode ? "3D View" : "Fullscreen OS"}
        </button>` : ""}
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

  hudEl.querySelector("#hud-flat-toggle")?.addEventListener("click", () => {
    soundEngine.clickDown();
    toggleFlatMode(!isFlatMode);
  });
}

function getHintText() {
  if (!scene) return "3D rendering unavailable · Portfolio is running in 2D mode";
  if (isFlatMode) return "Fullscreen OS active · Click '3D View' to return to the 3D workstation";
  if (currentMode === "monitor") return "Screen focused · Drag windows or type in Terminal · Press Esc or click outside to step back";
  if (currentMode === "orbit") return "Free Orbit · Drag to rotate, scroll to zoom · Choose Desk or Screen to snap back";
  if (currentMode === "desk") return "Desk view · Click inside the monitor screen to focus AdityaOS";
  return "Room view · Click the monitor to use AdityaOS, or click the desk to zoom closer";
}

function toggleFlatMode(enable) {
  const monitorEl = scene?.getMonitorDomElement();
  if (!monitorEl || !scene) return false;
  isFlatMode = enable;

  if (enable) {
    scene.setFlatMode(true);
    // CSS3DRenderer wraps each object in its own transformed element. Keep
    // that exact parent so the monitor returns with its cached 3D transform.
    cssScreenParent = monitorEl.parentElement;
    flatOverlay.hidden = false;
    flatOverlay.appendChild(monitorEl);
    monitorEl.classList.add("is-flat-screen");
  } else {
    monitorEl.classList.remove("is-flat-screen");
    monitorEl.style.width = `${SCREEN_WIDTH}px`;
    monitorEl.style.height = `${SCREEN_HEIGHT}px`;
    flatOverlay.hidden = true;
    const cameraElement = scene.cssRenderer.domElement.firstElementChild;
    const returnParent = cssScreenParent?.isConnected
      ? cssScreenParent
      : cameraElement?.firstElementChild || cameraElement;
    returnParent?.appendChild(monitorEl);
    cssScreenParent = null;
    scene.setFlatMode(false);
    scene.syncCssScreenTransform();
  }
  renderHud();
  return true;
}

function init() {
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
        window.location.reload();
      },
    });

    hudEl.hidden = false;
    renderHud();
    scene.setMode("desk");
  } catch (err) {
    console.warn("WebGL unavailable, launching 2D OS mode:", err);
    scene?.dispose();
    scene = null;
    isFlatMode = true;
    const fallbackRoot = document.createElement("div");
    flatOverlay.hidden = false;
    flatOverlay.appendChild(fallbackRoot);
    fallbackRoot.classList.add("is-flat-screen");
    os = new DesktopOS(fallbackRoot, { soundEngine });
  }
}

init();
