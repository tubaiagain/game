(function (global) {
  const PK = (global.PetKingdom = global.PetKingdom || {});

  const SVG_ICONS = {
    starFull: `<svg viewBox="0 0 16 16" class="px-ico"><path d="M8 1l2 4 4.5.7-3.2 3.1.8 4.4L8 11.1 3.9 13.2l.8-4.4L1.5 5.7 6 5z" fill="#ffd43b" stroke="#8c5a00" stroke-width="1"/></svg>`,
    starEmpty: `<svg viewBox="0 0 16 16" class="px-ico"><path d="M8 1l2 4 4.5.7-3.2 3.1.8 4.4L8 11.1 3.9 13.2l.8-4.4L1.5 5.7 6 5z" fill="#4f485e" stroke="#2c2638" stroke-width="1"/></svg>`,
    heartFull: `<svg viewBox="0 0 16 16" class="px-ico"><path d="M8 14S2 9.8 2 5.4A3.2 3.2 0 018 3.6a3.2 3.2 0 016 1.8C14 9.8 8 14 8 14z" fill="#ff4d6d" stroke="#7a1228" stroke-width="1.2"/></svg>`,
    heartEmpty: `<svg viewBox="0 0 16 16" class="px-ico"><path d="M8 14S2 9.8 2 5.4A3.2 3.2 0 018 3.6a3.2 3.2 0 016 1.8C14 9.8 8 14 8 14z" fill="#423a4f" stroke="#262030" stroke-width="1.2"/></svg>`,
    orbCaught: `<svg viewBox="0 0 18 18" class="px-orb" shape-rendering="crispEdges"><circle cx="9" cy="9" r="7" fill="#fff" stroke="#1e1729" stroke-width="2"/><path d="M2 9a7 7 0 0114 0z" fill="#ef3e4a"/><rect x="2" y="8" width="14" height="2" fill="#1e1729"/><circle cx="9" cy="9" r="2.5" fill="#fff" stroke="#1e1729" stroke-width="1.5"/></svg>`,
    orbUncaught: `<svg viewBox="0 0 18 18" class="px-orb" shape-rendering="crispEdges"><circle cx="9" cy="9" r="7" fill="#5e576e" stroke="#2b2438" stroke-width="2"/><path d="M2 9a7 7 0 0114 0z" fill="#7d7491"/><rect x="2" y="8" width="14" height="2" fill="#2b2438"/><circle cx="9" cy="9" r="2.5" fill="#b8b0c9" stroke="#2b2438" stroke-width="1.5"/></svg>`,
    cmdFight: `<svg viewBox="0 0 24 24" class="cmd-svg" shape-rendering="crispEdges"><path d="M18 3h3v3l-9 9-3-3z" fill="#e6f2ff" stroke="#1d1829" stroke-width="1.5"/><path d="M17 4l3 3-8 8-3-3z" fill="#82bfff"/><rect x="6" y="13" width="6" height="2" transform="rotate(45 9 14)" fill="#f0b838" stroke="#1d1829" stroke-width="1.2"/><path d="M3 20l4-4 1 1-4 4z" fill="#8c4f24" stroke="#1d1829" stroke-width="1.2"/></svg>`,
    cmdBag: `<svg viewBox="0 0 24 24" class="cmd-svg" shape-rendering="crispEdges"><path d="M8 4h8l-1 3H9z" fill="#f5b841" stroke="#1d1829" stroke-width="1.5"/><path d="M6 8h12l2 11c0 1.5-2 2-8 2s-8-.5-8-2z" fill="#e08e36" stroke="#1d1829" stroke-width="1.5"/><rect x="8" y="7" width="8" height="2" fill="#d93b3b"/><circle cx="12" cy="14" r="3" fill="#ffe169" stroke="#8f5800" stroke-width="1.2"/><path d="M11 14h2M12 13v2" stroke="#8f5800" stroke-width="1.2"/></svg>`,
    cmdPet: `<svg viewBox="0 0 24 24" class="cmd-svg" shape-rendering="crispEdges"><path d="M4 10L6 4l4 4h4l4-4 2 6v6c0 3-4 5-8 5s-8-2-8-5z" fill="#ffbe5c" stroke="#1d1829" stroke-width="1.5"/><path d="M6 6l2 2H6zM18 6l-2 2h2z" fill="#ff7d93"/><circle cx="9" cy="13" r="1.4" fill="#1d1829"/><circle cx="15" cy="13" r="1.4" fill="#1d1829"/><path d="M11 15h2l-1 1z" fill="#e64e6b"/></svg>`,
    cmdRun: `<svg viewBox="0 0 24 24" class="cmd-svg" shape-rendering="crispEdges"><circle cx="15" cy="5" r="2.5" fill="#ffd4b3" stroke="#1d1829" stroke-width="1.3"/><path d="M13 8l-3 5 4 2 2 5M10 13l-4 2M14 9l4 2" stroke="#1d1829" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M13 8l-3 5 4 2 2 5M10 13l-4 2M14 9l4 2" stroke="#4da6ff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M3 10h4M2 14h5" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  };

  function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  function renderStars(grade) {
    let html = "";
    for (let i = 1; i <= 5; i++) {
      html += i <= grade ? SVG_ICONS.starFull : SVG_ICONS.starEmpty;
    }
    return html;
  }

  function renderHearts(mood) {
    let html = "";
    for (let i = 1; i <= 6; i++) {
      html += i <= mood ? SVG_ICONS.heartFull : SVG_ICONS.heartEmpty;
    }
    return html;
  }

  function statusBadgeHtml(status) {
    if (!status) return "";
    const label = PK.battleEngine.STATUS_NAMES[status.type] || status.type;
    return `<span class="status-pill status-${status.type}">${label}</span>`;
  }

  class BattleView {
    constructor(app) {
      this.app = app;
      this.root = document.getElementById("battle-screen");
      this.busy = false;
      this.subPanel = null; // null | 'skills' | 'bag' | 'pets'
      this.bagTab = "ball"; // 'ball' | 'medicine'
      this.battle = null;
      this.bindStaticHandlers();
    }

    bindStaticHandlers() {
      document.getElementById("btn-cmd-fight").addEventListener("click", () => {
        if (this.busy) return;
        PK.audio.click();
        this.subPanel = this.subPanel === "skills" ? null : "skills";
        this.renderSubPanel();
      });

      document.getElementById("btn-cmd-bag").addEventListener("click", () => {
        if (this.busy) return;
        PK.audio.click();
        this.subPanel = this.subPanel === "bag" ? null : "bag";
        this.renderSubPanel();
      });

      document.getElementById("btn-cmd-pet").addEventListener("click", () => {
        if (this.busy) return;
        PK.audio.click();
        this.subPanel = null;
        this.renderSubPanel();
        this.openPetSelector(false);
      });

      document.getElementById("btn-cmd-run").addEventListener("click", () => {
        if (this.busy) return;
        this.handleEscape();
      });

      // Quick catch badge button on enemy card or stage for convenience
      document.getElementById("battle-quick-catch").addEventListener("click", () => {
        if (this.busy) return;
        PK.audio.click();
        this.subPanel = "bag";
        this.bagTab = "ball";
        this.renderSubPanel();
      });
    }

    startBattle({ enemyPet, zone = "grass", isBoss = false, bossObjectId = null, usedRareIncense = false }) {
      const state = this.app.state;
      // Ensure active party slot points to an alive pet
      if (!state.party[state.activePartyIndex] || state.party[state.activePartyIndex].hp <= 0) {
        const aliveIdx = state.party.findIndex((p) => p.hp > 0);
        if (aliveIdx !== -1) state.activePartyIndex = aliveIdx;
      }

      // Mark Pokédex encountered!
      if (!state.pokedex[enemyPet.speciesId]) {
        state.pokedex[enemyPet.speciesId] = { encountered: true, captured: false };
      } else {
        state.pokedex[enemyPet.speciesId].encountered = true;
      }

      this.battle = {
        enemy: enemyPet,
        zone,
        isBoss,
        bossObjectId,
        turnCount: 1,
        logs: [],
      };
      // Reset ephemeral combat buffs/shields
      const pPetInit = this.getActivePlayerPet();
      pPetInit._buffs = { atk: 1, def: 1, spd: 1 };
      pPetInit._shield = null;
      enemyPet._buffs = { atk: 1, def: 1, spd: 1 };
      enemyPet._shield = null;
      this.busy = false;
      this.subPanel = null;

      // Inject crisp SVG icons into command buttons once
      document.getElementById("btn-cmd-fight").querySelector(".cmd-icon").innerHTML = SVG_ICONS.cmdFight;
      document.getElementById("btn-cmd-bag").querySelector(".cmd-icon").innerHTML = SVG_ICONS.cmdBag;
      document.getElementById("btn-cmd-pet").querySelector(".cmd-icon").innerHTML = SVG_ICONS.cmdPet;
      document.getElementById("btn-cmd-run").querySelector(".cmd-icon").innerHTML = SVG_ICONS.cmdRun;

      const stage = document.getElementById("battle-stage");
      const bgMap = {
        desert: "url('assets/battle_bg_desert.png')",
        lava: "url('assets/battle_bg_lava.png')",
        highland: "url('assets/battle_bg_highland.png')",
        grass: "url('assets/battle_bg_grass.png')",
      };
      stage.style.backgroundImage = isBoss
        ? bgMap.highland
        : bgMap[zone] || bgMap.grass;

      const enemySp = PK.PET_SPECIES[enemyPet.speciesId];
      const pPet = this.getActivePlayerPet();
      this.addLog(
        isBoss
          ? `⚠ 高地首领【${enemySp.name}】(${enemyPet.level}级) 挡住了去路！`
          : usedRareIncense
          ? `🌸 【异香果】香气引来了稀有的【${enemySp.name}】(${enemyPet.level}级)！`
          : `野生的【${enemySp.name}】(${enemyPet.level}级) 从草丛中跳出来了！`
      );
      this.addLog(`上吧，${pPet.nickname}！`);
      this.renderAll();
    }

    getActivePlayerPet() {
      const state = this.app.state;
      return state.party[state.activePartyIndex] || state.party[0];
    }

    addLog(msg) {
      this.battle.logs.push(msg);
      if (this.battle.logs.length > 40) this.battle.logs.shift();
      const box = document.getElementById("battle-log");
      box.innerHTML = this.battle.logs.map((line) => `<div class="log-line">${line}</div>`).join("");
      box.scrollTop = box.scrollHeight;
    }

    renderAll() {
      if (!this.battle) return;
      const state = this.app.state;
      const pPet = this.getActivePlayerPet();
      const ePet = this.battle.enemy;
      const pSp = PK.PET_SPECIES[pPet.speciesId];
      const eSp = PK.PET_SPECIES[ePet.speciesId];
      const pEl = PK.ELEMENTS[pSp.element];
      const eEl = PK.ELEMENTS[eSp.element];

      // --- Left Top Card (Enemy Info) ---
      const ePct = PK.petSystem.getCardConditionPct(ePet, pPet);
      const isCaughtBefore = Boolean(state.pokedex[ePet.speciesId]?.captured);
      const eCard = document.getElementById("enemy-info-card");
      eCard.innerHTML = `
        <div class="card-top-row">
          <span class="el-chip" style="background:${eEl.bgColor};color:${eEl.darkColor};border-color:${eEl.color}">
            <span class="el-svg">${eEl.svg}</span>${eEl.name}
          </span>
          <span class="catch-badge ${isCaughtBefore ? "caught" : "uncaught"}" title="${isCaughtBefore ? "图鉴已捕获" : "图鉴尚未捕获"}">
            ${isCaughtBefore ? SVG_ICONS.orbCaught : SVG_ICONS.orbUncaught}
            <span>${isCaughtBefore ? "已捕获" : "未捕获"}</span>
          </span>
        </div>
        <div class="card-name-row">
          <span class="pet-title">${eSp.isBoss ? "👑 " : ""}${eSp.name}</span>
          <span class="pet-lv">${ePet.level}级</span>
        </div>
        <div class="card-meta-row">
          <span class="pct-pill ${ePct > 100 ? "pct-up" : ePct < 100 ? "pct-down" : ""}">状态 ${ePct}%</span>
          <span class="stars-row" title="宠物档次 ${ePet.grade}星">${renderStars(ePet.grade)}</span>
        </div>
        <div class="card-status-row">${statusBadgeHtml(ePet.status) || '<span class="status-ok">状态正常</span>'}</div>
      `;

      // --- Left Bottom Card (Player Info) ---
      const pPct = PK.petSystem.getCardConditionPct(pPet, ePet);
      const pCard = document.getElementById("player-info-card");
      pCard.innerHTML = `
        <div class="card-top-row">
          <span class="el-chip" style="background:${pEl.bgColor};color:${pEl.darkColor};border-color:${pEl.color}">
            <span class="el-svg">${pEl.svg}</span>${pEl.name}
          </span>
          <span class="pct-pill ${pPct > 100 ? "pct-up" : pPct < 100 ? "pct-down" : ""}">状态 ${pPct}%</span>
        </div>
        <div class="card-name-row">
          <span class="pet-title">${pPet.nickname}</span>
          <span class="pet-lv">${pPet.level}级</span>
        </div>
        <div class="card-meta-row">
          <span class="stars-row" title="宠物档次 ${pPet.grade}星">${renderStars(pPet.grade)}</span>
          ${statusBadgeHtml(pPet.status) || '<span class="status-ok">活力充沛</span>'}
        </div>
        <div class="hearts-bar" title="兴奋度/心情值 (${pPet.mood}/6)">
          <span class="hearts-label">心情</span>
          <span class="hearts-icons">${renderHearts(pPet.mood)}</span>
        </div>
      `;

      // --- Center Stage Sprites & Ground Bars ---
      const eSprite = document.getElementById("enemy-sprite");
      eSprite.src = eSp.frontSprite;
      eSprite.classList.toggle("boss-sprite", Boolean(eSp.isBoss));

      const pSprite = document.getElementById("player-sprite");
      pSprite.src = pSp.backSprite;

      // Enemy Red-Black HP Bar
      const eHpPct = Math.max(0, Math.min(100, (ePet.hp / ePet.stats.maxHp) * 100));
      document.getElementById("enemy-hp-fill").style.width = `${eHpPct}%`;
      document.getElementById("enemy-hp-text").textContent = `HP ${ePet.hp}/${ePet.stats.maxHp}`;

      // Player Red-Blue HP/MP Bars
      const pHpPct = Math.max(0, Math.min(100, (pPet.hp / pPet.stats.maxHp) * 100));
      const pMpPct = Math.max(0, Math.min(100, (pPet.mp / pPet.stats.maxMp) * 100));
      document.getElementById("player-hp-fill").style.width = `${pHpPct}%`;
      document.getElementById("player-hp-text").textContent = `HP ${pPet.hp}/${pPet.stats.maxHp}`;
      document.getElementById("player-mp-fill").style.width = `${pMpPct}%`;
      document.getElementById("player-mp-text").textContent = `MP ${pPet.mp}/${pPet.stats.maxMp}`;

      // Green EXP Bar
      const expPct = Math.max(0, Math.min(100, (pPet.exp / pPet.nextLevelExp) * 100));
      document.getElementById("player-exp-fill").style.width = `${expPct}%`;
      document.getElementById("player-exp-text").textContent = `EXP ${pPet.exp}/${pPet.nextLevelExp}`;

      // Quick catch button visibility
      const quickCatch = document.getElementById("battle-quick-catch");
      quickCatch.style.display = this.battle.isBoss ? "none" : "inline-flex";

      this.renderSubPanel();
    }

    renderSubPanel() {
      const panel = document.getElementById("battle-subpanel");
      if (!this.subPanel) {
        panel.classList.add("hidden");
        panel.innerHTML = "";
        return;
      }
      panel.classList.remove("hidden");

      const state = this.app.state;
      const pPet = this.getActivePlayerPet();
      const ePet = this.battle.enemy;
      const eSp = PK.PET_SPECIES[ePet.speciesId];

      if (this.subPanel === "skills") {
        let html = `
          <div class="subpanel-head">
            <span>选择出招技能</span>
            <button class="sub-close" data-close-sub="1">返回</button>
          </div>
          <div class="skills-grid">
        `;
        pPet.skills.forEach((slot, idx) => {
          const sk = PK.SKILLS[slot.id];
          const el = PK.ELEMENTS[sk.element];
          const eff = sk.category === "status" ? { tag: "status", label: "异常" } : PK.getEffectiveness(sk.element, eSp.element);
          const enoughMp = pPet.mp >= sk.mpCost;
          const enoughPp = slot.pp > 0;
          const disabled = !enoughMp || !enoughPp;

          html += `
            <button class="skill-card ${disabled ? "disabled" : ""}" data-skill-idx="${idx}" ${disabled ? "disabled" : ""}>
              <div class="sk-top">
                <span class="el-chip mini" style="background:${el.bgColor};color:${el.darkColor};border-color:${el.color}">
                  <span class="el-svg">${el.svg}</span>${el.name}
                </span>
                <span class="sk-name">${sk.name}</span>
                ${
                  eff.tag === "super"
                    ? '<span class="eff-tag super">克制!</span>'
                    : eff.tag === "weak"
                    ? '<span class="eff-tag weak">微弱</span>'
                    : ""
                }
              </div>
              <div class="sk-meta">
                <span>${sk.category === "physical" ? "物理" : sk.category === "special" ? "特殊" : "变化"} ${sk.power ? "威力" + sk.power : ""}</span>
                <span>PP ${slot.pp}/${slot.maxPp} · MP ${sk.mpCost}</span>
              </div>
            </button>
          `;
        });
        // If all 4 skills have 0 PP or insufficient MP, offer Struggle
        const anyUsable = pPet.skills.some((s) => s.pp > 0 && pPet.mp >= PK.SKILLS[s.id].mpCost);
        if (!anyUsable) {
          html += `
            <button class="skill-card" data-skill-struggle="1">
              <div class="sk-top"><span class="sk-name">奋力挣扎</span></div>
              <div class="sk-meta"><span>物理 威力30</span><span>无消耗保底</span></div>
            </button>
          `;
        }
        html += `</div>`;
        panel.innerHTML = html;

        panel.querySelectorAll("[data-skill-idx]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const idx = Number(btn.getAttribute("data-skill-idx"));
            this.handleUseSkill(idx);
          });
        });
        const stBtn = panel.querySelector("[data-skill-struggle]");
        if (stBtn) stBtn.addEventListener("click", () => this.handleUseSkill(-1));
      } else if (this.subPanel === "bag") {
        const balls = Object.entries(state.inventory).filter(([id, cnt]) => cnt > 0 && PK.ITEMS[id]?.category === "ball");
        const meds = Object.entries(state.inventory).filter(([id, cnt]) => cnt > 0 && PK.ITEMS[id]?.category === "medicine");
        const list = this.bagTab === "ball" ? balls : meds;

        let html = `
          <div class="subpanel-head">
            <div class="sub-tabs">
              <button class="sub-tab ${this.bagTab === "ball" ? "active" : ""}" data-btab="ball">封印球(捕捉)</button>
              <button class="sub-tab ${this.bagTab === "medicine" ? "active" : ""}" data-btab="medicine">恢复药剂</button>
            </div>
            <button class="sub-close" data-close-sub="1">返回</button>
          </div>
          <div class="battle-items-list">
        `;

        if (list.length === 0) {
          html += `<div class="empty-tip">当前分类没有可用道具</div>`;
        } else {
          list.forEach(([id, count]) => {
            const item = PK.ITEMS[id];
            const actionLabel = item.category === "ball" ? "投掷捕捉" : "使用";
            html += `
              <div class="b-item-row">
                <div class="b-item-info">
                  <span class="b-item-dot" style="background:${item.color}"></span>
                  <div>
                    <div class="b-item-name">${item.name} <span class="b-qty">x${count}</span></div>
                    <div class="b-item-desc">${item.description}</div>
                  </div>
                </div>
                <button class="retro-btn small" data-use-item="${id}">${actionLabel}</button>
              </div>
            `;
          });
        }
        html += `</div>`;
        panel.innerHTML = html;

        panel.querySelectorAll("[data-btab]").forEach((t) => {
          t.addEventListener("click", () => {
            PK.audio.click();
            this.bagTab = t.getAttribute("data-btab");
            this.renderSubPanel();
          });
        });
        panel.querySelectorAll("[data-use-item]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.getAttribute("data-use-item");
            this.handleUseBattleItem(id);
          });
        });
      } else if (this.subPanel === "pets") {
        const mustSwitch = pPet.hp <= 0;
        let html = `
          <div class="subpanel-head">
            <span>${mustSwitch ? "出战宠物已倒下！请选择下一只宠物" : "切换出战宠物"}</span>
            ${mustSwitch ? "" : '<button class="sub-close" data-close-sub="1">返回</button>'}
          </div>
          <div class="battle-pets-list">
        `;
        state.party.forEach((pet, idx) => {
          const sp = PK.PET_SPECIES[pet.speciesId];
          const el = PK.ELEMENTS[sp.element];
          const isCurrent = idx === state.activePartyIndex;
          const fainted = pet.hp <= 0;
          html += `
            <div class="b-pet-row ${isCurrent ? "current" : ""} ${fainted ? "fainted" : ""}">
              <img src="${sp.frontSprite}" class="mini-pet-img" alt="${sp.name}" />
              <div class="b-pet-meta">
                <div class="b-pet-top">
                  <strong>${pet.nickname}</strong> <span>${pet.level}级</span>
                  <span class="el-chip mini" style="background:${el.bgColor};color:${el.darkColor};border-color:${el.color}">${el.name}</span>
                  ${statusBadgeHtml(pet.status)}
                </div>
                <div class="b-pet-bars">
                  <span>HP ${pet.hp}/${pet.stats.maxHp}</span>
                  <span>MP ${pet.mp}/${pet.stats.maxMp}</span>
                </div>
              </div>
              <button class="retro-btn small" data-switch-idx="${idx}" ${isCurrent || fainted ? "disabled" : ""}>
                ${isCurrent ? "出战中" : fainted ? "濒死" : "上场"}
              </button>
            </div>
          `;
        });
        html += `</div>`;
        panel.innerHTML = html;

        panel.querySelectorAll("[data-switch-idx]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const idx = Number(btn.getAttribute("data-switch-idx"));
            this.handleSwitchPet(idx, mustSwitch);
          });
        });
      }

      const closeBtn = panel.querySelector("[data-close-sub]");
      if (closeBtn) {
        closeBtn.addEventListener("click", () => {
          PK.audio.click();
          this.subPanel = null;
          this.renderSubPanel();
        });
      }
    }

    async spawnFloatingPopup(targetSide, text, cls = "") {
      const stage = document.getElementById("battle-stage");
      const el = document.createElement("div");
      el.className = `dmg-popup ${targetSide} ${cls}`;
      el.textContent = text;
      stage.appendChild(el);
      setTimeout(() => el.remove(), 950);
    }

    async animateAttack(side, isSuper) {
      const sprite = document.getElementById(side === "player" ? "player-sprite" : "enemy-sprite");
      const defender = document.getElementById(side === "player" ? "enemy-sprite" : "player-sprite");
      sprite.classList.add(side === "player" ? "lunge-player" : "lunge-enemy");
      await sleep(160);
      PK.audio.hit(isSuper);
      defender.classList.add("hit-flash");
      await sleep(260);
      sprite.classList.remove("lunge-player", "lunge-enemy");
      defender.classList.remove("hit-flash");
    }

    async executeSingleAttack(attacker, defender, skill, attackerSide) {
      const atkName = attackerSide === "player" ? attacker.nickname : PK.PET_SPECIES[attacker.speciesId].name;
      const defSide = attackerSide === "player" ? "enemy" : "player";
      const defName = defSide === "player" ? defender.nickname : PK.PET_SPECIES[defender.speciesId].name;

      // Check Sleep
      if (attacker.status && attacker.status.type === "sleep") {
        attacker.status.turns -= 1;
        if (attacker.status.turns > 0) {
          this.addLog(`${atkName} 正在呼呼大睡，无法行动！`);
          await sleep(420);
          return false;
        } else {
          attacker.status = null;
          this.addLog(`${atkName} 醒过来了！`);
          this.renderAll();
          await sleep(300);
        }
      }

      // Check Paralyze skip
      if (attacker.status && attacker.status.type === "paralyze" && Math.random() < 0.25) {
        this.addLog(`${atkName} 浑身麻痹，动弹不得！`);
        await sleep(420);
        return false;
      }

      this.addLog(`${atkName} 使用了【${skill.name}】！`);
      if (!skill.alwaysHit && Math.random() * 100 > skill.accuracy) {
        await sleep(220);
        this.spawnFloatingPopup(defSide, "MISS", "miss");
        this.addLog(`但是没有命中 ${defName}！`);
        await sleep(350);
        return false;
      }

      const applyBuffsAndEffects = () => {
        if (skill.cureSelf && attacker.status) {
          attacker.status = null;
          this.addLog(`${atkName} 的异常状态被净化了！`);
        }
        if (skill.healRatio) {
          const healAmt = Math.max(1, Math.round(attacker.stats.maxHp * skill.healRatio));
          attacker.hp = Math.min(attacker.stats.maxHp, attacker.hp + healAmt);
          this.spawnFloatingPopup(attackerSide, `+${healAmt}`, "heal");
          this.addLog(`${atkName} 回复了 ${healAmt} 点生命！`);
        }
        if (skill.buff) {
          attacker._buffs = attacker._buffs || { atk: 1, def: 1, spd: 1 };
          Object.entries(skill.buff).forEach(([k, m]) => {
            attacker._buffs[k] = Math.min(2.2, (attacker._buffs[k] || 1) * m);
          });
          this.addLog(`${atkName} 的战斗能力提升了！`);
        }
        if (skill.debuff) {
          defender._buffs = defender._buffs || { atk: 1, def: 1, spd: 1 };
          Object.entries(skill.debuff).forEach(([k, m]) => {
            defender._buffs[k] = Math.max(0.45, (defender._buffs[k] || 1) * m);
          });
          this.addLog(`${defName} 的属性下降了！`);
        }
        if (skill.purgeEnemyBuff) {
          defender._buffs = { atk: 1, def: 1, spd: 1 };
          defender._shield = null;
          this.addLog(`${defName} 的增益状态被驱散了！`);
        }
        if (skill.shieldTurns) {
          attacker._shield = {
            turns: skill.shieldTurns,
            reflectRatio: skill.reflectRatio || 0,
            dmgReduce: skill.dmgReduce || 1.0,
            endureOnce: Boolean(skill.endureOnce),
          };
          this.addLog(`${atkName} 展开了守护屏障！`);
        }
      };

      if (skill.category === "status") {
        await this.animateAttack(attackerSide, false);
        applyBuffsAndEffects();
        if (skill.statusEffect && Math.random() < (skill.statusEffect.chance ?? 1)) {
          if (defender.status) {
            this.addLog(`${defName} 已经处于异常状态了！`);
          } else {
            const stType = skill.statusEffect.type;
            defender.status = {
              type: stType,
              turns: stType === "sleep" ? (skill.statusEffect.turns || 2) : 99,
            };
            const stName = PK.battleEngine.STATUS_NAMES[stType];
            this.spawnFloatingPopup(defSide, stName, "status");
            this.addLog(`${defName} 陷入了【${stName}】状态！`);
          }
        }
        this.renderAll();
        await sleep(350);
        return false;
      }

      const res = PK.battleEngine.calcDamage(attacker, defender, skill);
      await this.animateAttack(attackerSide, res.effectiveness.mult > 1);

      let finalDmg = res.damage;
      if (defender._shield && defender._shield.endureOnce && defender.hp - finalDmg <= 0) {
        finalDmg = Math.max(0, defender.hp - 1);
        defender._shield.endureOnce = false;
        this.addLog(`${defName} 的铜墙铁壁抵挡了致命一击！`);
      }
      defender.hp = Math.max(0, defender.hp - finalDmg);

      let tagText = `-${finalDmg}`;
      if (res.hitCount > 1) tagText = `${res.hitCount}连击 -${finalDmg}`;
      else if (res.isCrit) tagText = `暴击! -${finalDmg}`;
      else if (res.effectiveness.tag === "super") tagText = `克制! -${finalDmg}`;
      this.spawnFloatingPopup(defSide, tagText, res.effectiveness.tag);

      let extra = "";
      if (res.effectiveness.tag === "super") extra += " 效果拔群！";
      if (res.effectiveness.tag === "weak") extra += " 效果微弱…";
      if (res.isCrit) extra += " 击中要害！";
      this.addLog(`对 ${defName} 造成了 ${finalDmg} 点伤害！${extra}`);

      // Drain / Recoil / Reflect / Restore MP
      if (skill.drainRatio && finalDmg > 0) {
        const drain = Math.max(1, Math.round(finalDmg * skill.drainRatio));
        attacker.hp = Math.min(attacker.stats.maxHp, attacker.hp + drain);
        this.addLog(`${atkName} 吸取了 ${drain} 点生命！`);
      }
      if (skill.restoreMp) {
        attacker.mp = Math.min(attacker.stats.maxMp, attacker.mp + skill.restoreMp);
        this.addLog(`${atkName} 回复了 ${skill.restoreMp} 点 MP！`);
      }
      if (skill.recoilRatio && finalDmg > 0) {
        const rec = Math.max(1, Math.round(finalDmg * skill.recoilRatio));
        attacker.hp = Math.max(1, attacker.hp - rec);
        this.addLog(`${atkName} 承受了 ${rec} 点反作用力伤害！`);
      }
      if (defender._shield && defender._shield.reflectRatio && finalDmg > 0) {
        const ref = Math.max(1, Math.round(finalDmg * defender._shield.reflectRatio));
        attacker.hp = Math.max(0, attacker.hp - ref);
        this.addLog(`${defName} 的尖刺护盾反弹了 ${ref} 点伤害！`);
      }

      applyBuffsAndEffects();

      // Secondary status effect
      if (defender.hp > 0 && skill.statusEffect && !defender.status && Math.random() < skill.statusEffect.chance) {
        const stType = skill.statusEffect.type;
        defender.status = {
          type: stType,
          turns: stType === "sleep" ? (skill.statusEffect.turns || 2) : 99,
        };
        const stName = PK.battleEngine.STATUS_NAMES[stType];
        this.spawnFloatingPopup(defSide, stName, "status");
        this.addLog(`${defName} 附加了【${stName}】状态！`);
      }

      this.renderAll();
      await sleep(420);
      return defender.hp <= 0;
    }

    async applyEndOfTurnStatus(pet, side) {
      if (pet.hp <= 0 || !pet.status) return false;
      if (pet.status.type === "poison") {
        const dot = Math.max(1, Math.floor(pet.stats.maxHp * 0.1));
        pet.hp = Math.max(0, pet.hp - dot);
        const name = side === "player" ? pet.nickname : PK.PET_SPECIES[pet.speciesId].name;
        this.spawnFloatingPopup(side, `毒 -${dot}`, "status");
        this.addLog(`${name} 因【中毒】失去了 ${dot} 点 HP！`);
        this.renderAll();
        await sleep(360);
      }
      return pet.hp <= 0;
    }

    async handleUseSkill(skillIdx) {
      if (this.busy) return;
      this.busy = true;
      this.subPanel = null;
      this.renderSubPanel();

      const pPet = this.getActivePlayerPet();
      const ePet = this.battle.enemy;

      let pSkill;
      if (skillIdx >= 0) {
        const slot = pPet.skills[skillIdx];
        pSkill = PK.SKILLS[slot.id];
        slot.pp = Math.max(0, slot.pp - 1);
        pPet.mp = Math.max(0, pPet.mp - pSkill.mpCost);
      } else {
        pSkill = PK.SKILLS.struggle;
      }

      const enemyChoice = PK.battleEngine.chooseEnemySkill(ePet, pPet);
      if (enemyChoice.slot) {
        enemyChoice.slot.pp = Math.max(0, enemyChoice.slot.pp - 1);
        ePet.mp = Math.max(0, ePet.mp - enemyChoice.skill.mpCost);
      }

      const pSpd = PK.battleEngine.getEffectiveSpeed(pPet, pSkill);
      const eSpd = PK.battleEngine.getEffectiveSpeed(ePet, enemyChoice.skill);
      const playerFirst = pSpd >= eSpd;

      if (playerFirst) {
        const eDown = await this.executeSingleAttack(pPet, ePet, pSkill, "player");
        if (eDown) {
          await this.handleEnemyDefeated();
          return;
        }
        const pDown = await this.executeSingleAttack(ePet, pPet, enemyChoice.skill, "enemy");
        if (pDown) {
          await this.handlePlayerPetFainted();
          return;
        }
      } else {
        const pDown = await this.executeSingleAttack(ePet, pPet, enemyChoice.skill, "enemy");
        if (pDown) {
          await this.handlePlayerPetFainted();
          return;
        }
        const eDown = await this.executeSingleAttack(pPet, ePet, pSkill, "player");
        if (eDown) {
          await this.handleEnemyDefeated();
          return;
        }
      }

      if (await this.applyEndOfTurnStatus(pPet, "player")) {
        await this.handlePlayerPetFainted();
        return;
      }
      if (await this.applyEndOfTurnStatus(ePet, "enemy")) {
        await this.handleEnemyDefeated();
        return;
      }

      this.battle.turnCount += 1;
      this.busy = false;
      this.renderAll();
    }

    async handleUseBattleItem(itemId) {
      if (this.busy) return;
      const state = this.app.state;
      const item = PK.ITEMS[itemId];
      if (!item || (state.inventory[itemId] || 0) <= 0) return;

      if (item.category === "ball") {
        if (this.battle.isBoss) {
          PK.audio.error();
          this.addLog("首领【南瓜怪】气场狂暴，无法直接用封印球捕捉！请先击败它！");
          return;
        }
        this.busy = true;
        this.subPanel = null;
        this.renderSubPanel();
        state.inventory[itemId] -= 1;
        if (state.inventory[itemId] <= 0) delete state.inventory[itemId];

        await this.runCaptureSequence(item);
        return;
      }

      // Medicine on active pet
      const pPet = this.getActivePlayerPet();
      this.busy = true;
      this.subPanel = null;
      this.renderSubPanel();

      state.inventory[itemId] -= 1;
      if (state.inventory[itemId] <= 0) delete state.inventory[itemId];

      if (item.healHp) pPet.hp = Math.min(pPet.stats.maxHp, pPet.hp + item.healHp);
      if (item.healMp) pPet.mp = Math.min(pPet.stats.maxMp, pPet.mp + item.healMp);
      if (item.cureStatus) pPet.status = null;
      if (item.moodGain) pPet.mood = Math.min(6, pPet.mood + item.moodGain);
      PK.audio.heal();
      this.spawnFloatingPopup("player", `+道具效果`, "heal");
      this.addLog(`对 ${pPet.nickname} 使用了【${item.name}】！`);
      this.renderAll();
      await sleep(480);

      // Enemy takes its turn
      const ePet = this.battle.enemy;
      const enemyChoice = PK.battleEngine.chooseEnemySkill(ePet, pPet);
      if (enemyChoice.slot) {
        enemyChoice.slot.pp = Math.max(0, enemyChoice.slot.pp - 1);
        ePet.mp = Math.max(0, ePet.mp - enemyChoice.skill.mpCost);
      }
      const pDown = await this.executeSingleAttack(ePet, pPet, enemyChoice.skill, "enemy");
      if (pDown) {
        await this.handlePlayerPetFainted();
        return;
      }
      if (await this.applyEndOfTurnStatus(ePet, "enemy")) {
        await this.handleEnemyDefeated();
        return;
      }
      this.busy = false;
      this.renderAll();
    }

    async runCaptureSequence(ballItem) {
      const ePet = this.battle.enemy;
      const eSp = PK.PET_SPECIES[ePet.speciesId];
      const ballEl = document.getElementById("capture-ball-anim");
      const eSprite = document.getElementById("enemy-sprite");

      this.addLog(`投出了【${ballItem.name}】！`);
      PK.audio.ballThrow();
      ballEl.style.background = `linear-gradient(180deg, ${ballItem.color} 50%, #ffffff 50%)`;
      ballEl.className = "capture-ball throwing";
      await sleep(460);

      eSprite.style.opacity = "0.18";
      const calc = PK.battleEngine.calcCatchProbability(ePet, ballItem);
      const pctText = Math.round(calc.prob * 100);
      this.addLog(`封印共鸣中…（当前捕获率约 ${pctText}%）`);

      for (let i = 0; i < Math.max(1, calc.shakes); i++) {
        ballEl.className = "capture-ball shaking";
        PK.audio.ballShake();
        await sleep(520);
        ballEl.className = "capture-ball settled";
        await sleep(140);
      }

      if (calc.caught) {
        PK.audio.catchSuccess();
        ballEl.className = "capture-ball caught-flash";
        this.addLog(`★ 太棒了！成功收服了【${eSp.name}】(${ePet.level}级)！`);
        const state = this.app.state;
        state.pokedex[ePet.speciesId].captured = true;
        if (state.quests.catch_cub) {
          state.quests.catch_cub.done = true;
        }

        if (state.party.length < 6) {
          state.party.push(ePet);
          this.addLog(`${eSp.name} 已加入随行队伍！`);
        } else {
          state.storageBox.push(ePet);
          this.addLog(`随行队伍已满，${eSp.name} 已传送至宠物仓库！`);
        }

        // Capture also grants bonus EXP to active pet!
        const pPet = this.getActivePlayerPet();
        const bonusExp = Math.floor(ePet.level * 14);
        const growth = PK.petSystem.addExpToPet(pPet, bonusExp, state.inventory);
        this.addLog(`${pPet.nickname} 获得了 ${bonusExp} 点实战经验！`);
        this.renderAll();
        await sleep(950);
        ballEl.className = "capture-ball hidden";
        eSprite.style.opacity = "1";
        await this.finishVictoryGrowth(growth);
        this.app.exitBattle();
        return;
      }

      // Failed catch -> enemy breaks out and attacks!
      ballEl.className = "capture-ball hidden";
      eSprite.style.opacity = "1";
      PK.audio.error();
      this.addLog(`呀！【${eSp.name}】挣脱了封印球！`);
      await sleep(420);

      const pPet = this.getActivePlayerPet();
      const enemyChoice = PK.battleEngine.chooseEnemySkill(ePet, pPet);
      if (enemyChoice.slot) {
        enemyChoice.slot.pp = Math.max(0, enemyChoice.slot.pp - 1);
        ePet.mp = Math.max(0, ePet.mp - enemyChoice.skill.mpCost);
      }
      const pDown = await this.executeSingleAttack(ePet, pPet, enemyChoice.skill, "enemy");
      if (pDown) {
        await this.handlePlayerPetFainted();
        return;
      }
      this.busy = false;
      this.renderAll();
    }

    async handleSwitchPet(newIdx, forcedAfterFaint) {
      if (this.busy && !forcedAfterFaint) return;
      const state = this.app.state;
      const target = state.party[newIdx];
      if (!target || target.hp <= 0) return;

      this.busy = true;
      this.subPanel = null;
      state.activePartyIndex = newIdx;
      PK.audio.click();
      this.addLog(`回来吧，拜托你了 ${target.nickname}！`);
      this.renderAll();
      await sleep(450);

      if (!forcedAfterFaint) {
        const ePet = this.battle.enemy;
        const enemyChoice = PK.battleEngine.chooseEnemySkill(ePet, target);
        if (enemyChoice.slot) {
          enemyChoice.slot.pp = Math.max(0, enemyChoice.slot.pp - 1);
          ePet.mp = Math.max(0, ePet.mp - enemyChoice.skill.mpCost);
        }
        const pDown = await this.executeSingleAttack(ePet, target, enemyChoice.skill, "enemy");
        if (pDown) {
          await this.handlePlayerPetFainted();
          return;
        }
      }

      this.busy = false;
      this.renderAll();
    }

    async handleEscape() {
      // 内测版本：必定逃跑成功
      this.busy = true;
      this.subPanel = null;
      this.renderSubPanel();

      PK.audio.click();
      this.addLog("【内测版本】必定逃跑成功！顺利脱离了战斗！");
      await sleep(450);
      this.app.exitBattle();
    }

    async handleEnemyDefeated() {
      const state = this.app.state;
      const ePet = this.battle.enemy;
      const eSp = PK.PET_SPECIES[ePet.speciesId];
      const pPet = this.getActivePlayerPet();

      this.addLog(`★ ${eSp.name} 倒下了！战斗胜利！`);

      const expGain = Math.floor((this.battle.isBoss ? 120 : 28) * ePet.level * 0.72);
      const goldGain = Math.floor((this.battle.isBoss ? 500 : 35) + ePet.level * (this.battle.isBoss ? 20 : 8));
      state.gold += goldGain;
      pPet.mood = Math.min(6, pPet.mood + 1);

      this.addLog(`获得金币 +${goldGain}G，${pPet.nickname} 获得了 ${expGain} 经验值！`);

      if (this.battle.isBoss) {
        if (!state.defeatedBosses.includes(this.battle.bossObjectId)) {
          state.defeatedBosses.push(this.battle.bossObjectId);
          state.inventory.mystery_fruit = (state.inventory.mystery_fruit || 0) + 1;
          state.inventory.exp_candy = (state.inventory.exp_candy || 0) + 2;
          this.addLog("首领首次讨伐奖励：神秘果实 x1、智慧经验果 x2！");
        }
        if (state.quests.defeat_pumpkin) {
          state.quests.defeat_pumpkin.done = true;
        }
      }

      const growth = PK.petSystem.addExpToPet(pPet, expGain, state.inventory);
      this.renderAll();
      await sleep(850);
      await this.finishVictoryGrowth(growth);
      this.app.exitBattle();
    }

    async finishVictoryGrowth(growth) {
      const state = this.app.state;
      const pPet = this.getActivePlayerPet();

      if (growth.leveledUp) {
        PK.audio.evolve();
        this.addLog(`▲ ${pPet.nickname} 升到了 ${growth.toLevel} 级！`);
        if (growth.learnedMoves.length > 0) {
          this.addLog(`学会了新技能：${growth.learnedMoves.join("、")}！`);
        }
        this.renderAll();
        await sleep(700);
      }

      if (growth.transform) {
        const tf = growth.transform;
        state.pokedex[tf.toSpeciesId].encountered = true;
        state.pokedex[tf.toSpeciesId].captured = true;
        if (state.quests.evolve_bear) state.quests.evolve_bear.done = true;
        await this.app.modals.showTransformModal(tf);
      }
    }

    openPetSelector(forced = false) {
      PK.petPanel.open({
        app: this.app,
        mode: "battle",
        forced,
        onSelectBattlePet: (idx) => this.handleSwitchPet(idx, forced),
        onClose: () => {
          this.subPanel = null;
          this.renderSubPanel();
        },
      });
    }

    async handlePlayerPetFainted() {
      const state = this.app.state;
      const pPet = this.getActivePlayerPet();
      pPet.mood = Math.max(1, pPet.mood - 1);
      this.addLog(`${pPet.nickname} 失去了战斗能力！`);
      this.renderAll();
      await sleep(500);

      const hasAlive = state.party.some((p) => p.hp > 0);
      if (hasAlive) {
        this.busy = false;
        this.openPetSelector(true);
      } else {
        PK.audio.error();
        this.addLog("队伍已全军覆没！正在紧急撤回翠微营地休整…");
        await sleep(1100);
        state.party.forEach((p) => PK.petSystem.healPetFull(p));
        state.player.x = PK.MAP_DATA.spawn.x;
        state.player.y = PK.MAP_DATA.spawn.y;
        this.app.renderer.syncSpawn(state.player.x, state.player.y);
        this.app.exitBattle();
        this.app.showToast("已撤回翠微营地并恢复全队体力！");
      }
    }
  }

  PK.BattleView = BattleView;
})(window);
