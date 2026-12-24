import {
  CharacterProfile,
  HudSnapshot,
  MemeTrigger,
  PALACE_BACKDROP_SRC,
  RUNNER_CONFIG,
} from './constants';
import { audioEngine } from './audioEngine';

type ObstacleKind = 'door' | 'ghost' | 'barrier';

interface Obstacle {
  id: number;
  lane: -1 | 0 | 1;
  z: number;
  kind: ObstacleKind;
  width: number;
  height: number;
  passed: boolean;
  closeCallChecked: boolean;
  swayPhase: number;
}

interface Collectible {
  id: number;
  lane: -1 | 0 | 1;
  z: number;
  y: number;
  kind: 'laddoo' | 'shield';
  collected: boolean;
  spinPhase: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingCallout {
  text: string;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: string;
}

interface AmbientEmber {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  speedY: number;
  size: number;
  phase: number;
  color: string;
}

export interface RunnerCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMemeTrigger: (trigger: MemeTrigger, score: number) => void;
  onGameOver: (stats: { score: number; coins: number; distance: number }) => void;
}

/**
 * 3D-Perspective Endless Runner Engine rendered on HTML5 Canvas at 60fps.
 * Uses vanishing-point projection `(x, y, z) -> (screenX, screenY, scale)`
 * so the haunted Rajasthani palace track feels rich, deep, and ultra-responsive.
 */
export class HaveliRunnerEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: RunnerCallbacks;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private rafId: number | null = null;
  private lastTimestamp = 0;

  // Game mode flags
  private isRunning = false;
  private isPaused = false;
  private isAttractMode = true;

  // Player state
  private character: CharacterProfile;
  private avatarImg: HTMLImageElement | null = null;
  private avatarLoaded = false;
  private backdropImg: HTMLImageElement | null = null;
  private backdropLoaded = false;

  private targetLane: -1 | 0 | 1 = 0;
  private playerX = 0;
  private playerY = 0;
  private playerVy = 0;
  private isJumping = false;
  private runPhase = 0;
  private squashTimer = 0;
  private invulnerableTimer = 0;
  private hasShield = false;
  private laneTilt = 0;
  private headBob = 0;
  private headTilt = 0;
  private headReaction: 'normal' | 'jump' | 'dodge' | 'crash' = 'normal';
  private dodgeReactionTimer = 0;
  private crashTimer = 0;
  private lastStepSign = 1;

  // World & progression state
  private speed = RUNNER_CONFIG.BASE_SPEED;
  private scrollDistance = 0;
  private score = 0;
  private coins = 0;
  private combo = 0;
  private comboTimer = 0;
  private nextMilestone = RUNNER_CONFIG.MILESTONE_STEP;
  private highScore = 0;
  private elapsedTime = 0;
  private nextEntityId = 1;
  private spawnTimer = 0.65;
  private hudSyncTimer = 0;
  private screenShake = 0;
  private flashAlpha = 0;
  private flashColor = '#fbbf24';
  private lastMemeTime = -10;
  private comboMemeCooldown = 0;

  // World pools
  private obstacles: Obstacle[] = [];
  private collectibles: Collectible[] = [];
  private particles: Particle[] = [];
  private callouts: FloatingCallout[] = [];
  private embers: AmbientEmber[] = [];
  private scarfTrail: Array<{ x: number; y: number }> = [];
  private neonTrailLeft: Array<{ x: number; y: number }> = [];
  private neonTrailRight: Array<{ x: number; y: number }> = [];

  constructor(
    canvas: HTMLCanvasElement,
    initialCharacter: CharacterProfile,
    highScore: number,
    callbacks: RunnerCallbacks
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.character = initialCharacter;
    this.highScore = highScore;
    this.callbacks = callbacks;

    this.initEmbers();
    this.loadBackdrop();
    this.loadCharacterAvatar(initialCharacter);
    this.resize();
    this.startLoop();
  }

  private initEmbers(): void {
    this.embers = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random(),
      y: Math.random() * 0.72,
      speedY: 0.015 + Math.random() * 0.032,
      size: 1.5 + Math.random() * 2.8,
      phase: i * 0.7,
      color: i % 3 === 0 ? '#5eead4' : '#fbbf24',
    }));
  }

  private loadBackdrop(): void {
    const img = new Image();
    img.onload = () => {
      this.backdropImg = img;
      this.backdropLoaded = true;
    };
    img.src = PALACE_BACKDROP_SRC;
  }

  public setHighScore(highScore: number): void {
    this.highScore = highScore;
  }

  public setCharacter(character: CharacterProfile): void {
    this.character = character;
    this.loadCharacterAvatar(character);
  }

  private loadCharacterAvatar(character: CharacterProfile): void {
    this.avatarLoaded = false;
    this.avatarImg = null;
    const primarySrc = character.customPhoto || character.defaultImage;
    if (!primarySrc) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (this.character.id === character.id) {
        this.avatarImg = img;
        this.avatarLoaded = true;
      }
    };
    img.onerror = () => {
      // Fallback to illustrated canvas portrait automatically
      if (this.character.id === character.id) {
        this.avatarImg = null;
        this.avatarLoaded = false;
      }
    };
    img.src = primarySrc;
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, w);
    this.height = Math.max(320, h);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public startGame(): void {
    this.isAttractMode = false;
    this.isRunning = true;
    this.isPaused = false;
    this.targetLane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.isJumping = false;
    this.runPhase = 0;
    this.squashTimer = 0;
    this.invulnerableTimer = 0;
    this.hasShield = false;
    this.laneTilt = 0;
    this.headBob = 0;
    this.headTilt = 0;
    this.headReaction = 'normal';
    this.dodgeReactionTimer = 0;
    this.crashTimer = 0;
    this.lastStepSign = 1;

    this.speed = RUNNER_CONFIG.BASE_SPEED;
    this.scrollDistance = 0;
    this.score = 0;
    this.coins = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.nextMilestone = RUNNER_CONFIG.MILESTONE_STEP;
    this.elapsedTime = 0;
    this.spawnTimer = 0.8;
    this.screenShake = 0;
    this.flashAlpha = 0;
    this.lastMemeTime = -10;
    this.comboMemeCooldown = 0;

    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.callouts = [];
    this.scarfTrail = [];
    this.neonTrailLeft = [];
    this.neonTrailRight = [];

    // Spawn an inviting opening laddoo trail right down the center lane
    for (let i = 0; i < 6; i += 1) {
      this.collectibles.push({
        id: this.nextEntityId++,
        lane: 0,
        z: 24 + i * 5.2,
        y: 0.75,
        kind: 'laddoo',
        collected: false,
        spinPhase: i * 0.6,
      });
    }

    audioEngine.startMusic();
    this.emitHud();
  }

  public returnToSelect(): void {
    this.isRunning = false;
    this.isPaused = false;
    this.isAttractMode = true;
    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.callouts = [];
    this.targetLane = 0;
    this.playerX = 0;
    this.playerY = 0;
    audioEngine.pauseMusic();
  }

  public togglePause(): boolean {
    if (!this.isRunning) return false;
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      audioEngine.pauseMusic();
    } else {
      audioEngine.startMusic();
    }
    return this.isPaused;
  }

  public setLane(lane: -1 | 0 | 1): void {
    if (!this.isRunning || this.isPaused) return;
    if (this.targetLane !== lane) {
      this.targetLane = lane;
      this.dodgeReactionTimer = 0.28;
      audioEngine.playLaneShift();
    }
  }

  public moveLeft(): void {
    if (!this.isRunning || this.isPaused) return;
    if (this.targetLane > -1) {
      this.targetLane = (this.targetLane - 1) as -1 | 0 | 1;
      this.dodgeReactionTimer = 0.28;
      audioEngine.playLaneShift();
    }
  }

  public moveRight(): void {
    if (!this.isRunning || this.isPaused) return;
    if (this.targetLane < 1) {
      this.targetLane = (this.targetLane + 1) as -1 | 0 | 1;
      this.dodgeReactionTimer = 0.28;
      audioEngine.playLaneShift();
    }
  }

  public jump(): void {
    if (!this.isRunning || this.isPaused) return;
    if (!this.isJumping && this.playerY <= 0.08) {
      this.isJumping = true;
      this.playerVy = RUNNER_CONFIG.JUMP_VELOCITY;
      this.headReaction = 'jump';
      audioEngine.playJump();
      const ground = this.project(this.playerX, 0, RUNNER_CONFIG.PLAYER_Z);
      if (ground.visible) {
        this.spawnBurst(ground.sx, ground.sy, '#fde68a', 10);
        this.spawnBurst(ground.sx, ground.sy, '#5eead4', 6);
      }
    }
  }

  public fastFall(): void {
    if (!this.isRunning || this.isPaused) return;
    if (this.isJumping && this.playerVy > RUNNER_CONFIG.FAST_FALL_VELOCITY * 0.5) {
      this.playerVy = RUNNER_CONFIG.FAST_FALL_VELOCITY;
    }
  }

  /**
   * Handle direct click/tap on the 3-lane track:
   * - Clicking left/center/right switches straight to that lane.
   * - Clicking the upper sky region or re-tapping your current lane triggers a jump.
   */
  public handleLaneTap(clientX: number, clientY: number): void {
    if (!this.isRunning || this.isPaused) return;
    const rect = this.canvas.getBoundingClientRect();
    const relX = (clientX - rect.left) / rect.width;
    const relY = (clientY - rect.top) / rect.height;

    if (relY < 0.34) {
      this.jump();
      return;
    }

    let clickedLane: -1 | 0 | 1 = 0;
    if (relX < 0.36) clickedLane = -1;
    else if (relX > 0.64) clickedLane = 1;

    if (clickedLane === this.targetLane) {
      this.jump();
    } else {
      this.setLane(clickedLane);
    }
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(rawDt, 0.05); // clamp to prevent tunneling on tab switch

      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private project(x: number, y: number, z: number): { sx: number; sy: number; scale: number; visible: boolean } {
    const relZ = z - RUNNER_CONFIG.CAMERA_BACK;
    if (relZ <= 0.35) {
      return { sx: 0, sy: 0, scale: 0, visible: false };
    }
    const horizonY = this.height * 0.36;
    const fov = Math.min(this.width, this.height * 1.45) * 0.86;
    const scale = fov / relZ;
    const sx = this.width * 0.5 + (x - this.playerX * 0.28) * scale;
    const sy = horizonY + (RUNNER_CONFIG.CAMERA_HEIGHT - y) * scale;
    return { sx, sy, scale, visible: true };
  }

  private update(dt: number): void {
    // Animate ambient fireflies/embers even during select or pause
    for (const ember of this.embers) {
      ember.y -= ember.speedY * dt;
      ember.phase += dt * 1.6;
      if (ember.y < -0.04) {
        ember.y = 0.72;
        ember.x = Math.random();
      }
    }

    if (this.isAttractMode) {
      this.elapsedTime += dt;
      this.scrollDistance += 11 * dt;
      this.runPhase += dt * 5;
      this.headBob = Math.sin(this.runPhase * 2) * 2;
      return;
    }

    if (!this.isRunning || this.isPaused) {
      if (this.crashTimer > 0) {
        this.crashTimer = Math.max(0, this.crashTimer - dt);
      }
      return;
    }

    this.elapsedTime += dt;
    this.speed = Math.min(
      RUNNER_CONFIG.MAX_SPEED,
      RUNNER_CONFIG.BASE_SPEED + this.elapsedTime * RUNNER_CONFIG.SPEED_RAMP_PER_SECOND
    );
    const deltaZ = this.speed * dt;
    this.scrollDistance += deltaZ;
    this.score += deltaZ * 1.45;

    // Horizontal lane interpolation
    const targetX = this.targetLane * RUNNER_CONFIG.LANE_WIDTH;
    const dx = targetX - this.playerX;
    this.playerX += dx * Math.min(1, dt * RUNNER_CONFIG.LANE_SWITCH_SPEED);
    this.laneTilt += (Math.max(-0.24, Math.min(0.24, dx * 0.095)) - this.laneTilt) * Math.min(1, dt * 15);

    // Jump physics
    if (this.isJumping || this.playerY > 0) {
      this.playerY += this.playerVy * dt;
      this.playerVy -= RUNNER_CONFIG.GRAVITY * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVy = 0;
        this.isJumping = false;
        this.squashTimer = 0.16;
        const gProj = this.project(this.playerX, 0, RUNNER_CONFIG.PLAYER_Z);
        if (gProj.visible) {
          this.spawnBurst(gProj.sx, gProj.sy, '#fde68a', 7);
        }
      }
    }

    if (this.squashTimer > 0) this.squashTimer = Math.max(0, this.squashTimer - dt);
    if (this.invulnerableTimer > 0) this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
    if (this.dodgeReactionTimer > 0) this.dodgeReactionTimer = Math.max(0, this.dodgeReactionTimer - dt);
    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 2.8);
    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.2);
    if (this.comboMemeCooldown > 0) this.comboMemeCooldown -= dt;

    // Sync head reaction & secondary spring bob/tilt with body animation
    if (this.isJumping) {
      this.headReaction = 'jump';
    } else if (this.dodgeReactionTimer > 0) {
      this.headReaction = 'dodge';
    } else {
      this.headReaction = 'normal';
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    this.runPhase += dt * (this.speed * 0.45);
    const stepSign = Math.sin(this.runPhase) >= 0 ? 1 : -1;
    if (!this.isJumping && stepSign !== this.lastStepSign) {
      this.lastStepSign = stepSign;
      // Subtle grounded marble footstep sparks
      const footProj = this.project(this.playerX + stepSign * 0.28, 0.05, RUNNER_CONFIG.PLAYER_Z);
      if (footProj.visible) {
        this.particles.push({
          x: footProj.sx,
          y: footProj.sy,
          vx: (Math.random() - 0.5) * 44,
          vy: -38 - Math.random() * 48,
          life: 0.24,
          maxLife: 0.24,
          size: 2.8,
          color: stepSign > 0 ? '#fde68a' : '#5eead4',
        });
      }
    }

    const targetHeadBob = this.isJumping
      ? Math.max(-5, Math.min(5, -this.playerVy * 0.22))
      : Math.sin(this.runPhase * 2 - 0.5) * 3.5;
    this.headBob += (targetHeadBob - this.headBob) * Math.min(1, dt * 16);
    const targetHeadTilt = this.laneTilt * 0.72 + (this.isJumping ? 0 : Math.cos(this.runPhase) * 0.04);
    this.headTilt += (targetHeadTilt - this.headTilt) * Math.min(1, dt * 14);

    // Check 500-point milestone meme pop-ups
    if (this.score >= this.nextMilestone) {
      this.nextMilestone += RUNNER_CONFIG.MILESTONE_STEP;
      this.flashColor = '#fbbf24';
      this.flashAlpha = 0.22;
      audioEngine.playMilestone();
      this.addCallout(`${Math.floor(this.score / 500) * 500} pts!`, this.width * 0.5, this.height * 0.32, '#fde047');
      this.triggerMeme('milestone');
    }

    // Spawn waves
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnWave();
      const baseInterval = Math.max(0.58, 1.32 - (this.speed - RUNNER_CONFIG.BASE_SPEED) * 0.02);
      this.spawnTimer = baseInterval + Math.random() * 0.26;
    }

    // Update obstacles & collisions
    const pHead = { x: this.playerX, y: this.playerY };
    for (const obs of this.obstacles) {
      obs.z -= deltaZ;
      obs.swayPhase += dt * 3.4;

      const obsX = obs.lane * RUNNER_CONFIG.LANE_WIDTH;
      const laneOverlap = Math.abs(pHead.x - obsX) < RUNNER_CONFIG.LANE_WIDTH * 0.52;
      const zOverlap = obs.z < 0.95 && obs.z > -0.75;

      // Jump clearance for low barrier (and subtle forgiveness on floating ghost)
      const clearedHeight =
        obs.kind === 'barrier' ? pHead.y > 1.28 : false;

      if (!obs.passed && laneOverlap && zOverlap && !clearedHeight && this.invulnerableTimer <= 0) {
        if (this.hasShield) {
          this.hasShield = false;
          this.invulnerableTimer = 1.2;
          obs.passed = true;
          this.screenShake = 0.65;
          this.flashColor = '#5eead4';
          this.flashAlpha = 0.28;
          audioEngine.playShieldBreak();
          const proj = this.project(obsX, 1.3, Math.max(0.5, obs.z));
          if (proj.visible) {
            this.spawnBurst(proj.sx, proj.sy, '#5eead4', 24);
          }
          this.addCallout('Shield Saved You!', this.width * 0.5, this.height * 0.45, '#5eead4');
        } else {
          this.handleCrash();
          return;
        }
      }

      // Close-call detection: dodging closely past an obstacle in an adjacent lane or jumping over a barrier!
      if (!obs.closeCallChecked && obs.z < -0.65) {
        obs.closeCallChecked = true;
        const nearLane = Math.abs(pHead.x - obsX) < RUNNER_CONFIG.LANE_WIDTH * 1.18;
        const jumpedBarrier = obs.kind === 'barrier' && laneOverlap && pHead.y > 0.6;
        if (jumpedBarrier || (nearLane && !laneOverlap && Math.random() < 0.42)) {
          this.score += 50;
          this.combo += 1;
          this.comboTimer = 4;
          audioEngine.playCloseCall();
          this.addCallout('CLOSE CALL +50', this.width * 0.5, this.height * 0.54, '#5eead4');
          this.spawnBurst(this.width * 0.5, this.height * 0.72, '#5eead4', 12);
          if (this.elapsedTime - this.lastMemeTime > 5.5) {
            this.triggerMeme('closeCall');
          }
        }
      }
    }

    // Update collectibles
    for (const item of this.collectibles) {
      item.z -= deltaZ;
      item.spinPhase += dt * 4.5;
      if (item.collected) continue;

      const itemX = item.lane * RUNNER_CONFIG.LANE_WIDTH;
      const dxCol = Math.abs(pHead.x - itemX);
      const dzCol = Math.abs(item.z);
      const dyCol = Math.abs(pHead.y + 1.0 - item.y);

      if (dxCol < 1.12 && dzCol < 1.55 && dyCol < 1.65) {
        item.collected = true;
        const proj = this.project(itemX, item.y, Math.max(0.5, item.z));
        if (item.kind === 'shield') {
          this.hasShield = true;
          this.flashColor = '#5eead4';
          this.flashAlpha = 0.2;
          audioEngine.playShieldPickup();
          this.addCallout('DIYA SHIELD!', this.width * 0.5, this.height * 0.48, '#5eead4');
          if (proj.visible) this.spawnBurst(proj.sx, proj.sy, '#5eead4', 18);
        } else {
          this.coins += 1;
          this.combo += 1;
          this.comboTimer = 3.5;
          const bonus = 10 + Math.min(this.combo, 10) * 2;
          this.score += bonus;
          audioEngine.playCoin(this.combo);
          if (proj.visible) this.spawnBurst(proj.sx, proj.sy, '#fbbf24', 10);

          if (this.combo >= 12 && this.comboMemeCooldown <= 0 && this.elapsedTime - this.lastMemeTime > 5.5) {
            this.comboMemeCooldown = 14;
            audioEngine.playCombo();
            this.triggerMeme('combo');
          }
        }
      }
    }

    // Prune passed entities
    this.obstacles = this.obstacles.filter((o) => o.z > -8 && !o.passed);
    this.collectibles = this.collectibles.filter((c) => c.z > -6 && !c.collected);

    // Update particles & floating callouts
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const c of this.callouts) {
      c.y -= 48 * dt;
      c.life -= dt;
    }
    this.callouts = this.callouts.filter((c) => c.life > 0);

    // Push flowing scarf & subtle dual neon foot trail anchors
    const playerProj = this.project(this.playerX, this.playerY + 1.85, RUNNER_CONFIG.PLAYER_Z);
    if (playerProj.visible) {
      this.scarfTrail.unshift({ x: playerProj.sx, y: playerProj.sy });
      if (this.scarfTrail.length > 12) this.scarfTrail.pop();
    }

    const footL = this.project(this.playerX - 0.3, this.playerY + 0.16, RUNNER_CONFIG.PLAYER_Z);
    const footR = this.project(this.playerX + 0.3, this.playerY + 0.16, RUNNER_CONFIG.PLAYER_Z);
    if (footL.visible && footR.visible) {
      this.neonTrailLeft.unshift({ x: footL.sx, y: footL.sy });
      this.neonTrailRight.unshift({ x: footR.sx, y: footR.sy });
      if (this.neonTrailLeft.length > 9) this.neonTrailLeft.pop();
      if (this.neonTrailRight.length > 9) this.neonTrailRight.pop();
    }

    // Throttle HUD state push (~15Hz) so React stays feather-light at 60fps
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.065) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private spawnWave(): void {
    const lanes: Array<-1 | 0 | 1> = [-1, 0, 1];
    const spawnZ = RUNNER_CONFIG.VISIBLE_DEPTH;

    // Shuffle lanes cleanly to keep at least ONE lane guaranteed open/passable!
    for (let i = lanes.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }

    const obstacleCount = this.speed > 31 && Math.random() < 0.68 ? 2 : 1;
    const blockedLanes = lanes.slice(0, obstacleCount);
    const openLane = lanes[obstacleCount] ?? 0;

    for (const lane of blockedLanes) {
      const r = Math.random();
      const kind: ObstacleKind = r < 0.36 ? 'door' : r < 0.66 ? 'ghost' : 'barrier';
      this.obstacles.push({
        id: this.nextEntityId++,
        lane,
        z: spawnZ + (obstacleCount === 2 ? Math.random() * 2.5 : 0),
        kind,
        width: kind === 'barrier' ? 1.95 : 1.72,
        height: kind === 'barrier' ? 1.2 : kind === 'ghost' ? 2.55 : 3.25,
        passed: false,
        closeCallChecked: false,
        swayPhase: Math.random() * Math.PI * 2,
      });

      // Place an inviting jump arc of laddoos over low barriers!
      if (kind === 'barrier' && Math.random() < 0.65) {
        for (let k = -2; k <= 2; k += 1) {
          this.collectibles.push({
            id: this.nextEntityId++,
            lane,
            z: spawnZ + k * 2.4,
            y: 2.65 - Math.abs(k) * 0.45,
            kind: 'laddoo',
            collected: false,
            spinPhase: k * 0.5,
          });
        }
      }
    }

    // Spawn golden laddoo trail in the open safe lane
    if (Math.random() < 0.86) {
      const trailLen = 3 + Math.floor(Math.random() * 4);
      for (let i = 0; i < trailLen; i += 1) {
        this.collectibles.push({
          id: this.nextEntityId++,
          lane: openLane,
          z: spawnZ - 6 + i * 4.4,
          y: 0.82,
          kind: 'laddoo',
          collected: false,
          spinPhase: i * 0.45,
        });
      }
    }

    // Occasional floating Diya Shield pickup
    if (!this.hasShield && Math.random() < 0.085) {
      this.collectibles.push({
        id: this.nextEntityId++,
        lane: openLane,
        z: spawnZ + 12,
        y: 1.25,
        kind: 'shield',
        collected: false,
        spinPhase: 0,
      });
    }
  }

  private handleCrash(): void {
    this.isRunning = false;
    this.headReaction = 'crash';
    this.crashTimer = 1.2;
    this.screenShake = 1.05;
    this.flashColor = '#ef4444';
    this.flashAlpha = 0.38;
    audioEngine.playCrash();
    audioEngine.pauseMusic();

    const pProj = this.project(this.playerX, this.playerY + 1.2, 0);
    if (pProj.visible) {
      this.spawnBurst(pProj.sx, pProj.sy, '#f97316', 28);
      this.spawnBurst(pProj.sx, pProj.sy, '#fde047', 16);
    }

    const finalScore = Math.floor(this.score);
    if (finalScore > this.highScore) this.highScore = finalScore;
    this.emitHud();
    this.callbacks.onGameOver({
      score: finalScore,
      coins: this.coins,
      distance: Math.floor(this.scrollDistance),
    });
  }

  private triggerMeme(trigger: MemeTrigger): void {
    this.lastMemeTime = this.elapsedTime;
    this.callbacks.onMemeTrigger(trigger, Math.floor(this.score));
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 90 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 80,
        life: 0.4 + Math.random() * 0.35,
        maxLife: 0.75,
        size: 3 + Math.random() * 4.5,
        color,
      });
    }
  }

  private addCallout(text: string, x: number, y: number, color: string): void {
    this.callouts.push({ text, x, y, life: 0.95, maxLife: 0.95, color });
  }

  private emitHud(): void {
    const speedRatio =
      (this.speed - RUNNER_CONFIG.BASE_SPEED) /
      (RUNNER_CONFIG.MAX_SPEED - RUNNER_CONFIG.BASE_SPEED);
    this.callbacks.onHudUpdate({
      score: Math.floor(this.score),
      coins: this.coins,
      distance: Math.floor(this.scrollDistance),
      combo: this.combo,
      speedPercent: Math.round(speedRatio * 100),
      hasShield: this.hasShield,
      highScore: Math.max(this.highScore, Math.floor(this.score)),
      isMuted: audioEngine.getIsMuted(),
      songName: audioEngine.getSongName(),
    });
  }

  // ==================== RENDERING ====================

  private render(): void {
    const ctx = this.ctx;
    ctx.save();

    // Micro screen shake for impacts & shield breaks
    if (this.screenShake > 0.01) {
      const mag = this.screenShake * 10;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    this.drawSkyAndPalaceBackdrop(ctx);
    this.drawTrack(ctx);
    this.drawPalaceCorridorArches(ctx);
    this.drawDepthSortedEntities(ctx);
    this.drawSpeedLines(ctx);
    this.drawParticlesAndCallouts(ctx);

    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  private drawSkyAndPalaceBackdrop(ctx: CanvasRenderingContext2D): void {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#070615');
    grad.addColorStop(0.36, '#130e2b');
    grad.addColorStop(0.46, '#191334');
    grad.addColorStop(1, '#080614');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Generated moonlit haunted Rajasthani haveli horizon image with smooth parallax sway
    if (this.backdropLoaded && this.backdropImg) {
      const img = this.backdropImg;
      const horizonBottom = this.height * 0.56;
      const imgAspect = img.width / img.height;
      const targetH = horizonBottom * 1.14;
      const targetW = Math.max(this.width * 1.12, targetH * imgAspect);
      const drift = Math.sin(this.elapsedTime * 0.14) * 14;
      const offsetX = (this.width - targetW) * 0.5 - this.playerX * 11 + drift;
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.drawImage(img, offsetX, -14, targetW, targetH);
      ctx.restore();

      // Atmospheric soft moonlight shafts radiating gently from the center full moon
      const moonX = this.width * 0.5 - this.playerX * 5 + drift * 0.4;
      const moonY = this.height * 0.16;
      ctx.save();
      const rayGrad = ctx.createRadialGradient(moonX, moonY, 16, moonX, moonY, this.width * 0.44);
      rayGrad.addColorStop(0, 'rgba(254, 249, 195, 0.16)');
      rayGrad.addColorStop(0.35, 'rgba(94, 234, 212, 0.08)');
      rayGrad.addColorStop(1, 'rgba(13, 10, 29, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.arc(moonX, moonY, this.width * 0.44, 0, Math.PI * 2);
      ctx.fill();

      // Sweeping diagonal moonlight beams
      ctx.globalAlpha = 0.085;
      for (const spread of [-0.22, 0, 0.22]) {
        const beamGrad = ctx.createLinearGradient(moonX, moonY, moonX + spread * this.width * 1.4, this.height * 0.55);
        beamGrad.addColorStop(0, '#fef9c3');
        beamGrad.addColorStop(0.6, '#5eead4');
        beamGrad.addColorStop(1, 'rgba(94, 234, 212, 0)');
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(moonX - 18, moonY);
        ctx.lineTo(moonX + 18, moonY);
        ctx.lineTo(moonX + spread * this.width * 1.55 + 90, this.height * 0.55);
        ctx.lineTo(moonX + spread * this.width * 1.55 - 90, this.height * 0.55);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Deep midnight-indigo horizon mist blending palace seamlessly into the glossy track
      const mist = ctx.createLinearGradient(0, this.height * 0.26, 0, this.height * 0.45);
      mist.addColorStop(0, 'rgba(10, 8, 26, 0)');
      mist.addColorStop(0.65, 'rgba(14, 11, 32, 0.62)');
      mist.addColorStop(1, 'rgba(13, 10, 30, 0.96)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, this.height * 0.26, this.width, this.height * 0.2);
    }

    // Floating royal dust motes & spectral teal sparks with subtle parallax drift
    for (const e of this.embers) {
      const parallax = e.size > 3 ? 18 : 7;
      const ex = (e.x * this.width - this.playerX * parallax + Math.sin(e.phase) * 20 + this.width * 2) % this.width;
      const ey = e.y * this.height;
      const alpha = 0.24 + Math.sin(e.phase * 1.6) * 0.22;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = e.color;
      ctx.shadowColor = e.color;
      ctx.shadowBlur = e.size * 3.2;
      ctx.beginPath();
      ctx.arc(ex, ey, e.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawTrack(ctx: CanvasRenderingContext2D): void {
    const halfTrack = RUNNER_CONFIG.LANE_WIDTH * 1.64;
    const zNear = -4.5;
    const zFar = RUNNER_CONFIG.VISIBLE_DEPTH;

    const pNL = this.project(-halfTrack, 0, zNear);
    const pNR = this.project(halfTrack, 0, zNear);
    const pFL = this.project(-halfTrack, 0, zFar);
    const pFR = this.project(halfTrack, 0, zFar);
    if (!pNL.visible || !pFL.visible) return;

    // Glossy royal midnight marble base slab
    const floorGrad = ctx.createLinearGradient(0, pFL.sy, 0, this.height);
    floorGrad.addColorStop(0, '#0d0a20');
    floorGrad.addColorStop(0.28, '#171133');
    floorGrad.addColorStop(0.65, '#1d153d');
    floorGrad.addColorStop(1, '#0e0a21');
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.moveTo(pFL.sx, pFL.sy);
    ctx.lineTo(pFR.sx, pFR.sy);
    ctx.lineTo(pNR.sx, pNR.sy);
    ctx.lineTo(pNL.sx, pNL.sy);
    ctx.closePath();
    ctx.fill();

    // Alternating beveled marble tiles & subtle glossy reflections per lane
    const tileSpacing = 5.5;
    const offset = this.scrollDistance % tileSpacing;
    const tileIndexBase = Math.floor(this.scrollDistance / tileSpacing);
    const laneBounds = [
      -halfTrack,
      -RUNNER_CONFIG.LANE_WIDTH * 0.5,
      RUNNER_CONFIG.LANE_WIDTH * 0.5,
      halfTrack,
    ];

    let rowCounter = 0;
    for (let z = zFar - offset; z >= zNear; z -= tileSpacing) {
      const zNext = Math.max(zNear, z - tileSpacing);
      const rowParity = (tileIndexBase - rowCounter) % 2 === 0;
      rowCounter += 1;

      const depthAlpha = Math.max(0.05, Math.min(0.45, 1.05 - z / zFar));

      // Per-tile checkerboard marble gloss
      for (let li = 0; li < 3; li += 1) {
        const x1 = laneBounds[li];
        const x2 = laneBounds[li + 1];
        const a = this.project(x1, 0, z);
        const b = this.project(x2, 0, z);
        const c = this.project(x2, 0, zNext);
        const d = this.project(x1, 0, zNext);
        if (!a.visible || !d.visible) continue;

        const alt = (rowParity ? li : li + 1) % 2 === 0;
        if (li === 1) {
          // Royal center runner inlay with subtle sapphire/midnight sheen
          ctx.fillStyle = alt
            ? `rgba(45, 212, 191, ${depthAlpha * 0.14})`
            : `rgba(251, 191, 36, ${depthAlpha * 0.08})`;
        } else {
          ctx.fillStyle = alt
            ? `rgba(148, 163, 255, ${depthAlpha * 0.09})`
            : `rgba(9, 7, 22, ${depthAlpha * 0.16})`;
        }

        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.lineTo(c.sx, c.sy);
        ctx.lineTo(d.sx, d.sy);
        ctx.closePath();
        ctx.fill();

        // Warm golden diya specular reflection along outer marble lanes
        if (li !== 1 && alt && z < 75) {
          const rMidX = (a.sx + b.sx + c.sx + d.sx) * 0.25;
          const rMidY = (a.sy + b.sy + c.sy + d.sy) * 0.25;
          ctx.fillStyle = `rgba(251, 191, 36, ${depthAlpha * 0.11})`;
          ctx.beginPath();
          ctx.ellipse(rMidX, rMidY, Math.max(4, Math.abs(b.sx - a.sx) * 0.34), Math.max(2, Math.abs(d.sy - a.sy) * 0.18), 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Crisp inlaid gold-teal horizontal marble joint
      const lEnd = this.project(-halfTrack, 0, z);
      const rEnd = this.project(halfTrack, 0, z);
      if (lEnd.visible && rEnd.visible) {
        ctx.strokeStyle = rowParity
          ? `rgba(251, 191, 36, ${depthAlpha * 0.58})`
          : `rgba(94, 234, 212, ${depthAlpha * 0.34})`;
        ctx.lineWidth = Math.max(0.8, lEnd.scale * 0.055);
        ctx.beginPath();
        ctx.moveTo(lEnd.sx, lEnd.sy);
        ctx.lineTo(rEnd.sx, rEnd.sy);
        ctx.stroke();
      }
    }

    // Subtle moonlight sheen running straight down the center horizon
    const sheenGrad = ctx.createLinearGradient(this.width * 0.5, pFL.sy, this.width * 0.5, this.height);
    sheenGrad.addColorStop(0, 'rgba(94, 234, 212, 0.18)');
    sheenGrad.addColorStop(0.42, 'rgba(254, 240, 138, 0.08)');
    sheenGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = sheenGrad;
    ctx.beginPath();
    ctx.moveTo(pFL.sx + (pFR.sx - pFL.sx) * 0.32, pFL.sy);
    ctx.lineTo(pFR.sx - (pFR.sx - pFL.sx) * 0.32, pFR.sy);
    ctx.lineTo(pNR.sx - (pNR.sx - pNL.sx) * 0.25, pNR.sy);
    ctx.lineTo(pNL.sx + (pNR.sx - pNL.sx) * 0.25, pNL.sy);
    ctx.closePath();
    ctx.fill();

    // Dual-core glowing neon gold lane dividers
    const laneDividers = [-RUNNER_CONFIG.LANE_WIDTH * 0.5, RUNNER_CONFIG.LANE_WIDTH * 0.5];
    for (const lx of laneDividers) {
      const p1 = this.project(lx, 0.02, zNear);
      const p2 = this.project(lx, 0.02, zFar);
      // Outer amber halo
      const haloGrad = ctx.createLinearGradient(0, p2.sy, 0, p1.sy);
      haloGrad.addColorStop(0, 'rgba(245, 158, 11, 0.12)');
      haloGrad.addColorStop(0.55, 'rgba(245, 158, 11, 0.52)');
      haloGrad.addColorStop(1, 'rgba(251, 191, 36, 0.85)');
      ctx.strokeStyle = haloGrad;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(p2.sx, p2.sy);
      ctx.lineTo(p1.sx, p1.sy);
      ctx.stroke();

      // Bright crisp inner ivory core
      ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(p2.sx, p2.sy);
      ctx.lineTo(p1.sx, p1.sy);
      ctx.stroke();
    }

    // Outer raised royal marble curbs with glowing spectral teal + gold edge
    for (const bx of [-halfTrack, halfTrack]) {
      const p1 = this.project(bx, 0.1, zNear);
      const p2 = this.project(bx, 0.1, zFar);
      const p1b = this.project(bx + (bx < 0 ? -0.35 : 0.35), 0.18, zNear);
      const p2b = this.project(bx + (bx < 0 ? -0.35 : 0.35), 0.18, zFar);

      ctx.fillStyle = '#1b1433';
      ctx.beginPath();
      ctx.moveTo(p2.sx, p2.sy);
      ctx.lineTo(p2b.sx, p2b.sy);
      ctx.lineTo(p1b.sx, p1b.sy);
      ctx.lineTo(p1.sx, p1.sy);
      ctx.closePath();
      ctx.fill();

      const curbGrad = ctx.createLinearGradient(0, p2.sy, 0, p1.sy);
      curbGrad.addColorStop(0, 'rgba(94, 234, 212, 0.18)');
      curbGrad.addColorStop(0.55, 'rgba(45, 212, 191, 0.88)');
      curbGrad.addColorStop(1, 'rgba(253, 224, 71, 0.98)');
      ctx.strokeStyle = curbGrad;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(p2.sx, p2.sy);
      ctx.lineTo(p1.sx, p1.sy);
      ctx.stroke();
    }

    // Subtle target lane highlight glow directly ahead of the runner
    if (this.isRunning) {
      const lx = this.targetLane * RUNNER_CONFIG.LANE_WIDTH;
      const hw = RUNNER_CONFIG.LANE_WIDTH * 0.44;
      const h1 = this.project(lx - hw, 0.03, -1.5);
      const h2 = this.project(lx + hw, 0.03, -1.5);
      const h3 = this.project(lx + hw, 0.03, 20);
      const h4 = this.project(lx - hw, 0.03, 20);
      if (h1.visible && h3.visible) {
        const lg = ctx.createLinearGradient(0, h3.sy, 0, h1.sy);
        lg.addColorStop(0, 'rgba(94, 234, 212, 0)');
        lg.addColorStop(0.6, 'rgba(251, 191, 36, 0.08)');
        lg.addColorStop(1, 'rgba(251, 191, 36, 0.19)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(h4.sx, h4.sy);
        ctx.lineTo(h3.sx, h3.sy);
        ctx.lineTo(h2.sx, h2.sy);
        ctx.lineTo(h1.sx, h1.sy);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  private drawPalaceCorridorArches(ctx: CanvasRenderingContext2D): void {
    const halfTrack = RUNNER_CONFIG.LANE_WIDTH * 1.92;
    const archSpacing = 14;
    const offset = this.scrollDistance % archSpacing;

    for (let z = RUNNER_CONFIG.VISIBLE_DEPTH - offset; z >= 2; z -= archSpacing) {
      const fade = Math.max(0.1, Math.min(1, 1.05 - z / RUNNER_CONFIG.VISIBLE_DEPTH));
      const pL = this.project(-halfTrack, 0, z);
      const pLT = this.project(-halfTrack, 6.5, z);
      const pR = this.project(halfTrack, 0, z);
      const pRT = this.project(halfTrack, 6.5, z);
      if (!pL.visible || !pR.visible) continue;

      const pillarW = Math.max(5, pL.scale * 0.72);
      const pillarH = pL.sy - pLT.sy;

      ctx.save();
      ctx.globalAlpha = fade;

      // Deep midnight carved sandstone pillars with subtle bevel highlight
      const leftGrad = ctx.createLinearGradient(pL.sx - pillarW, pLT.sy, pL.sx + pillarW * 0.1, pLT.sy);
      leftGrad.addColorStop(0, '#0f0b20');
      leftGrad.addColorStop(0.7, '#22183c');
      leftGrad.addColorStop(1, '#312352');
      ctx.fillStyle = leftGrad;
      ctx.fillRect(pL.sx - pillarW * 0.92, pLT.sy, pillarW, pillarH);

      const rightGrad = ctx.createLinearGradient(pR.sx - pillarW * 0.1, pRT.sy, pR.sx + pillarW, pRT.sy);
      rightGrad.addColorStop(0, '#312352');
      rightGrad.addColorStop(0.3, '#22183c');
      rightGrad.addColorStop(1, '#0f0b20');
      ctx.fillStyle = rightGrad;
      ctx.fillRect(pR.sx - pillarW * 0.08, pRT.sy, pillarW, pillarH);

      // Ornate carved plinth base
      ctx.fillStyle = '#2d204a';
      ctx.fillRect(pL.sx - pillarW * 1.04, pL.sy - pillarH * 0.1, pillarW * 1.24, pillarH * 0.1);
      ctx.fillRect(pR.sx - pillarW * 0.2, pR.sy - pillarH * 0.1, pillarW * 1.24, pillarH * 0.1);

      // Dual-tone gold & spectral teal inlaid pillar strip facing track
      ctx.fillStyle = 'rgba(251, 191, 36, 0.78)';
      ctx.fillRect(pL.sx + pillarW * 0.01, pLT.sy, Math.max(1.4, pillarW * 0.11), pillarH);
      ctx.fillRect(pR.sx - pillarW * 0.12, pRT.sy, Math.max(1.4, pillarW * 0.11), pillarH);

      ctx.fillStyle = 'rgba(94, 234, 212, 0.55)';
      ctx.fillRect(pL.sx - pillarW * 0.12, pLT.sy + pillarH * 0.14, Math.max(1, pillarW * 0.06), pillarH * 0.68);
      ctx.fillRect(pR.sx + pillarW * 0.06, pRT.sy + pillarH * 0.14, Math.max(1, pillarW * 0.06), pillarH * 0.68);

      // Overhead palace scalloped double arch with subtle teal glow
      const archMidX = (pL.sx + pR.sx) * 0.5;
      const archPeakY = pLT.sy - pL.scale * 1.55;
      ctx.strokeStyle = 'rgba(94, 234, 212, 0.22)';
      ctx.lineWidth = Math.max(2.6, pL.scale * 0.34);
      ctx.beginPath();
      ctx.moveTo(pL.sx, pLT.sy + pL.scale * 0.7);
      ctx.quadraticCurveTo(archMidX, archPeakY, pR.sx, pRT.sy + pR.scale * 0.7);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(251, 191, 36, 0.56)';
      ctx.lineWidth = Math.max(1.2, pL.scale * 0.12);
      ctx.beginPath();
      ctx.moveTo(pL.sx, pLT.sy + pL.scale * 0.7);
      ctx.quadraticCurveTo(archMidX, archPeakY, pR.sx, pRT.sy + pR.scale * 0.7);
      ctx.stroke();

      // Flickering brass diya torches mounted on each pillar
      const flicker = 0.85 + Math.sin(this.elapsedTime * 11 + z) * 0.15;
      const diyaR = Math.max(2.2, pL.scale * 0.32 * flicker);
      const diyaLY = pL.sy - pillarH * 0.44;
      const diyaRY = pR.sy - pillarH * 0.44;

      for (const [dx, dy] of [
        [pL.sx + pillarW * 0.22, diyaLY],
        [pR.sx - pillarW * 0.22, diyaRY],
      ]) {
        const glow = ctx.createRadialGradient(dx, dy, 0, dx, dy, diyaR * 4.8);
        glow.addColorStop(0, 'rgba(254, 240, 138, 0.96)');
        glow.addColorStop(0.32, 'rgba(245, 158, 11, 0.42)');
        glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(dx, dy, diyaR * 4.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(dx, dy, diyaR * 0.62, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawDepthSortedEntities(ctx: CanvasRenderingContext2D): void {
    type DrawItem = { z: number; draw: () => void };
    const queue: DrawItem[] = [];

    for (const obs of this.obstacles) {
      if (obs.z > -3 && obs.z < RUNNER_CONFIG.VISIBLE_DEPTH) {
        queue.push({ z: obs.z, draw: () => this.drawObstacle(ctx, obs) });
      }
    }

    for (const col of this.collectibles) {
      if (!col.collected && col.z > -2 && col.z < RUNNER_CONFIG.VISIBLE_DEPTH) {
        queue.push({ z: col.z, draw: () => this.drawCollectible(ctx, col) });
      }
    }

    // Player sits at z = 0
    queue.push({ z: RUNNER_CONFIG.PLAYER_Z, draw: () => this.drawPlayer(ctx) });

    // Painter's algorithm: farthest first, closest last
    queue.sort((a, b) => b.z - a.z);
    for (const item of queue) {
      item.draw();
    }
  }

  private drawObstacle(ctx: CanvasRenderingContext2D, obs: Obstacle): void {
    const x = obs.lane * RUNNER_CONFIG.LANE_WIDTH;
    const base = this.project(x, 0, obs.z);
    if (!base.visible) return;

    const w = obs.width * base.scale;
    const h = obs.height * base.scale;
    const fade = Math.max(0.2, Math.min(1, 1.15 - obs.z / RUNNER_CONFIG.VISIBLE_DEPTH));

    ctx.save();
    ctx.globalAlpha = fade;

    // Ground contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.ellipse(base.sx, base.sy, w * 0.56, Math.max(3, base.scale * 0.24), 0, 0, Math.PI * 2);
    ctx.fill();

    if (obs.kind === 'door') {
      // Haunted carved crimson/teak haveli double door
      const rattle = obs.z < 24 ? Math.sin(obs.swayPhase * 4) * (base.scale * 0.04) : 0;
      const left = base.sx - w * 0.5 + rattle;
      const top = base.sy - h;

      // Outer stone doorway frame
      ctx.fillStyle = '#3b1d2e';
      ctx.fillRect(left - w * 0.08, top - h * 0.05, w * 1.16, h * 1.05);

      // Door panels
      const dg = ctx.createLinearGradient(left, top, left + w, top + h);
      dg.addColorStop(0, '#7f1d1d');
      dg.addColorStop(0.5, '#4c0519');
      dg.addColorStop(1, '#2a0814');
      ctx.fillStyle = dg;
      ctx.fillRect(left, top, w, h);

      // Center seam & gold studs
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = Math.max(1.5, base.scale * 0.08);
      ctx.strokeRect(left, top, w, h);
      ctx.beginPath();
      ctx.moveTo(base.sx + rattle, top);
      ctx.lineTo(base.sx + rattle, base.sy);
      ctx.stroke();

      // Brass circular knockers
      ctx.strokeStyle = '#fde047';
      const knockerY = top + h * 0.54;
      for (const offset of [-w * 0.14, w * 0.14]) {
        ctx.beginPath();
        ctx.arc(base.sx + rattle + offset, knockerY, Math.max(2, w * 0.08), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Eerie glowing eyes peeking from keyhole transom
      const eyeY = top + h * 0.24;
      const eyeR = Math.max(1.8, w * 0.065);
      ctx.fillStyle = '#fef08a';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(base.sx + rattle - w * 0.16, eyeY, eyeR, 0, Math.PI * 2);
      ctx.arc(base.sx + rattle + w * 0.16, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (obs.kind === 'ghost') {
      // Spectral floating Bhool Bhulaiyaa ghost
      const hoverY = Math.sin(obs.swayPhase) * 0.28;
      const gTop = this.project(x, obs.height + hoverY, obs.z);
      const centerY = (base.sy + gTop.sy) * 0.5;
      const gw = w * 0.88;
      const gh = h * 0.92;

      // Spectral teal-jade glow aura
      const aura = ctx.createRadialGradient(base.sx, centerY, gw * 0.1, base.sx, centerY, gw * 0.95);
      aura.addColorStop(0, 'rgba(94, 234, 212, 0.55)');
      aura.addColorStop(0.6, 'rgba(20, 184, 166, 0.22)');
      aura.addColorStop(1, 'rgba(20, 184, 166, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(base.sx, centerY, gw * 0.95, 0, Math.PI * 2);
      ctx.fill();

      // Billowing ghost sheet body
      const bodyGrad = ctx.createLinearGradient(base.sx, gTop.sy, base.sx, base.sy);
      bodyGrad.addColorStop(0, '#ecfeff');
      bodyGrad.addColorStop(0.55, '#5eead4');
      bodyGrad.addColorStop(1, 'rgba(13, 148, 136, 0.18)');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(base.sx, gTop.sy + gw * 0.42, gw * 0.42, Math.PI, 0, false);
      ctx.lineTo(base.sx + gw * 0.48, base.sy - gh * 0.12);
      const wave = Math.sin(obs.swayPhase * 2) * gw * 0.08;
      ctx.quadraticCurveTo(base.sx + gw * 0.24, base.sy - gh * 0.24 + wave, base.sx, base.sy - gh * 0.05);
      ctx.quadraticCurveTo(base.sx - gw * 0.24, base.sy - gh * 0.24 - wave, base.sx - gw * 0.48, base.sy - gh * 0.12);
      ctx.closePath();
      ctx.fill();

      // Glowing hollow comic-spooky eyes & O mouth
      ctx.fillStyle = '#082f49';
      const ey = gTop.sy + gw * 0.42;
      ctx.beginPath();
      ctx.ellipse(base.sx - gw * 0.15, ey, gw * 0.075, gw * 0.1, 0, 0, Math.PI * 2);
      ctx.ellipse(base.sx + gw * 0.15, ey, gw * 0.075, gw * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(base.sx, ey + gw * 0.18, gw * 0.065, gw * 0.085, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Low carved marigold barricade — clearly jumpable!
      const left = base.sx - w * 0.5;
      const top = base.sy - h;

      // Side wooden posts
      ctx.fillStyle = '#92400e';
      ctx.fillRect(left, top, w * 0.12, h);
      ctx.fillRect(left + w * 0.88, top, w * 0.12, h);

      // Striped glowing horizontal barrier beam
      const bg = ctx.createLinearGradient(left, top, left + w, top);
      bg.addColorStop(0, '#f59e0b');
      bg.addColorStop(0.25, '#dc2626');
      bg.addColorStop(0.5, '#fbbf24');
      bg.addColorStop(0.75, '#dc2626');
      bg.addColorStop(1, '#f59e0b');
      ctx.fillStyle = bg;
      ctx.fillRect(left, top + h * 0.12, w, h * 0.34);

      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = Math.max(1.2, base.scale * 0.06);
      ctx.strokeRect(left, top + h * 0.12, w, h * 0.34);

      // Subtle marigold chevron jump cue above the barrier
      const cueY = top - h * (0.28 + Math.sin(this.elapsedTime * 7) * 0.08);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.88)';
      ctx.lineWidth = Math.max(1.5, base.scale * 0.08);
      ctx.beginPath();
      ctx.moveTo(base.sx - w * 0.14, cueY + h * 0.12);
      ctx.lineTo(base.sx, cueY);
      ctx.lineTo(base.sx + w * 0.14, cueY + h * 0.12);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawCollectible(ctx: CanvasRenderingContext2D, col: Collectible): void {
    const x = col.lane * RUNNER_CONFIG.LANE_WIDTH;
    const bob = Math.sin(col.spinPhase) * 0.18;
    const p = this.project(x, col.y + bob, col.z);
    const ground = this.project(x, 0, col.z);
    if (!p.visible || !ground.visible) return;

    const r = Math.max(3, p.scale * (col.kind === 'shield' ? 0.56 : 0.42));

    // Ground glow shadow
    ctx.fillStyle = col.kind === 'shield' ? 'rgba(94, 234, 212, 0.32)' : 'rgba(251, 191, 36, 0.3)';
    ctx.beginPath();
    ctx.ellipse(ground.sx, ground.sy, r * 0.9, Math.max(2, r * 0.28), 0, 0, Math.PI * 2);
    ctx.fill();

    if (col.kind === 'shield') {
      // Glowing Diya Shield Relic
      const glow = ctx.createRadialGradient(p.sx, p.sy, r * 0.1, p.sx, p.sy, r * 1.9);
      glow.addColorStop(0, 'rgba(153, 246, 228, 0.95)');
      glow.addColorStop(0.5, 'rgba(20, 184, 166, 0.42)');
      glow.addColorStop(1, 'rgba(20, 184, 166, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ccfbf1';
      ctx.lineWidth = Math.max(2, r * 0.18);
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, r * 0.85, 0, Math.PI * 2);
      ctx.stroke();

      // Golden inner flame
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(p.sx, p.sy - r * 0.55);
      ctx.quadraticCurveTo(p.sx + r * 0.38, p.sy + r * 0.15, p.sx, p.sy + r * 0.45);
      ctx.quadraticCurveTo(p.sx - r * 0.38, p.sy + r * 0.15, p.sx, p.sy - r * 0.55);
      ctx.fill();
      return;
    }

    // Glowing Golden Laddoo / Coin
    const glow = ctx.createRadialGradient(p.sx, p.sy, r * 0.15, p.sx, p.sy, r * 1.75);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    glow.addColorStop(0.45, 'rgba(245, 158, 11, 0.45)');
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, r * 1.75, 0, Math.PI * 2);
    ctx.fill();

    const spinX = 0.72 + Math.abs(Math.cos(col.spinPhase)) * 0.28;
    const lg = ctx.createRadialGradient(p.sx - r * 0.25, p.sy - r * 0.25, r * 0.1, p.sx, p.sy, r);
    lg.addColorStop(0, '#fef9c3');
    lg.addColorStop(0.55, '#f59e0b');
    lg.addColorStop(1, '#b45309');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.ellipse(p.sx, p.sy, r * spinX, r, 0, 0, Math.PI * 2);
    ctx.fill();

    // Specular laddoo texture sparkles
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(p.sx - r * 0.22 * spinX, p.sy - r * 0.25, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    const ground = this.project(this.playerX, 0, RUNNER_CONFIG.PLAYER_Z);
    const bodyBase = this.project(this.playerX, this.playerY, RUNNER_CONFIG.PLAYER_Z);
    if (!ground.visible || !bodyBase.visible) return;

    const s = bodyBase.scale;
    const isCrashed = this.headReaction === 'crash';
    const stride = this.isJumping ? 0.85 : Math.sin(this.runPhase);
    const counterStride = this.isJumping ? -0.6 : Math.sin(this.runPhase + Math.PI);
    const bounce = this.isJumping || isCrashed ? 0 : Math.abs(Math.cos(this.runPhase)) * 0.14 * s;
    const squashX = this.squashTimer > 0 ? 1.18 : 1;
    const squashY = this.squashTimer > 0 ? 0.84 : 1;

    // Ground contact shadow with subtle royal gold-teal echo ring
    const shadowScale = Math.max(0.32, 1 - this.playerY * 0.16);
    ctx.save();
    const shadowGrad = ctx.createRadialGradient(
      ground.sx,
      ground.sy,
      s * 0.1,
      ground.sx,
      ground.sy,
      s * 0.92 * shadowScale
    );
    shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.7)');
    shadowGrad.addColorStop(0.65, 'rgba(9, 7, 22, 0.42)');
    shadowGrad.addColorStop(1, 'rgba(94, 234, 212, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(ground.sx, ground.sy, s * 0.92 * shadowScale, s * 0.28 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle grounded neon aura ring beneath runner
    ctx.strokeStyle = this.hasShield
      ? `rgba(94, 234, 212, ${0.42 * shadowScale})`
      : `rgba(251, 191, 36, ${0.28 * shadowScale})`;
    ctx.lineWidth = Math.max(1.4, s * 0.045);
    ctx.beginPath();
    ctx.ellipse(ground.sx, ground.sy, s * 0.78 * shadowScale, s * 0.22 * shadowScale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Dual neon foot motion trails (warm gold + spectral teal)
    if (this.isRunning && this.neonTrailLeft.length > 2) {
      const drawFootTrail = (pts: Array<{ x: number; y: number }>, color: string) => {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        for (let i = 0; i < pts.length - 1; i += 1) {
          const ratio = 1 - i / pts.length;
          ctx.globalAlpha = ratio * 0.48;
          ctx.lineWidth = Math.max(1.5, s * 0.14 * ratio);
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y + i * 2.5);
          ctx.lineTo(pts[i + 1].x, pts[i + 1].y + (i + 1) * 2.5);
          ctx.stroke();
        }
        ctx.restore();
      };
      drawFootTrail(this.neonTrailLeft, '#fbbf24');
      drawFootTrail(this.neonTrailRight, '#5eead4');
    }

    // Flowing Bollywood scarf / dupatta neon ribbon trail
    if (this.scarfTrail.length > 2 && this.isRunning) {
      ctx.save();
      ctx.strokeStyle = this.character.scarfColor;
      ctx.shadowColor = this.character.scarfColor;
      ctx.shadowBlur = 10;
      ctx.lineCap = 'round';
      for (let i = 0; i < this.scarfTrail.length - 1; i += 1) {
        const pt = this.scarfTrail[i];
        const next = this.scarfTrail[i + 1];
        const ratio = 1 - i / this.scarfTrail.length;
        ctx.globalAlpha = ratio * 0.7;
        ctx.lineWidth = Math.max(2, s * 0.22 * ratio);
        ctx.beginPath();
        ctx.moveTo(pt.x + Math.sin(this.elapsedTime * 15 + i) * 5, pt.y + i * 2.2);
        ctx.lineTo(next.x + Math.sin(this.elapsedTime * 15 + i + 1) * 5, next.y + (i + 1) * 2.2);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(bodyBase.sx, bodyBase.sy - bounce);
    ctx.rotate(this.laneTilt + (isCrashed ? -0.18 : 0));
    ctx.scale(squashX, squashY);

    if (this.invulnerableTimer > 0 && Math.floor(this.invulnerableTimer * 14) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    // Active Diya Shield protective aura bubble
    if (this.hasShield) {
      const bubbleR = s * 1.78;
      const sg = ctx.createRadialGradient(0, -s * 1.55, bubbleR * 0.45, 0, -s * 1.55, bubbleR);
      sg.addColorStop(0, 'rgba(94, 234, 212, 0.04)');
      sg.addColorStop(0.82, 'rgba(94, 234, 212, 0.28)');
      sg.addColorStop(1, 'rgba(204, 251, 241, 0.78)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, -s * 1.55, bubbleR, 0, Math.PI * 2);
      ctx.fill();
    }

    // ---- Articulated Multi-Segment Running & Jumping Limbs ----
    const drawLeg = (hipX: number, phaseVal: number, isBack: boolean) => {
      const hipY = -s * 0.92;
      const kneeX = hipX + (isBack ? -0.04 : 0.04) * s;
      const lift = Math.max(0, phaseVal);
      const kneeY = hipY + s * (this.isJumping ? 0.28 : 0.42 - lift * 0.18);
      const footX = hipX + phaseVal * s * 0.08;
      const footY = this.isJumping
        ? kneeY + s * 0.3 - lift * 0.12
        : -s * 0.12 - lift * s * 0.26;

      ctx.strokeStyle = isBack ? '#1c1230' : this.character.outfitSecondary;
      ctx.lineWidth = s * 0.25;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();

      // Royal gold-trimmed mojari sneaker
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(footX, footY + s * 0.04, s * 0.18, s * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.ellipse(footX, footY + s * 0.07, s * 0.15, s * 0.045, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    // Draw legs behind torso for clean depth
    drawLeg(-s * 0.22, stride, stride < 0);
    drawLeg(s * 0.22, counterStride, counterStride < 0);

    // Expressive sculpted torso (slight counter-twist on strides)
    const torsoTwist = this.isJumping ? 0 : Math.sin(this.runPhase) * 0.035;
    ctx.save();
    ctx.rotate(torsoTwist);

    const torsoGrad = ctx.createLinearGradient(-s * 0.5, -s * 1.98, s * 0.5, -s * 0.78);
    torsoGrad.addColorStop(0, this.character.outfitPrimary);
    torsoGrad.addColorStop(1, this.character.outfitSecondary);
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    ctx.roundRect(-s * 0.48, -s * 1.96, s * 0.96, s * 1.18, s * 0.28);
    ctx.fill();

    // Embroidered royal kurta center placket & gold border trim
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.lineWidth = Math.max(1.4, s * 0.055);
    ctx.beginPath();
    ctx.roundRect(-s * 0.48, -s * 1.96, s * 0.96, s * 1.18, s * 0.28);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -s * 1.84);
    ctx.lineTo(0, -s * 1.16);
    ctx.stroke();

    // Subtle sash belt accentuating waist silhouette
    ctx.fillStyle = this.character.scarfColor;
    ctx.beginPath();
    ctx.roundRect(-s * 0.49, -s * 1.1, s * 0.98, s * 0.14, s * 0.06);
    ctx.fill();

    // Articulated multi-segment swinging arms
    const drawArm = (shoulderX: number, side: -1 | 1, phaseVal: number) => {
      const shoulderY = -s * 1.72;
      const elbowX = shoulderX + side * s * 0.24;
      const elbowY = shoulderY + s * (this.isJumping ? -0.18 : 0.34 - phaseVal * 0.18);
      const handX = elbowX + side * s * (this.isJumping ? 0.16 : 0.04);
      const handY = elbowY + s * (this.isJumping ? -0.28 : 0.28 - phaseVal * 0.22);

      ctx.strokeStyle = this.character.outfitPrimary;
      ctx.lineWidth = s * 0.22;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(shoulderX, shoulderY);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(handX, handY);
      ctx.stroke();

      // Gold bangle cuff + hand
      ctx.fillStyle = this.character.skinTone;
      ctx.beginPath();
      ctx.arc(handX, handY, s * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = Math.max(1.2, s * 0.045);
      ctx.beginPath();
      ctx.arc(handX, handY, s * 0.1, 0, Math.PI * 2);
      ctx.stroke();
    };

    drawArm(-s * 0.46, -1, -stride);
    drawArm(s * 0.46, 1, -counterStride);

    ctx.restore(); // end torso twist

    // ---- Seamless Neck & Glowing Gold Collar ----
    const headPivotY = -s * 1.94;
    ctx.save();
    ctx.translate(0, headPivotY + this.headBob * 0.35);
    ctx.rotate(this.headTilt + (isCrashed ? 0.28 : 0));

    // Sculpted neck linking shoulders into the oval head seamlessly
    const neckGrad = ctx.createLinearGradient(0, -s * 0.24, 0, s * 0.08);
    neckGrad.addColorStop(0, this.character.skinTone);
    neckGrad.addColorStop(1, '#4c1d11');
    ctx.fillStyle = neckGrad;
    ctx.beginPath();
    ctx.roundRect(-s * 0.2, -s * 0.26, s * 0.4, s * 0.32, s * 0.12);
    ctx.fill();

    // Draped scarf collar wrap & glowing embroidered gold neck rim
    ctx.fillStyle = this.character.scarfColor;
    ctx.beginPath();
    ctx.ellipse(0, s * 0.01, s * 0.52, s * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = '#fde047';
    ctx.shadowColor = isCrashed ? '#ef4444' : '#f59e0b';
    ctx.shadowBlur = isCrashed ? 18 : 10;
    ctx.lineWidth = Math.max(2, s * 0.065);
    ctx.beginPath();
    ctx.ellipse(0, s * 0.01, s * 0.44, s * 0.12, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.restore();

    // ---- Rounded Oval Friend Face Portrait (True Cover-Scaling!) ----
    const headCenterY = -s * 0.64;
    const headRx = s * 0.52;
    const headRy = s * 0.62;
    const ringColor = isCrashed
      ? '#f87171'
      : this.headReaction === 'jump'
        ? '#5eead4'
        : '#fbbf24';

    // Outer luminous collar-matched halo
    ctx.save();
    ctx.shadowColor = ringColor;
    ctx.shadowBlur = isCrashed ? 20 : 14;
    ctx.fillStyle = ringColor;
    ctx.beginPath();
    ctx.ellipse(0, headCenterY, headRx + s * 0.065, headRy + s * 0.065, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Clip to rounded oval portrait
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, headCenterY, headRx, headRy, 0, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    if (this.avatarLoaded && this.avatarImg) {
      // Aspect-preserving COVER scaling math so uploaded faces are NEVER stretched or squished!
      const img = this.avatarImg;
      const srcW = img.naturalWidth || img.width;
      const srcH = img.naturalHeight || img.height;
      const targetW = headRx * 2;
      const targetH = headRy * 2;
      const srcRatio = srcW / Math.max(1, srcH);
      const targetRatio = targetW / targetH;

      let sx = 0;
      let sy = 0;
      let sWidth = srcW;
      let sHeight = srcH;

      if (srcRatio > targetRatio) {
        sWidth = srcH * targetRatio;
        sx = (srcW - sWidth) * 0.5;
      } else {
        sHeight = srcW / targetRatio;
        // Slight upward bias frames eyes & forehead cleanly inside the oval
        sy = Math.max(0, (srcH - sHeight) * 0.22);
      }

      ctx.drawImage(img, sx, sy, sWidth, sHeight, -headRx, headCenterY - headRy, targetW, targetH);

      // Subtle lower chin shadow blends photo smoothly into the gold neck collar
      const chinShade = ctx.createLinearGradient(0, headCenterY + headRy * 0.35, 0, headCenterY + headRy);
      chinShade.addColorStop(0, 'rgba(12, 8, 22, 0)');
      chinShade.addColorStop(1, 'rgba(12, 8, 22, 0.36)');
      ctx.fillStyle = chinShade;
      ctx.fillRect(-headRx, headCenterY, targetW, headRy);
    } else {
      // Crisp illustrated fallback face fitting the oval portrait
      ctx.fillStyle = this.character.skinTone;
      ctx.fillRect(-headRx, headCenterY - headRy, headRx * 2, headRy * 2);

      // Hair crown
      ctx.fillStyle = this.character.hairColor;
      ctx.beginPath();
      ctx.ellipse(0, headCenterY - headRy * 0.24, headRx * 0.98, headRy * 0.72, 0, Math.PI, 0, false);
      ctx.fill();

      // Eyes react to jump / crash!
      ctx.fillStyle = '#1c1917';
      if (isCrashed) {
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = Math.max(1.5, headRx * 0.08);
        for (const ex of [-headRx * 0.3, headRx * 0.3]) {
          ctx.beginPath();
          ctx.moveTo(ex - headRx * 0.1, headCenterY - headRy * 0.02);
          ctx.lineTo(ex + headRx * 0.1, headCenterY + headRy * 0.12);
          ctx.moveTo(ex + headRx * 0.1, headCenterY - headRy * 0.02);
          ctx.lineTo(ex - headRx * 0.1, headCenterY + headRy * 0.12);
          ctx.stroke();
        }
      } else {
        const eyeR = this.headReaction === 'jump' ? headRx * 0.12 : headRx * 0.1;
        ctx.beginPath();
        ctx.arc(-headRx * 0.3, headCenterY + headRy * 0.04, eyeR, 0, Math.PI * 2);
        ctx.arc(headRx * 0.3, headCenterY + headRy * 0.04, eyeR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expressive mouth reaction
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = Math.max(1.5, headRx * 0.08);
      if (isCrashed || this.headReaction === 'jump') {
        ctx.fillStyle = '#7c2d12';
        ctx.beginPath();
        ctx.ellipse(0, headCenterY + headRy * 0.34, headRx * 0.16, headRy * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, headCenterY + headRy * 0.2, headRx * 0.28, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }

      // Signature accessory cue
      if (this.character.accessory === 'shades') {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(-headRx * 0.64, headCenterY - headRy * 0.1, headRx * 0.54, headRy * 0.26);
        ctx.fillRect(headRx * 0.1, headCenterY - headRy * 0.1, headRx * 0.54, headRy * 0.26);
      } else if (this.character.accessory === 'tilak') {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-headRx * 0.08, headCenterY - headRy * 0.36, headRx * 0.16, headRy * 0.28);
      } else if (this.character.accessory === 'headband') {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-headRx, headCenterY - headRy * 0.4, headRx * 2, headRy * 0.2);
      } else if (this.character.accessory === 'turban') {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.ellipse(0, headCenterY - headRy * 0.58, headRx * 1.12, headRy * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore(); // end oval clip

    // Sleek inner gold rim border around oval portrait
    ctx.strokeStyle = isCrashed ? '#fecaca' : '#fef08a';
    ctx.lineWidth = Math.max(2, s * 0.055);
    ctx.beginPath();
    ctx.ellipse(0, headCenterY, headRx + s * 0.015, headRy + s * 0.015, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore(); // end head pivot
    ctx.restore(); // end player root transform
  }

  private drawSpeedLines(ctx: CanvasRenderingContext2D): void {
    if (!this.isRunning) return;
    const ratio = (this.speed - 25) / (RUNNER_CONFIG.MAX_SPEED - 25);
    if (ratio <= 0.04) return;

    ctx.save();
    const count = Math.floor(10 + ratio * 16);
    const cx = this.width * 0.5;
    const cy = this.height * 0.36;

    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + Math.sin(this.elapsedTime * 2.8 + i) * 0.08;
      const r1 = this.width * (0.33 + ((this.elapsedTime * (1.7 + ratio * 0.9) + i * 0.37) % 0.24));
      const r2 = r1 + 42 + ratio * 85;
      ctx.strokeStyle =
        i % 2 === 0
          ? `rgba(253, 224, 71, ${Math.min(0.32, ratio * 0.3)})`
          : `rgba(94, 234, 212, ${Math.min(0.28, ratio * 0.26)})`;
      ctx.lineWidth = 1.4 + ratio * 1.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1 * 0.72);
      ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2 * 0.72);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawParticlesAndCallouts(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const c of this.callouts) {
      const alpha = Math.max(0, c.life / c.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 22px "Fraunces", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090713';
      ctx.fillText(c.text, c.x + 2, c.y + 2);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
      ctx.restore();
    }
  }
}
