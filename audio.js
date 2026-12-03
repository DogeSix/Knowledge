// ============================================================================
// 知識勇者 — WebAudio 音效配樂合成器 & Web Speech API 語音朗讀引擎
// 音效支援「大 / 中 / 小 / 關」四段切換，且「聽聽看」語音朗讀完全獨立不受靜音影響
// ============================================================================

const HeroAudio = (() => {
  const LEVELS = [
    { key: "high", label: "大", gain: 0.95 },
    { key: "mid",  label: "中", gain: 0.55 },
    { key: "low",  label: "小", gain: 0.25 },
    { key: "off",  label: "關", gain: 0.0 }
  ];

  let levelIdx = 1; // 預設「音效：中」
  let ctx = null;
  let masterGain = null;
  let bgmTimer = null;
  let currentBgm = "none";
  let bgmStep = 0;
  let isPausedByVisibility = false;

  try {
    const saved = localStorage.getItem("kh_volume_idx");
    if (saved !== null) {
      const idx = Number(saved);
      if (idx >= 0 && idx < LEVELS.length) levelIdx = idx;
    }
  } catch (_) {}

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = LEVELS[levelIdx].gain;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    ensureContext();
    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }
  }

  function cycleVolume() {
    levelIdx = (levelIdx + 1) % LEVELS.length;
    try {
      localStorage.setItem("kh_volume_idx", String(levelIdx));
    } catch (_) {}
    if (masterGain && ctx) {
      masterGain.gain.setValueAtTime(LEVELS[levelIdx].gain, ctx.currentTime);
    }
    if (LEVELS[levelIdx].gain > 0) {
      playSfx("click");
      if (currentBgm !== "none" && !bgmTimer && !isPausedByVisibility) {
        startBgmLoop();
      }
    }
    return getVolumeLabel();
  }

  function getVolumeLabel() {
    return `音效：${LEVELS[levelIdx].label}`;
  }

  function playTone(freq, type, duration, startOffset = 0, vol = 0.22, slideTo = null) {
    if (LEVELS[levelIdx].gain <= 0) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    const now = ac.currentTime + startOffset;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playNoise(duration, vol = 0.16, filterFreq = 1200) {
    if (LEVELS[levelIdx].gain <= 0) return;
    const ac = ensureContext();
    if (!ac || !masterGain) return;
    const bufferSize = Math.max(1, Math.floor(ac.sampleRate * duration));
    const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ac.createBufferSource();
    noise.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
    noise.connect(filter);
    filter.connect(g);
    g.connect(masterGain);
    noise.start();
  }

  function playSfx(name) {
    if (LEVELS[levelIdx].gain <= 0) return;
    switch (name) {
      case "click":
        playTone(660, "triangle", 0.06, 0, 0.18, 820);
        break;
      case "sword":
        playNoise(0.11, 0.22, 1800);
        playTone(420, "sawtooth", 0.11, 0, 0.14, 170);
        break;
      case "bow":
        playTone(760, "triangle", 0.09, 0, 0.16, 1180);
        playNoise(0.06, 0.1, 2600);
        break;
      case "magic":
        playTone(587, "sine", 0.12, 0, 0.16, 880);
        playTone(880, "triangle", 0.15, 0.04, 0.14, 1320);
        break;
      case "ultimate":
        playNoise(0.28, 0.25, 900);
        playTone(261.6, "sawtooth", 0.35, 0, 0.18, 523.2);
        playTone(329.6, "triangle", 0.35, 0.05, 0.18, 659.2);
        playTone(392.0, "triangle", 0.42, 0.10, 0.20, 784.0);
        break;
      case "jump":
        playTone(280, "sine", 0.14, 0, 0.16, 560);
        break;
      case "hit":
        playTone(210, "square", 0.08, 0, 0.14, 110);
        playNoise(0.06, 0.14, 800);
        break;
      case "hurt":
        playTone(170, "sawtooth", 0.18, 0, 0.20, 85);
        break;
      case "coin":
        playTone(987.8, "sine", 0.08, 0, 0.16);
        playTone(1318.5, "sine", 0.16, 0.07, 0.18);
        break;
      case "potion":
        playTone(440, "sine", 0.10, 0, 0.16, 660);
        playTone(660, "sine", 0.16, 0.09, 0.18, 990);
        break;
      case "correct":
        playTone(523.25, "triangle", 0.11, 0, 0.20);
        playTone(659.25, "triangle", 0.11, 0.09, 0.20);
        playTone(783.99, "triangle", 0.12, 0.18, 0.22);
        playTone(1046.5, "triangle", 0.28, 0.27, 0.24);
        break;
      case "wrong":
        playTone(349.2, "triangle", 0.16, 0, 0.18, 311.1);
        playTone(293.6, "triangle", 0.24, 0.15, 0.18, 246.9);
        break;
      case "forgeSuccess":
        playNoise(0.08, 0.24, 2400);
        playTone(880, "triangle", 0.10, 0, 0.20);
        playTone(587.3, "triangle", 0.12, 0.12, 0.20);
        playTone(880, "triangle", 0.14, 0.22, 0.22);
        playTone(1174.7, "triangle", 0.30, 0.33, 0.24);
        break;
      case "forgeFail":
        playNoise(0.10, 0.18, 700);
        playTone(300, "sawtooth", 0.18, 0.05, 0.15, 200);
        break;
      case "bossWarn":
        playTone(146.8, "sawtooth", 0.28, 0, 0.22, 138.6);
        playTone(146.8, "sawtooth", 0.36, 0.32, 0.24, 110.0);
        break;
      case "stageClear":
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((n, idx) => {
          const d = idx === 5 ? 0.42 : 0.13;
          playTone(n, "triangle", d, idx * 0.11, 0.22);
        });
        break;
    }
  }

  const BGM_PATTERNS = {
    town: {
      tempoMs: 360,
      notes: [523.25, 659.25, 783.99, 659.25, 698.46, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 523.25, 493.88, 587.33, 523.25, 0]
    },
    adventure: {
      tempoMs: 280,
      notes: [392.0, 440.0, 493.88, 587.33, 523.25, 493.88, 440.0, 392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0, 392.0, 0]
    },
    boss: {
      tempoMs: 210,
      notes: [220.0, 0, 261.63, 246.94, 220.0, 0, 329.63, 293.66, 220.0, 261.63, 293.66, 349.23, 329.63, 293.66, 246.94, 196.0]
    }
  };

  function startBgmLoop() {
    stopBgmLoopOnly();
    const pat = BGM_PATTERNS[currentBgm];
    if (!pat || LEVELS[levelIdx].gain <= 0) return;
    bgmTimer = setInterval(() => {
      if (isPausedByVisibility || LEVELS[levelIdx].gain <= 0) return;
      const freq = pat.notes[bgmStep % pat.notes.length];
      bgmStep++;
      if (freq > 0) {
        const wave = currentBgm === "boss" ? "sawtooth" : "triangle";
        const vol = currentBgm === "boss" ? 0.055 : 0.045;
        playTone(freq, wave, pat.tempoMs / 1000 * 0.85, 0, vol);
      }
    }, pat.tempoMs);
  }

  function stopBgmLoopOnly() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  function setBgm(mode) {
    if (currentBgm === mode && bgmTimer) return;
    currentBgm = mode;
    bgmStep = 0;
    if (mode === "none") {
      stopBgmLoopOnly();
    } else {
      startBgmLoop();
    }
  }

  function setVisibilityPaused(paused) {
    isPausedByVisibility = paused;
    if (paused && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  // 語音朗讀（「聽聽看」按鈕專用，只有點擊才會播放，不受音效開關影響）
  function speak(text, lang = "en-US") {
    if (!("speechSynthesis" in window) || !text) return false;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang;
      utter.rate = lang.startsWith("en") ? 0.86 : 0.92;
      utter.pitch = 1.04;
      utter.volume = 1.0;

      const voices = window.speechSynthesis.getVoices() || [];
      if (lang.startsWith("zh")) {
        const twVoice =
          voices.find((v) => /Mei-Jia|美佳/i.test(v.name)) ||
          voices.find((v) => v.lang === "zh-TW" || v.lang === "zh_TW") ||
          voices.find((v) => /TW|Taiwan|Hant/i.test(v.lang + " " + v.name)) ||
          voices.find((v) => v.lang && v.lang.startsWith("zh"));
        if (twVoice) utter.voice = twVoice;
      } else {
        const enVoice =
          voices.find((v) => /Samantha|Nicky|Alex|Google US English/i.test(v.name)) ||
          voices.find((v) => v.lang === "en-US" || v.lang === "en_US") ||
          voices.find((v) => v.lang && v.lang.startsWith("en"));
        if (enVoice) utter.voice = enVoice;
      }
      window.speechSynthesis.speak(utter);
      return true;
    } catch (_) {
      return false;
    }
  }

  function getVoiceStatus() {
    if (!("speechSynthesis" in window)) {
      return { supported: false, enVoice: "不支援", zhVoice: "不支援" };
    }
    const voices = window.speechSynthesis.getVoices() || [];
    const tw =
      voices.find((v) => /Mei-Jia|美佳/i.test(v.name)) ||
      voices.find((v) => /zh[-_]TW/i.test(v.lang));
    const en =
      voices.find((v) => /Samantha|Nicky|Google US/i.test(v.name)) ||
      voices.find((v) => /en[-_]US/i.test(v.lang));
    return {
      supported: true,
      enVoice: en ? `${en.name} (${en.lang})` : "系統預設美式英語語音",
      zhVoice: tw ? `${tw.name} (${tw.lang})` : "系統預設繁體中文語音"
    };
  }

  if ("speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.getVoices();
    };
  }

  return {
    unlock,
    cycleVolume,
    getVolumeLabel,
    playSfx,
    setBgm,
    setVisibilityPaused,
    speak,
    getVoiceStatus
  };
})();
