# video3d — 3D animated videos with Three.js + Remotion

## Commands
- `npm run dev` — open Remotion Studio (live preview in the browser)
- `npm run render` — render `MyVideo` (1920x1080) to `out/video.mp4`
- `npm run render:vertical` — render the 1080x1920 version
- `npm run render:planet` / `render:planet-vertical` — the ringed-planet scene
- `npm run still` — render a single frame to `out/frame.png`
- On a machine without a GPU, add `-- --gl=swangle` to a render command.

## Files
- `src/Scene3D.tsx` — the Three.js scene (react-three-fiber inside `<ThreeCanvas>`)
- `src/Captions.tsx` — word-by-word captions from `public/captions.json`
- `src/PlanetScene.tsx` / `src/PlanetVideo.tsx` — ringed gas giant, moon, starfield, title
- `src/MyVideo.tsx` — combines scene + captions + audio
- `src/Root.tsx` — compositions (size, fps, length)
- `public/audio.mp3` — placeholder audio; replace with your voice-over/music
- `public/captions.json` — sample captions (Remotion `Caption[]` format)

## Rule of thumb
Animate everything from `useCurrentFrame()` (with `interpolate`/`spring`),
never from three.js clocks or r3f's `useFrame`, so every render is identical.
