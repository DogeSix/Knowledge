// ============================================================================
// questions.js — 雙引擎題庫調度核心 + 課本直排注音轉換 + 家長自訂段考題庫 (JSON / CSV / 快速單字)
// 串接：
//   1. 家長自訂段考題庫 (ParentCustomBank：支援優先出題、CSV/JSON 匯入、單字對照秒轉選擇題)
//   2. 動態演算法引擎 (MathGenerator & BossGenerator)
//   3. 標準 Schema 靜態 JSON 題庫 (/data/questions/english.json, chinese.json, math_word.json)
// ============================================================================

const QuestionBank = (() => {
  const CUSTOM_STORAGE_KEY = "kh_parent_custom_bank_v1";

  // 擴充版台灣國小課本常用國字注音字典（供「一年級注音顯示模式」右側直排注音標示使用）
  const CHAR_ZHUYIN = {
    "這": "ㄓㄜˋ", "個": "ㄍㄜ˙", "動": "ㄉㄨㄥˋ", "物": "ㄨˋ", "的": "ㄉㄜ˙",
    "英": "ㄧㄥ", "文": "ㄨㄣˊ", "是": "ㄕˋ", "什": "ㄕㄣˊ", "麼": "ㄇㄜ˙",
    "水": "ㄕㄨㄟˇ", "果": "ㄍㄨㄛˇ", "生": "ㄕㄥ", "活": "ㄏㄨㄛˊ", "用": "ㄩㄥˋ",
    "品": "ㄆㄧㄣˇ", "交": "ㄐㄧㄠ", "通": "ㄊㄨㄥ", "工": "ㄍㄨㄥ", "具": "ㄐㄩˋ",
    "自": "ㄗˋ", "然": "ㄖㄢˊ", "大": "ㄉㄚˋ", "寫": "ㄒㄧㄝˇ", "小": "ㄒㄧㄠˇ",
    "字": "ㄗˋ", "母": "ㄇㄨˇ", "哪": "ㄋㄚˇ", "一": "ㄧˊ", "先": "ㄒㄧㄢ",
    "按": "ㄢˋ", "聽": "ㄊㄧㄥ", "看": "ㄎㄢˋ", "選": "ㄒㄩㄢˇ", "出": "ㄔㄨ",
    "正": "ㄓㄥˋ", "確": "ㄑㄩㄝˋ", "單": "ㄉㄢ", "少": "ㄕㄠˇ", "了": "ㄌㄜ˙",
    "算": "ㄙㄨㄢˋ", "答": "ㄉㄚˊ", "案": "ㄢˋ", "多": "ㄉㄨㄛ", "合": "ㄏㄜˊ",
    "起": "ㄑㄧˇ", "來": "ㄌㄞˊ", "十": "ㄕˊ", "和": "ㄏㄢˋ", "比": "ㄅㄧˇ",
    "較": "ㄐㄧㄠˋ", "鐘": "ㄓㄨㄥ", "面": "ㄇㄧㄢˋ", "上": "ㄕㄤˋ", "幾": "ㄐㄧˇ",
    "點": "ㄉㄧㄢˇ", "分": "ㄈㄣ", "針": "ㄓㄣ", "指": "ㄓˇ", "著": "ㄓㄜ˙",
    "時": "ㄕˊ", "有": "ㄧㄡˇ", "顆": "ㄎㄜ", "吃": "ㄔ", "掉": "ㄉㄧㄠˋ",
    "還": "ㄏㄞˊ", "剩": "ㄕㄥˋ", "下": "ㄒㄧㄚˋ", "買": "ㄇㄞˇ", "再": "ㄗㄞˋ",
    "共": "ㄍㄨㄥˋ", "注": "ㄓㄨˋ", "音": "ㄧㄣ", "國": "ㄍㄨㄛˊ", "空": "ㄎㄨㄥ",
    "格": "ㄍㄜˊ", "裡": "ㄌㄧˇ", "要": "ㄧㄠˋ", "填": "ㄊㄧㄢˊ", "入": "ㄖㄨˋ",
    "隻": "ㄓ", "朵": "ㄉㄨㄛˇ", "本": "ㄅㄣˇ", "把": "ㄅㄚˇ", "張": "ㄓㄤ",
    "台": "ㄊㄞˊ", "杯": "ㄅㄟ", "雙": "ㄕㄨㄤ", "件": "ㄐㄧㄢˋ", "條": "ㄊㄧㄠˊ",
    "蘋": "ㄆㄧㄥˊ", "糖": "ㄊㄤˊ", "鉛": "ㄑㄧㄢ", "筆": "ㄅㄧˇ", "明": "ㄇㄧㄥˊ",
    "元": "ㄩㄢˊ", "書": "ㄕㄨ", "鳥": "ㄋㄧㄠˇ", "花": "ㄏㄨㄚ", "狗": "ㄍㄡˇ",
    "貓": "ㄇㄠ", "魚": "ㄩˊ", "人": "ㄖㄣˊ", "手": "ㄕㄡˇ", "木": "ㄇㄨˋ",
    "山": "ㄕㄢ", "日": "ㄖˋ", "月": "ㄩㄝˋ", "火": "ㄏㄨㄛˇ", "土": "ㄊㄨˇ",
    "田": "ㄊㄧㄢˊ", "石": "ㄕˊ", "竹": "ㄓㄨˊ", "雨": "ㄩˇ", "風": "ㄈㄥ",
    "雲": "ㄩㄣˊ", "天": "ㄊㄧㄢ", "海": "ㄏㄞˇ", "草": "ㄘㄠˇ", "樹": "ㄕㄨˋ",
    "春": "ㄔㄨㄣ", "夏": "ㄒㄧㄚˋ", "秋": "ㄑㄧㄡ", "冬": "ㄉㄨㄥ", "早": "ㄗㄠˇ",
    "晚": "ㄨㄢˇ", "左": "ㄗㄨㄛˇ", "右": "ㄧㄡˋ", "前": "ㄑㄧㄢˊ", "後": "ㄏㄡˋ",
    "高": "ㄍㄠ", "低": "ㄉㄧ", "長": "ㄔㄤˊ", "短": "ㄉㄨㄢˇ", "紅": "ㄏㄨㄥˊ",
    "黃": "ㄏㄨㄤˊ", "藍": "ㄌㄢˊ", "綠": "ㄌㄩˋ", "白": "ㄅㄞˊ", "黑": "ㄏㄟ",
    "色": "ㄙㄜˋ", "請": "ㄑㄧㄥˇ", "找": "ㄓㄠˇ", "中": "ㄓㄨㄥ", "數": "ㄕㄨˋ",
    "列": "ㄌㄧㄝˋ", "對": "ㄉㄨㄟˋ", "應": "ㄧㄥˋ", "減": "ㄐㄧㄢˇ", "法": "ㄈㄚˇ",
    "加": "ㄐㄧㄚ", "該": "ㄍㄞ", "數": "ㄕㄨˋ", "字": "ㄗˋ", "發": "ㄈㄚ",
    "缺": "ㄑㄩㄝ", "括": "ㄎㄨㄛ", "號": "ㄏㄠˋ", "量": "ㄌㄧㄤˋ", "詞": "ㄘˊ",
    "可": "ㄎㄜˇ", "愛": "ㄞˋ", "好": "ㄏㄠˇ", "故": "ㄍㄨˋ", "事": "ㄕˋ",
    "美": "ㄇㄟˇ", "麗": "ㄌㄧˋ", "香": "ㄒㄧㄤ", "甜": "ㄊㄧㄢˊ", "相": "ㄒㄧㄤ",
    "反": "ㄈㄢˇ", "原": "ㄩㄢˊ", "又": "ㄧㄡˋ", "飛": "ㄈㄟ", "現": "ㄒㄧㄢˋ",
    "在": "ㄗㄞˋ", "盤": "ㄆㄢˊ", "子": "ㄗ˙", "草": "ㄘㄠˇ", "莓": "ㄇㄟˊ",
    "妹": "ㄇㄟˋ", "食": "ㄕˊ", "中": "ㄓㄨㄥ", "間": "ㄐㄧㄢ", "思": "ㄙ",
    "意": "ㄧˋ", "拼": "ㄆㄧㄣ", "怎": "ㄗㄣˇ", "讀": "ㄉㄨˊ"
  };

  let staticPools = {
    english: (typeof STATIC_QUESTION_BANKS !== "undefined" && STATIC_QUESTION_BANKS.english) ? STATIC_QUESTION_BANKS.english.slice() : [],
    chinese: (typeof STATIC_QUESTION_BANKS !== "undefined" && STATIC_QUESTION_BANKS.chinese) ? STATIC_QUESTION_BANKS.chinese.slice() : [],
    math_word: (typeof STATIC_QUESTION_BANKS !== "undefined" && STATIC_QUESTION_BANKS.math_word) ? STATIC_QUESTION_BANKS.math_word.slice() : []
  };

  // 若透過 HTTP/HTTPS 執行，優先非同步載入最新 /data/questions/*.json
  if (typeof window !== "undefined" && window.location && window.location.protocol.startsWith("http")) {
    ["english", "chinese", "math_word"].forEach((name) => {
      fetch(`./data/questions/${name}.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((arr) => {
          if (Array.isArray(arr) && arr.length > 0) {
            staticPools[name] = arr;
          }
        })
        .catch(() => {});
    });
  }

  // 家長自訂題庫狀態
  let customBankState = {
    priorityEnabled: true,
    questions: []
  };
  let customCursor = 0;

  function loadCustomBank() {
    try {
      const raw = localStorage.getItem(CUSTOM_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.questions)) {
          customBankState.priorityEnabled = parsed.priorityEnabled !== false;
          customBankState.questions = parsed.questions;
        }
      }
    } catch (_) {}
  }
  loadCustomBank();

  function saveCustomBank() {
    try {
      localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(customBankState));
    } catch (_) {}
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function splitZhuyin(zy) {
    if (!zy) return null;
    const last = zy[zy.length - 1];
    if (last === "ˊ" || last === "ˇ" || last === "ˋ") {
      return { symbols: zy.slice(0, -1), tone: last, isLight: false };
    }
    if (last === "˙") {
      return { symbols: zy.slice(0, -1), tone: "˙", isLight: true };
    }
    return { symbols: zy, tone: "", isLight: false };
  }

  function toGrade1ZhuyinHtml(text) {
    let html = "";
    for (const ch of String(text || "")) {
      const zy = CHAR_ZHUYIN[ch];
      if (zy) {
        const sp = splitZhuyin(zy);
        const symSpans = Array.from(sp.symbols)
          .map((s) => `<span>${s}</span>`)
          .join("");
        const lightHtml = sp.isLight ? `<span class="zy-light">˙</span>` : "";
        const sideToneHtml = !sp.isLight && sp.tone ? `<span class="zy-tone">${sp.tone}</span>` : "";
        html += `<span class="zy-box"><span class="zy-han">${ch}</span><span class="zy-right">${lightHtml}<span class="zy-col">${symSpans}</span>${sideToneHtml}</span></span>`;
      } else {
        const safe = ch === "<" ? "&lt;" : ch === ">" ? "&gt;" : ch;
        html += `<span class="zy-plain">${safe}</span>`;
      }
    }
    return html;
  }

  // 將標準 Schema 物件轉換為前端答題視窗統一格式（並動態重洗 4 選項位置，防止死背選項編號！）
  function normalizeSchemaItem(rawItem, useZhuyinMode = false) {
    const correctVal = String(rawItem.options[rawItem.answerIndex]);
    const shuffledOpts = shuffle(rawItem.options.map(String));
    const newAnsIdx = shuffledOpts.indexOf(correctVal);

    const subj = rawItem.subject || "english";
    let visualType = "";
    let visualMain = "";
    let visualEmoji = "";
    let visualLabel = "";

    if (subj === "boss") {
      visualType = "bossTarget";
      visualMain = rawItem.formulaText || "";
    } else if (rawItem.kaitiChar) {
      visualType = "kaitiChar";
      visualMain = rawItem.kaitiChar;
    } else if (rawItem.vocabLabel && rawItem.imageOrEmoji) {
      visualType = "vocabCard";
      visualEmoji = rawItem.imageOrEmoji;
      visualLabel = rawItem.vocabLabel;
    } else if (rawItem.formulaText) {
      visualType = subj === "english" ? "letter" : "mathFormula";
      visualMain = rawItem.formulaText;
    } else if (rawItem.imageOrEmoji && subj !== "english") {
      visualType = "emojiBadge";
      visualEmoji = rawItem.imageOrEmoji;
    }

    let ttsText = rawItem.ttsText || "";
    let ttsLang = subj === "english" ? "en-US" : "zh-TW";
    // 若開啟「一年級注音顯示模式」，自動補上中文題幹語音（手動按「聽聽看」才念）
    if (useZhuyinMode && !ttsText && subj !== "boss") {
      ttsText = rawItem.prompt.replace(/（\s*）/g, "什麼");
      ttsLang = "zh-TW";
    }

    return {
      id: rawItem.id || `q_${Date.now()}`,
      subject: subj,
      grade: rawItem.grade || 1,
      difficulty: rawItem.difficulty || 1,
      isCustom: Boolean(rawItem.isCustom),
      prompt: rawItem.prompt,
      promptHtml: useZhuyinMode && subj !== "boss" ? toGrade1ZhuyinHtml(rawItem.prompt) : "",
      isKaitiPrompt: subj === "chinese" && !useZhuyinMode,
      visualType,
      visualMain,
      visualEmoji,
      visualLabel,
      ttsText,
      ttsLang,
      choices: shuffledOpts,
      answerIdx: newAnsIdx >= 0 ? newAnsIdx : 0,
      explanation: rawItem.explanation || `正確答案是「${correctVal}」。`
    };
  }

  let mixedCounter = 0;

  function generate(subjectId, grade = 1, subTier = 1, zhuyinPref = "auto") {
    const useZhuyin =
      zhuyinPref === "on" || (zhuyinPref === "auto" && Number(grade) === 1);

    // 1. BOSS 細心度挑戰：100% 由 BossGenerator 動態生成
    if (subjectId === "boss") {
      const bossRaw = BossGenerator.generate(grade, subTier);
      return normalizeSchemaItem(bossRaw, false);
    }

    // 2. 若家長已開啟「段考自訂題庫優先出題」且有對應科目題目，優先抽選（70% 機率或輪詢）
    if (customBankState.priorityEnabled && customBankState.questions.length > 0) {
      const matchingCustom = customBankState.questions.filter(
        (q) => subjectId === "mixed" || q.subject === subjectId
      );
      if (matchingCustom.length > 0 && Math.random() < 0.75) {
        const picked = matchingCustom[customCursor % matchingCustom.length];
        customCursor++;
        return normalizeSchemaItem({ ...picked, isCustom: true }, useZhuyin);
      }
    }

    // 3. 一般學科輪流或單科抽選
    let actualSub = subjectId;
    if (subjectId === "mixed") {
      const order = ["english", "math", "chinese"];
      actualSub = order[mixedCounter % 3];
      mixedCounter++;
    }

    // 數學：動態算式生成器 (78%) + 生活情境應用題 JSON (22%)
    if (actualSub === "math") {
      const wordPool = staticPools.math_word.filter((q) => q.grade === Number(grade));
      if (wordPool.length > 0 && Math.random() < 0.22) {
        return normalizeSchemaItem(pick(wordPool), useZhuyin);
      }
      const dynMath = MathGenerator.generate(Number(grade), subTier);
      return normalizeSchemaItem(dynMath, useZhuyin);
    }

    // 英文與國語：從對應年級靜態 JSON 題庫抽選
    const pool = (staticPools[actualSub] || []).filter((q) => q.grade === Number(grade));
    const fallbackPool = staticPools[actualSub] || [];
    const chosen = pool.length > 0 ? pick(pool) : pick(fallbackPool);
    return normalizeSchemaItem(chosen, useZhuyin);
  }

  // ==================== 家長自訂題庫匯入器（支援 JSON / CSV / 快速單字對照） ====================
  function parseCsvLine(line) {
    const out = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  }

  function normalizeSubjName(raw) {
    const s = String(raw || "").trim().toLowerCase();
    if (s === "math" || s.includes("數")) return "math";
    if (s === "chinese" || s.includes("國") || s.includes("語")) return "chinese";
    return "english";
  }

  function importCustomText(rawText, mode = "auto") {
    const trimmed = String(rawText || "").trim();
    if (!trimmed) return { ok: false, count: 0, msg: "內容是空的喔！" };

    const imported = [];

    // 格式 1：JSON 陣列
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed);
        const list = Array.isArray(parsed) ? parsed : (parsed.questions || [parsed]);
        list.forEach((item, idx) => {
          if (item && item.prompt && Array.isArray(item.options) && item.options.length >= 2) {
            const opts = item.options.slice(0, 4).map(String);
            while (opts.length < 4) opts.push(`選項${opts.length + 1}`);
            imported.push({
              id: item.id || `custom_json_${Date.now()}_${idx}`,
              grade: Number(item.grade) || 1,
              subject: normalizeSubjName(item.subject),
              difficulty: Number(item.difficulty) || 2,
              prompt: String(item.prompt),
              ttsText: item.ttsText ? String(item.ttsText) : "",
              imageOrEmoji: item.imageOrEmoji ? String(item.imageOrEmoji) : "📝",
              options: opts,
              answerIndex: Math.max(0, Math.min(3, Number(item.answerIndex) || 0)),
              explanation: item.explanation ? String(item.explanation) : `正確答案為「${opts[Number(item.answerIndex) || 0]}」。`
            });
          }
        });
        if (imported.length > 0) {
          customBankState.questions = [...imported, ...customBankState.questions];
          saveCustomBank();
          return { ok: true, count: imported.length, msg: `成功匯入 ${imported.length} 題 JSON 自訂題目！` };
        }
      } catch (e) {
        return { ok: false, count: 0, msg: "JSON 語法格式錯誤，請檢查括號與逗號。" };
      }
    }

    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("#") && !l.startsWith("//"));

    // 檢查是否為「快速單字對照模式」（每行只有 2 欄：英文單字,中文意思）
    const twoColPairs = [];
    const multiColRows = [];
    for (const line of lines) {
      const cols = parseCsvLine(line);
      if (/^(科目|subject)/i.test(cols[0])) continue; // 略過標題列
      if (cols.length === 2 && cols[0] && cols[1]) {
        twoColPairs.push([cols[0], cols[1]]);
      } else if (cols.length >= 5) {
        multiColRows.push(cols);
      }
    }

    // 格式 2：CSV 完整題庫列 (科目,題目,正確答案,錯誤1,錯誤2,錯誤3[,解說,發音])
    multiColRows.forEach((cols, idx) => {
      const [subjRaw, prompt, rightAns, w1, w2, w3, exp, tts] = cols;
      const subj = normalizeSubjName(subjRaw);
      const opts = [rightAns, w1, w2, w3 || "以上皆非"];
      imported.push({
        id: `custom_csv_${Date.now()}_${idx}`,
        grade: 1,
        subject: subj,
        difficulty: 2,
        prompt,
        ttsText: tts || (subj === "english" ? rightAns : ""),
        imageOrEmoji: "📝",
        options: opts,
        answerIndex: 0,
        explanation: exp || `學校段考重點：正確答案是「${rightAns}」。`
      });
    });

    // 格式 3：家長超省時「單字,中文」清單自動合成四選一與聽力題！
    if (twoColPairs.length > 0) {
      const fallbackWords = ["apple", "library", "hospital", "umbrella", "dictionary", "mountain"];
      twoColPairs.forEach(([word, meaning], idx) => {
        const otherWords = twoColPairs
          .filter((_, j) => j !== idx)
          .map((p) => p[0]);
        const distractorPool = shuffle([...otherWords, ...fallbackWords].filter((w) => w !== word));
        const isEnglishWord = /^[a-zA-Z\s'-]+$/.test(word);
        imported.push({
          id: `custom_vocab_${Date.now()}_${idx}`,
          grade: 1,
          subject: isEnglishWord ? "english" : "chinese",
          difficulty: 2,
          prompt: isEnglishWord ? `【段考單字】「${meaning}」的英文是什麼？` : `【段考重點】「${meaning}」對應的詞語是？`,
          ttsText: isEnglishWord ? word : "",
          imageOrEmoji: "⭐",
          vocabLabel: meaning,
          options: [word, ...distractorPool.slice(0, 3)],
          answerIndex: 0,
          explanation: `段考重點複習：「${meaning}」就是「${word}」！`
        });
      });
    }

    if (imported.length === 0) {
      return {
        ok: false,
        count: 0,
        msg: "未識別到有效題目。每行請填「英文單字,中文意思」或「科目,題目,正確答案,錯誤1,錯誤2,錯誤3」。"
      };
    }

    customBankState.questions = [...imported, ...customBankState.questions];
    saveCustomBank();
    return { ok: true, count: imported.length, msg: `🎉 成功建立 ${imported.length} 道學校段考題目！` };
  }

  function getCustomBankInfo() {
    return {
      priorityEnabled: customBankState.priorityEnabled,
      count: customBankState.questions.length,
      preview: customBankState.questions.slice(0, 15)
    };
  }

  function setCustomPriority(flag) {
    customBankState.priorityEnabled = Boolean(flag);
    saveCustomBank();
  }

  function clearCustomBank() {
    customBankState.questions = [];
    customCursor = 0;
    saveCustomBank();
  }

  function getSampleCsvTemplate() {
    return [
      "科目,題目,正確答案,錯誤選項1,錯誤選項2,錯誤選項3,解說,發音文字",
      "英文,Where can we borrow books? (我們去哪裡借書？),library,hospital,supermarket,bakery,library 是圖書館！,library",
      "國語,成語「胸有成（  ）」空格應填入哪個字？,竹,木,花,石,比喻做事之前已有完整把握，寫作胸有成竹。,",
      "數學,段考複習：一打鉛筆 12 枝，買 5 打共幾枝？,60 枝,48 枝,50 枝,72 枝,12 × 5 = 60 枝。,"
    ].join("\n");
  }

  return {
    generate,
    toGrade1ZhuyinHtml,
    importCustomText,
    getCustomBankInfo,
    setCustomPriority,
    clearCustomBank,
    getSampleCsvTemplate
  };
})();
