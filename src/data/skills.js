(function (global) {
  const PK = (global.PetKingdom = global.PetKingdom || {});

  const SKILLS = {
    // --- Legacy & Core Moves ---
    tackle: { id: "tackle", name: "撞击", element: "normal", category: "physical", power: 38, accuracy: 98, maxPp: 25, mpCost: 0, description: "物理撞击（不消耗MP）。" },
    scratch: { id: "scratch", name: "抓挠", element: "normal", category: "physical", power: 40, accuracy: 98, maxPp: 25, mpCost: 0, description: "锋利抓击（不消耗MP）。" },
    razor_leaf: { id: "razor_leaf", name: "飞叶快刀", element: "plant", category: "physical", power: 55, accuracy: 95, maxPp: 16, mpCost: 6, description: "植物系物理叶片斩击。" },
    sleep_spore: { id: "sleep_spore", name: "催眠孢子", element: "plant", category: "status", power: 0, accuracy: 84, maxPp: 10, mpCost: 8, statusEffect: { type: "sleep", chance: 1.0, turns: 2 }, description: "令对手睡眠2回合，大幅提升捕捉率。" },
    poison_vine: { id: "poison_vine", name: "毒藤缠绕", element: "plant", category: "special", power: 50, accuracy: 95, maxPp: 14, mpCost: 8, statusEffect: { type: "poison", chance: 0.55 }, description: "55%几率使目标中毒。" },
    antenna_beam: { id: "antenna_beam", name: "天线光束", element: "plant", category: "special", power: 72, accuracy: 95, maxPp: 10, mpCost: 12, description: "自然光束强力攻击。" },
    stun_pollen: { id: "stun_pollen", name: "麻痹花粉", element: "plant", category: "status", power: 0, accuracy: 85, maxPp: 12, mpCost: 7, statusEffect: { type: "paralyze", chance: 1.0 }, description: "令对手麻痹。" },
    beast_bite: { id: "beast_bite", name: "野性撕咬", element: "beast", category: "physical", power: 58, accuracy: 96, maxPp: 16, mpCost: 7, description: "野兽系强力撕咬，克制植物系。" },
    beast_roar: { id: "beast_roar", name: "震撼咆哮", element: "beast", category: "special", power: 52, accuracy: 92, maxPp: 14, mpCost: 8, statusEffect: { type: "paralyze", chance: 0.45 }, description: "45%几率使目标麻痹。" },
    mama_slam: { id: "mama_slam", name: "熊抱重锤", element: "beast", category: "physical", power: 78, accuracy: 92, maxPp: 10, mpCost: 12, description: "熊妈妈招牌物理重击。" },
    earth_crush: { id: "earth_crush", name: "大地猛扑", element: "beast", category: "physical", power: 90, accuracy: 88, maxPp: 8, mpCost: 16, description: "高威力野兽必杀技。" },
    platinum_flash: { id: "platinum_flash", name: "白金闪光", element: "metal", category: "special", power: 74, accuracy: 96, maxPp: 12, mpCost: 12, description: "金属系星芒攻击。" },
    iron_fist: { id: "iron_fist", name: "重装铁拳", element: "metal", category: "physical", power: 78, accuracy: 94, maxPp: 12, mpCost: 12, description: "钢铁重拳。" },
    nether_flame: { id: "nether_flame", name: "幽冥鬼火", element: "nether", category: "special", power: 68, accuracy: 95, maxPp: 12, mpCost: 11, statusEffect: { type: "poison", chance: 0.4 }, description: "幽紫冷焰，40%附带中毒。" },
    night_hypnosis: { id: "night_hypnosis", name: "暗影催眠", element: "nether", category: "status", power: 0, accuracy: 82, maxPp: 10, mpCost: 9, statusEffect: { type: "sleep", chance: 1.0, turns: 2 }, description: "令对手沉睡。" },
    pumpkin_bash: { id: "pumpkin_bash", name: "南瓜暴击", element: "nether", category: "physical", power: 74, accuracy: 92, maxPp: 10, mpCost: 12, description: "首领南瓜怪强力砸击。" },
    struggle: { id: "struggle", name: "奋力挣扎", element: "normal", category: "physical", power: 30, accuracy: 100, maxPp: 99, mpCost: 0, description: "PP耗尽时的保底招式。" },

    // --- P01 蒲公球 ---
    sleep_powder: { id: "sleep_powder", name: "催眠粉", element: "plant", category: "status", power: 0, accuracy: 86, maxPp: 12, mpCost: 8, statusEffect: { type: "sleep", chance: 1.0, turns: 2 }, description: "散播安眠粉末，使敌人睡眠2回合。" },
    photosynthesis: { id: "photosynthesis", name: "光合作用", element: "plant", category: "status", power: 0, accuracy: 100, maxPp: 8, mpCost: 14, healRatio: 0.35, description: "沐浴阳光，回复自身35%最大生命值。" },

    // --- P02 荆棘藤怪 ---
    vine_whip: { id: "vine_whip", name: "藤鞭抽打", element: "plant", category: "physical", power: 46, accuracy: 98, maxPp: 22, mpCost: 0, description: "挥舞荆棘长鞭抽打对手（不消耗MP）。" },
    leech_seed: { id: "leech_seed", name: "寄生种子", element: "plant", category: "status", power: 0, accuracy: 90, maxPp: 10, mpCost: 10, statusEffect: { type: "poison", chance: 1.0 }, description: "植入寄生种子，每回合持续吸取对手8%生命。" },
    spike_shield: { id: "spike_shield", name: "尖刺护盾", element: "plant", category: "status", power: 0, accuracy: 100, maxPp: 10, mpCost: 12, buff: { def: 1.25 }, shieldTurns: 2, reflectRatio: 0.3, description: "生成尖刺护盾，提升防御并反弹30%伤害。" },
    vine_bind: { id: "vine_bind", name: "缠绕束缚", element: "plant", category: "physical", power: 64, accuracy: 92, maxPp: 10, mpCost: 14, debuff: { spd: 0.78 }, description: "藤蔓死死缠住对手，大幅降低敌方敏捷。" },

    // --- P03 食人魔花 ---
    acid_spray: { id: "acid_spray", name: "酸液喷吐", element: "plant", category: "special", power: 50, accuracy: 96, maxPp: 18, mpCost: 0, debuff: { def: 0.8 }, description: "喷吐腐蚀酸液，降低对手防御（不消耗MP）。" },
    toxic_pollen: { id: "toxic_pollen", name: "剧毒花粉", element: "plant", category: "status", power: 0, accuracy: 88, maxPp: 12, mpCost: 10, statusEffect: { type: "poison", chance: 1.0 }, description: "令对手陷入强烈中毒状态。" },
    frenzy_drain: { id: "frenzy_drain", name: "狂暴撕咬", element: "plant", category: "physical", power: 72, accuracy: 94, maxPp: 10, mpCost: 15, drainRatio: 0.35, description: "凶猛噬咬并吸取35%伤害回复自身生命。" },
    petal_storm: { id: "petal_storm", name: "花瓣风暴", element: "plant", category: "special", power: 98, accuracy: 90, maxPp: 6, mpCost: 24, description: "掀起漫天旋风花瓣的植物系终极高伤大招！" },

    // --- P04 世界树灵 ---
    nature_wrath: { id: "nature_wrath", name: "自然之怒", element: "plant", category: "special", power: 68, accuracy: 96, maxPp: 16, mpCost: 0, description: "借自然之力冲击对手（不消耗MP）。" },
    life_hymn: { id: "life_hymn", name: "生命礼赞", element: "plant", category: "status", power: 0, accuracy: 100, maxPp: 8, mpCost: 20, healRatio: 0.5, cureSelf: true, description: "回复50%生命并净化自身所有异常状态。" },
    root_cage: { id: "root_cage", name: "根须牢笼", element: "plant", category: "special", power: 80, accuracy: 100, maxPp: 8, mpCost: 18, alwaysHit: true, preventFlee: true, description: "必中！召唤巨树根须封锁战场。" },
    world_genesis: { id: "world_genesis", name: "森罗万象", element: "plant", category: "special", power: 115, accuracy: 92, maxPp: 5, mpCost: 30, description: "世界树灵毁灭级终极植物奥义！" },

    // --- B01 赤耳幼狐 ---
    quick_attack: { id: "quick_attack", name: "电光一闪", element: "normal", category: "physical", power: 45, accuracy: 100, maxPp: 20, mpCost: 6, alwaysFirst: true, description: "必定先手出招的迅捷突袭。" },
    charm_gaze: { id: "charm_gaze", name: "魅惑", element: "beast", category: "status", power: 0, accuracy: 92, maxPp: 15, mpCost: 8, debuff: { atk: 0.78 }, description: "可爱凝视削弱敌方力量。" },

    // --- B02 暴躁棕熊 ---
    bear_smash: { id: "bear_smash", name: "熊掌重击", element: "beast", category: "physical", power: 50, accuracy: 95, maxPp: 18, mpCost: 0, statusEffect: { type: "paralyze", chance: 0.3 }, description: "沉重掌击，30%几率震晕麻痹对手（不消耗MP）。" },
    fury_roar: { id: "fury_roar", name: "怒吼", element: "beast", category: "status", power: 0, accuracy: 100, maxPp: 12, mpCost: 10, buff: { atk: 1.3 }, description: "发出震天怒吼，自身力量提升30%！" },
    wild_charge: { id: "wild_charge", name: "野蛮冲撞", element: "beast", category: "physical", power: 92, accuracy: 90, maxPp: 8, mpCost: 16, recoilRatio: 0.1, description: "超高威力冲撞，自身承受10%反伤。" },
    earth_stomp: { id: "earth_stomp", name: "大地践踏", element: "beast", category: "physical", power: 102, accuracy: 90, maxPp: 6, mpCost: 22, description: "震撼地面的野兽系狂暴大招。" },

    // --- B03 剑齿雪豹 ---
    ice_fang: { id: "ice_fang", name: "冰牙撕裂", element: "beast", category: "physical", power: 58, accuracy: 96, maxPp: 16, mpCost: 0, critBonus: 0.25, description: "高暴击率野兽撕咬（不消耗MP）。" },
    shadow_ambush: { id: "shadow_ambush", name: "影袭", element: "beast", category: "physical", power: 60, accuracy: 98, maxPp: 14, mpCost: 10, alwaysFirst: true, debuff: { def: 0.85 }, description: "必定先手并削弱敌方防御。" },
    blood_combo: { id: "blood_combo", name: "嗜血狂攻", element: "beast", category: "physical", power: 36, accuracy: 92, maxPp: 10, mpCost: 16, hits: [2, 3], description: "连续发动2~3次迅猛撕裂攻击！" },
    hunt_moment: { id: "hunt_moment", name: "猎杀时刻", element: "beast", category: "physical", power: 75, accuracy: 94, maxPp: 6, mpCost: 22, lowHpDouble: true, description: "目标HP低于50%时造成双倍伤害！" },

    // --- B04 太古狂狮 ---
    king_pressure: { id: "king_pressure", name: "王者威压", element: "beast", category: "status", power: 0, accuracy: 95, maxPp: 12, mpCost: 0, debuff: { atk: 0.85, def: 0.85, spd: 0.85 }, description: "释放百兽之王威压，降低敌方全属性（不消耗MP）。" },
    rend_claw: { id: "rend_claw", name: "裂地爪", element: "beast", category: "physical", power: 82, accuracy: 94, maxPp: 12, mpCost: 14, description: "撕裂大地的狂暴狮爪强击。" },
    beast_fury: { id: "beast_fury", name: "百兽之怒", element: "beast", category: "physical", power: 78, accuracy: 94, maxPp: 8, mpCost: 18, selfLowHpBoost: true, description: "自身血量越低伤害越高！" },
    ruin_roar: { id: "ruin_roar", name: "毁灭咆哮", element: "beast", category: "physical", power: 105, accuracy: 92, maxPp: 5, mpCost: 28, ignoreDef: true, description: "无视敌方防御的太古狂狮终极大招！" },

    // --- M01 发条铁球 ---
    roll_crash: { id: "roll_crash", name: "滚动撞击", element: "normal", category: "physical", power: 44, accuracy: 96, maxPp: 20, mpCost: 0, buff: { atk: 1.1 }, description: "滚动撞击并小幅蓄力增伤（不消耗MP）。" },
    iron_defense: { id: "iron_defense", name: "铁壁", element: "metal", category: "status", power: 0, accuracy: 100, maxPp: 14, mpCost: 8, buff: { def: 1.35 }, description: "大幅提升自身防御力。" },
    gear_shot: { id: "gear_shot", name: "齿轮飞射", element: "metal", category: "physical", power: 68, accuracy: 94, maxPp: 12, mpCost: 12, description: "发射高速旋转金属齿轮攻击。" },
    self_repair: { id: "self_repair", name: "自我修复", element: "metal", category: "status", power: 0, accuracy: 100, maxPp: 8, mpCost: 14, healRatio: 0.3, description: "机械重组，回复自身30%最大生命值。" },

    // --- M02 赤铜重甲 ---
    shield_bash: { id: "shield_bash", name: "重盾猛击", element: "metal", category: "physical", power: 54, accuracy: 96, maxPp: 18, mpCost: 0, useDefAsAtk: true, description: "以自身防御力代替力量计算伤害（不消耗MP）。" },
    metal_sound: { id: "metal_sound", name: "金属音", element: "metal", category: "status", power: 0, accuracy: 90, maxPp: 14, mpCost: 8, debuff: { def: 0.72 }, description: "刺耳金属共振，大幅削弱敌方防御。" },
    iron_fortress: { id: "iron_fortress", name: "铜墙铁壁", element: "metal", category: "status", power: 0, accuracy: 100, maxPp: 8, mpCost: 16, buff: { def: 1.4 }, shieldTurns: 2, endureOnce: true, description: "强化装甲并获得1次免死护佑。" },
    molten_hammer: { id: "molten_hammer", name: "熔铁重锤", element: "metal", category: "physical", power: 98, accuracy: 90, maxPp: 6, mpCost: 22, description: "炽热熔铁巨锤狠狠砸下！" },

    // --- M03 秘银剑灵 ---
    iai_slash: { id: "iai_slash", name: "居合斩", element: "metal", category: "physical", power: 56, accuracy: 98, maxPp: 16, mpCost: 0, alwaysFirst: true, critBonus: 0.25, description: "先手高暴击拔刀斩（不消耗MP）。" },
    sword_wave: { id: "sword_wave", name: "剑气纵横", element: "metal", category: "special", power: 72, accuracy: 96, maxPp: 14, mpCost: 12, description: "挥出凌厉秘银剑气。" },
    sword_dance: { id: "sword_dance", name: "剑舞", element: "metal", category: "status", power: 0, accuracy: 100, maxPp: 10, mpCost: 14, buff: { atk: 1.25, spd: 1.25 }, description: "翩然剑舞，同时提升力量与敏捷25%！" },
    myriad_swords: { id: "myriad_swords", name: "万剑归宗", element: "metal", category: "physical", power: 38, accuracy: 94, maxPp: 6, mpCost: 24, hits: [3, 3], ignoreDef: true, description: "万剑齐发3段穿透无视部分防御！" },

    // --- M04 白金圣龙 ---
    platinum_breath: { id: "platinum_breath", name: "白金龙息", element: "metal", category: "special", power: 74, accuracy: 96, maxPp: 14, mpCost: 0, debuff: { def: 0.82 }, description: "喷吐白金圣息并破甲（不消耗MP）。" },
    absolute_armor: { id: "absolute_armor", name: "绝对装甲", element: "metal", category: "status", power: 0, accuracy: 100, maxPp: 8, mpCost: 18, shieldTurns: 3, dmgReduce: 0.5, description: "展开白金力场，3回合内受到伤害减半！" },
    dragon_awe: { id: "dragon_awe", name: "龙威震慑", element: "metal", category: "special", power: 78, accuracy: 92, maxPp: 8, mpCost: 20, statusEffect: { type: "paralyze", chance: 0.5 }, description: "圣龙威压，50%几率令敌人麻痹无法行动。" },
    holy_cannon: { id: "holy_cannon", name: "圣辉加农", element: "metal", category: "special", power: 118, accuracy: 92, maxPp: 5, mpCost: 30, description: "白金圣龙终极金属光炮！" },

    // --- G01 提灯小鬼 ---
    will_o_wisp: { id: "will_o_wisp", name: "鬼火", element: "nether", category: "special", power: 42, accuracy: 94, maxPp: 18, mpCost: 0, statusEffect: { type: "poison", chance: 0.65 }, description: "幽冥鬼火灼烧，65%几率令敌持续灼伤掉血（不消耗MP）。" },
    astonish: { id: "astonish", name: "惊吓", element: "nether", category: "physical", power: 50, accuracy: 96, maxPp: 16, mpCost: 6, statusEffect: { type: "paralyze", chance: 0.3 }, description: "突然惊吓有几率令敌僵直麻痹。" },
    shadow_ball: { id: "shadow_ball", name: "暗影球", element: "nether", category: "special", power: 72, accuracy: 95, maxPp: 12, mpCost: 12, description: "凝聚黑雾发出幽冥暗影球。" },
    soul_drain: { id: "soul_drain", name: "吸魂", element: "nether", category: "special", power: 68, accuracy: 94, maxPp: 10, mpCost: 10, restoreMp: 16, description: "伤害敌人的同时回复自身16点MP！" },

    // --- G02 哭泣面具 ---
    grudge_curse: { id: "grudge_curse", name: "怨念诅咒", element: "nether", category: "special", power: 48, accuracy: 95, maxPp: 16, mpCost: 0, statusEffect: { type: "poison", chance: 0.8 }, description: "附着怨念，令目标持续百分比扣血（不消耗MP）。" },
    illusion_clone: { id: "illusion_clone", name: "幻象分身", element: "nether", category: "status", power: 0, accuracy: 100, maxPp: 12, mpCost: 10, buff: { spd: 1.35 }, description: "制造幽冥幻象大幅提升敏捷与闪避。" },
    mind_shock: { id: "mind_shock", name: "精神冲击", element: "nether", category: "special", power: 78, accuracy: 95, maxPp: 10, mpCost: 16, ignoreDef: true, description: "直击灵魂，无视敌方防御！" },
    final_destiny: { id: "final_destiny", name: "同归于尽", element: "nether", category: "special", power: 82, accuracy: 90, maxPp: 5, mpCost: 24, selfLowHpBoost: true, description: "自身残血时爆发巨额幽冥能量！" },

    // --- G03 噬魂黑猫 ---
    shadow_claw: { id: "shadow_claw", name: "暗影爪", element: "nether", category: "physical", power: 58, accuracy: 96, maxPp: 16, mpCost: 0, critBonus: 0.28, description: "高暴击幽冥利爪（不消耗MP）。" },
    nightmare: { id: "nightmare", name: "噩梦降临", element: "nether", category: "special", power: 66, accuracy: 95, maxPp: 12, mpCost: 14, doubleIfStatus: true, description: "目标处于异常状态时造成双倍伤害！" },
    soul_steal: { id: "soul_steal", name: "灵魂剥离", element: "nether", category: "special", power: 70, accuracy: 95, maxPp: 10, mpCost: 16, purgeEnemyBuff: true, buff: { atk: 1.2 }, description: "剥离敌方增益并强化自身力量。" },
    black_hole: { id: "black_hole", name: "黑洞吞噬", element: "nether", category: "special", power: 96, accuracy: 92, maxPp: 6, mpCost: 24, drainRatio: 0.4, description: "高伤吞噬并回复40%造成伤害的生命！" },

    // --- G04 深渊冥王 ---
    abyss_wind: { id: "abyss_wind", name: "蚀骨冥风", element: "nether", category: "special", power: 70, accuracy: 96, maxPp: 14, mpCost: 0, debuff: { def: 0.8 }, description: "腐骨阴风冲击并削弱防御（不消耗MP）。" },
    death_sentence: { id: "death_sentence", name: "死亡宣告", element: "nether", category: "status", power: 0, accuracy: 90, maxPp: 6, mpCost: 22, statusEffect: { type: "poison", chance: 1.0 }, debuff: { def: 0.7 }, description: "施加致命诅咒，持续蚀血并大幅破防。" },
    soul_siphon: { id: "soul_siphon", name: "灵魂虹吸", element: "nether", category: "special", power: 86, accuracy: 95, maxPp: 8, mpCost: 20, drainRatio: 0.5, description: "汲取灵魂，50%伤害转化为自身HP！" },
    abyss_gaze: { id: "abyss_gaze", name: "深渊凝视", element: "nether", category: "special", power: 112, accuracy: 92, maxPp: 5, mpCost: 30, statusEffect: { type: "sleep", chance: 0.4 }, description: "终极幽冥射线，有40%几率令敌陷入深渊沉睡！" },

    // --- F01 云雀雏鸟 ---
    peck: { id: "peck", name: "啄击", element: "normal", category: "physical", power: 40, accuracy: 98, maxPp: 25, mpCost: 0, description: "轻快啄击（不消耗MP）。" },
    gust_wind: { id: "gust_wind", name: "起风", element: "flying", category: "special", power: 54, accuracy: 96, maxPp: 18, mpCost: 6, description: "振翅卷起气流攻击，克制幽冥系。" },
    tailwind: { id: "tailwind", name: "顺风", element: "flying", category: "status", power: 0, accuracy: 100, maxPp: 12, mpCost: 10, buff: { spd: 1.4 }, description: "3回合内大幅提升自身敏捷！" },
    feather_dance: { id: "feather_dance", name: "羽毛舞", element: "flying", category: "status", power: 0, accuracy: 94, maxPp: 14, mpCost: 10, debuff: { atk: 0.78 }, description: "飘散羽毛干扰，降低敌方力量。" },

    // --- F02 疾风蝙蝠 ---
    supersonic: { id: "supersonic", name: "超音波", element: "flying", category: "status", power: 0, accuracy: 86, maxPp: 16, mpCost: 0, statusEffect: { type: "paralyze", chance: 1.0 }, description: "发出混乱音波令对手行动受阻（不消耗MP）。" },
    leech_wing: { id: "leech_wing", name: "吸血蝠翼", element: "flying", category: "physical", power: 62, accuracy: 95, maxPp: 14, mpCost: 10, drainRatio: 0.4, description: "吸血攻击，回复40%伤害的生命值。" },
    air_slash: { id: "air_slash", name: "空气利刃", element: "flying", category: "special", power: 76, accuracy: 95, maxPp: 12, mpCost: 14, critBonus: 0.25, description: "高暴击飞行系锐利风刃！" },
    sonic_dive: { id: "sonic_dive", name: "音速俯冲", element: "flying", category: "physical", power: 92, accuracy: 94, maxPp: 8, mpCost: 20, alwaysFirst: true, description: "必定先手的超高速飞行绝技！" },

    // --- F03 烈阳狮鹫 ---
    holy_feather_storm: { id: "holy_feather_storm", name: "圣羽风暴", element: "flying", category: "special", power: 68, accuracy: 96, maxPp: 16, mpCost: 0, description: "光羽风暴席卷敌人，强烈克制幽冥系（不消耗MP）。" },
    dive_strike: { id: "dive_strike", name: "俯冲强袭", element: "flying", category: "physical", power: 86, accuracy: 92, maxPp: 12, mpCost: 16, description: "高空俯冲爆发重击！" },
    soar_high: { id: "soar_high", name: "展翅高飞", element: "flying", category: "status", power: 0, accuracy: 100, maxPp: 8, mpCost: 14, buff: { atk: 1.25, spd: 1.25 }, shieldTurns: 1, dmgReduce: 0.85, description: "高空盘旋蓄力，下回合大幅减伤并强化攻速。" },
    solar_light: { id: "solar_light", name: "烈阳之光", element: "flying", category: "status", power: 0, accuracy: 100, maxPp: 8, mpCost: 16, healRatio: 0.35, cureSelf: true, description: "沐浴烈阳驱散自身负面状态并回血35%。" },

    // --- F04 苍穹圣凤 ---
    hurricane_wing: { id: "hurricane_wing", name: "飓风神翼", element: "flying", category: "special", power: 74, accuracy: 96, maxPp: 14, mpCost: 0, description: "扇动神翼掀起烈风冲击（不消耗MP）。" },
    nirvana_rebirth: { id: "nirvana_rebirth", name: "涅槃重生", element: "flying", category: "status", power: 0, accuracy: 100, maxPp: 6, mpCost: 24, healRatio: 0.6, cureSelf: true, description: "浴火涅槃！立即回复60%生命并清除异常。" },
    sacred_purge: { id: "sacred_purge", name: "神圣净化", element: "flying", category: "special", power: 88, accuracy: 96, maxPp: 8, mpCost: 20, purgeEnemyBuff: true, description: "神圣烈焰攻击并驱散敌方所有增益效果！" },
    sky_dawn: { id: "sky_dawn", name: "苍穹破晓", element: "flying", category: "special", power: 115, accuracy: 100, maxPp: 5, mpCost: 30, alwaysHit: true, critBonus: 0.35, description: "必中且高暴击的苍穹圣凤终极奥义！" },
  };

  PK.SKILLS = SKILLS;
})(window);
