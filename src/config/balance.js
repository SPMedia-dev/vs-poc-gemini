// Zentrale Balance-Werte für Meilensteine 6–8 (HP/Schaden, Wellen/Varianten, Game-Over & Restart)

export const BALANCE = {
  // Größe der Spielwelt (Arena) in Pixeln
  world: {
    width: 2400,
    height: 2400,
    gridSize: 80,
  },

  // Einstellungen für die Spielerfigur, Lebenspunkte & Kontaktschaden (M6 + M8)
  player: {
    speed: 260, // Bewegungstempo in Pixeln pro Sekunde
    radius: 18, // Visueller Radius / Kollisionsradius in Pixeln
    pickupRadius: 115, // Anziehungs-/Sammelradius für XP-Kristalle in Pixeln
    maxHp: 100, // Maximale Lebenspunkte des Spielers
    contactDamage: 12, // Kontaktschaden bei Gegnerberührung
    invulnDurationMs: 750, // Unverwundbarkeitsfenster nach Treffer in ms
    color: 0x4ea8de,
    strokeColor: 0xcaf0f8,
  },

  // Kameraverhalten (Wert zwischen 0 und 1: kleiner = sanfter/träger, 1 = sofort)
  camera: {
    lerpX: 0.12,
    lerpY: 0.12,
  },

  // Einstellungen für Gegner-Spawning, Wellen-Steigerung & Gegnervarianten (M2 + M7)
  enemies: {
    spawnIntervalMs: 1100, // Basis-Spawnintervall in Millisekunden
    minSpawnIntervalMs: 360, // Unteres Limit für spawnIntervalMs bei steigenden Wellen
    waveDurationMs: 25000, // Dauer einer Welle in Millisekunden (25s)
    spawnIntervalStepMs: 110, // Verkürzung des Spawnintervalls pro Welle
    maxEnemies: 140, // Sicherheitslimit für flüssige Performance im PoC
    spawnMargin: 80, // Extra-Abstand außerhalb des Kamerabildschirms in Pixeln
    variants: {
      grunt: {
        id: 'grunt',
        label: 'Schwarm-Gegner',
        speed: 135,
        radius: 15,
        hp: 30,
        xpValue: 10,
        color: 0xef4444,
        strokeColor: 0xfca5a5,
      },
      rusher: {
        id: 'rusher',
        label: 'Schnellläufer',
        speed: 215,
        radius: 12,
        hp: 20,
        xpValue: 15,
        color: 0xf97316,
        strokeColor: 0xfdba74,
      },
      brute: {
        id: 'brute',
        label: 'Koloss',
        speed: 92,
        radius: 23,
        hp: 75,
        xpValue: 25,
        color: 0xa855f7,
        strokeColor: 0xd8b4fe,
      },
    },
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

  // Einstellungen für XP-Kristalle, Magnet-Verhalten & Level-Up-Loop (M4–M6)
  xp: {
    gemValue: 10, // Standard-XP-Wert pro Kristall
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
      maxHpHeal: {
        id: 'maxHpHeal',
        label: '+25 Max-HP & Heilung',
        detail: '+25 Max-HP und +35 HP heilen',
        maxHpBonus: 25,
        healAmount: 35,
      },
    },
    gemColor: 0x34d399,
    gemStrokeColor: 0xa7f3d0,
  },
};
