// Zentrale Balance-Werte für Meilenstein 5 (Zweite Auto-Waffe / Aura / Mehrfachprojektile)

export const BALANCE = {
  // Größe der Spielwelt (Arena) in Pixeln
  world: {
    width: 2400,
    height: 2400,
    gridSize: 80,
  },

  // Einstellungen für die Spielerfigur
  player: {
    speed: 260, // Bewegungstempo in Pixeln pro Sekunde
    radius: 18, // Visueller Radius / Kollisionsradius in Pixeln
    pickupRadius: 115, // Anziehungs-/Sammelradius für XP-Kristalle in Pixeln
    color: 0x4ea8de,
    strokeColor: 0xcaf0f8,
  },

  // Kameraverhalten (Wert zwischen 0 und 1: kleiner = sanfter/träger, 1 = sofort)
  camera: {
    lerpX: 0.12,
    lerpY: 0.12,
  },

  // Einstellungen für Gegner-Spawning und Verfolgung (M2)
  enemies: {
    spawnIntervalMs: 1100, // Alle 1,1 Sekunden ein neuer Gegner
    spawnMargin: 80, // Extra-Abstand außerhalb des Kamerabildschirms in Pixeln
    maxEnemies: 120, // Sicherheitslimit für flüssige Performance im PoC
    speed: 135, // Verfolgungstempo in Pixeln pro Sekunde
    radius: 15, // Gegner-Radius in Pixeln
    hp: 30, // Lebenspunkte pro Gegner für Treffer/Besiegen durch Auto-Waffe
    color: 0xef4444,
    strokeColor: 0xfca5a5,
  },

  // Einstellungen für die automatische Projektilwaffe (M3)
  weapon: {
    fireIntervalMs: 650, // Feuertakt in Millisekunden
    range: 520, // Maximale Zielreichweite in Pixeln
    projectileSpeed: 640, // Projektilgeschwindigkeit in Pixeln pro Sekunde
    projectileRadius: 6, // Radius der Projektile in Pixeln
    projectileDamage: 15, // Schaden pro Treffer
    projectileLifeMs: 1400, // Lebensdauer eines Projektils in Millisekunden
    color: 0xfbbf24,
    strokeColor: 0xfef08a,
  },

  // Einstellungen für die zweite Auto-Waffe: Kreisschild / Orbit-Klingen (M5)
  orbitWeapon: {
    enabledByDefault: true, // Direkt aktiv im PoC zum Testen
    count: 2, // Anzahl rotierender Klingen um den Spieler
    orbitRadius: 68, // Abstand zum Spieler in Pixeln
    angularSpeedRadPerSec: 3.1, // Rotationsgeschwindigkeit in Radiant pro Sekunde
    bladeRadius: 9, // Radius einer Orbit-Klinge in Pixeln
    damage: 12, // Schaden pro Treffer
    hitCooldownMs: 450, // Treffer-Cooldown pro Gegner in Millisekunden
    color: 0x38bdf8,
    strokeColor: 0xe0f2fe,
  },

  // Einstellungen für XP-Kristalle, Magnet-Verhalten & Level-Up-Loop (M4 + M5)
  xp: {
    gemValue: 10, // XP-Wert pro Kristall
    gemRadius: 7, // Radius eines XP-Kristalls in Pixeln
    magnetSpeed: 420, // Anfluggeschwindigkeit zum Spieler in Pixeln pro Sekunde
    collectDistance: 22, // Distanz zum Spieler, ab der der Kristall eingesammelt wird
    baseXpToNextLevel: 30, // Benötigte XP für Level 2
    xpGrowthFactor: 1.35, // Skalierung der benötigten XP pro Level
    upgradeChoicesCount: 3, // Anzahl angezeigter Upgrade-Karten beim Level-Up
    upgrades: {
      fireRate: {
        id: 'fireRate',
        label: 'Schnelleres Feuern',
        detail: '-18% Feuertakt',
        intervalMultiplier: 0.82,
        minIntervalMs: 140,
      },
      damage: {
        id: 'damage',
        label: 'Mehr Schaden',
        detail: '+8 Schaden / Treffer',
        damageBonus: 8,
      },
      moveSpeed: {
        id: 'moveSpeed',
        label: 'Mehr Tempo',
        detail: '+12% Spielergeschwindigkeit',
        speedMultiplier: 1.12,
      },
      orbitBlade: {
        id: 'orbitBlade',
        label: '+1 Orbit-Klinge & Tempo',
        detail: '+1 Klinge, +15% Rotation, +4 DMG',
        extraBlades: 1,
        maxBlades: 6,
        rotationMultiplier: 1.15,
        damageBonus: 4,
      },
    },
    gemColor: 0x34d399,
    gemStrokeColor: 0xa7f3d0,
  },
};
