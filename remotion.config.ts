import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// WebGL (Three.js) needs a GPU-capable GL backend in headless Chrome.
// "angle" works on most machines; use "swangle" on servers without a GPU.
Config.setChromiumOpenGlRenderer("angle");
// Render one frame at a time per tab to avoid WebGL context limits.
Config.setConcurrency(1);
