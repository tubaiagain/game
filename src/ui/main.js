(function (global) {
  const PK = (global.PetKingdom = global.PetKingdom || {});

  const DIR_DELTA = {
    up: { dx: 0, dy: -1 },
    down: { dx: 0, dy: 1 },
    left: { dx: -1, dy: 0 },
    right: { dx: 1, dy: 0 },
  };

  class GameApp {
    constructor() {
      this.mode = "overworld"; // 'overworld' | 'battle'
      this.heldDirs = [];
      this.wheelDir = null;
      this.justStartedPress = false;
      this.repeatCooldown = 0;
      this.grassStepsWithoutBattle = 0;
      this.transitioning = false;
      this.lastTime = 0;
      this.toastTimer = null;
    }

    async init() {
      this.setupOrientationPrompt();
      await PK.assets.loadAll();
      try {
        this.state = PK.saveSystem.loadGame() || PK.saveSystem.createInitialState();
      } catch (e) {
        this.state = PK.saveSystem.createInitialState();
      }
      PK.audio.muted = Boolean(this.state.settings?.muted);
      PK.MAP_DATA.setScene(this.state.player.scene || "village");

      const owCanvas = document.getElementById("overworld-canvas");
      this.renderer = new PK.OverworldRenderer(owCanvas);
      this.renderer.syncSpawn(this.state.player.x, this.state.player.y);

      this.modals = new PK.ModalManager(this);
      this.battleView = new PK.BattleView(this);

      this.bindInputs();
      this.refreshHUD();

      document.getElementById("loading-screen").classList.add("hidden");
      this.modals.showWelcomeNotice();
      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }

    bindInputs() {
      // Keyboard: WASD + Arrows + Space/Enter/E interact
      const keyDirMap = {
        KeyW: "up",
        ArrowUp: "up",
        KeyS: "down",
        ArrowDown: "down",
        KeyA: "left",
        ArrowLeft: "left",
        KeyD: "right",
        ArrowRight: "right",
      };

      window.addEventListener("keydown", (e) => {
        if (this.mode !== "overworld") return;

        if (e.code === "Space" || e.code === "Enter" || e.code === "KeyE") {
          e.preventDefault();
          if (this.modals.activeDialog) {
            this.modals.advanceDialog();
          } else if (!this.modals.isOpen && !this.transitioning) {
            this.tryInteractAdjacent();
          }
          return;
        }

        if (e.code === "Escape" && this.modals.isOpen && !this.modals.locked) {
          this.modals.close();
          return;
        }

        const dir = keyDirMap[e.code];
        if (dir) {
          e.preventDefault();
          if (!this.heldDirs.includes(dir)) {
            this.heldDirs.push(dir);
            if (!e.repeat) {
              this.justStartedPress = true;
              this.repeatCooldown = 0;
            }
          }
        }
      });

      window.addEventListener("keyup", (e) => {
        const dir = keyDirMap[e.code];
        if (dir) {
          this.heldDirs = this.heldDirs.filter((d) => d !== dir);
        }
      });

      window.addEventListener("blur", () => {
        this.heldDirs = [];
      });

      // Free Floating Virtual Wheel (appears at pointerdown location anywhere on playfield/dpad, auto-detects Up/Down/Left/Right)
      const owScreen = document.getElementById("overworld-screen");
      const freeWheel = document.getElementById("free-wheel");
      const freeKnob = document.getElementById("free-wheel-knob");
      const shell = document.querySelector(".game-shell");

      let wheelState = null; // { pointerId, startX, startY, maxDist, lastDir }

      const updateWheelVisual = (dx, dy, activeDir) => {
        const maxR = 34;
        const dist = Math.hypot(dx, dy);
        const scale = dist > maxR ? maxR / dist : 1;
        freeKnob.style.transform = `translate(${Math.round(dx * scale)}px, ${Math.round(dy * scale)}px)`;
        freeWheel.querySelectorAll(".fw-arrow").forEach((el) => {
          el.classList.toggle("active", Boolean(activeDir && el.classList.contains(activeDir)));
        });
      };

      const endFreeWheel = () => {
        if (!wheelState) return;
        wheelState = null;
        this.wheelDir = null;
        freeWheel.classList.add("hidden");
      };

      owScreen.addEventListener("pointerdown", (e) => {
        if (this.mode !== "overworld" || this.modals.isOpen || this.transitioning) return;
        if (this.modals.activeDialog) return;
        // Ignore clicks on corner HUD action buttons (Mount, Bag, Map, Quests, Shop, Settings, Lead Badge, Party Toggle)
        if (e.target.closest(".hud-top-left, .hud-top-right, .hud-bottom-right")) return;

        const rect = shell.getBoundingClientRect();
        const cx = Math.max(60, Math.min(rect.width - 60, e.clientX - rect.left));
        const cy = Math.max(60, Math.min(rect.height - 60, e.clientY - rect.top));

        wheelState = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          maxDist: 0,
          lastDir: null,
        };

        // If user clicked directly on a resting D-pad button, immediately start that direction too
        const dpadBtn = e.target.closest("[data-dpad-dir]");
        if (dpadBtn) {
          const initialDir = dpadBtn.getAttribute("data-dpad-dir");
          wheelState.lastDir = initialDir;
          this.wheelDir = initialDir;
          this.justStartedPress = true;
          this.repeatCooldown = 0;
        } else {
          this.wheelDir = null;
        }

        freeWheel.style.left = `${cx}px`;
        freeWheel.style.top = `${cy}px`;
        freeWheel.classList.remove("hidden");
        updateWheelVisual(0, 0, this.wheelDir);
      });

      window.addEventListener("pointermove", (e) => {
        if (!wheelState || e.pointerId !== wheelState.pointerId) return;
        const dx = e.clientX - wheelState.startX;
        const dy = e.clientY - wheelState.startY;
        const dist = Math.hypot(dx, dy);
        if (dist > wheelState.maxDist) wheelState.maxDist = dist;

        // Relaxed 12px deadzone, then auto-detect 4-way quadrant (Left / Right / Up / Down)
        let nextDir = null;
        if (dist >= 12) {
          if (Math.abs(dx) >= Math.abs(dy)) {
            nextDir = dx > 0 ? "right" : "left";
          } else {
            nextDir = dy > 0 ? "down" : "up";
          }
        }

        if (nextDir && nextDir !== wheelState.lastDir) {
          this.justStartedPress = true;
          this.repeatCooldown = 0;
        }
        wheelState.lastDir = nextDir;
        this.wheelDir = nextDir;
        updateWheelVisual(dx, dy, nextDir);
      });

      window.addEventListener("pointerup", (e) => {
        if (!wheelState || e.pointerId !== wheelState.pointerId) return;
        const wasTap = wheelState.maxDist < 10 && !wheelState.lastDir;
        endFreeWheel();
        if (wasTap && this.mode === "overworld" && !this.modals.isOpen && !this.transitioning) {
          if (this.modals.activeDialog) {
            this.modals.advanceDialog();
            return;
          }
          if (e.target.id === "overworld-canvas") {
            const tilePos = this.renderer.screenToTile(e.clientX, e.clientY);
            const adj = this.getAdjacentInteractable(tilePos.x, tilePos.y);
            if (adj) {
              this.interactWithObject(adj);
            } else {
              const anyAdj = this.getAdjacentInteractable();
              if (anyAdj && Math.abs(tilePos.x - anyAdj.x) <= 1 && Math.abs(tilePos.y - anyAdj.y) <= 1) {
                this.interactWithObject(anyAdj);
              }
            }
          }
        }
      });

      window.addEventListener("pointercancel", endFreeWheel);
      window.addEventListener("blur", endFreeWheel);

      // Bottom-Right HUD: Mount (always toggles upward Mount Selector / Switcher) & Bag
      this.mountDrawerOpen = false;
      document.getElementById("btn-hud-mount").addEventListener("click", () => {
        if (this.mode !== "overworld" || this.modals.isOpen || this.transitioning) return;
        PK.audio.click();
        this.mountDrawerOpen = !this.mountDrawerOpen;
        this.refreshHUD();
      });

      document.getElementById("btn-hud-bag").addEventListener("click", () => {
        if (this.mode !== "overworld" || this.transitioning) return;
        PK.audio.click();
        this.modals.openBag();
      });

      // Top-Right HUD: Map, Pokedex, Quests, Shop, Settings
      document.getElementById("btn-hud-map").addEventListener("click", () => {
        if (this.mode !== "overworld" || this.transitioning) return;
        PK.audio.click();
        this.modals.openWorldMap();
      });

      document.getElementById("btn-hud-pokedex").addEventListener("click", () => {
        if (this.mode !== "overworld" || this.transitioning) return;
        PK.audio.click();
        this.modals.openPokedex();
      });

      document.getElementById("btn-hud-quests").addEventListener("click", () => {
        if (this.mode !== "overworld" || this.transitioning) return;
        PK.audio.click();
        this.modals.openQuests();
      });

      document.getElementById("btn-hud-shop").addEventListener("click", () => {
        if (this.mode !== "overworld" || this.transitioning) return;
        PK.audio.click();
        this.modals.openShop();
      });

      document.getElementById("btn-hud-settings").addEventListener("click", () => {
        if (this.mode !== "overworld" || this.transitioning) return;
        PK.audio.click();
        this.modals.openSettings();
      });

      // Top-Left Lead Pet badge -> opens full Party Status Panel
      // Separate Party Toggle button -> expands/collapses quick party list
      this.partyExpanded = false;
      document.getElementById("hud-lead-badge").addEventListener("click", () => {
        if (this.mode !== "overworld" || this.transitioning) return;
        PK.audio.click();
        this.modals.openParty();
      });

      document.getElementById("btn-hud-party-toggle").addEventListener("click", () => {
        if (this.mode !== "overworld" || this.transitioning) return;
        PK.audio.click();
        this.partyExpanded = !this.partyExpanded;
        this.refreshHUD();
      });
    }

    refreshHUD() {
      const state = this.state;
      const activePet = state.party[state.activePartyIndex] || state.party[0];
      const sp = PK.PET_SPECIES[activePet.speciesId];

      document.getElementById("hud-lead-img").src = sp.frontSprite;
      document.getElementById("hud-lead-name").textContent = `${activePet.nickname} Lv.${activePet.level}`;
      const hpPct = Math.max(0, Math.min(100, (activePet.hp / activePet.stats.maxHp) * 100));
      document.getElementById("hud-lead-hp").style.width = `${hpPct}%`;
      document.getElementById("hud-party-count").textContent = `${state.party.length}/6`;

      const toggleBtn = document.getElementById("btn-hud-party-toggle");
      toggleBtn.classList.toggle("expanded", Boolean(this.partyExpanded));

      const drawer = document.getElementById("hud-party-drawer");
      const leadBadgeEl = document.getElementById("hud-lead-badge");
      if (this.partyExpanded) {
        drawer.classList.remove("hidden");
        if (leadBadgeEl && leadBadgeEl.offsetWidth > 0) {
          drawer.style.width = `${leadBadgeEl.offsetWidth}px`;
        }
        let rows = "";
        state.party.forEach((pet, idx) => {
          if (idx === state.activePartyIndex) return; // Exclude currently active pet
          const pSp = PK.PET_SPECIES[pet.speciesId];
          const pHp = Math.max(0, Math.min(100, (pet.hp / Math.max(1, pet.stats.maxHp)) * 100));
          const pMp = Math.max(0, Math.min(100, (pet.mp / Math.max(1, pet.stats.maxMp)) * 100));
          rows += `
            <div class="hud-drawer-pet" data-hud-pet-idx="${idx}" title="点击切换出战并置顶">
              <img src="${pSp.frontSprite}" alt="${pSp.name}" />
              <div class="hud-drawer-info">
                <div class="hud-drawer-top">
                  <span>${pet.nickname} <small>${pet.level}级</small></span>
                </div>
                <div class="hud-drawer-bars">
                  <div class="mini-hp-track"><div class="mini-hp-fill" style="width:${pHp}%"></div></div>
                  <div class="mini-hp-track"><div class="mini-mp-fill" style="width:${pMp}%"></div></div>
                </div>
              </div>
            </div>
          `;
        });
        if (!rows) {
          rows = `<div class="hud-drawer-empty">暂无其他待命随行宠物</div>`;
        }
        drawer.innerHTML = rows;

        drawer.querySelectorAll("[data-hud-pet-idx]").forEach((el) => {
          el.addEventListener("click", () => {
            PK.audio.click();
            const chosenIdx = Number(el.getAttribute("data-hud-pet-idx"));
            if (chosenIdx >= 0 && chosenIdx < state.party.length) {
              const [chosen] = state.party.splice(chosenIdx, 1);
              state.party.unshift(chosen);
              state.activePartyIndex = 0;
            }
            this.refreshHUD();
          });
        });
      } else {
        drawer.classList.add("hidden");
      }

      const mountBtn = document.getElementById("btn-hud-mount");
      const mt = state.player.mountType || "turtle";
      mountBtn.classList.toggle("active", Boolean(state.player.mounted));
      mountBtn.querySelector(".hud-ico").textContent = mt === "god_bird" ? "🦅" : mt === "turtle" ? "🐢" : "🐎";
      mountBtn.querySelector(".hud-lbl").textContent = state.player.mounted ? "换坐骑" : "坐骑";

      const mountDrawer = document.getElementById("hud-mount-drawer");
      if (this.mountDrawerOpen) {
        const mounts = [
          {
            id: "turtle",
            ico: "🐢",
            name: "避怪神龟",
            desc: "加速移动，且踩踏深色草丛完全避怪不遇敌",
          },
          {
            id: "bird",
            ico: "🐎",
            name: "疾风陆行鸟",
            desc: "常规坐骑，适合快速赶路与跑图探索",
          },
          {
            id: "god_bird",
            ico: "🦅",
            name: "神行鸟（内测专属）",
            desc: "速度为常规坐骑4倍，可高空飞跃一切障碍！",
          },
        ];
        mountDrawer.classList.remove("hidden");
        let html = mounts
          .map((m) => {
            const isRidingThis = state.player.mounted && (state.player.mountType || "turtle") === m.id;
            return `
              <button class="hud-mount-card ${isRidingThis ? "selected" : ""}" data-pick-mount="${m.id}">
                <span class="hud-mount-ico">${m.ico}</span>
                <div>
                  <div class="hud-mount-title">${m.name}${isRidingThis ? '<span class="hud-mount-badge">骑乘中</span>' : ""}</div>
                  <div class="hud-mount-desc">${m.desc}</div>
                </div>
              </button>
            `;
          })
          .join("");

        if (state.player.mounted) {
          html += `
            <button class="hud-mount-card dismount" id="btn-hud-dismount">
              <span class="hud-mount-title" style="color:#ffd2d2;">🚶 收回坐骑（下骑）</span>
            </button>
          `;
        }
        mountDrawer.innerHTML = html;

        mountDrawer.querySelectorAll("[data-pick-mount]").forEach((btn) => {
          btn.addEventListener("click", () => {
            PK.audio.click();
            const picked = btn.getAttribute("data-pick-mount");
            const wasMounted = state.player.mounted;
            state.player.mountType = picked;
            state.player.mounted = true;
            this.mountDrawerOpen = false;
            this.refreshHUD();
            this.showToast(
              picked === "god_bird"
                ? "🦅 已骑上【神行鸟（内测专属）】！4倍极速，可飞跃一切障碍！"
                : picked === "turtle"
                ? wasMounted
                  ? "🐢 已切换坐骑为【避怪神龟】（踩草丛不遇敌）！"
                  : "🐢 已骑上【避怪神龟】，移动加快且踩草丛不遇敌！"
                : wasMounted
                ? "🐎 已切换坐骑为【疾风陆行鸟】（常规坐骑）！"
                : "🐎 已骑上【疾风陆行鸟】，移动速度大幅提升！"
            );
          });
        });

        const dismountBtn = document.getElementById("btn-hud-dismount");
        if (dismountBtn) {
          dismountBtn.addEventListener("click", () => {
            PK.audio.click();
            state.player.mounted = false;
            this.mountDrawerOpen = false;
            this.refreshHUD();
            this.showToast("已收回坐骑");
          });
        }
      } else {
        mountDrawer.classList.add("hidden");
      }

      // Quest claimable badge
      const hasClaimable = Object.values(state.quests).some((q) => q.done && !q.claimed);
      document.getElementById("quest-alert-dot").classList.toggle("hidden", !hasClaimable);

      // Update zone name banner
      document.getElementById("hud-zone-name").textContent = PK.MAP_DATA.name;
    }

    showToast(msg) {
      const el = document.getElementById("toast-banner");
      el.textContent = msg;
      el.classList.remove("hidden");
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
    }

    isTileWalkable(x, y) {
      if (x < 0 || y < 0 || x >= PK.MAP_DATA.width || y >= PK.MAP_DATA.height) return false;
      // 神行鸟（内测专属）：可飞跃地图内一切障碍！
      if (this.state.player.mounted && this.state.player.mountType === "god_bird") {
        return true;
      }
      // 传送门 / 屋门格直接允许步入触发跳转
      if ((PK.MAP_DATA.portals || []).some((pt) => pt.x === x && pt.y === y)) {
        return true;
      }
      const ch = PK.MAP_DATA.getTileAt(x, y);
      if (PK.MAP_DATA.blockedTiles.has(ch)) return false;

      // Also check solid map objects (signs, chests, NPCs, living/altar boss)
      const obj = PK.MAP_DATA.objects.find((o) => o.x === x && o.y === y);
      if (obj) return false;
      return true;
    }

    getAdjacentInteractable(specificX = null, specificY = null) {
      const px = this.state.player.x;
      const py = this.state.player.y;
      const dirD = DIR_DELTA[this.state.player.dir] || { dx: 0, dy: 1 };
      const frontX = px + dirD.dx;
      const frontY = py + dirD.dy;

      // Check Healing Spring if standing right next to or on it
      if (PK.MAP_DATA.getTileAt(px, py) === "H") {
        return {
          id: "heal_spring",
          type: "spring",
          x: px,
          y: py,
          promptLabel: "治愈泉水 (空格/点击)",
        };
      }

      const candidates = PK.MAP_DATA.objects.filter((o) => {
        if (specificX !== null && specificY !== null) {
          if (o.x !== specificX || o.y !== specificY) return false;
        }
        const dist = Math.abs(o.x - px) + Math.abs(o.y - py);
        return dist === 1;
      });

      if (candidates.length === 0) return null;
      // Prefer object directly in facing direction
      const facing = candidates.find((o) => o.x === frontX && o.y === frontY) || candidates[0];
      let promptLabel = "空格/点击 互动";
      if (facing.type === "sign") promptLabel = "查看路牌";
      else if (facing.type === "chest")
        promptLabel = this.state.openedChests.includes(facing.id) ? "已开启的宝箱" : "开启宝箱!";
      else if (facing.type === "npc") promptLabel = `与 ${facing.name.split("·")[0].trim()} 对话`;
      else if (facing.type === "boss")
        promptLabel = this.state.defeatedBosses.includes(facing.id) ? "再战首领南瓜怪" : "挑战首领南瓜怪!";

      return { ...facing, promptLabel };
    }

    tryInteractAdjacent() {
      const target = this.getAdjacentInteractable();
      if (!target) return;
      this.interactWithObject(target);
    }

    interactWithObject(obj) {
      const state = this.state;
      PK.audio.click();

      if (obj.type === "spring") {
        state.party.forEach((p) => PK.petSystem.healPetFull(p));
        PK.audio.heal();
        this.renderer.spawnSparkles(obj.x * 32 + 16, obj.y * 32 + 14, "#9ce8ff", 14);
        this.refreshHUD();
        this.showToast("✨ 治愈泉水涌出暖流，全队体力、魔力与PP已完全恢复！");
        return;
      }

      if (obj.type === "sign") {
        this.modals.showDialog(obj.title || "路牌", [obj.text]);
        return;
      }

      if (obj.type === "chest") {
        if (state.openedChests.includes(obj.id)) {
          this.modals.showDialog("野外宝箱", ["这个宝箱里的宝物已经被取走了。"]);
          return;
        }
        state.openedChests.push(obj.id);
        state.gold += obj.gold || 0;
        Object.entries(obj.items || {}).forEach(([id, qty]) => {
          state.inventory[id] = (state.inventory[id] || 0) + qty;
        });
        PK.audio.catchSuccess();
        this.renderer.spawnSparkles(obj.x * 32 + 16, obj.y * 32 + 12, "#ffe46b", 16);
        this.refreshHUD();
        PK.saveSystem.saveGame(state);
        this.modals.showDialog("开启野外宝箱！", [obj.rewardText]);
        return;
      }

      if (obj.type === "npc") {
        this.modals.showDialog(obj.name, obj.dialog, () => {
          if (obj.healsParty) {
            state.party.forEach((p) => PK.petSystem.healPetFull(p));
            PK.audio.heal();
            this.refreshHUD();
            this.showToast("✨ 宠物导师为你恢复了全部宠物状态！");
          }
          if (obj.opensShop) {
            this.modals.openShop();
          }
        });
        return;
      }

      if (obj.type === "boss") {
        const defeated = state.defeatedBosses.includes(obj.id);
        const lines = defeated
          ? ["祭坛上再次凝聚出首领【17级 南瓜怪】的幻影！准备好再次挑战了吗？"]
          : obj.dialog;
        this.modals.showDialog(obj.name, lines, () => {
          const bossPet = PK.petSystem.createPet(obj.speciesId, obj.level, { grade: 5, mood: 5 });
          this.triggerBattleTransition({
            enemyPet: bossPet,
            zone: "highland",
            isBoss: true,
            bossObjectId: obj.id,
          });
        });
      }
    }

    onStepComplete(x, y) {
      this.refreshHUD();
      const ch = PK.MAP_DATA.getTileAt(x, y);

      // Check scene portal transition
      const portal = PK.MAP_DATA.portals.find((pt) => pt.x === x && pt.y === y);
      if (portal) {
        this.transitionScene(portal);
        return;
      }

      // Stepping directly onto Healing Spring heals automatically!
      if (ch === "H") {
        this.state.party.forEach((p) => PK.petSystem.healPetFull(p));
        PK.audio.heal();
        this.renderer.spawnSparkles(x * 32 + 16, y * 32 + 14, "#9ce8ff", 14);
        this.refreshHUD();
        this.showToast("✨ 踏入治愈泉水，全队 HP/MP/PP 已恢复满值！");
        return;
      }

      // Tall Dark Bush Grass wild encounter roll (避怪神龟 & 高空飞行的神行鸟均跳过随机遇敌)
      if (PK.MAP_DATA.isTallGrass(ch)) {
        const mt = this.state.player.mountType || "turtle";
        if (this.state.player.mounted && (mt === "turtle" || mt === "god_bird")) {
          return;
        }
        this.grassStepsWithoutBattle += 1;
        const rollChance = this.grassStepsWithoutBattle >= 5 ? 1.0 : 0.28;
        if (Math.random() < rollChance) {
          this.grassStepsWithoutBattle = 0;
          const sc = PK.MAP_DATA.getActiveScene();
          const sceneId = sc.id;
          const isHighland = ch === "B" || PK.MAP_DATA.isHighlandZone(y);
          // Regional Habitat Wild Pet Pools across all 18 scenes (all 20 new pets + starters)
          const wildPools = {
            village: ["p01", "b01", "f01"],
            tree_sea: ["p01", "p02", "b01", "f01"],
            dragon_ranch: ["b01", "b02", "f01"],
            ridge: ["b02", "f02", "p02", "g01"],
            outer_island: ["f01", "f02", "p01"],
            archipelago: ["f02", "f03", "p02"],
            desert: ["b02", "f03", "m02"],
            alchemy_lab: ["m01", "m02", "g01", "g02"],
            wilds: isHighland ? ["p02", "b02", "p03"] : ["p01", "b01", "p02"],
            prophecy_temple: ["g02", "m03", "p03"],
            hunting_forest: ["b02", "b03", "p03"],
            clockwork_city: ["m01", "m02", "m03"],
            dimensional_rift: ["g02", "g03", "g04"],
            dragon_lair: ["b03", "b04", "m04"],
            light_island: ["p04", "f04", "f03", "m03"],
          };
          const pool = wildPools[sceneId] || ["p01", "b01", "f01"];
          let speciesId = pool[Math.floor(Math.random() * pool.length)];
          let usedRareIncense = false;

          if ((this.state.rareEncounterCharges || 0) > 0) {
            const rareInPool = pool.filter((id) => (PK.PET_SPECIES[id]?.grade || 2) >= 4);
            if (rareInPool.length > 0) {
              this.state.rareEncounterCharges -= 1;
              usedRareIncense = true;
              speciesId = rareInPool[Math.floor(Math.random() * rareInPool.length)];
            }
          }

          if (!usedRareIncense) {
            // Make 5-star legendary species rarer (~25% when rolled)
            const pickedSp = PK.PET_SPECIES[speciesId];
            if (pickedSp && pickedSp.grade === 5 && Math.random() > 0.25) {
              const non5 = pool.filter((id) => PK.PET_SPECIES[id]?.grade < 5);
              if (non5.length > 0) speciesId = non5[Math.floor(Math.random() * non5.length)];
            }
          }
          const levelMap = {
            village: [3, 6],
            tree_sea: [6, 10],
            dragon_ranch: [7, 11],
            ridge: [7, 12],
            outer_island: [8, 12],
            archipelago: [9, 13],
            alchemy_lab: [10, 14],
            desert: [10, 14],
            prophecy_temple: [11, 15],
            hunting_forest: [11, 15],
            clockwork_city: [12, 16],
            dimensional_rift: [13, 17],
            dragon_lair: [14, 18],
            light_island: [15, 20],
          };
          let [minLv, maxLv] = levelMap[sceneId] || (isHighland ? [10, 14] : [4, 7]);
          const level = minLv + Math.floor(Math.random() * (maxLv - minLv + 1));
          const wildPet = PK.petSystem.createPet(speciesId, level);
          this.triggerBattleTransition({
            enemyPet: wildPet,
            zone: sc.zoneType || (isHighland ? "highland" : "grass"),
            isBoss: false,
            usedRareIncense,
          });
        }
      } else {
        this.grassStepsWithoutBattle = 0;
      }
    }

    transitionScene(portal) {
      if (this.transitioning) return;
      this.transitioning = true;
      this.heldDirs = [];
      PK.audio.step();
      setTimeout(() => {
        const nextScene = PK.MAP_DATA.setScene(portal.targetScene);
        this.state.player.scene = nextScene.id;
        this.state.player.x = portal.targetX;
        this.state.player.y = portal.targetY;
        this.grassStepsWithoutBattle = 0;
        this.renderer.syncSpawn(portal.targetX, portal.targetY);
        this.refreshHUD();
        PK.saveSystem.saveGame(this.state);
        this.showToast(`📍 已进入【${nextScene.name}】`);
        this.transitioning = false;
      }, 160);
    }

    triggerBattleTransition(battleConfig) {
      if (this.transitioning) return;
      this.transitioning = true;
      this.heldDirs = [];
      PK.audio.encounter();
      this.renderer.triggerEncounterFlash();

      setTimeout(() => {
        this.mode = "battle";
        this.transitioning = false;
        document.getElementById("overworld-screen").classList.add("hidden");
        document.getElementById("battle-screen").classList.remove("hidden");
        this.battleView.startBattle(battleConfig);
      }, 590);
    }

    exitBattle() {
      this.mode = "overworld";
      this.heldDirs = [];
      document.getElementById("battle-screen").classList.add("hidden");
      document.getElementById("overworld-screen").classList.remove("hidden");
      this.refreshHUD();
      PK.saveSystem.saveGame(this.state);
    }

    /**
     * Portal Corner Assist:
     * If player is 1 tile off-axis (up/down/left/right) from a portal and moving toward its line,
     * smoothly nudge 1 tile onto the portal axis so narrow entrances are effortless to hit.
     */
    getPortalAssistedStep(px, py, dir) {
      const { dx, dy } = DIR_DELTA[dir];
      const nx = px + dx;
      const ny = py + dy;
      const portals = PK.MAP_DATA.portals || [];

      // Already heading straight onto a portal -> no assist needed
      if (portals.some((pt) => pt.x === nx && pt.y === ny)) {
        return { tx: nx, ty: ny, stepDir: dir };
      }

      if (dy !== 0) {
        // Moving up/down: check portals on target row (ny) within ±1 col
        const near = portals.find((pt) => pt.y === ny && Math.abs(pt.x - px) === 1);
        if (near) {
          const sx = px + Math.sign(near.x - px);
          if (this.isTileWalkable(sx, py)) {
            return { tx: sx, ty: py, stepDir: sx > px ? "right" : "left" };
          }
        }
      } else if (dx !== 0) {
        // Moving left/right: check portals on target col (nx) within ±1 row
        const near = portals.find((pt) => pt.x === nx && Math.abs(pt.y - py) === 1);
        if (near) {
          const sy = py + Math.sign(near.y - py);
          if (this.isTileWalkable(px, sy)) {
            return { tx: px, ty: sy, stepDir: sy > py ? "down" : "up" };
          }
        }
      }

      return { tx: nx, ty: ny, stepDir: dir };
    }

    loop(now) {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      if (this.mode === "overworld") {
        if (this.repeatCooldown > 0 && !this.renderer.moving) {
          this.repeatCooldown = Math.max(0, this.repeatCooldown - dt);
        }

        // Start next step if holding keyboard or free wheel direction
        const activeInputDir = this.wheelDir || (this.heldDirs.length > 0 ? this.heldDirs[this.heldDirs.length - 1] : null);
        if (
          !this.renderer.moving &&
          !this.transitioning &&
          !this.modals.isOpen &&
          !this.modals.activeDialog &&
          activeInputDir &&
          this.repeatCooldown <= 0
        ) {
          const dir = activeInputDir;
          const { tx, ty, stepDir } = this.getPortalAssistedStep(
            this.state.player.x,
            this.state.player.y,
            dir
          );
          this.state.player.dir = stepDir;
          if (this.isTileWalkable(tx, ty)) {
            PK.audio.step();
            this.renderer.startStep(this.state.player.x, this.state.player.y, tx, ty, stepDir);
            if (this.justStartedPress) {
              this.justStartedPress = false;
              this.repeatCooldown = 0.115; // 115ms pause after first step so tap = exact 1 tile
            }
          }
        }

        this.renderer.update(dt, this.state, (x, y) => this.onStepComplete(x, y));
        const adj =
          !this.modals.isOpen && !this.modals.activeDialog && !this.transitioning
            ? this.getAdjacentInteractable()
            : null;
        this.renderer.render(now, this.state, adj);
      }

      requestAnimationFrame((t) => this.loop(t));
    }

    setupOrientationPrompt() {
      const overlay = document.getElementById("rotate-prompt-overlay");
      if (!overlay) return;

      const mqPortrait = window.matchMedia ? window.matchMedia("(orientation: portrait)") : null;
      const mqCoarse = window.matchMedia ? window.matchMedia("(pointer: coarse)") : null;

      const update = () => {
        const isMobileOrTablet =
          (mqCoarse && mqCoarse.matches) ||
          navigator.maxTouchPoints > 0 ||
          /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

        const isPortrait = mqPortrait
          ? mqPortrait.matches
          : window.innerHeight > window.innerWidth;

        if (isMobileOrTablet && isPortrait) {
          overlay.classList.remove("hidden");
        } else {
          overlay.classList.add("hidden");
        }
      };

      update();
      window.addEventListener("resize", update);
      window.addEventListener("orientationchange", () => {
        update();
        setTimeout(update, 120);
      });
      if (mqPortrait) {
        if (mqPortrait.addEventListener) {
          mqPortrait.addEventListener("change", update);
        } else if (mqPortrait.addListener) {
          mqPortrait.addListener(update);
        }
      }
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    const app = new GameApp();
    PK.app = app;
    app.init();
  });
})(window);
