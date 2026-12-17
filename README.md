# Qorri app (design samples)

Vite + Three.js. Everything (three.js, fonts) is installed from npm, so it runs offline. All data is made up.

## Run on your machine

```powershell
cd "C:\Users\user\Desktop\Qorri samples\qorri-app"
npm install      # first time only
npm run dev      # then open http://localhost:5173
```

Pick a look with the switcher at the bottom (A Orbit, B Stage, C Desk). Any email that looks like an email signs you in.

## Build for production

```powershell
npm run build    # writes the site to dist/
npm run preview  # serves dist/ locally to check it
```

## Deploy on Render (later)

Create a **Static Site** from the repo with:

- Build command: `npm install && npm run build`
- Publish directory: `dist`

No server is needed yet. When the real backend exists, it becomes a separate Render web service.

## Layout

- `src/main.js` loads fonts, styles, then the 3D scene, then the app
- `src/scene3d.js` the three 3D scenes (Orbit helix and racetrack, Stage ribbon, Desk has none)
- `src/app.js` shared helpers, all screens, and boot code
- `src/style.css` all styling, one block per look

## Notes

- `package.json` has an override that swaps Rollup's native build for its WebAssembly build. Windows Application Control on this machine blocks the native file. It works everywhere, it is just a little slower to build.
- This is still a prototype: one big `app.js` and plain DOM code. The real product should be a React (or similar) app built screen by screen, reusing the styles, the 3D scenes and the flow.
