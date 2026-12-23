import { createStore } from './store-fb.js?v=11';
import { start } from './app.js?v=11';
import './push.js';
start(createStore(window.CV_CONFIG.firebase), window.CV_CONFIG);
