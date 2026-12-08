(function (global) {
  const PK = (global.PetKingdom = global.PetKingdom || {});

  const SAVE_KEY = "pet_kingdom_retro_save_v1";

  const LEGACY_PET_MAP = {
    antenna: "p01",
    cub: "b02",
    mama_bear: "b02_evo",
    shadow_antenna: "p01_mut",
    platinum_antenna: "m01_mut",
    iron_bear: "m02",
    nether_bear: "b01_mut",
  };

  function createInitialState() {
    const starter = PK.petSystem.createPet("p01", 5);
    const dex = {};
    PK.DEX_ORDER.forEach((id) => {
      dex[id] = { encountered: false, captured: false };
    });
    dex.p01.encountered = true;
    dex.p01.captured = true;

    return {
      version: 3,
      player: {
        name: "小智",
        scene: "village",
        x: PK.SCENES.village.spawn.x,
        y: PK.SCENES.village.spawn.y,
        dir: "down",
        mounted: false,
        mountType: "turtle",
      },
      gold: 500,
      rareEncounterCharges: 0,
      party: [starter],
      activePartyIndex: 0,
      storageBox: [],
      inventory: {
        seal_ball_master: 2,
        seal_ball_basic: 6,
        seal_ball_great: 2,
        hp_potion_s: 4,
        mp_potion_s: 3,
        full_cure: 2,
        mood_snack: 2,
        exp_candy: 1,
      },
      pokedex: dex,
      openedChests: [],
      defeatedBosses: [],
      quests: {
        catch_cub: {
          id: "catch_cub",
          title: "初遇野生伙伴",
          desc: "踩踏深色灌木草丛遭遇野生宠物，并用封印球或大师球成功收服一只新宠物。",
          reward: "300G + 高级封印球 x2",
          done: false,
          claimed: false,
        },
        evolve_bear: {
          id: "evolve_bear",
          title: "成长与异化之路",
          desc: "培养宠物达到进化/异化等级，见证常规进化或背包持有异化道具触发【异化】！",
          reward: "500G + 超级封印球 x2",
          done: false,
          claimed: false,
        },
        defeat_pumpkin: {
          id: "defeat_pumpkin",
          title: "高地首领挑战",
          desc: "前往翠微原野高地，击败 17 级首领【南瓜怪】。",
          reward: "800G + 神秘果实 x1",
          done: false,
          claimed: false,
        },
      },
      settings: {
        muted: false,
      },
    };
  }

  function migratePet(pet) {
    if (!pet || !pet.speciesId) return PK.petSystem.createPet("p01", 5);
    if (!PK.PET_SPECIES[pet.speciesId]) {
      const mapped = LEGACY_PET_MAP[pet.speciesId] || "p01";
      const sp = PK.PET_SPECIES[mapped];
      pet.speciesId = mapped;
      pet.nickname = sp.name;
      pet.grade = sp.grade || 3;
      pet.skills = PK.petSystem.createPet(mapped, pet.level || 5).skills;
    }
    PK.petSystem.refreshPetStats(pet, true);
    return pet;
  }

  function saveGame(state) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      console.warn("Save failed:", e);
      return false;
    }
  }

  function loadGame() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.party) || parsed.party.length === 0) return null;

      parsed.party = parsed.party.map(migratePet);
      parsed.storageBox = (parsed.storageBox || []).map(migratePet);
      if (!parsed.activePartyIndex || parsed.activePartyIndex >= parsed.party.length) {
        parsed.activePartyIndex = 0;
      }

      if (!parsed.version || parsed.version < 3) {
        parsed.version = 3;
        parsed.player.scene = "village";
        parsed.player.x = PK.SCENES.village.spawn.x;
        parsed.player.y = PK.SCENES.village.spawn.y;
      }
      if (!parsed.player.scene || !PK.SCENES[parsed.player.scene]) {
        parsed.player.scene = "village";
      }
      if (!parsed.player.mountType) parsed.player.mountType = "turtle";
      if (typeof parsed.rareEncounterCharges !== "number") parsed.rareEncounterCharges = 0;

      parsed.pokedex = parsed.pokedex || {};
      PK.DEX_ORDER.forEach((id) => {
        if (!parsed.pokedex[id]) parsed.pokedex[id] = { encountered: false, captured: false };
      });
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function resetGame() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (e) {}
    return createInitialState();
  }

  PK.saveSystem = {
    createInitialState,
    saveGame,
    loadGame,
    resetGame,
  };
})(window);
