// ============================================================================
// 知識勇者 — 主狀態控制器 (完整整合 PRD：雙引擎題庫・家長自訂段考匯入・注音模式・連答任務・BOSS寶箱)
// ============================================================================

const KnowledgeHeroApp = (() => {
  const SAVE_KEY = "knowledge_hero_saves_v1";
  const SLOT_COUNT = 6;
  const RANDOM_NAMES = ["小勇", "晴晴", "阿光", "小星", "樂樂", "阿哲", "小羽", "語彤", "宇軒", "品妍"];

  let saves = new Array(SLOT_COUNT).fill(null);
  let activeSlot = -1;
  let selectedWorldTab = 1;
  let currentStageInfo = null;
  let stageRewardsTemp = null;
  let currentStreak = 0;

  let createDraft = {
    slotIdx: 0,
    classId: "swordsman",
    grade: 1,
    subject: "mixed"
  };

  let activeQuizCtx = null;

  // ==================== 存檔讀寫與每日任務初始化 ====================
  function loadAllSaves() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (let i = 0; i < SLOT_COUNT; i++) {
            saves[i] = parsed[i] || null;
          }
        }
      }
    } catch (_) {}
  }

  function persistAllSaves() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(saves));
    } catch (_) {}
  }

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function createFreshHero({ name, classId, grade, subject }) {
    const hero = {
      name: (name || "小勇").trim() || "小勇",
      classId,
      grade: Number(grade) || 1,
      zhuyinMode: "auto", // auto (小一預設開啟) | on | off
      subject: subject || "mixed",
      level: 1,
      exp: 0,
      gold: 250,
      potions: 5,
      weaponTier: 0,
      weaponLv: 0,
      weaponPity: 0,
      armorTier: 0,
      armorLv: 0,
      armorPity: 0,
      mats: {
        enhance_stone: 3,
        leaf_soul: 0,
        hard_wood: 0,
        forest_heart: 0,
        sand_shell: 0,
        fine_sand: 0,
        oasis_heart: 0,
        ice_crystal: 0,
        snow_fur: 0,
        frost_heart: 0,
        magma_core: 0,
        obsidian: 0,
        flame_heart: 0,
        star_shard: 0,
        mithril: 0,
        demon_heart: 0
      },
      clearedStage: 0,
      stageStars: {},
      mistakes: [], // FIFO 最近答錯的 10 題
      daily: null,
      createdAt: Date.now()
    };
    ensureDailyQuests(hero);
    return hero;
  }

  // 對應 PRD 第 3 節：依本機日期自動重置 3 個任務（完成 3 個關卡、連續答對 5 題、強化或打造裝備 1 次）
  function ensureDailyQuests(hero) {
    const t = todayStr();
    if (!hero.zhuyinMode) hero.zhuyinMode = "auto";
    if (hero.daily && hero.daily.date === t) return;
    hero.daily = {
      date: t,
      tasks: [
        { id: "clear3",  title: "完成任意冒險關卡 3 次",       progress: 0, target: 3, gold: 300, stones: 2, claimed: false },
        { id: "streak5", title: "達成「連續答對 5 題」紀錄",   progress: 0, target: 5, gold: 260, stones: 2, claimed: false },
        { id: "forge1",  title: "在鍛造屋強化或打造裝備 1 次", progress: 0, target: 1, gold: 220, stones: 2, claimed: false }
      ]
    };
  }

  function addDailyProgress(taskId, amount = 1, isMaxRecord = false) {
    const h = getHero();
    if (!h) return;
    ensureDailyQuests(h);
    const task = h.daily.tasks.find((t) => t.id === taskId);
    if (task && !task.claimed) {
      if (isMaxRecord) {
        task.progress = Math.min(task.target, Math.max(task.progress, amount));
      } else {
        task.progress = Math.min(task.target, task.progress + amount);
      }
    }
    updateDailyDot();
  }

  function getHero() {
    return activeSlot >= 0 ? saves[activeSlot] : null;
  }

  function calcHeroStats(hero) {
    const cls = GAME_DATA.CLASSES[hero.classId] || GAME_DATA.CLASSES.swordsman;
    const wAtk = GAME_DATA.getWeaponAtk(hero.weaponTier, hero.weaponLv);
    const aHp = GAME_DATA.getArmorHp(hero.armorTier, hero.armorLv);
    const maxHp = cls.baseHp + (hero.level - 1) * cls.hpPerLv + aHp;
    const atk = cls.baseAtk + (hero.level - 1) * cls.atkPerLv + wAtk;
    return {
      maxHp,
      atk,
      wAtk,
      aHp,
      cls,
      classId: hero.classId,
      weaponTier: hero.weaponTier,
      armorTier: hero.armorTier
    };
  }

  function gainExp(hero, amount) {
    hero.exp += amount;
    let leveledUp = false;
    while (hero.exp >= GAME_DATA.getExpNeeded(hero.level) && hero.level < 99) {
      hero.exp -= GAME_DATA.getExpNeeded(hero.level);
      hero.level++;
      leveledUp = true;
    }
    return leveledUp;
  }

  // ==================== 畫面切換與通知 ====================
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  function switchScreen(screenId) {
    document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
    const target = document.getElementById(screenId);
    if (target) target.classList.add("active");

    if (screenId === "screen-town") {
      HeroEngine.stopBattle();
      HeroAudio.setBgm("town");
      refreshTownHud();
      HeroEngine.startTownScene(document.getElementById("town-canvas"), () => getHero());
    } else if (screenId === "screen-title") {
      HeroEngine.stopTownScene();
      HeroEngine.stopBattle();
      HeroAudio.setBgm("none");
      renderSaveSlots();
    } else if (screenId === "screen-map") {
      HeroEngine.stopTownScene();
      HeroEngine.stopBattle();
      HeroAudio.setBgm("town");
      renderAdventureMap();
    } else if (screenId === "screen-battle") {
      HeroEngine.stopTownScene();
    }
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = false;
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
  }

  // ==================== 1. 標題與 6 組存檔渲染 ====================
  function renderSaveSlots() {
    const grid = document.getElementById("save-slots-grid");
    grid.innerHTML = "";

    for (let i = 0; i < SLOT_COUNT; i++) {
      const data = saves[i];
      const card = document.createElement("div");

      if (!data) {
        card.className = "save-card empty-slot";
        card.innerHTML = `
          <div class="slot-num-tag">存檔 ${i + 1}</div>
          <div class="empty-plus">+ 建立新角色</div>
        `;
        card.addEventListener("click", () => {
          HeroAudio.unlock();
          HeroAudio.playSfx("click");
          openCreateHeroModal(i);
        });
      } else {
        const cls = GAME_DATA.CLASSES[data.classId] || GAME_DATA.CLASSES.swordsman;
        const gr = GAME_DATA.GRADES.find((g) => g.id === data.grade) || GAME_DATA.GRADES[0];
        card.className = "save-card";
        card.innerHTML = `
          <div class="slot-top-bar">
            <span class="slot-num-tag">存檔 ${i + 1}</span>
            <button type="button" class="btn-delete-slot" data-del="${i}">刪除</button>
          </div>
          <div class="save-card-main">
            <canvas class="slot-avatar-canvas" id="slot-canvas-${i}" width="72" height="72"></canvas>
            <div class="slot-info">
              <div class="slot-hero-name">${escapeHtml(data.name)}</div>
              <div class="slot-meta-line">Lv.${data.level} ${cls.name}・${gr.name}</div>
              <div class="slot-progress-line">已通關 ${data.clearedStage} / 100</div>
            </div>
          </div>
        `;
        card.addEventListener("click", (ev) => {
          if (ev.target.closest(".btn-delete-slot")) return;
          HeroAudio.unlock();
          HeroAudio.playSfx("click");
          activeSlot = i;
          currentStreak = 0;
          ensureDailyQuests(saves[i]);
          selectedWorldTab = Math.min(5, Math.floor(saves[i].clearedStage / 20) + 1);
          switchScreen("screen-town");
        });

        card.querySelector(".btn-delete-slot").addEventListener("click", (ev) => {
          ev.stopPropagation();
          HeroAudio.playSfx("click");
          if (window.confirm(`確定要刪除「存檔 ${i + 1}：${data.name}（Lv.${data.level}）」嗎？刪除後無法復原喔！`)) {
            saves[i] = null;
            persistAllSaves();
            renderSaveSlots();
            showToast(`已刪除存檔 ${i + 1}`);
          }
        });
      }
      grid.appendChild(card);

      if (data) {
        requestAnimationFrame(() => {
          HeroEngine.drawChibiAvatar(
            document.getElementById(`slot-canvas-${i}`),
            data.classId,
            data.weaponTier,
            data.armorTier
          );
        });
      }
    }
  }

  // ==================== 建立角色視窗 ====================
  function openCreateHeroModal(slotIdx) {
    createDraft = {
      slotIdx,
      classId: "swordsman",
      grade: 1,
      subject: "mixed"
    };
    document.getElementById("input-hero-name").value = RANDOM_NAMES[slotIdx % RANDOM_NAMES.length];
    renderCreateOptions();
    openModal("modal-create");
  }

  function renderCreateOptions() {
    const cList = document.getElementById("create-class-list");
    cList.innerHTML = "";
    Object.values(GAME_DATA.CLASSES).forEach((cls) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "opt-pill" + (createDraft.classId === cls.id ? " active" : "");
      btn.textContent = `${cls.name}（大招：${cls.ultName}）`;
      btn.addEventListener("click", () => {
        HeroAudio.playSfx("click");
        createDraft.classId = cls.id;
        renderCreateOptions();
      });
      cList.appendChild(btn);
    });

    const gList = document.getElementById("create-grade-list");
    gList.innerHTML = "";
    GAME_DATA.GRADES.forEach((gr) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "opt-pill" + (createDraft.grade === gr.id ? " active" : "");
      btn.textContent = gr.name;
      btn.addEventListener("click", () => {
        HeroAudio.playSfx("click");
        createDraft.grade = gr.id;
        renderCreateOptions();
      });
      gList.appendChild(btn);
    });

    const sList = document.getElementById("create-subject-list");
    sList.innerHTML = "";
    GAME_DATA.SUBJECTS.forEach((sub) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "opt-pill" + (createDraft.subject === sub.id ? " active" : "");
      btn.textContent = sub.fullName;
      btn.addEventListener("click", () => {
        HeroAudio.playSfx("click");
        createDraft.subject = sub.id;
        renderCreateOptions();
      });
      sList.appendChild(btn);
    });

    const curCls = GAME_DATA.CLASSES[createDraft.classId];
    const curGr = GAME_DATA.GRADES.find((g) => g.id === createDraft.grade);
    document.getElementById("create-class-desc").innerHTML =
      `<div>${curCls.desc}</div><div style="color:#1D4ED8;margin-top:3px">${curGr.name}：${curGr.desc}</div>`;

    HeroEngine.drawChibiAvatar(
      document.getElementById("create-avatar-canvas"),
      createDraft.classId,
      1,
      1
    );
  }

  // ==================== 2. 勇者之村 HUD ====================
  function refreshTownHud() {
    const h = getHero();
    if (!h) return;
    const st = calcHeroStats(h);
    const expNeed = GAME_DATA.getExpNeeded(h.level);
    const gr = GAME_DATA.GRADES.find((g) => g.id === h.grade) || GAME_DATA.GRADES[0];

    document.getElementById("town-hero-name").textContent = h.name;
    document.getElementById("town-hero-lv").textContent = `Lv.${h.level} ${st.cls.name}`;
    document.getElementById("town-hero-grade").textContent = gr.name;
    document.getElementById("town-exp-fill").style.width = `${Math.min(100, (h.exp / expNeed) * 100)}%`;
    document.getElementById("town-exp-text").textContent = `EXP ${h.exp} / ${expNeed}`;
    document.getElementById("town-hp-val").textContent = st.maxHp;
    document.getElementById("town-atk-val").textContent = st.atk;
    document.getElementById("town-gold-val").textContent = h.gold;
    updateDailyDot();
  }

  function updateDailyDot() {
    const h = getHero();
    const dot = document.getElementById("daily-dot");
    if (!h || !dot) return;
    ensureDailyQuests(h);
    const hasClaimable = h.daily.tasks.some((t) => t.progress >= t.target && !t.claimed);
    dot.hidden = !hasClaimable;
  }

  // ==================== 3. 冒險地圖（100 關・5 世界） ====================
  function renderAdventureMap() {
    const h = getHero();
    if (!h) return;
    const st = calcHeroStats(h);

    const customInfo = QuestionBank.getCustomBankInfo();
    const customTag = customInfo.priorityEnabled && customInfo.count > 0
      ? `（🔥 段考題庫優先中：${customInfo.count} 題）`
      : "";

    document.getElementById("map-guide-text").textContent =
      `已通關 ${h.clearedStage}/100　每 5 關一隻 BOSS。攻擊力比「建議攻擊」低，就先去強化裝備或練等級。${customTag}`;

    const subPicker = document.getElementById("map-subject-picker");
    subPicker.innerHTML = `<span style="font-size:13px;font-weight:900">科目：</span>`;
    GAME_DATA.SUBJECTS.forEach((sub) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "sub-chip" + (h.subject === sub.id ? " active" : "");
      b.textContent = sub.name;
      b.addEventListener("click", () => {
        HeroAudio.playSfx("click");
        h.subject = sub.id;
        persistAllSaves();
        renderAdventureMap();
      });
      subPicker.appendChild(b);
    });

    const wTabs = document.getElementById("world-tabs");
    wTabs.innerHTML = "";
    GAME_DATA.WORLDS.forEach((w) => {
      const firstStageOfWorld = (w.id - 1) * 20 + 1;
      const unlocked = h.clearedStage + 1 >= firstStageOfWorld;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "world-tab-btn" +
        (selectedWorldTab === w.id ? " active" : "") +
        (!unlocked ? " locked" : "");
      btn.textContent = unlocked ? w.name : `🔒 ${w.name}`;
      btn.addEventListener("click", () => {
        if (!unlocked) {
          showToast(`先通關前一個世界即可解鎖「${w.name}」！`);
          return;
        }
        HeroAudio.playSfx("click");
        selectedWorldTab = w.id;
        renderAdventureMap();
      });
      wTabs.appendChild(btn);
    });

    const sGrid = document.getElementById("stage-grid");
    sGrid.innerHTML = "";
    const startIdx = (selectedWorldTab - 1) * 20 + 1;
    for (let s = startIdx; s < startIdx + 20; s++) {
      const info = GAME_DATA.getStageInfo(s);
      const unlocked = s <= h.clearedStage + 1;
      const stars = h.stageStars[s] || 0;

      const tile = document.createElement("button");
      tile.type = "button";
      tile.className =
        "stage-tile" +
        (info.isBoss ? " boss-tile" : "") +
        (!unlocked ? " locked-tile" : "");

      if (!unlocked) {
        tile.innerHTML = `
          <div class="stage-code">🔒</div>
          <div class="stage-sub">${info.code}</div>
        `;
      } else {
        const starStr = stars > 0 ? "★".repeat(stars) + "☆".repeat(3 - stars) : "☆☆☆";
        const subLabel = info.isBoss
          ? `${info.bossData.name} (推攻${info.recAtk})`
          : `建議攻擊 ${info.recAtk}`;
        tile.innerHTML = `
          ${info.isWorldFinalBoss ? '<span class="final-boss-crest"></span>' : ""}
          <div class="stage-code">${info.code}</div>
          <div class="stage-sub">${subLabel}</div>
          <div class="stage-stars">${starStr}</div>
        `;
        tile.addEventListener("click", () => {
          HeroAudio.playSfx("click");
          enterStage(s);
        });
      }
      sGrid.appendChild(tile);
    }

    document.getElementById("map-atk-summary").textContent =
      `你的攻擊力：${st.atk}　第 ${selectedWorldTab} 級題目`;
  }

  // ==================== 4. 進入關卡與戰鬥流程 ====================
  function enterStage(stageIndex) {
    const h = getHero();
    if (!h) return;
    currentStageInfo = GAME_DATA.getStageInfo(stageIndex);
    stageRewardsTemp = {
      exp: 0,
      gold: 0,
      mats: {},
      correctCount: 0,
      totalAsked: 0
    };

    const st = calcHeroStats(h);
    const subObj = GAME_DATA.SUBJECTS.find((s) => s.id === h.subject) || GAME_DATA.SUBJECTS[0];

    switchScreen("screen-battle");
    HeroAudio.setBgm(currentStageInfo.isBoss ? "boss" : "adventure");

    document.getElementById("bh-name").textContent = h.name;
    document.getElementById("bh-lv").textContent = `Lv.${h.level} ${st.cls.name}`;
    document.getElementById("bh-gold").textContent = h.gold;
    document.getElementById("bh-potions").textContent = h.potions;
    document.getElementById("act-potion-count").textContent = `×${h.potions}`;

    const expNeed = GAME_DATA.getExpNeeded(h.level);
    const expPct = Math.min(100, Math.round((h.exp / expNeed) * 100));
    document.getElementById("bh-exp-fill").style.width = `${expPct}%`;
    document.getElementById("bh-exp-txt").textContent = `EXP ${expPct}%`;

    const pill = document.getElementById("bh-stage-pill");
    const bossWrap = document.getElementById("bh-boss-bar-wrap");
    if (currentStageInfo.isBoss) {
      pill.textContent = `${currentStageInfo.code} ${currentStageInfo.worldName}・細心挑戰`;
      pill.classList.add("boss-mode");
      bossWrap.hidden = false;
      document.getElementById("bh-progress-txt").textContent = "小心閃避紅圈預警，通過細心度測試！";
    } else {
      pill.textContent = `${currentStageInfo.code} ${currentStageInfo.worldName}・${subObj.name}`;
      pill.classList.remove("boss-mode");
      bossWrap.hidden = true;
      document.getElementById("bh-progress-txt").textContent = "已打倒 0 / 5 隻怪物";
    }

    HeroEngine.startBattle(document.getElementById("battle-canvas"), {
      stageInfo: currentStageInfo,
      heroStats: st,
      callbacks: {
        onHudUpdate: (hud) => {
          const hpPct = Math.max(0, (hud.hp / hud.maxHp) * 100);
          document.getElementById("bh-hp-fill").style.width = `${hpPct}%`;
          document.getElementById("bh-hp-txt").textContent = `HP ${hud.hp} / ${hud.maxHp}`;

          const ultBtn = document.getElementById("btn-act-ult");
          document.getElementById("act-ult-pct").textContent = hud.ultCharge >= 100 ? "滿氣!" : `${hud.ultCharge}%`;
          ultBtn.classList.toggle("ready", hud.ultCharge >= 100);

          if (currentStageInfo.isBoss) {
            const bPct = hud.bossMaxHp > 0 ? Math.max(0, (hud.bossHp / hud.bossMaxHp) * 100) : 0;
            document.getElementById("bh-boss-fill").style.width = `${bPct}%`;
            document.getElementById("bh-boss-label").textContent = hud.bossName;
          } else {
            document.getElementById("bh-progress-txt").textContent =
              `已打倒 ${hud.defeatedCount} / ${hud.totalMonsters} 隻怪物`;
          }
        },
        onMonsterQuiz: (monster) => openBattleQuizModal({ mode: "monster", monster }),
        onBossChallenge: (bossMonster, isFinalBlow) => openBattleQuizModal({ mode: "boss", monster: bossMonster, isFinalBlow }),
        onStageWin: ({ stars, bossRank }) => finishStageWin(stars, bossRank),
        onHeroDefeated: () => {
          HeroAudio.playSfx("wrong");
          showToast("體力耗盡了！先回勇者之村強化裝備再來挑戰吧！");
          setTimeout(() => {
            persistAllSaves();
            switchScreen("screen-town");
          }, 1200);
        }
      }
    });
  }

  // ==================== 5. 答題視窗、聽聽看、注音與 iPad 計算紙 ====================
  function openBattleQuizModal({ mode, monster, isFinalBlow = false, practiceMistake = null }) {
    const h = getHero();
    if (!h) return;

    const q = practiceMistake
      ? practiceMistake.questionObj
      : QuestionBank.generate(
          mode === "boss" ? "boss" : h.subject,
          h.grade,
          currentStageInfo ? currentStageInfo.questionSubTier : 1,
          h.zhuyinMode || "auto"
        );

    activeQuizCtx = {
      mode,
      monster,
      isFinalBlow,
      q,
      isPractice: Boolean(practiceMistake),
      practiceIndex: practiceMistake ? practiceMistake.idx : -1
    };

    const badge = document.getElementById("quiz-subject-badge");
    const badgeColors = {
      english: { txt: q.isCustom ? "段考・英文" : "英文", bg: "#2563EB" },
      math:    { txt: q.isCustom ? "段考・數學" : "數學", bg: "#D97706" },
      chinese: { txt: q.isCustom ? "段考・國語" : "國語", bg: "#DC2626" },
      boss:    { txt: "細心挑戰", bg: "#7C3AED" }
    };
    const bc = badgeColors[q.subject] || badgeColors.english;
    badge.textContent = bc.txt;
    badge.style.background = bc.bg;

    // 獨立語音通道「▶ 聽聽看」：手動點擊才播放，絕不自動念題！
    const listenBtn = document.getElementById("btn-quiz-listen");
    if (q.ttsText) {
      listenBtn.hidden = false;
      listenBtn.onclick = () => HeroAudio.speak(q.ttsText, q.ttsLang || "en-US");
    } else {
      listenBtn.hidden = true;
    }

    // 連答火焰徽章
    const streakBadge = document.getElementById("quiz-streak-badge");
    if (currentStreak >= 2 && !practiceMistake) {
      streakBadge.hidden = false;
      streakBadge.textContent = `🔥 連對 ${currentStreak} 題`;
    } else {
      streakBadge.hidden = true;
    }

    // 數學題提供手寫計算紙開關
    const scratchBtn = document.getElementById("btn-toggle-scratch");
    const scratchPanel = document.getElementById("scratchpad-panel");
    const layoutWrap = document.getElementById("quiz-layout-wrap");
    scratchPanel.hidden = true;
    layoutWrap.classList.remove("with-scratch");
    if (q.subject === "math") {
      scratchBtn.hidden = false;
      clearScratchpad();
    } else {
      scratchBtn.hidden = true;
    }

    const hintEl = document.getElementById("quiz-reward-hint");
    if (practiceMistake) {
      hintEl.textContent = "📖 錯題本複習挑戰";
    } else if (mode === "boss") {
      hintEl.textContent = `${monster.name} 細心度測試！看仔細再選！`;
    } else {
      hintEl.textContent = `打倒 ${monster.shortName}！答對拿 100% 獎勵`;
    }

    const promptEl = document.getElementById("quiz-prompt");
    promptEl.classList.toggle("kaiti-mode", Boolean(q.isKaitiPrompt));
    if (q.promptHtml) {
      promptEl.innerHTML = q.promptHtml;
    } else {
      promptEl.textContent = q.prompt;
    }

    // 視覺圖卡區
    const vBox = document.getElementById("quiz-visual-box");
    vBox.innerHTML = "";
    if (q.visualType === "vocabCard") {
      vBox.hidden = false;
      vBox.innerHTML = `
        <div class="vocab-illus-card">
          <div class="vocab-emoji">${q.visualEmoji}</div>
          <div class="vocab-zh-pill">${escapeHtml(q.visualLabel)}</div>
        </div>
      `;
    } else if (q.visualType === "emojiBadge") {
      vBox.hidden = false;
      vBox.innerHTML = `<div class="vocab-emoji" style="font-size:48px">${q.visualEmoji}</div>`;
    } else if (q.visualType === "kaitiChar") {
      vBox.hidden = false;
      vBox.innerHTML = `<div class="kaiti-red-box">${escapeHtml(q.visualMain)}</div>`;
    } else if (q.visualType === "mathFormula" || q.visualType === "letter") {
      vBox.hidden = false;
      vBox.innerHTML = `<div class="formula-card">${escapeHtml(q.visualMain)}</div>`;
    } else if (q.visualType === "bossTarget") {
      vBox.hidden = false;
      vBox.innerHTML = `<div class="boss-target-card">${escapeHtml(q.visualMain)}</div>`;
    } else {
      vBox.hidden = true;
    }

    const choicesGrid = document.getElementById("quiz-choices");
    choicesGrid.innerHTML = "";
    q.choices.forEach((choiceText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-choice-btn" + (q.subject === "chinese" ? " kaiti-choice" : "");
      btn.innerHTML = `<span class="choice-num">${idx + 1}</span><span>${escapeHtml(choiceText)}</span>`;
      btn.addEventListener("click", () => handleQuizAnswer(idx));
      choicesGrid.appendChild(btn);
    });

    openModal("modal-quiz");
  }

  function handleQuizAnswer(chosenIdx) {
    if (!activeQuizCtx) return;
    const { mode, monster, isFinalBlow, q, isPractice, practiceIndex } = activeQuizCtx;
    const isCorrect = chosenIdx === q.answerIdx;
    const h = getHero();

    closeModal("modal-quiz");

    if (isPractice) {
      if (isCorrect) {
        HeroAudio.playSfx("correct");
        showToast("🎉 太棒了！這題已經徹底學會囉！");
        if (practiceIndex >= 0 && h.mistakes[practiceIndex]) {
          h.mistakes.splice(practiceIndex, 1);
          persistAllSaves();
          renderMistakesModal();
        }
      } else {
        HeroAudio.playSfx("wrong");
        showWrongExplanationModal(q, q.choices[chosenIdx], () => {});
      }
      activeQuizCtx = null;
      return;
    }

    stageRewardsTemp.totalAsked++;

    if (isCorrect) {
      HeroAudio.playSfx("correct");
      HeroAudio.playSfx("coin");
      stageRewardsTemp.correctCount++;
      currentStreak++;
      addDailyProgress("streak5", currentStreak, true);

      if (mode === "monster") {
        // 答對獲得 100% 經驗值、金幣與素材掉落
        const expGain = Math.max(5, Math.round(currentStageInfo.expReward / 5));
        const goldGain = Math.max(6, Math.round(currentStageInfo.goldReward / 5));
        stageRewardsTemp.exp += expGain;
        stageRewardsTemp.gold += goldGain;
        h.gold += goldGain;
        const lvUp = gainExp(h, expGain);

        const matId = monster.mat;
        const matQty = Math.random() < 0.45 ? 2 : 1;
        h.mats[matId] = (h.mats[matId] || 0) + matQty;
        stageRewardsTemp.mats[matId] = (stageRewardsTemp.mats[matId] || 0) + matQty;

        if (Math.random() < 0.28) {
          h.mats.enhance_stone = (h.mats.enhance_stone || 0) + 1;
          stageRewardsTemp.mats.enhance_stone = (stageRewardsTemp.mats.enhance_stone || 0) + 1;
        }

        updateBattleLeftStats(h, lvUp);
        persistAllSaves();
        HeroEngine.resolveMonsterQuiz();
      } else {
        HeroEngine.resolveBossChallenge(true, isFinalBlow);
      }
      activeQuizCtx = null;
    } else {
      // 答錯（依 PRD 2.3）：連答歸零、獲得 20% 基礎安慰經驗值、收錄 FIFO 錯題本並展示白話詳解！
      HeroAudio.playSfx("wrong");
      currentStreak = 0;
      recordMistake(h, q, q.choices[chosenIdx]);

      if (mode === "monster") {
        const fullExp = Math.max(5, Math.round(currentStageInfo.expReward / 5));
        const consolationExp = Math.max(2, Math.round(fullExp * 0.2)); // 20% 基礎安慰經驗
        stageRewardsTemp.exp += consolationExp;
        const lvUp = gainExp(h, consolationExp);
        updateBattleLeftStats(h, lvUp);
      }
      persistAllSaves();

      showWrongExplanationModal(q, q.choices[chosenIdx], () => {
        if (mode === "monster") {
          HeroEngine.resolveMonsterQuiz();
        } else {
          HeroEngine.resolveBossChallenge(false, isFinalBlow);
        }
      });
      activeQuizCtx = null;
    }
  }

  function updateBattleLeftStats(h, lvUp) {
    document.getElementById("bh-gold").textContent = h.gold;
    const expNeed = GAME_DATA.getExpNeeded(h.level);
    const expPct = Math.min(100, Math.round((h.exp / expNeed) * 100));
    document.getElementById("bh-exp-fill").style.width = `${expPct}%`;
    document.getElementById("bh-exp-txt").textContent = `EXP ${expPct}%`;
    if (lvUp) {
      const st = calcHeroStats(h);
      document.getElementById("bh-lv").textContent = `Lv.${h.level} ${st.cls.name}`;
      showToast(`🎉 升級到 Lv.${h.level}！`);
    }
  }

  function recordMistake(hero, q, wrongAns) {
    const cleanQ = {
      subject: q.subject,
      prompt: q.prompt,
      visualType: q.visualType,
      visualEmoji: q.visualEmoji,
      visualLabel: q.visualLabel,
      visualMain: q.visualMain,
      ttsText: q.ttsText,
      ttsLang: q.ttsLang,
      choices: q.choices,
      answerIdx: q.answerIdx,
      explanation: q.explanation
    };
    hero.mistakes.unshift({
      time: Date.now(),
      wrongAns,
      rightAns: q.choices[q.answerIdx],
      questionObj: cleanQ
    });
    if (hero.mistakes.length > 10) {
      hero.mistakes.length = 10;
    }
  }

  function showWrongExplanationModal(q, yourAns, onDone) {
    const extraFormula = q.visualMain ? `（${q.visualMain}）` : "";
    document.getElementById("wrong-q-text").textContent = `${q.prompt} ${extraFormula}`;
    document.getElementById("wrong-your-ans").textContent = yourAns;
    document.getElementById("wrong-right-ans").textContent = q.choices[q.answerIdx];
    document.getElementById("wrong-exp-text").textContent = q.explanation || "多看一次正確答案，下次一定會答對！";

    const wListen = document.getElementById("btn-wrong-listen");
    if (q.ttsText) {
      wListen.hidden = false;
      wListen.onclick = () => HeroAudio.speak(q.ttsText, q.ttsLang || "en-US");
    } else {
      wListen.hidden = true;
    }

    document.getElementById("btn-wrong-continue").onclick = () => {
      HeroAudio.playSfx("click");
      closeModal("modal-wrong");
      if (onDone) onDone();
    };
    openModal("modal-wrong");
  }

  // ==================== 6. 關卡勝利結算 & BOSS S/A/B/C 評價寶箱 ====================
  function finishStageWin(stars, bossRank) {
    const h = getHero();
    if (!h || !currentStageInfo) return;
    HeroAudio.playSfx("stageClear");
    addDailyProgress("clear3", 1);

    const prevLv = h.level;
    const chest = bossRank ? (GAME_DATA.BOSS_CHESTS[bossRank] || GAME_DATA.BOSS_CHESTS.C) : null;
    const goldMult = chest ? chest.goldMult : 0.5;

    const clearBonusExp = Math.round(currentStageInfo.expReward * (currentStageInfo.isBoss ? 1.4 : 0.5));
    const clearBonusGold = Math.round(currentStageInfo.goldReward * goldMult);

    stageRewardsTemp.exp += clearBonusExp;
    stageRewardsTemp.gold += clearBonusGold;
    h.gold += clearBonusGold;
    gainExp(h, clearBonusExp);

    if (currentStageInfo.isBoss && chest) {
      const heartId = currentStageInfo.bossData.heart;
      h.mats[heartId] = (h.mats[heartId] || 0) + chest.heartQty;
      stageRewardsTemp.mats[heartId] = (stageRewardsTemp.mats[heartId] || 0) + chest.heartQty;

      h.mats.enhance_stone = (h.mats.enhance_stone || 0) + chest.stoneQty;
      stageRewardsTemp.mats.enhance_stone = (stageRewardsTemp.mats.enhance_stone || 0) + chest.stoneQty;
    } else {
      h.mats.enhance_stone = (h.mats.enhance_stone || 0) + 1;
      stageRewardsTemp.mats.enhance_stone = (stageRewardsTemp.mats.enhance_stone || 0) + 1;
    }

    const sIdx = currentStageInfo.stageIndex;
    if (sIdx > h.clearedStage) h.clearedStage = sIdx;
    h.stageStars[sIdx] = Math.max(h.stageStars[sIdx] || 0, stars);
    persistAllSaves();

    document.getElementById("result-title-badge").textContent =
      `${currentStageInfo.code} ${currentStageInfo.worldName} 通關！`;
    document.getElementById("result-stars").textContent = "★".repeat(stars) + "☆".repeat(3 - stars);

    const rankEl = document.getElementById("result-boss-rank");
    const chestEl = document.getElementById("result-chest-card");
    if (bossRank && chest) {
      rankEl.hidden = false;
      rankEl.textContent = `🏆 細心挑戰魔王評價：${bossRank}`;
      chestEl.hidden = false;
      chestEl.style.borderColor = chest.color;
      chestEl.style.color = chest.color;
      chestEl.textContent = `${chest.icon} 獲得【${chest.name}】！`;
    } else {
      rankEl.hidden = true;
      chestEl.hidden = true;
    }

    document.getElementById("result-lvup-banner").hidden = !(h.level > prevLv);

    const rList = document.getElementById("result-rewards-list");
    rList.innerHTML = `
      <span class="reward-chip">✨ 經驗值 +${stageRewardsTemp.exp}</span>
      <span class="reward-chip">🪙 金幣 +${stageRewardsTemp.gold}</span>
    `;
    Object.entries(stageRewardsTemp.mats).forEach(([matId, qty]) => {
      const mat = GAME_DATA.MATERIALS[matId];
      if (mat && qty > 0) {
        const chip = document.createElement("span");
        chip.className = "reward-chip";
        chip.textContent = `${mat.icon} ${mat.name} +${qty}`;
        rList.appendChild(chip);
      }
    });

    const nextBtn = document.getElementById("btn-res-next");
    nextBtn.hidden = sIdx >= 100;
    nextBtn.onclick = () => {
      HeroAudio.playSfx("click");
      closeModal("modal-result");
      enterStage(sIdx + 1);
    };

    openModal("modal-result");
  }

  // ==================== 7. 鍛造屋（7 階稀有度與保底強化） ====================
  function renderForgeModal() {
    const h = getHero();
    if (!h) return;
    const container = document.getElementById("forge-rows");
    container.innerHTML = "";

    const curW = GAME_DATA.RARITIES[h.weaponTier];
    const curA = GAME_DATA.RARITIES[h.armorTier];

    const wEnh = GAME_DATA.getEnhanceInfo(h.weaponLv, h.weaponPity, true, h.weaponTier);
    const curWAtk = GAME_DATA.getWeaponAtk(h.weaponTier, h.weaponLv);
    const nextWAtk = GAME_DATA.getWeaponAtk(h.weaponTier, h.weaponLv + 1);
    const canEnhW = h.gold >= wEnh.goldCost && (h.mats.enhance_stone || 0) >= wEnh.stoneCost;

    container.appendChild(
      buildForgeRow({
        barColor: curW.barColor,
        title: `強化武器：${curW.weapons[h.classId]} +${h.weaponLv} → +${wEnh.nextLv}`,
        stats: `攻擊 ${curWAtk} → ${nextWAtk}　成功率 ${wEnh.finalRate}%${wEnh.bonusRate > 0 ? `（含保底 +${wEnh.bonusRate}%）` : ""}`,
        matsHtml:
          matRequirementSpan("🪙 金幣", h.gold, wEnh.goldCost) +
          matRequirementSpan("💎 強化石", h.mats.enhance_stone || 0, wEnh.stoneCost),
        btnLabel: "強化",
        enabled: canEnhW,
        onClick: () => doEnhance(true)
      })
    );

    const aEnh = GAME_DATA.getEnhanceInfo(h.armorLv, h.armorPity, false, h.armorTier);
    const curAHp = GAME_DATA.getArmorHp(h.armorTier, h.armorLv);
    const nextAHp = GAME_DATA.getArmorHp(h.armorTier, h.armorLv + 1);
    const canEnhA = h.gold >= aEnh.goldCost && (h.mats.enhance_stone || 0) >= aEnh.stoneCost;

    container.appendChild(
      buildForgeRow({
        barColor: curA.barColor,
        title: `強化防具：${curA.armors[h.classId]} +${h.armorLv} → +${aEnh.nextLv}`,
        stats: `體力 +${curAHp} → +${nextAHp}　成功率 ${aEnh.finalRate}%${aEnh.bonusRate > 0 ? `（含保底 +${aEnh.bonusRate}%）` : ""}`,
        matsHtml:
          matRequirementSpan("🪙 金幣", h.gold, aEnh.goldCost) +
          matRequirementSpan("💎 強化石", h.mats.enhance_stone || 0, aEnh.stoneCost),
        btnLabel: "強化",
        enabled: canEnhA,
        onClick: () => doEnhance(false)
      })
    );

    if (h.weaponTier < GAME_DATA.RARITIES.length - 1) {
      const nextR = GAME_DATA.RARITIES[h.weaponTier + 1];
      const rec = nextR.weaponRecipe;
      const newAtk = GAME_DATA.getWeaponAtk(h.weaponTier + 1, h.weaponLv);
      container.appendChild(
        buildForgeRow({
          barColor: nextR.barColor,
          title: `打造武器：${nextR.tag} ${nextR.weapons[h.classId]}`,
          stats: `攻擊 ${curWAtk} → ${newAtk}（保留強化等級 +${h.weaponLv}）`,
          matsHtml: renderRecipeSpans(h, rec),
          btnLabel: "打造",
          enabled: checkRecipeEnough(h, rec),
          onClick: () => doCraft(true)
        })
      );
    }

    if (h.armorTier < GAME_DATA.RARITIES.length - 1) {
      const nextR = GAME_DATA.RARITIES[h.armorTier + 1];
      const rec = nextR.armorRecipe;
      const newHp = GAME_DATA.getArmorHp(h.armorTier + 1, h.armorLv);
      container.appendChild(
        buildForgeRow({
          barColor: nextR.barColor,
          title: `打造防具：${nextR.tag} ${nextR.armors[h.classId]}`,
          stats: `體力 +${curAHp} → +${newHp}（保留強化等級 +${h.armorLv}）`,
          matsHtml: renderRecipeSpans(h, rec),
          btnLabel: "打造",
          enabled: checkRecipeEnough(h, rec),
          onClick: () => doCraft(false)
        })
      );
    }
  }

  function matRequirementSpan(label, have, need) {
    const cls = have >= need ? "mat-ok" : "mat-lack";
    return `<span class="${cls}">${label} ${have}/${need}</span>`;
  }

  function checkRecipeEnough(hero, rec) {
    if (hero.gold < rec.gold) return false;
    for (const [mId, need] of Object.entries(rec.mats)) {
      if ((hero.mats[mId] || 0) < need) return false;
    }
    return true;
  }

  function renderRecipeSpans(hero, rec) {
    let html = "";
    for (const [mId, need] of Object.entries(rec.mats)) {
      const mat = GAME_DATA.MATERIALS[mId];
      html += matRequirementSpan(`${mat.icon} ${mat.name}`, hero.mats[mId] || 0, need);
    }
    html += matRequirementSpan("🪙 金幣", hero.gold, rec.gold);
    return html;
  }

  function buildForgeRow({ barColor, title, stats, matsHtml, btnLabel, enabled, onClick }) {
    const row = document.createElement("div");
    row.className = "forge-row";
    row.style.borderLeftColor = barColor;
    row.innerHTML = `
      <div class="forge-row-info">
        <div class="forge-row-title">${escapeHtml(title)}</div>
        <div class="forge-row-stats">${escapeHtml(stats)}</div>
        <div class="forge-mats-wrap">${matsHtml}</div>
      </div>
      <button type="button" class="yellow-cta-btn" ${enabled ? "" : "disabled"}>${btnLabel}</button>
    `;
    if (enabled) row.querySelector("button").addEventListener("click", onClick);
    return row;
  }

  function doEnhance(isWeapon) {
    const h = getHero();
    if (!h) return;
    const info = isWeapon
      ? GAME_DATA.getEnhanceInfo(h.weaponLv, h.weaponPity, true, h.weaponTier)
      : GAME_DATA.getEnhanceInfo(h.armorLv, h.armorPity, false, h.armorTier);

    if (h.gold < info.goldCost || (h.mats.enhance_stone || 0) < info.stoneCost) return;
    h.gold -= info.goldCost;
    h.mats.enhance_stone -= info.stoneCost;
    addDailyProgress("forge1", 1);

    if (Math.random() * 100 < info.finalRate) {
      if (isWeapon) { h.weaponLv++; h.weaponPity = 0; }
      else { h.armorLv++; h.armorPity = 0; }
      HeroAudio.playSfx("forgeSuccess");
      showToast(`✨ 強化成功！提升至 +${info.nextLv}！`);
    } else {
      if (isWeapon) h.weaponPity++;
      else h.armorPity++;
      HeroAudio.playSfx("forgeFail");
      showToast("🔨 強化未成功，下次成功率額外 +5%！");
    }

    persistAllSaves();
    refreshTownHud();
    renderForgeModal();
  }

  function doCraft(isWeapon) {
    const h = getHero();
    if (!h) return;
    const nextTier = isWeapon ? h.weaponTier + 1 : h.armorTier + 1;
    const nextR = GAME_DATA.RARITIES[nextTier];
    if (!nextR) return;
    const rec = isWeapon ? nextR.weaponRecipe : nextR.armorRecipe;
    if (!checkRecipeEnough(h, rec)) return;

    h.gold -= rec.gold;
    for (const [mId, need] of Object.entries(rec.mats)) h.mats[mId] -= need;
    if (isWeapon) h.weaponTier = nextTier;
    else h.armorTier = nextTier;

    addDailyProgress("forge1", 1);
    HeroAudio.playSfx("forgeSuccess");
    showToast(`🌟 打造成功！獲得 ${nextR.tag} 神兵防具！`);
    persistAllSaves();
    refreshTownHud();
    renderForgeModal();
  }

  // ==================== 8. 道具店、每日任務、角色設定、錯題本、家長自訂題庫 ====================
  function renderShopModal() {
    const h = getHero();
    if (!h) return;
    document.getElementById("shop-gold").textContent = h.gold;
    document.getElementById("shop-potions").textContent = h.potions;
    document.getElementById("shop-stones").textContent = h.mats.enhance_stone || 0;

    const grid = document.getElementById("shop-items-grid");
    grid.innerHTML = "";

    GAME_DATA.SHOP_ITEMS.forEach((item) => {
      if (item.unlockStage && h.clearedStage + 1 < item.unlockStage) return;
      const canBuy = h.gold >= item.cost;
      const card = document.createElement("div");
      card.className = "shop-card";
      card.innerHTML = `
        <div class="shop-card-top">
          <span class="shop-icon">${item.icon}</span>
          <strong>${escapeHtml(item.name)}</strong>
        </div>
        <p class="shop-desc">${escapeHtml(item.desc)}</p>
        <button type="button" class="yellow-cta-btn small-btn" ${canBuy ? "" : "disabled"}>🪙 ${item.cost} 購買</button>
      `;
      card.querySelector("button").addEventListener("click", () => {
        if (h.gold < item.cost) return;
        h.gold -= item.cost;
        if (item.type === "potion") h.potions += item.amount;
        else if (item.type === "mat") h.mats[item.matId] = (h.mats[item.matId] || 0) + item.amount;
        else if (item.type === "pack") {
          for (const [mId, q] of Object.entries(item.mats)) h.mats[mId] = (h.mats[mId] || 0) + q;
        }
        HeroAudio.playSfx("coin");
        showToast(`已購買 ${item.name}！`);
        persistAllSaves();
        refreshTownHud();
        renderShopModal();
      });
      grid.appendChild(card);
    });
  }

  function renderDailyModal() {
    const h = getHero();
    if (!h) return;
    ensureDailyQuests(h);
    const list = document.getElementById("daily-list");
    list.innerHTML = "";

    h.daily.tasks.forEach((t) => {
      const done = t.progress >= t.target;
      const row = document.createElement("div");
      row.className = "forge-row";
      row.style.borderLeftColor = t.claimed ? "#9CA3AF" : done ? "#22C55E" : "#3B82F6";
      row.innerHTML = `
        <div class="forge-row-info">
          <div class="forge-row-title">${escapeHtml(t.title)}（${t.progress} / ${t.target}）</div>
          <div class="forge-row-stats">獎勵：🪙 金幣 +${t.gold}　💎 強化石 +${t.stones}</div>
        </div>
        <button type="button" class="yellow-cta-btn" ${done && !t.claimed ? "" : "disabled"}>
          ${t.claimed ? "已領取" : done ? "領取獎勵" : "進行中"}
        </button>
      `;
      if (done && !t.claimed) {
        row.querySelector("button").addEventListener("click", () => {
          t.claimed = true;
          h.gold += t.gold;
          h.mats.enhance_stone = (h.mats.enhance_stone || 0) + t.stones;
          HeroAudio.playSfx("stageClear");
          showToast(`🎁 領取成功！獲得金幣 +${t.gold}、強化石 +${t.stones}`);
          persistAllSaves();
          refreshTownHud();
          renderDailyModal();
        });
      }
      list.appendChild(row);
    });
  }

  function renderBagModal() {
    const h = getHero();
    if (!h) return;
    const st = calcHeroStats(h);
    const wR = GAME_DATA.RARITIES[h.weaponTier];
    const aR = GAME_DATA.RARITIES[h.armorTier];

    HeroEngine.drawChibiAvatar(
      document.getElementById("bag-avatar-canvas"),
      h.classId,
      h.weaponTier,
      h.armorTier
    );

    document.getElementById("bag-hero-summary").innerHTML = `
      <div><strong>${escapeHtml(h.name)}</strong>（Lv.${h.level} ${st.cls.name}）</div>
      <div>❤️ 最大體力：${st.maxHp}　⚔️ 總攻擊力：${st.atk}</div>
      <div>🎯 爆擊率：${Math.round((st.cls.critRate || 0.15) * 100)}%　🛡️ 減傷：${Math.round((st.cls.dmgReduce || 0) * 100)}%</div>
      <div>🗡️ 武器：<span style="color:${wR.color}">${wR.tag}${wR.weapons[h.classId]} +${h.weaponLv}</span></div>
      <div>🛡️ 防具：<span style="color:${aR.color}">${aR.tag}${aR.armors[h.classId]} +${h.armorLv}</span></div>
      <div>⚡ 大招【${st.cls.ultName}】：${st.cls.ultDesc}</div>
    `;

    const sel = document.getElementById("bag-grade-select");
    sel.innerHTML = "";
    GAME_DATA.GRADES.forEach((g) => {
      const opt = document.createElement("option");
      opt.value = g.id;
      opt.textContent = g.name;
      if (g.id === h.grade) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.onchange = () => {
      h.grade = Number(sel.value);
      persistAllSaves();
      refreshTownHud();
      showToast(`已切換題庫為「${sel.options[sel.selectedIndex].text}」`);
    };

    const zySel = document.getElementById("bag-zhuyin-select");
    zySel.value = h.zhuyinMode || "auto";
    zySel.onchange = () => {
      h.zhuyinMode = zySel.value;
      persistAllSaves();
      showToast("已更新「注音顯示模式」設定！");
    };

    const mGrid = document.getElementById("bag-mats-grid");
    mGrid.innerHTML = "";
    Object.values(GAME_DATA.MATERIALS).forEach((m) => {
      const box = document.createElement("div");
      box.className = "mat-box";
      box.innerHTML = `<span>${m.icon} ${m.name}</span><strong>${h.mats[m.id] || 0}</strong>`;
      mGrid.appendChild(box);
    });
  }

  function renderCustomBankModal() {
    const info = QuestionBank.getCustomBankInfo();
    document.getElementById("chk-custom-priority").checked = info.priorityEnabled;
    document.getElementById("custom-bank-count").textContent = `目前已載入 ${info.count} 題`;

    const pList = document.getElementById("custom-preview-list");
    if (info.count === 0) {
      pList.innerHTML = `<div style="color:#78716C;padding:18px;text-align:center">尚未匯入自訂題目。<br>可在左側貼上學校當週英文單字表（如 <code>apple,蘋果</code>）或上傳 CSV／JSON 檔！</div>`;
    } else {
      pList.innerHTML = info.preview
        .map(
          (q, idx) =>
            `<div class="custom-prev-item">${idx + 1}. [${q.subject === "english" ? "英文" : q.subject === "math" ? "數學" : "國語"}] ${escapeHtml(q.prompt)} → <strong style="color:#15803D">${escapeHtml(q.options[q.answerIndex])}</strong></div>`
        )
        .join("");
    }
  }

  function renderMistakesModal() {
    const h = getHero();
    if (!h) return;
    const list = document.getElementById("mistakes-list");
    list.innerHTML = "";

    if (!h.mistakes.length) {
      list.innerHTML = `<div style="text-align:center;padding:28px;font-weight:800;color:#6B5340">🎉 目前沒有答錯的題目，繼續保持喔！</div>`;
      return;
    }

    h.mistakes.forEach((item, idx) => {
      const card = document.createElement("div");
      card.className = "mistake-card";
      card.innerHTML = `
        <div class="mistake-main">
          <div style="font-size:12px;font-weight:900;color:#7C5836">第 ${idx + 1} 題　❌ 當時誤選：${escapeHtml(item.wrongAns)}　✅ 正解：${escapeHtml(item.rightAns)}</div>
          <div class="mistake-q">${escapeHtml(item.questionObj.prompt)} ${item.questionObj.visualMain ? `（${escapeHtml(item.questionObj.visualMain)}）` : ""}</div>
          <div class="mistake-exp">💡 ${escapeHtml(item.questionObj.explanation || "")}</div>
        </div>
        <button type="button" class="yellow-cta-btn small-btn">再練一次</button>
      `;
      card.querySelector("button").addEventListener("click", () => {
        HeroAudio.playSfx("click");
        closeModal("modal-mistakes");
        openBattleQuizModal({
          mode: "monster",
          monster: null,
          practiceMistake: { questionObj: item.questionObj, idx }
        });
      });
      list.appendChild(card);
    });
  }

  // ==================== 9. 事件綁定、雙手觸控搖桿與計算紙 ====================
  function bindControls() {
    document.getElementById("btn-volume").textContent = HeroAudio.getVolumeLabel();
    document.getElementById("btn-pause-volume").textContent = HeroAudio.getVolumeLabel();

    const onCycleVol = () => {
      HeroAudio.unlock();
      const lbl = HeroAudio.cycleVolume();
      document.getElementById("btn-volume").textContent = lbl;
      document.getElementById("btn-pause-volume").textContent = lbl;
    };
    document.getElementById("btn-volume").addEventListener("click", onCycleVol);
    document.getElementById("btn-pause-volume").addEventListener("click", onCycleVol);

    // 家長題庫開啟入口（標題與背包皆可開啟）
    const openCustomFn = () => {
      HeroAudio.playSfx("click");
      closeModal("modal-bag");
      renderCustomBankModal();
      openModal("modal-custom-bank");
    };
    document.getElementById("btn-parent-bank").addEventListener("click", openCustomFn);
    document.getElementById("btn-bag-open-custom").addEventListener("click", openCustomFn);

    document.getElementById("chk-custom-priority").addEventListener("change", (e) => {
      QuestionBank.setCustomPriority(e.target.checked);
      showToast(e.target.checked ? "已開啟「家長段考題庫優先出題」！" : "已切回標準題庫出題");
    });

    document.getElementById("btn-import-paste").addEventListener("click", () => {
      const txt = document.getElementById("txt-custom-paste").value;
      const res = QuestionBank.importCustomText(txt);
      if (res.ok) {
        HeroAudio.playSfx("forgeSuccess");
        document.getElementById("txt-custom-paste").value = "";
        renderCustomBankModal();
      } else {
        HeroAudio.playSfx("wrong");
      }
      showToast(res.msg);
    });

    document.getElementById("input-custom-file").addEventListener("change", (ev) => {
      const f = ev.target.files && ev.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const res = QuestionBank.importCustomText(String(reader.result || ""));
        if (res.ok) HeroAudio.playSfx("forgeSuccess");
        renderCustomBankModal();
        showToast(res.msg);
        ev.target.value = "";
      };
      reader.readAsText(f, "utf-8");
    });

    document.getElementById("btn-download-template").addEventListener("click", () => {
      const csv = "\uFEFF" + QuestionBank.getSampleCsvTemplate();
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "知識勇者_家長段考題庫範本.csv";
      a.click();
      URL.revokeObjectURL(url);
      showToast("已下載 CSV 範本，可用 Excel 或 Numbers 編輯！");
    });

    document.getElementById("btn-clear-custom").addEventListener("click", () => {
      if (window.confirm("確定要清空目前已匯入的所有家長自訂題庫嗎？")) {
        QuestionBank.clearCustomBank();
        renderCustomBankModal();
        showToast("已清空自訂題庫");
      }
    });

    document.getElementById("btn-fullscreen").addEventListener("click", () => {
      HeroAudio.playSfx("click");
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {
          showToast("iPad Safari 請點右上角「分享 → 加入主畫面」即可永久全螢幕！");
        });
      } else if (document.exitFullscreen && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else {
        showToast("iPad Safari 點擊「分享 → 加入主畫面」即可享受無網址列全螢幕！");
      }
    });

    document.getElementById("btn-voice-guide").addEventListener("click", () => {
      HeroAudio.unlock();
      HeroAudio.playSfx("click");
      const st = HeroAudio.getVoiceStatus();
      document.getElementById("voice-status-box").innerHTML = st.supported
        ? `✅ 裝置語音引擎正常<br>・英文語音：${escapeHtml(st.enVoice)}<br>・中文語音：${escapeHtml(st.zhVoice)}`
        : "⚠️ 此瀏覽器目前不支援語音合成功能";
      openModal("modal-voice");
    });

    document.getElementById("btn-test-en").addEventListener("click", () => HeroAudio.speak("whale, apple, knowledge hero!", "en-US"));
    document.getElementById("btn-test-zh").addEventListener("click", () => HeroAudio.speak("知識勇者，一起出發冒險吧！", "zh-TW"));

    document.getElementById("btn-about").addEventListener("click", () => {
      HeroAudio.playSfx("click");
      openModal("modal-about");
    });

    document.getElementById("btn-export-saves").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(saves, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `知識勇者存檔備份_${todayStr()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("已匯出存檔備份檔！");
    });

    document.getElementById("input-import-saves").addEventListener("change", (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const arr = JSON.parse(String(reader.result));
          if (Array.isArray(arr) && arr.length === SLOT_COUNT) {
            saves = arr;
            persistAllSaves();
            renderSaveSlots();
            closeModal("modal-about");
            showToast("🎉 存檔還原成功！");
          } else {
            showToast("檔案格式不符喔！");
          }
        } catch (_) {
          showToast("讀取備份檔失敗！");
        }
      };
      reader.readAsText(file);
    });

    document.getElementById("btn-rand-name").addEventListener("click", () => {
      HeroAudio.playSfx("click");
      document.getElementById("input-hero-name").value =
        RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
    });

    document.getElementById("btn-confirm-create").addEventListener("click", () => {
      HeroAudio.playSfx("forgeSuccess");
      const name = document.getElementById("input-hero-name").value;
      const hero = createFreshHero({
        name,
        classId: createDraft.classId,
        grade: createDraft.grade,
        subject: createDraft.subject
      });
      saves[createDraft.slotIdx] = hero;
      activeSlot = createDraft.slotIdx;
      currentStreak = 0;
      selectedWorldTab = 1;
      persistAllSaves();
      closeModal("modal-create");
      switchScreen("screen-town");
    });

    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => {
        HeroAudio.playSfx("click");
        closeModal(btn.getAttribute("data-close"));
      });
    });

    document.querySelectorAll(".town-menu-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        HeroAudio.playSfx("click");
        const act = btn.getAttribute("data-action");
        if (act === "go-map") switchScreen("screen-map");
        else if (act === "open-daily") { renderDailyModal(); openModal("modal-daily"); }
        else if (act === "open-forge") { renderForgeModal(); openModal("modal-forge"); }
        else if (act === "open-shop") { renderShopModal(); openModal("modal-shop"); }
        else if (act === "open-bag") { renderBagModal(); openModal("modal-bag"); }
        else if (act === "open-mistakes") { renderMistakesModal(); openModal("modal-mistakes"); }
        else if (act === "back-title") { persistAllSaves(); activeSlot = -1; switchScreen("screen-title"); }
      });
    });

    document.getElementById("btn-map-back").addEventListener("click", () => {
      HeroAudio.playSfx("click");
      switchScreen("screen-town");
    });

    document.getElementById("btn-res-town").addEventListener("click", () => {
      HeroAudio.playSfx("click");
      closeModal("modal-result");
      switchScreen("screen-town");
    });

    document.getElementById("btn-res-map").addEventListener("click", () => {
      HeroAudio.playSfx("click");
      closeModal("modal-result");
      switchScreen("screen-map");
    });

    document.getElementById("btn-battle-pause").addEventListener("click", () => {
      HeroAudio.playSfx("click");
      HeroEngine.setPaused(true);
      openModal("modal-pause");
    });
    document.getElementById("btn-pause-resume").addEventListener("click", () => {
      HeroAudio.playSfx("click");
      closeModal("modal-pause");
      HeroEngine.setPaused(false);
    });
    document.getElementById("btn-pause-retreat").addEventListener("click", () => {
      HeroAudio.playSfx("click");
      closeModal("modal-pause");
      persistAllSaves();
      switchScreen("screen-town");
    });

    // 監聽 visibilitychange 切換 App 自動暫停戰鬥
    document.addEventListener("visibilitychange", () => {
      const hidden = document.hidden;
      HeroAudio.setVisibilityPaused(hidden);
      if (hidden && HeroEngine.isBattleRunning()) {
        HeroEngine.setPaused(true);
        openModal("modal-pause");
      }
    });
    window.addEventListener("blur", () => {
      if (HeroEngine.isBattleRunning()) {
        HeroEngine.setPaused(true);
        openModal("modal-pause");
      }
    });

    // 多點觸控虛擬搖桿
    const joyZone = document.getElementById("joystick-zone");
    const joyStick = document.getElementById("joystick-stick");
    let joyPointerId = null;

    function updateJoystick(clientX, clientY) {
      const rect = joyZone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = 42;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      joyStick.style.transform = `translate(${dx}px, ${dy}px)`;
      HeroEngine.setInput("joyX", Math.max(-1, Math.min(1, dx / 30)));
    }

    function resetJoystick() {
      joyPointerId = null;
      joyStick.style.transform = "translate(0px, 0px)";
      HeroEngine.setInput("joyX", 0);
    }

    joyZone.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      joyPointerId = e.pointerId;
      joyZone.setPointerCapture(e.pointerId);
      updateJoystick(e.clientX, e.clientY);
    });
    joyZone.addEventListener("pointermove", (e) => {
      if (e.pointerId !== joyPointerId) return;
      updateJoystick(e.clientX, e.clientY);
    });
    joyZone.addEventListener("pointerup", (e) => { if (e.pointerId === joyPointerId) resetJoystick(); });
    joyZone.addEventListener("pointercancel", (e) => { if (e.pointerId === joyPointerId) resetJoystick(); });

    // 右下戰鬥按鈕群（支援壓住連擊）
    let holdAtkTimer = null;
    const atkBtn = document.getElementById("btn-act-attack");
    const stopHoldAtk = () => {
      if (holdAtkTimer) { clearInterval(holdAtkTimer); holdAtkTimer = null; }
    };
    atkBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      HeroEngine.triggerAttack();
      stopHoldAtk();
      holdAtkTimer = setInterval(() => HeroEngine.triggerAttack(), 180);
    });
    atkBtn.addEventListener("pointerup", stopHoldAtk);
    atkBtn.addEventListener("pointercancel", stopHoldAtk);
    atkBtn.addEventListener("pointerleave", stopHoldAtk);

    document.getElementById("btn-act-jump").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      HeroEngine.triggerJump();
    });

    document.getElementById("btn-act-ult").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (!HeroEngine.triggerUltimate()) {
        showToast("打擊怪物或答對題目集滿 100% 即可施放大招！");
      }
    });

    document.getElementById("btn-act-potion").addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const h = getHero();
      if (!h) return;
      if (h.potions <= 0) {
        showToast("紅藥水用完了！回城鎮道具店可以補充喔！");
        return;
      }
      if (HeroEngine.usePotionInBattle()) {
        h.potions--;
        document.getElementById("bh-potions").textContent = h.potions;
        document.getElementById("act-potion-count").textContent = `×${h.potions}`;
        persistAllSaves();
      } else {
        showToast("目前體力已經是滿的囉！");
      }
    });

    window.addEventListener("keydown", (e) => {
      if (!HeroEngine.isBattleRunning()) return;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") HeroEngine.setInput("left", true);
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") HeroEngine.setInput("right", true);
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W" || e.key === " ") HeroEngine.triggerJump();
      if (e.key === "j" || e.key === "J" || e.key === "z" || e.key === "Z") HeroEngine.triggerAttack();
      if (e.key === "k" || e.key === "K" || e.key === "x" || e.key === "X") HeroEngine.triggerUltimate();
      if (e.key === "h" || e.key === "H" || e.key === "c" || e.key === "C") {
        document.getElementById("btn-act-potion").dispatchEvent(new PointerEvent("pointerdown"));
      }
    });
    window.addEventListener("keyup", (e) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") HeroEngine.setInput("left", false);
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") HeroEngine.setInput("right", false);
    });

    initScratchpad();
  }

  function initScratchpad() {
    const toggleBtn = document.getElementById("btn-toggle-scratch");
    const panel = document.getElementById("scratchpad-panel");
    const wrap = document.getElementById("quiz-layout-wrap");
    const canvas = document.getElementById("scratch-canvas");
    const clearBtn = document.getElementById("btn-scratch-clear");

    toggleBtn.addEventListener("click", () => {
      HeroAudio.playSfx("click");
      const show = panel.hidden;
      panel.hidden = !show;
      wrap.classList.toggle("with-scratch", show);
      if (show) resizeScratchCanvas();
    });

    clearBtn.addEventListener("click", () => {
      HeroAudio.playSfx("click");
      clearScratchpad();
    });

    let drawing = false;
    let drawPid = null;

    function getPt(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      resizeScratchCanvas(true);
      drawing = true;
      drawPid = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
      const ctx = canvas.getContext("2d");
      const p = getPt(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!drawing || e.pointerId !== drawPid) return;
      const ctx = canvas.getContext("2d");
      const p = getPt(e);
      ctx.lineWidth = 2.8;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#1E3A8A";
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    });

    const endDraw = (e) => {
      if (e.pointerId === drawPid) { drawing = false; drawPid = null; }
    };
    canvas.addEventListener("pointerup", endDraw);
    canvas.addEventListener("pointercancel", endDraw);
  }

  function resizeScratchCanvas(preserve = false) {
    const canvas = document.getElementById("scratch-canvas");
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(240, canvas.clientWidth || 280);
    const h = Math.max(220, canvas.clientHeight || 260);
    if (preserve && canvas.width === Math.floor(w * dpr) && canvas.height === Math.floor(h * dpr)) return;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function clearScratchpad() {
    const canvas = document.getElementById("scratch-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function init() {
    loadAllSaves();
    bindControls();
    renderSaveSlots();

    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  return { init };
})();

window.addEventListener("DOMContentLoaded", () => {
  KnowledgeHeroApp.init();
});
