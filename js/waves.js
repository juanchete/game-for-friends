// Wave / difficulty spawning. Each wave sends more, faster, tougher monkeys.
class WaveManager {
  constructor() {
    this.wave = 0;
    this.toSpawn = 0;
    this.spawnTimer = 0;
    this.spawnInterval = 1.1;
    this.betweenTimer = 0;
    this.active = false;
    this.speed = 26;
    this.hp = 1;
  }

  startNext() {
    this.wave += 1;
    this.toSpawn = 3 + this.wave * 2;         // more monkeys each wave
    this.speed = 24 + this.wave * 6;          // faster each wave
    this.hp = 1 + Math.floor(this.wave / 3);  // tougher every 3 waves
    this.spawnInterval = Math.max(0.35, 1.1 - this.wave * 0.06);
    this.spawnTimer = 0;
    this.active = true;
  }

  // Returns a new Evil when it's time to spawn one, else null.
  update(dt, target) {
    if (!this.active) {
      this.betweenTimer -= dt;
      return null;
    }
    if (this.toSpawn <= 0) return null;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.spawnInterval;
      this.toSpawn -= 1;
      return new Evil(target, this.speed + Math.random() * 10, this.hp);
    }
    return null;
  }

  // Wave is cleared when all spawned and none remain on screen.
  isCleared(remainingEvils) {
    return this.active && this.toSpawn <= 0 && remainingEvils === 0;
  }

  endWave(cooldown = 2.2) {
    this.active = false;
    this.betweenTimer = cooldown;
  }

  readyForNext() {
    return !this.active && this.betweenTimer <= 0;
  }
}
