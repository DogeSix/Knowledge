// ============================================================================
// 知識勇者 — 遊戲核心資料庫 (職業、五世界100關卡、20隻BOSS、7階稀有度鍛造、素材、道具店)
// ============================================================================

const GAME_DATA = (() => {
  const GRADES = [
    { id: 1, name: "國小一年級", short: "小一", hasZhuyinPrompt: true, desc: "附課本右側楷體注音與「聽聽看」語音輔助" },
    { id: 2, name: "國小二年級", short: "小二", hasZhuyinPrompt: false, desc: "生活單字聽力、九九乘法、國字部首量詞" },
    { id: 3, name: "國小三年級", short: "小三", hasZhuyinPrompt: false, desc: "日常對話填空、直式乘除與同分母分數、成語形近字" },
    { id: 4, name: "國小四年級", short: "小四", hasZhuyinPrompt: false, desc: "基礎句型、四則混合運算與小數面積、成語近反義詞" },
    { id: 5, name: "國小五年級", short: "小五", hasZhuyinPrompt: false, desc: "時態與介系詞、因倍數與異分母分數、修辭與成語應用" },
    { id: 6, name: "國小六年級", short: "小六", hasZhuyinPrompt: false, desc: "閱讀句型、分數除法與速率圓面積、進階修辭改錯字" },
    { id: 7, name: "國中一年級", short: "國一", hasZhuyinPrompt: false, desc: "國一核心字彙文法、正負數與科學記號、字音字形文言常識" }
  ];

  const SUBJECTS = [
    { id: "mixed",   name: "綜合", fullName: "綜合（三科輪流）", color: "#8B5CF6", bg: "#F3E8FF" },
    { id: "english", name: "英文", fullName: "英文",             color: "#2563EB", bg: "#DBEAFE" },
    { id: "math",    name: "數學", fullName: "數學",             color: "#D97706", bg: "#FEF3C7" },
    { id: "chinese", name: "國語", fullName: "國語",             color: "#DC2626", bg: "#FEE2E2" }
  ];

  const CLASSES = {
    swordsman: {
      id: "swordsman",
      name: "劍士",
      genderHint: "高血量近戰勇者",
      baseHp: 148,
      hpPerLv: 25,
      baseAtk: 14,
      atkPerLv: 4,
      critRate: 0.15,
      dmgReduce: 0.12,
      speed: 240,
      jumpPower: 560,
      maxJumps: 1,
      atkRange: 98,
      atkCooldown: 0.34,
      ultName: "烈風劍陣",
      ultDesc: "揮出疾風劍氣連續斬擊周圍所有怪物，恢復體力並開啟減傷護盾！",
      desc: "高血量、自帶 12% 堅韌減傷與廣範圍近戰斬擊！"
    },
    archer: {
      id: "archer",
      name: "弓箭手",
      genderHint: "高爆擊連射遊俠",
      baseHp: 118,
      hpPerLv: 20,
      baseAtk: 13,
      atkPerLv: 4,
      critRate: 0.36,
      dmgReduce: 0.0,
      speed: 274,
      jumpPower: 545,
      maxJumps: 2,
      atkRange: 345,
      atkCooldown: 0.32,
      ultName: "流星箭雨",
      ultDesc: "向天空射出黃金光箭，對全場降下高爆擊箭雨（天生具備二段跳）！",
      desc: "高達 36% 爆擊率、普攻雙連射箭矢且可靈活「二段跳」！"
    },
    mage: {
      id: "mage",
      name: "法師",
      genderHint: "高傷元素魔導師",
      baseHp: 108,
      hpPerLv: 18,
      baseAtk: 17,
      atkPerLv: 5,
      critRate: 0.22,
      dmgReduce: 0.05,
      speed: 226,
      jumpPower: 545,
      maxJumps: 1,
      atkRange: 310,
      atkCooldown: 0.42,
      ultName: "隕石天降",
      ultDesc: "召喚巨大星辰元素隕石轟炸全場怪物，造成毀滅性範圍傷害！",
      desc: "元素飛彈具範圍擴散爆炸，單發傷害與大招威力最高！"
    }
  };

  const BOSS_CHESTS = {
    S: { rank: "S", name: "傳說黃金魔王寶箱", icon: "👑", color: "#D97706", heartQty: 2, stoneQty: 3, goldMult: 1.6 },
    A: { rank: "A", name: "史詩紫晶魔王寶箱", icon: "🔮", color: "#7C3AED", heartQty: 1, stoneQty: 2, goldMult: 1.3 },
    B: { rank: "B", name: "精良藍曜魔王寶箱", icon: "💎", color: "#2563EB", heartQty: 1, stoneQty: 1, goldMult: 1.1 },
    C: { rank: "C", name: "勇者木製魔王寶箱", icon: "📦", color: "#78716C", heartQty: 1, stoneQty: 1, goldMult: 1.0 }
  };

  // 素材清單（對應各世界掉落與鍛造屋配方）
  const MATERIALS = {
    enhance_stone: { id: "enhance_stone", name: "強化石",   icon: "💎", color: "#3B82F6", world: 0, desc: "用於鍛造屋強化武器與防具等級" },
    leaf_soul:     { id: "leaf_soul",     name: "翠葉精魄", icon: "🟢", color: "#22C55E", world: 1, desc: "翠葉森林怪物掉落的自然魔力結晶" },
    hard_wood:     { id: "hard_wood",     name: "硬木枝",   icon: "🪵", color: "#92400E", world: 1, desc: "翠葉森林堅韌的古老樹枝" },
    forest_heart:  { id: "forest_heart",  name: "森林之心", icon: "🌸", color: "#EC4899", world: 1, desc: "擊敗翠葉森林 BOSS 獲得的珍貴核心" },
    sand_shell:    { id: "sand_shell",    name: "沙塵甲殼", icon: "🟠", color: "#EA580C", world: 2, desc: "金沙沙漠甲蟲與沙蠍的堅硬外殼" },
    fine_sand:     { id: "fine_sand",     name: "細沙",     icon: "⏳", color: "#CA8A04", world: 2, desc: "閃耀金光的魔力細沙" },
    oasis_heart:   { id: "oasis_heart",   name: "綠洲之心", icon: "💧", color: "#0EA5E9", world: 2, desc: "擊敗金沙沙漠 BOSS 獲得的泉源核心" },
    ice_crystal:   { id: "ice_crystal",   name: "寒冰結晶", icon: "❄️", color: "#0284C7", world: 3, desc: "千年不化的冰晶礦石" },
    snow_fur:      { id: "snow_fur",      name: "雪獸毛皮", icon: "🤍", color: "#64748B", world: 3, desc: "禦寒且堅韌的極地毛皮" },
    frost_heart:   { id: "frost_heart",   name: "極凍之心", icon: "💠", color: "#2563EB", world: 3, desc: "擊敗冰晶雪山 BOSS 獲得的冰封核心" },
    magma_core:    { id: "magma_core",    name: "熔岩火核", icon: "🔥", color: "#DC2626", world: 4, desc: "蘊含熾熱高溫的火山礦核" },
    obsidian:      { id: "obsidian",      name: "黑曜石片", icon: "🖤", color: "#334155", world: 4, desc: "鋒利無比的火山黑曜石" },
    flame_heart:   { id: "flame_heart",   name: "烈焰之心", icon: "❤️‍🔥", color: "#EF4444", world: 4, desc: "擊敗烈焰火山 BOSS 獲得的炎龍核心" },
    star_shard:    { id: "star_shard",    name: "星辰碎片", icon: "✨", color: "#8B5CF6", world: 5, desc: "星辰魔塔高層墜落的神秘星砂" },
    mithril:       { id: "mithril",       name: "魔導秘銀", icon: "🔮", color: "#6366F1", world: 5, desc: "傳說中只有神話裝備才能融合的秘銀" },
    demon_heart:   { id: "demon_heart",   name: "魔王之心", icon: "👑", color: "#A855F7", world: 5, desc: "擊敗星辰魔塔 BOSS 獲得的至高結晶" }
  };

  // 7 種稀有度：白 → 綠 → 藍 → 紅 → 紫 → 金 → 虹（完全對齊原版鍛造屋數值與配方）
  const RARITIES = [
    {
      tier: 0,
      short: "白",
      tag: "【白色・普通】",
      color: "#78716C",
      barColor: "#A8A29E",
      weapons: { swordsman: "新手木劍", archer: "新手獵弓", mage: "新手木杖" },
      armors:  { swordsman: "新手布衣", archer: "輕便皮衣", mage: "見習布袍" },
      weaponBaseAtk: 6,
      weaponAtkPerLv: 1.2,
      armorBaseHp: 30,
      armorHpPerLv: 8,
      weaponRecipe: null,
      armorRecipe: null
    },
    {
      tier: 1,
      short: "綠",
      tag: "【綠色・精良】",
      color: "#2E9E44",
      barColor: "#4CAF50",
      weapons: { swordsman: "翠風長劍", archer: "翠風長弓", mage: "翠風法杖" },
      armors:  { swordsman: "翠葉皮甲", archer: "翠葉獵裝", mage: "翠葉法袍" },
      weaponBaseAtk: 14,
      weaponAtkPerLv: 1.6, // +5 => 22, +6 => 23.6(23) 對齊截圖！
      armorBaseHp: 60,
      armorHpPerLv: 12.8,  // +3 => 98, +4 => 111 對齊截圖！
      weaponRecipe: { gold: 220, mats: { leaf_soul: 8, hard_wood: 8 } },
      armorRecipe:  { gold: 180, mats: { leaf_soul: 6, hard_wood: 6 } }
    },
    {
      tier: 2,
      short: "藍",
      tag: "【藍色・稀有】",
      color: "#2563EB",
      barColor: "#3B82F6",
      weapons: { swordsman: "雷光劍", archer: "雷光獵弓", mage: "雷光魔杖" },
      armors:  { swordsman: "雷紋鎧甲", archer: "雷紋輕甲", mage: "雷紋星袍" },
      weaponBaseAtk: 41,
      weaponAtkPerLv: 3.0, // +5 => 56 對齊截圖！
      armorBaseHp: 174,
      armorHpPerLv: 20.0,  // +3 => 234 對齊截圖！
      weaponRecipe: { gold: 500, mats: { leaf_soul: 20, hard_wood: 20, sand_shell: 12, forest_heart: 3 } },
      armorRecipe:  { gold: 400, mats: { leaf_soul: 15, hard_wood: 15, fine_sand: 10, forest_heart: 2 } }
    },
    {
      tier: 3,
      short: "紅",
      tag: "【紅色・英雄】",
      color: "#DC2626",
      barColor: "#EF4444",
      weapons: { swordsman: "烈焰紅蓮劍", archer: "赤羽穿雲弓", mage: "緋紅賢者杖" },
      armors:  { swordsman: "赤焰重鎧",   archer: "赤風戰衣",   mage: "緋紅魔導袍" },
      weaponBaseAtk: 78,
      weaponAtkPerLv: 4.5,
      armorBaseHp: 320,
      armorHpPerLv: 32,
      weaponRecipe: { gold: 1200, mats: { sand_shell: 22, fine_sand: 20, ice_crystal: 14, oasis_heart: 3 } },
      armorRecipe:  { gold: 950,  mats: { sand_shell: 16, snow_fur: 14, oasis_heart: 2 } }
    },
    {
      tier: 4,
      short: "紫",
      tag: "【紫色・史詩】",
      color: "#7C3AED",
      barColor: "#8B5CF6",
      weapons: { swordsman: "紫電星隕劍", archer: "極光蒼穹弓", mage: "星界奧術杖" },
      armors:  { swordsman: "紫晶聖鎧",   archer: "極光幻影甲", mage: "紫星大法袍" },
      weaponBaseAtk: 130,
      weaponAtkPerLv: 6.5,
      armorBaseHp: 520,
      armorHpPerLv: 46,
      weaponRecipe: { gold: 2400, mats: { ice_crystal: 24, snow_fur: 20, magma_core: 14, frost_heart: 3 } },
      armorRecipe:  { gold: 1900, mats: { ice_crystal: 18, obsidian: 14, frost_heart: 2 } }
    },
    {
      tier: 5,
      short: "金",
      tag: "【金色・傳說】",
      color: "#D97706",
      barColor: "#F59E0B",
      weapons: { swordsman: "黃金聖劍",   archer: "太陽神翼弓", mage: "黃金創世杖" },
      armors:  { swordsman: "黃金龍鱗甲", archer: "金翼神行甲", mage: "黃金神諭袍" },
      weaponBaseAtk: 198,
      weaponAtkPerLv: 9.0,
      armorBaseHp: 780,
      armorHpPerLv: 64,
      weaponRecipe: { gold: 4500, mats: { magma_core: 26, obsidian: 22, star_shard: 16, flame_heart: 3 } },
      armorRecipe:  { gold: 3600, mats: { magma_core: 20, mithril: 14, flame_heart: 2 } }
    },
    {
      tier: 6,
      short: "虹",
      tag: "【虹彩・神話】",
      color: "#DB2777",
      barColor: "#EC4899",
      weapons: { swordsman: "虹彩知識神劍", archer: "虹光萬象神弓", mage: "虹耀真理神杖" },
      armors:  { swordsman: "虹光勇者神鎧", archer: "虹翼天翔神甲", mage: "虹彩智慧神袍" },
      weaponBaseAtk: 285,
      weaponAtkPerLv: 12.5,
      armorBaseHp: 1120,
      armorHpPerLv: 88,
      weaponRecipe: { gold: 8000, mats: { star_shard: 30, mithril: 26, demon_heart: 4 } },
      armorRecipe:  { gold: 6500, mats: { star_shard: 24, mithril: 20, demon_heart: 3 } }
    }
  ];

  // 5 個世界 × 20 關 = 100 關，20 隻 BOSS
  const WORLDS = [
    {
      id: 1,
      name: "翠葉森林",
      skyTop: "#6DB7F2",
      skyBot: "#BEE3FF",
      hillFar: "#76BA6B",
      hillNear: "#5BA350",
      groundTop: "#549E46",
      groundDirt: "#96653E",
      platformColor: "#8B5A2B",
      monsters: [
        { id: "leaf_slime", name: "綠葉精", shape: "slime", color: "#57CC57", accent: "#2B9348", mat: "leaf_soul" },
        { id: "wood_stump", name: "木精靈", shape: "stump", color: "#9C6644", accent: "#52B788", mat: "hard_wood" },
        { id: "forest_bee", name: "森林蜂", shape: "flyer", color: "#FACC15", accent: "#3F3F46", mat: "leaf_soul" }
      ],
      bosses: {
        5:  { name: "蘑菇大王", color: "#EF4444", crown: "#FACC15", heart: "forest_heart" },
        10: { name: "巨木樹人", color: "#7F4F24", crown: "#4ADE80", heart: "forest_heart" },
        15: { name: "翠影狼王", color: "#4B5563", crown: "#38BDF8", heart: "forest_heart" },
        20: { name: "翠葉古龍", color: "#16A34A", crown: "#FDE047", heart: "forest_heart" }
      }
    },
    {
      id: 2,
      name: "金沙沙漠",
      skyTop: "#F59E0B",
      skyBot: "#FEF08A",
      hillFar: "#EAB308",
      hillNear: "#D97706",
      groundTop: "#EAB308",
      groundDirt: "#B45309",
      platformColor: "#A16207",
      monsters: [
        { id: "sand_scorp", name: "沙塵蠍",   shape: "slime", color: "#EA580C", accent: "#9A3412", mat: "sand_shell" },
        { id: "cactus_mon", name: "仙人掌怪", shape: "stump", color: "#65A30D", accent: "#FDE047", mat: "fine_sand" },
        { id: "sand_bat",   name: "流沙蝠",   shape: "flyer", color: "#B45309", accent: "#FDBA74", mat: "sand_shell" }
      ],
      bosses: {
        5:  { name: "巨鉗沙蠍王", color: "#C2410C", crown: "#FACC15", heart: "oasis_heart" },
        10: { name: "法老石像",   color: "#CA8A04", crown: "#38BDF8", heart: "oasis_heart" },
        15: { name: "沙暴獅鷲",   color: "#D97706", crown: "#FDE047", heart: "oasis_heart" },
        20: { name: "荒漠黃金龍", color: "#EAB308", crown: "#EF4444", heart: "oasis_heart" }
      }
    },
    {
      id: 3,
      name: "冰晶雪山",
      skyTop: "#38BDF8",
      skyBot: "#E0F2FE",
      hillFar: "#93C5FD",
      hillNear: "#60A5FA",
      groundTop: "#E2E8F0",
      groundDirt: "#64748B",
      platformColor: "#475569",
      monsters: [
        { id: "snow_slime", name: "雪球精",   shape: "slime", color: "#E0F2FE", accent: "#38BDF8", mat: "ice_crystal" },
        { id: "ice_golem",  name: "寒冰石魔", shape: "stump", color: "#60A5FA", accent: "#DBEAFE", mat: "snow_fur" },
        { id: "frost_owl",  name: "冰羽雪鴞", shape: "flyer", color: "#BAE6FD", accent: "#0284C7", mat: "snow_fur" }
      ],
      bosses: {
        5:  { name: "雪怪大王", color: "#93C5FD", crown: "#FACC15", heart: "frost_heart" },
        10: { name: "極光冰狼", color: "#2563EB", crown: "#67E8F9", heart: "frost_heart" },
        15: { name: "寒霜女王", color: "#0284C7", crown: "#E0F2FE", heart: "frost_heart" },
        20: { name: "永凍冰龍", color: "#1D4ED8", crown: "#FDE047", heart: "frost_heart" }
      }
    },
    {
      id: 4,
      name: "烈焰火山",
      skyTop: "#7F1D1D",
      skyBot: "#FB923C",
      hillFar: "#991B1B",
      hillNear: "#7C2D12",
      groundTop: "#57534E",
      groundDirt: "#292524",
      platformColor: "#44403C",
      monsters: [
        { id: "magma_slime", name: "熔岩怪",   shape: "slime", color: "#F97316", accent: "#FEF08A", mat: "magma_core" },
        { id: "obsidian_imp",name: "黑曜石魔", shape: "stump", color: "#334155", accent: "#EF4444", mat: "obsidian" },
        { id: "fire_drake",  name: "火翼幼龍", shape: "flyer", color: "#EF4444", accent: "#FACC15", mat: "magma_core" }
      ],
      bosses: {
        5:  { name: "熔岩巨獸",   color: "#EA580C", crown: "#FDE047", heart: "flame_heart" },
        10: { name: "烈火牛頭王", color: "#B91C1C", crown: "#FACC15", heart: "flame_heart" },
        15: { name: "紅蓮鳳凰",   color: "#EF4444", crown: "#FEF08A", heart: "flame_heart" },
        20: { name: "煉獄炎龍",   color: "#991B1B", crown: "#F59E0B", heart: "flame_heart" }
      }
    },
    {
      id: 5,
      name: "星辰魔塔",
      skyTop: "#1E1B4B",
      skyBot: "#581C87",
      hillFar: "#312E81",
      hillNear: "#3B0764",
      groundTop: "#4C1D95",
      groundDirt: "#1E1B4B",
      platformColor: "#5B21B6",
      monsters: [
        { id: "shadow_eye", name: "暗影魔眼", shape: "flyer", color: "#A855F7", accent: "#FDE047", mat: "star_shard" },
        { id: "grimoire",   name: "魔導書靈", shape: "slime", color: "#6366F1", accent: "#E0E7FF", mat: "mithril" },
        { id: "star_knight",name: "星界騎士", shape: "stump", color: "#475569", accent: "#C084FC", mat: "mithril" }
      ],
      bosses: {
        5:  { name: "幻影魔導師",   color: "#7C3AED", crown: "#FACC15", heart: "demon_heart" },
        10: { name: "雙子星魔像",   color: "#4F46E5", crown: "#38BDF8", heart: "demon_heart" },
        15: { name: "深淵暗騎士",   color: "#312E81", crown: "#F472B6", heart: "demon_heart" },
        20: { name: "知識試煉魔王", color: "#9333EA", crown: "#FDE047", heart: "demon_heart" }
      }
    }
  ];

  function getWeaponAtk(tier, lv) {
    const r = RARITIES[tier] || RARITIES[0];
    return Math.floor(r.weaponBaseAtk + lv * r.weaponAtkPerLv);
  }

  function getArmorHp(tier, lv) {
    const r = RARITIES[tier] || RARITIES[0];
    return Math.floor(r.armorBaseHp + lv * r.armorHpPerLv);
  }

  // 強化消耗與成功率（+7 起可能失敗，每失敗一次下次成功率 +5%）
  function getEnhanceInfo(currentLv, pityCount, isWeapon, tier) {
    const nextLv = currentLv + 1;
    const baseGold = isWeapon ? 180 : 140;
    const goldCost = Math.round((baseGold + currentLv * 60) * (1 + tier * 0.35));
    const stoneCost = Math.max(1, Math.floor(currentLv / 2) + 1);
    let baseRate = 100;
    if (nextLv >= 7) {
      baseRate = Math.max(25, 100 - (nextLv - 6) * 12);
    }
    const bonusRate = (pityCount || 0) * 5;
    const finalRate = Math.min(100, baseRate + bonusRate);
    return { nextLv, goldCost, stoneCost, baseRate, bonusRate, finalRate };
  }

  // 關卡資訊計算（1~100 關：對應 1-1 ~ 5-20）
  function getStageInfo(stageIndex) {
    // stageIndex: 1..100
    const worldIdx = Math.floor((stageIndex - 1) / 20);
    const subStage = ((stageIndex - 1) % 20) + 1;
    const world = WORLDS[worldIdx] || WORLDS[0];
    const isBoss = subStage % 5 === 0;
    const bossData = isBoss ? world.bosses[subStage] : null;

    // 建議攻擊力曲線：1-1=11, 1-2=11, 1-3=12... 平滑上升至 5-20=390
    const recAtk = Math.round(10 + stageIndex * 0.65 + Math.pow(stageIndex, 1.38) * 0.52);
    const monsterHp = Math.round(recAtk * 3.2 + stageIndex * 6);
    const monsterAtk = Math.round(8 + stageIndex * 1.9 + worldIdx * 12);
    const expReward = Math.round(22 + stageIndex * 5.5);
    const goldReward = Math.round(35 + stageIndex * 7.5);
    // 題目難度子級（第 1 ~ 5 級題目，隨關卡慢慢提高）
    const questionSubTier = Math.min(5, Math.floor((stageIndex - 1) / 20) + 1);

    return {
      stageIndex,
      code: `${world.id}-${subStage}`,
      worldId: world.id,
      worldName: world.name,
      subStage,
      isBoss,
      isWorldFinalBoss: subStage === 20,
      bossData,
      world,
      recAtk,
      monsterHp,
      monsterAtk,
      expReward,
      goldReward,
      questionSubTier
    };
  }

  function getExpNeeded(level) {
    return Math.round(60 + (level - 1) * 38 + Math.pow(level - 1, 1.5) * 12);
  }

  const SHOP_ITEMS = [
    { id: "potion",       name: "紅藥水",       icon: "🧪", cost: 60,  desc: "戰鬥中立即恢復 45% 最大體力", type: "potion", amount: 1 },
    { id: "potion_pack",  name: "紅藥水 ×5 組", icon: "🎒", cost: 260, desc: "一次補充 5 瓶紅藥水（划算優惠）", type: "potion", amount: 5 },
    { id: "stone_1",      name: "強化石 ×1",    icon: "💎", cost: 150, desc: "用於鍛造屋強化武器與防具", type: "mat", matId: "enhance_stone", amount: 1 },
    { id: "stone_5",      name: "強化石 ×5 袋", icon: "💠", cost: 680, desc: "一次購買 5 顆強化石", type: "mat", matId: "enhance_stone", amount: 5 },
    { id: "mat_w1",       name: "森林素材包",   icon: "🌿", cost: 320, desc: "內含翠葉精魄 ×4、硬木枝 ×4", type: "pack", mats: { leaf_soul: 4, hard_wood: 4 }, unlockStage: 1 },
    { id: "mat_w2",       name: "沙漠素材包",   icon: "🏜️", cost: 520, desc: "內含沙塵甲殼 ×4、細沙 ×4", type: "pack", mats: { sand_shell: 4, fine_sand: 4 }, unlockStage: 20 },
    { id: "mat_w3",       name: "雪山素材包",   icon: "❄️", cost: 820, desc: "內含寒冰結晶 ×4、雪獸毛皮 ×4", type: "pack", mats: { ice_crystal: 4, snow_fur: 4 }, unlockStage: 40 },
    { id: "mat_w4",       name: "火山素材包",   icon: "🌋", cost: 1250, desc: "內含熔岩火核 ×4、黑曜石片 ×4", type: "pack", mats: { magma_core: 4, obsidian: 4 }, unlockStage: 60 },
    { id: "mat_w5",       name: "魔塔素材包",   icon: "✨", cost: 1850, desc: "內含星辰碎片 ×4、魔導秘銀 ×4", type: "pack", mats: { star_shard: 4, mithril: 4 }, unlockStage: 80 }
  ];

  return {
    GRADES,
    SUBJECTS,
    CLASSES,
    MATERIALS,
    RARITIES,
    WORLDS,
    SHOP_ITEMS,
    BOSS_CHESTS,
    getWeaponAtk,
    getArmorHp,
    getEnhanceInfo,
    getStageInfo,
    getExpNeeded
  };
})();
