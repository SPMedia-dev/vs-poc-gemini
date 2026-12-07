// Hauptspielszene für Meilenstein 3: Arena, Spielerbewegung, Kamera, Gegner & Auto-Waffe

import { BALANCE } from '../config/balance.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
    this.player = null;
    this.cursors = null;
    this.wasd = null;
    this.hudText = null;
    this.enemies = null;
    this.projectiles = null;
    this.spawnTimer = null;
    this.weaponTimer = null;
    this.defeatedCount = 0;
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

    // 5. Gegner-Gruppe anlegen und Spawning starten
    this.enemies = this.physics.add.group();
    this.spawnTimer = this.time.addEvent({
      delay: BALANCE.enemies.spawnIntervalMs,
      callback: this.spawnEnemyOutsideView,
      callbackScope: this,
      loop: true,
    });
    this.spawnEnemyOutsideView();

    // 6. Projektil-Gruppe anlegen und Auto-Waffe starten
    this.projectiles = this.physics.add.group();
    this.weaponTimer = this.time.addEvent({
      delay: BALANCE.weapon.fireIntervalMs,
      callback: this.fireAtNearestEnemy,
      callbackScope: this,
      loop: true,
    });

    // Projektil-Gegner-Treffer registrieren
    this.physics.add.overlap(
      this.projectiles,
      this.enemies,
      this.handleProjectileHitEnemy,
      null,
      this
    );

    // 7. Steuerung (Pfeiltasten + WASD) registrieren
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });

    // 8. Kleine, fixe Info-Einblendung oben links (scrollt nicht mit der Kamera)
    this.hudText = this.add
      .text(16, 16, 'M3: Erste Auto-Waffe', {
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

  getOffscreenSpawnPosition() {
    const cam = this.cameras.main;
    const margin = BALANCE.enemies.spawnMargin;
    const { width: worldWidth, height: worldHeight } = BALANCE.world;

    // Sichtbaren Bereich der Kamera in Weltkoordinaten bestimmen
    const viewLeft = cam.scrollX;
    const viewRight = cam.scrollX + cam.width;
    const viewTop = cam.scrollY;
    const viewBottom = cam.scrollY + cam.height;

    // Äußeren Spawn-Rahmen knapp außerhalb des Sichtbereichs aufspannen
    const outerLeft = viewLeft - margin;
    const outerRight = viewRight + margin;
    const outerTop = viewTop - margin;
    const outerBottom = viewBottom + margin;

    // Einen von 4 Rändern (oben, unten, links, rechts) zufällig wählen
    const edge = Phaser.Math.Between(0, 3);
    let x = 0;
    let y = 0;

    if (edge === 0) {
      x = Phaser.Math.FloatBetween(outerLeft, outerRight);
      y = outerTop;
    } else if (edge === 1) {
      x = Phaser.Math.FloatBetween(outerLeft, outerRight);
      y = outerBottom;
    } else if (edge === 2) {
      x = outerLeft;
      y = Phaser.Math.FloatBetween(outerTop, outerBottom);
    } else {
      x = outerRight;
      y = Phaser.Math.FloatBetween(outerTop, outerBottom);
    }

    // Innerhalb der Weltgrenzen halten, damit Gegner nicht ins Leere spawnen
    const pad = BALANCE.enemies.radius + 8;
    x = Phaser.Math.Clamp(x, pad, worldWidth - pad);
    y = Phaser.Math.Clamp(y, pad, worldHeight - pad);

    return { x, y };
  }

  spawnEnemyOutsideView() {
    if (!this.player || !this.enemies) return;
    if (this.enemies.countActive(true) >= BALANCE.enemies.maxEnemies) return;

    const { x, y } = this.getOffscreenSpawnPosition();
    const { radius, hp, color, strokeColor } = BALANCE.enemies;

    // Einfache Platzhalter-Grafik für einen Gegner
    const visual = this.add.graphics();
    visual.fillStyle(color, 1);
    visual.fillCircle(0, 0, radius);
    visual.lineStyle(2, strokeColor, 1);
    visual.strokeCircle(0, 0, radius);

    const enemy = this.add.container(x, y, [visual]);
    enemy.setSize(radius * 2, radius * 2);
    enemy.hp = hp;
    this.enemies.add(enemy);

    enemy.body.setCollideWorldBounds(true);
    enemy.body.setCircle(radius, -radius, -radius);
  }

  findNearestEnemyInRange() {
    if (!this.player || !this.enemies) return null;

    const maxRangeSq = BALANCE.weapon.range * BALANCE.weapon.range;
    const children = this.enemies.getChildren();

    let nearestEnemy = null;
    let bestDistSq = maxRangeSq;

    for (let i = 0; i < children.length; i += 1) {
      const enemy = children[i];
      if (!enemy.active || !enemy.body) continue;

      const dx = enemy.x - this.player.x;
      const dy = enemy.y - this.player.y;
      const distSq = dx * dx + dy * dy;

      if (distSq <= bestDistSq) {
        bestDistSq = distSq;
        nearestEnemy = enemy;
      }
    }

    return nearestEnemy;
  }

  fireAtNearestEnemy() {
    if (!this.player || !this.projectiles) return;

    const target = this.findNearestEnemyInRange();
    if (!target) return;

    const {
      projectileRadius,
      projectileSpeed,
      projectileDamage,
      projectileLifeMs,
      color,
      strokeColor,
    } = BALANCE.weapon;

    const visual = this.add.graphics();
    visual.fillStyle(color, 1);
    visual.fillCircle(0, 0, projectileRadius);
    visual.lineStyle(1.5, strokeColor, 1);
    visual.strokeCircle(0, 0, projectileRadius);

    const projectile = this.add.container(this.player.x, this.player.y, [visual]);
    projectile.setSize(projectileRadius * 2, projectileRadius * 2);
    projectile.damage = projectileDamage;
    this.projectiles.add(projectile);

    projectile.body.setCircle(projectileRadius, -projectileRadius, -projectileRadius);

    const dir = new Phaser.Math.Vector2(
      target.x - this.player.x,
      target.y - this.player.y
    );
    if (dir.lengthSq() > 0) {
      dir.normalize().scale(projectileSpeed);
    }
    projectile.body.setVelocity(dir.x, dir.y);

    // Projektil nach Ablauf der Lebensdauer sauber entfernen
    this.time.delayedCall(projectileLifeMs, () => {
      if (projectile && projectile.active) {
        projectile.destroy();
      }
    });
  }

  handleProjectileHitEnemy(projectile, enemy) {
    if (!projectile || !projectile.active || !enemy || !enemy.active) return;

    const damage = projectile.damage || BALANCE.weapon.projectileDamage;
    projectile.destroy();

    enemy.hp = (enemy.hp ?? BALANCE.enemies.hp) - damage;
    if (enemy.hp <= 0) {
      enemy.destroy();
      this.defeatedCount += 1;
    }
  }

  updateProjectilesBounds() {
    if (!this.projectiles) return;
    const { width: worldWidth, height: worldHeight } = BALANCE.world;
    const pad = 40;
    const children = this.projectiles.getChildren();

    for (let i = 0; i < children.length; i += 1) {
      const proj = children[i];
      if (!proj.active) continue;
      if (
        proj.x < -pad ||
        proj.x > worldWidth + pad ||
        proj.y < -pad ||
        proj.y > worldHeight + pad
      ) {
        proj.destroy();
      }
    }
  }

  updateEnemies() {
    if (!this.player || !this.enemies) return;

    const speed = BALANCE.enemies.speed;
    const children = this.enemies.getChildren();

    for (let i = 0; i < children.length; i += 1) {
      const enemy = children[i];
      if (!enemy.active || !enemy.body) continue;

      const dx = this.player.x - enemy.x;
      const dy = this.player.y - enemy.y;
      const dir = new Phaser.Math.Vector2(dx, dy);

      if (dir.lengthSq() > 0) {
        dir.normalize().scale(speed);
      }

      enemy.body.setVelocity(dir.x, dir.y);
    }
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

    // Gegner verfolgen und Projektile prüfen
    this.updateEnemies();
    this.updateProjectilesBounds();

    // Status im HUD aktualisieren
    const px = Math.round(this.player.x);
    const py = Math.round(this.player.y);
    const activeEnemies = this.enemies ? this.enemies.countActive(true) : 0;
    this.hudText.setText(
      `M3: Auto-Waffe | Gegner: ${activeEnemies} | Besiegt: ${this.defeatedCount} | Pos: (${px}, ${py})`
    );
  }
}
