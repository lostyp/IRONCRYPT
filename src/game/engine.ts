import { audio } from './audio';
import { computePlayerStats, RARITY_COLORS, STAGES, TILE_SIZE, WEAPON_MAP, WEAPONS } from './data';
import { buildHubWorld, GeneratedFloor, generateDungeonFloor } from './dungeon';
import { getEntitySprite, getWeaponSprite } from './sprites';
import {
  BossHudInfo,
  EnemyEntity,
  EnemyType,
  FloatingText,
  GroundWeaponInspect,
  HazardZone,
  HudSnapshot,
  InteractPrompt,
  MetaProgress,
  MinimapRoom,
  Particle,
  PickupItem,
  Projectile,
  RoomDef,
  RunSummary,
  SlashArc,
  WeaponDef,
  WorldProp,
} from './types';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onOpenModal: (modal: 'upgrades' | 'armory') => void;
  onRunEnd: (summary: RunSummary) => void;
  onTogglePause: () => void;
  onMetaUpdate: (meta: MetaProgress) => void;
}

interface AfterImage {
  x: number;
  y: number;
  facing: number;
  life: number;
  maxLife: number;
}

interface LaserVisual {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
  width: number;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private meta: MetaProgress;

  private rafId: number = 0;
  private lastTime: number = 0;
  private hudTimer: number = 0;
  private paused: boolean = false;
  private mode: 'TITLE_MENU' | 'HUB' | 'PLAYING' = 'TITLE_MENU';

  // World
  private floor!: GeneratedFloor;
  private floorIndex: number = 0;
  private enemies: EnemyEntity[] = [];
  private projectiles: Projectile[] = [];
  private hazards: HazardZone[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private slashArcs: SlashArc[] = [];
  private afterImages: AfterImage[] = [];
  private lasers: LaserVisual[] = [];

  private nextEntityId = 1;
  private nextProjId = 1;
  private nextHazardId = 1;
  private nextPickupId = 10000;

  // Player
  private player = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 11,
    facing: 1,
    aimAngle: 0,
    hp: 6,
    maxHp: 6,
    shield: 5,
    maxShield: 5,
    shieldRegenTimer: 0,
    shieldRegenAcc: 0,
    energy: 200,
    maxEnergy: 200,
    fireCooldown: 0,
    dashCooldown: 0,
    dashMaxCooldown: 1.45,
    dashTimer: 0,
    dashDx: 0,
    dashDy: 0,
    iFrames: 0,
    hitFlash: 0,
    recoil: 0,
    animTime: 0,
    weapons: [] as WeaponDef[],
    activeWeaponIdx: 0,
  };

  // Pet companion cat
  private pet = {
    x: 0,
    y: 0,
    facing: 1,
    attackCd: 0,
    animTime: 0,
  };

  // Run stats
  private runCoins = 0;
  private runGems = 0;
  private runKills = 0;
  private runBossesSlain = 0;
  private runTime = 0;
  private runWeaponsUsed = new Set<string>();
  private runNewlyUnlocked: string[] = [];

  // Camera & Juice
  private camX = 0;
  private camY = 0;
  private shakeMag = 0;
  private hitstopTimer = 0;
  private worldTime = 0;
  private bannerText: string | null = null;
  private bannerSubtext: string | null = null;
  private bannerTimer = 0;

  // Input state
  private heldKeys = new Set<string>();
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private mouseDown = false;
  private zoom = 1.85;

  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseDown: (e: MouseEvent) => void;
  private boundMouseUp: (e: MouseEvent) => void;
  private boundWheel: (e: WheelEvent) => void;
  private boundBlur: () => void;
  private boundResize: () => void;

  constructor(canvas: HTMLCanvasElement, meta: MetaProgress, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.meta = meta;
    this.callbacks = callbacks;

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseUp = this.handleMouseUp.bind(this);
    this.boundWheel = this.handleWheel.bind(this);
    this.boundBlur = this.handleBlur.bind(this);
    this.boundResize = this.handleResize.bind(this);

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    this.canvas.addEventListener('mousemove', this.boundMouseMove);
    this.canvas.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    this.canvas.addEventListener('wheel', this.boundWheel, { passive: true });
    window.addEventListener('blur', this.boundBlur);
    window.addEventListener('resize', this.boundResize);

    this.handleResize();
    this.loadHub('TITLE_MENU');
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public destroy() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    this.canvas.removeEventListener('mousemove', this.boundMouseMove);
    this.canvas.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    this.canvas.removeEventListener('wheel', this.boundWheel);
    window.removeEventListener('blur', this.boundBlur);
    window.removeEventListener('resize', this.boundResize);
  }

  public updateMeta(meta: MetaProgress) {
    this.meta = meta;
    const stats = computePlayerStats(meta);
    const hpDiff = stats.maxHp - this.player.maxHp;
    const shDiff = stats.maxShield - this.player.maxShield;
    const enDiff = stats.maxEnergy - this.player.maxEnergy;
    this.player.maxHp = stats.maxHp;
    this.player.maxShield = stats.maxShield;
    this.player.maxEnergy = stats.maxEnergy;
    this.player.dashMaxCooldown = stats.dashCooldown;

    if (this.mode === 'HUB' || this.mode === 'TITLE_MENU') {
      this.player.hp = this.player.maxHp;
      this.player.shield = this.player.maxShield;
      this.player.energy = this.player.maxEnergy;
      const starter = WEAPON_MAP[meta.equippedStarter] || WEAPON_MAP.rusty_revolver;
      const secondary = starter.id === 'butchers_knife' ? WEAPON_MAP.rusty_revolver : WEAPON_MAP.butchers_knife;
      this.player.weapons = [starter, secondary];
      this.player.activeWeaponIdx = 0;
    } else {
      if (hpDiff > 0) this.player.hp += hpDiff;
      if (shDiff > 0) this.player.shield += shDiff;
      if (enDiff > 0) this.player.energy += enDiff;
    }
    this.emitHud();
  }

  public setPaused(p: boolean) {
    this.paused = p;
    if (p) {
      this.heldKeys.clear();
      this.mouseDown = false;
    }
  }

  public enterTitleMenu() {
    this.paused = false;
    this.loadHub('TITLE_MENU');
  }

  public enterHub() {
    this.paused = false;
    this.loadHub('HUB');
  }

  public startNewRun() {
    this.paused = false;
    this.mode = 'PLAYING';
    this.floorIndex = 0;
    this.runCoins = 0;
    this.runGems = 0;
    this.runKills = 0;
    this.runBossesSlain = 0;
    this.runTime = 0;
    this.runNewlyUnlocked = [];

    const stats = computePlayerStats(this.meta);
    const starter = WEAPON_MAP[this.meta.equippedStarter] || WEAPON_MAP.rusty_revolver;
    const secondary = starter.id === 'butchers_knife' ? WEAPON_MAP.rusty_revolver : WEAPON_MAP.butchers_knife;

    this.player.hp = stats.maxHp;
    this.player.maxHp = stats.maxHp;
    this.player.shield = stats.maxShield;
    this.player.maxShield = stats.maxShield;
    this.player.energy = stats.maxEnergy;
    this.player.maxEnergy = stats.maxEnergy;
    this.player.dashCooldown = 0;
    this.player.dashMaxCooldown = stats.dashCooldown;
    this.player.iFrames = 0;
    this.player.weapons = [starter, secondary];
    this.player.activeWeaponIdx = 0;

    this.runWeaponsUsed = new Set([starter.name]);

    const updatedMeta: MetaProgress = {
      ...this.meta,
      totalRuns: this.meta.totalRuns + 1,
    };
    this.meta = updatedMeta;
    this.callbacks.onMetaUpdate(updatedMeta);

    this.loadDungeonFloor(0);
  }

  public swapWeapon(index?: number) {
    if (this.player.weapons.length < 2) return;
    if (typeof index === 'number') {
      if (index >= 0 && index < this.player.weapons.length) {
        this.player.activeWeaponIdx = index;
      }
    } else {
      this.player.activeWeaponIdx = (this.player.activeWeaponIdx + 1) % this.player.weapons.length;
    }
    const w = this.player.weapons[this.player.activeWeaponIdx];
    this.runWeaponsUsed.add(w.name);
    this.emitHud();
  }

  public triggerInteract() {
    if (this.paused || this.mode === 'TITLE_MENU') return;
    this.handleInteract();
  }

  private loadHub(targetMode: 'TITLE_MENU' | 'HUB') {
    this.mode = targetMode;
    this.floor = buildHubWorld();
    this.clearDynamicEntities();

    const stats = computePlayerStats(this.meta);
    const starter = WEAPON_MAP[this.meta.equippedStarter] || WEAPON_MAP.rusty_revolver;
    const secondary = starter.id === 'butchers_knife' ? WEAPON_MAP.rusty_revolver : WEAPON_MAP.butchers_knife;

    this.player.x = this.floor.spawnX;
    this.player.y = this.floor.spawnY;
    this.player.hp = stats.maxHp;
    this.player.maxHp = stats.maxHp;
    this.player.shield = stats.maxShield;
    this.player.maxShield = stats.maxShield;
    this.player.energy = stats.maxEnergy;
    this.player.maxEnergy = stats.maxEnergy;
    this.player.dashMaxCooldown = stats.dashCooldown;
    this.player.weapons = [starter, secondary];
    this.player.activeWeaponIdx = 0;

    this.pet.x = this.player.x - 24;
    this.pet.y = this.player.y + 8;
    this.camX = this.player.x;
    this.camY = this.player.y;

    if (targetMode === 'HUB') {
      this.showBanner('SANCTUARY HUB', 'Forge upgrades or walk north to enter the crypt', 2.4);
    } else {
      this.bannerText = null;
      this.bannerSubtext = null;
    }
    this.emitHud();
  }

  private loadDungeonFloor(index: number) {
    this.floorIndex = index;
    this.floor = generateDungeonFloor(index, this.meta.unlockedWeapons);
    this.clearDynamicEntities();

    this.player.x = this.floor.spawnX;
    this.player.y = this.floor.spawnY;
    this.player.shield = this.player.maxShield;
    this.pet.x = this.player.x - 24;
    this.pet.y = this.player.y + 8;
    this.camX = this.player.x;
    this.camY = this.player.y;

    if (index > this.meta.bestFloorIndex) {
      const updated: MetaProgress = {
        ...this.meta,
        bestFloorIndex: index,
        bestFloor: this.floor.stageLabel,
      };
      this.meta = updated;
      this.callbacks.onMetaUpdate(updated);
    }

    this.showBanner(`FLOOR ${this.floor.stageLabel}`, this.floor.biome.name, 2.5);
    this.emitHud();
  }

  private clearDynamicEntities() {
    this.enemies = [];
    this.projectiles = [];
    this.hazards = [];
    this.particles = [];
    this.floatingTexts = [];
    this.slashArcs = [];
    this.afterImages = [];
    this.lasers = [];
  }

  private showBanner(title: string, subtitle: string, duration: number = 2.4) {
    this.bannerText = title;
    this.bannerSubtext = subtitle;
    this.bannerTimer = duration;
  }

  private handleResize() {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.zoom = w < 900 ? 1.5 : 1.85;
  }

  private handleBlur() {
    this.heldKeys.clear();
    this.mouseDown = false;
  }

  private handleKeyDown(e: KeyboardEvent) {
    const code = e.code;
    if (code === 'Escape') {
      if (this.mode === 'PLAYING' || this.mode === 'HUB') {
        this.callbacks.onTogglePause();
      }
      return;
    }

    if (this.paused || this.mode === 'TITLE_MENU') return;

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }

    if (!this.heldKeys.has(code)) {
      // Edge-triggered actions
      if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
        this.tryDash();
      } else if (code === 'KeyE') {
        this.handleInteract();
      } else if (code === 'KeyQ') {
        this.swapWeapon();
      } else if (code === 'Digit1') {
        this.swapWeapon(0);
      } else if (code === 'Digit2') {
        this.swapWeapon(1);
      }
    }
    this.heldKeys.add(code);
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.heldKeys.delete(e.code);
  }

  private handleMouseMove(e: MouseEvent) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
  }

  private handleMouseDown(e: MouseEvent) {
    if (e.button === 0 && !this.paused && this.mode !== 'TITLE_MENU') {
      this.mouseDown = true;
    }
  }

  private handleMouseUp(e: MouseEvent) {
    if (e.button === 0) {
      this.mouseDown = false;
    }
  }

  private handleWheel() {
    if (!this.paused && this.mode !== 'TITLE_MENU') {
      this.swapWeapon();
    }
  }

  private tryDash() {
    if (this.player.dashCooldown > 0 || this.player.dashTimer > 0) return;
    let dx = 0;
    let dy = 0;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) dy -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) dy += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) dx -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) dx += 1;

    if (dx === 0 && dy === 0) {
      dx = Math.cos(this.player.aimAngle);
      dy = Math.sin(this.player.aimAngle);
    } else {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    }

    this.player.dashDx = dx;
    this.player.dashDy = dy;
    this.player.dashTimer = 0.19;
    this.player.iFrames = Math.max(this.player.iFrames, 0.24);
    this.player.dashCooldown = this.player.dashMaxCooldown;
    audio.dash();
    this.spawnBurst(this.player.x, this.player.y + 8, '#38bdf8', 8, 90);
  }

  private handleInteract() {
    // 1. Check nearby interactable props
    const prop = this.findNearestInteractProp();
    if (prop && prop.interactAction) {
      if (prop.interactAction === 'upgrades') {
        this.callbacks.onOpenModal('upgrades');
        return;
      }
      if (prop.interactAction === 'armory') {
        this.callbacks.onOpenModal('armory');
        return;
      }
      if (prop.interactAction === 'enter_dungeon') {
        audio.roomClear();
        this.startNewRun();
        return;
      }
      if (prop.interactAction === 'open_chest' && !prop.opened) {
        prop.opened = true;
        prop.type = 'chest_open';
        prop.interactAction = undefined;
        prop.label = undefined;
        audio.pickupWeapon();
        this.spawnBurst(prop.x, prop.y, '#fbbf24', 18, 130);
        // Drop a weapon from unlocked or dungeon pool
        const pool = WEAPONS.filter(
          (w) =>
            w.id !== this.player.weapons[0]?.id &&
            w.id !== this.player.weapons[1]?.id &&
            (this.meta.unlockedWeapons.includes(w.id) || w.rarity !== 'legendary' || this.floorIndex >= 4)
        );
        const dropW = pool[Math.floor(Math.random() * pool.length)] || WEAPONS[2];
        this.floor.pickups.push({
          id: this.nextPickupId++,
          type: 'weapon',
          x: prop.x,
          y: prop.y + 24,
          vx: (Math.random() - 0.5) * 40,
          vy: 45,
          value: 1,
          weaponId: dropW.id,
          bobOffset: 0,
          life: 99999,
        });
        // Bonus coins & energy
        for (let i = 0; i < 4; i++) {
          this.spawnPickup('coin', prop.x, prop.y, 2);
        }
        return;
      }
      if (prop.interactAction === 'next_floor') {
        audio.roomClear();
        if (this.floorIndex + 1 >= STAGES.length) {
          this.finishRun(true);
        } else {
          this.loadDungeonFloor(this.floorIndex + 1);
        }
        return;
      }
    }

    // 2. Check nearby weapon / shop pickups
    const pickup = this.findNearestInteractPickup();
    if (!pickup) return;

    if (pickup.price && pickup.price > 0) {
      if (this.runCoins < pickup.price) {
        this.addFloatingText(this.player.x, this.player.y - 20, 'NEED COINS', '#f87171', 1);
        return;
      }
      this.runCoins -= pickup.price;
    }

    if (pickup.type === 'shop_heal') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + pickup.value);
      this.addFloatingText(this.player.x, this.player.y - 20, `+${pickup.value} HP`, '#4ade80', 1.1);
      audio.upgradeBuy();
      this.removePickup(pickup.id);
    } else if (pickup.type === 'shop_energy') {
      this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + pickup.value);
      this.addFloatingText(this.player.x, this.player.y - 20, `+${pickup.value} EN`, '#60a5fa', 1.1);
      audio.upgradeBuy();
      this.removePickup(pickup.id);
    } else if ((pickup.type === 'weapon' || pickup.type === 'shop_weapon') && pickup.weaponId) {
      const newWeapon = WEAPON_MAP[pickup.weaponId];
      if (!newWeapon) return;
      const oldWeapon = this.player.weapons[this.player.activeWeaponIdx];
      this.player.weapons[this.player.activeWeaponIdx] = newWeapon;
      this.runWeaponsUsed.add(newWeapon.name);
      audio.pickupWeapon();
      this.addFloatingText(this.player.x, this.player.y - 24, newWeapon.name, RARITY_COLORS[newWeapon.rarity], 1.1);
      this.removePickup(pickup.id);

      // Drop old weapon on the floor
      if (oldWeapon) {
        this.floor.pickups.push({
          id: this.nextPickupId++,
          type: 'weapon',
          x: pickup.x,
          y: pickup.y,
          vx: 0,
          vy: 0,
          value: 1,
          weaponId: oldWeapon.id,
          bobOffset: 0,
          life: 99999,
        });
      }
    }
    this.emitHud();
  }

  private removePickup(id: number) {
    this.floor.pickups = this.floor.pickups.filter((p) => p.id !== id);
  }

  private findNearestInteractProp(): WorldProp | null {
    let best: WorldProp | null = null;
    let bestDist = 56;
    for (const p of this.floor.props) {
      if (!p.interactAction) continue;
      const d = Math.hypot(p.x - this.player.x, p.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  private findNearestInteractPickup(): PickupItem | null {
    let best: PickupItem | null = null;
    let bestDist = 42;
    for (const p of this.floor.pickups) {
      if (p.type !== 'weapon' && p.type !== 'shop_weapon' && p.type !== 'shop_heal' && p.type !== 'shop_energy') {
        continue;
      }
      const d = Math.hypot(p.x - this.player.x, p.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  private loop = (now: number) => {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (!this.paused) {
      this.update(dt);
    }
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    this.worldTime += dt;

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerText = null;
        this.bannerSubtext = null;
      }
    }

    if (this.shakeMag > 0) {
      this.shakeMag = Math.max(0, this.shakeMag - dt * 28);
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.updateParticles(dt * 0.25);
      return;
    }

    if (this.mode === 'TITLE_MENU') {
      // Atmospheric gentle camera drift in the torchlit sanctuary
      this.player.animTime += dt * 2;
      this.pet.animTime += dt * 3;
      this.camX = this.floor.spawnX + Math.sin(this.worldTime * 0.35) * 38;
      this.camY = this.floor.spawnY - 46 + Math.cos(this.worldTime * 0.25) * 16;
      if (Math.random() < dt * 7) {
        this.particles.push({
          x: this.camX + (Math.random() - 0.5) * 420,
          y: this.camY + (Math.random() - 0.5) * 240,
          vx: (Math.random() - 0.5) * 12,
          vy: -14 - Math.random() * 14,
          size: 2,
          color: Math.random() < 0.6 ? '#fbbf24' : '#38bdf8',
          life: 1.8,
          maxLife: 1.8,
          fade: true,
        });
      }
      this.updateParticles(dt);
      return;
    }

    if (this.mode === 'PLAYING') {
      this.runTime += dt;
    }

    this.updatePlayer(dt);
    this.updatePet(dt);
    this.updateRoomTriggers();
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateHazards(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);

    // Smooth camera follow with subtle aim look-ahead
    const viewW = this.canvas.clientWidth / this.zoom;
    const viewH = this.canvas.clientHeight / this.zoom;
    const worldMouseX = this.camX - viewW / 2 + this.mouseScreenX / this.zoom;
    const worldMouseY = this.camY - viewH / 2 + this.mouseScreenY / this.zoom;
    const lookX = Math.max(-36, Math.min(36, (worldMouseX - this.player.x) * 0.14));
    const lookY = Math.max(-28, Math.min(28, (worldMouseY - this.player.y) * 0.14));
    const targetCamX = this.player.x + lookX;
    const targetCamY = this.player.y + lookY;
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 8);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 8);

    // Update props hitFlash
    for (const p of this.floor.props) {
      if (p.hitFlash > 0) p.hitFlash -= dt;
    }

    // Throttled HUD sync (~15Hz)
    this.hudTimer += dt;
    if (this.hudTimer >= 0.065) {
      this.hudTimer = 0;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number) {
    const stats = computePlayerStats(this.meta);

    if (this.player.fireCooldown > 0) this.player.fireCooldown -= dt;
    if (this.player.dashCooldown > 0) this.player.dashCooldown = Math.max(0, this.player.dashCooldown - dt);
    if (this.player.iFrames > 0) this.player.iFrames -= dt;
    if (this.player.hitFlash > 0) this.player.hitFlash -= dt;
    if (this.player.recoil > 0) this.player.recoil = Math.max(0, this.player.recoil - dt * 24);

    // Shield regen
    if (this.player.shield < this.player.maxShield) {
      this.player.shieldRegenTimer += dt;
      if (this.player.shieldRegenTimer >= stats.shieldRegenDelay) {
        this.player.shieldRegenAcc += dt * stats.shieldRegenRate;
        if (this.player.shieldRegenAcc >= 1) {
          this.player.shieldRegenAcc -= 1;
          this.player.shield = Math.min(this.player.maxShield, this.player.shield + 1);
          this.spawnBurst(this.player.x, this.player.y, '#94a3b8', 5, 45);
        }
      }
    }

    // Aim angle from mouse
    const viewW = this.canvas.clientWidth / this.zoom;
    const viewH = this.canvas.clientHeight / this.zoom;
    const worldMouseX = this.camX - viewW / 2 + this.mouseScreenX / this.zoom;
    const worldMouseY = this.camY - viewH / 2 + this.mouseScreenY / this.zoom;
    this.player.aimAngle = Math.atan2(worldMouseY - this.player.y, worldMouseX - this.player.x);
    this.player.facing = Math.cos(this.player.aimAngle) >= 0 ? 1 : -1;

    // Movement
    let vx = 0;
    let vy = 0;
    if (this.player.dashTimer > 0) {
      this.player.dashTimer -= dt;
      const dashSpeed = stats.moveSpeed * 2.75;
      vx = this.player.dashDx * dashSpeed;
      vy = this.player.dashDy * dashSpeed;
      if (Math.random() < 0.75) {
        this.afterImages.push({
          x: this.player.x,
          y: this.player.y,
          facing: this.player.facing,
          life: 0.16,
          maxLife: 0.16,
        });
      }
    } else {
      let ix = 0;
      let iy = 0;
      if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) iy -= 1;
      if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) iy += 1;
      if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) ix -= 1;
      if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) ix += 1;
      if (ix !== 0 || iy !== 0) {
        const len = Math.hypot(ix, iy);
        vx = (ix / len) * stats.moveSpeed;
        vy = (iy / len) * stats.moveSpeed;
        this.player.animTime += dt * 9;
      } else {
        this.player.animTime += dt * 2.5;
      }
    }

    this.moveWithCollision(this.player, vx * dt, vy * dt);

    // Hub northern portal walk-in trigger
    if (this.mode === 'HUB') {
      const gate = this.floor.props.find((p) => p.type === 'portal_hub');
      if (gate && Math.hypot(this.player.x - gate.x, this.player.y - (gate.y + 12)) < 22) {
        audio.roomClear();
        this.startNewRun();
        return;
      }
    }

    // Firing
    if (this.mouseDown && this.player.fireCooldown <= 0) {
      this.fireActiveWeapon();
    }
  }

  private fireActiveWeapon() {
    const weapon = this.player.weapons[this.player.activeWeaponIdx];
    if (!weapon) return;
    const stats = computePlayerStats(this.meta);

    if (weapon.energyCost > 0 && this.player.energy < weapon.energyCost) {
      this.player.fireCooldown = 0.28;
      this.addFloatingText(this.player.x, this.player.y - 22, 'LOW ENERGY', '#60a5fa', 0.9);
      return;
    }

    this.player.energy = Math.max(0, this.player.energy - weapon.energyCost);
    this.player.fireCooldown = 1 / weapon.fireRate;
    this.player.recoil = 5;

    const critRoll = Math.random() * 100 < weapon.critChance + stats.critBonus;
    const dmg = Math.max(1, Math.round(weapon.damage * stats.damageMult * (critRoll ? 1.85 : 1)));
    const muzzleX = this.player.x + Math.cos(this.player.aimAngle) * 16;
    const muzzleY = this.player.y + Math.sin(this.player.aimAngle) * 16;

    audio.shoot(weapon.kind);

    if (weapon.kind === 'melee') {
      const range = weapon.meleeRange || 54;
      this.slashArcs.push({
        x: this.player.x,
        y: this.player.y,
        angle: this.player.aimAngle,
        radius: range,
        life: 0.14,
        maxLife: 0.14,
        color: weapon.color,
      });

      // Destroy enemy bullets in slash arc!
      let deflected = false;
      this.projectiles = this.projectiles.filter((p) => {
        if (p.fromPlayer) return true;
        const dx = p.x - this.player.x;
        const dy = p.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= range + 8) {
          const angDiff = Math.abs(this.angleDiff(Math.atan2(dy, dx), this.player.aimAngle));
          if (angDiff <= 1.25) {
            this.spawnBurst(p.x, p.y, '#e2e8f0', 4, 80);
            deflected = true;
            return false;
          }
        }
        return true;
      });
      if (deflected) audio.deflect();

      // Hit enemies in melee cone
      for (const e of this.enemies) {
        if (e.state === 'spawning') continue;
        const dx = e.x - this.player.x;
        const dy = e.y - this.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= range + e.radius) {
          const angDiff = Math.abs(this.angleDiff(Math.atan2(dy, dx), this.player.aimAngle));
          if (angDiff <= 1.2) {
            this.damageEnemy(e, dmg, critRoll, Math.cos(this.player.aimAngle) * 160, Math.sin(this.player.aimAngle) * 160);
          }
        }
      }
      // Hit crates/barrels
      for (const prop of [...this.floor.props]) {
        if (!prop.destructible) continue;
        const dist = Math.hypot(prop.x - this.player.x, prop.y - this.player.y);
        if (dist <= range + 12) {
          this.damageProp(prop, dmg);
        }
      }
      return;
    }

    if (weapon.kind === 'laser') {
      // Raycast instant beam
      const maxLen = 460;
      const step = 6;
      const cos = Math.cos(this.player.aimAngle);
      const sin = Math.sin(this.player.aimAngle);
      let endX = muzzleX;
      let endY = muzzleY;
      const hitEnemyIds = new Set<number>();

      for (let d = 0; d < maxLen; d += step) {
        const px = muzzleX + cos * d;
        const py = muzzleY + sin * d;
        if (this.isSolidTileAt(px, py)) {
          endX = px;
          endY = py;
          break;
        }
        endX = px;
        endY = py;

        for (const e of this.enemies) {
          if (e.state === 'spawning' || hitEnemyIds.has(e.id)) continue;
          if (Math.hypot(e.x - px, e.y - py) <= e.radius + 7) {
            hitEnemyIds.add(e.id);
            this.damageEnemy(e, dmg, critRoll, cos * 80, sin * 80);
          }
        }
        for (const prop of [...this.floor.props]) {
          if (prop.destructible && Math.abs(prop.x - px) < prop.w / 2 + 4 && Math.abs(prop.y - py) < prop.h / 2 + 4) {
            this.damageProp(prop, dmg);
          }
        }
      }

      this.lasers.push({
        x1: muzzleX,
        y1: muzzleY,
        x2: endX,
        y2: endY,
        color: weapon.color,
        life: 0.16,
        maxLife: 0.16,
        width: 7,
      });
      this.spawnBurst(endX, endY, weapon.color, 10, 120);
      this.shakeMag = Math.max(this.shakeMag, 4.5);
      return;
    }

    // Standard projectiles (bullet, spread, poison, cryo, rocket, homing)
    const count = weapon.projectiles;
    const spreadRad = (weapon.spread * Math.PI) / 180;
    for (let i = 0; i < count; i++) {
      let angleOffset = 0;
      if (count > 1 && weapon.kind === 'spread') {
        angleOffset = -spreadRad / 2 + (spreadRad / (count - 1)) * i + (Math.random() - 0.5) * 0.05;
      } else if (count === 2) {
        angleOffset = (i === 0 ? -0.06 : 0.06) + (Math.random() - 0.5) * 0.04;
      } else if (count > 1) {
        angleOffset = -spreadRad / 2 + (spreadRad / (count - 1)) * i;
      } else {
        angleOffset = (Math.random() - 0.5) * spreadRad;
      }

      const ang = this.player.aimAngle + angleOffset;
      this.projectiles.push({
        id: this.nextProjId++,
        fromPlayer: true,
        kind: weapon.kind,
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(ang) * weapon.projectileSpeed,
        vy: Math.sin(ang) * weapon.projectileSpeed,
        radius: weapon.kind === 'rocket' ? 6 : weapon.kind === 'homing' ? 5 : 4,
        damage: dmg,
        crit: critRoll,
        color: weapon.color,
        coreColor: weapon.accentColor,
        life: weapon.kind === 'spread' ? 0.55 : 1.35,
        maxLife: 1.35,
        pierceLeft: weapon.pierce || 0,
        blastRadius: weapon.blastRadius || 0,
        homing: weapon.kind === 'homing',
        hitIds: new Set<number>(),
      });
    }

    // Muzzle sparks
    this.spawnBurst(muzzleX, muzzleY, weapon.accentColor, 3, 70);
    if (weapon.kind === 'spread' || weapon.kind === 'rocket') {
      this.shakeMag = Math.max(this.shakeMag, 3.8);
    } else {
      this.shakeMag = Math.max(this.shakeMag, 1.2);
    }
  }

  private updatePet(dt: number) {
    this.pet.animTime += dt * 6;
    if (this.pet.attackCd > 0) this.pet.attackCd -= dt;

    // Follow player or chase close enemy
    let targetX = this.player.x - this.player.facing * 24;
    let targetY = this.player.y + 10;
    let targetEnemy: EnemyEntity | null = null;

    if (this.mode === 'PLAYING' && this.enemies.length > 0) {
      let minDist = 110;
      for (const e of this.enemies) {
        if (e.state === 'spawning') continue;
        const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
        if (d < minDist) {
          minDist = d;
          targetEnemy = e;
        }
      }
      if (targetEnemy) {
        targetX = targetEnemy.x;
        targetY = targetEnemy.y;
      }
    }

    const dx = targetX - this.pet.x;
    const dy = targetY - this.pet.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 14) {
      const spd = targetEnemy ? 145 : 135;
      this.pet.x += (dx / dist) * spd * dt;
      this.pet.y += (dy / dist) * spd * dt;
      this.pet.facing = dx >= 0 ? 1 : -1;
    }

    if (targetEnemy && dist < targetEnemy.radius + 14 && this.pet.attackCd <= 0) {
      this.pet.attackCd = 1.1;
      this.damageEnemy(targetEnemy, 4, false, 0, 0);
      this.spawnBurst(targetEnemy.x, targetEnemy.y, '#38bdf8', 4, 60);
    }
  }

  private updateRoomTriggers() {
    if (this.mode !== 'PLAYING') return;

    const currentRoom = this.getRoomContaining(this.player.x, this.player.y);
    if (!currentRoom) return;

    if (!currentRoom.visited) {
      currentRoom.visited = true;
      currentRoom.discovered = true;
      for (const cid of currentRoom.connections) {
        const adj = this.floor.rooms.find((r) => r.id === cid);
        if (adj) adj.discovered = true;
      }
    }

    // Trigger combat when stepping fully inside an uncleared room
    if (!currentRoom.cleared && !currentRoom.active) {
      const margin = TILE_SIZE * 0.9;
      const minX = currentRoom.tx * TILE_SIZE + margin;
      const maxX = (currentRoom.tx + currentRoom.tw) * TILE_SIZE - margin;
      const minY = currentRoom.ty * TILE_SIZE + margin;
      const maxY = (currentRoom.ty + currentRoom.th) * TILE_SIZE - margin;

      if (this.player.x > minX && this.player.x < maxX && this.player.y > minY && this.player.y < maxY) {
        currentRoom.active = true;
        currentRoom.wave = 1;
        audio.doorLock();
        if (currentRoom.type === 'boss') {
          audio.bossIntro();
          this.showBanner(this.floor.bossName || 'BOSS', this.floor.bossSubtitle || 'Defeat the guardian', 2.8);
          this.spawnBoss(currentRoom);
        } else {
          this.spawnRoomWave(currentRoom);
        }
        this.emitHud();
      }
    }

    // Check active room completion
    for (const room of this.floor.rooms) {
      if (!room.active) continue;
      const aliveInRoom = this.enemies.some((e) => e.roomId === room.id);
      if (!aliveInRoom) {
        if (room.wave < room.maxWaves) {
          room.wave++;
          this.spawnRoomWave(room);
        } else {
          room.active = false;
          room.cleared = true;
          audio.roomClear();
          this.onRoomCleared(room);
          this.emitHud();
        }
      }
    }
  }

  private spawnRoomWave(room: RoomDef) {
    const baseCount = 3 + Math.floor(this.floorIndex * 0.65) + (room.wave - 1);
    const count = Math.min(7, baseCount);

    const biomePools: Record<string, EnemyType[]> = {
      catacombs: ['goblin_grunt', 'goblin_sniper', 'bone_knight', 'slime_bomber'],
      frost: ['frost_mage', 'goblin_sniper', 'bone_knight', 'cursed_turret'],
      citadel: ['flame_imp', 'citadel_heavy', 'cursed_turret', 'slime_bomber', 'bone_knight'],
    };
    const pool = biomePools[this.floor.biome.id] || biomePools.catacombs;

    for (let i = 0; i < count; i++) {
      const type = pool[Math.floor(Math.random() * pool.length)];
      const pos = this.findSafeSpawnInRoom(room);
      this.createEnemy(type, pos.x, pos.y, room.id);
    }
  }

  private spawnBoss(room: RoomDef) {
    const cx = (room.tx + room.tw / 2) * TILE_SIZE;
    const cy = (room.ty + room.th / 2) * TILE_SIZE;
    const bossType = this.floor.bossType || 'boss_warden';
    this.createEnemy(bossType, cx, cy, room.id);
  }

  private findSafeSpawnInRoom(room: RoomDef): { x: number; y: number } {
    for (let attempt = 0; attempt < 25; attempt++) {
      const x = (room.tx + 1.5 + Math.random() * (room.tw - 3)) * TILE_SIZE;
      const y = (room.ty + 1.5 + Math.random() * (room.th - 3)) * TILE_SIZE;
      if (Math.hypot(x - this.player.x, y - this.player.y) < 95) continue;
      if (this.collidesWithSolidProp(x, y, 14)) continue;
      return { x, y };
    }
    return {
      x: (room.tx + room.tw / 2) * TILE_SIZE,
      y: (room.ty + room.th / 2) * TILE_SIZE,
    };
  }

  private createEnemy(type: EnemyType, x: number, y: number, roomId: number): EnemyEntity {
    const scale = 1 + this.floorIndex * 0.14;
    const configs: Record<EnemyType, { name: string; hp: number; speed: number; radius: number; isBoss: boolean }> = {
      goblin_grunt: { name: 'Goblin Grunt', hp: 24, speed: 88, radius: 11, isBoss: false },
      goblin_sniper: { name: 'Goblin Marksman', hp: 22, speed: 62, radius: 11, isBoss: false },
      bone_knight: { name: 'Bone Knight', hp: 38, speed: 94, radius: 12, isBoss: false },
      flame_imp: { name: 'Flame Imp', hp: 30, speed: 78, radius: 11, isBoss: false },
      frost_mage: { name: 'Frost Mage', hp: 34, speed: 66, radius: 11, isBoss: false },
      cursed_turret: { name: 'Cursed Turret', hp: 46, speed: 0, radius: 13, isBoss: false },
      slime_bomber: { name: 'Slime Bomber', hp: 28, speed: 84, radius: 12, isBoss: false },
      citadel_heavy: { name: 'Citadel Heavy', hp: 62, speed: 56, radius: 14, isBoss: false },
      boss_warden: { name: 'THE IRON WARDEN', hp: 360, speed: 68, radius: 24, isBoss: true },
      boss_archlich: { name: 'CRYO ARCHLICH', hp: 480, speed: 74, radius: 24, isBoss: true },
      boss_overlord: { name: 'CRIMSON OVERLORD', hp: 620, speed: 82, radius: 25, isBoss: true },
    };

    const cfg = configs[type];
    const maxHp = cfg.isBoss ? cfg.hp : Math.round(cfg.hp * scale);

    const enemy: EnemyEntity = {
      id: this.nextEntityId++,
      type,
      isBoss: cfg.isBoss,
      name: cfg.name,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: cfg.radius,
      hp: maxHp,
      maxHp,
      speed: cfg.speed,
      facing: 1,
      state: 'spawning',
      stateTimer: cfg.isBoss ? 1.0 : 0.65,
      attackCooldown: 0.9 + Math.random() * 0.7,
      patternIndex: 0,
      aimAngle: 0,
      targetX: x,
      targetY: y,
      hitFlash: 0,
      slowTimer: 0,
      poisonTimer: 0,
      poisonTick: 0,
      animTime: Math.random() * 10,
      roomId,
      enraged: false,
    };

    this.enemies.push(enemy);
    this.spawnBurst(x, y, '#c084fc', 8, 70);
    return enemy;
  }

  private onRoomCleared(room: RoomDef) {
    const cx = (room.tx + room.tw / 2) * TILE_SIZE;
    const cy = (room.ty + room.th / 2) * TILE_SIZE;

    if (room.type === 'portal' || room.type === 'boss') {
      // Spawn floor exit portal!
      this.floor.props.push({
        id: this.nextEntityId++ + 50000,
        type: 'portal_exit',
        x: cx,
        y: cy - 16,
        w: 44,
        h: 44,
        hp: 9999,
        maxHp: 9999,
        solid: false,
        destructible: false,
        hitFlash: 0,
        label: this.floorIndex + 1 >= STAGES.length ? 'CLAIM VICTORY' : 'DESCEND PORTAL',
        interactAction: 'next_floor',
        roomId: room.id,
      });

      if (room.type === 'boss') {
        // Bonus reward chest beside portal
        this.floor.props.push({
          id: this.nextEntityId++ + 60000,
          type: 'chest',
          x: cx,
          y: cy + 54,
          w: 32,
          h: 24,
          hp: 9999,
          maxHp: 9999,
          solid: true,
          destructible: false,
          hitFlash: 0,
          label: 'BOSS CHEST',
          interactAction: 'open_chest',
          roomId: room.id,
          opened: false,
        });
      }
    } else if (room.type === 'combat') {
      // Chance to drop bonus reward chest or heart
      if (Math.random() < 0.35) {
        this.spawnPickup('heart', cx, cy, 2);
      } else {
        this.spawnPickup('energy', cx, cy, 35);
      }
    }
  }

  private updateEnemies(dt: number) {
    for (const e of [...this.enemies]) {
      e.animTime += dt * 6;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.slowTimer > 0) e.slowTimer -= dt;

      // Poison DoT
      if (e.poisonTimer > 0) {
        e.poisonTimer -= dt;
        e.poisonTick -= dt;
        if (e.poisonTick <= 0) {
          e.poisonTick = 0.45;
          this.damageEnemy(e, 4, false, 0, 0, true);
          this.spawnBurst(e.x, e.y, '#4ade80', 3, 40);
          if (e.hp <= 0) continue;
        }
      }

      if (e.state === 'spawning') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'chase';
        }
        continue;
      }

      const dx = this.player.x - e.x;
      const dy = this.player.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const angleToPlayer = Math.atan2(dy, dx);
      e.facing = dx >= 0 ? 1 : -1;

      const speedMult = e.slowTimer > 0 ? 0.52 : 1;

      if (e.isBoss) {
        this.updateBossAI(e, dt, dist, angleToPlayer, speedMult);
        continue;
      }

      // Standard enemy behaviors
      e.attackCooldown -= dt;

      if (e.state === 'windup') {
        e.stateTimer -= dt;
        if (e.type === 'goblin_sniper') {
          // Track gently during first half of windup, lock during final 0.25s
          if (e.stateTimer > 0.25) {
            e.aimAngle = angleToPlayer;
          }
        }
        if (e.stateTimer <= 0) {
          this.executeEnemyAttack(e, angleToPlayer);
          e.state = 'chase';
        }
        continue;
      }

      if (e.state === 'charge') {
        e.stateTimer -= dt;
        this.moveWithCollision(e, Math.cos(e.aimAngle) * e.speed * 2.5 * speedMult * dt, Math.sin(e.aimAngle) * e.speed * 2.5 * speedMult * dt);
        if (dist < e.radius + this.player.radius + 4) {
          this.damagePlayer(1);
        }
        if (e.stateTimer <= 0) {
          e.state = 'chase';
        }
        continue;
      }

      // Movement towards/around player
      if (e.speed > 0) {
        let moveDirX = dx / dist;
        let moveDirY = dy / dist;
        if ((e.type === 'goblin_sniper' || e.type === 'frost_mage' || e.type === 'flame_imp') && dist < 130) {
          // Strafe / keep distance
          moveDirX = -dy / dist;
          moveDirY = dx / dist;
        }
        this.moveWithCollision(e, moveDirX * e.speed * speedMult * dt, moveDirY * e.speed * speedMult * dt);
      }

      // Contact damage for melee/slime
      if ((e.type === 'goblin_grunt' || e.type === 'bone_knight' || e.type === 'slime_bomber') && dist < e.radius + this.player.radius + 2) {
        if (e.type === 'slime_bomber') {
          this.triggerExplosion(e.x, e.y, 62, 2, false);
          e.hp = 0;
          this.killEnemy(e);
          continue;
        } else {
          this.damagePlayer(1);
        }
      }

      // Trigger attack
      if (e.attackCooldown <= 0) {
        e.aimAngle = angleToPlayer;
        if (e.type === 'goblin_sniper') {
          e.state = 'windup';
          e.stateTimer = 0.72;
          e.attackCooldown = 2.3;
        } else if (e.type === 'bone_knight' && dist < 170) {
          e.state = 'windup';
          e.stateTimer = 0.35;
          e.attackCooldown = 2.1;
        } else if (e.type !== 'slime_bomber') {
          e.state = 'windup';
          e.stateTimer = 0.32;
          e.attackCooldown = e.type === 'cursed_turret' ? 1.55 : e.type === 'citadel_heavy' ? 1.9 : 1.8 + Math.random() * 0.6;
        }
      }
    }
  }

  private executeEnemyAttack(e: EnemyEntity, angleToPlayer: number) {
    if (e.type === 'goblin_grunt') {
      this.spawnEnemyBullet(e.x, e.y, angleToPlayer, 210, 1, '#f97316', 4);
    } else if (e.type === 'goblin_sniper') {
      this.spawnEnemyBullet(e.x, e.y, e.aimAngle, 390, 2, '#ef4444', 5);
    } else if (e.type === 'bone_knight') {
      e.state = 'charge';
      e.stateTimer = 0.35;
      e.aimAngle = angleToPlayer;
    } else if (e.type === 'flame_imp') {
      for (let i = -1; i <= 1; i++) {
        this.spawnEnemyBullet(e.x, e.y, angleToPlayer + i * 0.24, 215, 1, '#f97316', 5);
      }
    } else if (e.type === 'frost_mage') {
      const count = 8;
      const offset = Math.random() * Math.PI;
      for (let i = 0; i < count; i++) {
        this.spawnEnemyBullet(e.x, e.y, offset + (i * Math.PI * 2) / count, 185, 1, '#38bdf8', 4);
      }
    } else if (e.type === 'cursed_turret') {
      e.patternIndex++;
      const offset = e.patternIndex * 0.38;
      for (let i = 0; i < 4; i++) {
        this.spawnEnemyBullet(e.x, e.y, offset + (i * Math.PI) / 2, 180, 1, '#c084fc', 5);
      }
    } else if (e.type === 'citadel_heavy') {
      for (let i = -2; i <= 2; i++) {
        this.spawnEnemyBullet(e.x, e.y, angleToPlayer + i * 0.14, 240, 1, '#ef4444', 5);
      }
    }
  }

  private updateBossAI(boss: EnemyEntity, dt: number, dist: number, angleToPlayer: number, speedMult: number) {
    // Check Enrage Phase 2 at 50% HP
    if (!boss.bossPhase2Triggered && boss.hp <= boss.maxHp * 0.5) {
      boss.bossPhase2Triggered = true;
      boss.enraged = true;
      this.hitstopTimer = 0.065;
      this.shakeMag = 9;
      audio.bossIntro();
      this.addFloatingText(boss.x, boss.y - 38, 'ENRAGED!', '#ef4444', 1.4);
      this.spawnBurst(boss.x, boss.y, '#ef4444', 28, 180);
    }

    const phaseMult = boss.enraged ? 1.3 : 1;

    if (boss.state === 'charge') {
      boss.stateTimer -= dt;
      const spd = boss.speed * 3.5 * phaseMult * speedMult;
      this.moveWithCollision(boss, Math.cos(boss.aimAngle) * spd * dt, Math.sin(boss.aimAngle) * spd * dt);
      if (Math.random() < 0.6) {
        this.spawnBurst(boss.x, boss.y + 12, '#f59e0b', 2, 50);
      }
      if (dist < boss.radius + this.player.radius + 4) {
        this.damagePlayer(2);
      }
      if (boss.stateTimer <= 0) {
        boss.state = 'chase';
        this.shakeMag = Math.max(this.shakeMag, 5);
        // Shockwave ring on stop
        for (let i = 0; i < 10; i++) {
          this.spawnEnemyBullet(boss.x, boss.y, (i * Math.PI * 2) / 10, 190, 1, '#f59e0b', 5);
        }
      }
      return;
    }

    if (boss.state === 'windup') {
      boss.stateTimer -= dt;
      if (boss.stateTimer <= 0) {
        this.executeBossPattern(boss, angleToPlayer);
      }
      return;
    }

    // Move smoothly toward ideal distance
    if (dist > 90) {
      this.moveWithCollision(
        boss,
        Math.cos(angleToPlayer) * boss.speed * speedMult * dt,
        Math.sin(angleToPlayer) * boss.speed * speedMult * dt
      );
    }

    boss.attackCooldown -= dt * phaseMult;
    if (boss.attackCooldown <= 0) {
      boss.aimAngle = angleToPlayer;
      boss.state = 'windup';
      boss.stateTimer = boss.enraged ? 0.42 : 0.56;
      boss.attackCooldown = boss.enraged ? 1.45 : 1.95;
    }
  }

  private executeBossPattern(boss: EnemyEntity, angleToPlayer: number) {
    boss.patternIndex = (boss.patternIndex + 1) % 3;
    const room = this.floor.rooms.find((r) => r.id === boss.roomId);

    if (boss.type === 'boss_warden') {
      if (boss.patternIndex === 0) {
        // 12-way radial cannon ring (double ring if enraged)
        const n = boss.enraged ? 16 : 12;
        for (let i = 0; i < n; i++) {
          this.spawnEnemyBullet(boss.x, boss.y, (i * Math.PI * 2) / n, 200, 1, '#f59e0b', 6);
        }
        boss.state = 'chase';
      } else if (boss.patternIndex === 1) {
        // Seismic bull-charge across arena
        boss.aimAngle = angleToPlayer;
        boss.state = 'charge';
        boss.stateTimer = 0.58;
      } else {
        // Aimed heavy 5-shot spread + summon grunts if enraged
        for (let i = -2; i <= 2; i++) {
          this.spawnEnemyBullet(boss.x, boss.y, angleToPlayer + i * 0.2, 265, 1, '#ef4444', 6);
        }
        if (boss.enraged && this.enemies.length < 4 && room) {
          const p = this.findSafeSpawnInRoom(room);
          this.createEnemy('goblin_grunt', p.x, p.y, room.id);
        }
        boss.state = 'chase';
      }
    } else if (boss.type === 'boss_archlich') {
      if (boss.patternIndex === 0) {
        // Rotating ice needle spiral
        const arms = boss.enraged ? 14 : 10;
        const base = this.worldTime * 1.7;
        for (let i = 0; i < arms; i++) {
          this.spawnEnemyBullet(boss.x, boss.y, base + (i * Math.PI * 2) / arms, 210, 1, '#38bdf8', 5);
          if (boss.enraged) {
            this.spawnEnemyBullet(boss.x, boss.y, base + 0.16 + (i * Math.PI * 2) / arms, 165, 1, '#bae6fd', 4);
          }
        }
        boss.state = 'chase';
      } else if (boss.patternIndex === 1 && room) {
        // Teleport to another quadrant + spawn telegraphed Frost Nova at player
        this.spawnBurst(boss.x, boss.y, '#38bdf8', 16, 120);
        const pos = this.findSafeSpawnInRoom(room);
        boss.x = pos.x;
        boss.y = pos.y;
        this.spawnBurst(boss.x, boss.y, '#e0f2fe', 16, 120);
        this.hazards.push({
          id: this.nextHazardId++,
          kind: 'frost_nova',
          x: this.player.x,
          y: this.player.y,
          radius: 56,
          timer: 0.95,
          maxTimer: 0.95,
          damage: 2,
          tickTimer: 0,
          fromPlayer: false,
        });
        boss.state = 'chase';
      } else {
        // Aimed frost fan
        const fan = boss.enraged ? 7 : 5;
        const half = Math.floor(fan / 2);
        for (let i = -half; i <= half; i++) {
          this.spawnEnemyBullet(boss.x, boss.y, angleToPlayer + i * 0.18, 250, 1, '#38bdf8', 5);
        }
        boss.state = 'chase';
      }
    } else {
      // CRIMSON OVERLORD
      if (boss.patternIndex === 0) {
        // Hellfire meteor telegraphs around player
        const count = boss.enraged ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const ox = i === 0 ? 0 : (Math.random() - 0.5) * 140;
          const oy = i === 0 ? 0 : (Math.random() - 0.5) * 140;
          this.hazards.push({
            id: this.nextHazardId++,
            kind: 'meteor_telegraph',
            x: this.player.x + ox,
            y: this.player.y + oy,
            radius: 48,
            timer: 0.9,
            maxTimer: 0.9,
            damage: 2,
            tickTimer: 0,
            fromPlayer: false,
          });
        }
        boss.state = 'chase';
      } else if (boss.patternIndex === 1) {
        // Chrysanthemum crimson bullet-hell burst
        const rays = boss.enraged ? 18 : 14;
        for (let i = 0; i < rays; i++) {
          const ang = (i * Math.PI * 2) / rays + this.worldTime;
          this.spawnEnemyBullet(boss.x, boss.y, ang, 215, 1, '#f43f5e', 6);
          if (i % 2 === 0) {
            this.spawnEnemyBullet(boss.x, boss.y, ang + 0.1, 155, 1, '#fb923c', 5);
          }
        }
        boss.state = 'chase';
      } else {
        // Shadow charge + twin flame fan
        for (let i = -3; i <= 3; i++) {
          this.spawnEnemyBullet(boss.x, boss.y, angleToPlayer + i * 0.16, 260, 1, '#f97316', 5);
        }
        boss.aimAngle = angleToPlayer;
        boss.state = 'charge';
        boss.stateTimer = 0.42;
      }
    }
  }

  private spawnEnemyBullet(x: number, y: number, angle: number, speed: number, damage: number, color: string, radius: number) {
    this.projectiles.push({
      id: this.nextProjId++,
      fromPlayer: false,
      kind: 'enemy_orb',
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      damage,
      crit: false,
      color,
      coreColor: '#ffffff',
      life: 3.2,
      maxLife: 3.2,
      pierceLeft: 0,
      blastRadius: 0,
      hitIds: new Set<number>(),
    });
  }

  private updateProjectiles(dt: number) {
    const alive: Projectile[] = [];

    for (const p of this.projectiles) {
      p.life -= dt;
      if (p.life <= 0) continue;

      // Homing steering for Sunbreaker Staff
      if (p.homing && p.fromPlayer && this.enemies.length > 0) {
        let nearest: EnemyEntity | null = null;
        let minD = 260;
        for (const e of this.enemies) {
          if (e.state === 'spawning') continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d < minD) {
            minD = d;
            nearest = e;
          }
        }
        if (nearest) {
          const desired = Math.atan2(nearest.y - p.y, nearest.x - p.x);
          const current = Math.atan2(p.vy, p.vx);
          const diff = this.angleDiff(desired, current);
          const speed = Math.hypot(p.vx, p.vy);
          const newAng = current + Math.max(-dt * 6.5, Math.min(dt * 6.5, diff));
          p.vx = Math.cos(newAng) * speed;
          p.vy = Math.sin(newAng) * speed;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Trail sparks for rockets/homing
      if ((p.kind === 'rocket' || p.kind === 'homing') && Math.random() < 0.65) {
        this.particles.push({
          x: p.x,
          y: p.y,
          vx: (Math.random() - 0.5) * 20,
          vy: (Math.random() - 0.5) * 20,
          size: 3,
          color: p.color,
          life: 0.22,
          maxLife: 0.22,
          fade: true,
        });
      }

      // Wall collision
      if (this.isSolidTileAt(p.x, p.y)) {
        if (p.blastRadius > 0) {
          this.triggerExplosion(p.x, p.y, p.blastRadius, p.damage, p.fromPlayer);
        } else {
          this.spawnBurst(p.x, p.y, p.color, 4, 70);
        }
        continue;
      }

      // Solid prop collision
      let hitProp = false;
      for (const prop of [...this.floor.props]) {
        if (!prop.solid) continue;
        if (Math.abs(p.x - prop.x) < prop.w / 2 + p.radius * 0.5 && Math.abs(p.y - prop.y) < prop.h / 2 + p.radius * 0.5) {
          hitProp = true;
          if (prop.destructible) {
            this.damageProp(prop, p.damage);
          }
          if (p.blastRadius > 0) {
            this.triggerExplosion(p.x, p.y, p.blastRadius, p.damage, p.fromPlayer);
          } else {
            this.spawnBurst(p.x, p.y, p.color, 4, 75);
          }
          break;
        }
      }
      if (hitProp) continue;

      // Entity collisions
      if (p.fromPlayer) {
        let consumed = false;
        for (const e of [...this.enemies]) {
          if (e.state === 'spawning' || p.hitIds.has(e.id)) continue;
          if (Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + p.radius) {
            p.hitIds.add(e.id);
            if (p.blastRadius > 0) {
              this.triggerExplosion(p.x, p.y, p.blastRadius, p.damage, true);
              consumed = true;
              break;
            } else {
              this.damageEnemy(e, p.damage, p.crit, p.vx * 0.14, p.vy * 0.14);
              if (p.kind === 'cryo') {
                e.slowTimer = 2.6;
              } else if (p.kind === 'poison') {
                e.poisonTimer = 3.2;
                e.poisonTick = 0.45;
              }
              if (p.pierceLeft > 0) {
                p.pierceLeft--;
              } else {
                consumed = true;
                break;
              }
            }
          }
        }
        if (consumed) continue;
      } else {
        // Enemy projectile hitting player
        if (Math.hypot(this.player.x - p.x, this.player.y - p.y) <= this.player.radius + p.radius - 2) {
          this.damagePlayer(p.damage);
          this.spawnBurst(p.x, p.y, p.color, 5, 80);
          continue;
        }
      }

      alive.push(p);
    }

    this.projectiles = alive;
  }

  private updateHazards(dt: number) {
    const alive: HazardZone[] = [];
    for (const h of this.hazards) {
      h.timer -= dt;

      if (h.kind === 'poison') {
        h.tickTimer -= dt;
        if (h.tickTimer <= 0) {
          h.tickTimer = 0.45;
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x - h.x, e.y - h.y) <= h.radius + e.radius) {
              this.damageEnemy(e, h.damage, false, 0, 0, true);
            }
          }
          if (Math.hypot(this.player.x - h.x, this.player.y - h.y) <= h.radius) {
            this.damagePlayer(1);
          }
        }
        if (h.timer > 0) alive.push(h);
      } else if (h.kind === 'meteor_telegraph' || h.kind === 'frost_nova') {
        if (h.timer <= 0) {
          // Detonate telegraph!
          const color = h.kind === 'frost_nova' ? '#38bdf8' : '#f97316';
          this.spawnBurst(h.x, h.y, color, 20, 160);
          audio.explosion();
          this.shakeMag = Math.max(this.shakeMag, 5.5);
          if (Math.hypot(this.player.x - h.x, this.player.y - h.y) <= h.radius) {
            this.damagePlayer(h.damage);
          }
        } else {
          alive.push(h);
        }
      }
    }
    this.hazards = alive;
  }

  private triggerExplosion(x: number, y: number, radius: number, damage: number, fromPlayer: boolean) {
    audio.explosion();
    this.shakeMag = Math.max(this.shakeMag, 7.5);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
    this.spawnBurst(x, y, '#f97316', 18, 175);
    this.spawnBurst(x, y, '#fef08a', 12, 115);

    for (const e of [...this.enemies]) {
      if (e.state === 'spawning') continue;
      if (Math.hypot(e.x - x, e.y - y) <= radius + e.radius) {
        this.damageEnemy(e, fromPlayer ? damage : Math.max(12, damage * 10), false, 0, 0);
      }
    }
    for (const prop of [...this.floor.props]) {
      if (prop.destructible && Math.hypot(prop.x - x, prop.y - y) <= radius) {
        this.damageProp(prop, 30);
      }
    }
    if (!fromPlayer && Math.hypot(this.player.x - x, this.player.y - y) <= radius) {
      this.damagePlayer(2);
    }
  }

  private damageProp(prop: WorldProp, dmg: number) {
    prop.hp -= dmg;
    prop.hitFlash = 0.1;
    if (prop.hp > 0) return;

    this.floor.props = this.floor.props.filter((p) => p.id !== prop.id);
    if (prop.type === 'barrel_red') {
      this.triggerExplosion(prop.x, prop.y, 76, 36, true);
    } else if (prop.type === 'barrel_green') {
      audio.crateBreak();
      this.spawnBurst(prop.x, prop.y, '#4ade80', 16, 120);
      this.hazards.push({
        id: this.nextHazardId++,
        kind: 'poison',
        x: prop.x,
        y: prop.y,
        radius: 52,
        timer: 5.5,
        maxTimer: 5.5,
        damage: 5,
        tickTimer: 0.1,
        fromPlayer: true,
      });
    } else {
      audio.crateBreak();
      this.spawnBurst(prop.x, prop.y, '#b8824f', 10, 100);
      const roll = Math.random();
      if (roll < 0.35) this.spawnPickup('coin', prop.x, prop.y, 2);
      else if (roll < 0.65) this.spawnPickup('energy', prop.x, prop.y, 22);
      else if (roll < 0.76) this.spawnPickup('heart', prop.x, prop.y, 1);
    }
  }

  private damageEnemy(e: EnemyEntity, damage: number, crit: boolean, kx: number, ky: number, silent: boolean = false) {
    e.hp -= damage;
    e.hitFlash = 0.11;
    if (!e.isBoss && (kx !== 0 || ky !== 0)) {
      this.moveWithCollision(e, kx * 0.05, ky * 0.05);
    }
    if (!silent) {
      audio.hitEnemy(crit);
    }
    this.addFloatingText(
      e.x + (Math.random() - 0.5) * 14,
      e.y - e.radius - 4,
      crit ? `${damage}!` : `${damage}`,
      crit ? '#facc15' : '#f8fafc',
      crit ? 1.2 : 0.95
    );
    this.spawnBurst(e.x, e.y, crit ? '#facc15' : '#ef4444', crit ? 8 : 4, 95);
    if (crit) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);
    }
    if (e.hp <= 0) {
      this.killEnemy(e);
    }
  }

  private killEnemy(e: EnemyEntity) {
    if (!this.enemies.some((en) => en.id === e.id)) return;
    this.enemies = this.enemies.filter((en) => en.id !== e.id);
    this.runKills++;
    audio.enemyDie();
    this.spawnBurst(e.x, e.y, e.isBoss ? '#fbbf24' : '#f87171', e.isBoss ? 36 : 14, e.isBoss ? 200 : 120);

    const stats = computePlayerStats(this.meta);

    if (e.isBoss) {
      this.runBossesSlain++;
      this.hitstopTimer = 0.075;
      this.shakeMag = 11;
      audio.explosion();
      // Fountain of coins and Soul Gems
      for (let i = 0; i < 12; i++) {
        this.spawnPickup('coin', e.x, e.y, Math.round(3 * stats.dropMult));
      }
      for (let i = 0; i < 10; i++) {
        this.spawnPickup('gem', e.x, e.y, Math.round(6 * stats.dropMult));
      }
      this.spawnPickup('heart', e.x - 16, e.y, 2);
      this.spawnPickup('energy', e.x + 16, e.y, 60);

      // Unlock signature boss weapon permanently!
      const bossWeaponUnlockMap: Record<string, string> = {
        boss_warden: 'frost_lance',
        boss_archlich: 'arc_railgun',
        boss_overlord: 'sunbreaker_staff',
      };
      const unlockedId = bossWeaponUnlockMap[e.type];
      const bossesSet = new Set(this.meta.bossesDefeated);
      bossesSet.add(e.name);
      const weaponSet = new Set(this.meta.unlockedWeapons);
      if (unlockedId && !weaponSet.has(unlockedId)) {
        weaponSet.add(unlockedId);
        const wDef = WEAPON_MAP[unlockedId];
        if (wDef) {
          this.runNewlyUnlocked.push(wDef.name);
          this.showBanner('WEAPON UNLOCKED', `${wDef.name} added to Armory`, 3.0);
        }
      }
      const updatedMeta: MetaProgress = {
        ...this.meta,
        bossesDefeated: Array.from(bossesSet),
        unlockedWeapons: Array.from(weaponSet),
      };
      this.meta = updatedMeta;
      this.callbacks.onMetaUpdate(updatedMeta);
    } else {
      // Standard drops
      const coinVal = Math.max(1, Math.round((1 + Math.floor(Math.random() * 3)) * stats.dropMult));
      this.spawnPickup('coin', e.x, e.y, coinVal);
      if (Math.random() < 0.72) {
        this.spawnPickup('energy', e.x, e.y, Math.round(16 * stats.energyPickupBonus));
      }
      if (Math.random() < 0.28) {
        this.spawnPickup('gem', e.x, e.y, Math.max(1, Math.round(3 * stats.dropMult)));
      }
    }
  }

  private damagePlayer(amount: number) {
    if (this.player.iFrames > 0 || this.mode !== 'PLAYING') return;

    this.player.iFrames = 0.65;
    this.player.hitFlash = 0.22;
    this.player.shieldRegenTimer = 0;
    this.player.shieldRegenAcc = 0;
    this.shakeMag = Math.max(this.shakeMag, 6);

    if (this.player.shield > 0) {
      const absorbed = Math.min(this.player.shield, amount);
      this.player.shield -= absorbed;
      const rem = amount - absorbed;
      if (rem > 0) {
        this.player.hp = Math.max(0, this.player.hp - rem);
      }
      audio.playerHit(rem === 0);
      this.addFloatingText(this.player.x, this.player.y - 20, `-${amount}`, rem > 0 ? '#ef4444' : '#cbd5e1', 1.1);
    } else {
      this.player.hp = Math.max(0, this.player.hp - amount);
      audio.playerHit(false);
      this.addFloatingText(this.player.x, this.player.y - 20, `-${amount}`, '#ef4444', 1.2);
    }

    this.spawnBurst(this.player.x, this.player.y, '#ef4444', 10, 110);
    this.emitHud();

    if (this.player.hp <= 0) {
      this.finishRun(false);
    }
  }

  private finishRun(victory: boolean) {
    this.paused = true;
    const bonusGems = victory ? 120 : 15 + this.floorIndex * 12 + this.runBossesSlain * 25;
    const totalAddedGems = this.runGems + bonusGems;

    const updatedMeta: MetaProgress = {
      ...this.meta,
      soulGems: this.meta.soulGems + totalAddedGems,
      totalKills: this.meta.totalKills + this.runKills,
    };
    this.meta = updatedMeta;
    this.callbacks.onMetaUpdate(updatedMeta);

    this.callbacks.onRunEnd({
      victory,
      floorLabel: this.floor.stageLabel,
      kills: this.runKills,
      bossesSlain: this.runBossesSlain,
      coinsEarned: this.runCoins,
      gemsEarned: this.runGems,
      bonusGems,
      timeSeconds: Math.round(this.runTime),
      weaponsUsed: Array.from(this.runWeaponsUsed),
      newlyUnlockedWeapons: [...this.runNewlyUnlocked],
    });
  }

  private spawnPickup(type: 'coin' | 'gem' | 'energy' | 'heart', x: number, y: number, value: number) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 45 + Math.random() * 55;
    this.floor.pickups.push({
      id: this.nextPickupId++,
      type,
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      value,
      bobOffset: Math.random() * 6,
      life: 60,
    });
  }

  private updatePickups(dt: number) {
    const remaining: PickupItem[] = [];
    for (const p of this.floor.pickups) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.05, dt);
      p.vy *= Math.pow(0.05, dt);

      const isAutoPickup = p.type === 'coin' || p.type === 'gem' || p.type === 'energy' || p.type === 'heart';
      if (isAutoPickup) {
        const dx = this.player.x - p.x;
        const dy = this.player.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 85 && dist > 1) {
          const pull = 280 * (1 - dist / 100);
          p.x += (dx / dist) * pull * dt;
          p.y += (dy / dist) * pull * dt;
        }
        if (dist < 16) {
          if (p.type === 'coin') {
            this.runCoins += p.value;
            audio.pickupCoin();
          } else if (p.type === 'gem') {
            this.runGems += p.value;
            audio.pickupGem();
            this.addFloatingText(this.player.x, this.player.y - 22, `+${p.value} GEM`, '#38bdf8', 0.9);
          } else if (p.type === 'energy') {
            this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + p.value);
            audio.pickupCoin();
          } else if (p.type === 'heart') {
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + p.value);
            audio.pickupGem();
            this.addFloatingText(this.player.x, this.player.y - 22, `+${p.value} HP`, '#4ade80', 1);
          }
          continue;
        }
      }
      remaining.push(p);
    }
    this.floor.pickups = remaining;
  }

  private updateParticles(dt: number) {
    this.particles = this.particles.filter((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.15, dt);
      p.vy *= Math.pow(0.15, dt);
      return p.life > 0;
    });

    this.floatingTexts = this.floatingTexts.filter((t) => {
      t.life -= dt;
      t.y += t.vy * dt;
      return t.life > 0;
    });

    this.slashArcs = this.slashArcs.filter((s) => {
      s.life -= dt;
      return s.life > 0;
    });

    this.afterImages = this.afterImages.filter((a) => {
      a.life -= dt;
      return a.life > 0;
    });

    this.lasers = this.lasers.filter((l) => {
      l.life -= dt;
      return l.life > 0;
    });
  }

  private spawnBurst(x: number, y: number, color: string, count: number, speed: number) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * speed;
      const maxLife = 0.22 + Math.random() * 0.28;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: Math.random() < 0.5 ? 3 : 2,
        color,
        life: maxLife,
        maxLife,
        fade: true,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string, scale: number = 1) {
    this.floatingTexts.push({
      x,
      y,
      vy: -34,
      text,
      color,
      life: 0.72,
      maxLife: 0.72,
      scale,
    });
  }

  private moveWithCollision(ent: { x: number; y: number; radius: number }, dx: number, dy: number) {
    const nx = ent.x + dx;
    if (!this.collidesAt(nx, ent.y, ent.radius)) {
      ent.x = nx;
    }
    const ny = ent.y + dy;
    if (!this.collidesAt(ent.x, ny, ent.radius)) {
      ent.y = ny;
    }
  }

  private collidesAt(x: number, y: number, r: number): boolean {
    const pts = [
      [x - r, y - r],
      [x + r, y - r],
      [x - r, y + r],
      [x + r, y + r],
    ];
    for (const [px, py] of pts) {
      if (this.isSolidTileAt(px, py)) return true;
    }
    if (this.collidesWithLockedDoor(x, y, r)) return true;
    if (this.collidesWithSolidProp(x, y, r)) return true;
    return false;
  }

  private isSolidTileAt(x: number, y: number): boolean {
    const tx = Math.floor(x / TILE_SIZE);
    const ty = Math.floor(y / TILE_SIZE);
    if (ty < 0 || ty >= this.floor.height || tx < 0 || tx >= this.floor.width) return true;
    const t = this.floor.tiles[ty][tx];
    return t === 0 || t === 2;
  }

  private collidesWithLockedDoor(x: number, y: number, r: number): boolean {
    for (const room of this.floor.rooms) {
      if (!room.active) continue;
      for (const door of room.doors) {
        const hw = door.horizontal ? 48 : 8;
        const hh = door.horizontal ? 8 : 48;
        if (Math.abs(x - door.x) < hw + r && Math.abs(y - door.y) < hh + r) {
          return true;
        }
      }
    }
    return false;
  }

  private collidesWithSolidProp(x: number, y: number, r: number): boolean {
    for (const p of this.floor.props) {
      if (!p.solid) continue;
      if (Math.abs(x - p.x) < p.w / 2 + r - 3 && Math.abs(y - p.y) < p.h / 2 + r - 3) {
        return true;
      }
    }
    return false;
  }

  private getRoomContaining(x: number, y: number): RoomDef | null {
    const tx = x / TILE_SIZE;
    const ty = y / TILE_SIZE;
    for (const r of this.floor.rooms) {
      if (tx >= r.tx && tx <= r.tx + r.tw && ty >= r.ty && ty <= r.ty + r.th) {
        return r;
      }
    }
    return null;
  }

  private angleDiff(a: number, b: number): number {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  // ==================== RENDERING ====================
  private render() {
    const ctx = this.ctx;
    const cw = this.canvas.clientWidth;
    const ch = this.canvas.clientHeight;
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#111217';
    ctx.fillRect(0, 0, cw, ch);

    ctx.save();
    const shakeX = this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const shakeY = this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;

    ctx.translate(Math.round(cw / 2 + shakeX), Math.round(ch / 2 + shakeY));
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-Math.round(this.camX), -Math.round(this.camY));

    this.renderTiles(ctx, cw, ch);
    this.renderHazards(ctx);
    this.renderDoors(ctx);
    this.renderProps(ctx);
    this.renderPickups(ctx);
    this.renderAfterImages(ctx);
    this.renderPet(ctx);
    this.renderEnemies(ctx);
    this.renderPlayer(ctx);
    this.renderSlashArcs(ctx);
    this.renderLasers(ctx);
    this.renderProjectiles(ctx);
    this.renderTorchesAndLighting(ctx);
    this.renderParticles(ctx);
    this.renderFloatingTexts(ctx);

    ctx.restore();

    // Custom pixel crosshair when active
    if (this.mode !== 'TITLE_MENU' && !this.paused) {
      this.renderCrosshair(ctx);
    }
  }

  private renderTiles(ctx: CanvasRenderingContext2D, cw: number, ch: number) {
    const viewW = cw / this.zoom;
    const viewH = ch / this.zoom;
    const minTx = Math.max(0, Math.floor((this.camX - viewW / 2) / TILE_SIZE) - 1);
    const maxTx = Math.min(this.floor.width - 1, Math.ceil((this.camX + viewW / 2) / TILE_SIZE) + 1);
    const minTy = Math.max(0, Math.floor((this.camY - viewH / 2) / TILE_SIZE) - 1);
    const maxTy = Math.min(this.floor.height - 1, Math.ceil((this.camY + viewH / 2) / TILE_SIZE) + 1);

    const b = this.floor.biome;

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        const t = this.floor.tiles[ty][tx];
        if (t === 0) continue;
        const px = tx * TILE_SIZE;
        const py = ty * TILE_SIZE;

        if (t === 1) {
          // Dungeon stone floor tile with subtle pixel brick variation
          const hash = (tx * 37 + ty * 17) & 7;
          ctx.fillStyle = (tx + ty) % 2 === 0 ? b.floorA : b.floorB;
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = b.floorCrack;
          ctx.fillRect(px, py + TILE_SIZE - 2, TILE_SIZE, 2);
          ctx.fillRect(px + TILE_SIZE - 2, py, 2, TILE_SIZE);
          if (hash === 0) {
            ctx.fillRect(px + 6, py + 10, 6, 2);
            ctx.fillRect(px + 10, py + 12, 2, 4);
          } else if (hash === 3) {
            ctx.fillRect(px + 18, py + 20, 4, 2);
          }
        } else if (t === 3) {
          // Sanctuary Hub warm wooden floorboards (inspired by Image 2!)
          ctx.fillStyle = (tx + ty) % 2 === 0 ? '#5c4129' : '#533923';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#3f2b19';
          ctx.fillRect(px, py + 15, TILE_SIZE, 2);
          ctx.fillRect(px, py + 30, TILE_SIZE, 2);
          ctx.fillRect(px + ((ty % 2) * 16), py, 2, 16);
          ctx.fillRect(px + (((ty + 1) % 2) * 16), py + 16, 2, 16);
        } else if (t === 2) {
          // Beveled pixel dungeon wall
          ctx.fillStyle = b.wallFace;
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = b.wallTop;
          ctx.fillRect(px, py, TILE_SIZE, 18);
          ctx.fillStyle = b.wallBorder;
          ctx.fillRect(px, py, TILE_SIZE, 2);
          ctx.fillRect(px, py + 18, TILE_SIZE, 2);
          ctx.fillRect(px + TILE_SIZE - 2, py, 2, TILE_SIZE);
        }
      }
    }

    // Sanctuary Hub carpet ornament
    if (this.floor.isHub) {
      const rx = 10 * TILE_SIZE;
      const ry = 8 * TILE_SIZE;
      const rw = 6 * TILE_SIZE;
      const rh = 4 * TILE_SIZE;
      ctx.fillStyle = '#243052';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = '#65a30d';
      ctx.lineWidth = 3;
      ctx.strokeRect(rx + 4, ry + 4, rw - 8, rh - 8);
    }
  }

  private renderDoors(ctx: CanvasRenderingContext2D) {
    for (const room of this.floor.rooms) {
      for (const door of room.doors) {
        if (room.active) {
          // Locked iron dungeon bars
          ctx.fillStyle = '#18181b';
          if (door.horizontal) {
            ctx.fillRect(door.x - 48, door.y - 6, 96, 12);
            ctx.fillStyle = '#b45309';
            for (let bx = -42; bx <= 42; bx += 12) {
              ctx.fillRect(door.x + bx, door.y - 6, 6, 12);
            }
          } else {
            ctx.fillRect(door.x - 6, door.y - 48, 12, 96);
            ctx.fillStyle = '#b45309';
            for (let by = -42; by <= 42; by += 12) {
              ctx.fillRect(door.x - 6, door.y + by, 12, 6);
            }
          }
        } else {
          // Subtle golden threshold strip
          ctx.fillStyle = 'rgba(180, 140, 72, 0.35)';
          if (door.horizontal) {
            ctx.fillRect(door.x - 44, door.y - 3, 88, 6);
          } else {
            ctx.fillRect(door.x - 3, door.y - 44, 6, 88);
          }
        }
      }
    }
  }

  private renderProps(ctx: CanvasRenderingContext2D) {
    const sorted = [...this.floor.props].sort((a, b) => a.y - b.y);
    for (const p of sorted) {
      if (p.type === 'portal_hub') {
        // Glowing blue dungeon entry gate (matching Image 2!)
        const pulse = 0.75 + Math.sin(this.worldTime * 4) * 0.25;
        ctx.fillStyle = '#141720';
        ctx.fillRect(p.x - 34, p.y - 22, 68, 42);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x - 30, p.y - 18, 60, 34);
        ctx.fillStyle = `rgba(56, 189, 248, ${0.18 * pulse})`;
        ctx.fillRect(p.x - 28, p.y - 16, 56, 30);
        // Runic eyes
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(p.x - 14, p.y - 4, 6, 8);
        ctx.fillRect(p.x + 8, p.y - 4, 6, 8);
        ctx.fillRect(p.x - 3, p.y - 1, 6, 2);
      } else if (p.type === 'portal_exit') {
        const spin = this.worldTime * 3;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.beginPath();
        ctx.arc(0, 0, 24 + Math.sin(spin) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 18, spin, spin + Math.PI * 1.4);
        ctx.stroke();
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 10, -spin * 1.4, -spin * 1.4 + Math.PI * 1.3);
        ctx.stroke();
        ctx.restore();
      } else if (p.type === 'pillar') {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(p.x - 15, p.y - 10, 30, 28);
        ctx.fillStyle = this.floor.biome.wallFace;
        ctx.fillRect(p.x - 15, p.y - 18, 30, 32);
        ctx.fillStyle = this.floor.biome.wallTop;
        ctx.fillRect(p.x - 15, p.y - 20, 30, 16);
        ctx.strokeStyle = '#101116';
        ctx.lineWidth = 2;
        ctx.strokeRect(p.x - 15, p.y - 20, 30, 34);
      } else {
        // Sprite-based props
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + p.h / 2 - 2, p.w * 0.45, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        const spr = getEntitySprite(p.type);
        ctx.drawImage(spr.canvas, Math.round(p.x - spr.w / 2), Math.round(p.y - spr.h / 2));

        if (p.hitFlash > 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.fillRect(p.x - spr.w / 2, p.y - spr.h / 2, spr.w, spr.h);
        }
      }

      // Floating hub label above interactive stations
      if (p.label && (this.mode === 'HUB' || p.type === 'portal_exit' || p.type === 'chest')) {
        const dist = Math.hypot(p.x - this.player.x, p.y - this.player.y);
        if (this.mode === 'HUB' || dist < 90) {
          ctx.font = 'bold 8px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#0d0e13';
          ctx.fillText(p.label, p.x + 1, p.y - p.h / 2 - 9);
          ctx.fillStyle = dist < 56 ? '#fde047' : '#e2e8f0';
          ctx.fillText(p.label, p.x, p.y - p.h / 2 - 10);
        }
      }
    }
  }

  private renderPickups(ctx: CanvasRenderingContext2D) {
    for (const p of this.floor.pickups) {
      const bob = Math.sin(this.worldTime * 4.5 + p.bobOffset) * 2.5;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 8, 8, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      if ((p.type === 'weapon' || p.type === 'shop_weapon') && p.weaponId) {
        const w = WEAPON_MAP[p.weaponId];
        if (w) {
          // Subtle rarity glow ring
          ctx.fillStyle = `${RARITY_COLORS[w.rarity]}33`;
          ctx.beginPath();
          ctx.arc(p.x, p.y + bob, 14, 0, Math.PI * 2);
          ctx.fill();
          const spr = getWeaponSprite(w.id);
          ctx.drawImage(spr.canvas, Math.round(p.x - spr.w / 2), Math.round(p.y - spr.h / 2 + bob));

          // Floating weapon name + white downward arrow when close (just like Image 1!)
          if (Math.hypot(p.x - this.player.x, p.y - this.player.y) < 48) {
            ctx.font = 'bold 8px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#0d0e13';
            ctx.fillText(w.name, p.x + 1, p.y - 22);
            ctx.fillStyle = RARITY_COLORS[w.rarity];
            ctx.fillText(w.name, p.x, p.y - 23);

            // Crisp white pointer triangle
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(p.x - 5, p.y - 17);
            ctx.lineTo(p.x + 5, p.y - 17);
            ctx.lineTo(p.x, p.y - 11);
            ctx.closePath();
            ctx.fill();
          }
        }
      } else {
        const sprKey =
          p.type === 'coin'
            ? 'coin'
            : p.type === 'gem'
              ? 'gem'
              : p.type === 'heart' || p.type === 'shop_heal'
                ? 'heart'
                : 'energy';
        const spr = getEntitySprite(sprKey);
        ctx.drawImage(spr.canvas, Math.round(p.x - spr.w / 2), Math.round(p.y - spr.h / 2 + bob));
      }

      // Merchant price tag
      if (p.price && p.price > 0) {
        ctx.font = 'bold 8px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0d0e13';
        ctx.fillText(`${p.price}G`, p.x + 1, p.y + 21);
        ctx.fillStyle = this.runCoins >= p.price ? '#facc15' : '#f87171';
        ctx.fillText(`${p.price}G`, p.x, p.y + 20);
      }
    }
  }

  private renderHazards(ctx: CanvasRenderingContext2D) {
    for (const h of this.hazards) {
      if (h.kind === 'poison') {
        ctx.fillStyle = 'rgba(34, 197, 94, 0.35)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(134, 239, 172, 0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (h.kind === 'meteor_telegraph' || h.kind === 'frost_nova') {
        const prog = 1 - h.timer / h.maxTimer;
        const col = h.kind === 'frost_nova' ? '56, 189, 248' : '239, 68, 68';
        ctx.fillStyle = `rgba(${col}, ${0.14 + prog * 0.22})`;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(${col}, 0.9)`;
        ctx.lineWidth = 2;
        ctx.stroke();
        // Expanding inner impact ring
        ctx.beginPath();
        ctx.arc(h.x, h.y, Math.max(2, h.radius * prog), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  private renderAfterImages(ctx: CanvasRenderingContext2D) {
    const spr = getEntitySprite('knight_walk');
    for (const a of this.afterImages) {
      ctx.save();
      ctx.globalAlpha = (a.life / a.maxLife) * 0.45;
      ctx.translate(Math.round(a.x), Math.round(a.y));
      ctx.scale(a.facing, 1);
      ctx.drawImage(spr.canvas, -spr.w / 2, -spr.h / 2);
      ctx.restore();
    }
  }

  private renderPet(ctx: CanvasRenderingContext2D) {
    const bob = Math.abs(Math.sin(this.pet.animTime)) * 2.5;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(this.pet.x, this.pet.y + 8, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const spr = getEntitySprite('pet_cat');
    ctx.save();
    ctx.translate(Math.round(this.pet.x), Math.round(this.pet.y - bob));
    ctx.scale(this.pet.facing, 1);
    ctx.drawImage(spr.canvas, -spr.w / 2, -spr.h / 2);
    ctx.restore();
  }

  private renderPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    const bob = Math.abs(Math.sin(p.animTime)) * 2.2;

    // Ground aura ring under Knight feet (homage to Image 1!)
    ctx.save();
    ctx.strokeStyle = p.dashCooldown <= 0 ? '#4ade80' : '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 12, 13, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 12, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Blink on iFrames
    if (p.iFrames > 0 && Math.floor(this.worldTime * 22) % 2 === 0 && p.dashTimer <= 0) {
      return;
    }

    const spr = getEntitySprite(Math.sin(p.animTime) > 0 ? 'knight_walk' : 'knight_idle');
    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y - bob));
    ctx.scale(p.facing, 1);
    ctx.drawImage(spr.canvas, -spr.w / 2, -spr.h / 2);
    ctx.restore();

    // Active held weapon sprite rotating toward cursor
    const activeW = p.weapons[p.activeWeaponIdx];
    if (activeW) {
      const wSpr = getWeaponSprite(activeW.id);
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y + 2 - bob));
      ctx.rotate(p.aimAngle);
      if (Math.cos(p.aimAngle) < 0) {
        ctx.scale(1, -1);
      }
      ctx.drawImage(wSpr.canvas, 4 - p.recoil, -wSpr.h / 2);
      ctx.restore();
    }
  }

  private renderEnemies(ctx: CanvasRenderingContext2D) {
    const sorted = [...this.enemies].sort((a, b) => a.y - b.y);
    for (const e of sorted) {
      if (e.state === 'spawning') {
        // Purple spawn summoning circle
        const prog = 1 - e.stateTimer / (e.isBoss ? 1 : 0.65);
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius * (1.4 - prog * 0.4), 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(192, 132, 252, 0.25)';
        ctx.fill();
        continue;
      }

      // Sniper laser sight telegraph
      if (e.type === 'goblin_sniper' && e.state === 'windup') {
        ctx.save();
        ctx.strokeStyle = e.stateTimer < 0.25 ? '#fef08a' : 'rgba(239, 68, 68, 0.7)';
        ctx.lineWidth = e.stateTimer < 0.25 ? 2 : 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x + Math.cos(e.aimAngle) * 280, e.y + Math.sin(e.aimAngle) * 280);
        ctx.stroke();
        ctx.restore();
      }

      // Boss enraged aura
      if (e.isBoss && e.enraged) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + e.radius - 4, e.radius + 4, e.radius * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + e.radius - 2, e.radius * 0.85, e.radius * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();

      const bob = e.speed > 0 ? Math.abs(Math.sin(e.animTime)) * 2.2 : 0;
      const spr = getEntitySprite(e.type);

      ctx.save();
      ctx.translate(Math.round(e.x), Math.round(e.y - bob));
      ctx.scale(e.facing, 1);
      ctx.drawImage(spr.canvas, -spr.w / 2, -spr.h / 2);
      if (e.hitFlash > 0) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(-spr.w / 2, -spr.h / 2, spr.w, spr.h);
      } else if (e.slowTimer > 0) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(56,189,248,0.4)';
        ctx.fillRect(-spr.w / 2, -spr.h / 2, spr.w, spr.h);
      } else if (e.poisonTimer > 0) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(74,222,128,0.35)';
        ctx.fillRect(-spr.w / 2, -spr.h / 2, spr.w, spr.h);
      }
      ctx.restore();

      // Windup exclamation telegraph `!`
      if (e.state === 'windup') {
        ctx.font = 'bold 10px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ef4444';
        ctx.fillText('!', e.x, e.y - e.radius - 10);
      }

      // Compact enemy HP bar when damaged (non-boss; bosses use full HUD bar)
      if (!e.isBoss && e.hp < e.maxHp) {
        const bw = 24;
        const bx = e.x - bw / 2;
        const by = e.y - e.radius - 8;
        ctx.fillStyle = '#0d0e13';
        ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(bx, by, Math.max(0, (e.hp / e.maxHp) * bw), 3);
      }
    }
  }

  private renderSlashArcs(ctx: CanvasRenderingContext2D) {
    for (const s of this.slashArcs) {
      const alpha = s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * 0.8, s.angle - 1.05, s.angle + 1.05);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * 0.9, s.angle - 0.9, s.angle + 0.9);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderLasers(ctx: CanvasRenderingContext2D) {
    for (const l of this.lasers) {
      const alpha = l.life / l.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = l.color;
      ctx.lineWidth = l.width * alpha + 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, l.width * 0.45 * alpha);
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D) {
    for (const p of this.projectiles) {
      ctx.fillStyle = '#101116';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.coreColor;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.5, p.radius * 0.48), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderTorchesAndLighting(ctx: CanvasRenderingContext2D) {
    const flicker = Math.sin(this.worldTime * 11) * 2.5 + Math.cos(this.worldTime * 19) * 1.5;
    for (const room of this.floor.rooms) {
      for (const torch of room.torches) {
        // Sconce base
        ctx.fillStyle = '#14151c';
        ctx.fillRect(torch.x - 6, torch.y - 4, 12, 10);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(torch.x - 4, torch.y - 2, 8, 6);

        // Pixel flame
        ctx.fillStyle = this.floor.biome.accent;
        ctx.fillRect(torch.x - 4, torch.y - 10, 8, 8);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(torch.x - 2, torch.y - 8 - (flicker > 0 ? 1 : 0), 4, 5);

        // Warm radial torch light
        const grad = ctx.createRadialGradient(torch.x, torch.y - 4, 4, torch.x, torch.y - 4, 58 + flicker);
        grad.addColorStop(0, this.floor.biome.torchGlow);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(torch.x, torch.y - 4, 58 + flicker, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      ctx.save();
      if (p.fade) ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
      ctx.restore();
    }
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D) {
    ctx.textAlign = 'center';
    for (const t of this.floatingTexts) {
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `bold ${Math.round(9 * t.scale)}px "Press Start 2P", monospace`;
      ctx.fillStyle = '#0d0e13';
      ctx.fillText(t.text, Math.round(t.x) + 1, Math.round(t.y) + 1);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, Math.round(t.x), Math.round(t.y));
      ctx.restore();
    }
  }

  private renderCrosshair(ctx: CanvasRenderingContext2D) {
    const x = Math.round(this.mouseScreenX);
    const y = Math.round(this.mouseScreenY);
    ctx.save();
    ctx.fillStyle = '#0d0e13';
    ctx.fillRect(x - 10, y - 2, 7, 4);
    ctx.fillRect(x + 3, y - 2, 7, 4);
    ctx.fillRect(x - 2, y - 10, 4, 7);
    ctx.fillRect(x - 2, y + 3, 4, 7);

    ctx.fillStyle = '#fde047';
    ctx.fillRect(x - 9, y - 1, 5, 2);
    ctx.fillRect(x + 4, y - 1, 5, 2);
    ctx.fillRect(x - 1, y - 9, 2, 5);
    ctx.fillRect(x - 1, y + 4, 2, 5);
    ctx.fillRect(x - 1, y - 1, 2, 2);
    ctx.restore();
  }

  // ==================== HUD SNAPSHOT ====================
  private emitHud() {
    const currentRoom = this.getRoomContaining(this.player.x, this.player.y);

    const minimap: MinimapRoom[] = this.floor.isHub
      ? []
      : this.floor.rooms
          .filter((r) => r.discovered)
          .map((r) => ({
            id: r.id,
            gx: r.gx,
            gy: r.gy,
            type: r.type,
            discovered: r.discovered,
            visited: r.visited,
            cleared: r.cleared,
            current: currentRoom?.id === r.id,
            connections: r.connections
              .map((cid) => this.floor.rooms.find((rm) => rm.id === cid))
              .filter((rm): rm is RoomDef => Boolean(rm && rm.discovered))
              .map((rm) => ({ gx: rm.gx, gy: rm.gy })),
          }));

    let groundWeapon: GroundWeaponInspect | null = null;
    let interactPrompt: InteractPrompt | null = null;

    const nearPickup = this.findNearestInteractPickup();
    if (nearPickup) {
      if ((nearPickup.type === 'weapon' || nearPickup.type === 'shop_weapon') && nearPickup.weaponId) {
        const w = WEAPON_MAP[nearPickup.weaponId];
        if (w) {
          groundWeapon = {
            weapon: w,
            price: nearPickup.price,
            canAfford: !nearPickup.price || this.runCoins >= nearPickup.price,
          };
          interactPrompt = {
            label: nearPickup.price ? `BUY ${w.name}` : `EQUIP ${w.name}`,
            price: nearPickup.price,
            canAfford: !nearPickup.price || this.runCoins >= nearPickup.price,
          };
        }
      } else if (nearPickup.type === 'shop_heal') {
        interactPrompt = {
          label: `BUY HEALTH POTION (+${nearPickup.value} HP)`,
          price: nearPickup.price,
          canAfford: !nearPickup.price || this.runCoins >= nearPickup.price,
        };
      } else if (nearPickup.type === 'shop_energy') {
        interactPrompt = {
          label: `BUY ENERGY CRYSTAL (+${nearPickup.value} EN)`,
          price: nearPickup.price,
          canAfford: !nearPickup.price || this.runCoins >= nearPickup.price,
        };
      }
    } else {
      const nearProp = this.findNearestInteractProp();
      if (nearProp && nearProp.label) {
        interactPrompt = {
          label: nearProp.label,
        };
      }
    }

    const activeBoss = this.enemies.find((e) => e.isBoss);
    const bossHud: BossHudInfo | null = activeBoss
      ? {
          name: activeBoss.name,
          subtitle: this.floor.bossSubtitle || '',
          hp: Math.max(0, activeBoss.hp),
          maxHp: activeBoss.maxHp,
          enraged: activeBoss.enraged,
        }
      : null;

    this.callbacks.onHudUpdate({
      mode: this.mode,
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      shield: Math.floor(this.player.shield),
      maxShield: this.player.maxShield,
      energy: Math.floor(this.player.energy),
      maxEnergy: this.player.maxEnergy,
      dashCooldownRatio: this.player.dashCooldown / this.player.dashMaxCooldown,
      coins: this.runCoins,
      runGems: this.runGems,
      totalGems: this.meta.soulGems + this.runGems,
      floorLabel: this.floor.stageLabel,
      biomeName: this.floor.biome.name,
      weapons: [...this.player.weapons],
      activeWeaponIdx: this.player.activeWeaponIdx,
      minimap,
      groundWeapon,
      interactPrompt,
      boss: bossHud,
      bannerText: this.bannerText,
      bannerSubtext: this.bannerSubtext,
      kills: this.runKills,
    });
  }
}
