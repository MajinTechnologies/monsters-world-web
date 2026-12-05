/**
 * @module BattleScene
 * @description Battle scene with Slingshot mechanics (Angry Birds style).
 * Top-view arena with walls, a player ball, and a static enemy.
 */

import Phaser from 'phaser';
import type { CampaignConfig, LevelConfig, MinionConfig, PowerUpConfig } from '../data/campaigns';
import { getLevelConfig, getBossShape } from '../data/campaigns';
import { addBossShape } from './bossShape';
import { HealthBar } from './healthBar';
import { PickupFeed, formatPickupMessage, HEALTH_TEXT_COLOR, STRENGTH_TEXT_COLOR } from './pickupFeed';
import {
  addPickup, applyHeal, computeDamage, PLAYER_MAX_HP, PICKUP_RADIUS,
  STRENGTH_DURATION_MS, STRENGTH_PERCENT,
} from './powerUps';

type AimHit =
  | { kind: 'wall'; t: number; nx: number; ny: number; x: number; y: number }
  | { kind: 'obstacle'; t: number; nx: number; ny: number; x: number; y: number };

/** Minimum travel distance (px) for a hit to count as a real surface hit. */
const HIT_EPS = 0.75;

export class BattleScene extends Phaser.Scene {
  private player: Phaser.Physics.Matter.Image | null = null;
  private enemyBody: MatterJS.BodyType | null = null;
  private dragOrigin = { x: 540, y: 1500 };
  private isDragging = false;
  private canDrag = true;
  private directionLine: Phaser.GameObjects.Graphics | null = null;
  private obstacleGraphics: Phaser.GameObjects.Graphics | null = null;
  private wasInsideBooster = false;

  // Level context
  private campaign?: CampaignConfig;
  private level?: LevelConfig;

  // Enemy stats
  private enemyHp = 100;
  private minions: Array<{ config: MinionConfig; body: MatterJS.BodyType; visual: Phaser.GameObjects.Ellipse; hp: number }> = [];
  private healthBar: HealthBar | null = null;
  private pickupFeed: PickupFeed | null = null;
  private strengthBadge: Phaser.GameObjects.Text | null = null;
  private playerHp = PLAYER_MAX_HP;
  private strengthEndsAt = 0;
  private lastBadgeSeconds = -1;
  private pickups: Array<{ config: PowerUpConfig; visual: Phaser.GameObjects.Graphics }> = [];

  constructor() {
    super({ key: 'BattleScene' });
  }

  init(data?: { campaign?: CampaignConfig; level?: LevelConfig }): void {
    this.campaign = data?.campaign;
    this.level = data?.level ?? getLevelConfig('demo', 'nivel-vacio');
    this.enemyHp = 100;
    this.minions = [];
    this.isDragging = false;
    this.canDrag = true;
    this.wasInsideBooster = false;
    this.playerHp = PLAYER_MAX_HP;
    this.strengthEndsAt = 0;
    this.lastBadgeSeconds = -1;
    this.pickups = [];
    this.healthBar = null;
    this.pickupFeed = null;
    this.strengthBadge = null;
  }

  private returnToLevelSelect(): void {
    // Navigation decision: after exit/victory, return to level selector
    this.scene.start('MainMenuScene', {
      returnToLevelSelect: true,
      campaignId: this.campaign?.id ?? 'demo',
    });
  }

  create(): void {
    // --- Background ---
    this.cameras.main.setBackgroundColor('#1e1e2e');

    // --- Arena walls (static) ---
    this.matter.world.setBounds(60, 110, 960, 1700);

    // --- Arena border ---
    const border = this.add.graphics();
    border.lineStyle(5, 0xffffff, 0.6);
    border.strokeRoundedRect(60, 110, 960, 1700, 40);

    this.healthBar = new HealthBar(this, 21.5, 110, 26, 1700);
    this.healthBar.setPercent((this.playerHp / PLAYER_MAX_HP) * 100);
    this.pickupFeed = new PickupFeed(this, 6, 4, 300, 100);
    this.strengthBadge = this.add.text(316, 58, '', {
      fontSize: '22px', color: '#f97316', fontStyle: 'bold',
    }).setDepth(100).setVisible(false);

    // --- Obstacles (pinball layout, static physics + visuals) ---
    this.obstacleGraphics = this.add.graphics();
    this.spawnObstacles();

    // --- Speed boost zones (visual only: trigger, no physics body / no aim bounce) ---
    const boosterGraphics = this.add.graphics();
    boosterGraphics.fillStyle(0x22c55e, 0.4);
    boosterGraphics.lineStyle(3, 0x4ade80, 0.9);
    for (const booster of this.level?.boosters ?? []) {
      const bx = booster.x - booster.width / 2;
      const by = booster.y - booster.height / 2;
      boosterGraphics.fillRect(bx, by, booster.width, booster.height);
      boosterGraphics.strokeRect(bx, by, booster.width, booster.height);
    }

    for (const p of this.level?.powerUps ?? []) {
      this.pickups.push({ config: p, visual: addPickup(this, p.x, p.y, p.kind) });
    }

    // --- Player ball (purple, dynamic) ---
    const spawn = this.level?.playerStart ?? { x: 540, y: 1610 };
    const playerCircle = this.add.circle(spawn.x, spawn.y, 36, 0x8b5cf6);
    this.player = this.matter.add.gameObject(playerCircle, {
      restitution: 0.9,
      friction: 0.001,
      frictionAir: 0.02,
      density: 0.001,
    }) as unknown as Phaser.Physics.Matter.Image;
    playerCircle.setInteractive();
    this.player.setFixedRotation();
    this.dragOrigin = { x: spawn.x, y: spawn.y };

    // --- Direction line graphics ---
    this.directionLine = this.add.graphics();

    // --- Enemy (fire-red, static) — shape varies per level ---
    const bossStart = this.level?.bossStart ?? { x: 540, y: 260 };
    const boss = addBossShape(this, bossStart.x, bossStart.y, 48, 0xef4444, getBossShape(this.level));
    const enemyObj = this.matter.add.gameObject(boss, {
      isStatic: true,
      restitution: 0.9,
      shape: { type: 'circle', radius: 48 },
    });
    this.enemyBody = enemyObj.body as MatterJS.BodyType;

    for (const m of this.level?.minions ?? []) {
      const visual = this.add.ellipse(m.x, m.y, m.radius * 2, m.radius * 1.77, 0xf43f5e).setStrokeStyle(3, 0xfda4af, 0.9);
      const obj = this.matter.add.gameObject(visual, { isStatic: true, restitution: 0.95, shape: { type: 'circle', radius: m.radius } });
      this.minions.push({ config: m, body: obj.body as MatterJS.BodyType, visual, hp: m.hp });
    }

    // --- Collision detection ---
    this.matter.world.on('collisionstart', (event: any) => {
      for (const pair of event.pairs) {
        const a = pair.bodyA;
        const b = pair.bodyB;
        const playerBody = this.player?.body as MatterJS.BodyType;
        if (!playerBody) continue;
        if ((a === playerBody || b === playerBody) && (a === this.enemyBody || b === this.enemyBody)) {
          this.onPlayerHitEnemy();
        }
        const minion = this.minions.find((m) => m.body === a || m.body === b);
        if (minion && (a === playerBody || b === playerBody)) this.onPlayerHitMinion(minion);
      }
    });

    // --- Input events ---
    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);
    this.input.on('pointerupoutside', this.onPointerUp, this);

    // --- Exit button (X) outside arena ---
    const exitX = this.add.text(1032, 40, 'X', {
      fontSize: '64px',
      color: '#ffffff',
    }).setInteractive({ useHandCursor: true });

    const battleModal = document.getElementById('battle-exit-modal');
    if (!battleModal) console.error('battle-exit-modal not found');
    const btnContinue = document.getElementById('battle-exit-continue');
    const btnAbandon = document.getElementById('battle-exit-abandon');

    exitX.on('pointerdown', () => {
      battleModal?.classList.remove('hidden');
    });
    btnContinue?.addEventListener('click', () => {
      battleModal?.classList.add('hidden');
    });
    btnAbandon?.addEventListener('click', () => {
      battleModal?.classList.add('hidden');
      this.returnToLevelSelect();
    });
  }

  update(): void {
    if (!this.player) return;

    const body = this.player.body as MatterJS.BodyType;
    if (body) {
      const velocity = Math.sqrt(body.velocity.x ** 2 + body.velocity.y ** 2);

      // Ball stopped ' freeze it and allow drag again
      if (!this.isDragging && velocity < 0.3) {
        this.matter.body.setVelocity(body, { x: 0, y: 0 });
        this.canDrag = true;
      } else if (velocity >= 0.3) {
        this.canDrag = false;
      }

      // Boost only on entry (edge detection): never re-apply while inside,
      // otherwise frictionAir would be outpaced and speed would grow forever.
      const pos = body.position;
      const isInsideBooster = (this.level?.boosters ?? []).some((b) =>
        Math.abs(pos.x - b.x) <= b.width / 2 && Math.abs(pos.y - b.y) <= b.height / 2
      );
      if (isInsideBooster && !this.wasInsideBooster) {
        this.matter.body.setVelocity(body, {
          x: body.velocity.x * 2,
          y: body.velocity.y * 2,
        });
      }
      this.wasInsideBooster = isInsideBooster;
    }

    this.updatePowerUps();
    this.updateStrengthBadge();
    this.pickupFeed?.update();
  }

  private updatePowerUps(): void {
    if (!this.player) return;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, p.config.x, p.config.y) <= PICKUP_RADIUS) {
        const { config, visual } = this.pickups[i];
        this.pickups.splice(i, 1);
        this.tweens.killTweensOf(visual);
        visual.destroy();

        if (config.kind === 'health') {
          const next = applyHeal(this.playerHp, PLAYER_MAX_HP);
          const healed = next - this.playerHp;
          this.playerHp = next;
          this.healthBar?.setPercent((this.playerHp / PLAYER_MAX_HP) * 100);
          this.pickupFeed?.push(formatPickupMessage('health', healed), HEALTH_TEXT_COLOR);
        } else {
          this.strengthEndsAt = this.time.now + STRENGTH_DURATION_MS;
          this.lastBadgeSeconds = -1;
          this.pickupFeed?.push(formatPickupMessage('strength', 0), STRENGTH_TEXT_COLOR);
        }
      }
    }
  }

  private updateStrengthBadge(): void {
    const remaining = this.strengthEndsAt - this.time.now;
    if (remaining <= 0) {
      this.strengthBadge?.setVisible(false);
      this.lastBadgeSeconds = -1;
      return;
    }
    const seconds = Math.ceil(remaining / 1000);
    if (seconds !== this.lastBadgeSeconds) {
      this.strengthBadge?.setText(`FUERZA +${STRENGTH_PERCENT}% · ${seconds}s`);
      this.strengthBadge?.setVisible(true);
      this.lastBadgeSeconds = seconds;
    }
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    if (!this.player || !this.canDrag) return;

    const dist = Phaser.Math.Distance.Between(
      pointer.x, pointer.y,
      this.player.x, this.player.y
    );

    // Allow drag within 180px radius
    if (dist < 180) {
      this.isDragging = true;
      // Fresh launch can trigger the booster again.
      this.wasInsideBooster = false;

      // Save ball position as slingshot origin
      this.dragOrigin.x = this.player.x;
      this.dragOrigin.y = this.player.y;

      // Stop velocity and make static
      const body = this.player.body as MatterJS.BodyType;
      this.matter.body.setVelocity(body, { x: 0, y: 0 });
      this.matter.body.setStatic(body, true);
    }
  }

  private spawnObstacles(): void {
    const obstacles = this.level?.obstacles ?? [];
    if (!this.obstacleGraphics) return;
    this.obstacleGraphics.clear();
    this.obstacleGraphics.lineStyle(3, 0x22d3ee, 0.9);
    this.obstacleGraphics.fillStyle(0x0891b2, 0.35);

    for (const obs of obstacles) {
      if (obs.kind === 'circle') {
        this.obstacleGraphics.fillCircle(obs.x, obs.y, obs.radius);
        this.obstacleGraphics.strokeCircle(obs.x, obs.y, obs.radius);
        this.matter.add.circle(obs.x, obs.y, obs.radius, { isStatic: true, restitution: 0.95 });
      } else {
        const angleRad = Phaser.Math.DegToRad(obs.angleDeg ?? 0);
        // Visual (approx via rotated polygon)
        const hw = obs.width / 2;
        const hh = obs.height / 2;
        const corners = [
          { x: -hw, y: -hh },
          { x: hw, y: -hh },
          { x: hw, y: hh },
          { x: -hw, y: hh },
        ].map((p) => {
          const rx = p.x * Math.cos(angleRad) - p.y * Math.sin(angleRad);
          const ry = p.x * Math.sin(angleRad) + p.y * Math.cos(angleRad);
          return new Phaser.Geom.Point(obs.x + rx, obs.y + ry);
        });
        this.obstacleGraphics.fillPoints(corners, true);
        this.obstacleGraphics.strokePoints(corners, true);
        this.matter.add.rectangle(obs.x, obs.y, obs.width, obs.height, {
          isStatic: true,
          restitution: 0.95,
          angle: angleRad,
        });
      }
    }
  }

  /**
   * Swept circle (radius `r`, moving along unit dir `dx,dy`) vs static circle.
   * Returns the *entry* intersection only. If the ray origin is already inside
   * (or overlapping) the expanded circle there is no entry point, so `null` is
   * returned: reporting the exit point here is what made the aim line "pass
   * through" obstacles.
   */
  private rayCircleHit(
    px: number, py: number, dx: number, dy: number, r: number, maxT: number, cx: number, cy: number, cr: number
  ): { t: number; nx: number; ny: number; x: number; y: number } | null {
    const R = r + cr;
    const ox = px - cx;
    const oy = py - cy;
    // c < 0 => origin inside the expanded circle (overlapping / stuck).
    const c = ox * ox + oy * oy - R * R;
    if (c < 0) return null;

    // a = 1 because (dx,dy) is a unit vector.
    const b = 2 * (ox * dx + oy * dy);
    const disc = b * b - 4 * c;
    if (disc < 0) return null;

    const sqrtD = Math.sqrt(disc);
    const t = (-b - sqrtD) / 2; // entry root (never the exit root)
    if (!(t > HIT_EPS) || t >= maxT) return null;

    const x = px + dx * t;
    const y = py + dy * t;
    return { t, nx: (x - cx) / R, ny: (y - cy) / R, x, y };
  }

  /**
   * Swept circle (radius `r`) vs rotated rectangle using a local-space slab test
   * on the rectangle expanded by `r`. Only *entry* intersections are valid: if
   * the origin is already inside the expanded rect (or only an exit remains),
   * `null` is returned so the prediction cannot tunnel through the guard.
   */
  private rayRectHit(
    px: number, py: number, dx: number, dy: number, r: number, maxT: number,
    cx: number, cy: number, hw: number, hh: number, angleRad: number
  ): { t: number; nx: number; ny: number; x: number; y: number } | null {
    // World -> local space (rotate by -angle around the rect center)
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);
    const relX = px - cx;
    const relY = py - cy;
    const lpx = relX * cos + relY * sin;
    const lpy = -relX * sin + relY * cos;
    const ldx = dx * cos + dy * sin;
    const ldy = -dx * sin + dy * cos;

    const minX = -hw - r;
    const maxX = hw + r;
    const minY = -hh - r;
    const maxY = hh + r;

    let tEnter = -Infinity;
    let tExit = Infinity;
    let nEnterX = 0;
    let nEnterY = 0;

    // X slab
    if (Math.abs(ldx) < 1e-8) {
      // Axis-parallel: origin must already be within the slab.
      if (lpx < minX || lpx > maxX) return null;
    } else {
      const inv = 1 / ldx;
      let tNear = (minX - lpx) * inv;
      let tFar = (maxX - lpx) * inv;
      let nNearX = -1;
      if (tNear > tFar) {
        [tNear, tFar] = [tFar, tNear];
        nNearX = 1;
      }
      if (tNear > tEnter) {
        tEnter = tNear;
        nEnterX = nNearX;
        nEnterY = 0;
      }
      if (tFar < tExit) tExit = tFar;
      if (tEnter > tExit) return null;
    }

    // Y slab
    if (Math.abs(ldy) < 1e-8) {
      if (lpy < minY || lpy > maxY) return null;
    } else {
      const inv = 1 / ldy;
      let tNear = (minY - lpy) * inv;
      let tFar = (maxY - lpy) * inv;
      let nNearY = -1;
      if (tNear > tFar) {
        [tNear, tFar] = [tFar, tNear];
        nNearY = 1;
      }
      if (tNear > tEnter) {
        tEnter = tNear;
        nEnterX = 0;
        nEnterY = nNearY;
      }
      if (tFar < tExit) tExit = tFar;
      if (tEnter > tExit) return null;
    }

    // Origin inside the expanded rect (tEnter <= 0) or grazing the surface:
    // there is no genuine entry, only an exit -> reject (no pass-through).
    if (!(tEnter > HIT_EPS) || tEnter >= maxT || !(tExit >= tEnter)) return null;

    // The slab test uses the rect inflated by `r`, which adds phantom area in
    // the corners. If the entry lands in a corner region, redo the sweep as a
    // circle-vs-corner-point test (the true Minkowski boundary) so angled guards
    // are neither hit early nor reflected off a face normal.
    const lHitX = lpx + ldx * tEnter;
    const lHitY = lpy + ldy * tEnter;
    let localNx = nEnterX;
    let localNy = nEnterY;
    let t = tEnter;

    if (Math.abs(lHitX) > hw && Math.abs(lHitY) > hh) {
      const cornerX = (lHitX > 0 ? 1 : -1) * hw;
      const cornerY = (lHitY > 0 ? 1 : -1) * hh;
      const ox = lpx - cornerX;
      const oy = lpy - cornerY;
      const c = ox * ox + oy * oy - r * r;
      if (c < 0) return null; // origin already inside the corner cap
      const b = 2 * (ox * ldx + oy * ldy);
      const disc = b * b - 4 * c;
      if (disc < 0) return null; // ray misses the rounded corner
      const tCorner = (-b - Math.sqrt(disc)) / 2;
      if (!(tCorner > HIT_EPS) || tCorner >= maxT) return null;

      t = tCorner;
      const hx = lpx + ldx * t;
      const hy = lpy + ldy * t;
      localNx = (hx - cornerX) / r;
      localNy = (hy - cornerY) / r;
    }

    const x = px + dx * t;
    const y = py + dy * t;

    // Local normal -> world space (rotate by +angle)
    const nx = localNx * cos - localNy * sin;
    const ny = localNx * sin + localNy * cos;
    const nLen = Math.sqrt(nx * nx + ny * ny) || 1;
    return { t, nx: nx / nLen, ny: ny / nLen, x, y };
  }

  private getAimHit(
    posX: number, posY: number, dirX: number, dirY: number, remaining: number,
    left: number, right: number, top: number, bottom: number, ballRadius: number
  ): AimHit | null {
    // Hits must be strictly after the ray origin and strictly before the end of
    // the remaining path; everything else is discarded *before* picking a best.
    const limitT = remaining - HIT_EPS;
    if (limitT <= HIT_EPS) return null;

    const consider = (candidate: AimHit | null, current: AimHit | null): AimHit | null => {
      if (!candidate) return current;
      if (!Number.isFinite(candidate.t)) return current;
      if (candidate.t <= HIT_EPS || candidate.t >= limitT) return current;
      if (current && candidate.t >= current.t) return current;
      return candidate;
    };

    const wall = (t: number, nx: number, ny: number): AimHit => ({
      kind: 'wall', t, nx, ny, x: posX + dirX * t, y: posY + dirY * t,
    });

    let best: AimHit | null = null;

    // Walls (normal points back into the arena)
    if (dirX < 0) best = consider(wall((left + ballRadius - posX) / dirX, 1, 0), best);
    if (dirX > 0) best = consider(wall((right - ballRadius - posX) / dirX, -1, 0), best);
    if (dirY < 0) best = consider(wall((top + ballRadius - posY) / dirY, 0, 1), best);
    if (dirY > 0) best = consider(wall((bottom - ballRadius - posY) / dirY, 0, -1), best);

    // Obstacles (pinball layout)
    for (const obs of this.level?.obstacles ?? []) {
      let hit: { t: number; nx: number; ny: number; x: number; y: number } | null;
      if (obs.kind === 'circle') {
        hit = this.rayCircleHit(posX, posY, dirX, dirY, ballRadius, limitT, obs.x, obs.y, obs.radius);
      } else {
        const angleRad = Phaser.Math.DegToRad(obs.angleDeg ?? 0);
        hit = this.rayRectHit(
          posX, posY, dirX, dirY, ballRadius, limitT,
          obs.x, obs.y, obs.width / 2, obs.height / 2, angleRad
        );
      }
      if (hit) best = consider({ kind: 'obstacle', ...hit }, best);
    }

    return best;
  }
  private drawDottedSegment(x1: number, y1: number, x2: number, y2: number, segmentLength: number, phase = 0): void {
    const g = this.directionLine;
    if (!g || segmentLength <= 0) return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len < 1) return;

    // `phase` is the accumulated DRAWN distance (`arc`), not the swept probe
    // distance (`hit.t`). It is anchored at the start of the segment (the ball
    // edge) and advances along it, so a shared phase stays continuous through
    // bounces.
    const period = segmentLength * 2;
    const phaseMod = ((phase % period) + period) % period;
    for (let k = 0; ; k++) {
      const start = k * period - phaseMod;
      if (start >= len) break;
      const dashStart = Math.max(0, start);
      const dashEnd = Math.min(len, start + segmentLength);
      if (dashEnd > dashStart) {
        const t1 = dashStart / len;
        const t2 = dashEnd / len;
        g.lineBetween(
          Phaser.Math.Linear(x1, x2, t1), Phaser.Math.Linear(y1, y2, t1),
          Phaser.Math.Linear(x1, x2, t2), Phaser.Math.Linear(y1, y2, t2)
        );
      }
    }
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.isDragging || !this.player || !this.directionLine) return;

    // Slingshot: the ball stays at dragOrigin; draw a preview from its edge
    // whose length grows with the drag (up to 300 px), with up to 2 bounces and
    // a continuous dash pattern.
    this.directionLine.clear();
    this.directionLine.lineStyle(3, 0xffffff, 0.5);

    // Direction: from pointer toward ball position (launch direction)
    const dirX = this.dragOrigin.x - pointer.x;
    const dirY = this.dragOrigin.y - pointer.y;
    const dist = Math.sqrt(dirX * dirX + dirY * dirY);

    if (dist < 10) return;

    const nx = dirX / dist;
    const ny = dirY / dist;

    // Preview length grows with the drag distance, capped at 300 px
    const lineLength = Math.min(dist, 300);

    // Start from edge of ball
    const ballRadius = 36;
    const posX = this.dragOrigin.x + nx * (ballRadius + 6);
    const posY = this.dragOrigin.y + ny * (ballRadius + 6);

    // Arena bounds (matching world bounds)
    const left = 60;
    const right = 60 + 960;
    const top = 110;
    const bottom = 110 + 1700;

    const segmentLength = 15;

    // Local trace state: `px,py` is the collision probe origin, `sx,sy` is the
    // point the next dotted leg is drawn from. They diverge after a bounce: the
    // probe nudges inside the expanded surface so the same hit returns null,
    // while the drawing still starts at the elbow (no visible gap).
    let px = posX;
    let py = posY;
    let sx = posX;
    let sy = posY;
    let dx = nx;
    let dy = ny;
    let remaining = lineLength;
    let arc = 0;
    let bounces = 0;
    let forceFinalLeg = false;
    const elbows: Array<{ x: number; y: number }> = [];
    const minExitLeg = segmentLength * 2;

    while ((bounces < 2 && remaining > HIT_EPS) || forceFinalLeg) {
      const probeLength = forceFinalLeg ? minExitLeg : remaining;
      const hit = forceFinalLeg
        ? null
        : this.getAimHit(px, py, dx, dy, probeLength, left, right, top, bottom, ballRadius);

      if (!hit) {
        this.drawDottedSegment(
          sx, sy, sx + dx * probeLength, sy + dy * probeLength, segmentLength, arc
        );
        arc += probeLength;
        remaining = 0;
        forceFinalLeg = false;
        break;
      }

      // Minkowski equivalence: the swept-circle contact minus ballRadius along
      // the normal is the r=0 contact on the visible shape. Matter physics is
      // untouched; only the drawn endpoint moves to the visible surface.
      const visualHit = { x: hit.x - ballRadius * hit.nx, y: hit.y - ballRadius * hit.ny };
      const leg = Math.hypot(visualHit.x - sx, visualHit.y - sy);
      const vx = visualHit.x;
      const vy = visualHit.y;

      this.drawDottedSegment(sx, sy, visualHit.x, visualHit.y, segmentLength, arc);
      arc += leg;
      remaining = Math.max(0, remaining - leg);

      const dot = dx * hit.nx + dy * hit.ny;
      if (dot >= 0) break; // back-face / grazing contact: stop, do not flip

      const rx = dx - 2 * dot * hit.nx;
      const ry = dy - 2 * dot * hit.ny;
      const rlen = Math.hypot(rx, ry);
      if (rlen < 1e-6) break; // degenerate reflection

      // A real bounce gets a visible elbow marker at the polyline corner.
      elbows.push({ x: visualHit.x, y: visualHit.y });

      // Anti re-detection: the next probe starts ~2 px inside the expanded
      // shape (the same hit now yields null); the elbow stays at vx,vy.
      px = vx - hit.nx * 2;
      py = vy - hit.ny * 2;
      sx = vx;
      sy = vy;
      dx = rx / rlen;
      dy = ry / rlen;
      bounces++;

      // Budget spent exactly at the elbow: still draw a short exit leg so the
      // bounce and the start of the rebound remain visible.
      if (remaining <= HIT_EPS) forceFinalLeg = true;

      // At the 2nd bounce off an arena wall, force a short exit leg so the line
      // never ends at the elbow. Obstacles keep the old behaviour (no exit leg).
      if (hit.kind === 'wall' && bounces >= 2) forceFinalLeg = true;
    }

    // Draw elbow markers last so they sit above the dotted legs.
    this.directionLine.fillStyle(0xffffff, 0.95);
    for (const e of elbows) this.directionLine.fillCircle(e.x, e.y, 4);
  }

  private onPointerUp(pointer: Phaser.Input.Pointer): void {
    if (!this.isDragging || !this.player) return;
    this.isDragging = false;

    // Enable physics
    const body = this.player.body as MatterJS.BodyType;
    this.matter.body.setStatic(body, false);

    // Calculate launch: from pointer toward ball (opposite of drag)
    const dirX = this.dragOrigin.x - pointer.x;
    const dirY = this.dragOrigin.y - pointer.y;
    const dist = Math.sqrt(dirX * dirX + dirY * dirY);

    if (dist > 10) {
      const normX = dirX / dist;
      const normY = dirY / dist;

      // Velocity proportional to drag distance
      const maxVelocity = 25;
      const velocityMagnitude = Math.min(dist * 0.15, maxVelocity);

      if (velocityMagnitude > 0) {
        this.matter.body.setVelocity(body, {
          x: normX * velocityMagnitude,
          y: normY * velocityMagnitude,
        });
      }
    }

    // Hide direction line
    if (this.directionLine) {
      this.directionLine.clear();
    }
  }

  private onPlayerHitEnemy(): void {
    // Get player velocity for damage calculation
    const body = this.player?.body as MatterJS.BodyType;
    if (!body) return;

    const speed = Math.sqrt(body.velocity.x ** 2 + body.velocity.y ** 2);
    const damage = computeDamage(speed, this.time.now < this.strengthEndsAt);
    if (damage <= 0) return;

    this.enemyHp = Math.max(0, this.enemyHp - damage);

    // Flash enemy red
    const enemyObj = this.enemyBody?.gameObject as Phaser.GameObjects.Shape;
    if (enemyObj) {
      enemyObj.setFillStyle(0xffffff);
      this.time.delayedCall(100, () => {
        if (this.enemyHp > 0) {
          enemyObj.setFillStyle(0xef4444);
        } else {
          enemyObj.setFillStyle(0x555555);
          this.showVictory();
        }
      });
    }

    // Show damage number
    if (this.player) {
      const dmgText = this.add.text(this.player.x, this.player.y - 40, `-${damage}`, {
        fontSize: '28px',
        color: '#ef4444',
        fontStyle: 'bold',
      }).setOrigin(0.5);

      this.tweens.add({
        targets: dmgText,
        y: dmgText.y - 60,
        alpha: 0,
        duration: 800,
        ease: 'Power2',
        onComplete: () => dmgText.destroy(),
      });
    }
  }

  private onPlayerHitMinion(minion: { config: MinionConfig; body: MatterJS.BodyType; visual: Phaser.GameObjects.Ellipse; hp: number }): void {
    if (minion.hp <= 0) return;
    const body = this.player?.body as MatterJS.BodyType;
    if (!body) return;
    const speed = Math.hypot(body.velocity.x, body.velocity.y);
    const damage = computeDamage(speed, this.time.now < this.strengthEndsAt);
    if (damage <= 0) return;
    minion.hp = Math.max(0, minion.hp - damage);
    minion.visual.setFillStyle(0xffffff);
    this.time.delayedCall(100, () => {
      if (!minion.visual.active) return;
      if (minion.hp > 0) {
        minion.visual.setFillStyle(0xf43f5e);
      } else {
        const idx = this.minions.indexOf(minion);
        if (idx !== -1) this.minions.splice(idx, 1);
        this.matter.world.remove(minion.body);
        minion.visual.destroy();
      }
    });

    const dmgText = this.add.text(minion.config.x, minion.config.y - 40, `-${damage}`, {
      fontSize: '28px',
      color: '#ef4444',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.tweens.add({
      targets: dmgText,
      y: dmgText.y - 60,
      alpha: 0,
      duration: 800,
      ease: 'Power2',
      onComplete: () => dmgText.destroy(),
    });
  }

  private showVictory(): void {
    const modal = document.getElementById('battle-victory-modal');
    const btnReplay = document.getElementById('battle-victory-replay');
    const btnExit = document.getElementById('battle-victory-exit');

    if (!modal) return;
    modal.classList.remove('hidden');

    btnReplay?.addEventListener('click', () => {
      modal.classList.add('hidden');
      this.scene.restart({ campaign: this.campaign, level: this.level });
    }, { once: true });

    btnExit?.addEventListener('click', () => {
      modal.classList.add('hidden');
      this.returnToLevelSelect();
    }, { once: true });
  }
}
