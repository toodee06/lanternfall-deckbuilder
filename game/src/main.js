// LANTERNFALL entry point. Reads ?seed= for a replayable descent and
// ?shot=combat|map|reward|boss for the deterministic screenshot scenes,
// then hands the page to the UI. No network, no assets, no build step.

import { GameUI } from './ui.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = params.get('seed') || String(Math.floor(Math.random() * 1e9));
const ui = new GameUI({ seed });

const shot = params.get('shot');
if (shot) stageShot(ui, shot, seed);
