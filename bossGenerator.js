// ============================================================================
// bossGenerator.js — BOSS 關「細心度挑戰」動態雙題型生成器
// 嚴格對應 PRD 2.4 規範：
//   (a) 找出一模一樣的字串（英數混合如 b8d6p9q、形近中文字詞如 晴睛請清情、幾何符號）
//   (b) 數列規律推理（等差、等比如 3, 6, 12, 24, (?)、遞增差數列、雙交錯數列）
// ============================================================================

const BossGenerator = (() => {
  let seqId = 1;

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function generate(grade = 1, difficulty = 1) {
    const d = Math.max(1, Math.min(5, difficulty || 1));
    const id = `dyn_boss_${seqId++}`;

    // 50% 題型 A：找出一模一樣的字串；50% 題型 B：數列規律推理
    if (Math.random() < 0.52) {
      const charPools = [
        ["b", "d", "p", "q", "6", "8", "9"],
        ["m", "n", "u", "w", "v", "r"],
        ["晴", "睛", "請", "清", "情"],
        ["辯", "辨", "辮", "瓣"],
        ["己", "已", "巳", "乙"],
        ["拆", "折", "析", "祈"],
        ["I", "l", "1", "7", "T"]
      ];
      // 低年級優先選字母數字或常見形近字
      const pool = grade <= 2 ? pick([charPools[0], charPools[1], charPools[2]]) : pick(charPools);
      const len = Math.min(9, 5 + Math.floor((grade + d) / 3));

      let target = "";
      for (let i = 0; i < len; i++) {
        target += pick(pool);
      }

      const distractors = new Set();
      let guard = 0;
      while (distractors.size < 3 && guard < 60) {
        guard++;
        const chars = target.split("");
        if (Math.random() < 0.55 && chars.length >= 4) {
          // 交換中間相鄰兩個不同字元（最容易因粗心看錯的陷阱！）
          const pos = randInt(1, chars.length - 2);
          if (chars[pos] !== chars[pos + 1]) {
            [chars[pos], chars[pos + 1]] = [chars[pos + 1], chars[pos]];
          } else {
            chars[pos] = pick(pool.filter((c) => c !== chars[pos]));
          }
        } else {
          // 替換單一字元為極相似干擾字
          const pos = randInt(0, chars.length - 1);
          chars[pos] = pick(pool.filter((c) => c !== chars[pos]));
        }
        const candidate = chars.join("");
        if (candidate !== target) distractors.add(candidate);
      }

      const options = shuffle([target, ...Array.from(distractors).slice(0, 3)]);
      return {
        id,
        grade,
        subject: "boss",
        difficulty: d,
        prompt: "【細心挑戰】請從下方 4 個選項中，找出與目標「一模一樣」的字串！",
        formulaText: target,
        ttsText: "",
        imageOrEmoji: "🔍",
        options,
        answerIndex: options.indexOf(target),
        explanation: `目標字串為「${target}」（共 ${len} 個字元），從左到右兩個字一組慢慢核對就不會被混淆囉！`
      };
    }

    // 題型 B：數列規律推理
    const maxRule = grade <= 2 ? 2 : grade <= 4 ? 4 : 5;
    const rule = randInt(1, maxRule);
    let seq = [];
    let ans = 0;
    let exp = "";

    if (rule === 1) {
      // 等差遞增
      const start = randInt(2, 15);
      const step = randInt(2, 5 + d);
      seq = [start, start + step, start + step * 2, start + step * 3];
      ans = start + step * 4;
      exp = `相鄰兩數每次都「+${step}」，因此下一項是 ${seq[3]} + ${step} = ${ans}。`;
    } else if (rule === 2) {
      // 等差遞減
      const step = randInt(2, 6);
      const start = step * 5 + randInt(3, 18);
      seq = [start, start - step, start - step * 2, start - step * 3];
      ans = start - step * 4;
      exp = `相鄰兩數每次都「-${step}」，因此下一項是 ${seq[3]} - ${step} = ${ans}。`;
    } else if (rule === 3) {
      // 等比倍增（例如 PRD 範例：3, 6, 12, 24, (?)）
      const start = randInt(2, 5);
      const ratio = pick([2, 3]);
      seq = [start, start * ratio, start * ratio ** 2, start * ratio ** 3];
      ans = start * ratio ** 4;
      exp = `每一項都是前一項「×${ratio}」，因此 ${seq[3]} × ${ratio} = ${ans}。`;
    } else if (rule === 4) {
      // 差遞增數列（+1, +2, +3, +4 ... 或 +2, +4, +6, +8 ...）
      const stepUnit = pick([1, 2]);
      let cur = randInt(1, 8);
      seq = [cur];
      for (let i = 1; i <= 4; i++) {
        cur += i * stepUnit;
        seq.push(cur);
      }
      ans = cur + 5 * stepUnit;
      exp = `相鄰兩數的差依序為 +${stepUnit}、+${2 * stepUnit}、+${3 * stepUnit}、+${4 * stepUnit}，下一次要「+${5 * stepUnit}」，故 ${cur} + ${5 * stepUnit} = ${ans}。`;
    } else {
      // 費氏型前後相加規律（例如 2, 3, 5, 8, 13, (?)）
      const a = randInt(1, 4);
      const b = randInt(2, 5);
      seq = [a, b, a + b, a + 2 * b, 2 * a + 3 * b];
      ans = seq[3] + seq[4];
      exp = `從第 3 項開始，每一數都等於「前兩數相加」：${seq[3]} + ${seq[4]} = ${ans}。`;
    }

    const candidates = [ans + 1, ans - 1, ans + 2, ans - 2, ans + 4];
    const uniq = [];
    for (const c of candidates) {
      if (c !== ans && !uniq.includes(c)) uniq.push(c);
    }
    const options = shuffle([String(ans), ...uniq.slice(0, 3).map(String)]);

    return {
      id,
      grade,
      subject: "boss",
      difficulty: d,
      prompt: "【細心挑戰】觀察下方數列的變化規律，「(?)」應該填入多少？",
      formulaText: `${seq.join(", ")}, (?)`,
      ttsText: "",
      imageOrEmoji: "🧠",
      options,
      answerIndex: options.indexOf(String(ans)),
      explanation: exp
    };
  }

  return { generate };
})();
