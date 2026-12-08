(function (global) {
  const PK = (global.PetKingdom = global.PetKingdom || {});

  function expForLevel(level) {
    return Math.floor(15 * Math.pow(level, 1.8));
  }

  function calcStats(speciesId, level) {
    const sp = PK.PET_SPECIES[speciesId];
    const lv = Math.max(1, Math.min(60, level));
    const b = sp.lv1;
    const g = sp.growth;
    const stat = (baseVal, growthVal) => Math.round(baseVal + growthVal * (lv - 1));

    const maxHp = stat(b.hp, g.hp);
    const maxMp = stat(b.mp, g.mp);
    const atk = stat(b.atk, g.atk);
    const def = stat(b.def, g.def);
    const spd = stat(b.spd, g.spd);

    return {
      maxHp,
      maxMp,
      atk,
      def,
      matk: atk,
      mdef: def,
      spd,
    };
  }

  function buildSkillSlots(speciesId, level) {
    const sp = PK.PET_SPECIES[speciesId];
    const learned = [...(sp.starterSkills || [])];
    (sp.learnset || []).forEach((entry) => {
      if (level >= entry.level && !learned.includes(entry.skillId) && learned.length < 4) {
        learned.push(entry.skillId);
      }
    });
    return learned.slice(0, 4).map((skillId) => {
      const sk = PK.SKILLS[skillId] || PK.SKILLS.tackle;
      return { id: sk.id, pp: sk.maxPp, maxPp: sk.maxPp };
    });
  }

  function createPet(speciesId, level = 5, opts = {}) {
    const sp = PK.PET_SPECIES[speciesId];
    const lv = Math.max(1, Math.min(60, level));
    const grade = opts.grade || sp.grade || 3;
    const stats = calcStats(speciesId, lv);
    const uid = opts.uid || `pet_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    return {
      uid,
      speciesId,
      nickname: opts.nickname || sp.name,
      level: lv,
      exp: 0,
      nextLevelExp: expForLevel(lv),
      grade,
      mood: opts.mood !== undefined ? opts.mood : (sp.isBoss ? 4 : 5),
      hp: stats.maxHp,
      mp: stats.maxMp,
      status: null,
      skills: buildSkillSlots(speciesId, lv),
      stats,
      isMutated: Boolean(sp.isMutation),
    };
  }

  function refreshPetStats(pet, keepHpRatio = true) {
    const oldMaxHp = pet.stats.maxHp || 1;
    const oldMaxMp = pet.stats.maxMp || 1;
    const hpRatio = pet.hp / oldMaxHp;
    const mpRatio = pet.mp / oldMaxMp;

    const nextStats = calcStats(pet.speciesId, pet.level);
    pet.stats = nextStats;
    pet.nextLevelExp = expForLevel(pet.level);
    if (keepHpRatio) {
      pet.hp = pet.hp <= 0 ? 0 : Math.max(1, Math.min(nextStats.maxHp, Math.round(nextStats.maxHp * hpRatio)));
      pet.mp = Math.min(nextStats.maxMp, Math.round(nextStats.maxMp * mpRatio));
    } else {
      pet.hp = nextStats.maxHp;
      pet.mp = nextStats.maxMp;
    }
  }

  function getMoodPct(pet) {
    const m = pet.mood ?? 4;
    if (m >= 6) return 120;
    if (m === 5) return 110;
    if (m >= 3) return 100;
    if (m >= 1) return 90;
    return 80;
  }

  function getCardConditionPct(pet, opponentPet) {
    const sp = PK.PET_SPECIES[pet.speciesId];
    let pct = getMoodPct(pet);
    if (opponentPet) {
      const oppSp = PK.PET_SPECIES[opponentPet.speciesId];
      const eff = PK.getEffectiveness(sp.element, oppSp.element);
      if (eff.mult > 1) pct += 20;
      else if (eff.mult < 1) pct -= 20;
    }
    return Math.max(60, Math.min(150, pct));
  }

  function healPetFull(pet) {
    refreshPetStats(pet, false);
    pet.status = null;
    pet.skills.forEach((s) => {
      const sk = PK.SKILLS[s.id];
      if (sk) {
        s.maxPp = sk.maxPp;
        s.pp = sk.maxPp;
      }
    });
    if (pet.mood < 5) pet.mood = 5;
  }

  function learnMovesForLevel(pet) {
    const sp = PK.PET_SPECIES[pet.speciesId];
    const newlyLearned = [];
    (sp.learnset || []).forEach((entry) => {
      if (pet.level >= entry.level) {
        const already = pet.skills.some((s) => s.id === entry.skillId);
        if (!already) {
          const sk = PK.SKILLS[entry.skillId];
          if (!sk) return;
          if (pet.skills.length < 4) {
            pet.skills.push({ id: entry.skillId, pp: sk.maxPp, maxPp: sk.maxPp });
            newlyLearned.push(sk.name);
          } else {
            const starterIdx = pet.skills.findIndex((s) => s.id === "tackle" || s.id === "scratch");
            if (starterIdx !== -1 && (sk.power >= 60 || sk.healRatio)) {
              pet.skills[starterIdx] = { id: entry.skillId, pp: sk.maxPp, maxPp: sk.maxPp };
              newlyLearned.push(sk.name);
            }
          }
        }
      }
    });
    return newlyLearned;
  }

  /**
   * Dual-Track Growth Resolver:
   * Priority 1: Special Mutation when inventory holds matching mutation item & Lv >= mutateLevel
   * Priority 2: Regular Evolution when Lv >= evolveLevel
   */
  function checkGrowthTransform(pet, inventory) {
    const sp = PK.PET_SPECIES[pet.speciesId];
    if (!sp || sp.stage !== 1) return null;

    // 1. Priority Mutation Check
    const reqMutLv = sp.mutateLevel || sp.evolveLevel;
    if (sp.mutations && reqMutLv && pet.level >= reqMutLv && inventory) {
      for (const [itemId, targetSpeciesId] of Object.entries(sp.mutations)) {
        if ((inventory[itemId] || 0) > 0 && PK.PET_SPECIES[targetSpeciesId]) {
          inventory[itemId] -= 1;
          if (inventory[itemId] <= 0) delete inventory[itemId];
          const oldName = sp.name;
          const oldSpecies = pet.speciesId;
          pet.speciesId = targetSpeciesId;
          const newSp = PK.PET_SPECIES[targetSpeciesId];
          if (pet.nickname === oldName) pet.nickname = newSp.name;
          pet.isMutated = true;
          pet.grade = newSp.grade || Math.min(5, pet.grade + 1);
          refreshPetStats(pet, false);
          const learned = learnMovesForLevel(pet);
          return {
            kind: "mutation",
            usedItemId: itemId,
            usedItemName: PK.ITEMS[itemId].name,
            fromSpeciesId: oldSpecies,
            fromName: oldName,
            toSpeciesId: targetSpeciesId,
            toName: newSp.name,
            learnedMoves: learned,
          };
        }
      }
    }

    // 2. Regular Evolution Check
    if (sp.evolvesTo && sp.evolveLevel && pet.level >= sp.evolveLevel && PK.PET_SPECIES[sp.evolvesTo]) {
      const oldName = sp.name;
      const oldSpecies = pet.speciesId;
      pet.speciesId = sp.evolvesTo;
      const newSp = PK.PET_SPECIES[sp.evolvesTo];
      if (pet.nickname === oldName) pet.nickname = newSp.name;
      pet.grade = newSp.grade || Math.min(5, pet.grade + 1);
      refreshPetStats(pet, false);
      const learned = learnMovesForLevel(pet);
      return {
        kind: "evolution",
        fromSpeciesId: oldSpecies,
        fromName: oldName,
        toSpeciesId: sp.evolvesTo,
        toName: newSp.name,
        learnedMoves: learned,
      };
    }

    return null;
  }

  function addExpToPet(pet, amount, inventory) {
    const result = {
      gainedExp: amount,
      leveledUp: false,
      fromLevel: pet.level,
      toLevel: pet.level,
      learnedMoves: [],
      transform: null,
    };

    pet.exp += amount;
    while (pet.exp >= pet.nextLevelExp && pet.level < 60) {
      pet.exp -= pet.nextLevelExp;
      pet.level += 1;
      result.leveledUp = true;
      result.toLevel = pet.level;
      refreshPetStats(pet, true);
      pet.hp = Math.min(pet.stats.maxHp, pet.hp + Math.max(4, Math.floor(pet.stats.maxHp * 0.15)));
      pet.mp = Math.min(pet.stats.maxMp, pet.mp + Math.max(3, Math.floor(pet.stats.maxMp * 0.2)));
      const learned = learnMovesForLevel(pet);
      result.learnedMoves.push(...learned);

      if (!result.transform) {
        const tf = checkGrowthTransform(pet, inventory);
        if (tf) result.transform = tf;
      }
    }
    return result;
  }

  function levelToMax(pet, inventory) {
    const result = {
      fromLevel: pet.level,
      toLevel: 60,
      learnedMoves: [],
      transform: null,
    };
    pet.level = 60;
    pet.exp = 0;
    refreshPetStats(pet, false);
    result.learnedMoves = learnMovesForLevel(pet);
    result.transform = checkGrowthTransform(pet, inventory);
    return result;
  }

  PK.petSystem = {
    expForLevel,
    calcStats,
    createPet,
    refreshPetStats,
    getMoodPct,
    getCardConditionPct,
    healPetFull,
    checkGrowthTransform,
    addExpToPet,
    levelToMax,
  };
})(window);
