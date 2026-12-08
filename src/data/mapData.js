(function (global) {
  const PK = (global.PetKingdom = global.PetKingdom || {});

  /**
   * Tile Token Legend (28x20 per scene):
   * '.' = grass | 'h' = highland grass | 'y' = bright yellow-green ridge turf
   * 'D' = dirt road | 'b' = lowland dark bush grass | 'B' = highland dark bush grass
   * 'C' = cliff top edge | 'W' = cliff wall | 'V' = cliff base
   * 'S' = wooden stairs | 'L' = tall cliff ladder
   * 'T' = tree stump | 'R' = rock | 'P' = pond/river water | 'F' = waterfall | 'Z' = waterfall foam
   * 'H' = healing spring | 'G' = glowing blue portal doorway
   * '1','2','3','4' = 2x2 canopy tree | 'p','q' = 1x2 pine tree (top, bottom)
   * 'r','s','t','u' = cottage roof (L, M, R, winged potion sign)
   * 'v','d','w' = cottage wall (window L, door, window R)
   * 'f' = wooden fence | 'o' = barrel/crate | 'x' = purple crystal
   */
  const BLOCKED_TILES = new Set([
    "W", "V", "T", "R", "P", "F", "Z",
    "1", "2", "3", "4", "p", "q",
    "r", "s", "t", "u", "v", "d", "w", "f", "o", "x",
    "N", "K", "Q",
    "^", "~", "X", "n", "A", "J", "j", "Y", "O", "*", "I", ":", "&",
    "_", '"', "'", "(", ")", "[", "]", "{", "}", ";",
  ]);

  const TALL_GRASS_TILES = new Set(["b", "B", "g", "$", "%", "l"]);

  const SCENES = {
    // -----------------------------------------------------------------------
    // 1. 彩虹村庄 (Village Scene — inspired by Screenshot 1)
    // -----------------------------------------------------------------------
    village: {
      id: "village",
      name: "彩虹山庄",
      zoneType: "grass",
      markerKind: "town",
      mapPos: { x: 45, y: 61 },
      levelRange: "新手起点 · 安全区",
      summary: "冒险者的初始宁静山庄，设有免费药水屋、商会与野生草丛。",
      spawn: { x: 12, y: 10 },
      rows: [
        "pppppprstppppDDppppppppppppp",
        "qqqqqqvdwqqqqDDqqqqqqqqqqqqq",
        "pp..rst..f..oDDfst..p..o..pp",
        "qq..vdw..f...DDvdw..q.....qq",
        "p.x.DDD..f..bDDDDD..x..b...p",
        "q...DDD..ffff..DDD........pq",
        "p...DDD........DDD..fff...qp",
        "p...DDDDDDDDDDDDDD..f.x...pp",
        "q..oDD..........DD..f..o..qq",
        "p...DD..x...b...DDDDDDDDDDDD",
        "q...DD..........DD........DD",
        "p.x.DD...ffff...DD..o.....pp",
        "q...DD..........DD....rsu.qq",
        "p..rst...x..o...DD....vdw..p",
        "q..vdw..........DDDDDDDD...q",
        "p..DDD..b.......DD...x..o..p",
        "q..DDD....o..f..DD.........q",
        "pp.DDDDDDDDDDDDDDD..b..x..pp",
        "pppppppppppppppppppppppppppp",
        "qqqqqqqqqqqqqqqqqqqqqqqqqqqq",
      ],
      objects: [
        {
          id: "npc_jingjing",
          type: "npc",
          spriteKey: "scout",
          name: "晶晶",
          x: 10,
          y: 9,
          dialog: [
            "你知道么，植物系宠物在草丛中格外活跃，【天线宝宝】的催眠孢子还能大幅提高捕捉率呢！",
            "一直往东沿着土路走，穿过红色箭头就能到达【寂静岭】瀑布高地！",
          ],
        },
        {
          id: "npc_village_merchant",
          type: "npc",
          spriteKey: "merchant",
          name: "村口商人 · 多多",
          x: 16,
          y: 15,
          dialog: [
            "欢迎来到彩虹山庄！出发去寂静岭之前，先补充点封印球与恢复药水吧！",
          ],
          opensShop: true,
        },
        {
          id: "npc_village_healer",
          type: "npc",
          spriteKey: "elder",
          name: "药水屋护士",
          x: 23,
          y: 15,
          dialog: [
            "欢迎光临彩虹山庄药水屋！我已为你的所有宠物恢复全部 HP、MP、PP 与心情值！",
          ],
          healsParty: true,
        },
        {
          id: "sign_village",
          type: "sign",
          x: 11,
          y: 15,
          title: "彩虹山庄路牌",
          text: "↖ 西北小屋：村长家（可推门进入）\n↑ 北侧通道：前往【王都】\n→ 药水屋（免费治愈全队）\n→→ 东侧出口前往【寂静岭】",
        },
        {
          id: "chest_village_1",
          type: "chest",
          chestStyle: "blue",
          x: 4,
          y: 9,
          rewardText: "开启蓝色宝箱！获得：普通封印球 x4、活力药水 x2、金币 +150G！",
          gold: 150,
          items: { seal_ball_basic: 4, hp_potion_s: 2 },
        },
        {
          id: "chest_village_2",
          type: "chest",
          chestStyle: "blue",
          x: 20,
          y: 4,
          rewardText: "开启蓝色宝箱！获得：高级封印球 x2、甜心宠粮 x2、金币 +200G！",
          gold: 200,
          items: { seal_ball_great: 2, mood_snack: 2 },
        },
      ],
      portals: [
        { x: 5, y: 3, arrowDir: "door", targetScene: "mayor_house", targetX: 16, targetY: 16, label: "进入【村长家】" },
        { x: 13, y: 2, arrowDir: "up", targetScene: "royal_capital", targetX: 13, targetY: 17, label: "北上前往【王都】" },
        { x: 26, y: 9, arrowDir: "right", targetScene: "ridge", targetX: 2, targetY: 13, label: "前往【寂静岭】" },
        { x: 26, y: 10, arrowDir: "right", targetScene: "ridge", targetX: 2, targetY: 13, label: "前往【寂静岭】" },
      ],
    },

    // -----------------------------------------------------------------------
    // 1b. 村长家室内 (Mayor's House — inspired by Indoor Screenshot)
    // -----------------------------------------------------------------------
    mayor_house: {
      id: "mayor_house",
      name: "村长家",
      zoneType: "grass",
      levelRange: "室内安全区",
      summary: "彩虹山庄村长温馨的二进屋宅，内有卧室、书房、餐厅与秘宝箱。",
      spawn: { x: 16, y: 16 },
      rows: [
        "____________________________",
        "___''''''\"'''\"'_'\"'''\"''____",
        "___'(#([[#(;'_'';+)++[['____",
        "___'#######+'_'+++++{++'____",
        "___'#######+'''++++++++'____",
        "___'#######+++++[++++++'____",
        "___'#######+]++++++++++'____",
        "___'+++++++'+++++++++++'____",
        "___''''''++'+++++++++++'____",
        "________'++)+++++'''''+'____",
        "________'++++++++'___'+'____",
        "________'++++++++'___'+'''__",
        "________'++++++++'___'+}}'_ ",
        "________'++++++++'+++!+}}'_ ",
        "________'++++++++!+++!+++'__",
        "________'++++++'+++++++'____",
        "________'''''''++++++++'____",
        "______________''+!+''''_____",
        "____________________________",
        "____________________________",
      ].map((r) => r.trim().padEnd(28, "_")),
      objects: [
        {
          id: "npc_mayor",
          type: "npc",
          spriteKey: "elder",
          name: "彩虹山庄村长 · 博古",
          x: 19,
          y: 4,
          dialog: [
            "欢迎来到我家做客，年轻的驯兽师！",
            "这片大陆栖息着植物、野兽、金属、幽冥、飞行五系共20种基础精灵，它们都能通过升级或特殊异化道具绽放全新姿态！",
            "卧室外屋的蓝色宝箱是我年轻时留下的纪念，如果还没开启过就拿去用吧！顺便帮你恢复全队精力！",
          ],
          healsParty: true,
        },
        {
          id: "npc_mayor_wife",
          type: "npc",
          spriteKey: "scout",
          name: "村长夫人 · 梅姨",
          x: 10,
          y: 11,
          dialog: [
            "书架上放满了宠物图鉴研究笔记，出门在外记得随时打开右上角【图鉴】查看哦！",
          ],
        },
        {
          id: "chest_mayor_house",
          type: "chest",
          chestStyle: "indoor_blue",
          x: 5,
          y: 6,
          rewardText: "开启村长家秘宝箱！获得：高级封印球 x2、智慧经验果 x2、金币 +300G！",
          gold: 300,
          items: { seal_ball_great: 2, exp_candy: 2 },
        },
      ],
      portals: [
        { x: 17, y: 17, arrowDir: "down", targetScene: "village", targetX: 5, targetY: 4, label: "走出【村长家】" },
      ],
    },

    // -----------------------------------------------------------------------
    // 2. 寂静岭 (Waterfall Multi-Tier Cliffs — inspired by Screenshot 2)
    // -----------------------------------------------------------------------
    ridge: {
      id: "ridge",
      name: "寂静岭",
      zoneType: "highland",
      markerKind: "field",
      mapPos: { x: 57, y: 40 },
      levelRange: "Lv.7~11",
      summary: "瀑布飞泻的三层悬崖高地，架设双桥并通往金属遗迹、翠微原野与狩猎之森。",
      spawn: { x: 2, y: 13 },
      rows: [
        "1212121212FF1212121212121212",
        "3434343434FF3434343434343434",
        "12yTyyyyyyZZyyyyyyDDyyyyyy12",
        "34yyyyyyyy==yyyTyyDDyByyyy34",
        "12CCyCCCCCPPCCCCyCDDyCCCCy12",
        "34WWLWWWWWPWWWWWLWWWLWWWWy34",
        "12VVLWWWWWPWWWWWLWWWLWWWWC12",
        "34yyLyyyyyFFyyyyLyyyLyyyyW34",
        "12yyLyyyyyFFyTyyLyyyLyyyyV12",
        "34yyCyyTyyZZyyyyyyCCyCCyCC34",
        "12ppyyyyyyPPyDDyyyWWyWWyWW12",
        "34qqyBByyyPPyDDyyyVVyVVyVV34",
        "12yyyBByyyPPyyyyyyyyTyyyyy12",
        "DDDDDDDDDD==DDDDDDDDDDDDDD34",
        "12yyTyyyyyPPyyDDyyyyyyBByy12",
        "34CCyCCCCCPPCCCCyyCCyyGCCC34",
        "12WWLWWWWWPWWWWWyyWWyyyWWW12",
        "34yyLyyyyyPPyyyyyyVVyyyyyy34",
        "1212yyyyyyPPyyyyyyyyyyyy1212",
        "3434343434PP3434343434343434",
      ],
      objects: [
        {
          id: "npc_ridge_knight",
          type: "npc",
          spriteKey: "scout",
          name: "守岭剑士 · 雷恩",
          x: 7,
          y: 12,
          dialog: [
            "寂静岭的阶梯通往三层悬崖，瀑布两侧的草丛出没着 7~11 级的野生【天线宝宝】与【小熊】！",
            "沿着阶梯爬到最上方、踩上红色向上箭头即可进入【翠微原野】，那里藏有高地首领【南瓜怪】！",
            "右下角的蓝色传送门则可以随时快速回到【彩虹村庄】。",
          ],
          healsParty: true,
        },
        {
          id: "sign_ridge",
          type: "sign",
          x: 24,
          y: 17,
          title: "寂静岭传送门路牌",
          text: "← 蓝色传送门：直达神秘【金属遗迹】\n↑ 攀爬悬崖长梯前往【翠微原野】",
        },
        {
          id: "chest_ridge_1",
          type: "chest",
          chestStyle: "blue",
          x: 2,
          y: 17,
          rewardText: "开启寂静岭宝箱！获得：高级封印球 x2、魔力露水 x2、金币 +220G！",
          gold: 220,
          items: { seal_ball_great: 2, mp_potion_s: 2 },
        },
        {
          id: "chest_ridge_2",
          type: "chest",
          chestStyle: "blue",
          x: 24,
          y: 11,
          rewardText: "开启寂静岭宝箱！获得：智慧经验果 x2、万能清醒剂 x2、金币 +280G！",
          gold: 280,
          items: { exp_candy: 2, full_cure: 2 },
        },
      ],
      portals: [
        { x: 1, y: 13, arrowDir: "left", targetScene: "village", targetX: 24, targetY: 9, label: "返回【彩虹山庄】" },
        { x: 25, y: 13, arrowDir: "right", targetScene: "hunting_forest", targetX: 13, targetY: 16, label: "前往【狩猎之森】" },
        { x: 22, y: 15, arrowDir: "door", targetScene: "ruins", targetX: 3, targetY: 3, label: "进入【金属遗迹】" },
        { x: 18, y: 2, arrowDir: "up", targetScene: "wilds", targetX: 4, targetY: 17, label: "前往【翠微原野】" },
        { x: 19, y: 2, arrowDir: "up", targetScene: "wilds", targetX: 5, targetY: 17, label: "前往【翠微原野】" },
      ],
    },

    // -----------------------------------------------------------------------
    // 2b. 金属遗迹 (Ancient Metal Ruins — inspired by Metal Ruins Screenshot)
    // -----------------------------------------------------------------------
    ruins: {
      id: "ruins",
      name: "金属遗迹",
      zoneType: "highland",
      markerKind: "battle",
      mapPos: { x: 68, y: 61 },
      levelRange: "遗迹迷宫 · 白金秘宝",
      summary: "沉睡千年的古代金属废墟，迷宫深处藏有稀有异化宝物【白金之石】。",
      spawn: { x: 3, y: 3 },
      rows: [
        "KNNNNKNNNNNNNNNNNNNNNKNNNNNK",
        "KMMEMKMMMMMMMMMMMMMMMKMMEMMK",
        "KMMMMKMMMMMMMMMMMMMMMKMMMMMK",
        "KMMMMKMMMMMMMMMMMMMMMKMMMMMK",
        "KMMMMQMMMMMMMMMMMMMMMKMMMMMK",
        "KMMMMMMMKNNNNNNNNNKMMKMMMMMK",
        "KMMMMMMMKNNNNNNNNNKMMKMMMMMK",
        "KMMMMMMMKMMMMMMMMMKMMKNNNMMK",
        "KMMMMMMMQMMMMMMMMMKMMKNNNMMK",
        "KMMMMMMMMMMMMMMMMMKMMQMMMMMK",
        "KMMMMMMMMMMMMMMMMMKMMMMMMMMK",
        "KMMMMMMMMMMMMMMMMMKMMMMMMMMK",
        "QMMMKNNNNNNNNNNKNNKMMMMMMMMK",
        "KMMMKNNNNNNNNNNKNNKMMMMMMMMK",
        "KMMMKMMMMMMMMMMKMMQMMMMMMMMK",
        "KMMMQMMMMMMMMMMKMMMMMMMMMMMK",
        "KMMMMMMMMMMMMMMKMMMMMMMMMMMK",
        "KMMMMMMMMMMMMMMKMMMMMMMMMMMK",
        "KNNNNNNNNNNNNNNKNNNNNNNNNNNK",
        "QNNNNNNNNNNNNNNQNNNNNNNNNNNQ",
      ],
      objects: [
        {
          id: "npc_ruins_researcher",
          type: "npc",
          spriteKey: "elder",
          name: "遗迹学者 · 奥丁",
          x: 24,
          y: 3,
          dialog: [
            "欢迎来到沉睡千年的【金属遗迹】！这里的钢墙与红晶柱蕴含着古代文明的金属能量。",
            "遗迹深处的蓝色宝箱里藏有稀有的【白金之石】与【高级封印球】，快去迷宫通道里寻找吧！",
            "我已经帮你把随行宠物的体力与魔力恢复满值了！",
          ],
          healsParty: true,
        },
        {
          id: "chest_ruins_1",
          type: "chest",
          chestStyle: "metal_blue",
          x: 16,
          y: 10,
          rewardText: "发现遗迹秘宝！获得：白金之石 x1、超级封印球 x1、金币 +300G！",
          gold: 300,
          items: { platinum_stone: 1, seal_ball_super: 1 },
        },
        {
          id: "chest_ruins_2",
          type: "chest",
          chestStyle: "metal_blue",
          x: 23,
          y: 13,
          rewardText: "开启遗迹宝箱！获得：智慧经验果 x2、魔力露水 x3、金币 +260G！",
          gold: 260,
          items: { exp_candy: 2, mp_potion_s: 3 },
        },
        {
          id: "chest_ruins_3",
          type: "chest",
          chestStyle: "metal_blue",
          x: 12,
          y: 17,
          rewardText: "开启遗迹宝箱！获得：高级封印球 x3、高级生命药 x2！",
          gold: 180,
          items: { seal_ball_great: 3, hp_potion_m: 2 },
        },
      ],
      portals: [
        { x: 3, y: 2, arrowDir: "up", targetScene: "ridge", targetX: 22, targetY: 16, label: "返回【寂静岭】" },
        { x: 4, y: 2, arrowDir: "up", targetScene: "ridge", targetX: 22, targetY: 16, label: "返回【寂静岭】" },
      ],
    },

    // -----------------------------------------------------------------------
    // 3. 翠微原野 & 悬崖高地 (Existing Wilds & Pumpkin Boss Arena)
    // -----------------------------------------------------------------------
    wilds: {
      id: "wilds",
      name: "翠微原野",
      zoneType: "grass",
      markerKind: "battle",
      mapPos: { x: 69, y: 44 },
      levelRange: "Lv.4~14 · 首领Lv.17",
      summary: "阳光草坡与高地悬崖相连，盘踞着 Lv.17 首领【南瓜怪】与稀世秘宝。",
      spawn: { x: 6, y: 14 },
      rows: [
        "1212121212121212121212121212",
        "3434343434343434343434343434",
        "12hhBBBBhThhhhhhhThhBBBBhh12",
        "34hhBBBBhhhhhhhhhhhhBBBBhh34",
        "12hhhBBhhThhhDDhhhhhhBBhhh12",
        "34hhhhhhhhhhhDDhhhhRhhhhhh34",
        "12hhThhhhhhDDDDDDhhhhhhhhh12",
        "34CCCCCCCCCChDDhCCCCCCCCCC34",
        "12WWWWWWWWWWWSSWWWWWWWWWWW12",
        "34VVVVVVVVVVVSSVVVVVVVVVVV34",
        "12...T...DDDDDD....bbbb...12",
        "34.H.....DD..DD...bbbbbb..34",
        "12.......DD..DDT..bbbbbb..12",
        "34..DDDDDDD..DD....bbbb...34",
        "12..DD...T...DDDDDDDD.....12",
        "34..DD..bbbb......DD...PP.34",
        "12..DD.bbbbbb..T..DD..PPP.12",
        "34..DD..bbbb......DD...PP.34",
        "1212DD..R..T..1212..12121212",
        "3434DD........3434..34343434",
      ],
      objects: [
        {
          id: "sign_camp",
          type: "sign",
          x: 11,
          y: 12,
          title: "路牌指示",
          text: "← 翠微营地（宠物导师 / 治愈泉水）\n↓ 南方小径返回【寂静岭】\n↑ 翠微高地（木质阶梯 · 强力宠与宝箱）\n→ 深色灌木草丛（野生 天线宝宝 & 小熊）",
        },
        {
          id: "sign_highland",
          type: "sign",
          x: 15,
          y: 10,
          title: "高地警告路牌",
          text: "↑ 木质阶梯通往【翠微高地】\n高地盘踞着 Lv.17 首领【南瓜怪】！\n请先强化宠物至15级或备好封印球与药水。",
        },
        {
          id: "chest_lowland",
          type: "chest",
          x: 25,
          y: 16,
          rewardText: "获得：高级封印球 x3、活力药水 x2、金币 +200G！",
          gold: 200,
          items: { seal_ball_great: 3, hp_potion_s: 2 },
        },
        {
          id: "chest_highland_west",
          type: "chest",
          x: 3,
          y: 5,
          rewardText: "获得：智慧经验果 x3、甜心宠粮 x2、金币 +350G！",
          gold: 350,
          items: { exp_candy: 3, mood_snack: 2 },
        },
        {
          id: "chest_highland_east",
          type: "chest",
          x: 24,
          y: 4,
          rewardText: "发现稀世异化秘宝！获得：白金之石 x1、神秘果实 x1、超级封印球 x2！",
          gold: 250,
          items: { platinum_stone: 1, mystery_fruit: 1, seal_ball_super: 2 },
        },
        {
          id: "npc_elder",
          type: "npc",
          spriteKey: "elder",
          name: "宠物导师 · 艾尔",
          x: 5,
          y: 12,
          dialog: [
            "欢迎来到翠微原野！草丛里生活着【植物系·天线宝宝】与【野兽系·小熊】。",
            "记住属性克制：植物→飞行→幽冥→金属→野兽→植物，循环相克！",
            "小熊15级可常规进化为【熊妈妈】；若背包携有【神秘果实】或【白金之石】，达到成长条件时会优先触发稀有【异化】！",
            "我已为你的宠物队伍恢复满状态（HP/MP/PP与心情）！",
          ],
          healsParty: true,
        },
        {
          id: "npc_merchant",
          type: "npc",
          spriteKey: "merchant",
          name: "行脚商人 · 多多",
          x: 7,
          y: 14,
          dialog: [
            "冒险者你好！需要补给封印球、恢复药水或智慧经验果吗？",
          ],
          opensShop: true,
        },
        {
          id: "npc_scout",
          type: "npc",
          spriteKey: "scout",
          name: "森林向导 · 阿木",
          x: 17,
          y: 13,
          dialog: [
            "前方东侧与北侧的深色灌木草丛中常有野生宠物出没！",
            "先把对手HP削弱，再使用【催眠孢子】或【震撼咆哮】附上异常状态，丢出封印球成功率会暴增！",
          ],
        },
        {
          id: "boss_pumpkin",
          type: "boss",
          speciesId: "pumpkin_boss",
          level: 17,
          name: "首领 · 南瓜怪",
          x: 13,
          y: 3,
          dialog: [
            "桀桀桀……胆敢踏入翠微高地祭坛的驯兽师！",
            "让本王【17级 南瓜怪】试试你和宠物们的默契吧！",
          ],
        },
      ],
      portals: [
        { x: 4, y: 18, arrowDir: "down", targetScene: "ridge", targetX: 18, targetY: 4, label: "返回【寂静岭】" },
        { x: 5, y: 18, arrowDir: "down", targetScene: "ridge", targetX: 19, targetY: 4, label: "返回【寂静岭】" },
      ],
    },
  };

  if (PK.EXTRA_SCENES) {
    Object.assign(SCENES, PK.EXTRA_SCENES);
  }

  let activeSceneId = "village";

  function getActiveScene() {
    return SCENES[activeSceneId] || SCENES.village;
  }

  function setScene(sceneId) {
    if (SCENES[sceneId]) {
      activeSceneId = sceneId;
    }
    return getActiveScene();
  }

  function getTileAt(x, y) {
    const sc = getActiveScene();
    if (x < 0 || y < 0 || x >= sc.rows[0].length || y >= sc.rows.length) return "1";
    return sc.rows[y][x];
  }

  function isHighlandZone(y) {
    const sc = getActiveScene();
    if (sc.id === "village") return false;
    if (sc.id === "wilds") return y <= 7;
    return sc.zoneType === "highland";
  }

  function isTallGrass(ch) {
    return TALL_GRASS_TILES.has(ch);
  }

  PK.SCENES = SCENES;
  PK.MAP_DATA = {
    get id() {
      return getActiveScene().id;
    },
    get name() {
      return getActiveScene().name;
    },
    get rows() {
      return getActiveScene().rows;
    },
    get width() {
      return getActiveScene().rows[0].length;
    },
    get height() {
      return getActiveScene().rows.length;
    },
    get objects() {
      return getActiveScene().objects;
    },
    get portals() {
      return getActiveScene().portals || [];
    },
    get spawn() {
      return getActiveScene().spawn;
    },
    blockedTiles: BLOCKED_TILES,
    setScene,
    getActiveScene,
    getTileAt,
    isHighlandZone,
    isTallGrass,
  };
})(window);
