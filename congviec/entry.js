import { createStore } from './store-fb.js?v=10';
import { start } from './app.js?v=10';
import './push.js';
start(createStore(window.CV_CONFIG.firebase), window.CV_CONFIG);
