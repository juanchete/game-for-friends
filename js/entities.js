// Game entities: Hero, Evil (monkey), Pee droplets, splash Particles, Friend.
// Positions are in the 480x360 virtual canvas space.

const VW = 480;
const VH = 360;

class Friend {
  constructor() {
    this.x = VW / 2;
    this.y = 66;
    this.maxHp = 100;
    this.hp = 100;
    this.hitFlash = 0;
    this.scale = 3;
    this.r = 22; // "reached" radius for evils
  }
  update(dt) {
    if (this.hitFlash > 0) this.hitFlash -= dt;
  }
  draw(ctx, t) {
    const bob = Math.sin(t / 260) * 1.5;
    // rope post behind the friend
    ctx.fillStyle = "#5a3d1a";
    ctx.fillRect(this.x - 2, this.y - 30, 4, 70);
    if (this.hitFlash > 0 && Math.floor(t / 60) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }
    drawSprite(ctx, SPRITES.friend, this.x, this.y + bob, this.scale);
    ctx.globalAlpha = 1;
  }
}

class Hero {
  constructor() {
    this.x = VW / 2;
    this.y = VH - 30;
    this.scale = 3;
    this.aim = -Math.PI / 2; // pointing up
    this.speed = 150;
    this.recoil = 0;
  }
  update(dt, input) {
    if (input.left) this.x -= this.speed * dt;
    if (input.right) this.x += this.speed * dt;
    this.x = Math.max(28, Math.min(VW - 28, this.x));

    // Keyboard aim nudge
    if (input.up) this.aim -= 1.8 * dt;
    if (input.down) this.aim += 1.8 * dt;

    // Mouse aim overrides toward pointer if present
    if (input.mouse) {
      const a = Math.atan2(input.mouse.y - this.y, input.mouse.x - this.x);
      this.aim = a;
    }
    // Clamp aim to the upper hemisphere so the hero always fires upward-ish.
    const min = -Math.PI + 0.35;
    const max = -0.35;
    if (this.aim < min) this.aim = min;
    if (this.aim > max) this.aim = max;

    if (this.recoil > 0) this.recoil -= dt * 6;
  }
  nozzle() {
    const len = 16;
    return {
      x: this.x + Math.cos(this.aim) * len,
      y: this.y + Math.sin(this.aim) * len - 6,
    };
  }
  draw(ctx) {
    drawSprite(ctx, SPRITES.hero, this.x, this.y, this.scale);
    // aim reticle line
    const n = this.nozzle();
    ctx.save();
    ctx.strokeStyle = "rgba(255,242,122,0.35)";
    ctx.setLineDash([2, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(n.x, n.y);
    ctx.lineTo(n.x + Math.cos(this.aim) * 120, n.y + Math.sin(this.aim) * 120);
    ctx.stroke();
    ctx.restore();
  }
}

class Drop {
  constructor(x, y, angle, speed) {
    this.x = x;
    this.y = y;
    const spread = (Math.random() - 0.5) * 0.18;
    this.vx = Math.cos(angle + spread) * speed;
    this.vy = Math.sin(angle + spread) * speed;
    this.life = 1.4;
    this.r = 4;
  }
  update(dt) {
    this.vy += 120 * dt; // slight gravity arc
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
  }
  get dead() {
    return this.life <= 0 || this.y > VH + 10 || this.x < -10 || this.x > VW + 10;
  }
  draw(ctx) {
    drawSprite(ctx, SPRITES.drop, this.x, this.y, 2);
  }
}

class Evil {
  constructor(target, speed, hp) {
    // Spawn along the top or upper sides.
    const edge = Math.random();
    if (edge < 0.6) {
      this.x = 30 + Math.random() * (VW - 60);
      this.y = -20;
    } else if (edge < 0.8) {
      this.x = -20;
      this.y = 20 + Math.random() * 120;
    } else {
      this.x = VW + 20;
      this.y = 20 + Math.random() * 120;
    }
    this.target = target;
    this.speed = speed;
    this.hp = hp;
    this.maxHp = hp;
    this.r = 18;
    this.scale = 2.4;
    this.wobblePhase = Math.random() * Math.PI * 2;
    this.hitFlash = 0;
    this.dead = false;
    this.reached = false;
  }
  update(dt, t) {
    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    // drift toward friend with a little side-to-side wobble
    const wob = Math.sin(t / 200 + this.wobblePhase) * 22;
    const nx = dx / dist;
    const ny = dy / dist;
    // perpendicular for wobble
    this.x += (nx * this.speed + -ny * wob) * dt;
    this.y += (ny * this.speed + nx * wob) * dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (dist < this.target.r + this.r * 0.5) this.reached = true;
  }
  hurt(dmg) {
    this.hp -= dmg;
    this.hitFlash = 0.12;
    if (this.hp <= 0) this.dead = true;
    return this.dead;
  }
  draw(ctx, t) {
    const bob = Math.sin(t / 160 + this.wobblePhase) * 2;
    if (this.hitFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      drawSprite(ctx, SPRITES.monkey, this.x, this.y + bob, this.scale);
      ctx.restore();
    }
    drawSprite(ctx, SPRITES.monkey, this.x, this.y + bob, this.scale);
    // little health pip for tougher monkeys
    if (this.maxHp > 1) {
      const w = 20;
      ctx.fillStyle = "#300";
      ctx.fillRect(this.x - w / 2, this.y - 24, w, 3);
      ctx.fillStyle = "#39ff14";
      ctx.fillRect(this.x - w / 2, this.y - 24, (w * this.hp) / this.maxHp, 3);
    }
  }
}

class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    const a = Math.random() * Math.PI * 2;
    const s = 40 + Math.random() * 120;
    this.vx = Math.cos(a) * s;
    this.vy = Math.sin(a) * s - 40;
    this.life = 0.4 + Math.random() * 0.4;
    this.max = this.life;
    this.color = color;
    this.size = 2 + Math.random() * 3;
  }
  update(dt) {
    this.vy += 240 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
  }
  get dead() {
    return this.life <= 0;
  }
  draw(ctx) {
    ctx.globalAlpha = Math.max(0, this.life / this.max);
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, this.size, this.size);
    ctx.globalAlpha = 1;
  }
}

function splash(particles, x, y, colors, count = 12) {
  for (let i = 0; i < count; i++) {
    particles.push(new Particle(x, y, colors[i % colors.length]));
  }
}
