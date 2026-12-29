(() => {
  // src/text.js
  var MAX_CHUNK = 260;
  var ABBREV = /* @__PURE__ */ new Set(["mr", "mrs", "ms", "dr", "prof", "sr", "jr", "st", "vs", "etc", "e.g", "i.e", "fig", "figs", "inc", "ltd", "co", "corp", "u.s", "u.k", "a.m", "p.m", "approx", "dept", "est", "vol", "ch", "pp", "ed", "eds", "al", "gen", "gov", "sen", "rep", "col", "lt", "sgt", "capt", "cf", "viz", "ca", "mt", "ft", "no"]);
  function splitLong(text, s, e, out) {
    if (e - s <= MAX_CHUNK) {
      out.push([s, e]);
      return;
    }
    const mid = s + Math.floor((e - s) / 2);
    const seg = text.slice(s, e);
    let best = -1;
    for (const re of [/[,;:—–]\s/g, /\s/g]) {
      let bestD = Infinity;
      let m;
      while (m = re.exec(seg)) {
        const pos = s + m.index + m[0].length;
        const d = Math.abs(pos - mid);
        if (d < bestD && pos > s + 20 && pos < e - 20) {
          bestD = d;
          best = pos;
        }
      }
      if (best > 0) break;
    }
    if (best < 0) {
      out.push([s, e]);
      return;
    }
    splitLong(text, s, best, out);
    splitLong(text, best, e, out);
  }
  function splitSentences(text) {
    const out = [];
    const push = (s, e) => {
      while (s < e && /\s/.test(text[s])) s++;
      while (e > s && /\s/.test(text[e - 1])) e--;
      if (e > s) splitLong(text, s, e, out);
    };
    const re = /([.!?…]+)(["'”’)\]⁰¹²³⁴⁵⁶⁷⁸⁹]*(?:\[[\d,–\- ]{1,12}\])?)(\s+|$)|\n+/g;
    let start = 0;
    let m;
    while (m = re.exec(text)) {
      const end = m.index + m[0].length;
      if (m[1]) {
        const next = text[end];
        if (next && /[a-z]/.test(next) && /^[.…]+$/.test(m[1])) continue;
        if (m[1] === ".") {
          const before = text.slice(start, m.index);
          const word = (before.match(/(\S+)$/) || ["", ""])[1].toLowerCase().replace(/^[("'\[]+/, "");
          if (ABBREV.has(word) || /^[a-z]$/.test(word)) continue;
        }
      }
      if (end <= start) continue;
      push(start, end);
      start = end;
    }
    push(start, text.length);
    return out;
  }
  var SPELLED = /* @__PURE__ */ new Set(["US", "UK", "EU", "UN", "AI", "TV", "PC", "ID", "IT", "HR", "PR", "CEO", "CFO", "CTO", "FBI", "CIA", "NHS", "BBC", "CNN", "NYC", "LA", "DC", "PDF", "URL", "HTML", "CSS", "API", "USB", "GPU", "CPU", "DNA", "RNA", "HIV", "PhD", "MD", "BA", "MA", "BS", "MS", "AM", "PM", "OK", "FAQ", "DIY", "ATM", "GPS", "IQ", "VIP", "UFO", "SUV", "EV", "ER", "ICU", "LLC", "INC", "LTD", "ASAP", "FYI", "ADHD", "OCD", "PTSD", "LGBTQ", "NGO", "GDP", "IRS", "SEC", "FDA", "EPA", "NASA", "NATO", "UNESCO", "IEEE", "ACM", "MIT", "UCLA", "NYU"]);
  var LIGATURES = { \uFB00: "ff", \uFB01: "fi", \uFB02: "fl", \uFB03: "ffi", \uFB04: "ffl", \uFB05: "st", \uFB06: "st" };
  function speakable(text, { heading = false } = {}) {
    let t = text.replace(/[​-‍﻿]/g, "").replace(/[ﬀ-ﬆ]/g, (c) => LIGATURES[c] || c).replace(/\s+/g, " ").trim();
    if (!/[\p{L}\p{N}]/u.test(t)) return "";
    t = t.replace(new RegExp("\\b(?:\\p{L} ){2,}\\p{L}\\b", "gu"), (m) => m.replace(/ /g, ""));
    t = t.replace(
      /\b[\p{Lu}][\p{Lu}'’-]{1,}(?: [\p{Lu}][\p{Lu}'’-]{1,})*\b/gu,
      (run) => run.split(" ").map((w) => SPELLED.has(w.replace(/[^A-Z]/g, "")) ? w : /[AEIOUY]/.test(w) && (w.length >= 4 || run.includes(" ")) ? w[0] + w.slice(1).toLowerCase() : w).join(" ")
    );
    if (heading && !/[.!?:]$/.test(t)) t += ".";
    return t;
  }
  var BRACKET = /\s?\[(?:\d{1,3}[a-z]?(?:\s*[-–,]\s*\d{1,3}[a-z]?)*|[a-z]|note \d+)\]/gi;
  var NAME = "[A-Z][\\p{L}'\u2019-]+(?: (?:and|&|y|et) [A-Z][\\p{L}'\u2019-]+)?(?: et al\\.?)?";
  var ONE = `(?:see |see also |e\\.g\\.,? |cf\\. )?${NAME},? \\d{4}[a-z]?(?:, pp?\\. ?\\d+(?:[-\u2013]\\d+)?)?`;
  var PAREN = new RegExp(`\\s?\\((?:${ONE})(?:; ?(?:${ONE}))*\\)`, "gu");
  var SUPERSCRIPT = /[⁰¹²³⁴⁵⁶⁷⁸⁹]+(?:[,⁻–][⁰¹²³⁴⁵⁶⁷⁸⁹]+)*/g;
  var URLS = /\b(?:https?:\/\/|www\.)[^\s<>"]*[^\s<>".,;:!?)\]'’”]|\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/gi;
  var LINK_NOTES = /\s?[(\[]?\s*(?:(?:this )?(?:link )?opens? (?:in )?(?:a )?new (?:browser )?(?:tab|window)|(?:link is )?external(?: link)?(?= *[)\]])|opens? (?:in )?(?:a )?(?:new|separate|external) (?:site|website|page))\s*[)\]]?/gi;
  function skipRanges(text, o = {}) {
    const res = [];
    const add = (re) => {
      for (const m of text.matchAll(re)) if (m[0]) res.push([m.index, m.index + m[0].length]);
    };
    add(LINK_NOTES);
    if (o.skipCitations) {
      add(BRACKET);
      add(PAREN);
    }
    if (o.skipFootnotes) add(SUPERSCRIPT);
    if (o.skipBrackets) add(/\s?\[[^\]\n]{0,400}\]/g);
    if (o.skipParens) add(/\s?\([^)\n]{0,400}\)/g);
    if (o.skipUrls) add(URLS);
    res.sort((a, b) => a[0] - b[0]);
    const out = [];
    for (const r of res) {
      const last = out[out.length - 1];
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
      else out.push([...r]);
    }
    return out;
  }
  function withoutRanges(text, ranges) {
    let out = "";
    let at = 0;
    for (const [s, e] of ranges) {
      out += text.slice(at, s) + " ";
      at = e;
    }
    return (out + text.slice(at)).replace(/\s+([,.;:!?])/g, "$1").replace(/\s{2,}/g, " ").trim();
  }
  function alignWords(raw, spoken) {
    const rawW = raw.match(/\S+/g) || [];
    const spW = spoken.split(" ").filter(Boolean);
    const norm = (w) => w.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    const rawN = rawW.map(norm);
    const spN = spW.map(norm);
    if (rawN.join("") !== spN.join("")) {
      return rawW.map((_, k) => rawW.length === spW.length ? k : -1);
    }
    const owner = [];
    spN.forEach((w, k) => {
      for (let c = 0; c < w.length; c++) owner.push(k);
    });
    const emptyRaw = rawN.flatMap((w, k) => w ? [] : [k]);
    const emptySp = spN.flatMap((w, k) => w ? [] : [k]);
    const out = new Array(rawW.length).fill(-1);
    let pos = 0;
    rawN.forEach((w, k) => {
      if (w) out[k] = owner[pos];
      pos += w.length;
    });
    if (emptyRaw.length === emptySp.length) emptyRaw.forEach((k, n) => out[k] = emptySp[n]);
    return out;
  }

  // src/settings.js
  var DEFAULTS = {
    voice: "bm_fable*0.5+am_onyx*0.16+bm_lewis*0.1+am_michael*0.14+bm_george*0.1",
    // "Your Mix", round 3
    speed: 1,
    engine: "auto",
    // 'auto' (GPU, then CPU), 'webgpu' or 'wasm'
    // What the reader skips (Reading options in the reader). Skipped words stay on the page, in grey.
    skipCitations: true,
    // [12], (Smith, 2020) (on web pages also footnote marks and reference sections)
    skipFootnotes: false,
    // footnote numbers and the footnotes at the bottom of PDF pages, Word footnotes
    skipReferences: true,
    // the reference list at the end of a paper
    skipHeaders: true,
    // running headers, footers and page numbers of PDFs
    skipBrackets: false,
    // anything in [square brackets]
    skipParens: false,
    // anything in (round brackets)
    skipUrls: false,
    // web addresses and email addresses
    caption: true,
    // big text of the current sentence in the middle of the screen
    floatButtons: false,
    // every Murmur button that floats: Read on new tabs, Read beside selected text, and the desktop app's two
    tone: "warm",
    // 'warm' (fuller, softer top) or 'natural'
    depth: 1,
    // 0 natural, 1 a bit deeper, 2 deeper
    autoLanguage: true,
    // detect other languages and switch voice
    autoReadClaude: true,
    // on claude.ai: read each new reply from Claude as soon as it finishes
    // Google's online voices when you're online (see online.js). Needs your own
    // free Google key; without one, Murmur's own voices read as always.
    onlineVoices: true,
    googleKey: "",
    onlineVoice: "Sadaltager",
    onlineVoiceByLang: {},
    // a different Google voice for one language, e.g. { ru: 'Charon' } // Mya's pick, Nov 9 (Algieba close second)
    // Mya's picks, Nov 8: Spanish Sharvard (native engine), Italian Nicola with a
    // touch of her voice, Portuguese the Alex+Santa blend.
    // Chosen by measurement (dev/clarity.mjs): the cleanest speaker per language,
    // least noise above 8 kHz. Mya hears that noise as "static".
    langVoices: { es: "piper:es_MX-claude-high", fr: "ff_siwis", it: "im_nicola*0.7+bm_fable*0.3", pt: "piper:pt_BR-cadu-medium", hi: "piper:hi_IN-pratham-medium", zh: "zm_yunyang", la: "im_nicola" }
  };
  var FIXED = ["tone", "depth", "autoLanguage", "engine"];
  function withFixed(s) {
    const out = { ...s };
    for (const k of FIXED) out[k] = DEFAULTS[k];
    return out;
  }

  // src/speed-buttons.js
  var SPEED_MIN = 0.7;
  var SPEED_MAX = 3.5;
  var SPEED_STEP = 0.05;
  var speedText = (v) => Math.round(v * 100) / 100 + "\xD7";
  var tidy = (v) => Math.min(SPEED_MAX, Math.max(SPEED_MIN, Math.round(v * 20) / 20));
  function speedButtons({ minus, plus, label, get, set, wait = 500 }) {
    let v = tidy(get() || 1);
    let saveTimer = null;
    let holdTimer = null;
    const show = () => {
      label.textContent = speedText(v);
      minus.disabled = v <= SPEED_MIN;
      plus.disabled = v >= SPEED_MAX;
    };
    const step = (d) => {
      const next = tidy(v + d);
      if (next === v) return;
      v = next;
      show();
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => set(v), wait);
    };
    const stopHold = () => clearTimeout(holdTimer);
    for (const [btn, d] of [
      [minus, -SPEED_STEP],
      [plus, SPEED_STEP]
    ]) {
      btn.addEventListener("pointerdown", (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        step(d);
        const again = () => {
          step(d);
          holdTimer = setTimeout(again, 110);
        };
        stopHold();
        holdTimer = setTimeout(again, 450);
      });
      for (const t of ["pointerup", "pointerleave", "pointercancel"]) btn.addEventListener(t, stopHold);
      btn.addEventListener("click", (e) => e.stopPropagation());
      btn.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        step(d);
      });
    }
    show();
    return {
      // The speed was changed somewhere else (another window): show it here.
      refresh() {
        clearTimeout(saveTimer);
        v = tidy(get() || 1);
        show();
      }
    };
  }

  // src/lang-lite.js
  var LANGS = {
    en: { name: "English", espeak: "en-gb" },
    es: { name: "Spanish", espeak: ["es-419", "es"] },
    // Latin American first (Mya's choice); Castilian fallback
    fr: { name: "French", espeak: "fr-fr" },
    it: { name: "Italian", espeak: "it" },
    pt: { name: "Portuguese", espeak: "pt-br" },
    hi: { name: "Hindi", espeak: "hi" },
    // Languages with no voice of their own in the model: pronounced by eSpeak's
    // rules and spoken by your usual voice (an accent, but the right sounds).
    zh: { name: "Chinese", espeak: "cmn" },
    // characters -> pinyin -> tones, read by a Chinese voice (src/zh.js)
    "zh-latn": { name: "Chinese (pinyin)", espeak: "cmn-latn-pinyin", hidden: true },
    ja: { name: "Japanese", espeak: "ja", own: true },
    ko: { name: "Korean", espeak: "ko", own: true },
    ar: { name: "Arabic", espeak: "ar", own: true },
    fa: { name: "Persian", espeak: "fa", own: true },
    ur: { name: "Urdu", espeak: "ur", own: true },
    he: { name: "Hebrew", espeak: "he", own: true },
    ru: { name: "Russian", espeak: "ru", own: true },
    uk: { name: "Ukrainian", espeak: "uk", own: true },
    el: { name: "Greek", espeak: "el", own: true },
    tr: { name: "Turkish", espeak: "tr", own: true },
    de: { name: "German", espeak: "de", own: true },
    nl: { name: "Dutch", espeak: "nl", own: true },
    pl: { name: "Polish", espeak: "pl", own: true },
    sv: { name: "Swedish", espeak: "sv", own: true },
    la: { name: "Latin", espeak: "la", own: true },
    da: { name: "Danish", espeak: "da", own: true },
    no: { name: "Norwegian", espeak: "nb", own: true },
    fi: { name: "Finnish", espeak: "fi", own: true },
    cs: { name: "Czech", espeak: "cs", own: true },
    sk: { name: "Slovak", espeak: "sk", own: true },
    sl: { name: "Slovenian", espeak: "sl", own: true },
    hu: { name: "Hungarian", espeak: "hu", own: true },
    ro: { name: "Romanian", espeak: "ro", own: true },
    bg: { name: "Bulgarian", espeak: "bg", own: true },
    sr: { name: "Serbian", espeak: "sr", own: true },
    hr: { name: "Croatian", espeak: "hr", own: true },
    sq: { name: "Albanian", espeak: "sq", own: true },
    lt: { name: "Lithuanian", espeak: "lt", own: true },
    lv: { name: "Latvian", espeak: "lv", own: true },
    et: { name: "Estonian", espeak: "et", own: true },
    ca: { name: "Catalan", espeak: "ca", own: true },
    eu: { name: "Basque", espeak: "eu", own: true },
    cy: { name: "Welsh", espeak: "cy", own: true },
    is: { name: "Icelandic", espeak: "is", own: true },
    lb: { name: "Luxembourgish", espeak: "lb", own: true },
    hy: { name: "Armenian", espeak: "hy", own: true },
    ka: { name: "Georgian", espeak: "ka", own: true },
    kk: { name: "Kazakh", espeak: "kk", own: true },
    vi: { name: "Vietnamese", espeak: "vi", own: true },
    th: { name: "Thai", espeak: "th", own: true },
    id: { name: "Indonesian", espeak: "id", own: true },
    ms: { name: "Malay", espeak: "ms", own: true },
    bn: { name: "Bengali", espeak: "bn", own: true },
    ne: { name: "Nepali", espeak: "ne", own: true },
    mr: { name: "Marathi", espeak: "mr", own: true },
    ml: { name: "Malayalam", espeak: "ml", own: true },
    te: { name: "Telugu", espeak: "te", own: true },
    sw: { name: "Swahili", espeak: "sw", own: true },
    ku: { name: "Kurdish", espeak: "ku", own: true }
  };
  var SUPPORTED = Object.keys(LANGS);
  var HINTS = {
    en: ["the", "and", "is", "of", "to", "in", "that", "it", "with", "for", "was", "are", "this", "you"],
    es: ["el", "la", "de", "que", "y", "en", "los", "las", "es", "un", "una", "por", "con", "para", "del", "se", "no"],
    fr: ["le", "la", "les", "de", "des", "et", "est", "un", "une", "que", "qui", "dans", "pour", "pas", "vous", "nous", "je"],
    it: ["il", "la", "di", "che", "e", "un", "una", "per", "non", "con", "sono", "gli", "della", "del", "anche"],
    pt: ["o", "a", "de", "que", "e", "do", "da", "em", "um", "uma", "para", "com", "n\xE3o", "os", "as", "se", "voc\xEA"]
  };
  var EVERYDAY = {
    fr: [...HINTS.fr, "bonne", "bon", "tr\xE8s", "avec", "mais", "ce", "cette", "au", "aux", "du", "sur", "sont", "\xEAtre", "\xE0", "o\xF9", "merci", "oui", "il", "elle", "mon", "ma", "votre", "notre", "tout", "bien", "chez"],
    es: [...HINTS.es, "muy", "pero", "m\xE1s", "est\xE1", "como", "gracias", "buena", "buen", "s\xED", "su", "mi", "al", "lo", "hay", "todo", "bien"],
    it: [...HINTS.it, "molto", "ma", "pi\xF9", "questo", "questa", "grazie", "buona", "buon", "s\xEC", "lo", "le", "mi", "ho", "\xE8", "tutto", "bene"],
    pt: [...HINTS.pt, "muito", "mas", "mais", "est\xE1", "obrigado", "obrigada", "boa", "bom", "sim", "ao", "na", "no", "isso", "tudo", "bem"],
    de: ["der", "das", "und", "ist", "nicht", "ich", "ein", "eine", "mit", "f\xFCr", "auf", "zu", "den", "dem", "sie", "wir", "sehr", "aber", "auch", "gut", "guten", "danke", "viel"]
  };
  var ALSO_ENGLISH = /* @__PURE__ */ new Set(["a", "as", "do", "no", "me", "he", "i", "in", "on", "or", "an", "so", "die", "den", "is", "us", "at", "am", "be", "we", "pour", "son", "come", "sure", "mi", "ma", "ho", "bon", "al", "lo", "tout", "chez", "per", "con", "non", "des", "du", "se", "les", "mon", "par", "e", "o", "y", "bien", "gut", "sie", "au", "ce", "le", "la", "de", "un", "il", "elle", "su", "si", "mas", "na", "ao"]);
  var ENGLISH_EVERYDAY = /* @__PURE__ */ new Set([...HINTS.en, "i", "i'll", "i'm", "it's", "a", "an", "on", "be", "at", "have", "has", "not", "we", "will", "your", "my", "by", "what", "when", "then", "from", "but", "or", "if", "so", "he", "she", "they", "as", "do", "can", "there", "here", "about", "more", "just", "all", "one", "would", "which", "their", "had", "been", "were"]);
  function everydayCounts(text) {
    const words = (text.toLowerCase().match(/[\p{L}'’]+/gu) || []).map((w) => w.replace(/’/g, "'"));
    const score = {};
    for (const [lang, list] of Object.entries(EVERYDAY)) {
      const set = new Set(list);
      const sure = words.filter((w) => set.has(w) && !ALSO_ENGLISH.has(w)).length;
      const shared = words.filter((w) => set.has(w) && ALSO_ENGLISH.has(w) && !ENGLISH_EVERYDAY.has(w)).length;
      score[lang] = { sure, all: sure + shared };
    }
    const english = words.filter((w) => ENGLISH_EVERYDAY.has(w)).length;
    return { words, score, english };
  }
  function phraseLanguage(phrase) {
    const { words, score, english } = everydayCounts(phrase || "");
    if (!words.length || words.length > 8 || english > 0) return null;
    const ranked = Object.entries(score).sort((a, b) => b[1].all - a[1].all || b[1].sure - a[1].sure);
    if (ranked[0][1].all >= 1 && (ranked[0][1].all > ranked[1][1].all || ranked[0][1].sure > ranked[1][1].sure)) return ranked[0][0];
    if (/[ñ¿¡]|[áíóú]/i.test(phrase)) return "es";
    if (/[ãõ]/i.test(phrase)) return "pt";
    if (/[şğıİöü]/.test(phrase)) return null;
    if (/[äß]/i.test(phrase)) return "de";
    if (/[éèêëçœàùâîôûï]/i.test(phrase)) return "fr";
    return null;
  }

  // src/eta.js
  var TYPICAL_CPS = 14;
  function makeEta() {
    let lastAt = 0;
    let lastChars = 0;
    let lastSpeed = 1;
    let rate1 = 0;
    return {
      // Call when a sentence `chars` long starts playing, at this speed.
      tick(chars, speed = 1) {
        const now = performance.now();
        if (lastAt && lastChars > 0) {
          const r = lastChars / ((now - lastAt) / 1e3) / lastSpeed;
          if (r > TYPICAL_CPS * 0.6 && r < TYPICAL_CPS * 1.8) rate1 = rate1 ? rate1 * 0.85 + r * 0.15 : r;
        }
        lastAt = now;
        lastChars = chars;
        lastSpeed = speed || 1;
      },
      // Call on pause, stop or a jump, so a gap is not counted as slow reading.
      pause() {
        lastAt = 0;
        lastChars = 0;
      },
      secondsLeft(remainingChars, speed = 1) {
        return remainingChars / ((rate1 || TYPICAL_CPS) * (speed || 1));
      }
    };
  }
  function formatLeft(seconds) {
    if (!(seconds > 0)) return "";
    if (seconds < 50) return "under a minute left";
    let m = Math.round(seconds / 60);
    if (m < 60) return `${m} min left`;
    m = Math.round(m / 5) * 5;
    const h = Math.floor(m / 60);
    const mm = m % 60;
    return mm ? `${h} h ${mm} min left` : `${h} h left`;
  }

  // src/follow.js
  function makeFollow(onChange) {
    let on = true;
    let pointerDown = false;
    const set = (v) => {
      if (on === v) return;
      on = v;
      try {
        onChange?.(on);
      } catch {
      }
    };
    const away = () => set(false);
    const KEYS = ["PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"];
    addEventListener("wheel", away, { passive: true, capture: true });
    addEventListener("touchmove", away, { passive: true, capture: true });
    addEventListener(
      "keydown",
      (e) => {
        if (KEYS.includes(e.key) && !e.target?.closest?.("input, textarea, select, [contenteditable]")) away();
      },
      true
    );
    addEventListener("pointerdown", () => pointerDown = true, true);
    addEventListener("pointerup", () => pointerDown = false, true);
    addEventListener("pointercancel", () => pointerDown = false, true);
    addEventListener(
      "scroll",
      () => {
        if (pointerDown) away();
      },
      { passive: true, capture: true }
    );
    return {
      get on() {
        return on;
      },
      set
    };
  }

  // src/content.js
  (() => {
    if (window.__murmurLoaded) return;
    window.__murmurLoaded = true;
    const BLOCK_TAGS = /* @__PURE__ */ new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "LI", "BLOCKQUOTE", "PRE", "DD", "DT", "FIGCAPTION", "TD", "TH", "DIV", "SECTION", "ARTICLE", "MAIN", "BODY", "CAPTION", "SUMMARY", "ADDRESS", "DETAILS", "UL", "OL", "DL", "TABLE", "TR", "TBODY", "THEAD", "TFOOT", "FIGURE", "HR", "FORM", "FIELDSET", "HEADER", "FOOTER", "ASIDE", "NAV"]);
    const INLINE_TAGS = /* @__PURE__ */ new Set(["A", "SPAN", "EM", "STRONG", "B", "I", "U", "S", "SMALL", "MARK", "CODE", "ABBR", "CITE", "Q", "TIME", "SUB", "SUP", "KBD", "VAR", "SAMP", "DFN", "BDI", "BDO", "FONT", "DEL", "INS", "LABEL"]);
    const SKIP_TAGS = /* @__PURE__ */ new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "IFRAME", "SVG", "MATH", "CANVAS", "VIDEO", "AUDIO", "OBJECT", "EMBED", "BUTTON", "SELECT", "TEXTAREA", "INPUT", "OPTION", "NAV", "ASIDE", "DIALOG", "MENU", "HEAD", "TITLE", "META", "LINK"]);
    const SKIP_ROLES = /* @__PURE__ */ new Set(["navigation", "banner", "contentinfo", "complementary", "menu", "menubar", "search", "dialog", "alertdialog", "toolbar", "tablist", "tooltip", "presentation", "none"]);
    const SKIP_CLASS = /(^|[\s_-])(ad|ads|advert|advertisement|promo|cookie|cookies|share|sharing|social|sidebar|newsletter|breadcrumbs?|skip-link|visually-hidden|sr-only|screen-reader-text|comment-form|pagination)([\s_-]|$)/i;
    const alive = () => {
      try {
        return !!chrome.runtime?.id;
      } catch {
        return false;
      }
    };
    document.dispatchEvent(new CustomEvent("murmur-takeover"));
    for (const id of ["murmur-player", "murmur-caption", "murmur-select", "murmur-waiting"]) {
      for (const old of document.querySelectorAll("#" + id)) old.remove();
    }
    for (const old of document.querySelectorAll(".murmur-read")) old.remove();
    let retired = false;
    const COPY = Math.random().toString(36).slice(2);
    document.addEventListener(
      "murmur-takeover",
      () => {
        retired = true;
        console.log("[murmur] a newer Murmur arrived on this page; this copy steps aside");
        for (const tidy2 of [stopWordClock, clearHighlight, removeCaption, hidePill, hideBar, hideWaiting]) {
          try {
            tidy2();
          } catch {
          }
        }
        for (const id of ["murmur-player", "murmur-caption", "murmur-select", "murmur-waiting"]) document.getElementById(id)?.remove();
        for (const old of document.querySelectorAll(".murmur-read")) old.remove();
      },
      { once: true }
    );
    const note = (text) => toBg({ type: "content:diag", text });
    function toBg(msg, reply) {
      if (!alive()) return Promise.resolve();
      try {
        if (reply) {
          return chrome.runtime.sendMessage(msg, (res) => {
            void chrome.runtime.lastError;
            reply(res);
          });
        }
        return chrome.runtime.sendMessage(msg).catch(() => {
        });
      } catch {
        return Promise.resolve();
      }
    }
    const S = {
      settings: { ...DEFAULTS },
      sentences: [],
      // { text, range, el }
      current: -1,
      state: "idle",
      detail: "",
      bar: null,
      lastClickTarget: null,
      highlight: null
    };
    chrome.storage.sync.get(DEFAULTS, (s) => Object.assign(S.settings, withFixed(s)));
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "sync") return;
      for (const k of Object.keys(changes)) S.settings[k] = changes[k].newValue;
      Object.assign(S.settings, withFixed(S.settings));
      if (S.bar) updateBar();
      if (changes.floatButtons) {
        hidePill();
        hello();
      }
    });
    document.addEventListener("contextmenu", (e) => {
      if (!isComposer(e.target)) S.lastClickTarget = e.target;
    }, true);
    document.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0 || e.composedPath().some((n) => /^murmur-/.test(n?.id || n?.className || ""))) return;
        const hit = document.caretRangeFromPoint?.(e.clientX, e.clientY);
        const node = hit?.startContainer;
        if (isDraft(e.target)) {
          S.lastTextClick = { el: e.target, at: Date.now() };
          return;
        }
        if (isComposer(node || e.target)) return;
        if (node?.nodeType === Node.TEXT_NODE && node.textContent.trim()) S.lastTextClick = { el: node.parentElement, at: Date.now() };
      },
      true
    );
    let pageParagraphChars = 1;
    let relaxed = false;
    function holdsMainContent(el) {
      return paragraphTextLength(el) >= pageParagraphChars * 0.3;
    }
    let wanted = [];
    let allowBox = null;
    let leftOut = null;
    const SOFT_TAGS = /* @__PURE__ */ new Set(["ASIDE", "NAV", "DIALOG", "MENU"]);
    function isRealSidebar(el, name) {
      if (!/sidebar/i.test(name) || SKIP_CLASS.test(name.replace(/sidebar/gi, "x"))) return false;
      if (!el.closest('main, article, [role="main"]')) return false;
      const size = (n) => (n.textContent || "").replace(/\s+/g, " ").trim().length;
      const all = size(el);
      if (all < 600) return false;
      let links = 0;
      for (const a of el.querySelectorAll("a, button, script, style")) links += size(a);
      return links < all * 0.25;
    }
    function mostlyLinks(el) {
      const size = (n) => (n.textContent || "").replace(/\s+/g, " ").trim().length;
      let links = 0;
      for (const a of el.querySelectorAll('a, button, [role="button"]')) if (!a.parentElement.closest('a, button, [role="button"]')) links += size(a);
      return links > size(el) * 0.6;
    }
    const UNSEEN_CLASS = /(^|\s)(sr-only|visually-hidden|screen-reader-text)(\s|$)/;
    function skipReason(el) {
      const tag = el.tagName;
      if (/^murmur-/.test(el.id || "") || el.classList?.contains("murmur-read")) return "murmur";
      if ((el.isContentEditable || el.getAttribute("role") === "textbox") && !(allowBox && allowBox.contains(el)) && isComposer(el)) return "text box";
      const asked = wanted.length && wanted.some((w) => w === el || w.contains(el));
      const easy = asked || relaxed && tag === "ASIDE";
      if (SKIP_TAGS.has(tag) && !(easy && SOFT_TAGS.has(tag))) return "tag";
      if (el.hidden) return "hidden";
      if (!asked) {
        if ((tag === "HEADER" || tag === "FOOTER") && !el.closest('article, main, [role="main"], section')) return "page header/footer";
        if (tag === "SUP" && /^\s*\[?\d+\]?\s*$/.test(el.textContent)) return "footnote mark";
        if (S.settings.skipCitations !== false && isCitation(el) && !holdsMainContent(el)) return "citation";
        if (el.getAttribute("aria-hidden") === "true") return "aria-hidden";
        const role = el.getAttribute("role");
        if (relaxed) {
          if ((tag === "ASIDE" || SKIP_ROLES.has(role)) && mostlyLinks(el)) return "list of links";
          if (typeof el.className === "string" && UNSEEN_CLASS.test(el.className)) return "unseen words";
        } else {
          if (role && SKIP_ROLES.has(role) && !holdsMainContent(el)) return "role " + role;
          if (el.id && SKIP_CLASS.test(el.id) && !holdsMainContent(el) && !isRealSidebar(el, el.id)) return "id name";
          const cls = typeof el.className === "string" ? el.className : "";
          if (cls && SKIP_CLASS.test(cls) && !holdsMainContent(el) && !isRealSidebar(el, cls)) return "class name " + (cls.match(SKIP_CLASS)?.[2] || "");
        }
      }
      if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true })) {
        if (getComputedStyle(el).display !== "contents") return "not visible";
      }
      return "";
    }
    function ownTextHidden(el) {
      return !!el.checkVisibility && !el.checkVisibility({ checkVisibilityCSS: true }) && el.checkVisibility();
    }
    function skipElement(el) {
      const why = skipReason(el);
      if (why && leftOut && leftOut.length < 6 && why !== "not visible" && why !== "hidden") {
        const n = (el.textContent || "").trim().length;
        if (n >= 80 && !/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|HEAD|SVG)$/i.test(el.tagName)) leftOut.push(`${el.tagName.toLowerCase()} (${why}) ${n} letters`);
      }
      return !!why;
    }
    function want(target) {
      if (!target || !target.isConnected || isComposer(target) || (target.innerText || target.textContent || "").trim().length < 2) return false;
      let top = null;
      let why = "";
      for (let el = target; el && el !== document.documentElement; el = el.parentElement) {
        const r = skipReason(el);
        if (r === "not visible" || r === "hidden") return false;
        if (r) {
          top = el;
          why = r;
        }
      }
      if (!top) return false;
      wanted = wanted.filter((w) => w.isConnected && !top.contains(w));
      wanted.push(top);
      note(`the text pointed at was being left out: ${top.tagName.toLowerCase()} (${why}); reading it now`);
      return true;
    }
    const CITE_CLASS = /(^|[\s_-])(footnotes?|endnotes?|references?|reflist|citations?|cite|bibliography|works-cited|fn|footnote-ref|footnote-anchor|ltx_cite|ltx_bibliography)([\s_-]|$)/i;
    const CITE_ROLES = /* @__PURE__ */ new Set(["doc-endnotes", "doc-footnote", "doc-bibliography", "doc-biblioentry", "doc-noteref", "doc-backlink"]);
    function isCitation(el) {
      const tag = el.tagName;
      const role = el.getAttribute("role");
      if (role && CITE_ROLES.has(role)) return true;
      const cls = typeof el.className === "string" ? el.className : "";
      const small = tag === "SUP" || tag === "A" || tag === "CITE" || tag === "SPAN";
      const t = small ? (el.textContent || "").trim() : "";
      if (tag === "SUP") {
        if (t.length <= 12 && (/^[\[\(]?[\d,\s–-]+[\]\)]?$|^[a-z*†‡§¶]$/i.test(t) || el.querySelector("a"))) return true;
      }
      if (tag === "A") {
        const href = el.getAttribute("href") || "";
        if (/#(cite|fn|ref|note|endnote|footnote|bib)/i.test(href) && t.length <= 20) return true;
        if (CITE_CLASS.test(cls) && t.length <= 20) return true;
        if (t.length <= 60 && isSourcePill(el)) return true;
      }
      if (tag === "CITE" && /^\[?[\d,\s–-]+\]?$/.test(t)) return true;
      if (tag === "SPAN" && CITE_CLASS.test(cls) && t.length <= 20 && /^[\[\(]?[\d,\s–-]+[\]\)]?$/.test(t)) return true;
      if ((tag === "SECTION" || tag === "DIV" || tag === "OL" || tag === "UL" || tag === "ASIDE" || tag === "FOOTER") && (CITE_CLASS.test(cls) || CITE_CLASS.test(el.id || ""))) return true;
      return false;
    }
    function isSourcePill(a) {
      if (!/^https?:/i.test(a.getAttribute("href") || "") || a.hostname === location.hostname || !a.closest("p, li, td, blockquote, h1, h2, h3, h4")) return false;
      const c = getComputedStyle(a);
      if (c.display === "inline") return false;
      const high = a.getBoundingClientRect().height;
      if (!high || high > 32) return false;
      const round = (e) => {
        const r = getComputedStyle(e).borderTopLeftRadius;
        return /%/.test(r) ? parseFloat(r) >= 50 : parseFloat(r) >= high * 0.45;
      };
      return round(a) || !!a.firstElementChild && round(a.firstElementChild);
    }
    const CHAT_SMALL_PRINT = /^\s*(Claude|ChatGPT|Gemini|Copilot|Perplexity)( is (an )?AI( and)?)? can make mistakes\b[^\n]{0,90}$/;
    function isBlock(el) {
      const tag = el.tagName;
      if (BLOCK_TAGS.has(tag)) return true;
      if (INLINE_TAGS.has(tag)) return false;
      const d = getComputedStyle(el).display;
      return !(d === "inline" || d.startsWith("inline-") || d === "contents");
    }
    function collectBlocks(root) {
      const blocks = [];
      let cur = null;
      const open = (el) => {
        cur = { el, text: "", nodes: [] };
        blocks.push(cur);
      };
      function visit(el) {
        if (isDraft(el)) return void blocks.push(...draftBlocks(el));
        if (skipElement(el)) return;
        const mute = ownTextHidden(el);
        const block = isBlock(el);
        if (block) open(el);
        for (const child of el.childNodes) {
          if (child.nodeType === Node.TEXT_NODE) {
            const t = child.nodeValue;
            if (mute || !t || !t.trim()) continue;
            if (!cur) open(el);
            cur.nodes.push({ node: child, start: cur.text.length, end: cur.text.length + t.length });
            cur.text += t;
          } else if (child.nodeType === Node.ELEMENT_NODE) {
            if (child.tagName === "BR") {
              if (cur) cur.text += "\n";
              continue;
            }
            visit(child);
          }
        }
        if (el.shadowRoot && (relaxed || window !== window.top || wanted.length)) {
          for (const child of el.shadowRoot.childNodes) {
            if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== "STYLE" && child.tagName !== "SLOT") visit(child);
          }
        }
        if (block) cur = null;
      }
      visit(root);
      return blocks.filter((b) => b.text.trim() && !(b.text.length < 160 && CHAT_SMALL_PRINT.test(b.text)));
    }
    const mirrors = /* @__PURE__ */ new Map();
    const COPIED = [
      "fontFamily",
      "fontSize",
      "fontWeight",
      "fontStyle",
      "fontStretch",
      "fontFeatureSettings",
      "fontVariationSettings",
      "letterSpacing",
      "wordSpacing",
      "lineHeight",
      "textAlign",
      "textIndent",
      "textTransform",
      "tabSize",
      "direction",
      "paddingTop",
      "paddingRight",
      "paddingBottom",
      "paddingLeft",
      "borderTopWidth",
      "borderRightWidth",
      "borderBottomWidth",
      "borderLeftWidth"
    ];
    function placeMirror(box) {
      const m = mirrors.get(box);
      if (!m || !box.isConnected) return;
      if (m.nextSibling || m.parentElement !== box.parentElement) box.parentElement.appendChild(m);
      const c = getComputedStyle(box);
      for (const k of COPIED) m.style[k] = c[k];
      const bars = box.offsetWidth - box.clientWidth - parseFloat(c.borderLeftWidth) - parseFloat(c.borderRightWidth);
      m.style.width = box.offsetWidth - Math.max(0, bars) + "px";
      m.style.height = box.offsetHeight + "px";
      m.style.left = box.offsetLeft + "px";
      m.style.top = box.offsetTop + "px";
      const a = box.getBoundingClientRect(), b = m.getBoundingClientRect();
      if (Math.abs(a.left - b.left) > 0.5) m.style.left = box.offsetLeft + a.left - b.left + "px";
      if (Math.abs(a.top - b.top) > 0.5) m.style.top = box.offsetTop + a.top - b.top + "px";
      m.scrollTop = box.scrollTop;
    }
    function draftBlocks(box) {
      const text = box.value;
      let m = mirrors.get(box);
      if (!m) {
        m = document.createElement("div");
        m.id = "murmur-mirror";
        m.setAttribute("aria-hidden", "true");
        m.style.cssText = "position:absolute;margin:0;box-sizing:border-box;border-style:solid;border-color:transparent;background:none;color:transparent;pointer-events:none;user-select:none;overflow:hidden;white-space:pre-wrap;overflow-wrap:break-word;z-index:1;";
        box.addEventListener("scroll", () => m.scrollTop = box.scrollTop, { passive: true });
        box.addEventListener("input", () => m.style.display = "none");
        mirrors.set(box, m);
      }
      m.style.display = "";
      if (m.textContent !== text || !m.firstChild) m.textContent = text;
      placeMirror(box);
      const node = m.firstChild;
      const out = [];
      for (const p of node ? text.matchAll(/[^\n]+/g) : []) {
        if (!p[0].trim()) continue;
        const from = p.index;
        out.push({ el: m, box, text: p[0], nodes: [{ node, start: -from, end: text.length - from }] });
      }
      return out;
    }
    function showInDraft(s) {
      const box = s.block.box;
      if (!box?.isConnected) return;
      placeMirror(box);
      const r = s.range.getBoundingClientRect(), b = box.getBoundingClientRect();
      if (!r.height || r.top >= b.top + 4 && r.bottom <= b.bottom - 4) return;
      box.scrollTop += r.top - b.top - box.clientHeight * 0.3;
      mirrors.get(box).scrollTop = box.scrollTop;
    }
    const draftIndex = (list, box) => list.findIndex((s) => s.block.box === box && s.e - s.block.nodes[0].start > (box.selectionStart || 0));
    function visibleTextLength() {
      try {
        return (document.body.innerText || "").replace(/\s+/g, " ").trim().length;
      } catch {
        return 0;
      }
    }
    function paragraphTextLength(el) {
      let n = 0;
      for (const p of el.querySelectorAll("p")) n += p.textContent.length;
      return n;
    }
    function pickRoot(near = null) {
      const body = document.body;
      const bodyScore = paragraphTextLength(body) || 1;
      pageParagraphChars = bodyScore;
      const big = [];
      for (const sel of isClaudeChat() ? ["main"] : ["article", "main", '[role="main"]']) {
        for (const el of document.querySelectorAll(sel)) if (paragraphTextLength(el) >= bodyScore * 0.4) big.push(el);
      }
      return near && big.find((el) => el.contains(near)) || big[0] || body;
    }
    function makeRange(block, s, e) {
      const nodes = block.nodes;
      let sn = null, so = 0, en = null, eo = 0;
      for (const n of nodes) {
        if (n.end > s) {
          sn = n.node;
          so = Math.max(0, s - n.start);
          break;
        }
      }
      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
        if (n.start < e) {
          en = n.node;
          eo = Math.min(n.node.length, e - n.start);
          break;
        }
      }
      if (!sn || !en) return null;
      const r = document.createRange();
      try {
        r.setStart(sn, so);
        r.setEnd(en, eo);
      } catch {
        return null;
      }
      return r;
    }
    function sentencesIn(root) {
      const out = [];
      for (const block of collectBlocks(root)) {
        const heading = /^H[1-6]$/.test(block.el.tagName);
        for (const [s, e] of splitSentences(block.text)) {
          const raw = block.text.slice(s, e);
          const cut = skipRanges(raw, S.settings);
          const text = speakable(cut.length ? withoutRanges(raw, cut) : raw, { heading });
          if (!text) continue;
          const range = makeRange(block, s, e);
          if (!range) continue;
          out.push({ text, range, el: block.el, block, s, e, words: null, cut });
        }
      }
      return out;
    }
    function buildSentences(root) {
      relaxed = false;
      let out = sentencesIn(root);
      const chars = (list) => list.reduce((n, s) => n + s.text.length, 0);
      const visible = visibleTextLength();
      const inFrame = window !== window.top;
      if (inFrame ? visible > 100 && chars(out) < visible * 0.92 : visible > 400 && chars(out) < visible * 0.3) {
        relaxed = true;
        try {
          const again = sentencesIn(document.body);
          if (chars(again) > chars(out) * (inFrame ? 1.05 : 1.5)) {
            console.log(`[murmur] relaxed text pass used: ${chars(out)} -> ${chars(again)} of ${visible} visible characters`);
            out = again;
          }
        } finally {
          relaxed = false;
        }
      }
      lastRead = { got: chars(out), visible };
      return out;
    }
    let lastRead = { got: 0, visible: 0 };
    function rangesIntersect(a, b) {
      return a.compareBoundaryPoints(Range.END_TO_START, b) < 0 && a.compareBoundaryPoints(Range.START_TO_END, b) > 0;
    }
    function ensureHighlight() {
      if (S.highlight || !("highlights" in CSS)) return;
      applyHighlightTheme();
      S.highlight = new Highlight();
      S.wordHighlight = new Highlight();
      CSS.highlights.set("murmur-current", S.highlight);
      CSS.highlights.set("murmur-word", S.wordHighlight);
    }
    function pageIsDark() {
      const lum = (c) => {
        const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/.exec(c || "");
        if (!m) return null;
        if (m[4] !== void 0 && Number(m[4]) < 0.3) return null;
        return (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255;
      };
      let el = document.body;
      while (el) {
        const l = lum(getComputedStyle(el).backgroundColor);
        if (l != null) return l < 0.45;
        el = el.parentElement;
      }
      const text = lum(getComputedStyle(document.body || document.documentElement).color);
      return text != null && text > 0.55;
    }
    function applyHighlightTheme() {
      const dark = pageIsDark();
      let st = document.getElementById("murmur-hl-style");
      if (!st) {
        st = document.createElement("style");
        st.id = "murmur-hl-style";
        (document.head || document.documentElement).appendChild(st);
      }
      const word = "::highlight(murmur-word){background-color:#ffd54a!important;color:#141414!important;text-shadow:none!important}";
      const css = (dark ? "::highlight(murmur-current){background-color:rgba(255,214,74,.28)!important}" : "::highlight(murmur-current){background-color:rgba(255,214,74,.38)!important}") + word;
      if (st.textContent !== css) st.textContent = css;
    }
    try {
      matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => S.bar && applyHighlightTheme());
    } catch {
    }
    function wordRanges(i) {
      const s = S.sentences[i];
      if (!s) return [];
      if (s.words) return s.words;
      const raw = s.block.text.slice(s.s, s.e);
      const cut = s.cut || [];
      const kept = [...raw.matchAll(/\S+/g)].filter((m) => {
        let inCut = 0;
        for (const [a, z] of cut) inCut += Math.max(0, Math.min(z, m.index + m[0].length) - Math.max(a, m.index));
        return inCut * 2 <= m[0].length;
      });
      const own = alignWords(kept.map((m) => m[0]).join(" "), s.text);
      const span = [];
      for (let k = 0; k < kept.length; k++) {
        const m = kept[k];
        const w = own[k];
        if (w < 0) continue;
        const a = s.s + m.index;
        const b = a + m[0].length;
        if (span[w]) span[w][1] = b;
        else span[w] = [a, b];
      }
      const out = [];
      for (let w = 0; w < span.length; w++) out.push(span[w] ? makeRange(s.block, span[w][0], span[w][1]) : null);
      s.words = out;
      return out;
    }
    function setWord(i, w) {
      if (i !== S.current) return;
      captionWord(w);
      if (!S.wordHighlight) return;
      S.wordHighlight.clear();
      const r = wordRanges(i)[w];
      if (r) S.wordHighlight.add(r);
    }
    const CAPTION_CSS = `
    :host { all: initial; }
    .cap { position: fixed; left: 50%; top: 8px; transform: translateX(-50%); z-index: 2147483646; max-width: min(960px, 88vw);
      padding: 10px 28px 12px; border-radius: 20px; background: rgba(20,20,24,.93); color: #f6f6f8; text-align: center;
      font: 700 clamp(26px, 3.4vw, 46px)/1.25 "Segoe UI Variable Display", "Segoe UI", system-ui, -apple-system, sans-serif; letter-spacing: .01em;
      box-shadow: 0 8px 28px rgba(0,0,0,.4); cursor: grab; touch-action: none; user-select: none; text-wrap: balance; }
    .cap .w.cur { color: #ffd56b; text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 6px; }
    .cap { padding-right: 46px; padding-left: 46px; }
    .cap .x { position: absolute; top: 4px; right: 6px; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center;
      font: 400 18px/1 system-ui, sans-serif; opacity: .65; cursor: pointer; }
    .cap .x:hover { opacity: 1; background: rgba(255,255,255,.14); }
    .cap .hint { display: block; font: 13px/1.3 system-ui, sans-serif; opacity: .55; margin-top: 10px; font-weight: 400; }
  `;
    function ensureCaption() {
      if (S.cap) return S.cap;
      const host = document.createElement("div");
      host.id = "murmur-caption";
      const root = host.attachShadow({ mode: "open" });
      root.innerHTML = `<style>${CAPTION_CSS}</style><div class="cap" title="Click to pause or play"><span class="x" title="Hide the big text (it comes back next time you start reading)">\u2715</span><span class="t"></span></div>`;
      const box = root.querySelector(".cap");
      const el = root.querySelector(".t");
      let capDragged = false;
      box.addEventListener("click", () => {
        if (!capDragged) togglePlay();
      });
      {
        const place = (p) => {
          if (!p) return;
          box.style.left = Math.max(0, Math.min(window.innerWidth - 80, p.x)) + "px";
          box.style.top = Math.max(0, Math.min(window.innerHeight - 40, p.y)) + "px";
          box.style.transform = "none";
        };
        chrome.storage.local.get("capPos", ({ capPos }) => place(capPos));
        let d = null;
        box.addEventListener("pointerdown", (e) => {
          if (e.button !== 0) return;
          const r = box.getBoundingClientRect();
          d = { x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId, moved: false };
        });
        box.addEventListener("pointermove", (e) => {
          if (!d) return;
          if (!d.moved) {
            if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
            d.moved = true;
            try {
              box.setPointerCapture(d.id);
            } catch {
            }
          }
          place({ x: e.clientX - d.dx, y: e.clientY - d.dy });
        });
        const end = () => {
          if (d?.moved) {
            const r = box.getBoundingClientRect();
            chrome.storage.local.set({ capPos: { x: r.left, y: r.top } });
            capDragged = true;
            setTimeout(() => capDragged = false, 50);
          }
          d = null;
        };
        box.addEventListener("pointerup", end);
        box.addEventListener("pointercancel", end);
      }
      root.querySelector(".x").addEventListener("click", (e) => {
        e.stopPropagation();
        S.capClosed = true;
        renderCaption();
      });
      (document.body || document.documentElement).appendChild(host);
      S.cap = { host, el, box, index: -1 };
      return S.cap;
    }
    function renderCaption() {
      if (!S.settings.caption || S.capClosed || !S.bar || S.current < 0 || !S.sentences[S.current]) {
        if (S.cap) S.cap.host.style.display = "none";
        return;
      }
      const cap = ensureCaption();
      cap.host.style.display = "";
      if (cap.index === S.current) return;
      cap.index = S.current;
      cap.el.textContent = "";
      const words = S.sentences[S.current].text.split(" ").filter(Boolean);
      words.forEach((w, k) => {
        const sp = document.createElement("span");
        sp.className = "w";
        sp.dataset.w = String(k);
        sp.textContent = w;
        cap.el.appendChild(sp);
        cap.el.appendChild(document.createTextNode(" "));
      });
    }
    function captionWord(w) {
      if (!S.cap || S.cap.host.style.display === "none") return;
      S.cap.el.querySelectorAll(".w.cur").forEach((x) => x.classList.remove("cur"));
      const el = S.cap.el.querySelector(`.w[data-w="${w}"]`);
      if (el) el.classList.add("cur");
    }
    function removeCaption() {
      if (S.cap) S.cap.host.remove();
      S.cap = null;
    }
    function startWordClock(i, position, sentAt) {
      stopWordClock();
      const starts = S.sentences[i]?.starts;
      if (!starts) return;
      const base = performance.now() - Math.max(0, Date.now() - sentAt);
      let w = -1;
      const clock = { i, raf: 0, stopped: false };
      const step = () => {
        if (clock.stopped || S.current !== i) return;
        const t = position + (performance.now() - base) / 1e3 + 0.02;
        let nw = w;
        while (nw + 1 < starts.length && starts[nw + 1] <= t) nw++;
        if (nw !== w && nw >= 0) {
          w = nw;
          setWord(i, w);
        }
        clock.raf = requestAnimationFrame(step);
      };
      S.wordClock = clock;
      step();
    }
    function stopWordClock() {
      if (S.wordClock) {
        S.wordClock.stopped = true;
        cancelAnimationFrame(S.wordClock.raf);
        S.wordClock = null;
      }
    }
    function isInView(rect) {
      let top = 60;
      if (S.cap && S.cap.host.style.display !== "none") {
        const c = S.cap.box.getBoundingClientRect();
        if (c.top < window.innerHeight / 2) top = Math.max(top, c.bottom + 12);
      }
      return rect.top >= top && rect.bottom <= window.innerHeight * 0.75;
    }
    function scrollParentOf(el) {
      for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
        const st = getComputedStyle(n);
        if (/(auto|scroll|overlay)/.test(st.overflowY) && n.scrollHeight > n.clientHeight + 4) return n;
      }
      return null;
    }
    const follow = makeFollow(() => updateLocate());
    function updateLocate() {
      const b = S.bar && S.bar.$(".loc");
      if (b) b.classList.toggle("away", !follow.on);
    }
    function scrollToCurrent() {
      const s = S.sentences[S.current];
      if (!s) return;
      const rect = s.range.getBoundingClientRect();
      if (!rect.height) return;
      const want2 = Math.max(window.innerHeight * 0.33, 120);
      const scroller = scrollParentOf(s.range.startContainer.parentElement || s.el);
      if (scroller) scroller.scrollBy({ top: rect.top - want2, behavior: "smooth" });
      else window.scrollBy({ top: rect.top - want2, behavior: "smooth" });
    }
    function setCurrent(i) {
      S.current = i;
      ensureHighlight();
      if (S.highlight) S.highlight.clear();
      if (S.wordHighlight) S.wordHighlight.clear();
      const s = S.sentences[i];
      if (!s) return;
      if (S.highlight) S.highlight.add(s.range);
      if (s.block.box) showInDraft(s);
      const rect = s.range.getBoundingClientRect();
      if (rect.height) {
        const inView = isInView(rect);
        if (!follow.on && inView) follow.set(true);
        if (follow.on && !inView) scrollToCurrent();
      }
      renderCaption();
      updateBar();
    }
    function clearHighlight() {
      stopWordClock();
      if (S.highlight) S.highlight.clear();
      if (S.wordHighlight) S.wordHighlight.clear();
      S.current = -1;
      renderCaption();
    }
    function isGoogleDoc() {
      return location.hostname === "docs.google.com" && /^\/document\//.test(location.pathname);
    }
    function selectionPlan(selRange, onlySelection = false) {
      const root = pickRoot(selRange.startContainer);
      allowBox = composerOf(selRange.startContainer);
      try {
        let all = buildSentences(document.body);
        let hit = all.filter((s) => rangesIntersect(s.range, selRange));
        if (!hit.length) {
          const node = selRange.startContainer;
          if (want(node.nodeType === Node.TEXT_NODE ? node.parentElement : node)) {
            all = buildSentences(document.body);
            hit = all.filter((s) => rangesIntersect(s.range, selRange));
          }
        }
        if (!hit.length) return { sentences: all, startIndex: 0 };
        if (onlySelection) return { sentences: hit, startIndex: 0 };
        const pool = root === document.body ? all : root.contains(selRange.startContainer) ? buildSentences(root) : all;
        const idx = pool.findIndex((s) => rangesIntersect(s.range, selRange));
        if (idx >= 0) return { sentences: pool, startIndex: idx };
        return { sentences: hit, startIndex: 0 };
      } finally {
        allowBox = null;
      }
    }
    function start(mode) {
      hidePill();
      note(`start (${mode})${retired ? " BUT this copy has stepped aside" : ""}; bar ${S.bar ? S.bar.host.isConnected ? "up" : "lost from page" : "none"}; state ${S.state}`);
      if (document.contentType === "application/pdf") {
        toBg({ type: "content:open-pdf", url: location.href });
        return;
      }
      if (isGoogleDoc()) {
        showBar();
        setState("loading", "Opening this Google Doc in the Murmur reader\u2026");
        toBg({ type: "content:open-gdoc", url: location.href, title: document.title }, (res) => {
          if (res?.error) setState("error", res.error);
          else hideBar();
        });
        return;
      }
      const sel = window.getSelection();
      const selRange = sel && !sel.isCollapsed && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
      if ((mode === "selection" || mode === "selection-only") && !selRange) mode = "from-click";
      if (mode === "page" && selRange && selRange.toString().trim().length > 0) mode = "selection";
      if (mode === "page" && !selRange && S.lastTextClick && Date.now() - S.lastTextClick.at < 6e5 && S.lastTextClick.el.isConnected && !isComposer(S.lastTextClick.el)) {
        mode = "from-click";
        S.lastClickTarget = S.lastTextClick.el;
      }
      S.lastTextClick = null;
      if (mode === "page" && !selRange && isClaudeChat()) {
        const replies = document.querySelectorAll(CLAUDE_MSG);
        if (replies.length) return readClaudeMessage(replies[replies.length - 1]);
      }
      let sentences;
      let startIndex = 0;
      if (mode === "selection" || mode === "selection-only") {
        ({ sentences, startIndex } = selectionPlan(selRange, mode === "selection-only"));
      } else {
        leftOut = [];
        const near = mode === "from-click" ? S.lastClickTarget : null;
        const root = pickRoot(near);
        sentences = buildSentences(root);
        const skipped = leftOut;
        leftOut = null;
        if (mode === "from-click" && S.lastClickTarget) {
          const target = S.lastClickTarget;
          const find = () => isDraft(target) ? draftIndex(sentences, target) : sentences.findIndex((s) => target.contains(s.range.startContainer) || s.el.contains(target));
          let idx = find();
          if (idx < 0 && (want(target) || !root.contains(target))) {
            sentences = buildSentences(document.body);
            idx = find();
          }
          note(`found ${lastRead.got} of ${lastRead.visible} letters on show${skipped.length ? "; left out: " + skipped.join(", ") : ""}`);
          if (idx >= 0) startIndex = idx;
          else {
            const y = target.getBoundingClientRect().top;
            const below = sentences.findIndex((s) => s.range.getBoundingClientRect().top >= y - 4);
            if (below >= 0) startIndex = below;
          }
        } else note(`found ${lastRead.got} of ${lastRead.visible} letters on show${skipped.length ? "; left out: " + skipped.join(", ") : ""}`);
      }
      beginReading(sentences, startIndex);
    }
    function togglePlay() {
      if (S.starting && S.sent !== S.starting) {
        S.wantPaused = !S.wantPaused;
        setState(S.wantPaused ? "paused" : "loading", S.wantPaused ? "" : "Starting\u2026");
        return;
      }
      toBg({ type: "content:toggle" });
    }
    function beginReading(sentences, startIndex = 0) {
      if (!alive()) {
        showBar();
        setState("error", "Murmur was updated. Refresh this page (F5), then try again.");
        return;
      }
      if (!sentences.length) {
        note("found no text to read");
        showBar();
        setState("error", "I couldn't find any text to read on this page");
        return;
      }
      S.sentences = sentences;
      S.wantPaused = false;
      eta.pause();
      clearHighlight();
      showBar();
      setState("loading", "Starting\u2026");
      sendRead(sentences, startIndex);
    }
    function sendRead(sentences, startIndex) {
      S.starting = sentences;
      const breaks = sentences.map(
        (s, i) => /^H[1-6]$/.test(s.el.tagName) ? "heading" : sentences[i + 1]?.block !== s.block ? "paragraph" : "sentence"
      );
      languagesFor(sentences).then((langs) => {
        if (S.sentences !== sentences) return;
        S.sent = sentences;
        toBg({ type: "content:read", sentences: sentences.map((s) => s.text), breaks, langs, startIndex, paused: !!S.wantPaused }, (res) => {
          if (S.starting === sentences) {
            S.starting = null;
            if (S.wantPaused) setState("paused", "");
            S.wantPaused = false;
          }
          if (chrome.runtime.lastError) setState("error", chrome.runtime.lastError.message);
          else if (res?.error) setState("error", res.error);
        });
      });
    }
    function continueIfPageGrew() {
      const last = S.sentences[S.sentences.length - 1];
      if (!last || !S.bar) return;
      if (isClaudeChat()) return;
      setTimeout(() => {
        if (S.state !== "idle" || !S.bar) return;
        showBar();
        let fresh;
        try {
          fresh = buildSentences(pickRoot(last.el.isConnected ? last.el : null));
        } catch {
          return;
        }
        const tail = S.sentences.slice(-2).map((s) => s.text);
        let at = -1;
        for (let k = fresh.length - 1; k >= 0; k--) {
          if (fresh[k].text === tail[tail.length - 1] && (tail.length < 2 || fresh[k - 1]?.text === tail[0])) {
            at = k;
            break;
          }
        }
        note(`page changed after finishing: ${fresh.length} sentence(s) now, old ending ${at < 0 ? "gone" : "found at " + at}`);
        if (at < 0) {
          const old = new Set(S.sentences.map((x) => x.text));
          const firstNew = fresh.findIndex((x) => !old.has(x.text));
          if (firstNew < 0) return;
          at = firstNew - 1;
        }
        if (at + 1 >= fresh.length) return;
        console.log(`[murmur] page grew: ${fresh.length - at - 1} new sentence(s) after the last one read; carrying on`);
        S.sentences = fresh;
        eta.pause();
        clearHighlight();
        setState("loading", "Carrying on with the new part\u2026");
        sendRead(fresh, at + 1);
      }, 900);
    }
    let growWatch = null;
    let growTimer = 0;
    let growUntil = 0;
    function watchForGrowth() {
      growUntil = Date.now() + 10 * 60 * 1e3;
      if (growWatch) return;
      growWatch = new MutationObserver(() => {
        if (S.state !== "idle" || !S.bar || S.current >= 0 || Date.now() > growUntil || growTimer) return;
        growTimer = setTimeout(() => {
          growTimer = 0;
          if (S.state === "idle" && S.bar && S.current < 0 && S.sentences.length) continueIfPageGrew();
        }, 1200);
      });
      growWatch.observe(document.body, { subtree: true, childList: true, characterData: true });
    }
    async function languagesFor(sentences) {
      if (!S.settings.autoLanguage) return sentences.map(() => "en");
      const indexOf = /* @__PURE__ */ new Map();
      const items = sentences.map((s) => {
        if (!indexOf.has(s.block)) indexOf.set(s.block, indexOf.size);
        const attr = (s.el.closest("[lang]")?.getAttribute("lang") || "").slice(0, 2).toLowerCase();
        return { text: s.text, block: indexOf.get(s.block), attr: attr || null };
      });
      const pageLang = (document.documentElement.lang || "").slice(0, 2).toLowerCase() || null;
      const res = await new Promise((done) => {
        const giveUp = setTimeout(() => done(null), 8e3);
        toBg({ type: "content:langs", items, pageLang }, (r) => {
          clearTimeout(giveUp);
          done(r);
        });
      });
      const langs = Array.isArray(res?.langs) && res.langs.length === sentences.length ? res.langs : null;
      const fallback = SUPPORTED.includes(pageLang) ? pageLang : "en";
      if (!langs) {
        note(`could not work out the languages (${res?.error || "no answer"}); reading as ${fallback}`);
        return sentences.map(() => fallback);
      }
      const counts = {};
      let mixed = 0;
      for (const l of langs) {
        const m = typeof l === "string" ? l : l?.main || fallback;
        counts[m] = (counts[m] || 0) + 1;
        if (typeof l !== "string") mixed++;
      }
      note("languages: " + Object.entries(counts).map(([l, n]) => `${l} ${n}`).join(", ") + (mixed ? `; ${mixed} with foreign words inside` : ""));
      return Promise.all(
        sentences.map(async (s, i) => {
          const got = langs[i] || fallback;
          const main = typeof got === "string" ? got : got.main || fallback;
          const found = typeof got === "string" ? null : got.words;
          const marked = main === "en" ? await italicLanguageHints(s).catch(() => null) : null;
          if (!found && !marked) return main;
          const n = s.text.split(" ").filter(Boolean).length;
          const words = [];
          for (let k = 0; k < n; k++) words.push(marked && marked[k] || found && found[k] || null);
          return { main, words };
        })
      );
    }
    const EM = "em, i, cite, dfn, [lang]:not(html):not(body)";
    async function italicLanguageHints(s) {
      if (!s.el.querySelector(EM) && !s.el.closest(EM)) return null;
      const raw = s.block.text.slice(s.s, s.e);
      const spoken = s.text.split(" ").filter(Boolean);
      const words = [];
      const re = /\S+/g;
      let m;
      while (m = re.exec(raw)) words.push({ text: m[0], a: s.s + m.index, b: s.s + m.index + m[0].length });
      if (words.length !== spoken.length) return null;
      const marks = words.map((w) => {
        const r = makeRange(s.block, w.a, w.b);
        const node = r?.startContainer;
        const el = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
        const hit = el?.closest(EM);
        if (!hit) return null;
        const attr = (hit.closest("[lang]:not(html):not(body)")?.getAttribute("lang") || "").slice(0, 2).toLowerCase();
        return { el: hit, lang: attr && attr !== "en" && SUPPORTED.includes(attr) ? attr : null };
      });
      const hints = new Array(words.length).fill(null);
      let any = false;
      const asks = [];
      const say = (from, to) => words.slice(from, to).map((w) => w.text).join(" ");
      for (let i = 0; i < words.length; ) {
        if (!marks[i]) {
          i++;
          continue;
        }
        let j = i;
        while (j < words.length && marks[j] && marks[j].el === marks[i].el) j++;
        if (marks[i].lang) {
          hints.fill(marks[i].lang, i, j);
          any = true;
        } else asks.push({ i, j, text: say(i, j), pre: say(0, i), post: say(j), before: s.block.text.slice(Math.max(0, s.s - 300), s.s).replace(/\s+/g, " ").trim() });
        i = j;
      }
      if (asks.length) {
        const r = await new Promise((done) => {
          const giveUp = setTimeout(() => done(null), 3e3);
          toBg({ type: "content:phrase", items: asks.map(({ text, pre, post, before }) => ({ text, pre, post, before })) }, (x) => {
            clearTimeout(giveUp);
            done(x);
          });
        });
        for (const [n, a] of asks.entries()) {
          const got = r?.langs?.[n];
          const lang = got?.lang || (got?.sure ? null : phraseLanguage(a.text.replace(/[.,;:!?]+$/, "")));
          if (!lang) continue;
          hints.fill(lang, a.i, a.j);
          any = true;
        }
      }
      return any ? hints : null;
    }
    function seek(i, word) {
      toBg({ type: "content:seek", index: i, word: word || 0 }, (res) => {
        if (res?.notReading && S.sentences[i]) beginReading(S.sentences, i);
      });
    }
    const CLAUDE_MSG = '[data-testid="assistant-message"]';
    const claude = { streaming: /* @__PURE__ */ new Set(), done: /* @__PURE__ */ new Set(), scanTimer: 0, readTimer: 0 };
    function isClaudeChat() {
      if (location.hostname === "claude.ai") return true;
      return /^(127\.0\.0\.1|localhost)$/.test(location.hostname) && document.documentElement.dataset.murmurSite === "claude";
    }
    function claudeMessage(key, fallback) {
      return key && document.querySelector(`${CLAUDE_MSG}[data-turn-key="${CSS.escape(key)}"]`) || fallback;
    }
    function replyBodies(msg) {
      const isStatus = (c) => /^\s*(thought|thinking|searched|reading|ran|used|viewed)\b[^.]{0,60}$/i.test(c.textContent || "") && !c.querySelector("p, li, pre");
      const parts = [...msg.children].filter((c) => c.tagName === "DIV" && !c.querySelector('[data-testid="message-actions"]') && !isStatus(c));
      return parts.length ? parts : [msg];
    }
    function readElement(roots) {
      roots = Array.isArray(roots) ? roots : [roots];
      hidePill();
      pageParagraphChars = roots.reduce((n, r) => n + (paragraphTextLength(r) || 0), 0) || 1;
      relaxed = false;
      const hasText = (c) => [c, ...c.querySelectorAll("textarea")].some(isDraft) || c.querySelector("p, li, h1, h2, h3, h4, h5, h6, pre, blockquote, td, th") || /^(P|LI|H[1-6]|PRE|BLOCKQUOTE|TABLE|UL|OL)$/.test(c.tagName);
      let sentences = [];
      for (const root of roots) {
        const parts = [...root.children].filter(hasText);
        const mine = [];
        for (const part of parts) mine.push(...sentencesIn(part));
        sentences.push(...mine.length ? mine : sentencesIn(root));
      }
      beginReading(sentences, 0);
    }
    function readClaudeMessage(msg) {
      const el = claudeMessage(msg.getAttribute("data-turn-key"), msg);
      if (!el || !el.isConnected) return;
      readElement(replyBodies(el));
    }
    const READ_BTN_CSS = `
    :host { all: initial; display: inline-flex; align-items: center; margin-left: 8px; vertical-align: middle; }
    button { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px 4px 8px; border-radius: 999px;
      background: #6d5dfc; color: #fff; font: 600 12px/1 system-ui, -apple-system, "Segoe UI", sans-serif; white-space: nowrap; }
    button:hover { background: #8577ff; }
    .tri { font-size: 10px; }
  `;
    function addReadButton(msg) {
      if (retired || !alive()) return;
      const old = msg.querySelector(".murmur-read");
      if (old && old.dataset.copy === COPY) return;
      old?.remove();
      const row = msg.querySelector('[data-testid="message-actions"]');
      if (!row) return;
      const host = document.createElement("span");
      host.className = "murmur-read";
      host.dataset.copy = COPY;
      const root = host.attachShadow({ mode: "open" });
      root.innerHTML = `<style>${READ_BTN_CSS}</style><button title="Read this reply out loud"><span class="tri">&#9654;</span>Read</button>`;
      root.querySelector("button").addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        readClaudeMessage(msg);
      });
      row.appendChild(host);
    }
    function scanClaude() {
      if (retired || !alive()) return;
      for (const msg of document.querySelectorAll(CLAUDE_MSG)) {
        const key = msg.getAttribute("data-turn-key") || "";
        if (msg.getAttribute("data-is-streaming") === "true") {
          if (key) claude.streaming.add(key);
          continue;
        }
        addReadButton(msg);
        if (key && claude.streaming.has(key)) {
          claude.streaming.delete(key);
          if (S.settings.autoReadClaude === false || claude.done.has(key)) continue;
          clearTimeout(claude.readTimer);
          const tryRead = (n) => {
            const el = claudeMessage(key, msg);
            if (!el?.isConnected || el.getAttribute("data-is-streaming") === "true") return;
            if (document.querySelector(`${CLAUDE_MSG}[data-is-streaming="true"]`)) return;
            if (!el.querySelector('[data-testid="message-actions"]') && n < 8) {
              claude.readTimer = setTimeout(() => tryRead(n + 1), 500);
              return;
            }
            claude.done.add(key);
            if (document.visibilityState !== "visible" || !document.hasFocus()) {
              console.log("[murmur] reply finished while you were elsewhere: not read aloud");
              return;
            }
            readClaudeMessage(el);
          };
          claude.readTimer = setTimeout(() => tryRead(0), 700);
        }
      }
    }
    function watchClaude() {
      if (!isClaudeChat()) return;
      const mo = new MutationObserver(() => {
        if (claude.scanTimer) return;
        claude.scanTimer = setTimeout(() => {
          claude.scanTimer = 0;
          scanClaude();
        }, 150);
      });
      mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-is-streaming"] });
      scanClaude();
    }
    watchClaude();
    document.addEventListener(
      "click",
      (e) => {
        if (!S.bar || S.bar.host.style.display === "none") return;
        if (S.bar.host.contains(e.target)) return;
        if (S.pill && S.pill.host.contains(e.target)) return;
        if (e.target.closest?.(".murmur-read")) return;
        const picked = window.getSelection();
        if (picked && !picked.isCollapsed && picked.toString().trim().length > 1) return;
        if (isDraft(e.target)) {
          const i2 = S.state === "playing" ? draftIndex(S.sentences, e.target) : -1;
          if (i2 >= 0) seek(i2);
          return;
        }
        if (!e.altKey && e.target.closest?.("a, button, input, textarea, select, [contenteditable], summary, label, video, audio")) return;
        const pos = document.caretPositionFromPoint?.(e.clientX, e.clientY);
        if (!pos || !pos.offsetNode) return;
        const inRange = (r) => {
          try {
            return r && r.isPointInRange(pos.offsetNode, pos.offset);
          } catch {
            return false;
          }
        };
        const i = S.sentences.findIndex((s) => inRange(s.range));
        if (i < 0) {
          const node = pos.offsetNode;
          const around = node.parentElement?.closest("p, li, h1, h2, h3, h4, h5, h6, blockquote, td, dd, div, section, article") || node.parentElement;
          if (node.nodeType === Node.TEXT_NODE && node.nodeValue.trim().length >= 2 && (around?.innerText || "").trim().length >= 20) {
            S.lastClickTarget = node.parentElement;
            start("from-click");
          }
          return;
        }
        if (e.altKey) {
          e.preventDefault();
          e.stopPropagation();
          const w = wordRanges(i).findIndex(inRange);
          seek(i, w >= 0 ? w : 0);
        } else seek(i);
      },
      true
    );
    const BAR_CSS = `
    :host { all: initial; }
    .bar { position: fixed; right: 20px; bottom: 20px; z-index: 2147483647; display: flex; align-items: center; gap: 2px;
      padding: 4px 6px 4px 8px; background: #1f1f24; color: #f3f3f5; border-radius: 999px;
      box-shadow: 0 8px 28px rgba(0,0,0,.4); font: 13px/1.2 system-ui, -apple-system, "Segoe UI", sans-serif; user-select: none; cursor: grab; touch-action: none; }
    .bar.dragging { cursor: grabbing; }
    .grip { opacity: .45; font-size: 12px; letter-spacing: -3px; padding: 0 2px 0 0; }
    button { all: unset; cursor: pointer; width: 28px; height: 28px; display: grid; place-items: center; border-radius: 50%; font-size: 12px; }
    button:hover { background: rgba(255,255,255,.14); }
    button.play { width: 34px; height: 34px; background: #6d5dfc; color: #fff; font-size: 14px; }
    button.play:hover { background: #8577ff; }
    .status { max-width: 170px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; opacity: .9; padding: 0 6px; }
    .status.err { color: #ff9a9a; opacity: 1; white-space: normal; max-width: 360px; }
    select { all: unset; cursor: pointer; padding: 6px 8px; border-radius: 8px; background: rgba(255,255,255,.12); font-size: 13px; }
    select option { color: #111; }
    .spd { display: flex; align-items: center; gap: 4px; cursor: default; }
    .spd { gap: 0; background: rgba(255,255,255,.08); border-radius: 999px; padding: 0 2px; }
    .spd button { font-size: 17px; font-weight: 600; width: 30px; height: 30px; }
    .spd button:disabled { opacity: .3; cursor: default; background: none; }
    .spd .sv { min-width: 42px; text-align: center; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; }
    .x { opacity: .75; }
    .gear { opacity: .8; font-size: 14px; }
    button.cc { width: auto; padding: 0 9px; border-radius: 8px; font: 700 12px/1 system-ui, sans-serif; letter-spacing: .5px; border: 1.5px solid rgba(255,255,255,.35); height: 22px; }
    button.cc.on { background: #6d5dfc; color: #fff; border-color: #6d5dfc; }
    button.loc { font-size: 17px; opacity: .55; }
    button.loc.away { opacity: 1; background: #6d5dfc; color: #fff; }
    button.auto { width: auto; padding: 0 9px; border-radius: 8px; font: 600 12px/1 system-ui, sans-serif; white-space: nowrap; border: 1.5px solid rgba(255,255,255,.35); height: 22px; opacity: .8; }
    button.auto.on { background: #6d5dfc; color: #fff; border-color: #6d5dfc; opacity: 1; }
  `;
    function showBar() {
      applyHighlightTheme();
      if (retired) return;
      hideWaiting();
      if (S.bar) {
        if (!S.bar.host.isConnected) (document.body || document.documentElement).appendChild(S.bar.host);
        return;
      }
      for (const old of document.querySelectorAll("#murmur-player")) old.remove();
      const host = document.createElement("div");
      host.id = "murmur-player";
      const root = host.attachShadow({ mode: "open" });
      root.innerHTML = `
      <style>${BAR_CSS}</style>
      <div class="bar" role="region" aria-label="Murmur player" title="Drag to move">
        <span class="grip">&#8942;&#8942;</span>
        <button class="prev" title="Back one sentence">&#9198;</button>
        <button class="play" title="Pause or play">&#9654;</button>
        <button class="next" title="Forward one sentence">&#9197;</button>
        <button class="loc" title="Go back to where it is reading">&#8982;</button>
        <span class="status"></span>
        <button class="cc" title="Big text: show the sentence being read large on the screen">CC</button>
        ${isClaudeChat() ? '<button class="auto" title="Read each new reply from Claude out loud as soon as it arrives. Click to turn this off or on.">Auto-read</button>' : ""}
        <span class="spd" title="Speed: tap \u2212 for slower, + for faster (hold to keep going)"><button class="sm" aria-label="Slower">\u2212</button><span class="sv"></span><button class="sp" aria-label="Faster">+</button></span>
        <button class="gear" title="Voice and settings">&#9881;</button>
        <button class="x" title="Stop and close">&#10005;</button>
      </div>`;
      const $ = (s) => root.querySelector(s);
      $(".gear").onclick = () => toBg({ type: "content:open-settings" });
      $(".prev").onclick = () => toBg({ type: "content:prev" });
      $(".next").onclick = () => {
        if (S.state === "idle" && S.current < 0 && S.sentences.length) return continueIfPageGrew();
        toBg({ type: "content:next" });
      };
      $(".play").onclick = () => togglePlay();
      $(".loc").onclick = () => {
        follow.set(true);
        scrollToCurrent();
      };
      $(".x").onclick = () => {
        toBg({ type: "content:close" });
        hideBar();
      };
      $(".cc").onclick = () => {
        S.settings.caption = !S.settings.caption;
        S.capClosed = false;
        chrome.storage.sync.set({ caption: S.settings.caption });
        renderCaption();
        updateBar();
      };
      const auto = $(".auto");
      if (auto) {
        auto.onclick = () => {
          S.settings.autoReadClaude = S.settings.autoReadClaude === false;
          chrome.storage.sync.set({ autoReadClaude: S.settings.autoReadClaude });
          updateBar();
        };
      }
      const speed = speedButtons({
        minus: $(".sm"),
        plus: $(".sp"),
        label: $(".sv"),
        get: () => S.settings.speed || 1,
        set: (v) => {
          S.settings.speed = v;
          const s = { ...S.settings, speed: v };
          chrome.storage.sync.set({ speed: v });
          toBg({ type: "settings-changed", settings: s });
          updateBar();
        }
      });
      (document.body || document.documentElement).appendChild(host);
      S.bar = { host, root, $, speed };
      toBg({ type: "content:bar" });
      makeDraggable($(".bar"));
      updateBar();
    }
    const WAIT_CSS = `
    .bar { padding: 4px 4px 4px 8px; }
    button.read { width: auto; height: 32px; padding: 0 14px; border-radius: 999px; background: #6d5dfc; color: #fff; font: 600 13px/32px system-ui, -apple-system, "Segoe UI", sans-serif; display: block; }
    button.read:hover { background: #8577ff; }
    @media print { .bar { display: none; } }
  `;
    function showWaiting() {
      if (retired || S.bar || S.starting || S.waiting?.isConnected) return;
      const host = document.createElement("div");
      host.id = "murmur-waiting";
      const root = host.attachShadow({ mode: "open" });
      root.innerHTML = `
      <style>${BAR_CSS}${WAIT_CSS}</style>
      <div class="bar" role="region" aria-label="Murmur" title="Drag to move">
        <span class="grip">&#8942;&#8942;</span>
        <button class="read" title="Read this page out loud (Alt+R). Starts at the words you last clicked.">&#9654;&ensp;Read</button>
        <button class="x" title="Put Murmur away on every tab">&#10005;</button>
      </div>`;
      const read = root.querySelector(".read");
      root.addEventListener("mousedown", (e) => e.target.closest("button") && e.preventDefault());
      read.onclick = () => {
        const label = read.innerHTML;
        read.textContent = "Opening\u2026";
        toBg({ type: "content:read-here" }, () => read.innerHTML = label);
      };
      root.querySelector(".x").onclick = () => {
        toBg({ type: "content:close" });
        hideWaiting();
      };
      (document.body || document.documentElement).appendChild(host);
      S.waiting = host;
      makeDraggable(root.querySelector(".bar"));
    }
    function hideWaiting() {
      S.waiting?.remove();
      S.waiting = null;
    }
    function hello() {
      if (window.top !== window || retired) return;
      if (document.visibilityState !== "visible") return document.addEventListener("visibilitychange", hello, { once: true });
      toBg({ type: "content:hello" }, (res) => res?.follow ? showWaiting() : hideWaiting());
    }
    function placeBar(bar, x, y) {
      const w = bar.offsetWidth || 320;
      const h = bar.offsetHeight || 60;
      x = Math.max(4, Math.min(window.innerWidth - w - 4, x));
      y = Math.max(4, Math.min(window.innerHeight - h - 4, y));
      bar.style.left = x + "px";
      bar.style.top = y + "px";
      bar.style.right = "auto";
      bar.style.bottom = "auto";
      return { x, y };
    }
    function makeDraggable(bar) {
      chrome.storage.local.get("barPos", ({ barPos }) => {
        if (barPos && typeof barPos.x === "number") placeBar(bar, barPos.x, barPos.y);
      });
      let drag = null;
      bar.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || e.target.closest("button, select, option, input, .spd")) return;
        const r = bar.getBoundingClientRect();
        drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
        bar.setPointerCapture(e.pointerId);
        bar.classList.add("dragging");
        e.preventDefault();
      });
      bar.addEventListener("pointermove", (e) => {
        if (!drag) return;
        drag.moved = true;
        drag.pos = placeBar(bar, e.clientX - drag.dx, e.clientY - drag.dy);
      });
      const end = (e) => {
        if (!drag) return;
        bar.classList.remove("dragging");
        if (drag.moved && drag.pos) chrome.storage.local.set({ barPos: drag.pos });
        drag = null;
      };
      bar.addEventListener("pointerup", end);
      bar.addEventListener("pointercancel", end);
    }
    window.addEventListener("resize", () => {
      const bar = (S.bar?.root || S.waiting?.shadowRoot)?.querySelector(".bar");
      if (bar?.style.left) placeBar(bar, parseFloat(bar.style.left), parseFloat(bar.style.top));
    });
    function hideBar() {
      if (!S.bar) return;
      S.bar.host.remove();
      S.bar = null;
      for (const m of mirrors.values()) m.remove();
      mirrors.clear();
      S.capClosed = false;
      removeCaption();
      clearHighlight();
      S.state = "idle";
      S.sentences = [];
      S.starting = null;
    }
    const eta = makeEta();
    function remainingChars() {
      let n = 0;
      for (let k = Math.max(0, S.current); k < S.sentences.length; k++) n += S.sentences[k].text.length;
      return n;
    }
    function updateBar() {
      if (!S.bar) return;
      const { $ } = S.bar;
      S.bar.host.style.display = S.state === "idle" && !S.settings.floatButtons ? "none" : "";
      const play = $(".play");
      play.innerHTML = S.state === "playing" ? "&#10074;&#10074;" : "&#9654;";
      const status = $(".status");
      status.classList.toggle("err", S.state === "error");
      let text = S.detail;
      const bar = $(".bar");
      bar.dataset.sentence = String(S.current + 1);
      bar.dataset.count = String(S.sentences.length);
      bar.title = S.current >= 0 ? `Sentence ${S.current + 1} of ${S.sentences.length}. Drag to move.` : "Drag to move";
      if (S.state === "playing" || S.state === "paused") {
        const left = S.current >= 0 ? formatLeft(eta.secondsLeft(remainingChars(), S.settings.speed || 1)) : "";
        text = S.state === "paused" ? `Paused${left ? " \xB7 " + left : ""}` : left || "Reading";
        const done = S.sentences.length ? Math.max(0, S.current) / S.sentences.length : 0;
        bar.style.background = `linear-gradient(90deg, rgba(109,93,252,.42) ${(done * 100).toFixed(1)}%, transparent ${(done * 100).toFixed(1)}%), #1f1f24`;
      } else {
        if (S.state === "buffering") text = "Starting\u2026";
        else if (S.state === "idle") text = S.detail || "Ready";
        if (S.state !== "buffering") bar.style.background = "";
      }
      status.textContent = text;
      play.title = S.state === "playing" ? "Pause" : "Play";
      $(".cc").classList.toggle("on", !!S.settings.caption);
      const auto = $(".auto");
      if (auto) {
        const on = S.settings.autoReadClaude !== false;
        auto.classList.toggle("on", on);
        auto.textContent = on ? "Auto-read on" : "Auto-read off";
      }
    }
    function setState(state, detail) {
      S.state = state;
      S.detail = detail || "";
      updateBar();
    }
    const PILL_CSS = `
    :host { all: initial; }
    button { all: unset; position: fixed; z-index: 2147483647; cursor: pointer; display: flex; align-items: center; gap: 6px;
      padding: 7px 12px 7px 10px; border-radius: 999px; background: #6d5dfc; color: #fff;
      font: 600 14px/1 system-ui, -apple-system, "Segoe UI", sans-serif; box-shadow: 0 4px 16px rgba(0,0,0,.28); }
    button:hover { background: #8577ff; }
    .tri { font-size: 13px; }
  `;
    function composerOf(node) {
      const el = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
      const box = el?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"], [role="textbox"]');
      if (!box || isDraft(box)) return null;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(box.tagName)) return box;
      let root = box;
      while (root.parentElement?.isContentEditable) root = root.parentElement;
      const labelled = (e) => e.hasAttribute("aria-label") || e.hasAttribute("placeholder") || e.hasAttribute("data-placeholder") || e.hasAttribute("aria-placeholder");
      if (labelled(root) || labelled(box) || root.querySelector("[data-placeholder]") || root.closest("form")) return root;
      return null;
    }
    const isComposer = (node) => !!composerOf(node);
    function isDraft(el) {
      return el?.tagName === "TEXTAREA" && !!el.value.trim() && !!el.closest(CLAUDE_MSG) && !el.closest("form") && el.checkVisibility();
    }
    const KEY_USERS = 'input, textarea, select, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"], [role="textbox"], [role="combobox"], [role="slider"], [role="listbox"], [role="menu"], [role="menubar"], [role="tablist"], [role="tree"], [role="grid"], [role="radiogroup"], [role="spinbutton"], [role="application"], video, audio';
    window.addEventListener(
      "keydown",
      (e) => {
        const arrow = e.key === "ArrowLeft" ? "content:prev" : e.key === "ArrowRight" ? "content:next" : "";
        if (!arrow && e.code !== "Space" || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.isComposing) return;
        if (retired || !S.bar || S.bar.host.style.display === "none" || !["playing", "paused", "buffering", "loading"].includes(S.state)) return;
        const at = e.composedPath()[0];
        const user = at?.closest?.(KEY_USERS);
        if (user) {
          const empty = arrow && isComposer(user) && !/^(INPUT|SELECT|VIDEO|AUDIO)$/.test(user.tagName) && !(user.value ?? user.textContent ?? "").trim();
          if (!empty) return;
        } else if (!arrow && at?.closest?.('a, button, summary, [role="button"], [role="link"], [role="checkbox"], [role="switch"], [role="tab"], [role="menuitem"], [role="option"]') && !S.bar.host.contains(at)) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.repeat) return;
        if (arrow) toBg({ type: arrow });
        else togglePlay();
      },
      true
    );
    function showPill(rect) {
      if (!S.pill) {
        const host = document.createElement("div");
        host.id = "murmur-select";
        const root = host.attachShadow({ mode: "open" });
        root.innerHTML = `<style>${PILL_CSS}</style><button title="Read this out loud"><span class="tri">&#9654;</span>Read</button>`;
        const btn = root.querySelector("button");
        btn.addEventListener("mousedown", (e) => e.preventDefault());
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          start("selection");
        });
        (document.body || document.documentElement).appendChild(host);
        S.pill = { host, btn };
      }
      const w = 86, h = 32;
      let left = Math.min(window.innerWidth - w - 8, Math.max(8, rect.right + 6));
      let top = rect.bottom + 8;
      if (top + h > window.innerHeight - 8) top = Math.max(8, rect.top - h - 8);
      S.pill.btn.style.left = left + "px";
      S.pill.btn.style.top = top + "px";
      S.pill.host.style.display = "";
    }
    function hidePill() {
      if (S.pill) S.pill.host.style.display = "none";
    }
    function maybeShowPill() {
      if (!S.settings.floatButtons) return hidePill();
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return hidePill();
      const text = sel.toString().trim();
      if (text.length < 2 || !/[\p{L}\p{N}]/u.test(text)) return hidePill();
      const range = sel.getRangeAt(0);
      if (isComposer(range.startContainer) || isComposer(range.endContainer)) return hidePill();
      if (S.bar && S.bar.host.contains(range.commonAncestorContainer)) return hidePill();
      const rects = range.getClientRects();
      const rect = rects[rects.length - 1] || range.getBoundingClientRect();
      if (!rect || !rect.width && !rect.height) return hidePill();
      showPill(rect);
    }
    let pillTimer = 0;
    const schedulePill = () => {
      clearTimeout(pillTimer);
      pillTimer = setTimeout(maybeShowPill, 120);
    };
    document.addEventListener("mouseup", (e) => {
      if (S.pill && S.pill.host.contains(e.target)) return;
      schedulePill();
    }, true);
    document.addEventListener("touchend", schedulePill, true);
    document.addEventListener("keyup", (e) => {
      if (e.shiftKey || e.key === "Shift") schedulePill();
    }, true);
    document.addEventListener("selectionchange", () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) hidePill();
    });
    window.addEventListener("scroll", hidePill, { passive: true, capture: true });
    function extractDoc() {
      const blocks = [];
      for (const b of collectBlocks(pickRoot())) {
        const tag = b.el.tagName;
        const kind = /^H[1-6]$/.test(tag) ? "h" : tag === "LI" ? "li" : tag === "PRE" ? "pre" : "p";
        const text = kind === "pre" ? b.text : b.text.replace(/\s+/g, " ").trim();
        if (text) blocks.push({ kind, level: kind === "h" ? Number(tag[1]) : void 0, text });
      }
      return { title: document.title || location.hostname, url: location.href, blocks };
    }
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      switch (msg?.type) {
        case "start":
          if (S.starting && (msg.mode || "page") === "page") togglePlay();
          else start(msg.mode || "page");
          sendResponse({ ok: true });
          break;
        case "extract":
          sendResponse(extractDoc());
          break;
        case "sentence":
          if (!S.bar || S.starting) break;
          if (msg.index !== S.current + 1) eta.pause();
          eta.tick(S.sentences[msg.index]?.text.length || 0, S.settings.speed || 1);
          setCurrent(msg.index);
          if (S.sentences[msg.index]) {
            S.sentences[msg.index].starts = msg.starts || null;
            if (msg.starts) startWordClock(msg.index, msg.offset || 0, msg.sentAt || Date.now());
          }
          break;
        case "sync":
          if (S.bar && !S.starting && msg.index === S.current) startWordClock(msg.index, msg.elapsed || 0, msg.sentAt || Date.now());
          break;
        case "word":
          if (S.bar && !S.starting && !S.sentences[msg.index]?.starts) setWord(msg.index, msg.word);
          break;
        case "state":
          if (msg.state === "idle" && !S.bar) break;
          if (S.starting && msg.state !== "loading" && msg.state !== "error") break;
          if (S.starting && S.wantPaused && msg.state === "loading") break;
          if (msg.state !== "playing") {
            stopWordClock();
            eta.pause();
          }
          if (msg.state === "idle") clearHighlight();
          setState(msg.state, msg.detail);
          break;
        case "ended":
          if (S.starting) break;
          stopWordClock();
          clearHighlight();
          setState("idle", "Finished");
          continueIfPageGrew();
          watchForGrowth();
          break;
        case "waiting-off":
          hideWaiting();
          break;
        case "put-away":
          hideWaiting();
          if (S.bar && !S.starting && (S.state === "idle" || S.state === "error")) hideBar();
          break;
        case "settings":
          Object.assign(S.settings, msg.settings);
          if (S.bar) {
            S.bar.speed.refresh();
          }
          break;
      }
    });
    window.addEventListener("pagehide", () => {
      if (S.state !== "idle") toBg({ type: "content:stop" });
    });
    window.addEventListener("pageshow", (e) => e.persisted && hello());
    hello();
  })();
})();
