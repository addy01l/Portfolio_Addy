import { portfolio as p } from "../data/portfolio.js";

const esc = (text) =>
  String(text).replace(/[&<>'"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c])
  );

const APP_DEFS = {
  welcome: { title: "Welcome.exe", icon: "🖥️", width: 640, height: 440, x: 175, y: 42 },
  about: { title: "About.exe", icon: "👤", width: 620, height: 470, x: 195, y: 54 },
  projects: { title: "ProjectsHub.exe", icon: "📁", width: 710, height: 520, x: 145, y: 34 },
  experience: { title: "Experience.log", icon: "💼", width: 630, height: 460, x: 185, y: 50 },
  skills: { title: "TechStack.sys", icon: "🧰", width: 650, height: 490, x: 170, y: 44 },
  education: { title: "Academics.doc", icon: "🎓", width: 620, height: 470, x: 205, y: 62 },
  terminal: { title: "Command Prompt", icon: "⌨️", width: 620, height: 430, x: 215, y: 76 },
  resume: { title: "Resume.txt", icon: "📄", width: 690, height: 530, x: 160, y: 28 },
  contact: { title: "Contact.me", icon: "✉️", width: 560, height: 470, x: 230, y: 58 },
};

const DESKTOP_ICONS = [
  { id: "about", label: "About Me", icon: "👤" },
  { id: "projects", label: "Projects", icon: "📁" },
  { id: "experience", label: "Experience", icon: "💼" },
  { id: "skills", label: "Skills", icon: "🧰" },
  { id: "education", label: "Education", icon: "🎓" },
  { id: "terminal", label: "Terminal", icon: "⌨️" },
  { id: "resume", label: "Resume", icon: "📄" },
  { id: "contact", label: "Contact", icon: "✉️" },
];

export class DesktopOS {
  constructor(rootEl, { soundEngine, onScreenInteract, onKeyActivity, onStepBack, onReboot } = {}) {
    this.root = rootEl;
    this.sound = soundEngine;
    this.onScreenInteract = onScreenInteract;
    this.onKeyActivity = onKeyActivity;
    this.onStepBack = onStepBack;
    this.onReboot = onReboot;

    this.windows = new Map();
    this.zCounter = 10;
    this.activeId = null;
    this.startMenuOpen = false;
    this.projectFilter = "All";
    this.commandLog = [];
    this.commandIndex = -1;
    this.terminalHistory = [
      `AdityaOS [Version 98.2026] — Shivalik College of Engineering (AI & ML)`,
      `Type "help" for available commands, or "neofetch" for system summary.`,
    ];

    this.renderShell();
    this.openApp("welcome");
    this.startClock();
  }

  renderShell() {
    this.root.innerHTML = `
      <div class="os-screen" id="os-screen">
        <div class="os-wallpaper-grid"></div>
        <div class="os-desktop-icons">
          ${DESKTOP_ICONS.map(
            (item) => `
              <button class="os-icon" data-open-app="${item.id}" title="Open ${esc(item.label)}">
                <span class="os-icon__glyph">${item.icon}</span>
                <span class="os-icon__label">${esc(item.label)}</span>
              </button>`
          ).join("")}
          <a class="os-icon" href="${esc(p.links.website)}" target="_blank" rel="noopener noreferrer" title="Portfolio website">
            <span class="os-icon__glyph">🌐</span>
            <span class="os-icon__label">Website</span>
          </a>
          <a class="os-icon" href="${esc(p.links.github)}" target="_blank" rel="noopener noreferrer" title="GitHub">
            <span class="os-icon__glyph">🐙</span>
            <span class="os-icon__label">GitHub</span>
          </a>
          <a class="os-icon" href="${esc(p.links.linkedin)}" target="_blank" rel="noopener noreferrer" title="LinkedIn">
            <span class="os-icon__glyph">🔗</span>
            <span class="os-icon__label">LinkedIn</span>
          </a>
          <a class="os-icon" href="${esc(p.links.leetcode)}" target="_blank" rel="noopener noreferrer" title="LeetCode">
            <span class="os-icon__glyph">⚡</span>
            <span class="os-icon__label">LeetCode</span>
          </a>
        </div>

        <div class="os-windows-layer" id="os-windows-layer"></div>

        <div class="os-start-menu" id="os-start-menu" hidden>
          <div class="os-start-menu__rail"><span>ADITYA<b>OS</b></span></div>
          <div class="os-start-menu__items">
            ${Object.entries(APP_DEFS)
              .map(
                ([id, def]) => `
                  <button class="os-start-item" data-open-app="${id}">
                    <span>${def.icon}</span><span>${esc(def.title)}</span>
                  </button>`
              )
              .join("")}
            <div class="os-start-sep"></div>
            <a class="os-start-item" href="${esc(p.links.website)}" target="_blank" rel="noopener noreferrer">
              <span>🌐</span><span>Portfolio (${esc(p.links.websiteHandle)})</span>
            </a>
            <a class="os-start-item" href="${esc(p.links.github)}" target="_blank" rel="noopener noreferrer">
              <span>🐙</span><span>GitHub (${esc(p.links.githubHandle)})</span>
            </a>
            <a class="os-start-item" href="${esc(p.links.linkedin)}" target="_blank" rel="noopener noreferrer">
              <span>🔗</span><span>LinkedIn</span>
            </a>
            <a class="os-start-item" href="${esc(p.links.leetcode)}" target="_blank" rel="noopener noreferrer">
              <span>⚡</span><span>LeetCode</span>
            </a>
            <div class="os-start-sep"></div>
            <button class="os-start-item" data-os-action="step-back">
              <span>🔭</span><span>Zoom Out to Desk</span>
            </button>
            <button class="os-start-item" data-os-action="reboot">
              <span>🔄</span><span>Reboot Workstation</span>
            </button>
          </div>
        </div>

        <footer class="os-taskbar">
          <button class="os-start-btn" id="os-start-btn" type="button">
            <span class="os-win-flag">❖</span> Start
          </button>
          <div class="os-taskbar-tabs" id="os-taskbar-tabs"></div>
          <div class="os-tray">
            <span class="os-tray-status" title="${esc(p.availability)}">● Online</span>
            <time id="os-clock">00:00</time>
          </div>
        </footer>
      </div>
    `;

    this.windowsLayer = this.root.querySelector("#os-windows-layer");
    this.taskbarTabs = this.root.querySelector("#os-taskbar-tabs");
    this.startMenuEl = this.root.querySelector("#os-start-menu");
    this.startBtn = this.root.querySelector("#os-start-btn");

    this.root.addEventListener("pointerdown", () => {
      this.onScreenInteract?.();
      this.sound?.clickDown();
    });

    this.root.addEventListener("click", (e) => {
      const openBtn = e.target.closest("[data-open-app]");
      if (openBtn) {
        e.stopPropagation();
        this.closeStartMenu();
        this.openApp(openBtn.dataset.openApp);
        return;
      }

      const actionBtn = e.target.closest("[data-os-action]");
      if (actionBtn) {
        e.stopPropagation();
        this.closeStartMenu();
        if (actionBtn.dataset.osAction === "step-back") {
          this.onStepBack?.();
        } else if (actionBtn.dataset.osAction === "reboot") {
          this.onReboot?.();
        }
        return;
      }

      if (!e.target.closest("#os-start-menu") && !e.target.closest("#os-start-btn")) {
        this.closeStartMenu();
      }
    });

    this.startBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.startMenuOpen = !this.startMenuOpen;
      this.startMenuEl.hidden = !this.startMenuOpen;
      this.startBtn.classList.toggle("is-active", this.startMenuOpen);
    });
  }

  closeStartMenu() {
    this.startMenuOpen = false;
    this.startMenuEl.hidden = true;
    this.startBtn.classList.remove("is-active");
  }

  openApp(id) {
    if (!APP_DEFS[id]) return;

    if (this.windows.has(id)) {
      const state = this.windows.get(id);
      state.minimized = false;
      state.el.style.display = "flex";
      this.focusWindow(id);
      return;
    }

    const def = APP_DEFS[id];
    const offset = (this.windows.size % 5) * 18;
    const state = {
      id,
      title: def.title,
      icon: def.icon,
      x: Math.min(def.x + offset, 1024 - def.width - 12),
      y: Math.min(def.y + offset, 768 - def.height - 46),
      width: def.width,
      height: def.height,
      minimized: false,
      maximized: false,
      el: null,
    };

    const winEl = document.createElement("section");
    winEl.className = "os-window";
    winEl.dataset.winId = id;
    winEl.style.left = `${state.x}px`;
    winEl.style.top = `${state.y}px`;
    winEl.style.width = `${state.width}px`;
    winEl.style.height = `${state.height}px`;

    winEl.innerHTML = `
      <header class="os-titlebar" data-drag-handle="${id}">
        <span class="os-titlebar__title">${def.icon} ${esc(def.title)}</span>
        <div class="os-titlebar__controls">
          <button type="button" data-win-act="min" title="Minimize">_</button>
          <button type="button" data-win-act="max" title="Maximize">□</button>
          <button type="button" data-win-act="close" title="Close">×</button>
        </div>
      </header>
      <div class="os-window__body">${this.renderAppBody(id)}</div>
    `;

    state.el = winEl;
    this.windows.set(id, state);
    this.windowsLayer.appendChild(winEl);
    this.bindWindowEvents(state);
    this.focusWindow(id);
    this.sound?.windowOpen();
  }

  bindWindowEvents(state) {
    const { el, id } = state;

    el.addEventListener("pointerdown", () => this.focusWindow(id));

    el.querySelectorAll("[data-win-act]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const act = btn.dataset.winAct;
        if (act === "close") this.closeApp(id);
        else if (act === "min") this.minimizeApp(id);
        else if (act === "max") this.toggleMaximizeApp(id);
      });
    });

    const handle = el.querySelector("[data-drag-handle]");
    handle.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button") || state.maximized) return;
      e.preventDefault();
      this.focusWindow(id);

      const startClientX = e.clientX;
      const startClientY = e.clientY;
      const startX = state.x;
      const startY = state.y;

      // Account for CSS3D perspective / scale between DOM pixels and logical 1024x768 screen
      const screenRect = this.root.querySelector("#os-screen").getBoundingClientRect();
      const scaleX = 1024 / Math.max(screenRect.width, 1);
      const scaleY = 768 / Math.max(screenRect.height, 1);

      const onMove = (moveEvt) => {
        const dx = (moveEvt.clientX - startClientX) * scaleX;
        const dy = (moveEvt.clientY - startClientY) * scaleY;
        state.x = Math.max(0, Math.min(1024 - 160, startX + dx));
        state.y = Math.max(0, Math.min(768 - 90, startY + dy));
        el.style.left = `${state.x}px`;
        el.style.top = `${state.y}px`;
      };

      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    });

    this.bindAppContentEvents(id, el);
  }

  bindAppContentEvents(id, el) {
    if (id === "projects") {
      el.querySelectorAll("[data-proj-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.projectFilter = btn.dataset.projCat;
          el.querySelector(".os-window__body").innerHTML = this.renderAppBody("projects");
          this.bindAppContentEvents("projects", el);
        });
      });
    }

    if (id === "contact") {
      const form = el.querySelector("#os-contact-form");
      form?.addEventListener("submit", (e) => {
        e.preventDefault();
        const data = new FormData(form);
        const subject = encodeURIComponent(`Portfolio Inquiry from ${data.get("name")}`);
        const body = encodeURIComponent(
          `From: ${data.get("name")} (${data.get("email")})\n\n${data.get("message")}`
        );
        window.location.href = `mailto:${p.email}?subject=${subject}&body=${body}`;
      });

      el.querySelectorAll("[data-copy]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(btn.dataset.copy);
            const orig = btn.textContent;
            btn.textContent = "Copied!";
            setTimeout(() => (btn.textContent = orig), 1400);
          } catch {
            // Fallback silently if clipboard permission is blocked
          }
        });
      });
    }

    if (id === "terminal") {
      const input = el.querySelector("#os-term-input");
      const output = el.querySelector("#os-term-output");
      const scrollBottom = () => {
        if (output) output.scrollTop = output.scrollHeight;
      };
      scrollBottom();

      el.querySelector(".os-terminal")?.addEventListener("click", () => input?.focus());
      setTimeout(() => input?.focus(), 40);

      input?.addEventListener("keydown", (e) => {
        this.sound?.keyPress();
        this.onKeyActivity?.();
        if (e.key === "ArrowUp") {
          e.preventDefault();
          if (this.commandLog.length) {
            this.commandIndex = Math.max(0, this.commandIndex === -1 ? this.commandLog.length - 1 : this.commandIndex - 1);
            input.value = this.commandLog[this.commandIndex];
          }
          return;
        }
        if (e.key === "ArrowDown") {
          e.preventDefault();
          if (this.commandIndex !== -1) {
            this.commandIndex += 1;
            if (this.commandIndex >= this.commandLog.length) {
              this.commandIndex = -1;
              input.value = "";
            } else {
              input.value = this.commandLog[this.commandIndex];
            }
          }
          return;
        }
        if (e.key === "Enter") {
          e.preventDefault();
          const cmd = input.value.trim();
          input.value = "";
          if (!cmd) return;
          this.commandLog.push(cmd);
          if (this.commandLog.length > 100) this.commandLog.shift();
          this.commandIndex = -1;
          this.runTerminalCommand(cmd, el);
        }
      });
    }
  }

  runTerminalCommand(raw, el) {
    const cmd = raw.trim();
    const lower = cmd.toLowerCase();
    const parts = lower.split(/\s+/);
    const out = [];

    this.terminalHistory.push(`C:\\ADITYA> ${cmd}`);

    if (parts[0] === "clear" || parts[0] === "cls") {
      this.terminalHistory = [];
    } else if (parts[0] === "help") {
      out.push(
        "Commands: help, ls, whoami, neofetch, projects, skills, experience, education, certs, links, contact, open <app>, clear",
        "Apps: welcome, about, projects, experience, skills, education, resume, contact"
      );
    } else if (parts[0] === "ls" || parts[0] === "dir") {
      out.push(Object.values(APP_DEFS).map((a) => a.title).join("   "));
    } else if (parts[0] === "whoami") {
      out.push(`${p.name} — ${p.role}`, `${p.education[0].institution} (${p.education[0].period})`, `Location: ${p.location}`);
    } else if (parts[0] === "neofetch") {
      out.push(
        `OS: ${p.osName} | User: ${p.name}`,
        `Degree: B.Tech CSE (AI & ML) @ Shivalik College of Engineering`,
        `Focus: Backend & APIs, System Design, DevOps, ML & GenAI`,
        `Core Stack: C++, Python, TypeScript, FastAPI, Spring Boot, React, Flutter, PostgreSQL/PostGIS, Redis, Docker`,
        `Projects: FIRE-EYE, MedAi, AgriSakha, Cognivo, ACM Shivalik Platform`
      );
    } else if (parts[0] === "projects") {
      p.projects.forEach((proj, idx) => {
        out.push(`${idx + 1}. ${proj.name} — ${proj.subtitle} [${proj.stack.slice(0, 4).join(", ")}]`);
      });
    } else if (parts[0] === "skills") {
      p.skillGroups.forEach((g) => out.push(`${g.title}: ${g.items.join(", ")}`));
    } else if (parts[0] === "experience" || parts[0] === "exp") {
      p.experience.forEach((job) => out.push(`* ${job.role} @ ${job.company} (${job.period})`));
    } else if (parts[0] === "education" || parts[0] === "edu") {
      p.education.forEach((ed) => out.push(`* ${ed.degree} — ${ed.institution} (${ed.period})`));
    } else if (parts[0] === "certs") {
      p.certifications.forEach((c) => out.push(`* ${c}`));
    } else if (parts[0] === "links" || parts[0] === "contact") {
      out.push(
        `Email: ${p.email}`,
        `Phone: ${p.phone}`,
        `Website: ${p.links.website}`,
        `GitHub: ${p.links.github}`,
        `LinkedIn: ${p.links.linkedin}`,
        `LeetCode: ${p.links.leetcode}`
      );
    } else if (parts[0] === "open" && parts[1]) {
      const target = parts[1];
      if (APP_DEFS[target]) {
        this.openApp(target);
        out.push(`Opening ${APP_DEFS[target].title}...`);
      } else {
        out.push(`Unknown app "${target}". Try: about, projects, experience, skills, education, resume, contact`);
      }
    } else {
      out.push(`'${cmd}' is not recognized. Type "help" for available commands.`);
    }

    this.terminalHistory.push(...out);
    if (this.terminalHistory.length > 100) {
      this.terminalHistory.splice(0, this.terminalHistory.length - 100);
    }
    const body = el.querySelector(".os-window__body");
    body.innerHTML = this.renderAppBody("terminal");
    this.bindAppContentEvents("terminal", el);
    el.querySelector("#os-term-input")?.focus();
  }

  closeApp(id) {
    const state = this.windows.get(id);
    if (!state) return;
    state.el.remove();
    this.windows.delete(id);
    if (this.activeId === id) {
      const next = Array.from(this.windows.values())
        .filter((w) => !w.minimized)
        .sort((a, b) => Number(b.el.style.zIndex || 0) - Number(a.el.style.zIndex || 0))[0];
      this.activeId = null;
      if (next) this.focusWindow(next.id);
    }
    this.renderTaskbarTabs();
  }

  minimizeApp(id) {
    const state = this.windows.get(id);
    if (!state) return;
    state.minimized = true;
    state.el.style.display = "none";
    if (this.activeId === id) this.activeId = null;
    this.renderTaskbarTabs();
  }

  toggleMaximizeApp(id) {
    const state = this.windows.get(id);
    if (!state) return;
    state.maximized = !state.maximized;
    state.el.classList.toggle("is-maximized", state.maximized);
    if (state.maximized) {
      state.el.style.left = "0px";
      state.el.style.top = "0px";
      state.el.style.width = "100%";
      state.el.style.height = "calc(100% - 36px)";
    } else {
      state.el.style.left = `${state.x}px`;
      state.el.style.top = `${state.y}px`;
      state.el.style.width = `${state.width}px`;
      state.el.style.height = `${state.height}px`;
    }
    this.focusWindow(id);
  }

  focusWindow(id) {
    const state = this.windows.get(id);
    if (!state) return;
    this.zCounter += 1;
    state.el.style.zIndex = String(this.zCounter);
    this.activeId = id;
    this.windows.forEach((w, wid) => {
      w.el.classList.toggle("is-focused", wid === id);
    });
    this.renderTaskbarTabs();
  }

  renderTaskbarTabs() {
    this.taskbarTabs.innerHTML = Array.from(this.windows.values())
      .map(
        (w) => `
          <button
            class="os-task-tab ${w.id === this.activeId && !w.minimized ? "is-active" : ""}"
            data-task-id="${w.id}"
            type="button"
          >
            <span>${w.icon}</span><span>${esc(w.title)}</span>
          </button>`
      )
      .join("");

    this.taskbarTabs.querySelectorAll("[data-task-id]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const wid = btn.dataset.taskId;
        const win = this.windows.get(wid);
        if (!win) return;
        if (win.minimized) {
          win.minimized = false;
          win.el.style.display = "flex";
          this.focusWindow(wid);
        } else if (this.activeId === wid) {
          this.minimizeApp(wid);
        } else {
          this.focusWindow(wid);
        }
      });
    });
  }

  renderAppBody(id) {
    if (id === "welcome") {
      return `
        <div class="os-hero">
          <div class="os-hero__badge">PORTFOLIO OS // 2026</div>
          <h1>${esc(p.name)}</h1>
          <p class="os-hero__role">${esc(p.role)} · Shivalik College of Engineering</p>
          <p class="os-hero__tagline">${esc(p.tagline)}</p>
          <p class="os-hero__lead">${esc(p.intro)}</p>
          <div class="os-stats-row">
            <div class="os-stat"><strong>5</strong><span>Shipped Builds</span></div>
            <div class="os-stat"><strong>3–5</strong><span>Hackathon Team Lead</span></div>
            <div class="os-stat"><strong>87%</strong><span>RF Landslide Model</span></div>
            <div class="os-stat"><strong>2028</strong><span>B.Tech AI & ML</span></div>
          </div>
          <div class="os-actions">
            <button type="button" class="os-btn os-btn--primary" data-open-app="projects">📁 Explore Projects</button>
            <button type="button" class="os-btn" data-open-app="experience">💼 Experience</button>
            <button type="button" class="os-btn" data-open-app="terminal">⌨️ Terminal</button>
            <button type="button" class="os-btn" data-open-app="resume">📄 Full Resume</button>
          </div>
        </div>
      `;
    }

    if (id === "about") {
      return `
        <div class="os-doc">
          <h2>About ${esc(p.name)}</h2>
          <ul class="os-bullets">
            ${p.summary.map((item) => `<li>${esc(item)}</li>`).join("")}
          </ul>
          <h3>Quick Details</h3>
          <dl class="os-dl">
            <dt>Institution</dt><dd>${esc(p.education[0].institution)}</dd>
            <dt>Location</dt><dd>${esc(p.location)}</dd>
            <dt>Email</dt><dd><a href="mailto:${esc(p.email)}">${esc(p.email)}</a></dd>
            <dt>Phone</dt><dd>${esc(p.phone)}</dd>
            <dt>Website</dt><dd><a href="${esc(p.links.website)}" target="_blank" rel="noopener noreferrer">${esc(p.links.websiteHandle)} ↗</a></dd>
            <dt>GitHub</dt><dd><a href="${esc(p.links.github)}" target="_blank" rel="noopener noreferrer">${esc(p.links.githubHandle)} ↗</a></dd>
            <dt>LinkedIn</dt><dd><a href="${esc(p.links.linkedin)}" target="_blank" rel="noopener noreferrer">${esc(p.links.linkedinHandle)} ↗</a></dd>
            <dt>LeetCode</dt><dd><a href="${esc(p.links.leetcode)}" target="_blank" rel="noopener noreferrer">${esc(p.links.leetcodeHandle)} ↗</a></dd>
          </dl>
        </div>
      `;
    }

    if (id === "projects") {
      const cats = ["All", "Systems", "AI / ML", "Mobile", "Web"];
      const filtered = p.projects.filter((proj) => {
        if (this.projectFilter === "All") return true;
        if (this.projectFilter === "Systems") return proj.category.includes("Systems") || proj.category.includes("CI/CD");
        if (this.projectFilter === "AI / ML") return proj.category.includes("ML") || proj.category.includes("AI");
        if (this.projectFilter === "Mobile") return proj.category.includes("Mobile");
        if (this.projectFilter === "Web") return proj.category.includes("Web") || proj.category.includes("Full-Stack");
        return true;
      });

      return `
        <div class="os-doc">
          <div class="os-toolbar">
            <h2>Selected Projects (${filtered.length})</h2>
            <div class="os-filter-row">
              ${cats
                .map(
                  (c) => `
                    <button type="button" class="os-chip-btn ${this.projectFilter === c ? "is-active" : ""}" data-proj-cat="${c}">
                      ${c}
                    </button>`
                )
                .join("")}
            </div>
          </div>
          <div class="os-proj-list">
            ${filtered
              .map(
                (proj) => `
                  <article class="os-proj-card">
                    <div class="os-proj-card__top">
                      <div>
                        <h3>${esc(proj.name)} — <span>${esc(proj.subtitle)}</span></h3>
                        <small class="os-proj-highlight">${esc(proj.highlight)}</small>
                      </div>
                      <a class="os-btn os-btn--sm" href="${esc(proj.url)}" target="_blank" rel="noopener noreferrer">${esc(proj.urlLabel)} ↗</a>
                    </div>
                    <div class="os-tags">
                      ${proj.stack.map((s) => `<span>${esc(s)}</span>`).join("")}
                    </div>
                    <ul class="os-bullets">
                      ${proj.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}
                    </ul>
                  </article>`
              )
              .join("")}
          </div>
        </div>
      `;
    }

    if (id === "experience") {
      return `
        <div class="os-doc">
          <h2>Work Experience & Leadership</h2>
          <div class="os-timeline">
            ${p.experience
              .map(
                (job) => `
                  <article class="os-timeline__item">
                    <div class="os-timeline__head">
                      <div>
                        <h3>${esc(job.role)}</h3>
                        <p class="os-muted">${esc(job.company)} · ${esc(job.location)}</p>
                      </div>
                      <span class="os-badge">${esc(job.period)}</span>
                    </div>
                    <ul class="os-bullets">
                      ${job.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}
                    </ul>
                    ${
                      job.link
                        ? `<p><a class="os-inline-link" href="${esc(job.link)}" target="_blank" rel="noopener noreferrer">Live Platform: ${esc(job.linkLabel)} ↗</a></p>`
                        : ""
                    }
                  </article>`
              )
              .join("")}
          </div>
        </div>
      `;
    }

    if (id === "skills") {
      return `
        <div class="os-doc">
          <h2>Technical & Soft Skills</h2>
          <div class="os-skill-groups">
            ${p.skillGroups
              .map(
                (g) => `
                  <section class="os-skill-group">
                    <h3>${esc(g.title)}</h3>
                    <div class="os-tags os-tags--lg">
                      ${g.items.map((item) => `<span>${esc(item)}</span>`).join("")}
                    </div>
                  </section>`
              )
              .join("")}
          </div>
        </div>
      `;
    }

    if (id === "education") {
      return `
        <div class="os-doc">
          <h2>Education</h2>
          <div class="os-timeline">
            ${p.education
              .map(
                (ed) => `
                  <article class="os-timeline__item">
                    <div class="os-timeline__head">
                      <div>
                        <h3>${esc(ed.degree)}</h3>
                        <p class="os-muted">${esc(ed.institution)}</p>
                      </div>
                      <span class="os-badge">${esc(ed.period)}</span>
                    </div>
                  </article>`
              )
              .join("")}
          </div>
          <h2>Certifications</h2>
          <div class="os-tags os-tags--lg" style="margin-bottom:14px;">
            ${p.certifications.map((c) => `<span>🏅 ${esc(c)}</span>`).join("")}
          </div>
          <h2>Key Achievements</h2>
          <ul class="os-bullets">
            ${p.achievements.map((a) => `<li>${esc(a)}</li>`).join("")}
          </ul>
        </div>
      `;
    }

    if (id === "terminal") {
      return `
        <div class="os-terminal">
          <div class="os-terminal__output" id="os-term-output">
            ${this.terminalHistory.map((line) => `<div>${esc(line)}</div>`).join("")}
          </div>
          <label class="os-terminal__prompt">
            <span>C:\\ADITYA&gt;</span>
            <input id="os-term-input" type="text" autocomplete="off" spellcheck="false" placeholder="Type 'help' or 'neofetch'..." />
          </label>
        </div>
      `;
    }

    if (id === "resume") {
      return `
        <div class="os-resume-sheet">
          <header class="os-resume-sheet__header">
            <h1>${esc(p.name.toUpperCase())}</h1>
            <p>${esc(p.role)}</p>
            <p class="os-muted">${esc(p.phone)} | ${esc(p.email)} | ${esc(p.links.linkedinHandle)} | ${esc(p.links.githubHandle)}</p>
            <p class="os-muted">${esc(p.links.leetcodeHandle)} | ${esc(p.location)}</p>
          </header>
          <section>
            <h3>PROFESSIONAL SUMMARY</h3>
            <ul>${p.summary.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
          </section>
          <section>
            <h3>WORK EXPERIENCE</h3>
            ${p.experience
              .map(
                (j) =>
                  `<div class="os-res-item"><strong>${esc(j.role)}</strong> — <em>${esc(j.company)} | ${esc(j.location)}</em><ul>${j.bullets
                    .map((b) => `<li>${esc(b)}</li>`)
                    .join("")}</ul></div>`
              )
              .join("")}
          </section>
          <section>
            <h3>PROJECTS</h3>
            ${p.projects
              .slice(0, 4)
              .map(
                (pr) =>
                  `<div class="os-res-item"><strong>${esc(pr.name)} — ${esc(pr.subtitle)}</strong><br/><small>${esc(pr.stack.join(", "))}</small><ul>${pr.bullets
                    .map((b) => `<li>${esc(b)}</li>`)
                    .join("")}</ul></div>`
              )
              .join("")}
          </section>
          <section>
            <h3>SKILLS</h3>
            ${p.skillGroups.map((g) => `<p><strong>${esc(g.title)}:</strong> ${esc(g.items.join(", "))}</p>`).join("")}
          </section>
          <section>
            <h3>EDUCATION & CERTIFICATIONS</h3>
            ${p.education.map((e) => `<p><strong>${esc(e.degree)}</strong> — ${esc(e.institution)} (${esc(e.period)})</p>`).join("")}
            <p><strong>Certifications:</strong> ${esc(p.certifications.join(" | "))}</p>
          </section>
        </div>
      `;
    }

    if (id === "contact") {
      return `
        <div class="os-doc">
          <h2>Get in Touch</h2>
          <p class="os-muted">Reach out directly or compose an email via your mail client.</p>
          <div class="os-contact-cards">
            <div class="os-contact-pill">
              <span>📧 ${esc(p.email)}</span>
              <button type="button" class="os-btn os-btn--sm" data-copy="${esc(p.email)}">Copy</button>
            </div>
            <div class="os-contact-pill">
              <span>📱 ${esc(p.phone)}</span>
              <button type="button" class="os-btn os-btn--sm" data-copy="${esc(p.phone)}">Copy</button>
            </div>
          </div>
          <form class="os-form" id="os-contact-form">
            <label>Your Name<input required name="name" placeholder="Recruiter / Collaborator" /></label>
            <label>Your Email<input required type="email" name="email" placeholder="you@company.com" /></label>
            <label>Message<textarea required name="message" rows="4" placeholder="Hi Aditya, let's connect about..."></textarea></label>
            <button type="submit" class="os-btn os-btn--primary">✉️ Compose Email</button>
          </form>
        </div>
      `;
    }

    return "";
  }

  startClock() {
    const update = () => {
      const clock = this.root.querySelector("#os-clock");
      if (clock) {
        clock.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      }
    };
    update();
    this.clockTimer = setInterval(update, 30_000);
  }
}
