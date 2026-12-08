(function (global) {
  const PK = (global.PetKingdom = global.PetKingdom || {});

  const STATUS_NAMES = {
    poison: "中毒",
    paralyze: "麻痹",
    sleep: "睡眠",
  };

  function getBuffVal(pet, stat) {
    return (pet._buffs && pet._buffs[stat]) || 1.0;
  }

  function calcDamage(attacker, defender, skill) {
    const atkSp = PK.PET_SPECIES[attacker.speciesId];
    const defSp = PK.PET_SPECIES[defender.speciesId];

    let atkStat = skill.useDefAsAtk
      ? attacker.stats.def * getBuffVal(attacker, "def")
      : attacker.stats.atk * getBuffVal(attacker, "atk");

    let defStat = skill.ignoreDef
      ? Math.max(1, defender.stats.def * 0.35)
      : defender.stats.def * getBuffVal(defender, "def");

    const levelFactor = (2 * attacker.level) / 5 + 2;
    let raw = ((levelFactor * skill.power * (atkStat / Math.max(1, defStat))) / 30) + 3;

    const stab = skill.element === atkSp.element ? 1.18 : 1.0;
    const eff = PK.getEffectiveness(skill.element, defSp.element);
    const moodMult = PK.petSystem.getMoodPct(attacker) / 100;

    // Tactical multipliers
    let specialMult = 1.0;
    if (skill.lowHpDouble && defender.hp <= defender.stats.maxHp * 0.5) specialMult *= 2.0;
    if (skill.doubleIfStatus && defender.status) specialMult *= 2.0;
    if (skill.selfLowHpBoost) {
      const missingRatio = 1 - attacker.hp / Math.max(1, attacker.stats.maxHp);
      specialMult *= 1 + missingRatio * 1.1;
    }

    // Shield / Damage Reduction on defender
    let shieldMult = 1.0;
    if (defender._shield && defender._shield.turns > 0) {
      shieldMult = defender._shield.dmgReduce || 1.0;
    }

    const critChance = (attacker.mood >= 6 ? 0.12 : 0.06) + (skill.critBonus || 0);
    const isCrit = Math.random() < critChance;
    const critMult = isCrit ? 1.5 : 1.0;

    const hitCount = skill.hits
      ? skill.hits[0] + Math.floor(Math.random() * (skill.hits[1] - skill.hits[0] + 1))
      : 1;

    const variance = 0.9 + Math.random() * 0.18;
    const singleHit = Math.max(
      1,
      Math.round(raw * stab * eff.mult * moodMult * specialMult * shieldMult * critMult * variance)
    );
    const damage = singleHit * hitCount;

    return {
      damage,
      hitCount,
      effectiveness: eff,
      isCrit,
    };
  }

  function calcCatchProbability(enemyPet, ballItem) {
    const sp = PK.PET_SPECIES[enemyPet.speciesId];
    if (sp.isBoss || sp.catchRateBase <= 0) {
      return { canCatch: false, prob: 0, shakes: 0 };
    }
    if (ballItem.guaranteedCatch) {
      return { canCatch: true, prob: 1.0, caught: true, shakes: 3 };
    }
    const maxHp = Math.max(1, enemyPet.stats.maxHp);
    const curHp = Math.max(1, enemyPet.hp);
    const hpFactor = (3 * maxHp - 2 * curHp) / (3 * maxHp);
    const statusBonus = enemyPet.status
      ? enemyPet.status.type === "sleep"
        ? 1.9
        : 1.5
      : 1.0;
    const gradeMult = 1.12 - (enemyPet.grade - 1) * 0.05;
    const prob = Math.min(
      0.98,
      Math.max(0.08, sp.catchRateBase * hpFactor * statusBonus * ballItem.catchMult * gradeMult)
    );

    const roll = Math.random();
    const caught = roll < prob;
    let shakes = 3;
    if (!caught) {
      const ratio = prob / Math.max(0.01, roll);
      shakes = ratio > 0.78 ? 2 : ratio > 0.45 ? 1 : 0;
    }
    return { canCatch: true, prob, caught, shakes };
  }

  function chooseEnemySkill(enemyPet, playerPet) {
    const usable = enemyPet.skills.filter((slot) => {
      const sk = PK.SKILLS[slot.id];
      return sk && slot.pp > 0 && enemyPet.mp >= sk.mpCost;
    });
    if (usable.length === 0) return { slot: null, skill: PK.SKILLS.struggle };

    const pSp = PK.PET_SPECIES[playerPet.speciesId];
    const scored = usable.map((slot) => {
      const sk = PK.SKILLS[slot.id];
      let score = sk.power || 32;
      if (sk.category === "status") {
        score = sk.healRatio && enemyPet.hp < enemyPet.stats.maxHp * 0.45 ? 75 : playerPet.status ? 5 : 46;
      } else {
        const eff = PK.getEffectiveness(sk.element, pSp.element);
        score *= eff.mult;
      }
      return { slot, sk, score: score * (0.8 + Math.random() * 0.45) };
    });
    scored.sort((a, b) => b.score - a.score);
    return { slot: scored[0].slot, skill: scored[0].sk };
  }

  function getEffectiveSpeed(pet, skill = null) {
    if (skill && skill.alwaysFirst) return 99999;
    let spd = pet.stats.spd * getBuffVal(pet, "spd");
    if (pet.status && pet.status.type === "paralyze") {
      spd = Math.floor(spd * 0.5);
    }
    return spd;
  }

  PK.battleEngine = {
    STATUS_NAMES,
    calcDamage,
    calcCatchProbability,
    chooseEnemySkill,
    getEffectiveSpeed,
  };
})(window);
