<<<<<<< HEAD
# ZERO TRACE // ZERO_OS v1.0

An original cyberpunk hacking simulator built as an interactive darknet operating system (**ZERO_OS**). Take contracts from **GHOST**, breach **NEXARA Dynamics** corporate subnets, decode encrypted files, manage your global Trace meter, upgrade your cyberdeck, and uncover the truth behind **Project LAZARUS**.

> **Disclaimer**: All commands, IP addresses, networks, vulnerabilities, and dossiers are 100% fictional and simulated locally in the browser. Zero real network requests or real exploits are performed.

---

## Tech Stack

- **React 18 + Vite + TypeScript** (`strict` mode)
- **Tailwind CSS** + neon CRT theme variables (`Phosphor Green`, `Neon Magenta`, `Ice Cyan`)
- **Zustand** (global state + `localStorage` persistence & JSON export/import)
- **react-rnd** (draggable, resizable, minimizable, maximizable OS windows)
- **Framer Motion** (boot/login/toast/broadcast transitions with reduced-motion toggle)
- **HTML5 Canvas** (60 FPS animated network topology map synced with the Terminal)
- **Howler.js + WebAudio** (procedural synth keystrokes, scan sweeps, alarms, ambient hum)
- **Vitest** (unit tests for command parser, trace system, and campaign integrity)

---

## Getting Started

```bash
npm install
npm run dev
```

### Scripts

- `npm run dev` — Start Vite development server
- `npm run typecheck` — Run strict TypeScript check (`tsc --noEmit`)
- `npm test` — Execute Vitest unit test suite
- `npm run build` — Build production bundle into `dist/`

---

## Architecture Overview

```text
src/
  audio/       # WebAudio + Howler sound synthesis & volume control
  core/        # Save snapshot manager (localStorage) & event bus
  store/       # Zustand game store & app window registry
  os/          # BootScreen, LoginScreen, Desktop, TopBar, Taskbar, WindowManager,
               # NotificationCenter, TraceAlertOverlay, HelpOverlay
  apps/        # Terminal, NetworkMap (Canvas), MissionBoard, UpgradeShop,
               # FileManager, Mailbox, Wallet, Settings
  engine/      # commandParser, command executor, networkGenerator, traceSystem,
               # cipherUtils, missionEngine, puzzles/ (Cracker, Bypass, Decrypt)
  data/        # Data-driven JSON: missions.json, networks.json, items.json,
               # files.json, story.json
  components/  # EncryptedBroadcast, TutorialOverlay, EndingModal, ErrorBoundary
  tests/       # Vitest suites
```

---

## Adding New Missions, Networks, or Commands

- **New Mission / Network**: Add a network topology entry to `src/data/networks.json`, add any files to `src/data/files.json`, and reference their IDs in `src/data/missions.json`. Unit tests in `src/tests/missionEngine.test.ts` automatically validate that all mission node/file/tool references resolve cleanly.
- **New Terminal Command**: Add the command name to `TERMINAL_COMMANDS` in `src/engine/commandParser.ts` and implement its handler case in `src/engine/commands/executeCommand.ts`.

---

## Deploying to Vercel

This repository includes `vercel.json` preconfigured for Vite (`npm run build` -> `dist/`). Import the project into Vercel and deploy with zero extra configuration.
=======
# Zero_Trace
>>>>>>> 42c157300f758a7745495218fa4d4af7c6c180d5
