(function (global) {
  const PK = (global.PetKingdom = global.PetKingdom || {});

  class ModalManager {
    constructor(app) {
      this.app = app;
      this.overlay = document.getElementById("modal-overlay");
      this.box = document.getElementById("modal-box");
      this.dialogEl = document.getElementById("dialog-box");
      this.isOpen = false;
      this.activeDialog = null;

      this.overlay.addEventListener("click", (e) => {
        if (e.target === this.overlay && !this.locked) {
          PK.audio.click();
          this.close();
        }
      });
    }

    open(html, locked = false) {
      this.locked = locked;
      this.isOpen = true;
      this.box.innerHTML = html;
      this.overlay.classList.remove("hidden");
    }

    close() {
      this.isOpen = false;
      this.locked = false;
      this.overlay.classList.add("hidden");
      this.box.innerHTML = "";
      this.app.refreshHUD();
    }

    // --- Welcome Beta Notice Modal ---
    showWelcomeNotice() {
      this.open(
        `
        <div class="modal-head">
          <span>📢 游戏公告 · 宠物王国</span>
          <button class="modal-close" data-close-modal="1">✕</button>
        </div>
        <div class="transform-body">
          <p class="tf-desc" style="font-size:15px;font-weight:800;line-height:1.7;color:#2b1d12;">
            欢迎来到这个游戏，当前为内测版本，主要参考[宠物王国4: 白金] ，任何问题和建议可反馈
          </p>
          <div class="modal-actions center" style="margin-top:6px;">
            <button id="welcome-ok-btn" class="retro-btn">开始冒险</button>
          </div>
        </div>
      `,
        false
      );
      this.bindCommonClose();
      const okBtn = document.getElementById("welcome-ok-btn");
      if (okBtn) {
        okBtn.addEventListener("click", () => {
          PK.audio.click();
          this.close();
        });
      }
    }

    // --- NPC / Signpost / Chest Dialog ---
    showDialog(speaker, pages, onDone = null) {
      const list = Array.isArray(pages) ? pages : [pages];
      this.activeDialog = { speaker, pages: list, idx: 0, onDone };
      this.renderDialog();
    }

    renderDialog() {
      if (!this.activeDialog) {
        this.dialogEl.classList.add("hidden");
        return;
      }
      const { speaker, pages, idx } = this.activeDialog;
      const isLast = idx >= pages.length - 1;
      this.dialogEl.classList.remove("hidden");
      this.dialogEl.innerHTML = `
        <div class="dlg-speaker">${speaker}</div>
        <div class="dlg-text">${pages[idx].replace(/\n/g, "<br>")}</div>
        <div class="dlg-footer">
          <span class="dlg-page">${idx + 1} / ${pages.length}</span>
          <button id="dlg-next-btn" class="retro-btn small">${isLast ? "确定" : "继续 ▼"}</button>
        </div>
      `;
      document.getElementById("dlg-next-btn").addEventListener("click", () => this.advanceDialog());
    }

    advanceDialog() {
      if (!this.activeDialog) return;
      PK.audio.click();
      this.activeDialog.idx += 1;
      if (this.activeDialog.idx >= this.activeDialog.pages.length) {
        const cb = this.activeDialog.onDone;
        this.activeDialog = null;
        this.dialogEl.classList.add("hidden");
        if (cb) cb();
      } else {
        this.renderDialog();
      }
    }

    // --- Evolution / Priority Mutation Celebration Modal ---
    showTransformModal(tf) {
      return new Promise((resolve) => {
        PK.audio.evolve();
        const fromSp = PK.PET_SPECIES[tf.fromSpeciesId];
        const toSp = PK.PET_SPECIES[tf.toSpeciesId];
        const toEl = PK.ELEMENTS[toSp.element];
        const isMutation = tf.kind === "mutation";

        this.open(
          `
          <div class="modal-head ${isMutation ? "mut-head" : "evo-head"}">
            <span>${isMutation ? "✦ 触发特殊异化！" : "★ 常规进化成功！"}</span>
          </div>
          <div class="transform-body">
            ${
              isMutation
                ? `<div class="mut-banner">背包持有【${tf.usedItemName}】，优先触发稀有异化！</div>`
                : `<div class="evo-banner">达到指定成长等级，形态产生全新蜕变！</div>`
            }
            <div class="tf-stage">
              <div class="tf-pet">
                <img src="${fromSp.frontSprite}" alt="${fromSp.name}" />
                <div>${fromSp.name}</div>
              </div>
              <div class="tf-arrow">➔</div>
              <div class="tf-pet highlight">
                <img src="${toSp.frontSprite}" alt="${toSp.name}" />
                <div>
                  <strong>${toSp.name}</strong>
                  <span class="el-chip mini" style="background:${toEl.bgColor};color:${toEl.darkColor};border-color:${toEl.color}">${toEl.name}</span>
                </div>
              </div>
            </div>
            <p class="tf-desc">${toSp.description}</p>
            ${
              tf.learnedMoves && tf.learnedMoves.length
                ? `<div class="tf-moves">领悟新技能：<strong>${tf.learnedMoves.join("、")}</strong></div>`
                : ""
            }
            <div class="modal-actions center">
              <button id="tf-ok-btn" class="retro-btn">太棒了！</button>
            </div>
          </div>
        `,
          true
        );

        document.getElementById("tf-ok-btn").addEventListener("click", () => {
          PK.audio.click();
          this.close();
          resolve();
        });
      });
    }

    // --- Bag & Party Modal ---
    openBag(initialTab = "all") {
      const state = this.app.state;
      const items = Object.entries(state.inventory).filter(([, qty]) => qty > 0);
      const filtered =
        initialTab === "all"
          ? items
          : items.filter(([id]) => {
              const cat = PK.ITEMS[id]?.category;
              if (initialTab === "growth") return cat === "growth" || cat === "mutation";
              return cat === initialTab;
            });

      let listHtml = "";
      if (filtered.length === 0) {
        listHtml = `<div class="empty-tip">该分类暂无道具，可去商城购买或寻找野外宝箱！</div>`;
      } else {
        filtered.forEach(([id, qty]) => {
          const item = PK.ITEMS[id];
          const canUseField =
            item.category === "medicine" || item.category === "growth" || item.category === "mutation";
          listHtml += `
            <div class="m-item-card">
              <div class="m-item-main">
                <span class="b-item-dot" style="background:${item.color}"></span>
                <div>
                  <div class="m-item-title">${item.name} <span class="qty-badge">x${qty}</span></div>
                  <div class="m-item-desc">${item.description}</div>
                </div>
              </div>
              ${
                canUseField
                  ? `<button class="retro-btn small" data-bag-use="${id}">${
                      item.category === "mutation" ? "共鸣异化" : "使用"
                    }</button>`
                  : `<span class="tag-pill">战中捕捉用</span>`
              }
            </div>
          `;
        });
      }

      this.open(`
        <div class="modal-head">
          <span>🎒 冒险背包（金币：${state.gold} G${
            state.rareEncounterCharges > 0 ? ` · 🌸 异香果 x${state.rareEncounterCharges}` : ""
          }）</span>
          <button class="modal-close" data-close-modal="1">✕</button>
        </div>
        <div class="modal-tabs">
          <button class="m-tab ${initialTab === "all" ? "active" : ""}" data-bag-tab="all">全部</button>
          <button class="m-tab ${initialTab === "ball" ? "active" : ""}" data-bag-tab="ball">封印球</button>
          <button class="m-tab ${initialTab === "medicine" ? "active" : ""}" data-bag-tab="medicine">药剂</button>
          <button class="m-tab ${initialTab === "growth" ? "active" : ""}" data-bag-tab="growth">经验/异化</button>
          <button class="m-tab" data-open-party="1">🐾 宠物队伍 (${state.party.length}/6)</button>
        </div>
        <div class="modal-scroll">${listHtml}</div>
      `);

      this.bindCommonClose();
      this.box.querySelectorAll("[data-bag-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          PK.audio.click();
          this.openBag(btn.getAttribute("data-bag-tab"));
        });
      });
      const partyTab = this.box.querySelector("[data-open-party]");
      if (partyTab) {
        partyTab.addEventListener("click", () => {
          PK.audio.click();
          this.openParty();
        });
      }
      this.box.querySelectorAll("[data-bag-use]").forEach((btn) => {
        btn.addEventListener("click", () => {
          PK.audio.click();
          const itemId = btn.getAttribute("data-bag-use");
          const item = PK.ITEMS[itemId];
          if (item && item.rareIncense) {
            state.inventory[itemId] -= 1;
            if (state.inventory[itemId] <= 0) delete state.inventory[itemId];
            state.rareEncounterCharges = (state.rareEncounterCharges || 0) + 1;
            PK.audio.heal();
            this.app.showToast(`🌸 已开启【异香果】！下一次遇敌必定遇到稀有宠物（剩余叠加：${state.rareEncounterCharges} 次）`);
            this.openBag(initialTab);
            return;
          }
          this.openPickPetForItem(itemId);
        });
      });
    }

    openPickPetForItem(itemId) {
      const state = this.app.state;
      const item = PK.ITEMS[itemId];
      let html = `
        <div class="modal-head">
          <span>选择使用【${item.name}】的宠物</span>
          <button class="modal-close" data-back-bag="1">返回</button>
        </div>
        <div class="modal-scroll">
      `;
      state.party.forEach((pet, idx) => {
        const sp = PK.PET_SPECIES[pet.speciesId];
        const reqLv = sp.mutateLevel || sp.evolveLevel || 20;
        const eligibleMut =
          item.category === "mutation" &&
          sp.stage === 1 &&
          sp.mutations &&
          sp.mutations[itemId] &&
          pet.level >= reqLv;
        html += `
          <div class="m-pet-row">
            <img src="${sp.frontSprite}" class="mini-pet-img" />
            <div class="m-pet-info">
              <strong>${pet.nickname}</strong> (${pet.level}级 · ${PK.ELEMENTS[sp.element].name})
              <div class="mini-sub">HP ${pet.hp}/${pet.stats.maxHp} · MP ${pet.mp}/${pet.stats.maxMp} · EXP ${pet.exp}/${pet.nextLevelExp}</div>
              ${
                item.category === "mutation"
                  ? `<div class="mini-sub">${
                      eligibleMut
                        ? `✅ 已达${reqLv}级，可立即触发异化！`
                        : !sp.mutations || !sp.mutations[itemId]
                        ? "此宠物无法使用该异化道具"
                        : `需达到 ${reqLv} 级（当前 ${pet.level} 级，放背包升级时会自动优先异化）`
                    }</div>`
                  : ""
              }
            </div>
            <button class="retro-btn small" data-apply-pet="${idx}" ${
          item.category === "mutation" && !eligibleMut ? "disabled" : ""
        }>使用</button>
          </div>
        `;
      });
      html += `</div>`;
      this.open(html);

      this.box.querySelector("[data-back-bag]").addEventListener("click", () => {
        PK.audio.click();
        this.openBag();
      });

      this.box.querySelectorAll("[data-apply-pet]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const idx = Number(btn.getAttribute("data-apply-pet"));
          await this.applyItemToPetOutsideBattle(itemId, idx);
        });
      });
    }

    async applyItemToPetOutsideBattle(itemId, petIdx) {
      const state = this.app.state;
      const pet = state.party[petIdx];
      const item = PK.ITEMS[itemId];
      if (!pet || !item || (state.inventory[itemId] || 0) <= 0) return;

      if (item.category === "mutation") {
        const tf = PK.petSystem.checkGrowthTransform(pet, state.inventory);
        if (tf) {
          state.pokedex[tf.toSpeciesId].encountered = true;
          state.pokedex[tf.toSpeciesId].captured = true;
          if (state.quests.evolve_bear) state.quests.evolve_bear.done = true;
          await this.showTransformModal(tf);
        }
        return;
      }

      state.inventory[itemId] -= 1;
      if (state.inventory[itemId] <= 0) delete state.inventory[itemId];

      if (item.revive && pet.hp <= 0) {
        pet.hp = Math.max(1, Math.floor(pet.stats.maxHp * 0.5));
        pet.mp = Math.floor(pet.stats.maxMp * 0.5);
        pet.status = null;
      } else {
        if (item.healHp && pet.hp > 0) pet.hp = Math.min(pet.stats.maxHp, pet.hp + item.healHp);
        if (item.healMp) pet.mp = Math.min(pet.stats.maxMp, pet.mp + item.healMp);
        if (item.cureStatus) pet.status = null;
        if (item.moodGain) pet.mood = Math.min(6, pet.mood + item.moodGain);
      }

      if (item.maxLevelBoost) {
        PK.audio.evolve();
        const boost = PK.petSystem.levelToMax(pet, state.inventory);
        this.app.showToast(`⚡ 【神奇灌顶】生效！${pet.nickname} 直接升至满级 60 级！`);
        if (boost.transform) {
          state.pokedex[boost.transform.toSpeciesId].encountered = true;
          state.pokedex[boost.transform.toSpeciesId].captured = true;
          if (state.quests.evolve_bear) state.quests.evolve_bear.done = true;
          await this.showTransformModal(boost.transform);
          return;
        }
        this.openBag();
        return;
      }

      if (item.expGain) {
        PK.audio.evolve();
        const growth = PK.petSystem.addExpToPet(pet, item.expGain, state.inventory);
        this.app.showToast(
          growth.leveledUp
            ? `${pet.nickname} 获得 ${item.expGain} EXP，升至 ${growth.toLevel} 级！`
            : `${pet.nickname} 获得了 ${item.expGain} EXP！`
        );
        if (growth.transform) {
          state.pokedex[growth.transform.toSpeciesId].encountered = true;
          state.pokedex[growth.transform.toSpeciesId].captured = true;
          if (state.quests.evolve_bear) state.quests.evolve_bear.done = true;
          await this.showTransformModal(growth.transform);
          return;
        }
      } else {
        PK.audio.heal();
        this.app.showToast(`对 ${pet.nickname} 使用了【${item.name}】！`);
      }
      this.openBag();
    }

    // --- Party & Box Modal ---
    openParty() {
      PK.petPanel.open({
        app: this.app,
        mode: "overworld",
      });
    }

    // --- Pokédex Modal ---
    openPokedex(showAllBeta = false) {
      const state = this.app.state;
      let encCount = 0;
      let capCount = 0;
      PK.DEX_ORDER.forEach((id) => {
        if (state.pokedex[id]?.encountered) encCount++;
        if (state.pokedex[id]?.captured) capCount++;
      });

      let cards = "";
      PK.DEX_ORDER.forEach((id) => {
        const sp = PK.PET_SPECIES[id];
        if (!sp) return;
        const entry = state.pokedex[id] || { encountered: false, captured: false };
        const el = PK.ELEMENTS[sp.element];
        const visible = showAllBeta || entry.encountered;
        const fullColor = showAllBeta || entry.captured;

        if (!visible) {
          cards += `
            <div class="dex-card unknown">
              <div class="dex-no">No.${sp.dexNo}</div>
              <div class="dex-img-wrap"><img src="${sp.frontSprite}" class="dex-sil" alt="???" /></div>
              <div class="dex-name">？？？</div>
              <div class="dex-meta">尚未遭遇</div>
            </div>
          `;
        } else {
          cards += `
            <div class="dex-card ${fullColor ? "captured" : "seen"}">
              <div class="dex-top">
                <span class="dex-no">No.${sp.dexNo}</span>
                <span class="dex-status ${entry.captured ? "got" : ""}">${
            entry.captured ? "● 已捕获" : entry.encountered ? "○ 已遭遇" : "★ 内测预览"
          }</span>
              </div>
              <div class="dex-img-wrap">
                <img src="${sp.frontSprite}" class="${fullColor ? "" : "dex-dim"}" alt="${sp.name}" />
              </div>
              <div class="dex-name">${sp.name}</div>
              <span class="el-chip mini" style="background:${el.bgColor};color:${el.darkColor};border-color:${el.color}">${el.name}</span>
              <div class="dex-hab">栖息地：${sp.habitat}</div>
              <div class="dex-evo">${sp.evoChainText}</div>
              ${fullColor ? `<div class="dex-desc">${sp.description}</div>` : ""}
            </div>
          `;
        }
      });

      this.open(`
        <div class="modal-head">
          <span>📖 宠物图鉴（已遭遇 ${encCount}/${PK.DEX_ORDER.length} · 已捕获 ${capCount}/${PK.DEX_ORDER.length}）</span>
          <div class="local-map-head-right">
            <button id="btn-dex-show-all" class="retro-btn small ${showAllBeta ? "legendary-gold-btn" : ""}">
              ${showAllBeta ? "✨ 全部显示中(内测)" : "全部显示 内测专属"}
            </button>
            <button class="modal-close" data-close-modal="1">✕</button>
          </div>
        </div>
        <div class="modal-scroll dex-grid">${cards}</div>
      `);
      this.bindCommonClose();

      const showAllBtn = document.getElementById("btn-dex-show-all");
      if (showAllBtn) {
        showAllBtn.addEventListener("click", () => {
          PK.audio.click();
          this.openPokedex(!showAllBeta);
        });
      }
    }

    // --- Shop Modal ---
    openShop() {
      const state = this.app.state;
      const shopIds = [
        "seal_ball_master",
        "rare_fruit",
        "magic_enlighten",
        "seal_ball_basic",
        "seal_ball_great",
        "seal_ball_super",
        "hp_potion_s",
        "hp_potion_m",
        "mp_potion_s",
        "full_cure",
        "revive_herb",
        "mood_snack",
        "exp_candy",
        "decay_spore",
        "mithril_dew",
        "nether_flute",
        "gale_wing",
        "magnet_core",
        "life_seed",
        "rusty_chain",
        "moon_fang",
        "thunder_feather",
        "fury_blood",
        "mystery_fruit",
        "platinum_stone",
      ];

      let html = `
        <div class="modal-head">
          <span>🛒 王国商城（持有金币：${state.gold} G）</span>
          <button class="modal-close" data-close-modal="1">✕</button>
        </div>
        <div class="modal-scroll">
      `;
      shopIds.forEach((id) => {
        const item = PK.ITEMS[id];
        if (!item) return;
        const owned = state.inventory[id] || 0;
        const canBuy = state.gold >= item.price;
        html += `
          <div class="m-item-card">
            <div class="m-item-main">
              <span class="b-item-dot" style="background:${item.color}"></span>
              <div>
                <div class="m-item-title">${item.name} <span class="qty-badge">已拥有 ${owned}</span></div>
                <div class="m-item-desc">${item.description}</div>
              </div>
            </div>
            <button class="retro-btn small ${item.price === 0 ? "legendary-gold-btn" : ""}" data-buy-item="${id}" ${canBuy ? "" : "disabled"} title="${item.price === 0 ? "内测免费领取" : ""}">
              ${item.price === 0 ? "内测免费" : `${item.price} G 购买`}
            </button>
          </div>
        `;
      });
      html += `</div>`;
      this.open(html);
      this.bindCommonClose();

      this.box.querySelectorAll("[data-buy-item]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-buy-item");
          const item = PK.ITEMS[id];
          if (state.gold < item.price) {
            PK.audio.error();
            return;
          }
          PK.audio.click();
          state.gold -= item.price;
          state.inventory[id] = (state.inventory[id] || 0) + 1;
          this.app.showToast(`购买了【${item.name}】！`);
          this.openShop();
        });
      });
    }

    // --- Quests Modal ---
    openQuests() {
      const state = this.app.state;
      let html = `
        <div class="modal-head">
          <span>📜 冒险任务日志</span>
          <button class="modal-close" data-close-modal="1">✕</button>
        </div>
        <div class="modal-scroll">
      `;
      Object.values(state.quests).forEach((q) => {
        const statusText = q.claimed ? "已领奖" : q.done ? "可领取奖励!" : "进行中";
        html += `
          <div class="quest-card ${q.claimed ? "claimed" : q.done ? "ready" : ""}">
            <div class="quest-top">
              <strong>${q.title}</strong>
              <span class="quest-badge">${statusText}</span>
            </div>
            <div class="quest-desc">${q.desc}</div>
            <div class="quest-foot">
              <span>奖励：${q.reward}</span>
              ${
                q.done && !q.claimed
                  ? `<button class="retro-btn small" data-claim-quest="${q.id}">领取奖励</button>`
                  : ""
              }
            </div>
          </div>
        `;
      });
      html += `</div>`;
      this.open(html);
      this.bindCommonClose();

      this.box.querySelectorAll("[data-claim-quest]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const qid = btn.getAttribute("data-claim-quest");
          const q = state.quests[qid];
          if (!q || !q.done || q.claimed) return;
          q.claimed = true;
          if (qid === "catch_cub") {
            state.gold += 300;
            state.inventory.seal_ball_great = (state.inventory.seal_ball_great || 0) + 2;
          } else if (qid === "evolve_bear") {
            state.gold += 500;
            state.inventory.seal_ball_super = (state.inventory.seal_ball_super || 0) + 2;
          } else if (qid === "defeat_pumpkin") {
            state.gold += 800;
            state.inventory.mystery_fruit = (state.inventory.mystery_fruit || 0) + 1;
          }
          PK.audio.catchSuccess();
          this.app.showToast(`任务完成！获得：${q.reward}`);
          this.openQuests();
        });
      });
    }

    // --- Illustrated Global World Map & Drill-Down Local Map ---
    openWorldMap(tab = "global", inspectSceneId = null) {
      const state = this.app.state;
      const isGlobal = tab === "global";
      const targetSceneId = inspectSceneId || PK.MAP_DATA.id;
      const targetScene = PK.SCENES[targetSceneId] || PK.MAP_DATA.getActiveScene();
      const isPlayerHere = targetSceneId === PK.MAP_DATA.id;

      if (isGlobal) {
        const routePairs = [
          ["prophecy_temple", "dragon_lair"],
          ["dragon_lair", "desert"],
          ["tree_sea", "prophecy_temple"],
          ["tree_sea", "dimensional_rift"],
          ["tree_sea", "dragon_ranch"],
          ["dragon_ranch", "desert"],
          ["dragon_ranch", "royal_capital"],
          ["desert", "hunting_forest"],
          ["dimensional_rift", "alchemy_lab"],
          ["alchemy_lab", "royal_capital"],
          ["royal_capital", "village"],
          ["royal_capital", "steam_port"],
          ["village", "ridge"],
          ["ridge", "wilds"],
          ["ridge", "ruins"],
          ["ridge", "hunting_forest"],
          ["hunting_forest", "archipelago"],
          ["steam_port", "archipelago"],
          ["steam_port", "clockwork_city"],
          ["steam_port", "outer_island"],
          ["outer_island", "light_island"],
        ];

        const svgLines = routePairs
          .map(([a, b]) => {
            const sa = PK.SCENES[a];
            const sb = PK.SCENES[b];
            if (!sa?.mapPos || !sb?.mapPos) return "";
            return `<line x1="${sa.mapPos.x}" y1="${sa.mapPos.y}" x2="${sb.mapPos.x}" y2="${sb.mapPos.y}" />`;
          })
          .join("");

        const pinsHtml = Object.values(PK.SCENES)
          .filter((sc) => sc.mapPos)
          .map((sc) => {
            const here = sc.id === PK.MAP_DATA.id;
            const kind = sc.markerKind || "field";
            const ico = kind === "town" ? "🏰" : kind === "battle" ? "⚔️" : "⛰️";
            return `
              <button class="wm-pin kind-${kind} ${here ? "here" : ""}" style="left:${sc.mapPos.x}%;top:${sc.mapPos.y}%;" data-inspect-scene="${sc.id}" title="${sc.name} (${sc.levelRange || ""}) — 点击查看局部地图">
                <span class="wm-pin-badge">${ico}</span>
                <span class="wm-pin-label">${sc.name}</span>
                ${here ? '<span class="wm-pin-here">当前</span>' : ""}
              </button>
            `;
          })
          .join("");

        this.open(`
          <div class="modal-head">
            <span>🌍 宠物王国 · 全局大陆地图（共 ${Object.keys(PK.SCENES).length} 个区域）</span>
            <button class="modal-close" data-close-modal="1">✕</button>
          </div>
          <div class="map-modal-body">
            <div class="wm-illustrated-stage">
              <img src="assets/world_map_bg.png" class="wm-bg-img" alt="世界大陆地图" />
              <svg class="wm-route-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
                ${svgLines}
              </svg>
              ${pinsHtml}
            </div>
            <div class="map-legend">
              <span>🏰 城镇安全区</span>
              <span>⛰️ 野外探索区</span>
              <span>⚔️ 强敌/遗迹秘境</span>
              <span><i style="background:#ff2e4d"></i> 当前所在区域</span>
              <span>点击任意地标可进入局部地图</span>
            </div>
          </div>
        `);
        this.bindCommonClose();

        this.box.querySelectorAll("[data-inspect-scene]").forEach((btn) => {
          btn.addEventListener("click", () => {
            PK.audio.click();
            this.openWorldMap("local", btn.getAttribute("data-inspect-scene"));
          });
        });
      } else {
        const neighborChips = (targetScene.portals || [])
          .map((pt) => {
            const targetSc = PK.SCENES[pt.targetScene];
            return targetSc
              ? `<button class="retro-btn small secondary" data-jump-preview="${targetSc.id}">${pt.label}</button>`
              : "";
          })
          .join("");

        const wildHabHint = {
          village: "野生：蒲公球、赤耳幼狐、云雀雏鸟",
          tree_sea: "野生：蒲公球、荆棘藤怪、赤耳幼狐、云雀雏鸟",
          dragon_ranch: "野生：赤耳幼狐、暴躁棕熊、云雀雏鸟",
          ridge: "野生：暴躁棕熊、疾风蝙蝠、荆棘藤怪、提灯小鬼",
          outer_island: "野生：云雀雏鸟、疾风蝙蝠、蒲公球",
          archipelago: "野生：疾风蝙蝠、烈阳狮鹫、荆棘藤怪",
          desert: "野生：暴躁棕熊、烈阳狮鹫、赤铜重甲",
          alchemy_lab: "野生：发条铁球、赤铜重甲、提灯小鬼、哭泣面具",
          wilds: "野生：蒲公球、荆棘藤怪、赤耳幼狐、暴躁棕熊（高地首领：南瓜怪）",
          prophecy_temple: "野生：哭泣面具、秘银剑灵、食人魔花",
          hunting_forest: "野生：暴躁棕熊、剑齿雪豹、食人魔花",
          clockwork_city: "野生：发条铁球、赤铜重甲、秘银剑灵",
          dimensional_rift: "野生：哭泣面具、噬魂黑猫、稀有：深渊冥王(5★)",
          dragon_lair: "野生：剑齿雪豹、稀有：太古狂狮(5★)、白金圣龙(5★)",
          light_island: "野生：烈阳狮鹫、秘银剑灵、稀有：世界树灵(5★)、苍穹圣凤(5★)",
        }[targetScene.id] || "";

        this.open(`
          <div class="modal-head">
            <div class="local-map-head-left">
              <button id="btn-back-global-map" class="retro-btn small secondary">⬅ 返回全局地图</button>
              <span>📍 ${targetScene.name}${isPlayerHere ? "（当前所在）" : ""} · ${targetScene.levelRange || ""}</span>
            </div>
            <div class="local-map-head-right">
              <button class="modal-close" data-close-modal="1">✕</button>
            </div>
          </div>
          <div class="map-modal-body">
            <div class="local-summary">${targetScene.summary || ""}${wildHabHint ? `<br><span style="color:#1b7a36;">${wildHabHint}</span>` : ""}</div>
            <div class="local-map-stage">
              <canvas id="world-minimap-canvas" width="504" height="360"></canvas>
              ${
                !isPlayerHere
                  ? `<div class="local-map-side-actions">
                      <button id="btn-warp-scene" class="retro-btn map-warp-btn">
                        <span class="map-warp-ico">🚀</span>
                        <span class="map-warp-title">传送前往</span>
                        <span class="map-warp-sub">立即直达该区域</span>
                      </button>
                    </div>`
                  : ""
              }
            </div>
            <div class="map-legend">
              ${isPlayerHere ? '<span><i style="background:#ff2e4d"></i> 当前位置</span>' : ""}
              <span><i style="background:#ff9800"></i> 场景跳转入口</span>
              <span><i style="background:#ffe44d"></i> 未开宝箱</span>
              <span><i style="background:#ffffff"></i> NPC</span>
              <span><i style="background:#a349f0"></i> 首领南瓜怪</span>
            </div>
            ${neighborChips ? `<div class="local-neighbors">${neighborChips}</div>` : ""}
          </div>
        `);
        this.bindCommonClose();

        document.getElementById("btn-back-global-map").addEventListener("click", () => {
          PK.audio.click();
          this.openWorldMap("global");
        });

        const warpBtn = document.getElementById("btn-warp-scene");
        if (warpBtn) {
          warpBtn.addEventListener("click", () => {
            PK.audio.click();
            this.close();
            this.app.transitionScene({
              targetScene: targetScene.id,
              targetX: targetScene.spawn.x,
              targetY: targetScene.spawn.y,
            });
          });
        }

        this.box.querySelectorAll("[data-jump-preview]").forEach((btn) => {
          btn.addEventListener("click", () => {
            PK.audio.click();
            this.openWorldMap("local", btn.getAttribute("data-jump-preview"));
          });
        });

        const mc = document.getElementById("world-minimap-canvas");
        this.renderSceneMapCanvas(mc, targetSceneId, 18);
      }
    }

    renderSceneMapCanvas(canvas, sceneId, cs) {
      const state = this.app.state;
      const sc = PK.SCENES[sceneId];
      if (!sc || !canvas) return;

      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      const tileset = PK.assets.get("tileset");

      const tileTileMap = {
        ".": [0, 0],
        h: [0, 1],
        y: [0, 6],
        D: [3, 0],
        b: [4, 0],
        B: [4, 0],
        T: [6, 0],
        C: [1, 1],
        W: [2, 1],
        V: [3, 1],
        S: [5, 1],
        L: [1, 6],
        "1": [2, 2],
        "2": [3, 2],
        "3": [4, 2],
        "4": [5, 2],
        p: [5, 5],
        q: [5, 6],
        P: [6, 2],
        F: [6, 5],
        Z: [2, 6],
        "=": [3, 6],
        H: [0, 3],
        R: [2, 3],
        r: [0, 4],
        s: [1, 4],
        t: [2, 4],
        u: [3, 4],
        v: [0, 5],
        d: [1, 5],
        w: [2, 5],
        f: [4, 4],
        o: [5, 4],
        x: [6, 4],
        G: [4, 5],
        M: [0, 7],
        N: [1, 7],
        K: [2, 7],
        Q: [3, 7],
        E: [4, 7],
        c: [0, 8],
        "^": [1, 8],
        e: [2, 8],
        "~": [3, 8],
        z: [4, 8],
        X: [5, 8],
        a: [6, 8],
        n: [7, 8],
        A: [0, 9],
        J: [1, 9],
        j: [2, 9],
        Y: [3, 9],
        U: [4, 9],
        i: [5, 9],
        O: [6, 9],
        ",": [7, 9],
        m: [0, 10],
        "@": [1, 10],
        "*": [2, 10],
        I: [3, 10],
        ":": [4, 10],
        "&": [5, 10],
        g: [6, 10],
        "$": [7, 10],
        "%": [0, 11],
        l: [1, 11],
        _: [0, 12],
        "+": [1, 12],
        "#": [2, 12],
        '"': [3, 12],
        "'": [4, 12],
        "(": [5, 12],
        ")": [6, 12],
        "[": [7, 12],
        "]": [0, 13],
        "{": [1, 13],
        "}": [2, 13],
        ";": [3, 13],
        "!": [4, 13],
      };

      for (let y = 0; y < sc.rows.length; y++) {
        for (let x = 0; x < sc.rows[0].length; x++) {
          const ch = sc.rows[y][x];
          const tc = tileTileMap[ch];
          if (tileset && tc) {
            ctx.drawImage(tileset, tc[0] * 32, tc[1] * 32, 32, 32, x * cs, y * cs, cs, cs);
          } else {
            ctx.fillStyle = "#5ab552";
            ctx.fillRect(x * cs, y * cs, cs, cs);
          }
        }
      }

      const drawDot = (tx, ty, fill, stroke = "#1b1424") => {
        const cx = (tx + 0.5) * cs;
        const cy = (ty + 0.5) * cs;
        const r = Math.max(3.5, cs * 0.36);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = Math.max(1.2, cs * 0.12);
        ctx.strokeStyle = stroke;
        ctx.stroke();
      };

      (sc.objects || []).forEach((obj) => {
        if (obj.type === "chest" && !state.openedChests.includes(obj.id)) {
          drawDot(obj.x, obj.y, "#ffe44d");
        } else if (obj.type === "boss" && !state.defeatedBosses.includes(obj.id)) {
          drawDot(obj.x, obj.y, "#a349f0", "#ffffff");
        } else if (obj.type === "npc") {
          drawDot(obj.x, obj.y, "#ffffff");
        }
      });

      (sc.portals || []).forEach((pt) => {
        drawDot(pt.x, pt.y, "#ff9800", "#ffffff");
      });

      if (sceneId === PK.MAP_DATA.id) {
        const cx = (state.player.x + 0.5) * cs;
        const cy = (state.player.y + 0.5) * cs;
        const r = Math.max(5, cs * 0.48);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = "#ff2e4d";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
      }
    }

    // --- Settings Modal (保存进度 / 宠物图鉴 / 返回) ---
    openSettings() {
      const state = this.app.state;
      const shell = document.querySelector(".game-shell");
      const scaleStr = shell ? (shell.clientWidth / 1140).toFixed(2) : "1.00";
      const shellStr = shell ? `${shell.clientWidth}×${shell.clientHeight}` : "-";
      this.open(`
        <div class="modal-head">
          <span>⚙️ 系统设置</span>
          <button class="modal-close" data-close-modal="1">✕</button>
        </div>
        <div class="settings-list">
          <div id="settings-viewport-info" class="element-cycle-tip" style="text-align:center;">📐 窗口：${window.innerWidth}×${window.innerHeight} · 画面：${shellStr}（${scaleStr}x）</div>
          <button class="retro-btn big-menu" id="set-save-btn">💾 保存进度</button>
          <button class="retro-btn big-menu" id="set-mute-btn">
            ${state.settings.muted ? "🔇 音效：已关闭（点击开启）" : "🔊 音效：已开启（点击静音）"}
          </button>
          <button class="retro-btn big-menu secondary" id="set-return-btn">↩️ 返回游戏</button>
          <button class="retro-btn big-menu danger" id="set-reset-btn">🔄 重置存档（新冒险）</button>
        </div>
      `);
      this.bindCommonClose();

      document.getElementById("set-save-btn").addEventListener("click", () => {
        PK.audio.click();
        const ok = PK.saveSystem.saveGame(state);
        this.app.showToast(ok ? "✅ 游戏进度已保存！" : "保存失败，请检查浏览器存储权限");
      });

      document.getElementById("set-mute-btn").addEventListener("click", () => {
        state.settings.muted = !state.settings.muted;
        PK.audio.muted = state.settings.muted;
        if (!state.settings.muted) PK.audio.click();
        this.openSettings();
      });

      document.getElementById("set-return-btn").addEventListener("click", () => {
        PK.audio.click();
        this.close();
      });

      document.getElementById("set-reset-btn").addEventListener("click", () => {
        PK.audio.click();
        if (confirm("确定要清空当前进度并重新开始《宠物王国》冒险吗？")) {
          this.app.state = PK.saveSystem.resetGame();
          PK.MAP_DATA.setScene(this.app.state.player.scene || "village");
          PK.audio.muted = false;
          this.app.renderer.syncSpawn(this.app.state.player.x, this.app.state.player.y);
          this.close();
          this.app.showToast("已开启全新冒险旅程！");
        }
      });
    }

    bindCommonClose() {
      const btn = this.box.querySelector("[data-close-modal]");
      if (btn) {
        btn.addEventListener("click", () => {
          PK.audio.click();
          this.close();
        });
      }
    }
  }

  PK.ModalManager = ModalManager;
})(window);
