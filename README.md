# Aditya Aadarsh — 3D Workstation & Portfolio OS

An interactive 3D developer desk and retro CRT computer screen portfolio inspired by `tawfeeq-portfolio.vercel.app`, customized with Aditya Aadarsh's resume details.

## Features

- **BIOS Boot Screen**: Retro POST/BIOS boot sequence with startup chime and keyboard/mouse click sound synthesis (`Web Audio API`).
- **3D Workstation Scene (`Three.js` + `CSS3DRenderer`)**: Warm desk lamp lighting, CRT monitor with glass reflection/scanlines, animated mechanical keyboard, desktop tower with status LEDs, coffee mug with rising steam, desk plant, books, and framed wall poster.
- **Camera Modes**: Smoothly transition between **Room**, **Desk**, **Screen Focus**, and **Free Orbit** (`OrbitControls`), plus a **Fullscreen OS** toggle.
- **Interactive Retro OS (`AdityaOS 98`)**: Draggable, minimizable, maximizable windows inside the 3D monitor (`Welcome`, `About`, `ProjectsHub`, `Experience`, `Skills`, `Education`, `Terminal`, `Resume`, and `Contact`).

## Run Locally

Serve `br/outputs/portfolio-os-starter` with any static HTTP server (required for ES modules):

```bash
npx serve .
```

Or with Python:

```bash
python -m http.server 8080
```

## Structure

- `index.html`: App shell & Three.js importmap
- `src/data/portfolio.js`: Resume data for Aditya Aadarsh
- `src/scene/workstationScene.js`: 3D desk, props, lighting, camera keyframes, and CSS3DRenderer CRT screen mount
- `src/os/desktopOS.js`: Multi-window retro OS and interactive Terminal
- `src/audio/soundEngine.js`: Web Audio API retro sound synthesizer
- `src/app.js`: Boot sequence, HUD controls, and scene/OS integration
- `src/styles.css`: Styling for BIOS, HUD, and retro OS windows
