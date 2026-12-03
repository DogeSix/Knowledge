// ============================================================================
// mathGenerator.js — 動態演算法數學出題引擎（小一 ～ 國一，100% 即時公式演算與誘導選項）
// 輸出統一標準 Schema:
// { id, grade, subject: "math", difficulty, prompt, formulaText, ttsText, imageOrEmoji, options[4], answerIndex, explanation }
// ============================================================================

const MathGenerator = (() => {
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

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) [a, b] = [b, a % b];
    return a || 1;
  }

  function lcm(a, b) {
    return Math.abs(a * b) / gcd(a, b);
  }

  function packChoices(correct, candidates, suffix = "") {
    const correctStr = `${correct}${suffix}`;
    const uniq = [];
    for (const c of candidates) {
      const s = `${c}${suffix}`;
      if (s !== correctStr && !uniq.includes(s) && !String(c).includes("NaN")) {
        uniq.push(s);
      }
    }
    let delta = 1;
    while (uniq.length < 3) {
      const fallback = typeof correct === "number" ? `${correct + delta * (delta % 2 === 0 ? -1 : 1)}${suffix}` : `${correctStr} (${delta})`;
      if (fallback !== correctStr && !uniq.includes(fallback)) uniq.push(fallback);
      delta++;
    }
    const options = shuffle([correctStr, ...uniq.slice(0, 3)]);
    return {
      options,
      answerIndex: options.indexOf(correctStr)
    };
  }

  function generate(grade = 1, difficulty = 1) {
    const d = Math.max(1, Math.min(5, difficulty || 1));
    const id = `dyn_math_g${grade}_${seqId++}`;

    // -------------------- 國小一年級：20內加減、未知加數、十位個位、整點半點時鐘 --------------------
    if (grade === 1) {
      const kind = randInt(1, 5);
      if (kind === 1) {
        const a = randInt(3, 8 + d * 2);
        const b = randInt(2, 9);
        const ans = a + b;
        const { options, answerIndex } = packChoices(ans, [ans + 1, ans - 1, ans + 2, Math.max(1, ans - 2)]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: "算算看，答案是多少？",
          formulaText: `${a} + ${b} = ?`,
          ttsText: `算算看，答案是多少？ ${a} 加 ${b}`,
          imageOrEmoji: "",
          options, answerIndex,
          explanation: `從 ${a} 往上數 ${b}，可以得到 ${a} + ${b} = ${ans}。`
        };
      }
      if (kind === 2) {
        const a = randInt(10, 16 + d);
        const b = randInt(2, a - 2);
        const ans = a - b;
        const { options, answerIndex } = packChoices(ans, [ans + 1, Math.max(0, ans - 1), ans + 2, a + b]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: "算算看，減法答案是多少？",
          formulaText: `${a} - ${b} = ?`,
          ttsText: `算算看，減法答案是多少？ ${a} 減 ${b}`,
          imageOrEmoji: "",
          options, answerIndex,
          explanation: `${a} 拿走 ${b} 後剩下 ${ans}，也就是 ${a} - ${b} = ${ans}。`
        };
      }
      if (kind === 3) {
        const a = randInt(4, 9);
        const ans = randInt(3, 9);
        const sum = a + ans;
        const { options, answerIndex } = packChoices(ans, [sum + a, ans + 1, Math.max(1, ans - 1), ans + 2]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: "空格裡應該填入哪一個數字？",
          formulaText: `${a} + □ = ${sum}`,
          ttsText: `空格裡應該填入哪一個數字？ ${a} 加多少等於 ${sum}`,
          imageOrEmoji: "",
          options, answerIndex,
          explanation: `想一想 ${a} 再加多少會變成 ${sum}：${sum} - ${a} = ${ans}。`
        };
      }
      if (kind === 4) {
        const tens = randInt(1, 4);
        const ones = randInt(0, 9);
        const ans = tens * 10 + ones;
        const { options, answerIndex } = packChoices(ans, [
          ones > 0 ? ones * 10 + tens : tens + 10,
          ans + 10,
          Math.max(1, ans - 1),
          tens + ones
        ]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: `${tens} 個十和 ${ones} 個一合起來是多少？`,
          formulaText: "",
          ttsText: `${tens} 個十和 ${ones} 個一合起來是多少？`,
          imageOrEmoji: "🧮",
          options, answerIndex,
          explanation: `${tens} 個十是 ${tens * 10}，加上 ${ones} 個一，合起來就是 ${ans}。`
        };
      }
      const hr = randInt(1, 11);
      const isHalf = d >= 3 && Math.random() < 0.45;
      const ans = isHalf ? `${hr} 點半` : `${hr} 點鐘`;
      const { options, answerIndex } = packChoices(ans, [
        isHalf ? `${hr} 點鐘` : `${hr} 點半`,
        `${(hr % 12) + 1} 點鐘`,
        `12 點${isHalf ? "半" : "鐘"}`
      ]);
      const pText = isHalf
        ? `長針指著 6，短針在 ${hr} 和 ${hr + 1} 中間，是幾點？`
        : `長針指著 12，短針指著 ${hr}，鐘面上是幾點鐘？`;
      return {
        id, grade, subject: "math", difficulty: d,
        prompt: pText,
        formulaText: "",
        ttsText: pText,
        imageOrEmoji: "🕒",
        options, answerIndex,
        explanation: isHalf
          ? `長針指著 6 代表「半（30 分）」，短針走過 ${hr}，所以是「${hr} 點半」。`
          : `長針指著 12 代表整點，短針指著 ${hr}，所以是「${hr} 點鐘」。`
      };
    }

    // -------------------- 國小二年級：二位數進退位直式加減、九九乘法、公尺公分 --------------------
    if (grade === 2) {
      const kind = randInt(1, 4);
      if (kind === 1) {
        const a = randInt(2, 9);
        const b = randInt(2, 9);
        const ans = a * b;
        const { options, answerIndex } = packChoices(ans, [a * (b + 1), a * Math.max(1, b - 1), a + b, ans + 2]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: "九九乘法挑戰，答案是多少？",
          formulaText: `${a} × ${b} = ?`,
          ttsText: "",
          imageOrEmoji: "",
          options, answerIndex,
          explanation: `根據九九乘法：${a} × ${b} = ${ans}。`
        };
      }
      if (kind === 2) {
        const a = randInt(26, 68);
        const b = randInt(15, 39);
        const ans = a + b;
        const noCarryTrap = ans - 10; // 忘記進位的常見錯誤
        const { options, answerIndex } = packChoices(ans, [noCarryTrap, ans + 10, ans + 1, ans - 1]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: "二位數加法計算（注意個位滿 10 進位）：",
          formulaText: `${a} + ${b} = ?`,
          ttsText: "",
          imageOrEmoji: "",
          options, answerIndex,
          explanation: `個位 ${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)}，對齊位值相加得 ${a} + ${b} = ${ans}。`
        };
      }
      if (kind === 3) {
        const b = randInt(16, 48);
        const ans = randInt(18, 55);
        const a = b + ans;
        const borrowTrap = ans + 10; // 忘記退位常見錯誤
        const { options, answerIndex } = packChoices(ans, [borrowTrap, Math.max(1, ans - 10), ans + 2, ans - 2]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: "二位數減法計算（不夠減記得向十位借 10）：",
          formulaText: `${a} - ${b} = ?`,
          ttsText: "",
          imageOrEmoji: "",
          options, answerIndex,
          explanation: `列直式計算：${a} - ${b} = ${ans}（驗算：${ans} + ${b} = ${a}）。`
        };
      }
      const m = randInt(2, 8);
      const cm = randInt(2, 9);
      const ans = m * 100 + cm;
      const { options, answerIndex } = packChoices(ans, [m * 10 + cm, m * 100 + cm * 10, ans + 10], " 公分");
      return {
        id, grade, subject: "math", difficulty: d,
        prompt: `${m} 公尺 ${cm} 公分換算成公分是多少？`,
        formulaText: `${m} m ${cm} cm = ? cm`,
        ttsText: "",
        imageOrEmoji: "📏",
        options, answerIndex,
        explanation: `1 公尺 = 100 公分，${m} 公尺 = ${m * 100} 公分，加上 ${cm} 公分 = ${ans} 公分（十位記得補 0！）。`
      };
    }

    // -------------------- 國小三年級：三位數加減、二位乘一位、有餘數除法、同分母分數 --------------------
    if (grade === 3) {
      const kind = randInt(1, 4);
      if (kind === 1) {
        const a = randInt(24, 89);
        const b = randInt(3, 9);
        const ans = a * b;
        const { options, answerIndex } = packChoices(ans, [ans - 10, ans + 10, ans + b, (Math.floor(a / 10) * 10) * b + (a % 10)]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: "直式乘法計算（可點選上方「計算紙」手寫列式）：",
          formulaText: `${a} × ${b} = ?`,
          ttsText: "",
          imageOrEmoji: "",
          options, answerIndex,
          explanation: `十位 ${Math.floor(a / 10) * 10} × ${b} = ${Math.floor(a / 10) * 10 * b}，個位 ${a % 10} × ${b} = ${(a % 10) * b}，合計 ${ans}。`
        };
      }
      if (kind === 2) {
        const div = randInt(4, 9);
        const quo = randInt(6, 13);
        const rem = randInt(1, div - 1);
        const num = div * quo + rem;
        const ans = `${quo} 餘 ${rem}`;
        const rWrong = rem === 1 ? 2 : rem - 1;
        const { options, answerIndex } = packChoices(ans, [
          `${quo} 餘 ${rWrong}`,
          `${quo + 1} 餘 ${rem}`,
          `${quo - 1} 餘 ${div - 1}`
        ]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: "除法商與餘數計算：",
          formulaText: `${num} ÷ ${div} = ?`,
          ttsText: "",
          imageOrEmoji: "",
          options, answerIndex,
          explanation: `${div} × ${quo} = ${div * quo}，${num} - ${div * quo} = ${rem}（餘數必須比除數 ${div} 小），故為「${ans}」。`
        };
      }
      if (kind === 3) {
        const den = pick([6, 7, 8, 9, 10, 11, 12]);
        const isAdd = Math.random() < 0.6;
        if (isAdd) {
          const n1 = randInt(1, Math.floor(den / 2));
          const n2 = randInt(1, den - n1 - 1);
          const ans = `${n1 + n2}/${den}`;
          const { options, answerIndex } = packChoices(ans, [`${n1 + n2}/${den * 2}`, `${n1 + n2 + 1}/${den}`, `${Math.max(1, n1 + n2 - 1)}/${den}`]);
          return {
            id, grade, subject: "math", difficulty: d,
            prompt: "同分母分數加法：",
            formulaText: `${n1}/${den} + ${n2}/${den} = ?`,
            ttsText: "",
            imageOrEmoji: "",
            options, answerIndex,
            explanation: `分母相同都是 ${den}，分母保持不變、分子相加：${n1} + ${n2} = ${n1 + n2}，答案為 ${ans}。`
          };
        } else {
          const n1 = randInt(4, den - 1);
          const n2 = randInt(1, n1 - 1);
          const ans = `${n1 - n2}/${den}`;
          const { options, answerIndex } = packChoices(ans, [`${n1 - n2}/0`, `${n1 + n2}/${den}`, `${n1 - n2 + 1}/${den}`]);
          return {
            id, grade, subject: "math", difficulty: d,
            prompt: "同分母分數減法：",
            formulaText: `${n1}/${den} - ${n2}/${den} = ?`,
            ttsText: "",
            imageOrEmoji: "",
            options, answerIndex,
            explanation: `同分母相減，分母 ${den} 不變，分子 ${n1} - ${n2} = ${n1 - n2}，答案為 ${ans}。`
          };
        }
      }
      const a = randInt(245, 680);
      const b = randInt(168, 395);
      const ans = a + b;
      const { options, answerIndex } = packChoices(ans, [ans - 10, ans + 10, ans - 100]);
      return {
        id, grade, subject: "math", difficulty: d,
        prompt: "三位數直式加法：",
        formulaText: `${a} + ${b} = ?`,
        ttsText: "",
        imageOrEmoji: "",
        options, answerIndex,
        explanation: `個位、十位、百位依序對齊進位相加：${a} + ${b} = ${ans}。`
      };
    }

    // -------------------- 國小四年級：先乘除後加減與括號、二位除法、二位小數加減、面積 --------------------
    if (grade === 4) {
      const kind = randInt(1, 4);
      if (kind === 1) {
        const b = randInt(4, 9);
        const c = randInt(5, 9);
        const a = b * c + randInt(14, 52);
        const ans = a - b * c;
        const leftToRightTrap = (a - b) * c;
        const { options, answerIndex } = packChoices(ans, [leftToRightTrap, ans + b, ans + 10]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: "四則混合運算（記得「先乘除、後加減」）：",
          formulaText: `${a} - ${b} × ${c} = ?`,
          ttsText: "",
          imageOrEmoji: "",
          options, answerIndex,
          explanation: `先算乘法 ${b} × ${c} = ${b * c}，再算減法 ${a} - ${b * c} = ${ans}（若先算減法會誤算成 ${leftToRightTrap} 喔！）。`
        };
      }
      if (kind === 2) {
        const c = randInt(3, 8);
        const quo = randInt(7, 16);
        const sum = c * quo;
        const a = randInt(8, sum - 5);
        const b = sum - a;
        const { options, answerIndex } = packChoices(quo, [a + Math.floor(b / c), quo + 2, Math.max(1, quo - 2)]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: "含有括號的四則運算（括號內要先算）：",
          formulaText: `(${a} + ${b}) ÷ ${c} = ?`,
          ttsText: "",
          imageOrEmoji: "",
          options, answerIndex,
          explanation: `先算括號內 ${a} + ${b} = ${sum}，再除以 ${c}：${sum} ÷ ${c} = ${quo}。`
        };
      }
      if (kind === 3) {
        const aInt = randInt(15, 78); // e.g. 3.4 => 34/10
        const bInt = randInt(112, 489); // e.g. 2.35 => 235/100
        const aStr = (aInt / 10).toFixed(1);
        const bStr = (bInt / 100).toFixed(2);
        const sum = ((aInt * 10 + bInt) / 100).toFixed(2);
        const alignRightTrap = ((aInt + bInt) / 100).toFixed(2); // 沒對齊小數點的經典錯誤！
        const { options, answerIndex } = packChoices(sum, [
          alignRightTrap,
          ((aInt * 10 + bInt + 10) / 100).toFixed(2),
          ((aInt * 10 + bInt - 10) / 100).toFixed(2)
        ]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: "小數加法（務必對齊小數點）：",
          formulaText: `${aStr} + ${bStr} = ?`,
          ttsText: "",
          imageOrEmoji: "",
          options, answerIndex,
          explanation: `對齊小數點後相當於 ${(aInt / 10).toFixed(2)} + ${bStr} = ${sum}。`
        };
      }
      const div = randInt(12, 26);
      const quo = randInt(11, 24);
      const total = div * quo;
      const { options, answerIndex } = packChoices(quo, [quo + 1, quo - 1, quo + 10]);
      return {
        id, grade, subject: "math", difficulty: d,
        prompt: "二位數直式除法：",
        formulaText: `${total} ÷ ${div} = ?`,
        ttsText: "",
        imageOrEmoji: "",
        options, answerIndex,
        explanation: `${total} ÷ ${div} = ${quo}（驗算：${div} × ${quo} = ${total}）。`
      };
    }

    // -------------------- 國小五年級：異分母分數加減、最大公因數與最小公倍數、小數乘法 --------------------
    if (grade === 5) {
      const kind = randInt(1, 4);
      if (kind === 1) {
        const dens = [[2, 3], [3, 4], [2, 5], [3, 5], [4, 6], [3, 8], [2, 7]];
        const [d1, d2] = pick(dens);
        const n1 = randInt(1, d1 - 1);
        const n2 = randInt(1, d2 - 1);
        const rawNum = n1 * d2 + n2 * d1;
        const rawDen = d1 * d2;
        const g = gcd(rawNum, rawDen);
        const ans = `${rawNum / g}/${rawDen / g}`;
        const addDenomTrap = `${n1 + n2}/${d1 + d2}`;
        const { options, answerIndex } = packChoices(ans, [
          addDenomTrap,
          `${rawNum / g + 1}/${rawDen / g}`,
          `${Math.max(1, rawNum / g - 1)}/${rawDen / g}`
        ]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: "異分母分數加法（答案請化為最簡分數）：",
          formulaText: `${n1}/${d1} + ${n2}/${d2} = ?`,
          ttsText: "",
          imageOrEmoji: "",
          options, answerIndex,
          explanation: `先通分成同分母 ${lcm(d1, d2)} 再相加並約分，可得最簡分數 ${ans}（切記不能把分母直接相加變成 ${addDenomTrap}！）。`
        };
      }
      if (kind === 2) {
        const baseG = pick([4, 6, 8, 9, 12, 15]);
        const pairs = [[2, 3], [3, 5], [2, 5], [3, 4]];
        const [p1, p2] = pick(pairs);
        const a = baseG * p1;
        const b = baseG * p2;
        const askGcd = Math.random() < 0.55;
        const ans = askGcd ? gcd(a, b) : lcm(a, b);
        const { options, answerIndex } = packChoices(ans, [
          askGcd ? lcm(a, b) : gcd(a, b),
          askGcd ? Math.max(2, Math.floor(ans / 2)) : a * b,
          ans + baseG
        ]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: `請問 ${a} 和 ${b} 的「${askGcd ? "最大公因數" : "最小公倍數"}」是多少？`,
          formulaText: askGcd ? `(${a}, ${b}) = ?` : `[${a}, ${b}] = ?`,
          ttsText: "",
          imageOrEmoji: "",
          options, answerIndex,
          explanation: askGcd
            ? `利用短除法分解可得 ${a} 與 ${b} 的最大公因數為 ${ans}。`
            : `利用短除法可得 ${a} 與 ${b} 的最小公倍數為 ${ans}。`
        };
      }
      if (kind === 3) {
        const a = randInt(12, 48) / 10;
        const b = pick([0.5, 1.5, 2.5, 0.4, 1.2]);
        const ans = Number((a * b).toFixed(2));
        const shiftTrap = Number((ans * 10).toFixed(2));
        const { options, answerIndex } = packChoices(ans, [
          shiftTrap,
          Number((ans / 10).toFixed(3)),
          Number((ans + 0.5).toFixed(2))
        ]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: "小數乘法計算（注意積的小數點位數）：",
          formulaText: `${a} × ${b} = ?`,
          ttsText: "",
          imageOrEmoji: "",
          options, answerIndex,
          explanation: `先當整數相乘再點上小數位數：${a} × ${b} = ${ans}。`
        };
      }
      const topB = randInt(5, 13);
      const botB = randInt(9, 19);
      const h = randInt(3, 8) * 2;
      const ans = ((topB + botB) * h) / 2;
      const forgotDiv2 = (topB + botB) * h;
      const { options, answerIndex } = packChoices(ans, [forgotDiv2, topB * botB, ans + h], " cm²");
      return {
        id, grade, subject: "math", difficulty: d,
        prompt: `梯形上底 ${topB} cm、下底 ${botB} cm、高 ${h} cm，面積是多少？`,
        formulaText: `(${topB} + ${botB}) × ${h} ÷ 2 = ?`,
        ttsText: "",
        imageOrEmoji: "📐",
        options, answerIndex,
        explanation: `梯形面積公式 =（上底 + 下底）× 高 ÷ 2 = (${topB} + ${botB}) × ${h} ÷ 2 = ${ans} cm²。`
      };
    }

    // -------------------- 國小六年級：分數除法、最簡整數比、圓面積與周長、速率與折扣 --------------------
    if (grade === 6) {
      const kind = randInt(1, 4);
      if (kind === 1) {
        const d1 = pick([3, 4, 5, 6, 8]);
        const n1 = randInt(1, d1 - 1);
        const mult = pick([2, 3]);
        const d2 = d1 * mult;
        const n2 = randInt(1, d1 - 1);
        // (n1/d1) ÷ (n2/d2) = (n1 * d2) / (d1 * n2)
        const num = n1 * d2;
        const den = d1 * n2;
        const g = gcd(num, den);
        const rNum = num / g;
        const rDen = den / g;
        const ans = rDen === 1 ? `${rNum}` : `${rNum}/${rDen}`;
        // 誘導選項：沒倒數直接相乘
        const wNum = n1 * n2;
        const wDen = d1 * d2;
        const wg = gcd(wNum, wDen);
        const trap = `${wNum / wg}/${wDen / wg}`;
        const { options, answerIndex } = packChoices(ans, [
          trap,
          rDen === 1 ? `${rNum * 2}` : `${rDen}/${rNum}`,
          `${rNum + 1}/${rDen}`
        ]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: "分數除法（化成最簡分數或整數）：",
          formulaText: `${n1}/${d1} ÷ ${n2}/${d2} = ?`,
          ttsText: "",
          imageOrEmoji: "",
          options, answerIndex,
          explanation: `除以分數等於乘以它的「倒數」：${n1}/${d1} × ${d2}/${n2}，約分後得 ${ans}。`
        };
      }
      if (kind === 2) {
        const k = randInt(3, 9);
        const pairs = [[2, 3], [3, 4], [3, 5], [4, 7], [5, 8], [2, 5]];
        const [p1, p2] = pick(pairs);
        const a = p1 * k;
        const b = p2 * k;
        const ans = `${p1} : ${p2}`;
        const { options, answerIndex } = packChoices(ans, [`${p2} : ${p1}`, `${p1 * 2} : ${p2 * 2}`, `${p1 + 1} : ${p2}`]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: `將「${a} : ${b}」化為最簡整數比：`,
          formulaText: `${a} : ${b} = ?`,
          ttsText: "",
          imageOrEmoji: "",
          options, answerIndex,
          explanation: `前項與後項同除以最大公因數 ${k}：${a} ÷ ${k} = ${p1}，${b} ÷ ${k} = ${p2}，最簡整數比為 ${ans}。`
        };
      }
      if (kind === 3) {
        const r = pick([5, 10, 15, 20]);
        const askArea = Math.random() < 0.6;
        const area = Number((r * r * 3.14).toFixed(2));
        const circum = Number((r * 2 * 3.14).toFixed(2));
        const ans = askArea ? area : circum;
        const unit = askArea ? " cm²" : " cm";
        const { options, answerIndex } = packChoices(ans, [
          askArea ? circum : area,
          Number((r * 3.14).toFixed(2)),
          Number((ans * 2).toFixed(2))
        ], unit);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: `半徑 ${r} cm 的圓（圓周率取 3.14），「${askArea ? "圓面積" : "圓周長"}」大約是多少？`,
          formulaText: askArea ? `r = ${r} cm, 面積 = ?` : `r = ${r} cm, 周長 = ?`,
          ttsText: "",
          imageOrEmoji: "⭕",
          options, answerIndex,
          explanation: askArea
            ? `圓面積 = 半徑 × 半徑 × 3.14 = ${r} × ${r} × 3.14 = ${area} cm²。`
            : `圓周長 = 直徑（${r * 2}）× 3.14 = ${circum} cm。`
        };
      }
      const price = pick([200, 350, 400, 500, 600, 800, 1200]);
      const offPct = pick([15, 20, 25, 30]); // e.g. 20% off = 打八折
      const saleRate = (100 - offPct) / 100;
      const labelMap = { 15: "85 折", 20: "8 折", 25: "75 折", 30: "7 折" };
      const ans = Math.round(price * saleRate);
      const discountOnlyTrap = price - ans;
      const { options, answerIndex } = packChoices(ans, [discountOnlyTrap, ans + 40, Math.round(price * 0.9)], " 元");
      return {
        id, grade, subject: "math", difficulty: d,
        prompt: `定價 ${price} 元的背包，打「${labelMap[offPct]}」出售，售價是多少元？`,
        formulaText: `${price} × ${saleRate} = ?`,
        ttsText: "",
        imageOrEmoji: "🏷️",
        options, answerIndex,
        explanation: `打 ${labelMap[offPct]} 表示售價是定價的 ${100 - offPct}%（×${saleRate}）：${price} × ${saleRate} = ${ans} 元。`
      };
    }

    // -------------------- 國中一年級：正負數四則、指數負號陷阱、動態科學記號、一元一次方程式 --------------------
    const kind = randInt(1, 4);
    if (kind === 1) {
      // 正負數加減乘混合
      const a = -randInt(6, 24);
      const b = -randInt(4, 15);
      const c = randInt(2, 5);
      // a - b * c = a - (-|b|*c) = a + |b|*c
      const ans = a - b * c;
      const signTrap = a + b * c;
      const orderTrap = (a - b) * c;
      const { options, answerIndex } = packChoices(ans, [signTrap, orderTrap, -ans]);
      return {
        id, grade, subject: "math", difficulty: d,
        prompt: "國一正負數四則運算（注意先乘除後加減與負負得正）：",
        formulaText: `(${a}) - (${b}) × ${c} = ?`,
        ttsText: "",
        imageOrEmoji: "",
        options, answerIndex,
        explanation: `先算乘法 (${b}) × ${c} = ${b * c}，再算 (${a}) - (${b * c}) = ${a} + ${Math.abs(b * c)} = ${ans}。`
      };
    }
    if (kind === 2) {
      // 動態隨機生成「科學記號」！
      const isLarge = Math.random() < 0.55;
      const lead = randInt(1, 9);
      const dec1 = randInt(1, 9);
      const coeff = `${lead}.${dec1}`;
      if (isLarge) {
        const exp = randInt(4, 8);
        const zeros = "0".repeat(exp - 1);
        const rawNumStr = `${lead}${dec1}${zeros}`;
        const ans = `${coeff} × 10^${exp}`;
        const { options, answerIndex } = packChoices(ans, [
          `${lead}${dec1} × 10^${exp - 1}`,
          `${coeff} × 10^${exp - 1}`,
          `0.${lead}${dec1} × 10^${exp + 1}`
        ]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: `將「${rawNumStr}」以科學記號 a × 10ⁿ（1 ≤ a < 10）表示：`,
          formulaText: `${rawNumStr} = ?`,
          ttsText: "",
          imageOrEmoji: "🔬",
          options, answerIndex,
          explanation: `從個位後將小數點向左移 ${exp} 位得到 ${coeff}（符合 1 ≤ ${coeff} < 10），故為 ${ans}。`
        };
      } else {
        const exp = randInt(3, 6);
        const rawDecStr = `0.${"0".repeat(exp - 1)}${lead}${dec1}`;
        const ans = `${coeff} × 10^-${exp}`;
        const { options, answerIndex } = packChoices(ans, [
          `${coeff} × 10^-${exp - 1}`,
          `${lead}${dec1} × 10^-${exp + 1}`,
          `${coeff} × 10^-${exp + 1}`
        ]);
        return {
          id, grade, subject: "math", difficulty: d,
          prompt: `將小數「${rawDecStr}」以科學記號表示：`,
          formulaText: `${rawDecStr} = ?`,
          ttsText: "",
          imageOrEmoji: "🔬",
          options, answerIndex,
          explanation: `將小數點向右移 ${exp} 位得到 ${coeff}，指數為負 ${exp}，記為 ${ans}。`
        };
      }
    }
    if (kind === 3) {
      // 指數與絕對值經典陷阱：(-a)^2 vs -b^2
      const a = randInt(2, 5);
      const b = randInt(2, 5);
      // (-a)^2 - b^2
      const term1 = a * a;
      const term2 = -(b * b);
      const ans = term1 + term2; // a^2 - b^2
      const trap1 = -term1 + term2; // 誤把 (-a)^2 算成負
      const trap2 = term1 + b * b;  // 誤把 -b^2 算成正
      const { options, answerIndex } = packChoices(ans, [trap1, trap2, a * 2 - b * 2]);
      return {
        id, grade, subject: "math", difficulty: d,
        prompt: "指數正負號辨析計算：",
        formulaText: `(-${a})² + (-${b}²) = ?`,
        ttsText: "",
        imageOrEmoji: "",
        options, answerIndex,
        explanation: `括號外平方 (-${a})² = (-${a})×(-${a}) = ${term1}；無括號的 -${b}² = -(${b}×${b}) = ${term2}，相加得 ${term1} + (${term2}) = ${ans}！`
      };
    }
    // 一元一次方程式
    const x = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8]);
    const m = randInt(2, 6);
    const k = randInt(4, 18);
    const rhs = m * x - k;
    const moveSignTrap = Math.round((rhs - k) / m);
    const { options, answerIndex } = packChoices(x, [
      moveSignTrap !== x ? moveSignTrap : x + 2,
      -x,
      x + 3
    ]);
    return {
      id, grade, subject: "math", difficulty: d,
      prompt: "解一元一次方程式，求 x 的值：",
      formulaText: `${m}x - ${k} = ${rhs}`,
      ttsText: "",
      imageOrEmoji: "",
      options, answerIndex,
      explanation: `將 -${k} 移項變號得 ${m}x = ${rhs} + ${k} = ${rhs + k}，等號兩邊同除以 ${m}，得 x = ${x}。`
    };
  }

  return { generate };
})();
