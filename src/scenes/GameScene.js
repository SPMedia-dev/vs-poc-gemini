// Hauptspielszene für Meilensteine 6–8: Spieler-HP & Kontaktschaden, Wellen & Gegnervarianten, Game-Over & Restart

import { BALANCE } from '../config/balance.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
    this.player = null;
    this.cursors = null;
    this.wasd = null;
    this.restartKey = null;
    this.hudText = null;
    this.enemies = null;
    this.projectiles = null;
    this.orbitBlades = null;
    this.xpGems = null;
    this.spawnTimer = null;
    this.weaponTimer = null;

    // Laufzeitwerte, Wellen & Progression (M3–M8)
    this.defeatedCount = 0;
    this.level = 1;
    this.xp = 0;
    this.xpToNextLevel = BALANCE.xp.baseXpToNextLevel;
    this.wave = 1;
    this.waveElapsedMs = 0;
    this.survivalTimeMs = 0;

    this.maxHp = BALANCE.player.maxHp;
    this.hp = BALANCE.player.maxHp;
    this.invulnUntilMs = 0;

    this.isLevelUpOpen = false;
    this.isGameOver = false;
    this.levelUpOverlay = null;
    this.gameOverOverlay = null;

    // Aktive Laufzeitwerte für Spieler, Projektilwaffe & Orbit-Klingen
    this.playerSpeed = BALANCE.player.speed;
    this.fireIntervalMs = BALANCE.weapon.fireIntervalMs;
    this.projectileDamage = BALANCE.weapon.projectileDamage;

    this.orbitAngle = 0;
    this.orbitBladeCount = BALANCE.orbitWeapon.enabledByDefault
      ? BALANCE.orbitWeapon.count
      : 0;
    this.orbitAngularSpeed = BALANCE.orbitWeapon.angularSpeedRadPerSec;
    this.orbitDamage = BALANCE.orbitWeapon.damage;
  }

  initState() {
    this.defeatedCount = 0;
    this.level = 1;
    this.xp = 0;
    this.xpToNextLevel = BALANCE.xp.baseXpToNextLevel;
    this.wave = 1;
    this.waveElapsedMs = 0;
    this.survivalTimeMs = 0;

    this.maxHp = BALANCE.player.maxHp;
    this.hp = BALANCE.player.maxHp;
    this.invulnUntilMs = 0;

    this.isLevelUpOpen = false;
    this.isGameOver = false;
    this.levelUpOverlay = null;
    this.gameOverOverlay = null;

    this.playerSpeed = BALANCE.player.speed;
    this.fireIntervalMs = BALANCE.weapon.fireIntervalMs;
    this.projectileDamage = BALANCE.weapon.projectileDamage;

    this.orbitAngle = 0;
    this.orbitBladeCount = BALANCE.orbitWeapon.enabledByDefault
      ? BALANCE.orbitWeapon.count
      : 0;
    this.orbitAngularSpeed = BALANCE.orbitWeapon.angularSpeedRadPerSec;
    this.orbitDamage = BALANCE.orbitWeapon.damage;
  }

  create() {
    const { width: worldWidth, height: worldHeight, gridSize } = BALANCE.world;

    // Sauberer Reset bei Start oder Restart (M8)
    this.initState();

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

    // 5. Gegner-Gruppe anlegen und Wellen-Spawner starten
    this.enemies = this.physics.add.group();
    this.restartSpawnTimer();
    this.spawnEnemyOutsideView();

    // 6. Projektil-Gruppe & Auto-Projektilwaffe starten
    this.projectiles = this.physics.add.group();
    this.restartWeaponTimer();

    // 7. Zweite Auto-Waffe: Rotierende Orbit-Klingen aufbauen
    this.orbitBlades = this.physics.add.group();
    this.rebuildOrbitBlades();

    // 8. XP-Kristall-Gruppe anlegen
    this.xpGems = this.physics.add.group();

    // Kollisionen / Treffer registrieren
    this.physics.add.overlap(
      this.projectiles,
      this.enemies,
      this.handleProjectileHitEnemy,
      null,
      this
    );
    this.physics.add.overlap(
      this.orbitBlades,
      this.enemies,
      this.handleOrbitBladeHitEnemy,
      null,
      this
    );
    this.physics.add.overlap(
      this.player,
      this.enemies,
      this.handlePlayerHitEnemy,
      null,
      this
    );

    // 9. Steuerung (Pfeiltasten + WASD + R für schnellen Restart) registrieren
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });
    this.restartKey = this.input.keyboard.addKey(
      Phaser.Input.Keyboard.KeyCodes.R
    );

    // 10. Kleine, fixe Info-Einblendung oben links (scrollt nicht mit der Kamera)
    this.hudText = this.add
      .text(16, 16, 'M8: Fertig', {
        fontSize: '14px',
        color: '#e6edf3',
        backgroundColor: '#161b22cc',
        padding: { x: 10, y: 6 },
      })
      .setScrollFactor(0)
      .setDepth(10);

    this.updateHud();
  }

  getCurrentSpawnIntervalMs() {
    const {
      spawnIntervalMs,
      minSpawnIntervalMs,
      spawnIntervalStepMs,
    } = BALANCE.enemies;
    const reduced = spawnIntervalMs - (this.wave - 1) * spawnIntervalStepMs;
    return Math.max(minSpawnIntervalMs, reduced);
  }

  restartSpawnTimer() {
    if (this.spawnTimer) {
      this.spawnTimer.remove(false);
      this.spawnTimer = null;
    }

    this.spawnTimer = this.time.addEvent({
      delay: this.getCurrentSpawnIntervalMs(),
      callback: this.spawnEnemyOutsideView,
      callbackScope: this,
      loop: true,
    });
  }

  restartWeaponTimer() {
    if (this.weaponTimer) {
      this.weaponTimer.remove(false);
      this.weaponTimer = null;
    }

    this.weaponTimer = this.time.addEvent({
      delay: this.fireIntervalMs,
      callback: this.fireAtNearestEnemy,
      callbackScope: this,
      loop: true,
    });
  }

  rebuildOrbitBlades() {
    if (!this.orbitBlades || !this.player) return;

    this.orbitBlades.clear(true, true);

    const { bladeRadius, orbitRadius, color, strokeColor } =
      BALANCE.orbitWeapon;

    for (let i = 0; i < this.orbitBladeCount; i += 1) {
      const visual = this.add.graphics();
      visual.fillStyle(color, 1);
      visual.fillCircle(0, 0, bladeRadius);
      visual.lineStyle(2, strokeColor, 1);
      visual.strokeCircle(0, 0, bladeRadius);

      const angle =
        this.orbitAngle + (i * Math.PI * 2) / Math.max(1, this.orbitBladeCount);
      const bx = this.player.x + Math.cos(angle) * orbitRadius;
      const by = this.player.y + Math.sin(angle) * orbitRadius;

      const blade = this.add.container(bx, by, [visual]);
      blade.setSize(bladeRadius * 2, bladeRadius * 2);
      blade.hitCooldowns = new Map();
      this.orbitBlades.add(blade);

      blade.body.setCircle(bladeRadius, -bladeRadius, -bladeRadius);
    }
  }

  updateOrbitBlades(deltaMs) {
    if (!this.player || !this.orbitBlades) return;

    const dtSec = deltaMs / 1000;
    this.orbitAngle =
      (this.orbitAngle + this.orbitAngularSpeed * dtSec) % (Math.PI * 2);

    const { orbitRadius } = BALANCE.orbitWeapon;
    const blades = this.orbitBlades.getChildren();
    const count = blades.length;
    if (count === 0) return;

    const now = this.time.now;

    for (let i = 0; i < count; i += 1) {
      const blade = blades[i];
      if (!blade.active) continue;

      const angle = this.orbitAngle + (i * Math.PI * 2) / count;
      const targetX = this.player.x + Math.cos(angle) * orbitRadius;
      const targetY = this.player.y + Math.sin(angle) * orbitRadius;

      blade.setPosition(targetX, targetY);
      if (blade.body) {
        blade.body.reset(targetX, targetY);
      }

      if (blade.hitCooldowns) {
        for (const [enemyObj, expireAt] of blade.hitCooldowns.entries()) {
          if (!enemyObj || !enemyObj.active || expireAt <= now) {
            blade.hitCooldowns.delete(enemyObj);
          }
        }
      }
    }
  }

  handleOrbitBladeHitEnemy(blade, enemy) {
    if (this.isLevelUpOpen || this.isGameOver) return;
    if (!blade || !blade.active || !enemy || !enemy.active) return;

    const now = this.time.now;
    const cooldownMs = BALANCE.orbitWeapon.hitCooldownMs;

    if (!blade.hitCooldowns) {
      blade.hitCooldowns = new Map();
    }

    const nextAllowed = blade.hitCooldowns.get(enemy) || 0;
    if (now < nextAllowed) return;

    blade.hitCooldowns.set(enemy, now + cooldownMs);
    this.damageEnemy(enemy, this.orbitDamage);
  }

  handlePlayerHitEnemy(_player, enemy) {
    if (this.isLevelUpOpen || this.isGameOver) return;
    if (!this.player || !enemy || !enemy.active) return;

    const now = this.time.now;
    if (now < this.invulnUntilMs) return;

    this.invulnUntilMs = now + BALANCE.player.invulnDurationMs;
    this.hp = Math.max(0, this.hp - BALANCE.player.contactDamage);

    // Kurzes visuelles Treffer-Feedback am Spieler
    this.player.setAlpha(0.45);
    this.time.delayedCall(140, () => {
      if (this.player && this.player.active) {
        this.player.setAlpha(1);
      }
    });

    this.updateHud();

    if (this.hp <= 0) {
      this.triggerGameOver();
    }
  }

  damageEnemy(enemy, amount) {
    if (!enemy || !enemy.active) return;

    enemy.hp = (enemy.hp ?? BALANCE.enemies.hp) - amount;
    if (enemy.hp <= 0) {
      const dropX = enemy.x;
      const dropY = enemy.y;
      const xpVal = enemy.xpValue ?? BALANCE.xp.gemValue;
      enemy.destroy();
      this.defeatedCount += 1;
      this.spawnXpGem(dropX, dropY, xpVal);
    }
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

  pickEnemyVariantForWave() {
    const { grunt, rusher, brute } = BALANCE.enemies.variants;

    if (this.wave === 1) {
      return grunt;
    }

    const roll = Phaser.Math.FloatBetween(0, 1);
    if (this.wave === 2) {
      return roll < 0.72 ? grunt : rusher;
    }

    if (roll < 0.55) return grunt;
    if (roll < 0.82) return rusher;
    return brute;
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
    const pad = 32;
    x = Phaser.Math.Clamp(x, pad, worldWidth - pad);
    y = Phaser.Math.Clamp(y, pad, worldHeight - pad);

    return { x, y };
  }

  spawnEnemyOutsideView() {
    if (this.isLevelUpOpen || this.isGameOver) return;
    if (!this.player || !this.enemies) return;
    if (this.enemies.countActive(true) >= BALANCE.enemies.maxEnemies) return;

    const { x, y } = this.getOffscreenSpawnPosition();
    const variant = this.pickEnemyVariantForWave();
    const { radius, hp, speed, xpValue, color, strokeColor } = variant;

    // Leichte HP-Skalierung ab Welle 3 für anhaltende Spannung
    const waveHpScale = this.wave > 2 ? 1 + (this.wave - 2) * 0.12 : 1;

    const visual = this.add.graphics();
    visual.fillStyle(color, 1);
    visual.fillCircle(0, 0, radius);
    visual.lineStyle(2, strokeColor, 1);
    visual.strokeCircle(0, 0, radius);

    const enemy = this.add.container(x, y, [visual]);
    enemy.setSize(radius * 2, radius * 2);
    enemy.hp = Math.round(hp * waveHpScale);
    enemy.moveSpeed = speed;
    enemy.xpValue = xpValue;
    this.enemies.add(enemy);

    enemy.body.setCollideWorldBounds(true);
    enemy.body.setCircle(radius, -radius, -radius);
  }

  spawnXpGem(x, y, value = BALANCE.xp.gemValue) {
    if (!this.xpGems) return;

    const { gemRadius, gemColor, gemStrokeColor } = BALANCE.xp;
    const visual = this.add.graphics();
    visual.fillStyle(gemColor, 1);
    visual.fillCircle(0, 0, gemRadius);
    visual.lineStyle(1.5, gemStrokeColor, 1);
    visual.strokeCircle(0, 0, gemRadius);

    const gem = this.add.container(x, y, [visual]);
    gem.setSize(gemRadius * 2, gemRadius * 2);
    gem.xpValue = value;
    this.xpGems.add(gem);

    gem.body.setCircle(gemRadius, -gemRadius, -gemRadius);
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
    if (this.isLevelUpOpen || this.isGameOver) return;
    if (!this.player || !this.projectiles) return;

    const target = this.findNearestEnemyInRange();
    if (!target) return;

    const {
      projectileRadius,
      projectileSpeed,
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
    projectile.damage = this.projectileDamage;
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

    const damage = projectile.damage || this.projectileDamage;
    projectile.destroy();
    this.damageEnemy(enemy, damage);
  }

  updateXpGems() {
    if (!this.player || !this.xpGems) return;

    const pickupRadiusSq = BALANCE.player.pickupRadius * BALANCE.player.pickupRadius;
    const collectDistSq = BALANCE.xp.collectDistance * BALANCE.xp.collectDistance;
    const magnetSpeed = BALANCE.xp.magnetSpeed;
    const children = this.xpGems.getChildren();

    for (let i = 0; i < children.length; i += 1) {
      const gem = children[i];
      if (!gem.active || !gem.body) continue;

      const dx = this.player.x - gem.x;
      const dy = this.player.y - gem.y;
      const distSq = dx * dx + dy * dy;

      if (distSq <= collectDistSq) {
        const gainedXp = gem.xpValue ?? BALANCE.xp.gemValue;
        gem.destroy();
        this.addXp(gainedXp);
        if (this.isLevelUpOpen || this.isGameOver) {
          return;
        }
        continue;
      }

      if (distSq <= pickupRadiusSq) {
        const dir = new Phaser.Math.Vector2(dx, dy);
        if (dir.lengthSq() > 0) {
          dir.normalize().scale(magnetSpeed);
        }
        gem.body.setVelocity(dir.x, dir.y);
      } else {
        gem.body.setVelocity(0, 0);
      }
    }
  }

  addXp(amount) {
    this.xp += amount;

    while (this.xp >= this.xpToNextLevel) {
      this.xp -= this.xpToNextLevel;
      this.level += 1;
      this.xpToNextLevel = Math.round(
        this.xpToNextLevel * BALANCE.xp.xpGrowthFactor
      );
      this.openLevelUpModal();
      break;
    }

    this.updateHud();
  }

  getUpgradePool() {
    return Object.values(BALANCE.xp.upgrades);
  }

  pickUpgradeChoices(count) {
    const pool = [...this.getUpgradePool()];
    Phaser.Utils.Array.Shuffle(pool);
    return pool.slice(0, Math.min(count, pool.length));
  }

  openLevelUpModal() {
    if (this.isLevelUpOpen || this.isGameOver) return;

    this.isLevelUpOpen = true;
    this.physics.world.pause();

    if (this.player && this.player.body) {
      this.player.body.setVelocity(0, 0);
    }

    const cam = this.cameras.main;
    const centerX = cam.width / 2;
    const centerY = cam.height / 2;
    const choices = this.pickUpgradeChoices(BALANCE.xp.upgradeChoicesCount);

    const container = this.add.container(0, 0).setScrollFactor(0).setDepth(30);

    const backdrop = this.add
      .rectangle(0, 0, cam.width * 2, cam.height * 2, 0x05080f, 0.78)
      .setOrigin(0, 0)
      .setInteractive();
    container.add(backdrop);

    const titleText = this.add
      .text(
        centerX,
        centerY - 125,
        `LEVEL UP! Stufe ${this.level} — Wähle ein Upgrade`,
        {
          fontSize: '24px',
          fontStyle: 'bold',
          color: '#fef08a',
          backgroundColor: '#161b22ee',
          padding: { x: 18, y: 10 },
        }
      )
      .setOrigin(0.5);
    container.add(titleText);

    const cardWidth = 220;
    const cardHeight = 130;
    const gap = 20;
    const totalWidth =
      choices.length * cardWidth + (choices.length - 1) * gap;
    const startX = centerX - totalWidth / 2 + cardWidth / 2;

    choices.forEach((upgrade, index) => {
      const cardX = startX + index * (cardWidth + gap);
      const cardY = centerY + 10;

      const cardBg = this.add
        .rectangle(cardX, cardY, cardWidth, cardHeight, 0x1e293b, 1)
        .setStrokeStyle(2, 0x60a5fa, 1)
        .setInteractive({ useHandCursor: true });

      const labelText = this.add
        .text(cardX, cardY - 22, upgrade.label, {
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#f8fafc',
          align: 'center',
          wordWrap: { width: cardWidth - 24 },
        })
        .setOrigin(0.5);

      const detailText = this.add
        .text(cardX, cardY + 20, upgrade.detail, {
          fontSize: '15px',
          color: '#34d399',
          align: 'center',
          wordWrap: { width: cardWidth - 24 },
        })
        .setOrigin(0.5);

      cardBg.on('pointerover', () => {
        cardBg.setFillStyle(0x273549, 1);
        cardBg.setStrokeStyle(2.5, 0xfbbf24, 1);
      });

      cardBg.on('pointerout', () => {
        cardBg.setFillStyle(0x1e293b, 1);
        cardBg.setStrokeStyle(2, 0x60a5fa, 1);
      });

      cardBg.on('pointerdown', () => {
        this.applyUpgradeAndResume(upgrade.id);
      });

      container.add([cardBg, labelText, detailText]);
    });

    this.levelUpOverlay = container;
  }

  applyUpgradeAndResume(upgradeId) {
    const cfg = BALANCE.xp.upgrades[upgradeId];

    if (upgradeId === 'fireRate' && cfg) {
      this.fireIntervalMs = Math.max(
        cfg.minIntervalMs,
        Math.round(this.fireIntervalMs * cfg.intervalMultiplier)
      );
      this.restartWeaponTimer();
    } else if (upgradeId === 'damage' && cfg) {
      this.projectileDamage += cfg.damageBonus;
    } else if (upgradeId === 'moveSpeed' && cfg) {
      this.playerSpeed = Math.round(this.playerSpeed * cfg.speedMultiplier);
    } else if (upgradeId === 'orbitBlade' && cfg) {
      this.orbitBladeCount = Math.min(
        cfg.maxBlades,
        this.orbitBladeCount + cfg.extraBlades
      );
      this.orbitAngularSpeed = Number(
        (this.orbitAngularSpeed * cfg.rotationMultiplier).toFixed(3)
      );
      this.orbitDamage += cfg.damageBonus;
      this.rebuildOrbitBlades();
    } else if (upgradeId === 'maxHpHeal' && cfg) {
      this.maxHp += cfg.maxHpBonus;
      this.hp = Math.min(this.maxHp, this.hp + cfg.healAmount);
    }

    if (this.levelUpOverlay) {
      this.levelUpOverlay.destroy();
      this.levelUpOverlay = null;
    }

    this.isLevelUpOpen = false;
    this.physics.world.resume();
    this.updateHud();
  }

  triggerGameOver() {
    if (this.isGameOver) return;

    this.isGameOver = true;
    this.physics.world.pause();

    if (this.player && this.player.body) {
      this.player.body.setVelocity(0, 0);
    }

    const cam = this.cameras.main;
    const centerX = cam.width / 2;
    const centerY = cam.height / 2;

    const container = this.add.container(0, 0).setScrollFactor(0).setDepth(40);

    const backdrop = this.add
      .rectangle(0, 0, cam.width * 2, cam.height * 2, 0x090406, 0.85)
      .setOrigin(0, 0)
      .setInteractive();
    container.add(backdrop);

    const secSurvived = Math.floor(this.survivalTimeMs / 1000);
    const statsLine = `Welle ${this.wave} · Stufe ${this.level} · Besiegt: ${this.defeatedCount} · Zeit: ${secSurvived}s`;

    const title = this.add
      .text(centerX, centerY - 75, 'GAME OVER', {
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#f87171',
      })
      .setOrigin(0.5);

    const summary = this.add
      .text(centerX, centerY - 22, statsLine, {
        fontSize: '17px',
        color: '#e2e8f0',
      })
      .setOrigin(0.5);

    const btnBg = this.add
      .rectangle(centerX, centerY + 42, 220, 48, 0x2563eb, 1)
      .setStrokeStyle(2, 0x93c5fd, 1)
      .setInteractive({ useHandCursor: true });

    const btnText = this.add
      .text(centerX, centerY + 42, 'Neu starten (R)', {
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    btnBg.on('pointerover', () => {
      btnBg.setFillStyle(0x1d4ed8, 1);
    });
    btnBg.on('pointerout', () => {
      btnBg.setFillStyle(0x2563eb, 1);
    });
    btnBg.on('pointerdown', () => {
      this.restartRun();
    });

    container.add([title, summary, btnBg, btnText]);
    this.gameOverOverlay = container;
  }

  restartRun() {
    this.physics.world.resume();
    this.scene.restart();
  }

  updateWaves(deltaMs) {
    this.survivalTimeMs += deltaMs;
    this.waveElapsedMs += deltaMs;

    if (this.waveElapsedMs >= BALANCE.enemies.waveDurationMs) {
      this.waveElapsedMs -= BALANCE.enemies.waveDurationMs;
      this.wave += 1;
      this.restartSpawnTimer();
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

    const children = this.enemies.getChildren();

    for (let i = 0; i < children.length; i += 1) {
      const enemy = children[i];
      if (!enemy.active || !enemy.body) continue;

      const speed = enemy.moveSpeed ?? BALANCE.enemies.variants.grunt.speed;
      const dx = this.player.x - enemy.x;
      const dy = this.player.y - enemy.y;
      const dir = new Phaser.Math.Vector2(dx, dy);

      if (dir.lengthSq() > 0) {
        dir.normalize().scale(speed);
      }

      enemy.body.setVelocity(dir.x, dir.y);
    }
  }

  updateHud() {
    if (!this.hudText || !this.player) return;

    const px = Math.round(this.player.x);
    const py = Math.round(this.player.y);
    const activeEnemies = this.enemies ? this.enemies.countActive(true) : 0;
    const sec = Math.floor(this.survivalTimeMs / 1000);

    this.hudText.setText(
      `M8 | HP: ${this.hp}/${this.maxHp} | Welle ${this.wave} (${sec}s) | Lv.${this.level} (${this.xp}/${this.xpToNextLevel} XP) | Gegner: ${activeEnemies} | Besiegt: ${this.defeatedCount} | Pos: (${px}, ${py})`
    );
  }

  update(_time, delta) {
    if (!this.player || !this.player.body) return;

    // Schneller Restart mit R im Game-Over-Zustand
    if (this.isGameOver) {
      if (this.restartKey && Phaser.Input.Keyboard.JustDown(this.restartKey)) {
        this.restartRun();
      }
      return;
    }

    // Während des Level-Up-Modals Bewegung und Gegner-Updates pausieren
    if (this.isLevelUpOpen) {
      this.player.body.setVelocity(0, 0);
      return;
    }

    this.updateWaves(delta);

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
      velocity.normalize().scale(this.playerSpeed);
    }

    this.player.body.setVelocity(velocity.x, velocity.y);

    // Blickrichtung des Spielers leicht an die Bewegung anpassen
    if (moveX !== 0 || moveY !== 0) {
      this.player.rotation = Math.atan2(moveY, moveX);
    }

    // Gegner verfolgen, Orbit-Klingen rotieren, Projektile prüfen & XP einsammeln
    this.updateEnemies();
    this.updateOrbitBlades(delta);
    this.updateProjectilesBounds();
    this.updateXpGems();
    this.updateHud();
  }
}
