import { createStore } from './store-fb.js';
import { start } from './app.js?v=8';
import './push.js';
start(createStore(window.CV_CONFIG.firebase), window.CV_CONFIG);
