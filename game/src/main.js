// Boot: create the game, and honour ?shot= staging for screenshots.
import { LenteraCove } from './game.js';

const game = new LenteraCove();
const shot = new URLSearchParams(location.search).get('shot');
if (shot) game.stageShot(shot);

// Exposed for play-testing in the console; harmless in play.
window.lenteraCove = game;
