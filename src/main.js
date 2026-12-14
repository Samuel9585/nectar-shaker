import './style.css';
import config from '../config/game-config.json';
import { GameApp } from './ui.js';

const root = document.getElementById('app');
const app = new GameApp(root, config);
app.start();
