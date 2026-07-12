// PEE PATROL — main game loop, state machine, input, HUD, rendering.
(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const MAX_WAVES = 8;

  // ---- Game state ----
  let state = "title"; // title | play | gameover | win
  let hero, friend, waves;
  let evils, drops, particles;
  let score, best = 0, combo, comboTimer;
  let bladder, bladderMax;
  let shake, banner, bannerTimer;
  let lastTime = 0;

  const input = {
    left: false, right: false, up: false, down: false,
    firing: false, mouse: null,
  };

  function reset() {
    hero = new Hero();
    friend = new Friend();
    waves = new WaveManager();
    evils = [];
    drops = [];
    particles = [];
    score = 0;
    combo = 0;
    comboTimer = 0;
    bladderMax = 100;
    bladder = bladderMax;
    shake = 0;
    banner = "";
    bannerTimer = 0;
    waves.startNext();
    showBanner("WAVE 1 — SAVE YOUR BUDDY!");
  }

  function showBanner(text, time = 1.8) {
    banner = text;
    bannerTimer = time;
  }

  // ---- Firing ----
  let fireCd = 0;
  let regenDelay = 0;
  function handleFiring(dt) {
    fireCd -= dt;
    if (input.firing && bladder > 0) {
      regenDelay = 0.4;
      if (fireCd <= 0) {
        fireCd = 0.045;
        const n = hero.nozzle();
        drops.push(new Drop(n.x, n.y, hero.aim, 320));
        bladder = Math.max(0, bladder - 2.1);
        hero.recoil = 1;
        SFX.spray();
      }
    } else {
      if (regenDelay > 0) regenDelay -= dt;
      else bladder = Math.min(bladderMax, bladder + 26 * dt);
    }
  }

  // ---- Update ----
  function update(dt, t) {
    if (state !== "play") return;

    hero.update(dt, input);
    friend.update(dt);
    handleFiring(dt);

    // spawn from wave manager
    const spawned = waves.update(dt, friend);
    if (spawned) evils.push(spawned);

    // drops
    for (const d of drops) d.update(dt);

    // evils
    for (const e of evils) {
      e.update(dt, t);
      if (e.reached && !e.dead) {
        e.dead = true;
        friend.hp -= 12;
        friend.hitFlash = 0.5;
        shake = Math.min(14, shake + 8);
        splash(particles, friend.x, friend.y, ["#ff5ec4", "#ffd9b3"], 14);
        SFX.hurt();
        combo = 0;
        if (friend.hp <= 0) {
          friend.hp = 0;
          endGame(false);
        }
      }
    }

    // collisions drop vs evil
    for (const d of drops) {
      if (d.dead) continue;
      for (const e of evils) {
        if (e.dead) continue;
        if (Math.hypot(d.x - e.x, d.y - e.y) < e.r + d.r) {
          d.life = 0;
          const killed = e.hurt(1);
          splash(particles, d.x, d.y, ["#fff27a", "#ffd23f"], 6);
          if (killed) {
            combo += 1;
            comboTimer = 2.2;
            const pts = 100 + combo * 10;
            score += pts;
            splash(particles, e.x, e.y, ["#fff27a", "#ffd23f", "#ff3b3b"], 16);
            shake = Math.min(10, shake + 3);
            SFX.splat();
          }
          break;
        }
      }
    }

    // cleanup
    drops = drops.filter((d) => !d.dead);
    evils = evils.filter((e) => !e.dead);
    for (const p of particles) p.update(dt);
    particles = particles.filter((p) => !p.dead);

    if (comboTimer > 0) { comboTimer -= dt; if (comboTimer <= 0) combo = 0; }
    if (shake > 0) shake = Math.max(0, shake - 24 * dt);
    if (bannerTimer > 0) bannerTimer -= dt;

    // wave progression
    if (waves.isCleared(evils.length)) {
      if (waves.wave >= MAX_WAVES) {
        endGame(true);
      } else {
        waves.endWave(2.4);
        score += 250;
        showBanner("WAVE CLEARED!  +250");
        SFX.wave();
      }
    }
    if (waves.readyForNext()) {
      waves.startNext();
      showBanner("WAVE " + waves.wave);
    }
  }

  function endGame(won) {
    state = won ? "win" : "gameover";
    best = Math.max(best, score);
    if (won) SFX.win(); else SFX.over();
  }

  // ---- Render ----
  function drawBackground(t) {
    // gradient sky
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    g.addColorStop(0, "#1a0640");
    g.addColorStop(0.6, "#2a0a4a");
    g.addColorStop(1, "#120428");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VW, VH);

    // twinkling stars
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    for (let i = 0; i < 40; i++) {
      const sx = (i * 71) % VW;
      const sy = (i * 37) % 180;
      const tw = (Math.sin(t / 400 + i) + 1) / 2;
      ctx.globalAlpha = 0.2 + tw * 0.6;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;

    // perspective grid floor
    ctx.strokeStyle = "rgba(57,255,20,0.18)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const x = (i / 10) * VW;
      ctx.beginPath();
      ctx.moveTo(x, VH - 60);
      ctx.lineTo(VW / 2 + (x - VW / 2) * 3, VH);
      ctx.stroke();
    }
    for (let j = 0; j < 5; j++) {
      const y = VH - 60 + j * 12 + (j * j);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VW, y);
      ctx.stroke();
    }
  }

  function drawHUD() {
    // score
    ctx.fillStyle = "#fff";
    ctx.font = "bold 14px 'Courier New', monospace";
    ctx.textAlign = "left";
    ctx.fillText("SCORE " + score, 10, 20);
    ctx.textAlign = "center";
    ctx.fillStyle = "#22e6ff";
    ctx.fillText("WAVE " + waves.wave + "/" + MAX_WAVES, VW / 2, 20);

    // combo
    if (combo > 1) {
      ctx.textAlign = "right";
      ctx.fillStyle = "#ff2fd0";
      ctx.fillText("x" + combo + " COMBO", VW - 10, 20);
    }

    // friend health bar (top center under wave)
    const fw = 160;
    ctx.textAlign = "center";
    ctx.fillStyle = "#000";
    ctx.fillRect(VW / 2 - fw / 2 - 2, 26, fw + 4, 10);
    ctx.fillStyle = "#3a0a1a";
    ctx.fillRect(VW / 2 - fw / 2, 28, fw, 6);
    ctx.fillStyle = friend.hp > 30 ? "#ff5ec4" : "#ff3b3b";
    ctx.fillRect(VW / 2 - fw / 2, 28, (fw * friend.hp) / friend.maxHp, 6);
    ctx.fillStyle = "#fff";
    ctx.font = "9px 'Courier New', monospace";
    ctx.fillText("BUDDY", VW / 2, 45);

    // bladder meter (bottom left)
    const bw = 120;
    ctx.textAlign = "left";
    ctx.font = "bold 10px 'Courier New', monospace";
    ctx.fillStyle = "#fff";
    ctx.fillText("BLADDER", 10, VH - 22);
    ctx.fillStyle = "#000";
    ctx.fillRect(10, VH - 18, bw + 2, 10);
    ctx.fillStyle = "#2a2a0a";
    ctx.fillRect(11, VH - 17, bw, 8);
    const bl = (bw * bladder) / bladderMax;
    ctx.fillStyle = bladder > 20 ? "#ffd23f" : "#ff6a00";
    ctx.fillRect(11, VH - 17, bl, 8);
  }

  function drawCenterText(title, sub, sub2) {
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = "#ff2fd0";
    ctx.font = "bold 34px 'Courier New', monospace";
    ctx.fillText(title, VW / 2, VH / 2 - 26);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 14px 'Courier New', monospace";
    if (sub) ctx.fillText(sub, VW / 2, VH / 2 + 8);
    ctx.fillStyle = "#22e6ff";
    ctx.font = "12px 'Courier New', monospace";
    if (sub2) ctx.fillText(sub2, VW / 2, VH / 2 + 34);
  }

  function render(t) {
    ctx.save();
    if (shake > 0) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }
    drawBackground(t);

    if (state === "title") {
      // show sprites as a preview
      drawSprite(ctx, SPRITES.friend, VW / 2, 120, 3);
      drawSprite(ctx, SPRITES.monkey, VW / 2 - 70, 150, 2.2);
      drawSprite(ctx, SPRITES.monkey, VW / 2 + 70, 150, 2.2);
      drawSprite(ctx, SPRITES.hero, VW / 2, VH - 40, 3);
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff27a";
      ctx.font = "bold 40px 'Courier New', monospace";
      ctx.fillText("PEE PATROL", VW / 2, 60);
      ctx.fillStyle = "#22e6ff";
      ctx.font = "13px 'Courier New', monospace";
      ctx.fillText("Monkey-faced evils grabbed your buddy!", VW / 2, 220);
      ctx.fillText("Spray 'em with pee to set your friend free.", VW / 2, 240);
      ctx.fillStyle = "#39ff14";
      ctx.font = "bold 15px 'Courier New', monospace";
      const blink = Math.floor(t / 400) % 2 === 0;
      if (blink) ctx.fillText("PRESS SPACE / CLICK TO START", VW / 2, 290);
      ctx.restore();
      return;
    }

    // world
    friend.draw(ctx, t);
    for (const e of evils) e.draw(ctx, t);
    for (const d of drops) d.draw(ctx);
    hero.draw(ctx);
    for (const p of particles) p.draw(ctx);

    drawHUD();

    // banner
    if (bannerTimer > 0) {
      ctx.textAlign = "center";
      ctx.globalAlpha = Math.min(1, bannerTimer);
      ctx.fillStyle = "#fff27a";
      ctx.font = "bold 20px 'Courier New', monospace";
      ctx.fillText(banner, VW / 2, VH / 2 - 30);
      ctx.globalAlpha = 1;
    }

    if (state === "gameover") {
      drawCenterText(
        "GAME OVER",
        "The monkeys got your buddy...  SCORE " + score,
        "BEST " + best + "   —   PRESS SPACE / CLICK TO RETRY"
      );
    } else if (state === "win") {
      drawCenterText(
        "YOU WIN!",
        "Buddy rescued & bone dry!  SCORE " + score,
        "BEST " + best + "   —   PRESS SPACE / CLICK TO PLAY AGAIN"
      );
    }

    ctx.restore();
  }

  // ---- Loop ----
  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
    lastTime = now;
    update(dt, now);
    render(now);
    requestAnimationFrame(frame);
  }

  // ---- Input wiring ----
  function startGame() {
    SFX.unlock();
    SFX.start();
    reset();
    state = "play";
  }

  function onActivate() {
    if (state === "title" || state === "gameover" || state === "win") {
      startGame();
    }
  }

  window.addEventListener("keydown", (e) => {
    switch (e.code) {
      case "ArrowLeft": case "KeyA": input.left = true; break;
      case "ArrowRight": case "KeyD": input.right = true; break;
      case "ArrowUp": case "KeyW": input.up = true; break;
      case "ArrowDown": case "KeyS": input.down = true; break;
      case "Space":
        e.preventDefault();
        if (state === "play") input.firing = true;
        else onActivate();
        break;
      case "Enter": onActivate(); break;
      case "KeyM": SFX.toggleMute(); break;
    }
  });
  window.addEventListener("keyup", (e) => {
    switch (e.code) {
      case "ArrowLeft": case "KeyA": input.left = false; break;
      case "ArrowRight": case "KeyD": input.right = false; break;
      case "ArrowUp": case "KeyW": input.up = false; break;
      case "ArrowDown": case "KeyS": input.down = false; break;
      case "Space": input.firing = false; break;
    }
  });

  function canvasPos(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * VW,
      y: ((e.clientY - r.top) / r.height) * VH,
    };
  }
  canvas.addEventListener("mousemove", (e) => { input.mouse = canvasPos(e); });
  canvas.addEventListener("mouseleave", () => { input.mouse = null; });
  canvas.addEventListener("mousedown", (e) => {
    e.preventDefault();
    if (state === "play") { input.mouse = canvasPos(e); input.firing = true; }
    else onActivate();
  });
  window.addEventListener("mouseup", () => { input.firing = false; });

  // touch: tap-hold to fire & aim
  canvas.addEventListener("touchstart", (e) => {
    e.preventDefault();
    if (state === "play") { input.mouse = canvasPos(e.touches[0]); input.firing = true; }
    else onActivate();
  }, { passive: false });
  canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    input.mouse = canvasPos(e.touches[0]);
  }, { passive: false });
  canvas.addEventListener("touchend", () => { input.firing = false; }, { passive: false });

  requestAnimationFrame(frame);
})();
