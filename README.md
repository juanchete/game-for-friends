# 🚽 PEE PATROL

A pixel-art **arcade rescue game**. Monkey-faced evils have grabbed your buddy —
blast them with a well-aimed stream of **pee** to set your friend free!

Made for playing with friends. Runs in any modern browser, no build step, all art
and sound generated in code (no external assets).

## ▶️ How to run

```bash
# option 1 — zero-dependency Node server
npm start           # then open http://localhost:8080

# option 2 — Python
python3 -m http.server 8080   # then open http://localhost:8080
```

Or just open `index.html` directly in a browser.

## 🎮 How to play

| Action | Keyboard | Mouse / Touch |
| ------ | -------- | ------------- |
| Move   | `← →` / `A D` | — |
| Aim    | `↑ ↓` / `W S` | move pointer |
| Pee!   | hold `SPACE` | hold click / touch |
| Mute   | `M` | — |

- **Goal:** Spray the monkey evils before they reach your tied-up buddy at the top.
- **Buddy health** (pink bar) drops each time a monkey gets through — empty it and it's game over.
- **Bladder meter** (yellow bar) drains as you pee and refills when you hold it.
  You can't spray on empty, so don't waste it!
- Chain kills for **combo** bonus points. Survive **8 waves** of ever-faster,
  tougher monkeys to win.

## 🗂️ Project layout

```
index.html      arcade cabinet + canvas
css/style.css   neon cabinet, CRT scanlines
js/audio.js     synthesized Web Audio SFX
js/sprites.js   pixel-art sprite grids + drawing
js/entities.js  Hero, Evil, Drop, Particle, Friend
js/waves.js     wave / difficulty spawning
js/main.js      game loop, state machine, input, HUD
server.js       tiny static file server for `npm start`
```
