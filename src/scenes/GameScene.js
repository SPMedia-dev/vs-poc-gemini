// Hauptspielszene für Meilenstein 1: Arena, Spielerbewegung & Kamera

import { BALANCE } from '../config/balance.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
    this.player = null;
    this.cursors = null;
    this.wasd = null;
    this.hudText = null;
  }

  create() {
    const { width: worldWidth, height: worldHeight, gridSize } = BALANCE.world;

    // 1. Physik-Welt und Kamera auf die Größe der Arena begrenzen
    this.physics.world.setBounds(0, 0, worldWidth, worldHeight);
    this.cameras.main.setBounds(0, 0, worldWidth, worldHeight);

    // 2. Arena-Boden, Raster zur Orientierung und äußeren Rand zeichnen
    this.drawArena(worldWidth, worldHeight, gridSize);

    // 3. Spieler in der Mitte der Arena erzeugen
    const startX = worldWidth / 2;
    const startY = worldHeight / 2;
    this.createPlayer(startX, startY);

    // 4. Kamera weich auf den Spieler ausrichten
    this.cameras.main.startFollow(
      this.player,
      false,
      BALANCE.camera.lerpX,
      BALANCE.camera.lerpY
    );

    // 5. Steuerung (Pfeiltasten + WASD) registrieren
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });

    // 6. Kleine, fixe Info-Einblendung oben links (scrollt nicht mit der Kamera)
    this.hudText = this.add
      .text(16, 16, 'M1: Arena & Bewegung | WASD / Pfeile', {
        fontSize: '15px',
        color: '#e6edf3',
        backgroundColor: '#161b22cc',
        padding: { x: 10, y: 6 },
      })
      .setScrollFactor(0)
      .setDepth(10);
  }

  drawArena(worldWidth, worldHeight, gridSize) {
    const graphics = this.add.graphics();

    // Grundfläche der Arena
    graphics.fillStyle(0x161f30, 1);
    graphics.fillRect(0, 0, worldWidth, worldHeight);

    // Feines Raster, damit man Bewegung und Geschwindigkeit gut spürt
    graphics.lineStyle(1, 0x23314d, 0.7);
    for (let x = 0; x <= worldWidth; x += gridSize) {
      graphics.lineBetween(x, 0, x, worldHeight);
    }
    for (let y = 0; y <= worldHeight; y += gridSize) {
      graphics.lineBetween(0, y, worldWidth, y);
    }

    // Deutlicher Arenarand
    graphics.lineStyle(4, 0x3b82f6, 0.9);
    graphics.strokeRect(0, 0, worldWidth, worldHeight);
  }

  createPlayer(x, y) {
    const { radius, color, strokeColor } = BALANCE.player;

    // Einfache Platzhalter-Grafik für den Spieler (Kreis + kleine Blickrichtungslinie)
    const visual = this.add.graphics();
    visual.fillStyle(color, 1);
    visual.fillCircle(0, 0, radius);
    visual.lineStyle(2, strokeColor, 1);
    visual.strokeCircle(0, 0, radius);
    visual.lineStyle(2, 0xffffff, 0.9);
    visual.lineBetween(0, 0, radius * 0.7, 0);

    // Container mit Arcade-Physik verknüpfen
    this.player = this.add.container(x, y, [visual]);
    this.player.setSize(radius * 2, radius * 2);
    this.physics.world.enable(this.player);

    // Spieler innerhalb der Arena-Grenzen halten
    this.player.body.setCollideWorldBounds(true);
    this.player.body.setCircle(radius, -radius, -radius);
  }

  update() {
    if (!this.player || !this.player.body) return;

    // Richtungsvektor aus Pfeiltasten und WASD ermitteln
    let moveX = 0;
    let moveY = 0;

    if (this.cursors.left.isDown || this.wasd.left.isDown) {
      moveX -= 1;
    }
    if (this.cursors.right.isDown || this.wasd.right.isDown) {
      moveX += 1;
    }
    if (this.cursors.up.isDown || this.wasd.up.isDown) {
      moveY -= 1;
    }
    if (this.cursors.down.isDown || this.wasd.down.isDown) {
      moveY += 1;
    }

    // Vektor normalisieren, damit diagonale Bewegung nicht schneller ist als gerade
    const velocity = new Phaser.Math.Vector2(moveX, moveY);
    if (velocity.lengthSq() > 0) {
      velocity.normalize().scale(BALANCE.player.speed);
    }

    this.player.body.setVelocity(velocity.x, velocity.y);

    // Blickrichtung des Spielers leicht an die Bewegung anpassen
    if (moveX !== 0 || moveY !== 0) {
      this.player.rotation = Math.atan2(moveY, moveX);
    }

    // Position im HUD aktualisieren
    const px = Math.round(this.player.x);
    const py = Math.round(this.player.y);
    this.hudText.setText(
      `M1: Arena & Bewegung | WASD / Pfeile | Pos: (${px}, ${py})`
    );
  }
}
