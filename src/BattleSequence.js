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

  async playMove(piece, destination) {
    piece.stopIdle();
    await this.tween({
      targets: piece,
      x: destination.x,
      y: destination.y,
      duration: 260,
      ease: 'Sine.easeInOut',
    });
    piece.startIdle();
  }

  async playCapture(attacker, defender, destination) {
    attacker.stopIdle();
    defender.stopIdle();

    const approachX = destination.x + (attacker.x < defender.x ? -20 : 20);
    await this.tween({
      targets: attacker,
      x: approachX,
      y: destination.y,
      duration: 210,
      ease: 'Sine.easeInOut',
    });

    attacker.setDepth(20);
    await this.tween({
      targets: attacker,
      x: destination.x,
      angle: attacker.x < defender.x ? 12 : -12,
      duration: 100,
      ease: 'Back.easeIn',
    });

    this.scene.playImpactSound();
    this.scene.cameras.main.shake(130, 0.008);
    this.scene.spawnImpact(destination.x, destination.y);
    defender.setTint(0xff4f4f);

    await Promise.all([
      this.tween({
        targets: defender,
        alpha: 0,
        y: defender.y - 18,
        angle: 25,
        scale: 0.25,
        duration: 330,
        ease: 'Back.easeIn',
      }),
      this.tween({
        targets: attacker,
        angle: 0,
        duration: 240,
        ease: 'Quad.easeOut',
      }),
    ]);

    attacker.setPosition(destination.x, destination.y).setDepth(5);
    attacker.startIdle();
    await this.pause(80);
  }
}
