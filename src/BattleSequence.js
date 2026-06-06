import Phaser from 'phaser';

const ATTACKS = {
  p: 'spearThrust',
  r: 'shieldSlam',
  n: 'leapingSlash',
  b: 'magicBlast',
  q: 'royalDash',
  k: 'kingStrike',
};

export class BattleSequence {
  constructor(scene) {
    this.scene = scene;
  }

  tween(config) {
    return new Promise((resolve) => {
      this.scene.tweens.add({ ...config, onComplete: resolve });
    });
  }

  pause(duration) {
    return new Promise((resolve) => this.scene.time.delayedCall(duration, resolve));
  }

  direction(attacker, defender) {
    return attacker.x <= defender.x ? 1 : -1;
  }

  face(sprite, direction) {
    sprite.setFlipX(direction < 0);
  }

  async playMove(piece, destination) {
    piece.stopIdle();
    const startY = piece.y;
    const distance = Phaser.Math.Distance.Between(piece.x, piece.y, destination.x, destination.y);
    const duration = Phaser.Math.Clamp(distance * 2.6, 240, 520);
    const direction = destination.x === piece.x
      ? (piece.pieceColor === 'w' ? -1 : 1)
      : Math.sign(destination.x - piece.x);
    this.face(piece, direction);

    const travel = this.tween({
      targets: piece,
      x: destination.x,
      y: destination.y,
      duration,
      ease: 'Quad.easeInOut',
    });
    const baseTravel = piece.baseMarker
      ? this.tween({
          targets: piece.baseMarker,
          x: destination.x,
          y: destination.y + 32,
          duration,
          ease: 'Quad.easeInOut',
        })
      : Promise.resolve();
    const steps = this.tween({
      targets: piece,
      scaleX: piece.displayScale * 0.94,
      scaleY: piece.displayScale * 1.06,
      angle: direction * 3,
      duration: 90,
      yoyo: true,
      repeat: Math.max(1, Math.floor(duration / 180)),
      ease: 'Sine.easeInOut',
    });

    if (piece.pieceType === 'n') {
      this.scene.tweens.add({
        targets: piece,
        y: startY - 22,
        duration: duration / 2,
        yoyo: true,
        ease: 'Sine.easeOut',
      });
    }

    await Promise.all([travel, baseTravel, steps]);
    piece.setAngle(0).setScale(piece.displayScale);
    piece.startIdle();
  }

  async playCapture(attacker, defender, destination) {
    attacker.stopIdle();
    defender.stopIdle();
    attacker.setDepth(20);
    defender.setDepth(19);
    const direction = this.direction(attacker, defender);
    this.face(attacker, direction);

    await this[ATTACKS[attacker.pieceType]](attacker, defender, destination, direction);
    await this.defeat(defender, direction);

    attacker.setPosition(destination.x, destination.y)
      .setAngle(0)
      .setAlpha(1)
      .setScale(attacker.displayScale)
      .setDepth(5);
    attacker.startIdle();
  }

  async approach(attacker, defender, distance, duration = 220) {
    const direction = this.direction(attacker, defender);
    await this.tween({
      targets: attacker,
      x: defender.x - direction * distance,
      y: defender.y,
      duration,
      ease: 'Sine.easeInOut',
    });
  }

  impact(defender, strength = 1) {
    this.scene.playImpactSound();
    this.scene.cameras.main.shake(110 + strength * 35, 0.006 + strength * 0.002);
    this.scene.spawnImpact(defender.x, defender.y, strength);
    defender.setTintFill(0xffffff);
    this.scene.time.delayedCall(90, () => {
      if (defender.active) defender.setTint(defender.teamTint);
    });
  }

  async spearThrust(attacker, defender, destination, direction) {
    await this.approach(attacker, defender, 38);
    await this.tween({
      targets: attacker,
      x: attacker.x - direction * 14,
      scaleX: attacker.displayScale * 0.88,
      duration: 130,
      ease: 'Quad.easeOut',
    });
    await this.tween({
      targets: attacker,
      x: defender.x - direction * 6,
      scaleX: attacker.displayScale * 1.16,
      duration: 95,
      ease: 'Expo.easeIn',
    });
    this.impact(defender, 0.8);
    this.scene.createSlash(defender.x, defender.y, direction, 0xf1b84b);
  }

  async shieldSlam(attacker, defender, destination, direction) {
    await this.approach(attacker, defender, 46, 280);
    await this.tween({
      targets: attacker,
      angle: -direction * 13,
      x: attacker.x - direction * 12,
      duration: 180,
      ease: 'Back.easeOut',
    });
    await this.tween({
      targets: attacker,
      x: defender.x - direction * 4,
      angle: direction * 8,
      scale: attacker.displayScale * 1.08,
      duration: 130,
      ease: 'Back.easeIn',
    });
    this.impact(defender, 1.5);
    await this.tween({
      targets: defender,
      x: defender.x + direction * 18,
      duration: 90,
      yoyo: true,
    });
  }

  async leapingSlash(attacker, defender, destination, direction) {
    await this.approach(attacker, defender, 60, 180);
    const shadow = this.scene.add.ellipse(attacker.x, defender.y + 34, 48, 13, 0x000000, 0.25)
      .setDepth(11);
    await this.tween({
      targets: attacker,
      x: defender.x - direction * 10,
      y: defender.y - 58,
      angle: direction * 18,
      scale: attacker.displayScale * 1.08,
      duration: 210,
      ease: 'Quad.easeOut',
    });
    this.scene.createSlash(defender.x, defender.y, direction, 0xd791ff);
    this.impact(defender, 1.15);
    await this.tween({
      targets: attacker,
      x: defender.x,
      y: defender.y,
      angle: 0,
      duration: 170,
      ease: 'Bounce.easeOut',
    });
    shadow.destroy();
  }

  async magicBlast(attacker, defender, destination) {
    await this.approach(attacker, defender, 74, 250);
    const direction = this.direction(attacker, defender);
    const orb = this.scene.add.circle(attacker.x + direction * 18, attacker.y - 20, 9, 0xffe69a)
      .setStrokeStyle(5, 0xd791ff, 0.7)
      .setDepth(25);
    await Promise.all([
      this.tween({
        targets: attacker,
        y: attacker.y - 10,
        scale: attacker.displayScale * 1.08,
        duration: 240,
        yoyo: true,
      }),
      this.tween({ targets: orb, scale: 1.8, alpha: 0.85, duration: 240 }),
    ]);
    await this.tween({
      targets: orb,
      x: defender.x,
      y: defender.y - 10,
      scale: 0.65,
      duration: 150,
      ease: 'Expo.easeIn',
    });
    orb.destroy();
    this.scene.createMagicBurst(defender.x, defender.y);
    this.impact(defender, 1.1);
    await this.tween({
      targets: attacker,
      x: destination.x,
      y: destination.y,
      duration: 210,
      ease: 'Sine.easeInOut',
    });
  }

  async royalDash(attacker, defender, destination, direction) {
    await this.approach(attacker, defender, 70, 160);
    for (let i = 0; i < 3; i += 1) {
      const ghost = this.scene.add.image(attacker.x - direction * i * 13, attacker.y, attacker.texture.key)
        .setScale(attacker.displayScale)
        .setFlipX(attacker.flipX)
        .setTint(attacker.teamTint)
        .setAlpha(0.28 - i * 0.06)
        .setDepth(18 - i);
      this.scene.tweens.add({
        targets: ghost,
        alpha: 0,
        duration: 280,
        onComplete: () => ghost.destroy(),
      });
    }
    await this.tween({
      targets: attacker,
      x: defender.x + direction * 22,
      alpha: 0.55,
      duration: 95,
      ease: 'Expo.easeIn',
    });
    this.scene.createSlash(defender.x, defender.y - 8, direction, 0xffe69a);
    this.impact(defender, 1.2);
    await this.pause(75);
    this.scene.createSlash(defender.x, defender.y + 7, -direction, 0xd791ff);
    this.impact(defender, 0.75);
    attacker.setAlpha(1);
  }

  async kingStrike(attacker, defender, destination, direction) {
    await this.approach(attacker, defender, 48, 300);
    await this.tween({
      targets: attacker,
      y: attacker.y - 18,
      angle: -direction * 18,
      scale: attacker.displayScale * 1.13,
      duration: 260,
      ease: 'Back.easeOut',
    });
    await this.tween({
      targets: attacker,
      x: defender.x - direction * 2,
      y: defender.y,
      angle: direction * 10,
      duration: 150,
      ease: 'Expo.easeIn',
    });
    this.scene.createSlash(defender.x, defender.y, direction, 0xf1b84b, 1.4);
    this.impact(defender, 1.8);
  }

  async defeat(defender, direction) {
    await this.tween({
      targets: defender,
      x: defender.x + direction * 22,
      y: defender.y - 22,
      angle: direction * 28,
      alpha: 0,
      scaleX: defender.displayScale * 1.15,
      scaleY: 0.15,
      duration: 360,
      ease: 'Back.easeIn',
    });
  }
}
