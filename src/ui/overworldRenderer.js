(function (global) {
  const PK = (global.PetKingdom = global.PetKingdom || {});

  const TILE = 32;
  const BASE_VIEW_W = 640; // fallback 20 tiles
  const BASE_VIEW_H = 384; // 12 tiles vertically

  const DIR_INDEX = { down: 0, up: 1, left: 2, right: 3 };
  const PET_ROW_MAP = {
    antenna: { row: 3, col: 0 },
    cub: { row: 3, col: 2 },
    mama_bear: { row: 3, col: 4 },
    shadow_antenna: { row: 3, col: 6 },
    platinum_antenna: { row: 4, col: 0 },
    iron_bear: { row: 4, col: 2 },
    nether_bear: { row: 4, col: 4 },
  };

  class OverworldRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.viewW = BASE_VIEW_W;
      this.viewH = BASE_VIEW_H;
      this.canvas.width = this.viewW;
      this.canvas.height = this.viewH;
      this.ctx = canvas.getContext("2d");
      this.ctx.imageSmoothingEnabled = false;
      this.syncViewportSize();

      this.moving = false;
      this.moveProgress = 0;
      this.moveFrom = { x: 0, y: 0 };
      this.moveTo = { x: 0, y: 0 };
      this.followerPos = { x: 6, y: 15 };
      this.followerFrom = { x: 6, y: 15 };
      this.followerTo = { x: 6, y: 15 };
      this.followerDir = "down";
      this.walkPhase = 0;

      this.particles = [];
      this.flashTimer = 0;
      this.camX = 0;
      this.camY = 0;
    }

    syncViewportSize() {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const worldW = (PK.MAP_DATA.width || 28) * TILE;
      const worldH = (PK.MAP_DATA.height || 20) * TILE;
      const aspect = rect.width / rect.height;
      let vh = BASE_VIEW_H;
      let vw = Math.round(vh * aspect);
      if (vw > worldW) {
        vw = worldW;
        vh = Math.max(240, Math.round(vw / aspect));
      }
      if (vh > worldH) {
        vh = worldH;
        vw = Math.min(worldW, Math.round(vh * aspect));
      }
      if (vw !== this.viewW || vh !== this.viewH) {
        this.viewW = vw;
        this.viewH = vh;
        this.canvas.width = vw;
        this.canvas.height = vh;
        this.ctx.imageSmoothingEnabled = false;
      }
    }

    syncSpawn(x, y) {
      this.syncViewportSize();
      this.moving = false;
      this.moveFrom = { x, y };
      this.moveTo = { x, y };
      this.followerPos = { x, y: Math.min(PK.MAP_DATA.height - 1, y + 1) };
      this.followerFrom = { ...this.followerPos };
      this.followerTo = { ...this.followerPos };
      this.updateCamera(x, y);
    }

    startStep(fromX, fromY, toX, toY, dir) {
      this.moving = true;
      this.moveProgress = 0;
      this.moveFrom = { x: fromX, y: fromY };
      this.moveTo = { x: toX, y: toY };

      this.followerFrom = { ...this.followerPos };
      this.followerTo = { x: fromX, y: fromY };
      this.followerDir = dir;
      this.walkPhase = (this.walkPhase + 1) % 2;

      const tile = PK.MAP_DATA.getTileAt(toX, toY);
      if (PK.MAP_DATA.isTallGrass(tile)) {
        this.spawnLeafParticles(toX * TILE + 16, toY * TILE + 18);
      }
    }

    spawnLeafParticles(px, py) {
      for (let i = 0; i < 6; i++) {
        this.particles.push({
          x: px + (Math.random() - 0.5) * 18,
          y: py + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 28,
          vy: -18 - Math.random() * 24,
          life: 0.45 + Math.random() * 0.2,
          maxLife: 0.6,
          color: i % 2 ? "#4aa565" : "#2d7c4c",
          size: 3,
        });
      }
    }

    spawnSparkles(px, py, color = "#ffe866", count = 8) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: px + (Math.random() - 0.5) * 22,
          y: py + (Math.random() - 0.5) * 18,
          vx: (Math.random() - 0.5) * 22,
          vy: -20 - Math.random() * 26,
          life: 0.65,
          maxLife: 0.65,
          color,
          size: 3,
        });
      }
    }

    triggerEncounterFlash() {
      this.flashTimer = 0.58;
    }

    update(dt, state, onStepComplete) {
      if (this.flashTimer > 0) {
        this.flashTimer = Math.max(0, this.flashTimer - dt);
      }

      if (this.moving) {
        const mt = state.player.mountType || "turtle";
        const stepDuration = state.player.mounted
          ? mt === "god_bird"
            ? 0.024 // 4x speed of regular mount (0.095 / 4)
            : mt === "turtle"
            ? 0.11
            : 0.095
          : 0.165;
        this.moveProgress += dt / stepDuration;
        if (this.moveProgress >= 1) {
          this.moveProgress = 1;
          this.moving = false;
          state.player.x = this.moveTo.x;
          state.player.y = this.moveTo.y;
          this.followerPos = { ...this.followerTo };
          if (onStepComplete) onStepComplete(state.player.x, state.player.y);
        }
      }

      // Ambient sparkles on closed chests, healing spring, and boss
      if (Math.random() < dt * 4.5) {
        this.spawnSparkles(3 * TILE + 16, 11 * TILE + 14, "#9ce8ff", 1);
      }
      if (Math.random() < dt * 3.5) {
        PK.MAP_DATA.objects.forEach((obj) => {
          if (obj.type === "chest" && !state.openedChests.includes(obj.id)) {
            this.spawnSparkles(obj.x * TILE + 16, obj.y * TILE + 12, "#ffe46b", 1);
          }
          if (obj.type === "boss" && !state.defeatedBosses.includes(obj.id)) {
            this.spawnSparkles(obj.x * TILE + 16, obj.y * TILE + 10, "#c878ff", 1);
          }
        });
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 45 * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      const px = this.getInterpolatedPlayerPos(state);
      this.updateCamera(px.x, px.y);
    }

    getInterpolatedPlayerPos(state) {
      if (!this.moving) return { x: state.player.x, y: state.player.y };
      const t = this.moveProgress;
      return {
        x: this.moveFrom.x + (this.moveTo.x - this.moveFrom.x) * t,
        y: this.moveFrom.y + (this.moveTo.y - this.moveFrom.y) * t,
      };
    }

    getInterpolatedFollowerPos() {
      if (!this.moving) return { ...this.followerPos };
      const t = this.moveProgress;
      return {
        x: this.followerFrom.x + (this.followerTo.x - this.followerFrom.x) * t,
        y: this.followerFrom.y + (this.followerTo.y - this.followerFrom.y) * t,
      };
    }

    updateCamera(playerTileX, playerTileY) {
      const worldW = PK.MAP_DATA.width * TILE;
      const worldH = PK.MAP_DATA.height * TILE;
      const maxCamX = Math.max(0, worldW - this.viewW);
      const maxCamY = Math.max(0, worldH - this.viewH);
      const targetX = (playerTileX + 0.5) * TILE - this.viewW / 2;
      const targetY = (playerTileY + 0.5) * TILE - this.viewH / 2;
      this.camX = Math.round(Math.max(0, Math.min(maxCamX, targetX)));
      this.camY = Math.round(Math.max(0, Math.min(maxCamY, targetY)));
    }

    drawTileCell(ctx, col, row, dx, dy) {
      const tileset = PK.assets.get("tileset");
      if (!tileset) return;
      ctx.drawImage(tileset, col * TILE, row * TILE, TILE, TILE, dx, dy, TILE, TILE);
    }

    render(timeMs, state, adjacentObject) {
      this.syncViewportSize();
      const viewW = this.viewW;
      const viewH = this.viewH;
      const ctx = this.ctx;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, viewW, viewH);

      const animSlow = Math.floor(timeMs / 480) % 2;
      const startCol = Math.max(0, Math.floor(this.camX / TILE));
      const endCol = Math.min(PK.MAP_DATA.width - 1, Math.ceil((this.camX + viewW) / TILE));
      const startRow = Math.max(0, Math.floor(this.camY / TILE));
      const endRow = Math.min(PK.MAP_DATA.height - 1, Math.ceil((this.camY + viewH) / TILE));

      // 1. Base Tile Layer
      for (let y = startRow; y <= endRow; y++) {
        for (let x = startCol; x <= endCol; x++) {
          const ch = PK.MAP_DATA.getTileAt(x, y);
          const dx = x * TILE - this.camX;
          const dy = y * TILE - this.camY;
          const v = (x * 7 + y * 13) % 11;

          switch (ch) {
            case ".":
              this.drawTileCell(ctx, v === 0 ? 1 : v === 3 ? 2 : 0, 0, dx, dy);
              break;
            case "h":
              this.drawTileCell(ctx, v === 2 ? 1 : 0, v === 2 ? 3 : 1, dx, dy);
              break;
            case "y":
              this.drawTileCell(ctx, 0, 6, dx, dy);
              break;
            case "D":
              this.drawTileCell(ctx, 3, 0, dx, dy);
              if (PK.MAP_DATA.getTileAt(x, y - 1) !== "D" && PK.MAP_DATA.getTileAt(x, y - 1) !== "S") {
                ctx.fillStyle = "#9c6d3e";
                ctx.fillRect(dx, dy, TILE, 2);
              }
              if (PK.MAP_DATA.getTileAt(x, y + 1) !== "D" && PK.MAP_DATA.getTileAt(x, y + 1) !== "S") {
                ctx.fillStyle = "#9c6d3e";
                ctx.fillRect(dx, dy + TILE - 2, TILE, 2);
              }
              break;
            case "b":
            case "B":
              this.drawTileCell(ctx, 4 + animSlow, 0, dx, dy);
              break;
            case "T":
              this.drawTileCell(ctx, 6, 0, dx, dy);
              break;
            case "C":
              this.drawTileCell(ctx, 1, 1, dx, dy);
              break;
            case "W":
              this.drawTileCell(ctx, 2, 1, dx, dy);
              break;
            case "V":
              this.drawTileCell(ctx, 3, 1, dx, dy);
              break;
            case "S":
              this.drawTileCell(ctx, y === 8 ? 5 : 6, 1, dx, dy);
              break;
            case "L":
              this.drawTileCell(ctx, 1, 6, dx, dy);
              break;
            case "1":
              this.drawTileCell(ctx, 2, 2, dx, dy);
              break;
            case "2":
              this.drawTileCell(ctx, 3, 2, dx, dy);
              break;
            case "3":
              this.drawTileCell(ctx, 4, 2, dx, dy);
              break;
            case "4":
              this.drawTileCell(ctx, 5, 2, dx, dy);
              break;
            case "p":
              this.drawTileCell(ctx, 5, 5, dx, dy);
              break;
            case "q":
              this.drawTileCell(ctx, 5, 6, dx, dy);
              break;
            case "P":
              this.drawTileCell(ctx, 6 + animSlow, 2, dx, dy);
              break;
            case "F":
              this.drawTileCell(ctx, 6, 5 + animSlow, dx, dy);
              break;
            case "Z":
              this.drawTileCell(ctx, 2, 6, dx, dy);
              break;
            case "=":
              this.drawTileCell(ctx, 3, 6, dx, dy);
              break;
            case "H":
              this.drawTileCell(ctx, 0, 3, dx, dy);
              break;
            case "R":
              this.drawTileCell(ctx, 2, 3, dx, dy);
              break;
            case "r":
              this.drawTileCell(ctx, 0, 4, dx, dy);
              break;
            case "s":
              this.drawTileCell(ctx, 1, 4, dx, dy);
              break;
            case "t":
              this.drawTileCell(ctx, 2, 4, dx, dy);
              break;
            case "u":
              this.drawTileCell(ctx, 3, 4, dx, dy);
              break;
            case "v":
              this.drawTileCell(ctx, 0, 5, dx, dy);
              break;
            case "d":
              this.drawTileCell(ctx, 1, 5, dx, dy);
              break;
            case "w":
              this.drawTileCell(ctx, 2, 5, dx, dy);
              break;
            case "f":
              this.drawTileCell(ctx, 4, 4, dx, dy);
              break;
            case "o":
              this.drawTileCell(ctx, 5, 4, dx, dy);
              break;
            case "x":
              this.drawTileCell(ctx, 6, 4, dx, dy);
              break;
            case "G":
              this.drawTileCell(ctx, 4, 5, dx, dy);
              break;
            case "M":
              this.drawTileCell(ctx, 0, 7, dx, dy);
              break;
            case "N":
              this.drawTileCell(ctx, 1, 7, dx, dy);
              break;
            case "K":
              this.drawTileCell(ctx, 2, 7, dx, dy);
              break;
            case "Q":
              this.drawTileCell(ctx, 3, 7, dx, dy);
              break;
            case "E":
              this.drawTileCell(ctx, 4, 7, dx, dy);
              break;
            case "c":
              this.drawTileCell(ctx, 0, 8, dx, dy);
              break;
            case "^":
              this.drawTileCell(ctx, 1, 8, dx, dy);
              break;
            case "e":
              this.drawTileCell(ctx, 2, 8, dx, dy);
              break;
            case "~":
              this.drawTileCell(ctx, 3, 8, dx, dy);
              break;
            case "z":
              this.drawTileCell(ctx, 4, 8, dx, dy);
              break;
            case "X":
              this.drawTileCell(ctx, 5, 8, dx, dy);
              break;
            case "a":
              this.drawTileCell(ctx, 6, 8, dx, dy);
              break;
            case "n":
              this.drawTileCell(ctx, 7, 8, dx, dy);
              break;
            case "A":
              this.drawTileCell(ctx, 0, 9, dx, dy);
              break;
            case "J":
              this.drawTileCell(ctx, 1, 9, dx, dy);
              break;
            case "j":
              this.drawTileCell(ctx, 2, 9, dx, dy);
              break;
            case "Y":
              this.drawTileCell(ctx, 3, 9, dx, dy);
              break;
            case "U":
              this.drawTileCell(ctx, 4, 9, dx, dy);
              break;
            case "i":
              this.drawTileCell(ctx, 5, 9, dx, dy);
              break;
            case "O":
              this.drawTileCell(ctx, 6, 9, dx, dy);
              break;
            case ",":
              this.drawTileCell(ctx, 7, 9, dx, dy);
              break;
            case "m":
              this.drawTileCell(ctx, 0, 10, dx, dy);
              break;
            case "@":
              this.drawTileCell(ctx, 1, 10, dx, dy);
              break;
            case "*":
              this.drawTileCell(ctx, 2, 10, dx, dy);
              break;
            case "I":
              this.drawTileCell(ctx, 3, 10, dx, dy);
              break;
            case ":":
              this.drawTileCell(ctx, 4, 10, dx, dy);
              break;
            case "&":
              this.drawTileCell(ctx, 5, 10, dx, dy);
              break;
            case "g":
              this.drawTileCell(ctx, 6, 10, dx, dy);
              break;
            case "$":
              this.drawTileCell(ctx, 7, 10, dx, dy);
              break;
            case "%":
              this.drawTileCell(ctx, 0, 11, dx, dy);
              break;
            case "l":
              this.drawTileCell(ctx, 1, 11, dx, dy);
              break;
            case "_":
              this.drawTileCell(ctx, 0, 12, dx, dy);
              break;
            case "+":
              this.drawTileCell(ctx, 1, 12, dx, dy);
              break;
            case "#":
              this.drawTileCell(ctx, 2, 12, dx, dy);
              break;
            case '"':
              this.drawTileCell(ctx, 3, 12, dx, dy);
              break;
            case "'":
              this.drawTileCell(ctx, 4, 12, dx, dy);
              break;
            case "(":
              this.drawTileCell(ctx, 5, 12, dx, dy);
              break;
            case ")":
              this.drawTileCell(ctx, 6, 12, dx, dy);
              break;
            case "[":
              this.drawTileCell(ctx, 7, 12, dx, dy);
              break;
            case "]":
              this.drawTileCell(ctx, 0, 13, dx, dy);
              break;
            case "{":
              this.drawTileCell(ctx, 1, 13, dx, dy);
              break;
            case "}":
              this.drawTileCell(ctx, 2, 13, dx, dy);
              break;
            case ";":
              this.drawTileCell(ctx, 3, 13, dx, dy);
              break;
            case "!":
              this.drawTileCell(ctx, 4, 13, dx, dy);
              break;
            default:
              this.drawTileCell(ctx, 0, 0, dx, dy);
          }
        }
      }

      // 2. Collect Y-sorted entities (Objects + Follower + Player)
      const entities = [];
      const owSheet = PK.assets.get("overworld");
      const bossImg = PK.assets.get("bossPumpkin");

      PK.MAP_DATA.objects.forEach((obj) => {
        if (obj.type === "sign") {
          entities.push({
            y: obj.y,
            draw: () => {
              const dx = obj.x * TILE - this.camX;
              const dy = obj.y * TILE - this.camY;
              this.drawTileCell(ctx, 7, 0, dx, dy);
            },
          });
        } else if (obj.type === "chest") {
          const opened = state.openedChests.includes(obj.id);
          const isIndoorBlue = obj.chestStyle === "indoor_blue";
          const isMetalBlue = obj.chestStyle === "metal_blue";
          const isBlue = obj.chestStyle === "blue";
          entities.push({
            y: obj.y,
            draw: () => {
              const dx = obj.x * TILE - this.camX;
              const dy = obj.y * TILE - this.camY;
              if (isIndoorBlue) {
                this.drawTileCell(ctx, opened ? 6 : 5, 13, dx, dy);
              } else if (isMetalBlue) {
                this.drawTileCell(ctx, opened ? 6 : 5, 7, dx, dy);
              } else if (isBlue) {
                this.drawTileCell(ctx, 7, opened ? 5 : 4, dx, dy);
              } else {
                this.drawTileCell(ctx, opened ? 1 : 0, 2, dx, dy);
              }
            },
          });
        } else if (obj.type === "npc" && owSheet) {
          const npcColBase = obj.spriteKey === "elder" ? 0 : obj.spriteKey === "merchant" ? 2 : 4;
          entities.push({
            y: obj.y,
            draw: () => {
              const dx = obj.x * TILE - this.camX;
              const dy = obj.y * TILE - this.camY;
              ctx.drawImage(owSheet, (npcColBase + animSlow) * 32, 64, 32, 32, dx, dy - 4, 32, 32);
              this.drawFloatingTag(ctx, dx + 16, dy - 8, obj.name.split("·")[0].trim(), "#fff4b8");
            },
          });
        } else if (obj.type === "boss" && bossImg) {
          const defeated = state.defeatedBosses.includes(obj.id);
          entities.push({
            y: obj.y,
            draw: () => {
              const dx = obj.x * TILE - this.camX;
              const dy = obj.y * TILE - this.camY;
              if (defeated) {
                // Draw altar emblem if already defeated
                ctx.fillStyle = "rgba(115, 65, 175, 0.45)";
                ctx.beginPath();
                ctx.ellipse(dx + 16, dy + 20, 13, 7, 0, 0, Math.PI * 2);
                ctx.fill();
                this.drawFloatingTag(ctx, dx + 16, dy + 4, "首领祭坛(可再战)", "#d6b5ff");
              } else {
                ctx.drawImage(bossImg, animSlow * 48, 0, 48, 48, dx - 8, dy - 16, 48, 48);
                this.drawFloatingTag(ctx, dx + 16, dy - 18, "Lv.17 南瓜怪", "#ff9e5e");
              }
            },
          });
        }
      });

      // Active pet follower
      const activePet = state.party[state.activePartyIndex] || state.party[0];
      if (activePet && owSheet) {
        const fPos = this.getInterpolatedFollowerPos();
        const fSpecies = PK.PET_SPECIES[activePet.speciesId];
        const mapSlot = PET_ROW_MAP[fSpecies.overworldKey] || PET_ROW_MAP.antenna;
        const fFrame = this.moving ? this.walkPhase : animSlow;
        entities.push({
          y: fPos.y,
          draw: () => {
            const dx = Math.round(fPos.x * TILE - this.camX);
            const dy = Math.round(fPos.y * TILE - this.camY);
            ctx.drawImage(
              owSheet,
              (mapSlot.col + fFrame) * 32,
              mapSlot.row * 32,
              32,
              32,
              dx,
              dy - 2,
              32,
              32
            );
          },
        });
      }

      // Hero Player
      if (owSheet) {
        const pPos = this.getInterpolatedPlayerPos(state);
        const dirCol = (DIR_INDEX[state.player.dir] || 0) * 2;
        const pFrame = this.moving ? this.walkPhase : 0;
        const mt = state.player.mountType || "turtle";
        const row = state.player.mounted ? (mt === "god_bird" ? 6 : mt === "turtle" ? 5 : 1) : 0;
        entities.push({
          y: pPos.y + 0.01,
          draw: () => {
            const dx = Math.round(pPos.x * TILE - this.camX);
            const dy = Math.round(pPos.y * TILE - this.camY);
            ctx.drawImage(owSheet, (dirCol + pFrame) * 32, row * 32, 32, 32, dx, dy - 4, 32, 32);
          },
        });
      }

      entities.sort((a, b) => a.y - b.y);
      entities.forEach((ent) => ent.draw());

      // 2b. Red Directional Portal Arrows & House Door Signs
      const pulse = Math.round(Math.sin(timeMs / 220) * 2);
      PK.MAP_DATA.portals.forEach((pt) => {
        if (pt.arrowDir === "door") {
          if (pt.targetScene === "mayor_house") {
            const dx = pt.x * TILE - this.camX + 16;
            const dy = pt.y * TILE - this.camY - 6;
            this.drawFloatingTag(ctx, dx, dy, "村长家", "#ffe878");
          }
          return;
        }
        const dx = pt.x * TILE - this.camX + 16;
        const dy = pt.y * TILE - this.camY + 16;
        const ox = pt.arrowDir === "right" ? pulse : pt.arrowDir === "left" ? -pulse : 0;
        const oy = pt.arrowDir === "down" ? pulse : pt.arrowDir === "up" ? -pulse : 0;
        const glyph =
          pt.arrowDir === "right" ? "➜" : pt.arrowDir === "left" ? "⬅" : pt.arrowDir === "up" ? "⬆" : "⬇";
        ctx.font = "bold 18px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#2b0c0c";
        ctx.strokeText(glyph, dx + ox, dy + oy);
        ctx.fillStyle = "#ff3b3b";
        ctx.fillText(glyph, dx + ox, dy + oy);
      });
      ctx.textBaseline = "alphabetic";

      // 3. Particles
      this.particles.forEach((p) => {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - this.camX), Math.round(p.y - this.camY), p.size, p.size);
      });
      ctx.globalAlpha = 1;

      // 4. Interaction prompt bubble when adjacent to NPC/Chest/Sign/Boss/Spring
      if (adjacentObject) {
        const ax = adjacentObject.x * TILE - this.camX + 16;
        const ay = adjacentObject.y * TILE - this.camY - 22;
        const bounce = Math.round(Math.sin(timeMs / 180) * 2);
        this.drawPromptBubble(ctx, ax, ay + bounce, adjacentObject.promptLabel || "空格/点击 互动");
      }

      // 5. Encounter wipe flash
      if (this.flashTimer > 0) {
        const p = 1 - this.flashTimer / 0.58;
        if (p < 0.35) {
          if (Math.floor(p * 24) % 2 === 0) {
            ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
            ctx.fillRect(0, 0, viewW, viewH);
          }
        } else {
          const bars = 8;
          const barH = viewH / bars;
          const w = Math.min(viewW, ((p - 0.35) / 0.65) * viewW * 1.15);
          ctx.fillStyle = "#161224";
          for (let i = 0; i < bars; i++) {
            if (i % 2 === 0) ctx.fillRect(0, i * barH, w, barH + 1);
            else ctx.fillRect(viewW - w, i * barH, w, barH + 1);
          }
        }
      }
    }

    drawFloatingTag(ctx, cx, y, text, color) {
      ctx.font = "bold 10px 'Microsoft YaHei', sans-serif";
      const tw = ctx.measureText(text).width + 8;
      ctx.fillStyle = "rgba(20, 18, 32, 0.72)";
      ctx.fillRect(Math.round(cx - tw / 2), Math.round(y - 11), Math.round(tw), 13);
      ctx.fillStyle = color;
      ctx.textAlign = "center";
      ctx.fillText(text, Math.round(cx), Math.round(y - 1));
    }

    drawPromptBubble(ctx, cx, y, text) {
      ctx.font = "bold 10px 'Microsoft YaHei', sans-serif";
      const tw = ctx.measureText(text).width + 12;
      const rx = Math.max(4, Math.min(this.viewW - tw - 4, Math.round(cx - tw / 2)));
      const ry = Math.max(4, Math.round(y - 14));
      ctx.fillStyle = "#fff8dc";
      ctx.fillRect(rx, ry, Math.round(tw), 15);
      ctx.strokeStyle = "#2b1d12";
      ctx.lineWidth = 2;
      ctx.strokeRect(rx, ry, Math.round(tw), 15);
      ctx.fillStyle = "#2b1d12";
      ctx.textAlign = "center";
      ctx.fillText(text, rx + Math.round(tw / 2), ry + 11);
    }

    screenToTile(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const vx = ((clientX - rect.left) / rect.width) * this.viewW;
      const vy = ((clientY - rect.top) / rect.height) * this.viewH;
      return {
        x: Math.floor((vx + this.camX) / TILE),
        y: Math.floor((vy + this.camY) / TILE),
      };
    }
  }

  PK.OverworldRenderer = OverworldRenderer;
})(window);
