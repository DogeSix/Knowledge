// ============================================================================
// 知識勇者 — 2D 扁平可愛 Q 版渲染器 & 橫向捲軸平台動作闖關引擎 (iPad Mini 多點觸控特化)
// ============================================================================

const HeroEngine = (() => {
  const WEAPON_COLORS = [
    "#C4A484", // 白：新手木武
    "#4ADE80", // 綠：翠風
    "#38BDF8", // 藍：雷光
    "#F87171", // 紅：烈焰
    "#C084FC", // 紫：星隕
    "#FACC15", // 金：黃金聖武
    "#F472B6"  // 虹：神話虹光
  ];

  const ARMOR_COLORS = {
    swordsman: ["#3B82F6", "#22C55E", "#2563EB", "#DC2626", "#7C3AED", "#EAB308", "#EC4899"],
    archer:    ["#16A34A", "#15803D", "#0284C7", "#EA580C", "#6D28D9", "#D97706", "#DB2777"],
    mage:      ["#F472B6", "#34D399", "#60A5FA", "#F43F5E", "#A855F7", "#FBBF24", "#EC4899"]
  };

  // 繪製 Q 版勇者角色（支援劍士、弓箭手、法師、7 階武器防具色澤、揮擊與行走動畫）
  function drawChibiHero(ctx, opts) {
    const {
      x = 0,
      y = 0,
      scale = 1,
      facing = 1,
      classId = "swordsman",
      weaponTier = 0,
      armorTier = 0,
      walkPhase = 0,
      attackAnim = 0, // 0..1 (1=剛揮出)
      hurtFlash = 0,
      shieldTime = 0
    } = opts;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing * scale, scale);

    // 地面陰影
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const bob = Math.sin(walkPhase * 2) * 2.2;
    const legSwing = Math.sin(walkPhase) * 6;
    const wColor = weaponTier === 6
      ? `hsl(${(Date.now() / 6) % 360}, 90%, 65%)`
      : (WEAPON_COLORS[weaponTier] || WEAPON_COLORS[0]);
    const aPalette = ARMOR_COLORS[classId] || ARMOR_COLORS.swordsman;
    const tunicColor = aPalette[armorTier] || aPalette[0];

    ctx.lineWidth = 2.8;
    ctx.strokeStyle = "#3E2F23";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    if (hurtFlash > 0 && Math.floor(hurtFlash * 20) % 2 === 0) {
      ctx.globalAlpha = 0.55;
    }

    // 劍士後腦勺紅頭帶飄帶與黃色五角星（完全還原 App Icon 與截圖 #1~#3！）
    if (classId === "swordsman") {
      ctx.fillStyle = "#E63946";
      ctx.beginPath();
      ctx.moveTo(-16, -54 + bob);
      ctx.lineTo(-34, -48 + bob);
      ctx.lineTo(-29, -40 + bob);
      ctx.lineTo(-14, -47 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 黃色五角星
      drawStar(ctx, -27, -54 + bob, 7, 3.5, "#FFD166");
    }

    // 雙腳靴子
    ctx.fillStyle = "#7F4F24";
    roundRect(ctx, -13 + legSwing * 0.5, -14, 10, 13, 4, true, true);
    roundRect(ctx, 3 - legSwing * 0.5, -14, 10, 13, 4, true, true);

    // 身體衣袍／鎧甲
    ctx.fillStyle = tunicColor;
    ctx.beginPath();
    ctx.moveTo(-15, -38 + bob);
    ctx.lineTo(15, -38 + bob);
    ctx.lineTo(18, -12 + bob);
    ctx.lineTo(-18, -12 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 腰帶
    ctx.fillStyle = "#8C5A3C";
    ctx.fillRect(-16, -22 + bob, 32, 5);
    ctx.strokeRect(-16, -22 + bob, 32, 5);
    ctx.fillStyle = "#FFD166";
    ctx.fillRect(-4, -23 + bob, 8, 7);
    ctx.strokeRect(-4, -23 + bob, 8, 7);

    // 圓潤 Q 版大頭
    ctx.fillStyle = "#FFE1C0";
    ctx.beginPath();
    ctx.arc(0, -56 + bob, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 紅潤臉頰
    ctx.fillStyle = "rgba(255, 138, 160, 0.75)";
    ctx.beginPath();
    ctx.ellipse(-12, -50 + bob, 4.2, 2.6, 0, 0, Math.PI * 2);
    ctx.ellipse(13, -50 + bob, 4.2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // 大眼睛與微笑
    ctx.fillStyle = "#2B2118";
    ctx.beginPath();
    ctx.ellipse(-6, -55 + bob, 2.8, 3.8, 0, 0, Math.PI * 2);
    ctx.ellipse(8, -55 + bob, 2.8, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(-7, -56.5 + bob, 1.2, 0, Math.PI * 2);
    ctx.arc(7, -56.5 + bob, 1.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(1, -48 + bob, 3.8, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // 職業頭飾與髮型
    if (classId === "swordsman") {
      // 深棕刺蝟短髮 + 紅頭帶
      ctx.fillStyle = "#4A3423";
      ctx.beginPath();
      ctx.arc(0, -61 + bob, 22, Math.PI * 1.05, Math.PI * 1.95);
      ctx.lineTo(22, -62 + bob);
      ctx.lineTo(-22, -62 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#E63946";
      roundRect(ctx, -22, -66 + bob, 44, 7, 3, true, true);
    } else if (classId === "archer") {
      // 翠綠遊俠兜帽與羽毛
      ctx.fillStyle = "#5C4033";
      ctx.beginPath();
      ctx.arc(0, -60 + bob, 21, Math.PI, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#22C55E";
      ctx.beginPath();
      ctx.moveTo(-24, -58 + bob);
      ctx.quadraticCurveTo(-4, -92 + bob, 23, -58 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 白色羽飾
      ctx.fillStyle = "#FEF08A";
      ctx.beginPath();
      ctx.ellipse(-16, -78 + bob, 4, 11, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // 法師粉紫尖頂巫師帽 + 星星徽章
      ctx.fillStyle = "#6B3FA0";
      ctx.beginPath();
      ctx.arc(-14, -47 + bob, 6, 0, Math.PI * 2);
      ctx.arc(14, -47 + bob, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#EC4899";
      ctx.beginPath();
      ctx.ellipse(0, -66 + bob, 28, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-18, -67 + bob);
      ctx.lineTo(-4, -98 + bob);
      ctx.lineTo(18, -67 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawStar(ctx, -1, -76 + bob, 5.5, 2.6, "#FFE066");
    }

    // 武器與揮擊動作
    ctx.save();
    ctx.translate(13, -26 + bob);
    const swingAngle = attackAnim > 0 ? Math.sin((1 - attackAnim) * Math.PI) * 1.35 - 0.55 : 0;
    ctx.rotate(swingAngle);

    if (classId === "swordsman") {
      // 發光寶劍
      if (weaponTier >= 1) {
        ctx.fillStyle = wColor;
        ctx.globalAlpha = 0.28;
        roundRect(ctx, 4, -7, 38, 14, 7, true, false);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = wColor;
      ctx.beginPath();
      ctx.moveTo(6, -4.5);
      ctx.lineTo(36, -4.5);
      ctx.lineTo(43, 0);
      ctx.lineTo(36, 4.5);
      ctx.lineTo(6, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 護手與劍柄
      ctx.fillStyle = "#FFD166";
      roundRect(ctx, 2, -9, 5, 18, 2, true, true);
      ctx.fillStyle = "#7F4F24";
      roundRect(ctx, -6, -2.5, 8, 5, 2, true, true);

      // 揮劍劍氣弧光
      if (attackAnim > 0.15) {
        ctx.strokeStyle = wColor;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(12, 0, 38, -0.9, 0.9);
        ctx.stroke();
      }
    } else if (classId === "archer") {
      // 獵弓
      ctx.strokeStyle = wColor;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(4, 0, 18, -1.25, 1.25);
      ctx.stroke();
      ctx.strokeStyle = "#F8FAFC";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(10, -17);
      ctx.lineTo(attackAnim > 0 ? -4 : 10, 0);
      ctx.lineTo(10, 17);
      ctx.stroke();
    } else {
      // 星星魔杖
      ctx.strokeStyle = "#8B5A2B";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-4, 10);
      ctx.lineTo(24, -12);
      ctx.stroke();
      drawStar(ctx, 26, -14, 9, 4.5, wColor);
    }

    // 握武器的手
    ctx.fillStyle = "#FFE1C0";
    ctx.strokeStyle = "#3E2F23";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 護盾光環
    if (shieldTime > 0) {
      ctx.strokeStyle = "rgba(134, 239, 172, 0.85)";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, -38, 36, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawStar(ctx, cx, cy, outerR, innerR, fill) {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.strokeStyle = "#3E2F23";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) ctx.fill();
    if (stroke) ctx.stroke();
  }

  function drawChibiAvatar(canvas, classId, weaponTier = 0, armorTier = 0) {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = canvas.clientWidth || 84;
    const ch = canvas.clientHeight || 84;
    canvas.width = cw * dpr;
    canvas.height = ch * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    drawChibiHero(ctx, {
      x: cw * 0.44,
      y: ch * 0.88,
      scale: Math.min(cw, ch) / 96,
      facing: 1,
      classId,
      weaponTier,
      armorTier,
      walkPhase: 0
    });
  }

  // ==================== 勇者之村背景動畫 ====================
  let townAnimId = null;
  let townState = { heroX: 280, dir: 1, phase: 0, speechTimer: 0 };

  function startTownScene(canvas, getHeroFn) {
    stopTownScene();
    if (!canvas) return;

    function render() {
      const hero = getHeroFn ? getHeroFn() : null;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth || 960;
      const h = canvas.clientHeight || 600;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 天空漸層
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.78);
      skyGrad.addColorStop(0, "#75B4EE");
      skyGrad.addColorStop(1, "#C4E4FF");
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // 暖黃太陽與白雲
      const sunX = w * 0.66;
      const sunY = h * 0.16;
      ctx.fillStyle = "rgba(255, 245, 176, 0.55)";
      ctx.beginPath();
      ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFF1A8";
      ctx.beginPath();
      ctx.arc(sunX, sunY, 32, 0, Math.PI * 2);
      ctx.fill();

      const t = Date.now() * 0.00003;
      drawCloud(ctx, ((w * 0.18 + t * 280) % (w + 160)) - 80, h * 0.15, 1.0);
      drawCloud(ctx, ((w * 0.52 + t * 190) % (w + 160)) - 80, h * 0.22, 0.85);

      const isPortrait = h > w * 1.05;
      const groundY = isPortrait ? h * 0.53 : h * 0.77;

      // 遠山丘陵
      ctx.fillStyle = "#77BA6B";
      ctx.beginPath();
      ctx.ellipse(w * 0.22, groundY, w * 0.32, h * 0.22, 0, Math.PI, 0);
      ctx.ellipse(w * 0.62, groundY, w * 0.34, h * 0.19, 0, Math.PI, 0);
      ctx.fill();

      // 村莊小屋 1（左側紅屋頂小屋，對齊截圖 #2 & #8）
      drawHouse(ctx, w * 0.09, groundY, 138, 108, "#D65A47", "#F7EBD2");
      // 村莊小屋 2（中右藍屋頂鍛造工坊）
      drawHouse(ctx, w * 0.43, groundY, 148, 116, "#4A89DC", "#F5E6CA");
      // 村莊圓樹與木柵欄
      drawTree(ctx, w * 0.29, groundY, 1.05);
      drawTree(ctx, w * 0.63, groundY, 0.95);

      // 木柵欄
      ctx.fillStyle = "#A47148";
      ctx.strokeStyle = "#4A3525";
      ctx.lineWidth = 2;
      for (let fx = w * 0.25; fx < w * 0.41; fx += 22) {
        roundRect(ctx, fx, groundY - 28, 10, 28, 3, true, true);
      }
      ctx.fillRect(w * 0.24, groundY - 20, w * 0.18, 5);

      // 草地與泥土層
      ctx.fillStyle = "#5AA44E";
      ctx.fillRect(0, groundY, w, 26);
      ctx.strokeStyle = "#3E2F23";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();

      ctx.fillStyle = "#9A6B44";
      ctx.fillRect(0, groundY + 26, w, h - groundY - 26);

      // 勇者在村莊廣場散步呼吸
      townState.phase += 0.045;
      townState.heroX += townState.dir * 0.45;
      const minX = isPortrait ? w * 0.18 : w * 0.20;
      const maxX = isPortrait ? w * 0.82 : w * 0.56;
      if (townState.heroX > maxX) townState.dir = -1;
      if (townState.heroX < minX) townState.dir = 1;
      if (townState.heroX < minX || townState.heroX > maxX) {
        townState.heroX = (minX + maxX) * 0.5;
      }

      if (hero) {
        drawChibiHero(ctx, {
          x: townState.heroX,
          y: groundY + 6,
          scale: 1.15,
          facing: townState.dir,
          classId: hero.classId,
          weaponTier: hero.weaponTier,
          armorTier: hero.armorTier,
          walkPhase: townState.phase
        });
      }

      townAnimId = requestAnimationFrame(render);
    }

    townAnimId = requestAnimationFrame(render);
  }

  function stopTownScene() {
    if (townAnimId) {
      cancelAnimationFrame(townAnimId);
      townAnimId = null;
    }
  }

  function drawCloud(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.arc(24, -5, 26, 0, Math.PI * 2);
    ctx.arc(52, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHouse(ctx, x, groundY, w, h, roofColor, wallColor) {
    ctx.save();
    ctx.strokeStyle = "#4A3525";
    ctx.lineWidth = 2.8;
    // 牆面
    ctx.fillStyle = wallColor;
    roundRect(ctx, x, groundY - h * 0.62, w, h * 0.62, 4, true, true);
    // 屋頂
    ctx.fillStyle = roofColor;
    ctx.beginPath();
    ctx.moveTo(x - 14, groundY - h * 0.60);
    ctx.lineTo(x + w / 2, groundY - h);
    ctx.lineTo(x + w + 14, groundY - h * 0.60);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 木門與窗戶
    ctx.fillStyle = "#8B5A2B";
    roundRect(ctx, x + w * 0.40, groundY - h * 0.36, w * 0.22, h * 0.36, 5, true, true);
    ctx.fillStyle = "#BAE6FD";
    roundRect(ctx, x + w * 0.14, groundY - h * 0.44, 22, 22, 4, true, true);
    roundRect(ctx, x + w * 0.70, groundY - h * 0.44, 22, 22, 4, true, true);
    ctx.restore();
  }

  function drawTree(ctx, x, groundY, s) {
    ctx.save();
    ctx.translate(x, groundY);
    ctx.scale(s, s);
    ctx.strokeStyle = "#3E2F23";
    ctx.lineWidth = 2.6;
    ctx.fillStyle = "#8B5A2B";
    ctx.fillRect(-9, -46, 18, 46);
    ctx.strokeRect(-9, -46, 18, 46);
    ctx.fillStyle = "#4CA644";
    ctx.beginPath();
    ctx.arc(0, -68, 32, 0, Math.PI * 2);
    ctx.arc(-20, -54, 22, 0, Math.PI * 2);
    ctx.arc(20, -54, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ==================== 2D 橫向捲軸動作闖關戰鬥引擎 ====================
  let battleAnimId = null;
  let battle = null;

  const inputState = {
    left: false,
    right: false,
    joyX: 0
  };

  function startBattle(canvas, config) {
    stopBattle();
    const {
      stageInfo,
      heroStats,
      callbacks // { onHudUpdate, onMonsterQuiz, onBossChallenge, onStageWin, onHeroDefeated }
    } = config;

    const isBoss = stageInfo.isBoss;
    const mapWidth = isBoss ? 1160 : 2250;
    const groundYRatio = 0.78;

    // 建立浮空平台（讓跳躍與遠近程走位更有樂趣！）
    const platforms = isBoss
      ? [
          { x: 210, yOffset: 118, w: 170 },
          { x: 760, yOffset: 118, w: 170 },
          { x: 485, yOffset: 196, w: 190 }
        ]
      : [
          { x: 340, yOffset: 112, w: 175 },
          { x: 690, yOffset: 165, w: 185 },
          { x: 1060, yOffset: 115, w: 190 },
          { x: 1440, yOffset: 168, w: 180 },
          { x: 1790, yOffset: 112, w: 180 }
        ];

    // 生成關卡怪物（一般關 5 隻，BOSS 關 1 隻巨型魔王）
    const monsters = [];
    if (isBoss) {
      const b = stageInfo.bossData;
      monsters.push({
        uid: 1,
        isBoss: true,
        name: `BOSS ${b.name}`,
        shortName: b.name,
        shape: "boss",
        color: b.color,
        accent: b.crown,
        mat: b.heart,
        x: 820,
        y: 0, // 動態對齊地面
        vx: -75,
        w: 84,
        h: 96,
        hp: stageInfo.monsterHp * 4.2,
        maxHp: stageInfo.monsterHp * 4.2,
        atk: stageInfo.monsterAtk * 1.28,
        facing: -1,
        atkTimer: 2.2,
        aoeWarning: null, // { x, radius, timer, maxTimer }
        phasesTriggered: 0, // 66%, 33%, 0% 共三次細心挑戰
        hurtFlash: 0,
        dead: false
      });
    } else {
      const mPool = stageInfo.world.monsters;
      const totalCount = 5;
      for (let i = 0; i < totalCount; i++) {
        const tpl = mPool[i % mPool.length];
        const spawnX = 430 + i * 360 + (i % 2 === 1 ? 20 : 0);
        const onPlat = i === 1 ? platforms[1] : i === 3 ? platforms[3] : null;
        monsters.push({
          uid: i + 1,
          isBoss: false,
          name: tpl.name,
          shortName: tpl.name,
          shape: tpl.shape,
          color: tpl.color,
          accent: tpl.accent,
          mat: tpl.mat,
          x: onPlat ? onPlat.x + onPlat.w * 0.5 : spawnX,
          platRef: onPlat,
          patrolMin: onPlat ? onPlat.x + 24 : spawnX - 110,
          patrolMax: onPlat ? onPlat.x + onPlat.w - 24 : spawnX + 110,
          y: 0,
          vx: (i % 2 === 0 ? -1 : 1) * (58 + i * 6),
          w: 48,
          h: 48,
          hp: stageInfo.monsterHp,
          maxHp: stageInfo.monsterHp,
          atk: stageInfo.monsterAtk,
          facing: -1,
          atkCooldown: 0,
          hurtFlash: 0,
          dead: false
        });
      }
    }

    const cls = GAME_DATA.CLASSES[heroStats.classId] || GAME_DATA.CLASSES.swordsman;

    battle = {
      canvas,
      stageInfo,
      callbacks,
      mapWidth,
      groundYRatio,
      platforms,
      monsters,
      totalMonsters: monsters.length,
      defeatedCount: 0,
      paused: false,
      quizLocked: false,
      finished: false,
      cameraX: 0,
      lastTs: performance.now(),
      hero: {
        x: 130,
        y: 0,
        vx: 0,
        vy: 0,
        facing: 1,
        onGround: true,
        jumpsLeft: cls.maxJumps,
        maxJumps: cls.maxJumps,
        speed: cls.speed,
        jumpPower: cls.jumpPower,
        atkRange: cls.atkRange,
        atkCooldownMax: cls.atkCooldown,
        atkCooldown: 0,
        attackAnim: 0,
        walkPhase: 0,
        hp: heroStats.maxHp,
        maxHp: heroStats.maxHp,
        atk: heroStats.atk,
        critRate: cls.critRate || 0.15,
        dmgReduce: cls.dmgReduce || 0,
        classId: heroStats.classId,
        weaponTier: heroStats.weaponTier,
        armorTier: heroStats.armorTier,
        ultCharge: 45, // 開場預充 45% 讓孩子很快能體驗大招！
        invuln: 0,
        hurtFlash: 0,
        shieldTime: 0
      },
      projectiles: [],
      floatingTexts: [],
      particles: [],
      bossMistakes: 0,
      bossQuestionsTotal: 0
    };

    inputState.left = false;
    inputState.right = false;
    inputState.joyX = 0;

    if (isBoss) HeroAudio.playSfx("bossWarn");

    function loop(now) {
      if (!battle) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - battle.lastTs) / 1000));
      battle.lastTs = now;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = canvas.clientWidth || 960;
      const ch = canvas.clientHeight || 600;
      if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
      }
      const ratio = ch > cw * 1.05 ? 0.67 : battle.groundYRatio;
      const groundY = ch * ratio;

      if (!battle.paused && !battle.quizLocked && !battle.finished) {
        updateBattle(dt, cw, ch, groundY);
      }
      renderBattle(cw, ch, groundY, dpr);

      battleAnimId = requestAnimationFrame(loop);
    }

    battleAnimId = requestAnimationFrame(loop);
  }

  function stopBattle() {
    if (battleAnimId) {
      cancelAnimationFrame(battleAnimId);
      battleAnimId = null;
    }
    battle = null;
  }

  function updateBattle(dt, cw, ch, groundY) {
    const b = battle;
    const h = b.hero;

    if (h.y === 0) h.y = groundY;

    // 1. 角色水平移動
    let moveDir = inputState.joyX;
    if (Math.abs(moveDir) < 0.12) {
      moveDir = (inputState.right ? 1 : 0) - (inputState.left ? 1 : 0);
    }
    h.vx = moveDir * h.speed;
    if (moveDir > 0.08) h.facing = 1;
    else if (moveDir < -0.08) h.facing = -1;

    if (Math.abs(h.vx) > 8 && h.onGround) {
      h.walkPhase += dt * 11;
    }

    const prevY = h.y;
    h.x = Math.max(36, Math.min(b.mapWidth - 36, h.x + h.vx * dt));

    // 2. 重力與浮空平台碰撞
    h.vy += 1380 * dt;
    h.y += h.vy * dt;
    h.onGround = false;

    if (h.vy >= 0) {
      for (const p of b.platforms) {
        const py = groundY - p.yOffset;
        if (h.x >= p.x - 12 && h.x <= p.x + p.w + 12 && prevY <= py + 8 && h.y >= py) {
          h.y = py;
          h.vy = 0;
          h.onGround = true;
          h.jumpsLeft = h.maxJumps;
          break;
        }
      }
    }

    if (h.y >= groundY) {
      h.y = groundY;
      h.vy = 0;
      h.onGround = true;
      h.jumpsLeft = h.maxJumps;
    }

    // 計時器遞減
    if (h.atkCooldown > 0) h.atkCooldown = Math.max(0, h.atkCooldown - dt);
    if (h.attackAnim > 0) h.attackAnim = Math.max(0, h.attackAnim - dt * 3.8);
    if (h.invuln > 0) h.invuln = Math.max(0, h.invuln - dt);
    if (h.hurtFlash > 0) h.hurtFlash = Math.max(0, h.hurtFlash - dt);
    if (h.shieldTime > 0) h.shieldTime = Math.max(0, h.shieldTime - dt);
    h.ultCharge = Math.min(100, h.ultCharge + dt * 2.5);

    // 鏡頭平滑跟隨
    const targetCam = Math.max(0, Math.min(b.mapWidth - cw, h.x - cw * 0.36));
    b.cameraX += (targetCam - b.cameraX) * Math.min(1, dt * 8);

    // 3. 更新投射物（弓箭、魔法彈、流星箭雨）
    for (let i = b.projectiles.length - 1; i >= 0; i--) {
      const pr = b.projectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;

      if (pr.fromHero) {
        for (const m of b.monsters) {
          if (m.dead) continue;
          const myCenter = m.y - m.h * 0.5;
          if (Math.abs(pr.x - m.x) < m.w * 0.62 + pr.radius && Math.abs(pr.y - myCenter) < m.h * 0.65 + pr.radius) {
            if (pr.aoe > 0) {
              // 法師範圍爆裂
              spawnParticles(pr.x, pr.y, pr.color, 12);
              for (const m2 of b.monsters) {
                if (!m2.dead && Math.hypot(m2.x - pr.x, (m2.y - m2.h * 0.5) - pr.y) <= pr.aoe) {
                  damageMonster(m2, pr.dmg, h.facing);
                }
              }
            } else {
              damageMonster(m, pr.dmg, Math.sign(pr.vx) || 1);
            }
            pr.life = 0;
            break;
          }
        }
      } else {
        // 怪物投射物
        if (Math.abs(pr.x - h.x) < 24 + pr.radius && Math.abs(pr.y - (h.y - 34)) < 34 + pr.radius) {
          damageHero(pr.dmg);
          pr.life = 0;
        }
      }

      if (pr.y >= groundY && pr.vy > 0) {
        spawnParticles(pr.x, groundY, pr.color, 6);
        pr.life = 0;
      }

      if (pr.life <= 0) b.projectiles.splice(i, 1);
    }

    // 4. 更新怪物與 BOSS AI
    for (const m of b.monsters) {
      if (m.dead) continue;
      if (m.hurtFlash > 0) m.hurtFlash = Math.max(0, m.hurtFlash - dt);

      if (m.isBoss) {
        m.y = groundY;
        const dist = h.x - m.x;
        m.facing = dist >= 0 ? 1 : -1;

        if (!m.aoeWarning) {
          // 朝玩家逼近或巡邏
          if (Math.abs(dist) > 115) {
            m.x += Math.sign(dist) * 82 * dt;
          }
          m.atkTimer -= dt;
          if (m.atkTimer <= 0) {
            // 施放地面紅圈預警攻擊（完全還原截圖 #6 BOSS 蘑菇大王紅圈預警！）
            m.aoeWarning = {
              x: Math.max(90, Math.min(b.mapWidth - 90, h.x)),
              radius: 95,
              timer: 1.35,
              maxTimer: 1.35
            };
            m.atkTimer = 3.1;
          }
        } else {
          m.aoeWarning.timer -= dt;
          if (m.aoeWarning.timer <= 0) {
            const warn = m.aoeWarning;
            m.aoeWarning = null;
            spawnParticles(warn.x, groundY - 8, "#EF4444", 18);
            HeroAudio.playSfx("hit");
            if (Math.abs(h.x - warn.x) <= warn.radius && groundY - h.y < 52) {
              damageHero(Math.round(m.atk * 1.25));
            }
          }
        }

        // BOSS 身體碰撞傷害
        if (Math.abs(h.x - m.x) < 48 && Math.abs(h.y - m.y) < 62) {
          damageHero(Math.round(m.atk * 0.8));
        }
      } else {
        // 一般怪物巡邏
        const baseGround = m.platRef
          ? groundY - m.platRef.yOffset
          : m.shape === "flyer"
            ? groundY - 58 + Math.sin(Date.now() * 0.005 + m.uid) * 14
            : groundY;
        m.y = baseGround;
        m.x += m.vx * dt;
        if (m.x < m.patrolMin) {
          m.x = m.patrolMin;
          m.vx = Math.abs(m.vx);
        } else if (m.x > m.patrolMax) {
          m.x = m.patrolMax;
          m.vx = -Math.abs(m.vx);
        }
        m.facing = m.vx >= 0 ? 1 : -1;

        if (Math.abs(h.x - m.x) < 34 && Math.abs((h.y - 28) - (m.y - 24)) < 34) {
          damageHero(m.atk);
        }
      }
    }

    // 5. 飄字與粒子
    for (let i = b.floatingTexts.length - 1; i >= 0; i--) {
      const ft = b.floatingTexts[i];
      ft.y -= 38 * dt;
      ft.life -= dt;
      if (ft.life <= 0) b.floatingTexts.splice(i, 1);
    }
    for (let i = b.particles.length - 1; i >= 0; i--) {
      const pt = b.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 420 * dt;
      pt.life -= dt;
      if (pt.life <= 0) b.particles.splice(i, 1);
    }

    if (b.callbacks.onHudUpdate) {
      const boss = b.monsters.find((m) => m.isBoss);
      b.callbacks.onHudUpdate({
        hp: Math.max(0, Math.round(h.hp)),
        maxHp: h.maxHp,
        ultCharge: Math.floor(h.ultCharge),
        defeatedCount: b.defeatedCount,
        totalMonsters: b.totalMonsters,
        bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
        bossMaxHp: boss ? Math.round(boss.maxHp) : 0,
        bossName: boss ? boss.name : ""
      });
    }
  }

  function damageHero(rawDmg) {
    if (!battle) return;
    const h = battle.hero;
    if (h.invuln > 0 || battle.quizLocked || battle.finished) return;
    const reduced = rawDmg * (1 - (h.dmgReduce || 0));
    const dmg = h.shieldTime > 0 ? Math.max(1, Math.round(reduced * 0.35)) : Math.max(1, Math.round(reduced));
    h.hp = Math.max(0, h.hp - dmg);
    h.invuln = 0.95;
    h.hurtFlash = 0.8;
    HeroAudio.playSfx("hurt");
    addFloatingText(h.x, h.y - 68, `-${dmg}`, "#EF4444", true);

    if (h.hp <= 0) {
      battle.finished = true;
      if (battle.callbacks.onHeroDefeated) {
        battle.callbacks.onHeroDefeated();
      }
    }
  }

  function damageMonster(m, rawDmg, knockDir = 1, isUlt = false) {
    if (!battle || m.dead || battle.quizLocked) return;
    const variance = 0.92 + Math.random() * 0.18;
    const critChance = battle.hero.critRate || 0.16;
    const isCrit = isUlt || Math.random() < critChance;
    const dmg = Math.max(1, Math.round(rawDmg * variance * (isCrit ? 1.55 : 1)));

    m.hp -= dmg;
    m.hurtFlash = 0.22;
    if (!m.isBoss) {
      m.x = Math.max(m.patrolMin - 20, Math.min(m.patrolMax + 20, m.x + knockDir * 14));
    }

    battle.hero.ultCharge = Math.min(100, battle.hero.ultCharge + (isUlt ? 0 : 12));
    HeroAudio.playSfx("hit");
    addFloatingText(m.x, m.y - m.h - 10, isCrit ? `暴擊 ${dmg}!` : `${dmg}`, isCrit ? "#F59E0B" : "#FFFFFF", isCrit);
    spawnParticles(m.x, m.y - m.h * 0.5, m.color, 7);

    if (m.isBoss) {
      // BOSS 三階段細心挑戰：66%、33%、0%
      const ratio = m.hp / m.maxHp;
      if (
        (m.phasesTriggered === 0 && ratio <= 0.66) ||
        (m.phasesTriggered === 1 && ratio <= 0.33) ||
        m.hp <= 0
      ) {
        if (m.hp <= 0) m.hp = 1; // 最後一題答完正式擊破！
        const isFinalBlow = m.phasesTriggered >= 2 || ratio <= 0.05;
        m.phasesTriggered++;
        m.aoeWarning = null;
        battle.quizLocked = true;
        if (battle.callbacks.onBossChallenge) {
          battle.callbacks.onBossChallenge(m, isFinalBlow);
        }
      }
    } else if (m.hp <= 0) {
      m.hp = 0;
      m.dead = true;
      battle.defeatedCount++;
      battle.quizLocked = true;
      spawnParticles(m.x, m.y - 24, "#FDE047", 16);
      if (battle.callbacks.onMonsterQuiz) {
        battle.callbacks.onMonsterQuiz(m);
      }
    }
  }

  function resolveMonsterQuiz() {
    if (!battle) return;
    battle.quizLocked = false;
    battle.lastTs = performance.now();
    battle.hero.invuln = 1.1; // 答題回來給予短暫無敵保護！
    if (battle.defeatedCount >= battle.totalMonsters && !battle.finished) {
      battle.finished = true;
      setTimeout(() => {
        if (battle && battle.callbacks.onStageWin) {
          battle.callbacks.onStageWin({ stars: calcStageStars() });
        }
      }, 450);
    }
  }

  function resolveBossChallenge(isCorrect, isFinalBlow) {
    if (!battle) return;
    const boss = battle.monsters.find((m) => m.isBoss);
    battle.quizLocked = false;
    battle.lastTs = performance.now();
    battle.bossQuestionsTotal++;

    if (isCorrect) {
      battle.hero.ultCharge = Math.min(100, battle.hero.ultCharge + 35);
      if (boss) {
        const bonusDmg = Math.round(boss.maxHp * 0.14);
        addFloatingText(boss.x, boss.y - 110, `細心破甲 -${bonusDmg}!`, "#FACC15", true);
        spawnParticles(boss.x, boss.y - 50, "#FACC15", 22);
        if (isFinalBlow || boss.hp - bonusDmg <= 0) {
          boss.hp = 0;
          boss.dead = true;
          battle.defeatedCount = 1;
          battle.finished = true;
          const rank = calcBossRank();
          setTimeout(() => {
            if (battle && battle.callbacks.onStageWin) {
              battle.callbacks.onStageWin({ stars: rank === "S" || rank === "A" ? 3 : 2, bossRank: rank });
            }
          }, 520);
          return;
        } else {
          boss.hp = Math.max(1, boss.hp - bonusDmg);
        }
      }
    } else {
      // 粗心答錯會被 BOSS 反擊！
      battle.bossMistakes++;
      const counterDmg = Math.round(battle.hero.maxHp * 0.22);
      battle.hero.hp = Math.max(1, battle.hero.hp - counterDmg);
      battle.hero.hurtFlash = 0.9;
      addFloatingText(battle.hero.x, battle.hero.y - 72, `粗心遭反擊 -${counterDmg}!`, "#EF4444", true);
      if (boss && isFinalBlow) {
        // 若最後一擊答錯，BOSS 保留 12% 血量讓玩家再打一下挑戰！
        boss.hp = Math.round(boss.maxHp * 0.12);
        boss.phasesTriggered = 2;
      }
    }
    battle.hero.invuln = 1.2;
  }

  function calcStageStars() {
    if (!battle) return 3;
    const hpRatio = battle.hero.hp / battle.hero.maxHp;
    if (hpRatio >= 0.6) return 3;
    if (hpRatio >= 0.3) return 2;
    return 1;
  }

  function calcBossRank() {
    if (!battle) return "S";
    const m = battle.bossMistakes;
    const hpRatio = battle.hero.hp / battle.hero.maxHp;
    if (m === 0 && hpRatio >= 0.65) return "S";
    if (m <= 1 && hpRatio >= 0.4) return "A";
    if (m <= 2) return "B";
    return "C";
  }

  // ==================== 戰鬥操作：跳躍、普通攻擊、大招、喝藥水 ====================
  function triggerJump() {
    if (!battle || battle.paused || battle.quizLocked || battle.finished) return;
    const h = battle.hero;
    if (h.jumpsLeft > 0) {
      h.vy = -h.jumpPower;
      h.onGround = false;
      h.jumpsLeft--;
      HeroAudio.playSfx("jump");
      spawnParticles(h.x, h.y, "#FFFFFF", 5);
    }
  }

  function triggerAttack() {
    if (!battle || battle.paused || battle.quizLocked || battle.finished) return;
    const h = battle.hero;
    if (h.atkCooldown > 0) return;

    h.atkCooldown = h.atkCooldownMax;
    h.attackAnim = 1.0;
    const wColor = WEAPON_COLORS[h.weaponTier] || "#FFFFFF";

    if (h.classId === "swordsman") {
      HeroAudio.playSfx("sword");
      for (const m of battle.monsters) {
        if (m.dead) continue;
        const dx = (m.x - h.x) * h.facing;
        const dy = Math.abs((m.y - m.h * 0.45) - (h.y - 32));
        if (dx >= -24 && dx <= h.atkRange + m.w * 0.4 && dy <= 64) {
          damageMonster(m, h.atk, h.facing);
        }
      }
    } else if (h.classId === "archer") {
      // 弓箭手專屬「連射雙箭」＋高爆擊特性！
      HeroAudio.playSfx("bow");
      battle.projectiles.push({
        fromHero: true,
        type: "arrow",
        x: h.x + h.facing * 20,
        y: h.y - 35,
        vx: h.facing * 640,
        vy: -14,
        radius: 10,
        dmg: Math.round(h.atk * 0.62),
        aoe: 0,
        color: wColor,
        life: 0.72
      });
      setTimeout(() => {
        if (!battle || battle.paused || battle.quizLocked || battle.finished) return;
        HeroAudio.playSfx("bow");
        battle.projectiles.push({
          fromHero: true,
          type: "arrow",
          x: h.x + h.facing * 22,
          y: h.y - 27,
          vx: h.facing * 660,
          vy: -6,
          radius: 10,
          dmg: Math.round(h.atk * 0.62),
          aoe: 0,
          color: "#FEF08A",
          life: 0.72
        });
      }, 95);
    } else {
      HeroAudio.playSfx("magic");
      battle.projectiles.push({
        fromHero: true,
        type: "orb",
        x: h.x + h.facing * 22,
        y: h.y - 34,
        vx: h.facing * 490,
        vy: 0,
        radius: 15,
        dmg: Math.round(h.atk * 1.22),
        aoe: 76,
        color: wColor,
        life: 0.78
      });
    }
  }

  function triggerUltimate() {
    if (!battle || battle.paused || battle.quizLocked || battle.finished) return false;
    const h = battle.hero;
    if (h.ultCharge < 100) return false;

    h.ultCharge = 0;
    h.attackAnim = 1.0;
    HeroAudio.playSfx("ultimate");

    if (h.classId === "swordsman") {
      // 烈風劍陣：周圍全體多段傷害 + 護盾與回血
      h.shieldTime = 4.0;
      const heal = Math.round(h.maxHp * 0.18);
      h.hp = Math.min(h.maxHp, h.hp + heal);
      addFloatingText(h.x, h.y - 84, `烈風劍陣! +${heal}HP`, "#4ADE80", true);
      spawnParticles(h.x, h.y - 36, "#4ADE80", 28);
      for (const m of battle.monsters) {
        if (!m.dead && Math.abs(m.x - h.x) <= 260) {
          damageMonster(m, h.atk * 2.6, Math.sign(m.x - h.x) || h.facing, true);
        }
      }
    } else if (h.classId === "archer") {
      // 流星箭雨：空中降下 12 支黃金光箭
      addFloatingText(h.x, h.y - 84, "流星箭雨!", "#FACC15", true);
      for (let i = 0; i < 12; i++) {
        battle.projectiles.push({
          fromHero: true,
          type: "arrow",
          x: h.x + h.facing * (40 + i * 34) + (Math.random() * 30 - 15),
          y: h.y - 320 - i * 18,
          vx: h.facing * 90,
          vy: 640,
          radius: 16,
          dmg: Math.round(h.atk * 0.95),
          aoe: 45,
          color: "#FACC15",
          life: 1.1
        });
      }
    } else {
      // 隕石天降：召喚 3 顆星辰巨型隕石轟炸前方與全場怪物
      addFloatingText(h.x, h.y - 84, "隕石天降!", "#C084FC", true);
      for (let i = 0; i < 4; i++) {
        battle.projectiles.push({
          fromHero: true,
          type: "meteor",
          x: h.x + h.facing * (70 + i * 85),
          y: h.y - 290 - i * 35,
          vx: h.facing * 110,
          vy: 540,
          radius: 28,
          dmg: Math.round(h.atk * 1.65),
          aoe: 120,
          color: "#EC4899",
          life: 1.1
        });
      }
    }
    return true;
  }

  function usePotionInBattle() {
    if (!battle || battle.paused || battle.quizLocked || battle.finished) return false;
    const h = battle.hero;
    if (h.hp >= h.maxHp) return false;
    const heal = Math.max(40, Math.round(h.maxHp * 0.45));
    h.hp = Math.min(h.maxHp, h.hp + heal);
    HeroAudio.playSfx("potion");
    addFloatingText(h.x, h.y - 76, `+${heal} HP`, "#4ADE80", true);
    spawnParticles(h.x, h.y - 30, "#4ADE80", 14);
    return true;
  }

  function addFloatingText(x, y, text, color, big = false) {
    if (!battle) return;
    battle.floatingTexts.push({ x, y, text, color, big, life: 0.95 });
  }

  function spawnParticles(x, y, color, count = 8) {
    if (!battle) return;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 160;
      battle.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 80,
        color,
        life: 0.35 + Math.random() * 0.3
      });
    }
  }

  // ==================== 戰鬥畫面渲染 ====================
  function renderBattle(cw, ch, groundY, dpr) {
    const b = battle;
    const ctx = b.canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const wTheme = b.stageInfo.world;

    // 1. 世界主題天空
    const grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, wTheme.skyTop);
    grad.addColorStop(1, wTheme.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // 太陽或魔塔明月
    ctx.fillStyle = wTheme.id === 5 ? "#EDE9FE" : "#FFF3B0";
    ctx.beginPath();
    ctx.arc(cw * 0.82, ch * 0.16, 34, 0, Math.PI * 2);
    ctx.fill();

    // 視差遠景山丘
    ctx.fillStyle = wTheme.hillFar;
    for (let i = -1; i < 6; i++) {
      const hx = i * 360 - (b.cameraX * 0.25) % 360;
      ctx.beginPath();
      ctx.ellipse(hx + 180, groundY, 220, 125, 0, Math.PI, 0);
      ctx.fill();
    }
    ctx.fillStyle = wTheme.hillNear;
    for (let i = -1; i < 6; i++) {
      const hx = i * 290 - (b.cameraX * 0.45) % 290;
      ctx.beginPath();
      ctx.ellipse(hx + 120, groundY, 170, 82, 0, Math.PI, 0);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(-b.cameraX, 0);

    // 世界裝飾樹／仙人掌／冰晶柱
    for (let tx = 180; tx < b.mapWidth - 120; tx += 330) {
      if (wTheme.id === 1) {
        drawTree(ctx, tx, groundY, 0.92);
      } else if (wTheme.id === 2) {
        // 沙漠仙人掌
        ctx.fillStyle = "#65A30D";
        ctx.strokeStyle = "#3E2F23";
        ctx.lineWidth = 2.5;
        roundRect(ctx, tx - 10, groundY - 68, 20, 68, 8, true, true);
        roundRect(ctx, tx - 26, groundY - 50, 16, 24, 6, true, true);
        roundRect(ctx, tx + 10, groundY - 56, 16, 24, 6, true, true);
      } else {
        // 冰柱／火山岩柱／魔塔水晶柱
        ctx.fillStyle = wTheme.hillNear;
        ctx.strokeStyle = "#2B2118";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(tx - 20, groundY);
        ctx.lineTo(tx, groundY - 76);
        ctx.lineTo(tx + 20, groundY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // 2. 浮空平台
    for (const p of b.platforms) {
      const py = groundY - p.yOffset;
      ctx.fillStyle = wTheme.platformColor;
      ctx.strokeStyle = "#3E2F23";
      ctx.lineWidth = 2.8;
      roundRect(ctx, p.x, py, p.w, 18, 7, true, true);
      ctx.fillStyle = wTheme.groundTop;
      roundRect(ctx, p.x + 2, py, p.w - 4, 7, 4, true, false);
    }

    // 3. 地面層
    ctx.fillStyle = wTheme.groundTop;
    ctx.fillRect(0, groundY, b.mapWidth, 26);
    ctx.strokeStyle = "#3E2F23";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(b.mapWidth, groundY);
    ctx.stroke();

    ctx.fillStyle = wTheme.groundDirt;
    ctx.fillRect(0, groundY + 26, b.mapWidth, ch - groundY);

    // 4. BOSS 地面紅圈範圍預警（完全重現截圖 #6！）
    for (const m of b.monsters) {
      if (!m.dead && m.aoeWarning) {
        const w = m.aoeWarning;
        const prog = 1 - w.timer / w.maxTimer;
        ctx.save();
        ctx.fillStyle = "rgba(239, 68, 68, 0.24)";
        ctx.strokeStyle = "#EF4444";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(w.x, groundY + 4, w.radius, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "rgba(239, 68, 68, 0.48)";
        ctx.beginPath();
        ctx.ellipse(w.x, groundY + 4, w.radius * prog, 18 * prog, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 5. 怪物與 BOSS 繪製
    for (const m of b.monsters) {
      if (m.dead) continue;
      drawMonster(ctx, m);
    }

    // 6. 勇者繪製
    drawChibiHero(ctx, {
      x: b.hero.x,
      y: b.hero.y,
      scale: 1.05,
      facing: b.hero.facing,
      classId: b.hero.classId,
      weaponTier: b.hero.weaponTier,
      armorTier: b.hero.armorTier,
      walkPhase: b.hero.walkPhase,
      attackAnim: b.hero.attackAnim,
      hurtFlash: b.hero.hurtFlash,
      shieldTime: b.hero.shieldTime
    });

    // 7. 投射物
    for (const pr of b.projectiles) {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      if (pr.type === "arrow") {
        const ang = Math.atan2(pr.vy, pr.vx);
        ctx.rotate(ang);
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(14, 0);
        ctx.stroke();
        ctx.fillStyle = "#FEF08A";
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(8, -5);
        ctx.lineTo(8, 5);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(-pr.radius * 0.25, -pr.radius * 0.25, pr.radius * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 8. 粒子與傷害數字（對應截圖 #3 浮空傷害數字！）
    for (const pt of b.particles) {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const ft of b.floatingTexts) {
      ctx.save();
      ctx.font = ft.big ? "900 22px system-ui, sans-serif" : "800 18px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#2B2118";
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawMonster(ctx, m) {
    ctx.save();
    ctx.translate(m.x, m.y);
    const bounce = Math.abs(Math.sin(Date.now() * 0.006 + m.uid)) * (m.isBoss ? 5 : 3.5);

    // 陰影
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.beginPath();
    ctx.ellipse(0, 0, m.w * 0.52, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#3E2F23";
    ctx.lineWidth = m.isBoss ? 3.5 : 2.8;

    if (m.hurtFlash > 0) {
      ctx.filter = "brightness(1.55)";
    }

    if (m.isBoss) {
      // 巨型戴皇冠 BOSS（還原截圖 #6 BOSS 蘑菇大王！）
      // 身體圓墩
      ctx.fillStyle = "#FDF2E9";
      roundRect(ctx, -30, -52 - bounce, 60, 52, 18, true, true);
      // 大傘帽／魔王頭冠區
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.ellipse(0, -62 - bounce, 52, 34, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(52, -56 - bounce);
      ctx.quadraticCurveTo(0, -44 - bounce, -52, -56 - bounce);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 圓點花紋
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.beginPath();
      ctx.arc(-22, -72 - bounce, 8, 0, Math.PI * 2);
      ctx.arc(20, -74 - bounce, 9, 0, Math.PI * 2);
      ctx.arc(0, -82 - bounce, 7, 0, Math.PI * 2);
      ctx.fill();

      // 王冠
      ctx.fillStyle = m.accent;
      ctx.beginPath();
      ctx.moveTo(-20, -94 - bounce);
      ctx.lineTo(-24, -114 - bounce);
      ctx.lineTo(-8, -103 - bounce);
      ctx.lineTo(0, -118 - bounce);
      ctx.lineTo(8, -103 - bounce);
      ctx.lineTo(24, -114 - bounce);
      ctx.lineTo(20, -94 - bounce);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 威嚴雙眼
      ctx.fillStyle = "#2B2118";
      ctx.beginPath();
      ctx.arc(-12 * m.facing - 4, -28 - bounce, 6, 0, Math.PI * 2);
      ctx.arc(-12 * m.facing + 14, -28 - bounce, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (m.shape === "stump") {
      // 木精靈／岩石怪造型
      ctx.fillStyle = m.color;
      roundRect(ctx, -21, -44 - bounce, 42, 44, 9, true, true);
      ctx.fillStyle = m.accent;
      ctx.beginPath();
      ctx.arc(-8, -48 - bounce, 9, 0, Math.PI * 2);
      ctx.arc(8, -46 - bounce, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (m.shape === "flyer") {
      // 飛行小怪（附拍動翅膀）
      const wingY = Math.sin(Date.now() * 0.025) * 8;
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath();
      ctx.ellipse(-18, -28 + wingY, 13, 7, -0.4, 0, Math.PI * 2);
      ctx.ellipse(18, -28 + wingY, 13, 7, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(0, -22, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // 綠葉精史萊姆圓潤造型（還原截圖 #3！）
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.moveTo(-23, -4 - bounce);
      ctx.quadraticCurveTo(-25, -42 - bounce, 0, -42 - bounce);
      ctx.quadraticCurveTo(25, -42 - bounce, 23, -4 - bounce);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 頭頂嫩葉
      ctx.fillStyle = m.accent;
      ctx.beginPath();
      ctx.ellipse(-5, -47 - bounce, 7, 4, -0.5, 0, Math.PI * 2);
      ctx.ellipse(5, -47 - bounce, 7, 4, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 一般小怪眼睛與頭頂血條
    if (!m.isBoss) {
      ctx.fillStyle = "#2B2118";
      ctx.beginPath();
      ctx.arc(-7, -20 - bounce, 4.2, 0, Math.PI * 2);
      ctx.arc(7, -20 - bounce, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(-8.2, -21.5 - bounce, 1.5, 0, Math.PI * 2);
      ctx.arc(5.8, -21.5 - bounce, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // 頭頂血條
      const bw = 44;
      const bh = 6;
      const by = -58 - bounce;
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      roundRect(ctx, -bw / 2, by, bw, bh, 3, true, false);
      ctx.fillStyle = "#EF4444";
      const fillW = Math.max(0, (m.hp / m.maxHp) * (bw - 2));
      roundRect(ctx, -bw / 2 + 1, by + 1, fillW, bh - 2, 2, true, false);
    }

    ctx.restore();
  }

  function setPaused(flag) {
    if (!battle) return;
    battle.paused = flag;
    if (!flag) battle.lastTs = performance.now();
  }

  function isBattleRunning() {
    return Boolean(battle && !battle.finished);
  }

  function setInput(key, val) {
    inputState[key] = val;
  }

  return {
    drawChibiAvatar,
    startTownScene,
    stopTownScene,
    startBattle,
    stopBattle,
    setPaused,
    isBattleRunning,
    setInput,
    triggerJump,
    triggerAttack,
    triggerUltimate,
    usePotionInBattle,
    resolveMonsterQuiz,
    resolveBossChallenge
  };
})();
