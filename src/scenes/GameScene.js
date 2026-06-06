import Phaser from 'phaser';
import { Chess } from 'chess.js';
import { BattleSequence } from '../BattleSequence.js';
import { PIECE_NAMES, TEAM_STYLES, preloadPieceArt } from '../pieceArt.js';

const BOARD_SIZE = 720;
const SQ = BOARD_SIZE / 8;
const FILES = 'abcdefgh';
const COLORS = {
  light: 0xe9d6b2,
  dark: 0x8a5f65,
  selected: 0xf1b84b,
  lastMove: 0x9fbc69,
  legal: 0x66d39a,
  capture: 0xef654f,
};

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    this.startingFen = data?.fen ?? null;
    this.startingHistory = data?.history ?? [];
  }

  preload() {
    preloadPieceArt(this);
  }

  create() {
    this.chess = this.startingFen ? new Chess(this.startingFen) : new Chess();
    this.pieces = new Map();
    this.highlights = [];
    this.selected = null;
    this.busy = false;
    this.soundEnabled = true;
    this.audioContext = null;
    this.moveHistory = [...this.startingHistory];

    this.drawBoard();
    this.spawnPieces();
    this.battle = new BattleSequence(this);
    this.input.on('pointerdown', this.handleBoardClick, this);
    this.bindControls();
    this.renderMoveList();
    this.updateUi('Select a warrior to begin.');
  }

  drawBoard() {
    this.boardGraphics = this.add.graphics();
    for (let rank = 0; rank < 8; rank += 1) {
      for (let file = 0; file < 8; file += 1) {
        const color = (rank + file) % 2 === 0 ? COLORS.light : COLORS.dark;
        this.boardGraphics.fillStyle(color);
        this.boardGraphics.fillRect(file * SQ, rank * SQ, SQ, SQ);
      }
    }

    this.boardGraphics.lineStyle(4, 0x100d19, 1);
    this.boardGraphics.strokeRect(0, 0, BOARD_SIZE, BOARD_SIZE);

    for (let i = 0; i < 8; i += 1) {
      this.add.text(i * SQ + 6, BOARD_SIZE - 17, FILES[i], {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: i % 2 === 0 ? '#8a5f65' : '#e9d6b2',
      }).setDepth(2);
      this.add.text(BOARD_SIZE - 13, i * SQ + 4, String(8 - i), {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: i % 2 === 0 ? '#8a5f65' : '#e9d6b2',
      }).setDepth(2);
    }
  }

  spawnPieces() {
    this.chess.board().forEach((row, rank) => {
      row.forEach((piece, file) => {
        if (piece) this.createPiece(`${FILES[file]}${8 - rank}`, piece);
      });
    });
  }

  createPiece(square, piece) {
    const { x, y } = this.squareToPoint(square);
    const style = TEAM_STYLES[piece.color];
    const base = this.add.ellipse(x, y + 32, 64, 20, style.base, 0.3)
      .setStrokeStyle(2, style.base, 0.85)
      .setDepth(3);
    const sprite = this.add.image(x, y, `character-${PIECE_NAMES[piece.type]}`)
      .setScale(0.5)
      .setTint(style.tint)
      .setDepth(5);

    sprite.pieceType = piece.type;
    sprite.pieceColor = piece.color;
    sprite.displayScale = 0.5;
    sprite.teamTint = style.tint;
    sprite.baseMarker = base;
    sprite.homeY = y;
    sprite.startIdle = () => {
      sprite.idleTween?.stop();
      sprite.idleTween = this.tweens.add({
        targets: sprite,
        y: sprite.homeY - 3,
        scaleY: sprite.displayScale * 1.018,
        scaleX: sprite.displayScale * 0.988,
        duration: 720 + Math.random() * 260,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    };
    sprite.stopIdle = () => {
      sprite.idleTween?.stop();
      sprite.setScale(sprite.displayScale);
    };
    sprite.startIdle();
    this.pieces.set(square, sprite);
    return sprite;
  }

  squareToPoint(square) {
    return {
      x: FILES.indexOf(square[0]) * SQ + SQ / 2,
      y: (8 - Number(square[1])) * SQ + SQ / 2,
    };
  }

  pointToSquare(x, y) {
    const file = Math.floor(x / SQ);
    const rank = Math.floor(y / SQ);
    if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
    return `${FILES[file]}${8 - rank}`;
  }

  handleBoardClick(pointer) {
    if (this.busy || this.chess.isGameOver()) return;
    const square = this.pointToSquare(pointer.x, pointer.y);
    if (!square) return;

    if (!this.selected) {
      this.selectPiece(square);
      return;
    }

    const selectedPiece = this.chess.get(this.selected);
    const clickedPiece = this.chess.get(square);
    if (clickedPiece?.color === selectedPiece?.color) {
      this.selectPiece(square);
      return;
    }

    this.tryMove(this.selected, square);
  }

  selectPiece(square) {
    const piece = this.chess.get(square);
    if (!piece || piece.color !== this.chess.turn()) {
      this.clearHighlights();
      this.selected = null;
      this.updateUi('Choose a warrior from the active army.');
      return;
    }

    this.selected = square;
    this.showLegalMoves(square);
    const names = { p: 'pawn', r: 'rook', n: 'knight', b: 'bishop', q: 'queen', k: 'king' };
    this.updateUi(`${names[piece.type].toUpperCase()} at ${square.toUpperCase()} selected.`);
  }

  showLegalMoves(square) {
    this.clearHighlights();
    const selection = this.add.rectangle(
      this.squareToPoint(square).x,
      this.squareToPoint(square).y,
      SQ - 6,
      SQ - 6,
      COLORS.selected,
      0.28,
    ).setStrokeStyle(4, COLORS.selected).setDepth(3);
    this.highlights.push(selection);

    this.chess.moves({ square, verbose: true }).forEach((move) => {
      const { x, y } = this.squareToPoint(move.to);
      const isCapture = Boolean(move.captured);
      const marker = isCapture
        ? this.add.circle(x, y, SQ * 0.38).setStrokeStyle(6, COLORS.capture, 0.9)
        : this.add.circle(x, y, 10, COLORS.legal, 0.85);
      marker.setDepth(4);
      this.highlights.push(marker);
    });
  }

  clearHighlights() {
    this.highlights.forEach((item) => item.destroy());
    this.highlights = [];
  }

  async tryMove(from, to) {
    const candidates = this.chess.moves({ square: from, verbose: true }).filter((move) => move.to === to);
    if (!candidates.length) {
      this.selected = null;
      this.clearHighlights();
      this.updateUi('That route is blocked.');
      return;
    }

    let promotion = candidates[0].promotion;
    if (candidates.some((move) => move.promotion)) {
      promotion = await this.requestPromotion(this.chess.turn());
    }

    const move = this.chess.move({ from, to, promotion });
    if (!move) return;

    this.busy = true;
    this.selected = null;
    this.clearHighlights();
    await this.animateMove(move);
    this.moveHistory.push(move.san);
    this.renderMoveList();
    this.finishTurn(move);
    this.busy = false;
  }

  async animateMove(move) {
    const attacker = this.pieces.get(move.from);
    let captureSquare = move.to;
    if (move.flags.includes('e')) captureSquare = `${move.to[0]}${move.from[1]}`;
    const defender = this.pieces.get(captureSquare);
    const destination = this.squareToPoint(move.to);

    if (defender) {
      await this.battle.playCapture(attacker, defender, destination);
      defender.idleTween?.stop();
      defender.baseMarker?.destroy();
      defender.destroy();
      this.pieces.delete(captureSquare);
    } else {
      await this.battle.playMove(attacker, destination);
      this.playMoveSound();
    }

    this.pieces.delete(move.from);
    this.pieces.set(move.to, attacker);
    this.resetIdleAnchor(attacker, destination.y);

    if (move.flags.includes('k') || move.flags.includes('q')) {
      const kingSide = move.flags.includes('k');
      const rank = move.color === 'w' ? '1' : '8';
      const rookFrom = `${kingSide ? 'h' : 'a'}${rank}`;
      const rookTo = `${kingSide ? 'f' : 'd'}${rank}`;
      const rook = this.pieces.get(rookFrom);
      const rookDestination = this.squareToPoint(rookTo);
      await this.battle.playMove(rook, rookDestination);
      this.pieces.delete(rookFrom);
      this.pieces.set(rookTo, rook);
      this.resetIdleAnchor(rook, rookDestination.y);
    }

    if (move.promotion) {
      attacker.idleTween?.stop();
      attacker.baseMarker?.destroy();
      attacker.destroy();
      this.pieces.delete(move.to);
      this.createPiece(move.to, { type: move.promotion, color: move.color });
    }
  }

  resetIdleAnchor(sprite, y) {
    sprite.stopIdle();
    sprite.homeY = y;
    sprite.setY(y);
    sprite.baseMarker?.setPosition(sprite.x, y + 32);
    sprite.startIdle();
  }

  finishTurn(move) {
    if (this.chess.isCheckmate()) {
      const winner = this.chess.turn() === 'w' ? 'BLACK' : 'WHITE';
      this.updateUi(`CHECKMATE. ${winner} WINS.`);
      this.showGameOver(`${winner} VICTORY`);
    } else if (this.chess.isDraw()) {
      this.updateUi('THE BATTLE ENDS IN A DRAW.');
      this.showGameOver('DRAW');
    } else if (this.chess.inCheck()) {
      this.flashKing(this.chess.turn());
      this.updateUi(`${this.chess.turn() === 'w' ? 'WHITE' : 'BLACK'} KING IS IN CHECK.`);
    } else {
      this.updateUi(`${move.san} deployed. Awaiting the next command.`);
    }
  }

  flashKing(color) {
    for (const [square, sprite] of this.pieces) {
      const piece = this.chess.get(square);
      if (piece?.type === 'k' && piece.color === color) {
        this.tweens.add({
          targets: sprite,
          alpha: 0.35,
          duration: 110,
          yoyo: true,
          repeat: 4,
        });
        break;
      }
    }
    this.playCheckSound();
  }

  spawnImpact(x, y, strength = 1) {
    const count = Math.round(10 + strength * 5);
    for (let i = 0; i < count; i += 1) {
      const spark = this.add.rectangle(
        x,
        y,
        5 + strength * 2,
        5 + strength * 2,
        i % 2 ? COLORS.selected : COLORS.capture,
      ).setDepth(30);
      const angle = (Math.PI * 2 * i) / count;
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * Phaser.Math.Between(35, 65 + strength * 18),
        y: y + Math.sin(angle) * Phaser.Math.Between(35, 65 + strength * 18),
        alpha: 0,
        angle: 180,
        duration: 380,
        onComplete: () => spark.destroy(),
      });
    }
  }

  createSlash(x, y, direction, color, scale = 1) {
    const slash = this.add.graphics().setDepth(29);
    slash.lineStyle(7 * scale, color, 0.95);
    slash.beginPath();
    slash.arc(x, y, 34 * scale, direction > 0 ? -1.2 : 1.9, direction > 0 ? 1.2 : 4.3);
    slash.strokePath();
    slash.setAlpha(0);
    this.tweens.add({
      targets: slash,
      alpha: 1,
      scale: 1.3,
      duration: 70,
      yoyo: true,
      hold: 35,
      onComplete: () => slash.destroy(),
    });
  }

  createMagicBurst(x, y) {
    const ring = this.add.circle(x, y, 12).setStrokeStyle(6, 0xd791ff, 0.9).setDepth(28);
    this.tweens.add({
      targets: ring,
      radius: 55,
      alpha: 0,
      duration: 320,
      onComplete: () => ring.destroy(),
    });
    for (let i = 0; i < 8; i += 1) {
      const rune = this.add.star(x, y, 4, 3, 8, 0xffe69a).setDepth(29);
      const angle = (Math.PI * 2 * i) / 8;
      this.tweens.add({
        targets: rune,
        x: x + Math.cos(angle) * 55,
        y: y + Math.sin(angle) * 55,
        angle: 120,
        alpha: 0,
        duration: 360,
        onComplete: () => rune.destroy(),
      });
    }
  }

  requestPromotion(color) {
    return new Promise((resolve) => {
      const modal = document.querySelector('#promotion-modal');
      const options = document.querySelector('#promotion-options');
      const labels = { q: 'QUEEN', r: 'ROOK', b: 'BISHOP', n: 'KNIGHT' };
      options.replaceChildren();
      Object.entries(labels).forEach(([type, label]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.style.color = color === 'w' ? '#f5e6c8' : '#e86f3c';
        button.addEventListener('click', () => {
          modal.hidden = true;
          resolve(type);
        }, { once: true });
        options.append(button);
      });
      modal.hidden = false;
    });
  }

  showGameOver(message) {
    this.add.rectangle(BOARD_SIZE / 2, BOARD_SIZE / 2, BOARD_SIZE, BOARD_SIZE, 0x100d19, 0.75)
      .setDepth(50);
    this.add.text(BOARD_SIZE / 2, BOARD_SIZE / 2 - 30, message, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '27px',
      color: '#f1b84b',
      align: 'center',
    }).setOrigin(0.5).setDepth(51);
    const replay = this.add.text(BOARD_SIZE / 2, BOARD_SIZE / 2 + 35, '[ PLAY AGAIN ]', {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: '13px',
      color: '#f5e6c8',
    }).setOrigin(0.5).setDepth(51).setInteractive({ useHandCursor: true });
    replay.on('pointerdown', () => this.scene.restart());
  }

  updateUi(status) {
    const turn = this.chess.turn() === 'w' ? 'WHITE' : 'BLACK';
    const badge = document.querySelector('#turn-badge');
    badge.textContent = `${turn} TO MOVE`;
    badge.classList.toggle('black', turn === 'BLACK');
    document.querySelector('#status-text').textContent = status;
  }

  renderMoveList() {
    const list = document.querySelector('#move-list');
    list.replaceChildren();
    for (let i = 0; i < this.moveHistory.length; i += 2) {
      const item = document.createElement('li');
      item.textContent = `${this.moveHistory[i]}${this.moveHistory[i + 1] ? `  ·  ${this.moveHistory[i + 1]}` : ''}`;
      list.append(item);
    }
    list.scrollTop = list.scrollHeight;
  }

  bindControls() {
    document.querySelector('#new-game').onclick = () => this.scene.restart();
    document.querySelector('#undo-move').onclick = () => this.undoLastMove();
    document.querySelector('#sound-toggle').onclick = (event) => {
      this.soundEnabled = !this.soundEnabled;
      event.currentTarget.textContent = `SOUND: ${this.soundEnabled ? 'ON' : 'OFF'}`;
    };
  }

  undoLastMove() {
    if (this.busy || !this.moveHistory.length) return;
    this.chess.undo();
    this.moveHistory.pop();
    this.scene.restart({ fen: this.chess.fen(), history: this.moveHistory });
  }

  tone(frequency, duration, type = 'square', volume = 0.035) {
    if (!this.soundEnabled) return;
    this.audioContext ??= new AudioContext();
    const oscillator = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, this.audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.audioContext.currentTime + duration);
    oscillator.connect(gain).connect(this.audioContext.destination);
    oscillator.start();
    oscillator.stop(this.audioContext.currentTime + duration);
  }

  playMoveSound() {
    this.tone(180, 0.09);
  }

  playImpactSound() {
    this.tone(75, 0.22, 'sawtooth', 0.055);
    this.time.delayedCall(70, () => this.tone(130, 0.12, 'square', 0.03));
  }

  playCheckSound() {
    this.tone(330, 0.12);
    this.time.delayedCall(120, () => this.tone(440, 0.18));
  }
}
