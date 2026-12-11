import { initScene } from './scene.js';
import { runLoader, splitText, buildLists, setupReveal, setupMenu, setupPeek, setupTheme, setupForm } from './ui.js';

buildLists();
splitText();
setupReveal();
setupMenu();
setupPeek();
setupTheme();
setupForm();

try { initScene(document.getElementById('gl')); } catch (e) { console.warn('scene failed', e); }

runLoader(() => document.getElementById('hero').classList.add('in'));
