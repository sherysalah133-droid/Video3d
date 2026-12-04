# video3d — 3D animated videos with Three.js + Remotion

## Commands
- `npm run dev` — open Remotion Studio (live preview in the browser)
- `npm run render` — render `MyVideo` (1920x1080) to `out/video.mp4`
- `npm run render:vertical` — render the 1080x1920 version
- `npm run render:planet` / `render:planet-vertical` — the ringed-planet scene
- `npm run render:pulse` / `render:pulse-vertical` — the neon shockwave scene
- `npm run render:gingerbread` / `render:gingerbread-vertical` — the Christmas gingerbread chase
- `npm run audio:gingerbread` — regenerate its sound effects after changing `src/gingerbread/timeline.ts`
- `npm run still` — render a single frame to `out/frame.png`
- On a machine without a GPU, add `-- --gl=swangle` to a render command.

## Files
- `src/Scene3D.tsx` — the Three.js scene (react-three-fiber inside `<ThreeCanvas>`)
- `src/Captions.tsx` — word-by-word captions from `public/captions.json`
- `src/PlanetScene.tsx` / `src/PlanetVideo.tsx` — ringed gas giant, moon, starfield, title
- `src/PulseScene.tsx` / `src/PulseVideo.tsx` — 3,136-pillar neon field with shockwaves, title, synced bass
- `public/fonts/Unbounded.woff2` — bundled title font (SIL Open Font License) so renders work offline
- `src/gingerbread/` — gingerbread chase: `timeline.ts` (all timing), `Cookie.tsx`, `Hand.tsx`, `TableSet.tsx`, `CozyBackground.tsx` (bokeh room), `GingerbreadScene.tsx`, `GingerbreadVideo.tsx`
- `public/fonts/LilitaOne.woff2` — gingerbread title font (SIL Open Font License)
- `src/MyVideo.tsx` — combines scene + captions + audio
- `src/Root.tsx` — compositions (size, fps, length)
- `public/audio.mp3` — placeholder audio; replace with your voice-over/music
- `public/captions.json` — sample captions (Remotion `Caption[]` format)
- `public/voiceover.mp3` + `public/planet-captions.json` — planet narration (ElevenLabs, voice "David") and its word timings
- `public/pulse-voiceover.mp3` + `public/pulse-captions.json` — PULSE narration (ElevenLabs, voice "Revenant") and word timings; the title lands on the word "PULSE" (`PULSE_TITLE_WORD_S` in `src/PulseScene.tsx`)
- `public/space-ambience.mp3` — ambient music bed for the planet video

## Changing the planet narration
1. Generate new speech (e.g. ElevenLabs) and save it as `public/voiceover.mp3`.
2. Put its word timings in `public/planet-captions.json` (`startMs`/`endMs` per word, leading space on each word).
3. Update the narration length (`11.6`) in `src/PlanetVideo.tsx`; the video length follows it.

## Rule of thumb
Animate everything from `useCurrentFrame()` (with `interpolate`/`spring`),
never from three.js clocks or r3f's `useFrame`, so every render is identical.

## AI assistant skills
Remotion's official skills (from remotion-dev/skills) live in `.agents/skills/`,
linked into `.claude/skills/` so Claude Code picks them up in this project.
Update them with `npx remotion skills update`.
