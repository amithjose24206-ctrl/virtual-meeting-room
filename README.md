# Virtual Meeting Room — Stage 1

A modular, browser-based 3D corporate meeting room built with **Three.js**, **JavaScript**, **HTML**, **CSS**, and **Vite**.

## Stage 1 Scope

This first development stage establishes the project foundation and complete architectural 3D environment:

- **Three.js Core Setup**: `Scene`, human eye-level `PerspectiveCamera`, antialiased `WebGLRenderer`, ACES filmic tone mapping, soft shadows (`PCFSoftShadowMap`), responsive viewport resizing, and a continuous `requestAnimationFrame` loop.
- **Corporate Meeting Room Architecture**: Spacious room proportions (`12m × 9m × 3.6m`) featuring a procedural wide-plank wood floor, four architectural walls, acoustic wood-slat feature bays, coffered ceiling with recessed warm cove lighting, linear pendant fixtures, an executive entrance door, and panoramic glass windows with dark charcoal mullions and an exterior high-rise daylight backdrop.
- **Multi-Layer Lighting**: Ambient and hemisphere bounce lighting, directional daylight streaming through the windows with soft shadows, and warm interior ceiling/cove lighting.
- **Extensible Architecture**: Clean separation of scene, lighting, and viewport systems with pre-computed collision bounds, room zones, and loop hooks ready for Stage 2+ (conference table, chairs, avatars, first-person movement, mouse controls, and sit/stand interactions).

## Project Structure

```text
virtual-meeting-room/
  index.html
  package.json
  README.md
  src/
    main.js
    style.css
    scene/
      environment.js
      lighting.js
    systems/
      resize.js
```

## Running Locally in VS Code

1. Open the `virtual-meeting-room` folder in VS Code.
2. Open the integrated terminal (`Ctrl + \`` or `Terminal → New Terminal`).
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the Vite development server:
   ```bash
   npm run dev
   ```
5. Open your browser to:
   **http://localhost:5173**

## Production Build

```bash
npm run build
npm run preview
```
