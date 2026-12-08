(function (global) {
  const PK = (global.PetKingdom = global.PetKingdom || {});

  const CROSSED_SWORDS_SVG = `<svg viewBox="0 0 16 16" class="crossed-swords-ico" shape-rendering="crispEdges">
    <path d="M2 13l2 1 8-8 1-3-3 1-8 8z" fill="#e6f2ff" stroke="#1e1526" stroke-width="1"/>
    <path d="M14 13l-2 1-8-8-1-3 3 1 8 8z" fill="#ffd966" stroke="#1e1526" stroke-width="1"/>
    <rect x="2" y="11" width="3" height="2" fill="#8f4d22"/>
    <rect x="11" y="11" width="3" height="2" fill="#8f4d22"/>
  </svg>`;

  const STAR_FULL = `<svg viewBox="0 0 16 16" class="px-ico"><path d="M8 1l2 4 4.5.7-3.2 3.1.8 4.4L8 11.1 3.9 13.2l.8-4.4L1.5 5.7 6 5z" fill="#ffd43b" stroke="#8c5a00" stroke-width="1"/></svg>`;
  const STAR_EMPTY = `<svg viewBox="0 0 16 16" class="px-ico"><path d="M8 1l2 4 4.5.7-3.2 3.1.8 4.4L8 11.1 3.9 13.2l.8-4.4L1.5 5.7 6 5z" fill="#4f485e" stroke="#2c2638" stroke-width="1"/></svg>`;
  const HEART_FULL = `<svg viewBox="0 0 16 16" class="px-ico"><path d="M8 14S2 9.8 2 5.4A3.2 3.2 0 018 3.6a3.2 3.2 0 016 1.8C14 9.8 8 14 8 14z" fill="#ff4d6d" stroke="#7a1228" stroke-width="1.2"/></svg>`;
  const HEART_EMPTY = `<svg viewBox="0 0 16 16" class="px-ico"><path d="M8 14S2 9.8 2 5.4A3.2 3.2 0 018 3.6a3.2 3.2 0 016 1.8C14 9.8 8 14 8 14z" fill="#423a4f" stroke="#262030" stroke-width="1.2"/></svg>`;

  function renderStarsHtml(grade) {
    let html = "";
    for (let i = 1; i <= 5; i++) html += i <= grade ? STAR_FULL : STAR_EMPTY;
    return html;
  }

  function renderHeartsHtml(mood) {
    let html = "";
    for (let i = 1; i <= 6; i++) html += i <= mood ? HEART_FULL : HEART_EMPTY;
    return html;
  }

  function getEvoStatusText(pet, sp, inventory) {
    if (sp.stage === 1 && sp.mutations && inventory) {
      const hasMutItem = Object.keys(sp.mutations).some((itemId) => (inventory[itemId] || 0) > 0);
      if (hasMutItem) {
        return `可异化（${sp.mutateLevel || sp.evolveLevel || 20}级优先异化）`;
      }
    }
    if (sp.evolvesTo && PK.PET_SPECIES[sp.evolvesTo]) {
      return `可进化（${sp.evolveLevel}级→${PK.PET_SPECIES[sp.evolvesTo].name}）`;
    }
    return "不可进化";
  }

  class PetSelectorPanel {
    constructor() {
      this.selectedIdx = 0;
      this.opts = null;
    }

    open(opts) {
      // opts: { app, mode: 'overworld'|'battle', forced?: boolean, onSelectBattlePet?: (idx)=>void, onClose?: ()=>void }
      this.opts = opts;
      const state = opts.app.state;
      this.selectedIdx = Math.min(state.activePartyIndex || 0, Math.max(0, state.party.length - 1));
      this.render();
    }

    render() {
      const { app, mode, forced, onSelectBattlePet, onClose } = this.opts;
      const state = app.state;
      const party = state.party;
      const pet = party[this.selectedIdx] || party[0];
      const sp = PK.PET_SPECIES[pet.speciesId];
      const el = PK.ELEMENTS[sp.element];
      const activeIdx = state.activePartyIndex || 0;

      const expPct = Math.max(0, Math.min(100, (pet.exp / Math.max(1, pet.nextLevelExp)) * 100));
      const hpPct = Math.max(0, Math.min(100, (pet.hp / Math.max(1, pet.stats.maxHp)) * 100));
      const mpPct = Math.max(0, Math.min(100, (pet.mp / Math.max(1, pet.stats.maxMp)) * 100));
      const evoLabel = getEvoStatusText(pet, sp, state.inventory);

      let listRowsHtml = "";
      party.forEach((p, idx) => {
        const pSp = PK.PET_SPECIES[p.speciesId];
        const pEl = PK.ELEMENTS[pSp.element];
        const isActive = idx === activeIdx;
        const isSelected = idx === this.selectedIdx;
        const isFainted = p.hp <= 0;
        const leftIcon = isActive ? CROSSED_SWORDS_SVG : pEl.svg;

        listRowsHtml += `
          <button class="pp-list-row ${isSelected ? "selected" : ""} ${isFainted ? "fainted" : ""}" data-pp-idx="${idx}">
            <span class="pp-row-ico" title="${isActive ? "出战中" : pEl.name + "系"}">${leftIcon}</span>
            <span class="pp-row-name">${p.nickname}</span>
            <span class="pp-row-lv">${p.level}级</span>
          </button>
        `;
      });

      const isCurrentActive = this.selectedIdx === activeIdx;
      const canDeploy =
        mode === "battle" ? !isCurrentActive && pet.hp > 0 : !isCurrentActive;
      const deployLabel =
        mode === "battle"
          ? isCurrentActive
            ? "出战中"
            : pet.hp <= 0
            ? "已濒死"
            : "⚔️ 切换上场"
          : isCurrentActive
          ? "当前首位"
          : "⚔️ 设为出战";

      const boxRowHtml =
        mode === "overworld" && state.storageBox.length > 0
          ? `<button id="pp-box-btn" class="retro-btn small secondary">📦 仓库(${state.storageBox.length})</button>`
          : "";

      const html = `
        <div class="pp-panel-root">
          <!-- Upper Half: Deep Brown Wooden Frame -->
          <div class="pp-upper-wood">
            <div class="pp-wood-header">
              <span>${forced ? "⚠ 请选择下一只出战宠物" : mode === "battle" ? "宠物选取与状态" : "宠物队伍与状态"}</span>
              <div class="pp-header-actions">
                ${boxRowHtml}
                <button id="pp-deploy-btn" class="retro-btn small" ${canDeploy ? "" : "disabled"}>${deployLabel}</button>
                ${forced ? "" : `<button id="pp-close-btn" class="modal-close">✕</button>`}
              </div>
            </div>

            <div class="pp-upper-split">
              <!-- Upper-Left: Pet Portrait Preview & 6 Hearts -->
              <div class="pp-preview-box">
                <div class="pp-preview-top">
                  <span class="pp-corner-el" style="background:${el.bgColor};border-color:${el.color}" title="${el.name}系">
                    ${el.svg}
                  </span>
                  <div class="pp-lv-exp">
                    <div class="pp-lv-row">
                      <span>${pet.level}级</span>
                      <span class="pp-exp-nums">${pet.exp}/${pet.nextLevelExp}</span>
                    </div>
                    <div class="pp-exp-track"><div class="pp-exp-fill" style="width:${expPct}%"></div></div>
                  </div>
                </div>

                <div class="pp-sprite-stage">
                  <img src="${sp.frontSprite}" alt="${sp.name}" class="pp-full-sprite" />
                </div>

                <div class="pp-hearts-edge" title="兴奋度/心情值 ${pet.mood}/6">
                  ${renderHeartsHtml(pet.mood)}
                </div>
              </div>

              <!-- Upper-Right: Scrollable Party List -->
              <div class="pp-list-wrap">
                <div class="pp-list-scroll">
                  ${listRowsHtml}
                </div>
              </div>
            </div>
          </div>

          <!-- Lower Half: Beige Parchment Detail Card with Bottom-Left Curled Corner -->
          <div class="pp-lower-parchment">
            <div class="pp-parchment-tags">
              <span class="pp-green-tag">${el.name}系</span>
              <span class="pp-green-sep">·</span>
              <span class="pp-green-tag">${evoLabel}</span>
              ${pet.status ? `<span class="status-pill status-${pet.status.type}">${PK.battleEngine.STATUS_NAMES[pet.status.type]}</span>` : ""}
            </div>

            <div class="pp-stats-cols">
              <!-- Left Stats Column: HP, MP, Grade Stars -->
              <div class="pp-stats-left">
                <div class="pp-stat-bar-row">
                  <span class="pp-stat-lbl">生命</span>
                  <div class="pp-black-track">
                    <div class="pp-red-fill" style="width:${hpPct}%"></div>
                  </div>
                  <span class="pp-stat-val">${pet.hp}/${pet.stats.maxHp}</span>
                </div>
                <div class="pp-stat-bar-row">
                  <span class="pp-stat-lbl">法力</span>
                  <div class="pp-black-track">
                    <div class="pp-blue-fill" style="width:${mpPct}%"></div>
                  </div>
                  <span class="pp-stat-val">${pet.mp}/${pet.stats.maxMp}</span>
                </div>
                <div class="pp-stat-bar-row">
                  <span class="pp-stat-lbl">档次</span>
                  <span class="pp-grade-stars">${renderStarsHtml(pet.grade)}</span>
                </div>
              </div>

              <!-- Right Stats Column: 力量 / 防御 / 敏捷 -->
              <div class="pp-stats-right">
                <div class="pp-num-stat"><span>力量</span><strong>${pet.stats.atk}</strong></div>
                <div class="pp-num-stat"><span>防御</span><strong>${pet.stats.def}</strong></div>
                <div class="pp-num-stat"><span>敏捷</span><strong>${pet.stats.spd}</strong></div>
              </div>
            </div>

            <!-- Bottom Independent Dark Flavor Text Box -->
            <div class="pp-flavor-bar">
              <div class="pp-flavor-text">${sp.description}</div>
            </div>
          </div>
        </div>
      `;

      app.modals.open(html, Boolean(forced));

      // Bind interactions
      app.modals.box.querySelectorAll("[data-pp-idx]").forEach((row) => {
        row.addEventListener("click", () => {
          PK.audio.click();
          this.selectedIdx = Number(row.getAttribute("data-pp-idx"));
          this.render();
        });
      });

      const closeBtn = document.getElementById("pp-close-btn");
      if (closeBtn) {
        closeBtn.addEventListener("click", () => {
          PK.audio.click();
          app.modals.close();
          if (onClose) onClose();
        });
      }

      const deployBtn = document.getElementById("pp-deploy-btn");
      if (deployBtn) {
        deployBtn.addEventListener("click", () => {
          if (!canDeploy) return;
          PK.audio.click();
          if (mode === "battle") {
            app.modals.close();
            if (onSelectBattlePet) onSelectBattlePet(this.selectedIdx);
          } else {
            const [chosen] = state.party.splice(this.selectedIdx, 1);
            state.party.unshift(chosen);
            state.activePartyIndex = 0;
            this.selectedIdx = 0;
            app.refreshHUD();
            this.render();
          }
        });
      }

      const boxBtn = document.getElementById("pp-box-btn");
      if (boxBtn) {
        boxBtn.addEventListener("click", () => {
          PK.audio.click();
          this.openStorageSwap();
        });
      }
    }

    openStorageSwap() {
      const { app } = this.opts;
      const state = app.state;
      let rows = "";
      state.storageBox.forEach((pet, bIdx) => {
        const sp = PK.PET_SPECIES[pet.speciesId];
        rows += `
          <div class="m-pet-row">
            <img src="${sp.frontSprite}" class="mini-pet-img" />
            <div class="m-pet-info">
              <strong>${pet.nickname}</strong> (${pet.level}级 · ${PK.ELEMENTS[sp.element].name} · ★${pet.grade})
            </div>
            <button class="retro-btn small" data-swap-box="${bIdx}">换入队伍</button>
          </div>
        `;
      });

      app.modals.open(`
        <div class="modal-head">
          <span>📦 宠物仓库（点击换入随行队伍）</span>
          <button class="modal-close" id="pp-back-party">返回队伍</button>
        </div>
        <div class="modal-scroll">${rows || '<div class="empty-tip">仓库为空</div>'}</div>
      `);

      document.getElementById("pp-back-party").addEventListener("click", () => {
        PK.audio.click();
        this.render();
      });

      app.modals.box.querySelectorAll("[data-swap-box]").forEach((btn) => {
        btn.addEventListener("click", () => {
          PK.audio.click();
          const bIdx = Number(btn.getAttribute("data-swap-box"));
          if (state.party.length < 6) {
            state.party.push(state.storageBox.splice(bIdx, 1)[0]);
          } else {
            const out = state.party[state.party.length - 1];
            state.party[state.party.length - 1] = state.storageBox[bIdx];
            state.storageBox[bIdx] = out;
          }
          this.render();
        });
      });
    }
  }

  PK.petPanel = new PetSelectorPanel();
})(window);
