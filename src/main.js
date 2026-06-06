import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene.js';
import './style.css';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 720,
  height: 720,
  backgroundColor: '#100d19',
  pixelArt: true,
  roundPixels: true,
  scene: [GameScene],
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
});
