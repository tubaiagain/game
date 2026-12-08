(function (global) {
  const PK = (global.PetKingdom = global.PetKingdom || {});

  function makeGrid(fillChar) {
    return Array.from({ length: 20 }, () => Array(28).fill(fillChar));
  }

  function setRect(g, x1, y1, x2, y2, ch) {
    for (let y = Math.max(0, y1); y <= Math.min(19, y2); y++) {
      for (let x = Math.max(0, x1); x <= Math.min(27, x2); x++) {
        g[y][x] = ch;
      }
    }
  }

  function frameBorder(g, ch) {
    setRect(g, 0, 0, 27, 0, ch);
    setRect(g, 0, 19, 27, 19, ch);
    setRect(g, 0, 0, 0, 19, ch);
    setRect(g, 27, 0, 27, 19, ch);
  }

  function addPineBorder(g) {
    for (let x = 0; x < 28; x++) {
      g[0][x] = "p";
      g[1][x] = "q";
      g[18][x] = "p";
      g[19][x] = "q";
    }
    for (let y = 2; y < 18; y += 2) {
      g[y][0] = "p";
      g[y + 1][0] = "q";
      g[y][27] = "p";
      g[y + 1][27] = "q";
    }
  }

  function buildScene(cfg) {
    const g = makeGrid(cfg.fill);
    if (cfg.border === "pine") addPineBorder(g);
    else if (cfg.border) frameBorder(g, cfg.border);

    if (cfg.paint) cfg.paint(g);

    (cfg.portals || []).forEach((pt) => {
      if (g[pt.y] && g[pt.y][pt.x]) g[pt.y][pt.x] = cfg.roadChar || "D";
    });
    if (cfg.spawn && g[cfg.spawn.y]) {
      g[cfg.spawn.y][cfg.spawn.x] = cfg.roadChar || cfg.fill;
    }

    return {
      id: cfg.id,
      name: cfg.name,
      zoneType: cfg.zoneType || "grass",
      markerKind: cfg.markerKind || "field",
      mapPos: cfg.mapPos,
      levelRange: cfg.levelRange || "安全区",
      summary: cfg.summary || "",
      spawn: cfg.spawn,
      rows: g.map((r) => r.join("")),
      objects: cfg.objects || [],
      portals: cfg.portals || [],
    };
  }

  const EXTRA_SCENES = {
    // 1. 王都 (Royal Capital)
    royal_capital: buildScene({
      id: "royal_capital",
      name: "王都",
      zoneType: "grass",
      markerKind: "town",
      mapPos: { x: 52, y: 48 },
      levelRange: "安全王城",
      summary: "白金王国的繁荣中心，四通八达，设有皇家医疗官与道具商行。",
      fill: "a",
      border: "n",
      roadChar: "a",
      spawn: { x: 14, y: 12 },
      paint(g) {
        setRect(g, 8, 1, 19, 3, "n");
        g[1][9] = "A";
        g[1][18] = "A";
        setRect(g, 12, 2, 15, 3, "a");
        g[2][13] = "E";
        setRect(g, 2, 5, 7, 13, ".");
        setRect(g, 20, 5, 25, 13, ".");
        g[9][4] = "H";
        g[9][23] = "H";
        setRect(g, 3, 6, 6, 7, "f");
        setRect(g, 21, 6, 24, 7, "f");
        setRect(g, 13, 3, 14, 18, "a");
        setRect(g, 1, 10, 26, 11, "a");
      },
      objects: [
        {
          id: "npc_king_guard",
          type: "npc",
          spriteKey: "elder",
          name: "王都医疗官 · 菲娜",
          x: 12,
          y: 8,
          dialog: [
            "欢迎来到【王都】！向北通往地龙牧场与沙漠，向西前往炼金实验室，向东可抵达蒸汽港，向南回彩虹山庄。",
            "已为你恢复全部随行宠物的 HP、MP、PP 与心情值！",
          ],
          healsParty: true,
        },
        {
          id: "npc_capital_shop",
          type: "npc",
          spriteKey: "merchant",
          name: "皇家商会总管",
          x: 16,
          y: 12,
          dialog: ["王都商行备有各类高级封印球与异化道具，欢迎选购！"],
          opensShop: true,
        },
        {
          id: "chest_capital",
          type: "chest",
          chestStyle: "blue",
          x: 4,
          y: 12,
          rewardText: "开启王都礼箱！获得：高级封印球 x3、金币 +300G！",
          gold: 300,
          items: { seal_ball_great: 3 },
        },
      ],
      portals: [
        { x: 13, y: 18, arrowDir: "down", targetScene: "village", targetX: 13, targetY: 3, label: "返回【彩虹山庄】" },
        { x: 1, y: 10, arrowDir: "left", targetScene: "alchemy_lab", targetX: 25, targetY: 10, label: "前往【炼金实验室】" },
        { x: 13, y: 3, arrowDir: "up", targetScene: "dragon_ranch", targetX: 14, targetY: 16, label: "前往【地龙牧场】" },
        { x: 26, y: 10, arrowDir: "right", targetScene: "steam_port", targetX: 2, targetY: 10, label: "前往【蒸汽港】" },
      ],
    }),

    // 2. 炼金实验室 (Alchemy Lab)
    alchemy_lab: buildScene({
      id: "alchemy_lab",
      name: "炼金实验室",
      zoneType: "highland",
      markerKind: "battle",
      mapPos: { x: 37, y: 51 },
      levelRange: "Lv.10~14",
      summary: "充满蒸汽锅炉与异化实验台的研究设施，隐藏着稀有异化材料。",
      fill: "U",
      border: "Y",
      roadChar: "U",
      spawn: { x: 24, y: 10 },
      paint(g) {
        setRect(g, 6, 4, 10, 4, "Y");
        setRect(g, 16, 4, 21, 4, "Y");
        setRect(g, 6, 14, 12, 14, "Y");
        setRect(g, 17, 14, 21, 14, "Y");
        g[6][8] = "I";
        g[6][18] = "I";
        g[12][9] = "I";
        g[12][19] = "I";
        setRect(g, 3, 6, 5, 9, "%");
        setRect(g, 21, 6, 23, 8, "%");
        setRect(g, 2, 10, 26, 11, "U");
      },
      objects: [
        {
          id: "npc_alchemist",
          type: "npc",
          spriteKey: "elder",
          name: "首席炼金师 · 梅林",
          x: 14,
          y: 7,
          dialog: [
            "我们的实验室专注于研究【神秘果实】与【白金之石】激发的一阶宠物异化现象！",
            "西南出口通往极度危险的【次元裂缝】，请做好万全准备。",
          ],
          healsParty: true,
        },
        {
          id: "chest_alchemy",
          type: "chest",
          chestStyle: "metal_blue",
          x: 8,
          y: 16,
          rewardText: "获得炼金秘宝：神秘果实 x1、智慧经验果 x2、金币 +320G！",
          gold: 320,
          items: { mystery_fruit: 1, exp_candy: 2 },
        },
      ],
      portals: [
        { x: 26, y: 10, arrowDir: "right", targetScene: "royal_capital", targetX: 2, targetY: 10, label: "返回【王都】" },
        { x: 1, y: 11, arrowDir: "left", targetScene: "dimensional_rift", targetX: 25, targetY: 10, label: "前往【次元裂缝】" },
      ],
    }),

    // 3. 次元裂缝 (Dimensional Rift)
    dimensional_rift: buildScene({
      id: "dimensional_rift",
      name: "次元裂缝",
      zoneType: "lava",
      markerKind: "battle",
      mapPos: { x: 27, y: 63 },
      levelRange: "Lv.13~17",
      summary: "紫黑色异界裂隙之地，幽冥气息浓郁，高阶野生宠物潜伏其中。",
      fill: "z",
      border: "X",
      roadChar: "z",
      spawn: { x: 24, y: 10 },
      paint(g) {
        setRect(g, 7, 4, 8, 8, "X");
        setRect(g, 17, 11, 18, 15, "X");
        g[6][13] = "X";
        g[13][10] = "X";
        setRect(g, 3, 5, 5, 9, "%");
        setRect(g, 11, 6, 15, 9, "%");
        setRect(g, 20, 13, 24, 16, "%");
        setRect(g, 2, 10, 26, 10, "z");
        setRect(g, 13, 1, 14, 17, "z");
      },
      objects: [
        {
          id: "chest_rift",
          type: "chest",
          chestStyle: "blue",
          x: 5,
          y: 16,
          rewardText: "发现异界秘宝！获得：超级封印球 x2、神秘果实 x1、金币 +400G！",
          gold: 400,
          items: { seal_ball_super: 2, mystery_fruit: 1 },
        },
      ],
      portals: [
        { x: 26, y: 10, arrowDir: "right", targetScene: "alchemy_lab", targetX: 2, targetY: 11, label: "返回【炼金实验室】" },
        { x: 13, y: 1, arrowDir: "up", targetScene: "tree_sea", targetX: 13, targetY: 16, label: "前往【树海】" },
      ],
    }),

    // 4. 树海 (Sea of Trees)
    tree_sea: buildScene({
      id: "tree_sea",
      name: "树海",
      zoneType: "grass",
      markerKind: "field",
      mapPos: { x: 11, y: 46 },
      levelRange: "Lv.6~10",
      summary: "金秋枫叶与苍翠林海交织的广阔森林，自然系宠物栖息的乐园。",
      fill: ".",
      border: "pine",
      roadChar: "D",
      spawn: { x: 13, y: 16 },
      paint(g) {
        setRect(g, 13, 2, 14, 17, "D");
        setRect(g, 2, 10, 26, 11, "D");
        g[5][6] = "J";
        g[6][6] = "j";
        g[5][20] = "J";
        g[6][20] = "j";
        g[13][7] = "J";
        g[14][7] = "j";
        setRect(g, 3, 4, 5, 8, "l");
        setRect(g, 17, 4, 23, 8, "l");
        setRect(g, 17, 13, 23, 16, "b");
      },
      objects: [
        {
          id: "npc_tree_ranger",
          type: "npc",
          spriteKey: "scout",
          name: "树海巡林人",
          x: 11,
          y: 9,
          dialog: [
            "金黄色的秋叶丛与深色灌木中都潜伏着野生【天线宝宝】与【小熊】！",
            "往北可前往庄严的【预言神殿】，往东能抵达【地龙牧场】。",
          ],
          healsParty: true,
        },
        {
          id: "chest_treesea",
          type: "chest",
          chestStyle: "wood",
          x: 4,
          y: 15,
          rewardText: "开启树海宝箱！获得：活力药水 x3、甜心宠粮 x3、金币 +220G！",
          gold: 220,
          items: { hp_potion_s: 3, mood_snack: 3 },
        },
      ],
      portals: [
        { x: 13, y: 17, arrowDir: "down", targetScene: "dimensional_rift", targetX: 13, targetY: 2, label: "前往【次元裂缝】" },
        { x: 13, y: 2, arrowDir: "up", targetScene: "prophecy_temple", targetX: 13, targetY: 17, label: "前往【预言神殿】" },
        { x: 26, y: 10, arrowDir: "right", targetScene: "dragon_ranch", targetX: 2, targetY: 10, label: "前往【地龙牧场】" },
      ],
    }),

    // 5. 预言神殿 (Prophecy Temple)
    prophecy_temple: buildScene({
      id: "prophecy_temple",
      name: "预言神殿",
      zoneType: "highland",
      markerKind: "battle",
      mapPos: { x: 16, y: 31 },
      levelRange: "Lv.11~15",
      summary: "矗立于西部高崖的古老白石神殿，传闻铭刻着宠物进化的神圣预言。",
      fill: "m",
      border: "n",
      roadChar: "m",
      spawn: { x: 13, y: 16 },
      paint(g) {
        setRect(g, 5, 4, 5, 14, "K");
        setRect(g, 22, 4, 22, 14, "K");
        setRect(g, 9, 6, 11, 6, "n");
        setRect(g, 16, 6, 18, 6, "n");
        g[9][13] = "H";
        setRect(g, 2, 5, 4, 12, "b");
        setRect(g, 23, 5, 25, 12, "b");
      },
      objects: [
        {
          id: "npc_prophet",
          type: "npc",
          spriteKey: "elder",
          name: "神殿大祭司",
          x: 13,
          y: 4,
          dialog: [
            "古老的石碑预言：持有异化宝物的基础宠物在蜕变之时，必将优先觉醒未知的形态！",
            "东侧通道直抵炽热的【龙穴】，请务必小心熔岩与强敌。",
          ],
          healsParty: true,
        },
        {
          id: "chest_temple",
          type: "chest",
          chestStyle: "blue",
          x: 19,
          y: 4,
          rewardText: "获得神殿圣物！获得：智慧经验果 x3、万能清醒剂 x2、金币 +360G！",
          gold: 360,
          items: { exp_candy: 3, full_cure: 2 },
        },
      ],
      portals: [
        { x: 13, y: 18, arrowDir: "down", targetScene: "tree_sea", targetX: 13, targetY: 3, label: "返回【树海】" },
        { x: 26, y: 10, arrowDir: "right", targetScene: "dragon_lair", targetX: 2, targetY: 11, label: "前往【龙穴】" },
      ],
    }),

    // 6. 龙穴 (Dragon's Lair)
    dragon_lair: buildScene({
      id: "dragon_lair",
      name: "龙穴",
      zoneType: "lava",
      markerKind: "battle",
      mapPos: { x: 27, y: 16 },
      levelRange: "Lv.14~18",
      summary: "大陆最北端的炽热火山深窟，岩浆翻涌，盘踞着实力强横的高阶精灵。",
      fill: "e",
      border: "W",
      roadChar: "e",
      spawn: { x: 2, y: 11 },
      paint(g) {
        setRect(g, 10, 1, 11, 18, "~");
        setRect(g, 10, 10, 11, 11, "=");
        setRect(g, 10, 4, 11, 4, "=");
        setRect(g, 4, 4, 8, 8, "g");
        setRect(g, 15, 5, 22, 9, "g");
        setRect(g, 15, 13, 21, 16, "g");
      },
      objects: [
        {
          id: "chest_dragon_lair",
          type: "chest",
          chestStyle: "blue",
          x: 24,
          y: 3,
          rewardText: "发现龙穴秘藏！获得：超级封印球 x3、白金之石 x1、金币 +500G！",
          gold: 500,
          items: { seal_ball_super: 3, platinum_stone: 1 },
        },
      ],
      portals: [
        { x: 1, y: 11, arrowDir: "left", targetScene: "prophecy_temple", targetX: 25, targetY: 10, label: "返回【预言神殿】" },
        { x: 26, y: 11, arrowDir: "right", targetScene: "desert", targetX: 2, targetY: 10, label: "前往【沙漠】" },
      ],
    }),

    // 7. 地龙牧场 (Earth Dragon Ranch)
    dragon_ranch: buildScene({
      id: "dragon_ranch",
      name: "地龙牧场",
      zoneType: "grass",
      markerKind: "field",
      mapPos: { x: 34, y: 36 },
      levelRange: "Lv.7~11",
      summary: "风车转动的宽阔草原牧场，野兽系宠物最喜爱的自在奔跑之地。",
      fill: "h",
      border: "pine",
      roadChar: "D",
      spawn: { x: 14, y: 16 },
      paint(g) {
        setRect(g, 2, 10, 25, 11, "D");
        setRect(g, 13, 2, 14, 17, "D");
        g[5][8] = "&";
        setRect(g, 4, 4, 10, 4, "f");
        setRect(g, 4, 8, 10, 8, "f");
        setRect(g, 17, 4, 24, 8, "B");
        setRect(g, 3, 13, 10, 16, "b");
      },
      objects: [
        {
          id: "npc_ranch_keeper",
          type: "npc",
          spriteKey: "merchant",
          name: "牧场管理员",
          x: 11,
          y: 6,
          dialog: [
            "这里牧养着活泼的小熊与温顺宠物！多喂食甜心宠粮能让心情值保持 6 颗心满值！",
          ],
          healsParty: true,
        },
        {
          id: "chest_ranch",
          type: "chest",
          chestStyle: "wood",
          x: 23,
          y: 15,
          rewardText: "开启牧场宝箱！获得：甜心宠粮 x4、高级封印球 x2、金币 +240G！",
          gold: 240,
          items: { mood_snack: 4, seal_ball_great: 2 },
        },
      ],
      portals: [
        { x: 14, y: 17, arrowDir: "down", targetScene: "royal_capital", targetX: 13, targetY: 4, label: "返回【王都】" },
        { x: 1, y: 10, arrowDir: "left", targetScene: "tree_sea", targetX: 25, targetY: 10, label: "前往【树海】" },
        { x: 14, y: 2, arrowDir: "up", targetScene: "desert", targetX: 14, targetY: 17, label: "前往【沙漠】" },
      ],
    }),

    // 8. 沙漠 (Desert)
    desert: buildScene({
      id: "desert",
      name: "沙漠",
      zoneType: "desert",
      markerKind: "field",
      mapPos: { x: 50, y: 24 },
      levelRange: "Lv.10~14",
      summary: "金色沙海与古老沙岩柱群，绿洲泉水边蕴藏着古代宝藏。",
      fill: "c",
      border: ":",
      roadChar: "c",
      spawn: { x: 14, y: 16 },
      paint(g) {
        g[5][6] = "^";
        g[14][7] = "^";
        g[6][21] = ":";
        g[13][20] = "^";
        setRect(g, 12, 8, 15, 10, "P");
        g[11][14] = "H";
        setRect(g, 4, 6, 8, 9, "$");
        setRect(g, 18, 4, 23, 8, "$");
        setRect(g, 18, 13, 23, 16, "$");
      },
      objects: [
        {
          id: "chest_desert",
          type: "chest",
          chestStyle: "wood",
          x: 24,
          y: 16,
          rewardText: "开启沙海宝箱！获得：高级生命药 x3、魔力露水 x3、金币 +320G！",
          gold: 320,
          items: { hp_potion_m: 3, mp_potion_s: 3 },
        },
      ],
      portals: [
        { x: 14, y: 18, arrowDir: "down", targetScene: "dragon_ranch", targetX: 14, targetY: 3, label: "返回【地龙牧场】" },
        { x: 1, y: 10, arrowDir: "left", targetScene: "dragon_lair", targetX: 25, targetY: 11, label: "前往【龙穴】" },
        { x: 26, y: 10, arrowDir: "right", targetScene: "hunting_forest", targetX: 2, targetY: 10, label: "前往【狩猎之森】" },
      ],
    }),

    // 9. 狩猎之森 (Hunting Forest)
    hunting_forest: buildScene({
      id: "hunting_forest",
      name: "狩猎之森",
      zoneType: "grass",
      markerKind: "battle",
      mapPos: { x: 64, y: 31 },
      levelRange: "Lv.11~15",
      summary: "东部茂密原始林地，经验丰厚，是锤炼 15 级进化主力宠的绝佳狩猎场。",
      fill: ".",
      border: "pine",
      roadChar: "D",
      spawn: { x: 2, y: 10 },
      paint(g) {
        setRect(g, 2, 10, 26, 11, "D");
        setRect(g, 13, 2, 14, 17, "D");
        setRect(g, 3, 3, 10, 8, "B");
        setRect(g, 17, 3, 24, 8, "B");
        setRect(g, 3, 13, 10, 16, "B");
        g[14][18] = "T";
        g[15][22] = "T";
      },
      objects: [
        {
          id: "npc_hunter",
          type: "npc",
          spriteKey: "scout",
          name: "皇家猎手 · 卡尔",
          x: 12,
          y: 12,
          dialog: [
            "这里的草丛出没着 11~15 级强壮野生宠物，极适合刷级触发【小熊 → 熊妈妈】15级进化！",
            "东边渡口可乘船前往东海【群岛】，向南通往【寂静岭】。",
          ],
          healsParty: true,
        },
        {
          id: "chest_hunting",
          type: "chest",
          chestStyle: "blue",
          x: 22,
          y: 16,
          rewardText: "开启猎林宝箱！获得：智慧经验果 x3、高级封印球 x2、金币 +350G！",
          gold: 350,
          items: { exp_candy: 3, seal_ball_great: 2 },
        },
      ],
      portals: [
        { x: 1, y: 10, arrowDir: "left", targetScene: "desert", targetX: 25, targetY: 10, label: "返回【沙漠】" },
        { x: 13, y: 17, arrowDir: "down", targetScene: "ridge", targetX: 25, targetY: 13, label: "前往【寂静岭】" },
        { x: 26, y: 10, arrowDir: "right", targetScene: "archipelago", targetX: 3, targetY: 10, label: "乘船前往【群岛】" },
      ],
    }),

    // 10. 蒸汽港 (Steam Port)
    steam_port: buildScene({
      id: "steam_port",
      name: "蒸汽港",
      zoneType: "grass",
      markerKind: "field",
      mapPos: { x: 62, y: 55 },
      levelRange: "安全港口",
      summary: "飞空艇与木栈道繁忙交错的蒸汽海港，连通海外岛屿与机械之城。",
      fill: "O",
      border: "O",
      roadChar: "i",
      spawn: { x: 3, y: 10 },
      paint(g) {
        setRect(g, 1, 2, 16, 15, "a");
        setRect(g, 1, 2, 14, 4, "Y");
        setRect(g, 15, 2, 16, 5, "i");
        setRect(g, 17, 9, 26, 11, "i");
        setRect(g, 7, 16, 9, 18, "i");
        g[6][4] = "o";
        g[6][13] = "o";
      },
      objects: [
        {
          id: "npc_captain",
          type: "npc",
          spriteKey: "merchant",
          name: "蒸汽港船长",
          x: 12,
          y: 8,
          dialog: [
            "嘟嘟——蒸汽飞空艇随时待命！向东前往【机械之城】，向南木栈道乘船前往【外部岛屿】或上方码头前往【群岛】！",
          ],
          opensShop: true,
        },
        {
          id: "chest_port",
          type: "chest",
          chestStyle: "blue",
          x: 3,
          y: 14,
          rewardText: "获得港口物资！获得：高级封印球 x2、复苏灵草 x1、金币 +260G！",
          gold: 260,
          items: { seal_ball_great: 2, revive_herb: 1 },
        },
      ],
      portals: [
        { x: 1, y: 10, arrowDir: "left", targetScene: "royal_capital", targetX: 25, targetY: 10, label: "返回【王都】" },
        { x: 26, y: 10, arrowDir: "right", targetScene: "clockwork_city", targetX: 2, targetY: 10, label: "前往【机械之城】" },
        { x: 8, y: 18, arrowDir: "down", targetScene: "outer_island", targetX: 13, targetY: 3, label: "乘船前往【外部岛屿】" },
        { x: 16, y: 3, arrowDir: "up", targetScene: "archipelago", targetX: 3, targetY: 14, label: "航行前往【群岛】" },
      ],
    }),

    // 11. 机械之城 (Clockwork City)
    clockwork_city: buildScene({
      id: "clockwork_city",
      name: "机械之城",
      zoneType: "highland",
      markerKind: "field",
      mapPos: { x: 74, y: 70 },
      levelRange: "Lv.12~16",
      summary: "齿轮轰鸣、钢铁城墙巍然屹立的东南工业大城，金属系宠物的圣地。",
      fill: "U",
      border: "Y",
      roadChar: "U",
      spawn: { x: 2, y: 10 },
      paint(g) {
        setRect(g, 6, 3, 11, 6, "Y");
        setRect(g, 16, 3, 21, 6, "Y");
        setRect(g, 8, 13, 19, 15, "Y");
        setRect(g, 3, 13, 6, 17, "%");
        setRect(g, 21, 13, 25, 17, "%");
        g[9][14] = "H";
      },
      objects: [
        {
          id: "npc_engineer",
          type: "npc",
          spriteKey: "elder",
          name: "齿轮大师 · 托尔",
          x: 14,
          y: 6,
          dialog: [
            "金属克制野兽，但惧怕幽冥！在机械之城磨炼宠物或使用【白金之石】，能发挥惊人实力！",
          ],
          healsParty: true,
        },
        {
          id: "chest_clockwork",
          type: "chest",
          chestStyle: "metal_blue",
          x: 24,
          y: 4,
          rewardText: "获得机械秘宝！获得：白金之石 x1、高级生命药 x2、金币 +420G！",
          gold: 420,
          items: { platinum_stone: 1, hp_potion_m: 2 },
        },
      ],
      portals: [
        { x: 1, y: 10, arrowDir: "left", targetScene: "steam_port", targetX: 25, targetY: 10, label: "返回【蒸汽港】" },
      ],
    }),

    // 12. 群岛 (Archipelago)
    archipelago: buildScene({
      id: "archipelago",
      name: "群岛",
      zoneType: "desert",
      markerKind: "field",
      mapPos: { x: 86, y: 40 },
      levelRange: "Lv.9~13",
      summary: "碧海环抱的翡翠群岛，沙滩与浅海栈道串联起座座热带岛屿。",
      fill: "O",
      border: "O",
      roadChar: "i",
      spawn: { x: 3, y: 10 },
      paint(g) {
        setRect(g, 2, 6, 10, 16, ",");
        setRect(g, 3, 7, 9, 15, ".");
        setRect(g, 11, 9, 16, 10, "i");
        setRect(g, 17, 4, 25, 15, ",");
        setRect(g, 18, 5, 24, 14, ".");
        setRect(g, 19, 6, 23, 10, "b");
        setRect(g, 4, 11, 8, 14, "b");
      },
      objects: [
        {
          id: "chest_archipelago",
          type: "chest",
          chestStyle: "blue",
          x: 22,
          y: 13,
          rewardText: "开启群岛宝藏！获得：高级封印球 x3、甜心宠粮 x3、金币 +300G！",
          gold: 300,
          items: { seal_ball_great: 3, mood_snack: 3 },
        },
      ],
      portals: [
        { x: 2, y: 10, arrowDir: "left", targetScene: "hunting_forest", targetX: 25, targetY: 10, label: "乘船前往【狩猎之森】" },
        { x: 3, y: 15, arrowDir: "down", targetScene: "steam_port", targetX: 16, targetY: 4, label: "航行返回【蒸汽港】" },
      ],
    }),

    // 13. 外部岛屿 (Outer Island)
    outer_island: buildScene({
      id: "outer_island",
      name: "外部岛屿",
      zoneType: "desert",
      markerKind: "field",
      mapPos: { x: 45, y: 79 },
      levelRange: "Lv.8~12",
      summary: "南部海湾的风车孤岛，海风拂过金色沙滩，可乘船直抵光之岛。",
      fill: "O",
      border: "O",
      roadChar: "i",
      spawn: { x: 13, y: 3 },
      paint(g) {
        setRect(g, 4, 4, 23, 15, ",");
        setRect(g, 5, 5, 22, 14, ".");
        setRect(g, 12, 2, 14, 17, "i");
        g[8][9] = "&";
        setRect(g, 16, 6, 20, 11, "b");
        setRect(g, 6, 10, 10, 13, "b");
      },
      objects: [
        {
          id: "npc_island_sailor",
          type: "npc",
          spriteKey: "scout",
          name: "风车岛守望者",
          x: 11,
          y: 8,
          dialog: [
            "往南穿过长长木栈道，就能踏上神秘的圣地【光之岛】！",
          ],
          healsParty: true,
        },
        {
          id: "chest_outer",
          type: "chest",
          chestStyle: "wood",
          x: 20,
          y: 13,
          rewardText: "发现海岛宝箱！获得：智慧经验果 x2、活力药水 x3、金币 +250G！",
          gold: 250,
          items: { exp_candy: 2, hp_potion_s: 3 },
        },
      ],
      portals: [
        { x: 13, y: 2, arrowDir: "up", targetScene: "steam_port", targetX: 8, targetY: 17, label: "乘船返回【蒸汽港】" },
        { x: 13, y: 17, arrowDir: "down", targetScene: "light_island", targetX: 13, targetY: 3, label: "前往【光之岛】" },
      ],
    }),

    // 14. 光之岛 (Island of Light)
    light_island: buildScene({
      id: "light_island",
      name: "光之岛",
      zoneType: "highland",
      markerKind: "field",
      mapPos: { x: 57, y: 92 },
      levelRange: "Lv.15~20",
      summary: "最南端流淌着金色圣光的神圣岛屿，水晶圣柱静静守护着终极秘宝。",
      fill: "O",
      border: "O",
      roadChar: "i",
      spawn: { x: 13, y: 3 },
      paint(g) {
        setRect(g, 6, 4, 21, 16, ",");
        setRect(g, 7, 5, 20, 15, "@");
        setRect(g, 12, 2, 14, 5, "i");
        g[6][8] = "*";
        g[6][19] = "*";
        g[14][8] = "*";
        g[14][19] = "*";
        setRect(g, 9, 10, 11, 13, "B");
        setRect(g, 16, 6, 18, 9, "B");
      },
      objects: [
        {
          id: "npc_light_angel",
          type: "npc",
          spriteKey: "elder",
          name: "圣光守护者",
          x: 13,
          y: 9,
          dialog: [
            "圣光赐福着所有善良的驯兽师与宠物！愿你在《宠物王国》收集齐全部图鉴！",
          ],
          healsParty: true,
        },
        {
          id: "chest_light_island",
          type: "chest",
          chestStyle: "blue",
          x: 18,
          y: 13,
          rewardText: "获得光之岛圣礼！获得：超级封印球 x3、白金之石 x1、神秘果实 x1！",
          gold: 600,
          items: { seal_ball_super: 3, platinum_stone: 1, mystery_fruit: 1 },
        },
      ],
      portals: [
        { x: 13, y: 2, arrowDir: "up", targetScene: "outer_island", targetX: 13, targetY: 16, label: "返回【外部岛屿】" },
      ],
    }),
  };

  PK.EXTRA_SCENES = EXTRA_SCENES;
})(window);
