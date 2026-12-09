// ../../node_modules/.pnpm/@aiostreams+release-parser@1.0.1/node_modules/@aiostreams/release-parser/dist/types.js
var ValueSet = class {
  constructor() {
    this.existMap = /* @__PURE__ */ new Map();
    this._values = [];
  }
  append(v) {
    if (!this.existMap.has(v)) {
      this.existMap.set(v, true);
      this._values.push(v);
    }
    return this;
  }
  exists(v) {
    return this.existMap.has(v);
  }
  get values() {
    return this._values;
  }
};

// ../../node_modules/.pnpm/@aiostreams+release-parser@1.0.1/node_modules/@aiostreams/release-parser/dist/utils.js
var extensions = "3g2|3gp|avi|flv|mkv|mk3d|mov|mp2|mp4|m4v|mpe|mpeg|mpg|mpv|webm|wmv|ogm|divx|ts|m2ts|iso|vob|sub|idx|ttxt|txt|smi|srt|ssa|ass|vtt|nfo|html";
var NON_ENGLISH_CHARS = "\\u3040-\\u309F\\u30A0-\\u30FF\\u4E00-\\u9FFF\\u0400-\\u04FF";
var russianCastRegex = new RegExp(`(\\([^)]*[${NON_ENGLISH_CHARS}][^)]*\\))$|(?:\\/.*?)(\\(.*\\))$`, "u");
var altTitlesRegex = new RegExp(`[^/|(]*[${NON_ENGLISH_CHARS}][^/|]*[/|]|[/|][^/|(]*[${NON_ENGLISH_CHARS}][^/|]*`, "gu");
var notOnlyNonEnglishRegex = new RegExp(`(?:[a-zA-Z][^${NON_ENGLISH_CHARS}]+)([${NON_ENGLISH_CHARS}].*[${NON_ENGLISH_CHARS}])|([${NON_ENGLISH_CHARS}].*[${NON_ENGLISH_CHARS}])(?:[^${NON_ENGLISH_CHARS}]+[a-zA-Z])`, "u");
var notAllowedSymbolsAtStartAndEndRegex = new RegExp(`^[^\\w${NON_ENGLISH_CHARS}#[\u3010\u2605]+|[ \\-:/\\\\[|{(#$&^]+$`, "gu");
var remainingNotAllowedSymbolsAtStartAndEndRegex = new RegExp(`^[^\\w${NON_ENGLISH_CHARS}#]+|[\\[\\]({} ]+$`, "gu");
var movieIndicatorRegex = /[[(]movie[)\]]/gi;
var releaseGroupMarkingAtStartRegex = /^[[【★].*[\]】★][ .]?(.+)/;
var releaseGroupMarkingAtEndRegex = /(.+)[ .]?[[【★].*[\]】★]$/;
var beforeTitleRegex = /^\[([^[\]]+)]/;
var nonDigitsRegex = /\D+/g;
var nonAlphasRegex = /\W+/g;
var underscoresRegex = /_+/g;
var whitespacesRegex = /\s+/g;
var redundantSymbolsAtEnd = /[ \-:./\\]+$/;
var trailingEpisodePattern = /[ .]+-[ .]*\d{1,4}[ .]*$/;
var curlyBrackets = ["{", "}"];
var squareBrackets = ["[", "]"];
var parentheses = ["(", ")"];
var brackets = [curlyBrackets, squareBrackets, parentheses];
var underscoreRegex = /_/g;
var dotsToSpacesRegex = /(?<!\d)\.|\.(?!\d)/g;
var bracketStrippers = [
  [/\{/g, /\}/g],
  [/\[/g, /\]/g],
  [/\(/g, /\)/g]
];
var groupMarkingStartChars = "[\u3010\u2605";
var groupMarkingEndChars = "]\u3011\u2605";
function hasNonAscii(text) {
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) >= 128)
      return true;
  }
  return false;
}
function countChar(text, char) {
  let count = 0;
  for (let i = text.indexOf(char); i !== -1; i = text.indexOf(char, i + 1)) {
    count++;
  }
  return count;
}
function cleanTitle(rawTitle) {
  let title = rawTitle.trim();
  const nonAscii = hasNonAscii(title);
  if (title.indexOf("_") !== -1)
    title = title.replace(underscoreRegex, " ");
  if (title.indexOf("[") !== -1 || title.indexOf("(") !== -1) {
    title = title.replace(movieIndicatorRegex, "");
  }
  title = title.replace(notAllowedSymbolsAtStartAndEndRegex, "");
  if (nonAscii || title.indexOf("/") !== -1) {
    const russianMatches = title.match(russianCastRegex);
    if (russianMatches) {
      for (let i = 1; i < russianMatches.length; i++) {
        if (russianMatches[i]) {
          title = title.replace(russianMatches[i], "");
        }
      }
    }
  }
  if (groupMarkingStartChars.indexOf(title[0]) !== -1) {
    title = title.replace(releaseGroupMarkingAtStartRegex, "$1");
  }
  if (groupMarkingEndChars.indexOf(title[title.length - 1]) !== -1) {
    title = title.replace(releaseGroupMarkingAtEndRegex, "$1");
  }
  if (nonAscii) {
    title = title.replace(altTitlesRegex, "");
    const notOnlyNonEnglishMatch = title.match(notOnlyNonEnglishRegex);
    if (notOnlyNonEnglishMatch) {
      for (let i = 1; i < notOnlyNonEnglishMatch.length; i++) {
        if (notOnlyNonEnglishMatch[i]) {
          title = title.replace(notOnlyNonEnglishMatch[i], "");
          break;
        }
      }
    }
  }
  title = title.replace(remainingNotAllowedSymbolsAtStartAndEndRegex, "");
  if (!title.includes(" ") && title.includes(".")) {
    title = title.replace(dotsToSpacesRegex, " ");
  }
  for (let b = 0; b < bracketStrippers.length; b++) {
    const [open, close] = brackets[b];
    if (countChar(title, open) !== countChar(title, close)) {
      title = title.replace(bracketStrippers[b][0], "").replace(bracketStrippers[b][1], "");
    }
  }
  title = title.replace(redundantSymbolsAtEnd, "");
  title = title.replace(whitespacesRegex, " ");
  return title.trim();
}
var episodeTitleLetterRegex = new RegExp(`[a-zA-Z${NON_ENGLISH_CHARS}]`);
var episodeTitleTokenRegex = /[^ .[\]() {}/\\|]+/y;
var extensionTokenRegex = new RegExp(`^(${extensions})$`, "i");
var episodeTitleHardStopRegex = new RegExp("^(?:" + [
  // release/scene markers
  "complete[sd]?",
  "completas?",
  "incomplete",
  "final",
  "multi",
  "dual",
  "integrale?",
  "nordic",
  "true?french",
  // subtitle/dub markers
  "subs?",
  "subbed",
  "subtitles?",
  "legendas?",
  "legendad[oa]",
  "subtitulad[oa]",
  "vostfr",
  "vosta",
  "dubbed",
  "dublado",
  "doblado"
].join("|") + ")$", "i");
var episodeTitleLanguageWordRegex = new RegExp("^(?:" + [
  "french",
  "fran(?:c|\xE7)ais",
  "german",
  "deutsch",
  "spanish",
  "espa(?:n|\xF1)ol",
  "castellano",
  "latino",
  "italian",
  "italiano",
  "portuguese",
  "portugu(?:e|\xEA)s",
  "brazilian",
  "dutch",
  "nederlands",
  "english",
  "ingles",
  "swedish",
  "svenska?",
  "norwegian",
  "norska?",
  "danish",
  "danska?",
  "finnish",
  "finska?",
  "suomi",
  "greek",
  "polish",
  "polski",
  "czech",
  "russian",
  "japanese",
  "korean",
  "chinese",
  "hindi",
  "tamil",
  "telugu",
  "arabic",
  "hebrew",
  "turkish",
  "thai"
].join("|") + ")$", "i");
var episodeTitleTrailingTagRegex = new RegExp("^(?:" + ["\\d{3,4}[pi]", "[48]k", "u?hd", "dl", "synced"].join("|") + ")$", "i");
var episodeTitleLanguageCodeRegex = new RegExp("^(?:" + [
  "ENG",
  "ITA",
  "GER",
  "DEU",
  "FRE",
  "FRA",
  "SPA",
  "ESP",
  "POR",
  "RUS",
  "JPN",
  "JAP",
  "KOR",
  "CHI",
  "DUT",
  "NLD",
  "SWE",
  "NOR",
  "DAN",
  "FIN",
  "POL",
  "CZE",
  "GRE",
  "TUR",
  "ARA",
  "HEB",
  "HIN",
  "TAM",
  "TEL",
  "THA",
  "VIE",
  "HUN",
  "UKR",
  "BUL",
  "HRV",
  "SRP",
  "SLO",
  "RON",
  "EST",
  "LAV",
  "LIT"
].join("|") + ")$");
function isStopWord(token) {
  const word = token.replace(surroundingPunctuationRegex, "");
  return episodeTitleHardStopRegex.test(word) || episodeTitleLanguageWordRegex.test(word);
}
function isTrailingTag(token) {
  const word = token.replace(surroundingPunctuationRegex, "");
  return episodeTitleTrailingTagRegex.test(word) || episodeTitleLanguageCodeRegex.test(word);
}
var surroundingPunctuationRegex = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;
var wordCharRegex = /[\p{L}\p{N}]/u;
function isSep(c) {
  return c === " " || c === ".";
}
function isTightDash(w, p) {
  return w[p] === "-" && p > 0 && !isSep(w[p - 1]) && p + 1 < w.length && !isSep(w[p + 1]);
}
function extractEpisodeTitle(w, start, group) {
  let sepsBefore = 0;
  for (let i2 = start - 1; i2 >= 0 && isSep(w[i2]); i2--)
    sepsBefore++;
  if (sepsBefore === 0 && start > 0 && isTightDash(w, start - 1))
    sepsBefore = 1;
  let sepsAfter = 0;
  let i = start;
  while (i < w.length && isSep(w[i])) {
    sepsAfter++;
    i++;
  }
  if (Math.min(sepsBefore, 1) + sepsAfter !== 1 || i >= w.length)
    return null;
  const tokens = [];
  let terminator = "";
  while (i < w.length) {
    episodeTitleTokenRegex.lastIndex = i;
    const tm = episodeTitleTokenRegex.exec(w);
    if (!tm || tm.index !== i) {
      terminator = w[i];
      break;
    }
    const token = tm[0];
    if (token !== "&" && !wordCharRegex.test(token)) {
      if (tokens.length > 0)
        break;
    } else {
      tokens.push(token);
    }
    i += token.length;
    if (isSep(w[i])) {
      if (isSep(w[i + 1]))
        break;
      i++;
    }
  }
  if (terminator === ")" || terminator === "]" || terminator === "}") {
    return null;
  }
  if (tokens.length > 0) {
    tokens[0] = tokens[0].replace(/^-+/, "");
    if (tokens[0] === "")
      tokens.shift();
  }
  while (tokens.length > 0) {
    let last = tokens[tokens.length - 1];
    if (group && last.toLowerCase().endsWith("-" + group.toLowerCase())) {
      last = last.slice(0, last.length - group.length - 1);
      tokens[tokens.length - 1] = last;
    }
    if (last === "" || extensionTokenRegex.test(last) || /^(?:v\d{1,2}|rs\d{1,2})$/i.test(last) || group !== void 0 && last.toLowerCase() === group.toLowerCase() || isStopWord(last) || isTrailingTag(last)) {
      tokens.pop();
      continue;
    }
    break;
  }
  if (tokens.length > 0) {
    tokens[tokens.length - 1] = tokens[tokens.length - 1].replace(/-+$/, "");
    if (tokens[tokens.length - 1] === "")
      tokens.pop();
  }
  if (tokens.length === 0 || tokens.length > 12)
    return null;
  const firstWord = tokens[0].replace(surroundingPunctuationRegex, "");
  if (episodeTitleHardStopRegex.test(firstWord))
    return null;
  if (episodeTitleLanguageWordRegex.test(firstWord) && (tokens.length <= 2 || isStopWord(tokens[1]) || !/\p{Ll}/u.test(tokens[1]))) {
    return null;
  }
  if (/^(?:\d{3,4}[pi]|[48]k)$/i.test(firstWord))
    return null;
  if (tokens.length === 1) {
    if (firstWord.length < 3)
      return null;
    if (!/\p{Ll}/u.test(firstWord))
      return null;
  }
  const episodeTitle = tokens.join(" ");
  if (!episodeTitleLetterRegex.test(episodeTitle))
    return null;
  if (/^(?:of|из|iz) \d+$/i.test(episodeTitle))
    return null;
  if (/^ep(?:isode)?s?[ .]*\d{1,4}$/i.test(episodeTitle))
    return null;
  return episodeTitle;
}
var groupToken = String.raw`[^\s.\-\[\]()/\\]+`;
var extensionRegex = new RegExp(String.raw`(?:[. ][a-z]{2,3}(?:-[a-z]{2})?)?[. ](?:${extensions})$`, "i");
var separatorRegex = /[\s.\-]/;
var trailingBracketRegex = /\s?[\[(]([^\[\]()]*)[\])]$/;
var bracketGroupRegex = new RegExp(String.raw`-[\s.]?(${groupToken})[\])]$`);
var lastTokenRegex = new RegExp(String.raw`${groupToken}$`);
var trailingGroupRegex = new RegExp(String.raw`(?:([\s.])-[\s.]|-)(${groupToken})$`);
var episodeLikeRegex = /^(?:\d+|\d+[a-z]|\d+v\d+|\d+x\d+|s\d+\w*|ep?\d+\w*)$/i;
var technicalFields = ["resolution", "quality", "codec", "audio"];
function hasToken(text, token) {
  for (let i = text.indexOf(token); i !== -1; i = text.indexOf(token, i + 1)) {
    const end = i + token.length;
    if ((i === 0 || !wordCharRegex.test(text[i - 1])) && (end === text.length || !wordCharRegex.test(text[end]))) {
      return true;
    }
  }
  return false;
}
function extractGroup(w, result) {
  const claimed = (token) => {
    const lower = token.toLowerCase();
    for (const [field, meta] of result) {
      if (field === "group")
        continue;
      const texts = meta.matched;
      const last = texts.length - 1;
      for (let i = 0; i <= texts.length; i++) {
        const text = i <= last ? texts[i] : meta.mValue;
        if (i > last && last >= 0 && text === texts[last])
          break;
        if (text.length >= lower.length && hasToken(text.toLowerCase(), lower)) {
          return true;
        }
      }
    }
    return false;
  };
  const accept = (token) => !episodeLikeRegex.test(token) && !claimed(token);
  const followsTag = (s2, hyphen) => {
    const before = s2.slice(0, hyphen);
    if (/[\s.]$/.test(before))
      return true;
    const pm = lastTokenRegex.exec(before);
    return pm !== null && claimed(pm[0]);
  };
  const leading = beforeTitleRegex.exec(w);
  const leadingGroup = leading !== null && !/^[\s.\-_]|[\s.\-_]$|[\s.\-_]{2}/.test(leading[1]) ? leading[1] : null;
  let anyField = false;
  for (const field of result.keys()) {
    if (field !== "group" && field !== "container" && field !== "extension") {
      anyField = true;
      break;
    }
  }
  const afterTags = leadingGroup === null && technicalFields.some((f) => result.has(f));
  let s = w.replace(extensionRegex, "");
  let afterRemoval = false;
  for (; ; ) {
    let end = s.length;
    while (end > 0 && separatorRegex.test(s[end - 1]))
      end--;
    if (end < s.length) {
      s = s.slice(0, end);
      afterRemoval = true;
    }
    const bm = trailingBracketRegex.exec(s);
    if (bm === null)
      break;
    const gm = afterTags && /[\s.]/.test(bm[1]) ? bracketGroupRegex.exec(s) : null;
    if (gm && followsTag(s, gm.index) && accept(gm[1])) {
      return {
        value: gm[1],
        index: gm.index + gm[0].length - 1 - gm[1].length
      };
    }
    s = s.slice(0, bm.index);
  }
  const tm = anyField ? trailingGroupRegex.exec(s) : null;
  if (tm && (tm[1] === void 0 ? !afterRemoval || followsTag(s, tm.index) : afterTags && !afterRemoval) && accept(tm[2])) {
    return { value: tm[2], index: tm.index + tm[0].length - tm[2].length };
  }
  return leadingGroup === null ? null : { value: leadingGroup, index: 0 };
}
function matchIndices(match, str) {
  const indices = new Array(match.length * 2);
  indices[0] = match.index;
  indices[1] = match.index + match[0].length;
  for (let i = 1; i < match.length; i++) {
    const group = match[i];
    if (group !== void 0) {
      const captureIndex = str.indexOf(group, match.index);
      indices[i * 2] = captureIndex;
      indices[i * 2 + 1] = captureIndex + group.length;
    } else {
      indices[i * 2] = -1;
      indices[i * 2 + 1] = -1;
    }
  }
  return indices;
}

// ../../node_modules/.pnpm/@aiostreams+release-parser@1.0.1/node_modules/@aiostreams/release-parser/dist/prefilter.js
var BIT_NON_ASCII = 0;
var BIT_CHAR_BASE = 1;
var GRAM_BASE = 256;
var GRAM_BITS = 8192;
var GRAM_MASK = GRAM_BITS - 1;
var SHAPE_BASE = GRAM_BASE + GRAM_BITS;
var SHAPE_BITS = 4096;
var SHAPE_MASK = SHAPE_BITS - 1;
var WORDS = (SHAPE_BASE + SHAPE_BITS) / 32;
var DIGIT_CODE = 1;
var DIGIT_SYMBOL = String.fromCharCode(DIGIT_CODE);
var MAX_REPEAT_EXPANSION = 4;
var MAX_GROUPS = 4;
var MAX_ALTERNATIVES = 16;
var MAX_CLASS_SIZE = 12;
var MAX_DIGIT_CLASS_ENUMERATION = 4;
var MAX_GRAMS_PER_LITERAL = 3;
var FAST_SLOTS = 3;
function foldChar(code) {
  if (code >= 65 && code <= 90)
    return code + 32;
  return code < 128 ? code : 127;
}
function triHash(a, b, c) {
  return GRAM_BASE + (Math.imul(a << 14 | b << 7 | c, 2654435761) >>> 18 & GRAM_MASK);
}
function biHash(a, b) {
  return GRAM_BASE + (Math.imul(1 << 21 | a << 7 | b, 2654435761) >>> 18 & GRAM_MASK);
}
function shapeTriHash(a, b, c) {
  return SHAPE_BASE + (Math.imul(a << 14 | b << 7 | c, 2654435761) >>> 18 & SHAPE_MASK);
}
function shapeBiHash(a, b) {
  return SHAPE_BASE + (Math.imul(1 << 21 | a << 7 | b, 2654435761) >>> 18 & SHAPE_MASK);
}
function foldShape(folded) {
  return folded >= 48 && folded <= 57 ? DIGIT_CODE : folded;
}
var GramSet = class {
  constructor() {
    this.bits = new Uint32Array(WORDS);
    this.nonAscii = false;
  }
  reset(title) {
    this.bits.fill(0);
    this.nonAscii = false;
    this.addRange(title, 0, title.length);
  }
  /**
   * Re-adds the grams around `at` after a slice was removed there. Only the
   * seam is new; every other gram of the shortened title was already a gram of
   * the longer one.
   */
  spliced(title, at) {
    this.addRange(title, at - 2, Math.min(at + 2, title.length));
  }
  addRange(title, from, to) {
    const len = title.length;
    let start = from < 0 ? 0 : from;
    if (start >= len)
      return;
    let prev2 = -1;
    let prev1 = -1;
    if (start >= 2)
      prev2 = foldChar(title.charCodeAt(start - 2));
    if (start >= 1)
      prev1 = foldChar(title.charCodeAt(start - 1));
    let shape2 = prev2 < 0 ? -1 : foldShape(prev2);
    let shape1 = prev1 < 0 ? -1 : foldShape(prev1);
    const bits = this.bits;
    let nonAscii = this.nonAscii;
    const end = to > len ? len : to;
    for (let i = start; i < end; i++) {
      const code = title.charCodeAt(i);
      if (code >= 128)
        nonAscii = true;
      const c = foldChar(code);
      const s = foldShape(c);
      const ch = BIT_CHAR_BASE + c;
      bits[ch >>> 5] |= 1 << (ch & 31);
      if (prev1 >= 0) {
        const b = biHash(prev1, c);
        bits[b >>> 5] |= 1 << (b & 31);
        const sb = shapeBiHash(shape1, s);
        bits[sb >>> 5] |= 1 << (sb & 31);
        if (prev2 >= 0) {
          const t = triHash(prev2, prev1, c);
          bits[t >>> 5] |= 1 << (t & 31);
          const st = shapeTriHash(shape2, shape1, s);
          bits[st >>> 5] |= 1 << (st & 31);
        }
      }
      prev2 = prev1;
      prev1 = c;
      shape2 = shape1;
      shape1 = s;
    }
    if (nonAscii)
      bits[BIT_NON_ASCII >>> 5] |= 1 << (BIT_NON_ASCII & 31);
    this.nonAscii = nonAscii;
  }
};
function literalGrams(literal) {
  for (let i = 0; i < literal.length; i++) {
    if (literal.charCodeAt(i) >= 128)
      return [BIT_NON_ASCII];
  }
  const lower = literal.toLowerCase();
  const n = lower.length;
  const codes = new Array(n);
  let shaped = false;
  for (let i = 0; i < n; i++) {
    codes[i] = foldChar(lower.charCodeAt(i));
    if (codes[i] === DIGIT_CODE)
      shaped = true;
  }
  if (n === 0)
    return [];
  if (!shaped) {
    if (n === 1)
      return [BIT_CHAR_BASE + codes[0]];
    if (n === 2)
      return [biHash(codes[0], codes[1])];
  } else {
    for (let i = 0; i < n; i++)
      codes[i] = foldShape(codes[i]);
    if (n === 1)
      return [];
    if (n === 2)
      return [shapeBiHash(codes[0], codes[1])];
  }
  const positions = n - 2;
  const take = Math.min(MAX_GRAMS_PER_LITERAL, positions);
  const grams2 = [];
  for (let k = 0; k < take; k++) {
    const p = take === 1 ? 0 : Math.round(k * (positions - 1) / (take - 1));
    const h = shaped ? shapeTriHash(codes[p], codes[p + 1], codes[p + 2]) : triHash(codes[p], codes[p + 1], codes[p + 2]);
    if (!grams2.includes(h))
      grams2.push(h);
  }
  return grams2;
}
var OPAQUE = { t: "opaque" };
var NON_ASCII_MARKER = "\x80";
function hasNonAscii2(text) {
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) >= 128)
      return true;
  }
  return false;
}
function crossProduct(left, right) {
  if (left.length * right.length > MAX_ALTERNATIVES)
    return null;
  const leftNonAscii = left.some(hasNonAscii2);
  if (leftNonAscii !== right.some(hasNonAscii2))
    return null;
  const out = [];
  for (const a of left) {
    for (const b of right)
      out.push(a + b);
  }
  return out;
}
var SourceParser = class {
  constructor(src) {
    this.src = src;
    this.i = 0;
  }
  parse() {
    const node = this.parseAlternation();
    return this.i < this.src.length ? OPAQUE : node;
  }
  parseAlternation() {
    const options = [this.parseSequence()];
    while (this.src[this.i] === "|") {
      this.i++;
      options.push(this.parseSequence());
    }
    if (options.length === 1)
      return options[0];
    const merged = [];
    let exact = true;
    for (const option of options) {
      if (option.t !== "lit" || !option.exact) {
        exact = false;
        break;
      }
      for (const literal of option.set) {
        if (!merged.includes(literal))
          merged.push(literal);
      }
    }
    if (exact && merged.length > 0 && merged.length <= MAX_ALTERNATIVES) {
      return { t: "lit", set: merged, exact: true };
    }
    return { t: "alt", options };
  }
  /**
   * Concatenates adjacent literals into one longer, more selective literal.
   * `open` tracks whether the run may still be extended.
   */
  parseSequence() {
    const items = [];
    let open = false;
    const append = (set, keepOpen) => {
      const last = items[items.length - 1];
      const merged = open && last !== void 0 && last.t === "lit" ? crossProduct(last.set, set) : null;
      if (merged !== null && last !== void 0 && last.t === "lit") {
        last.set = merged;
        last.exact = keepOpen;
      } else {
        items.push({ t: "lit", set, exact: keepOpen });
      }
      open = keepOpen;
    };
    while (this.i < this.src.length) {
      const ch = this.src[this.i];
      if (ch === "|" || ch === ")")
        break;
      const atom = this.parseAtom();
      const quant = this.parseQuantifier();
      if (atom.t !== "lit") {
        if (quant === null || quant.min > 0) {
          items.push(quant === null ? atom : { t: "rep", min: 1, node: atom });
        } else {
          items.push(OPAQUE);
        }
        open = false;
        continue;
      }
      if (quant === null) {
        append(atom.set, atom.exact);
      } else if (quant.min === 0) {
        items.push(OPAQUE);
        open = false;
      } else if (atom.set.length === 1 && atom.exact) {
        const copies = Math.min(quant.min, MAX_REPEAT_EXPANSION);
        append([atom.set[0].repeat(copies)], quant.max === quant.min && quant.min <= MAX_REPEAT_EXPANSION);
      } else {
        append(atom.set, false);
      }
    }
    if (items.length === 0)
      return OPAQUE;
    return items.length === 1 ? items[0] : { t: "seq", items };
  }
  parseQuantifier() {
    const ch = this.src[this.i];
    let min;
    let max;
    if (ch === "*") {
      min = 0;
      max = Infinity;
      this.i++;
    } else if (ch === "+") {
      min = 1;
      max = Infinity;
      this.i++;
    } else if (ch === "?") {
      min = 0;
      max = 1;
      this.i++;
    } else if (ch === "{") {
      const close = this.src.indexOf("}", this.i);
      if (close === -1)
        return null;
      const body = this.src.slice(this.i + 1, close);
      const m = /^(\d+)(?:,(\d*))?$/.exec(body);
      if (!m)
        return null;
      min = parseInt(m[1], 10);
      max = m[2] === void 0 ? min : m[2] === "" ? Infinity : parseInt(m[2], 10);
      this.i = close + 1;
    } else {
      return null;
    }
    if (this.src[this.i] === "?")
      this.i++;
    return { min, max };
  }
  parseAtom() {
    const src = this.src;
    const ch = src[this.i];
    if (ch === "(")
      return this.parseGroup();
    if (ch === "[")
      return this.parseCharClass();
    if (ch === "." || ch === "^" || ch === "$") {
      this.i++;
      return OPAQUE;
    }
    if (ch === "\\")
      return this.parseEscape();
    this.i++;
    return { t: "lit", set: [ch], exact: true };
  }
  parseGroup() {
    const src = this.src;
    this.i++;
    let positive = null;
    if (src[this.i] === "?") {
      const two = src.slice(this.i, this.i + 2);
      const three = src.slice(this.i, this.i + 3);
      if (three === "?<=") {
        positive = true;
        this.i += 3;
      } else if (three === "?<!") {
        positive = false;
        this.i += 3;
      } else if (two === "?=") {
        positive = true;
        this.i += 2;
      } else if (two === "?!") {
        positive = false;
        this.i += 2;
      } else if (two === "?:") {
        this.i += 2;
      } else if (src[this.i + 1] === "<") {
        const close = src.indexOf(">", this.i);
        if (close === -1) {
          this.i = src.length;
          return OPAQUE;
        }
        this.i = close + 1;
      } else {
        const close = src.indexOf(")", this.i);
        this.i = close === -1 ? src.length : close + 1;
        return OPAQUE;
      }
    }
    const body = this.parseAlternation();
    if (src[this.i] !== ")") {
      this.i = src.length;
      return OPAQUE;
    }
    this.i++;
    if (positive === null)
      return body;
    return { t: "look", positive, node: body };
  }
  /** Expands a small positive class into its alternatives. */
  parseCharClass() {
    const src = this.src;
    const start = this.i;
    this.i++;
    const negated = src[this.i] === "^";
    if (negated)
      this.i++;
    const ranges = [];
    let understood = !negated;
    let first = true;
    while (this.i < src.length && (src[this.i] !== "]" || first)) {
      first = false;
      const low = this.readClassChar();
      if (low === null) {
        understood = false;
        break;
      }
      let high = low;
      if (src[this.i] === "-" && this.i + 1 < src.length && src[this.i + 1] !== "]") {
        this.i++;
        const upper = this.readClassChar();
        if (upper === null) {
          understood = false;
          break;
        }
        high = upper;
      }
      ranges.push([low, high]);
    }
    this.i = start + 1;
    if (src[this.i] === "^")
      this.i++;
    if (src[this.i] === "]")
      this.i++;
    while (this.i < src.length && src[this.i] !== "]") {
      this.i += src[this.i] === "\\" ? 2 : 1;
    }
    this.i++;
    if (!understood || ranges.length === 0)
      return OPAQUE;
    if (ranges.every(([low]) => low >= 128)) {
      return { t: "lit", set: [NON_ASCII_MARKER], exact: false };
    }
    let size = 0;
    for (const [low, high] of ranges)
      size += high - low + 1;
    if (size > MAX_DIGIT_CLASS_ENUMERATION && ranges.every(([low, high]) => low >= 48 && high <= 57)) {
      return { t: "lit", set: [DIGIT_SYMBOL], exact: true };
    }
    if (size > MAX_CLASS_SIZE)
      return OPAQUE;
    const members = [];
    for (const [low, high] of ranges) {
      for (let c = low; c <= high; c++)
        members.push(String.fromCharCode(c));
    }
    return { t: "lit", set: members, exact: true };
  }
  /** One class member, or null for a class escape such as \d or \w. */
  readClassChar() {
    const src = this.src;
    const ch = src[this.i];
    if (ch !== "\\") {
      this.i++;
      return ch.charCodeAt(0);
    }
    const next = src[this.i + 1];
    if (next === void 0 || /[dDwWsSpPbB0-9]/.test(next))
      return null;
    if (next === "x" || next === "u") {
      const hex = next === "x" ? /^\\x([0-9a-fA-F]{2})/.exec(src.slice(this.i)) : /^\\u\{?([0-9a-fA-F]{1,6})\}?/.exec(src.slice(this.i));
      if (!hex)
        return null;
      this.i += hex[0].length;
      return parseInt(hex[1], 16);
    }
    const controls = {
      n: "\n",
      t: "	",
      r: "\r",
      f: "\f",
      v: "\v"
    };
    this.i += 2;
    return (controls[next] ?? next).charCodeAt(0);
  }
  parseEscape() {
    const src = this.src;
    const ch = src[this.i + 1];
    if (ch === void 0) {
      this.i++;
      return OPAQUE;
    }
    if (ch === "d") {
      this.i += 2;
      return { t: "lit", set: [DIGIT_SYMBOL], exact: true };
    }
    if (/[bBDwWsSpP1-9kK]/.test(ch)) {
      this.i += 2;
      return OPAQUE;
    }
    if (ch === "x" || ch === "u") {
      const hex = ch === "x" ? /^\\x([0-9a-fA-F]{2})/.exec(src.slice(this.i)) : /^\\u\{?([0-9a-fA-F]{1,6})\}?/.exec(src.slice(this.i));
      if (!hex) {
        this.i += 2;
        return OPAQUE;
      }
      this.i += hex[0].length;
      const code = parseInt(hex[1], 16);
      return {
        t: "lit",
        set: [code < 128 ? String.fromCharCode(code) : NON_ASCII_MARKER],
        exact: code < 128
      };
    }
    const controls = {
      n: "\n",
      t: "	",
      r: "\r",
      f: "\f",
      v: "\v",
      "0": "\0"
    };
    this.i += 2;
    if (ch in controls)
      return { t: "lit", set: [controls[ch]], exact: true };
    return { t: "lit", set: [ch], exact: true };
  }
};
function usableGroup(group) {
  return group !== null && group.length > 0 && group.length <= MAX_ALTERNATIVES && group.every((literal) => literal.length > 0);
}
function literalStrength(literal) {
  let digits = 0;
  for (let i = 0; i < literal.length; i++) {
    const code = literal.charCodeAt(i);
    if (code >= 128)
      return 4;
    if (code === DIGIT_CODE)
      digits++;
  }
  return Math.min(literal.length - digits * 0.5, MAX_GRAMS_PER_LITERAL + 2);
}
function groupStrength(group) {
  const weakest = group.reduce((a, l) => Math.min(a, literalStrength(l)), 99);
  return weakest * 100 - group.length;
}
function requiredLiterals(node) {
  switch (node.t) {
    case "lit":
      return node.set;
    case "rep":
      return node.min > 0 ? requiredLiterals(node.node) : null;
    case "look":
      return node.positive ? requiredLiterals(node.node) : null;
    case "seq": {
      let best = null;
      let bestScore = -Infinity;
      for (const item of node.items) {
        const group = requiredLiterals(item);
        if (!usableGroup(group))
          continue;
        const score = groupStrength(group);
        if (score > bestScore) {
          bestScore = score;
          best = group;
        }
      }
      return best;
    }
    case "alt": {
      const all = [];
      for (const option of node.options) {
        const group = requiredLiterals(option);
        if (group === null)
          return null;
        all.push(...group);
        if (all.length > MAX_ALTERNATIVES)
          return null;
      }
      const unique = [...new Set(all)];
      return unique.length > 0 ? unique : null;
    }
    default:
      return null;
  }
}
function collectGroups(node, out) {
  switch (node.t) {
    case "seq":
      for (const item of node.items)
        collectGroups(item, out);
      break;
    case "rep":
      if (node.min > 0)
        collectGroups(node.node, out);
      break;
    case "look":
      if (node.positive)
        collectGroups(node.node, out);
      break;
    default:
      out.push(requiredLiterals(node));
  }
}
function deriveLiteralGroups(pattern) {
  const root = new SourceParser(pattern.source).parse();
  const raw = [];
  collectGroups(root, raw);
  const groups = [];
  const seen = /* @__PURE__ */ new Set();
  for (const group of raw) {
    if (!usableGroup(group))
      continue;
    const normalised = [...new Set(group.map((l) => l.toLowerCase()))].sort();
    const key = normalised.join("");
    if (seen.has(key))
      continue;
    seen.add(key);
    groups.push(normalised);
  }
  groups.sort((a, b) => groupStrength(b) - groupStrength(a));
  return groups.slice(0, MAX_GROUPS);
}
function isUnicodeSensitive(pattern) {
  return pattern.flags.includes("u") && pattern.flags.includes("i");
}
function buildPrefilter(handlers2) {
  const n = handlers2.length;
  const gram0 = new Int32Array(n).fill(-1);
  const gram1 = new Int32Array(n).fill(-1);
  const gram2 = new Int32Array(n).fill(-1);
  const dense = [gram0, gram1, gram2];
  const gateOff = new Int32Array(n).fill(-1);
  const unicodeSensitive = new Uint8Array(n);
  const gates = [];
  let gatedCount = 0;
  for (let i = 0; i < n; i++) {
    const handler = handlers2[i];
    if (!handler.pattern)
      continue;
    if (isUnicodeSensitive(handler.pattern))
      unicodeSensitive[i] = 1;
    const groups = deriveLiteralGroups(handler.pattern).filter((group) => group.every((literal) => literalGrams(literal).length > 0));
    if (groups.length === 0)
      continue;
    const inline = [];
    const remaining = [];
    for (const group of groups) {
      if (group.length === 1 && inline.length < FAST_SLOTS) {
        for (const gram of literalGrams(group[0])) {
          if (inline.length < FAST_SLOTS && !inline.includes(gram)) {
            inline.push(gram);
          }
        }
      } else {
        remaining.push(group);
      }
    }
    if (inline.length === 0 && remaining.length === 0)
      continue;
    gatedCount++;
    for (let k = 0; k < inline.length; k++)
      dense[k][i] = inline[k];
    if (remaining.length === 0)
      continue;
    gateOff[i] = gates.length;
    gates.push(remaining.length);
    for (const group of remaining) {
      const groupStart = gates.length;
      gates.push(0, group.length);
      for (const literal of group) {
        const grams2 = literalGrams(literal);
        gates.push(grams2.length, ...grams2);
      }
      gates[groupStart] = gates.length - groupStart;
    }
  }
  return {
    gram0,
    gram1,
    gram2,
    gateOff,
    gates: Int32Array.from(gates),
    unicodeSensitive,
    gatedCount
  };
}
function gateAllows(gates, offset, bits) {
  let p = offset;
  const groupCount = gates[p++];
  for (let g = 0; g < groupCount; g++) {
    const groupStart = p;
    const skip = gates[p];
    const altCount = gates[p + 1];
    let q = p + 2;
    let satisfied = false;
    for (let a = 0; a < altCount; a++) {
      const gramCount = gates[q++];
      let all = true;
      for (let k = 0; k < gramCount; k++) {
        const h = gates[q + k];
        if ((bits[h >>> 5] & 1 << (h & 31)) === 0) {
          all = false;
          break;
        }
      }
      q += gramCount;
      if (all) {
        satisfied = true;
        break;
      }
    }
    if (!satisfied)
      return false;
    p = groupStart + skip;
  }
  return true;
}
var openCache = /* @__PURE__ */ new Map();
function openPrefilter(size) {
  let built = openCache.get(size);
  if (built === void 0) {
    const empty = new Int32Array(size).fill(-1);
    built = {
      gram0: empty,
      gram1: empty,
      gram2: empty,
      gateOff: empty,
      gates: new Int32Array(0),
      unicodeSensitive: new Uint8Array(size),
      gatedCount: 0
    };
    openCache.set(size, built);
  }
  return built;
}
var cache = /* @__PURE__ */ new WeakMap();
function prefilterFor(handlers2) {
  const built = cache.get(handlers2);
  if (built !== void 0 && built.gram0.length === handlers2.length) {
    return built;
  }
  const fresh = buildPrefilter(handlers2);
  cache.set(handlers2, fresh);
  return fresh;
}

// ../../node_modules/.pnpm/@aiostreams+release-parser@1.0.1/node_modules/@aiostreams/release-parser/dist/parser.js
var grams = new GramSet();
var needsWhitespaceCollapse = /\s\s|[^\S ]/;
var OPEN_SQUARE_BRACKET = 91;
var VALUE_SET_FIELDS = /* @__PURE__ */ new Set([
  "audio",
  "channels",
  "editions",
  "hdr",
  "languages",
  "releaseTypes"
]);
function hasValueSet(field) {
  return VALUE_SET_FIELDS.has(field);
}
var letterRegex = /\p{L}/u;
var globalTwins = /* @__PURE__ */ new Map();
function globalTwin(re) {
  let g = globalTwins.get(re);
  if (!g) {
    g = new RegExp(re.source, re.flags + "g");
    globalTwins.set(re, g);
  }
  return g;
}
function parse(title, handlers2, usePrefilter = true) {
  const result = /* @__PURE__ */ new Map();
  if (needsWhitespaceCollapse.test(title)) {
    title = title.replace(whitespacesRegex, " ");
  }
  if (title.indexOf("_") !== -1) {
    title = title.replace(underscoresRegex, " ");
  }
  let endOfTitle = title.length;
  let episodeTitleStart = -1;
  let episodeMarkerSeen = false;
  const prefilter = usePrefilter ? prefilterFor(handlers2) : openPrefilter(handlers2.length);
  const { gram0, gram1, gram2, gateOff, gates, unicodeSensitive } = prefilter;
  grams.reset(title);
  const bits = grams.bits;
  const nonAscii = grams.nonAscii;
  for (let hi = 0; hi < handlers2.length; hi++) {
    if (!(nonAscii && unicodeSensitive[hi] === 1)) {
      let gram = gram0[hi];
      if (gram >= 0) {
        if ((bits[gram >>> 5] & 1 << (gram & 31)) === 0)
          continue;
        gram = gram1[hi];
        if (gram >= 0) {
          if ((bits[gram >>> 5] & 1 << (gram & 31)) === 0)
            continue;
          gram = gram2[hi];
          if (gram >= 0 && (bits[gram >>> 5] & 1 << (gram & 31)) === 0) {
            continue;
          }
        }
      }
      const off = gateOff[hi];
      if (off >= 0 && !gateAllows(gates, off, bits))
        continue;
    }
    const handler = handlers2[hi];
    const field = handler.field;
    let skipFromTitle = handler.skipFromTitle ?? false;
    let m = result.get(field);
    const mFound = m !== void 0;
    if (handler.pattern) {
      if (mFound && !handler.keepMatching) {
        continue;
      }
      let match = handler.pattern.exec(title);
      if (match === null) {
        continue;
      }
      if (handler.retryPastTitle && match.index < endOfTitle && handler.retryPastTitle.test(match[0])) {
        const g = globalTwin(handler.pattern);
        g.lastIndex = 0;
        let next = null;
        while ((next = g.exec(title)) !== null) {
          if (next.index >= endOfTitle)
            break;
          if (g.lastIndex === next.index)
            g.lastIndex++;
        }
        if (next === null) {
          continue;
        }
        match = next;
      }
      const matchStart = match.index;
      let idxs = null;
      if (handler.validateMatch) {
        idxs = matchIndices(match, title);
        if (!handler.validateMatch(title, idxs)) {
          continue;
        }
      }
      let shouldSkip = false;
      if (handler.skipIfFirst) {
        let hasOther = false;
        let hasBefore = false;
        for (const [f, fm] of result) {
          if (f !== field && fm.mValue) {
            hasOther = true;
            if (matchStart >= fm.mIndex) {
              hasBefore = true;
              break;
            }
          }
        }
        shouldSkip = hasOther && !hasBefore;
      }
      if (shouldSkip) {
        continue;
      }
      if (handler.skipIfBefore && handler.skipIfBefore.length > 0) {
        for (const skipField of handler.skipIfBefore) {
          const fm = result.get(skipField);
          if (fm && matchStart < fm.mIndex) {
            shouldSkip = true;
            break;
          }
        }
        if (shouldSkip) {
          continue;
        }
      }
      if (handler.mustEndTitle && matchStart + match[0].length < endOfTitle - 1) {
        continue;
      }
      const rawMatchedPart = match[0];
      let matchedPart = rawMatchedPart;
      if (match.length > 1) {
        if (handler.valueGroup === void 0 || handler.valueGroup === 0) {
          matchedPart = match[1] ?? "";
        } else if (match.length > handler.valueGroup) {
          matchedPart = match[handler.valueGroup] ?? "";
        }
      }
      if (title.charCodeAt(0) === OPEN_SQUARE_BRACKET) {
        const beforeTitleMatch = beforeTitleRegex.exec(title);
        if (beforeTitleMatch && beforeTitleMatch[0].includes(rawMatchedPart)) {
          skipFromTitle = true;
        }
      }
      if (!mFound) {
        m = {
          mIndex: 0,
          mValue: "",
          matched: [],
          value: hasValueSet(field) ? new ValueSet() : null,
          remove: false,
          processed: false
        };
        result.set(field, m);
      }
      if (m) {
        m.mIndex = matchStart;
        m.mValue = rawMatchedPart;
        m.matched.push(rawMatchedPart);
        if (!hasValueSet(field)) {
          m.value = matchedPart;
        }
        if (handler.matchGroup) {
          if (idxs === null)
            idxs = matchIndices(match, title);
          m.mIndex = idxs[handler.matchGroup * 2];
          m.mValue = match[handler.matchGroup] ?? "";
        }
      }
    }
    if (handler.process) {
      if (mFound && m) {
        m = handler.process(title, m, result);
      } else {
        const emptyMeta = {
          mIndex: 0,
          mValue: "",
          matched: [],
          value: null,
          remove: false,
          processed: false
        };
        m = handler.process(title, emptyMeta, result);
        if (m.value !== null) {
          result.set(field, m);
        }
      }
    }
    if (!m) {
      continue;
    }
    if (m.value !== null && handler.transform) {
      handler.transform(title, m, result);
    }
    if (m.value === null) {
      result.delete(field);
      continue;
    }
    if (!result.has(field) || m.processed && !handler.keepMatching && !hasValueSet(field)) {
      continue;
    }
    const isFirstEpisodeMarker = field === "episodes" && !episodeMarkerSeen && m.mValue !== "";
    let markerAnchorsTitle = false;
    if (isFirstEpisodeMarker) {
      const leadingBracket = title.charCodeAt(0) === OPEN_SQUARE_BRACKET ? beforeTitleRegex.exec(title) : null;
      const startsMidWord = m.mIndex > 0 && letterRegex.test(title[m.mIndex - 1]) && wordCharRegex.test(m.mValue[0]);
      const insideLeadingBracket = leadingBracket !== null && m.mIndex < leadingBracket[0].length;
      markerAnchorsTitle = !startsMidWord && !insideLeadingBracket;
    }
    const removed = handler.remove || m.remove;
    if (removed) {
      m.remove = true;
      if (episodeTitleStart >= 0 && m.mIndex < episodeTitleStart) {
        episodeTitleStart = m.mIndex + m.mValue.length <= episodeTitleStart ? episodeTitleStart - m.mValue.length : m.mIndex;
      }
      title = title.substring(0, m.mIndex) + title.substring(m.mIndex + m.mValue.length);
      grams.spliced(title, m.mIndex);
    }
    if (isFirstEpisodeMarker) {
      episodeMarkerSeen = true;
      if (markerAnchorsTitle) {
        episodeTitleStart = removed ? m.mIndex : m.mIndex + m.mValue.length;
      }
    }
    if (!skipFromTitle && m.mIndex !== 0 && m.mIndex < endOfTitle) {
      endOfTitle = m.mIndex;
    }
    if (m.remove && (skipFromTitle || m.mIndex === 0) && m.mIndex < endOfTitle) {
      endOfTitle -= m.mValue.length;
    }
    m.remove = false;
    m.processed = true;
  }
  const finalResult = {};
  for (const [field, fieldMeta] of result) {
    const v = fieldMeta.value;
    if (v instanceof ValueSet) {
      const values = v.values;
      if (field === "languages" && values.includes("es-419")) {
        finalResult[field] = values.filter((lang) => lang !== "es");
      } else {
        finalResult[field] = values;
      }
    } else {
      finalResult[field] = v;
    }
  }
  const titleEnd = Math.max(Math.min(endOfTitle, title.length), 0);
  let rawTitle = title.substring(0, titleEnd);
  if (finalResult.episodes && finalResult.episodes.length > 0) {
    rawTitle = rawTitle.replace(trailingEpisodePattern, "");
  }
  finalResult.title = cleanTitle(rawTitle);
  const episodesMeta = result.get("episodes");
  if (finalResult.episodes && finalResult.episodes.length > 0 && episodesMeta !== void 0 && /\D/.test(episodesMeta.mValue) && !/\p{L}$/u.test(episodesMeta.mValue) && episodeTitleStart > 0 && episodeTitleStart < title.length) {
    const episodeTitle = extractEpisodeTitle(title, episodeTitleStart, finalResult.group);
    if (episodeTitle) {
      finalResult.episodeTitle = episodeTitle;
    }
  }
  return finalResult;
}

// ../../node_modules/.pnpm/@aiostreams+release-parser@1.0.1/node_modules/@aiostreams/release-parser/dist/transforms.js
function toValue(value) {
  return (title, m) => {
    m.value = value;
  };
}
function toLowercase() {
  return (title, m) => {
    m.value = m.value.toLowerCase();
  };
}
function toUppercase() {
  return (title, m) => {
    m.value = m.value.toUpperCase();
  };
}
function toTrimmed() {
  return (title, m) => {
    m.value = m.value.trim();
  };
}
function toCleanDate() {
  const re = /(\d+)(?:st|nd|rd|th)/g;
  return (title, m) => {
    if (typeof m.value === "string") {
      m.value = m.value.replace(re, "$1");
    }
  };
}
function toCleanMonth() {
  const re = /(?:feb(?:ruary)?|jan(?:uary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)/gi;
  return (title, m) => {
    if (typeof m.value === "string") {
      m.value = m.value.replace(re, (str) => str.substring(0, 3));
    }
  };
}
function toDate(format) {
  const separatorRe = /[.\-/\\]/g;
  return (title, m) => {
    if (typeof m.value === "string") {
      const normalized = m.value.replace(separatorRe, " ");
      const parsed = parseDate(normalized, format);
      m.value = parsed || "";
    }
  };
}
function parseDate(dateStr, format) {
  try {
    if (format === "20060102" && dateStr.length === 8) {
      const year2 = parseInt(dateStr.substring(0, 4));
      const month2 = parseInt(dateStr.substring(4, 6));
      const day2 = parseInt(dateStr.substring(6, 8));
      if (year2 && month2 && day2) {
        const date = new Date(Date.UTC(year2, month2 - 1, day2));
        if (!isNaN(date.getTime())) {
          return date.toISOString().split("T")[0];
        }
      }
      return null;
    }
    const parts = dateStr.trim().split(/\s+/);
    const formatParts = format.split(/\s+/);
    let year = 0, month = 0, day = 0;
    for (let i = 0; i < formatParts.length && i < parts.length; i++) {
      const fmt = formatParts[i];
      const val = parts[i];
      if (fmt === "2006" || fmt === "YYYY") {
        year = parseInt(val);
      } else if (fmt === "06" || fmt === "YY") {
        year = 2e3 + parseInt(val);
        if (year > 2069)
          year -= 100;
      } else if (fmt === "01" || fmt === "MM") {
        month = parseInt(val);
      } else if (fmt === "02" || fmt === "DD" || fmt === "_2") {
        day = parseInt(val);
      } else if (fmt === "Jan" || fmt === "MMM") {
        const months = [
          "jan",
          "feb",
          "mar",
          "apr",
          "may",
          "jun",
          "jul",
          "aug",
          "sep",
          "oct",
          "nov",
          "dec"
        ];
        month = months.indexOf(val.toLowerCase().substring(0, 3)) + 1;
      } else if (fmt === "YYYYMMDD") {
        year = parseInt(val.substring(0, 4));
        month = parseInt(val.substring(4, 6));
        day = parseInt(val.substring(6, 8));
      }
    }
    if (year && month && day) {
      const date = new Date(Date.UTC(year, month - 1, day));
      if (!isNaN(date.getTime())) {
        return date.toISOString().split("T")[0];
      }
    }
    return null;
  } catch {
    return null;
  }
}
function toYear() {
  return (title, m) => {
    if (typeof m.value !== "string") {
      m.value = "";
      return;
    }
    const parts = m.value.split(nonDigitsRegex).filter((p) => p);
    if (parts.length === 1) {
      m.value = parts[0];
      return;
    }
    const start = parts[0];
    const end = parts[1];
    let endYear = parseInt(end);
    if (isNaN(endYear)) {
      m.value = start;
      return;
    }
    const startYear = parseInt(start);
    if (isNaN(startYear)) {
      m.value = "";
      return;
    }
    if (endYear < 100) {
      endYear = endYear + startYear - startYear % 100;
    }
    if (endYear <= startYear) {
      m.value = "";
      return;
    }
    m.value = `${startYear}-${endYear}`;
  };
}
function toIntRange() {
  return (title, m) => {
    if (typeof m.value !== "string") {
      m.value = null;
      return;
    }
    const parts = m.value.replace(nonDigitsRegex, " ").trim().split(" ").filter((p) => p);
    const nums = parts.map((p) => parseInt(p)).filter((n) => !isNaN(n));
    if (nums.length === 2 && nums[0] < nums[1]) {
      const seq = [];
      for (let i = nums[0]; i <= nums[1]; i++) {
        seq.push(i);
      }
      m.value = seq;
      return;
    }
    for (let i = 0; i < nums.length - 1; i++) {
      if (nums[i] + 1 !== nums[i + 1]) {
        m.value = null;
        return;
      }
    }
    m.value = nums;
  };
}
function toWithSuffix(suffix) {
  return (title, m) => {
    if (typeof m.value === "string") {
      m.value = m.value + suffix;
    } else {
      m.value = "";
    }
  };
}
function toBoolean() {
  return (title, m) => {
    m.value = true;
  };
}
function toValueSet(v) {
  return (title, m) => {
    if (m.value instanceof ValueSet) {
      m.value.append(v);
    }
  };
}
function toValueSetWithTransform(toV) {
  return (title, m) => {
    if (m.value instanceof ValueSet) {
      m.value.append(toV(m.mValue));
    }
  };
}
function toValueSetMultiWithTransform(toV) {
  return (title, m) => {
    if (m.value instanceof ValueSet) {
      const values = toV(m.mValue);
      for (const val of values) {
        m.value.append(val);
      }
    }
  };
}
function toIntArray() {
  return (title, m) => {
    if (typeof m.value === "string") {
      const num = parseInt(m.value);
      m.value = !isNaN(num) ? [num] : [];
    } else {
      m.value = [];
    }
  };
}
function toIntRangeTill() {
  return (title, m) => {
    if (typeof m.value !== "string") {
      m.value = null;
      return;
    }
    const parts = m.value.replace(nonDigitsRegex, " ").trim().split(" ").filter((p) => p);
    if (parts.length === 0) {
      m.value = null;
      return;
    }
    const num = parseInt(parts[0]);
    if (!isNaN(num)) {
      const nums = [];
      for (let i = 1; i <= num; i++) {
        nums.push(i);
      }
      m.value = nums;
      return;
    }
    m.value = null;
  };
}

// ../../node_modules/.pnpm/@aiostreams+release-parser@1.0.1/node_modules/@aiostreams/release-parser/dist/validators.js
function validateOr(...validators) {
  return (input, idxs) => {
    return validators.some((v) => v(input, idxs));
  };
}
function validateAnd(...validators) {
  return (input, idxs) => {
    return validators.every((v) => v(input, idxs));
  };
}
function validateLookbehind(pattern, flags, polarity) {
  const flagStr = flags.toLowerCase().replace(/[^gimsuy]/g, "");
  const re = new RegExp(pattern + "$", flagStr);
  return (input, match) => {
    const rv = input.substring(0, match[0]);
    if (polarity) {
      return re.test(rv);
    }
    return !re.test(rv);
  };
}
function validateLookahead(pattern, flags, polarity) {
  const flagStr = flags.toLowerCase().replace(/[^gimsuy]/g, "");
  const re = new RegExp("^" + pattern, flagStr);
  return (input, match) => {
    const rv = input.substring(match[1]);
    if (polarity) {
      return re.test(rv);
    }
    return !re.test(rv);
  };
}
function validateNotAtStart() {
  return (input, match) => {
    return match[0] !== 0;
  };
}
function validateNotAtEnd() {
  return (input, match) => {
    return match[1] !== input.length;
  };
}
function validateNotStartSpaced() {
  return (input, match) => {
    if (match[0] !== 0)
      return true;
    return !/\s$/.test(input.substring(match[0], match[1]));
  };
}
function validateNotMatch(re) {
  return (input, match) => {
    const rv = input.substring(match[0], match[1]);
    return !re.test(rv);
  };
}
function validateMatch(re) {
  return (input, match) => {
    const rv = input.substring(match[0], match[1]);
    return re.test(rv);
  };
}
function validateMatchedGroupsAreSame(...indices) {
  return (input, match) => {
    const first = input.substring(match[indices[0] * 2], match[indices[0] * 2 + 1]);
    for (let i = 1; i < indices.length; i++) {
      const index = indices[i];
      const other = input.substring(match[index * 2], match[index * 2 + 1]);
      if (other !== first) {
        return false;
      }
    }
    return true;
  };
}

// ../../node_modules/.pnpm/@aiostreams+release-parser@1.0.1/node_modules/@aiostreams/release-parser/dist/processors.js
function removeFromValue(re) {
  return (title, m) => {
    if (typeof m.value === "string" && m.value !== "") {
      m.value = m.value.replace(re, "");
    }
    return m;
  };
}

// ../../node_modules/.pnpm/@aiostreams+release-parser@1.0.1/node_modules/@aiostreams/release-parser/dist/handlers.js
var handlers = [
  // Title handlers (lines 285-292 in handlers.go)
  {
    field: "title",
    pattern: /360.Degrees.of.Vision.The.Byakugan'?s.Blind.Spot/i,
    remove: true
  },
  {
    field: "title",
    pattern: /\b(?:INTERNAL|HFR)\b/i,
    remove: true
  },
  {
    field: "title",
    pattern: /413 Days/i,
    remove: true
  },
  // PPV handlers (lines 294-300 in handlers.go)
  {
    field: "ppv",
    pattern: /\bPPV(?:HD)?\b/i,
    transform: toBoolean(),
    remove: true,
    skipFromTitle: true
  },
  {
    field: "ppv",
    pattern: /\b\W?Fight.?Nights?\W?\b/i,
    transform: toBoolean(),
    skipFromTitle: true
  },
  // Site handlers (lines 302-317 in handlers.go)
  {
    field: "site",
    pattern: /^(www?[., ][\w-]+[. ][\w-]+(?:[. ][\w-]+)?)\s+-\s*/i,
    keepMatching: true,
    skipFromTitle: true,
    remove: true
  },
  {
    field: "site",
    pattern: /\bwww[., ][\w-]+[., ](?:rodeo|hair)\b/i,
    remove: true,
    skipFromTitle: true
  },
  // 20-40 group handler, placed before episode handlers to prevent matching as episodes
  {
    field: "group",
    pattern: /\b(20-40)\b$/,
    transform: toValue("20-40"),
    remove: true
  },
  // Episode Code handlers (lines 319-328 in handlers.go)
  {
    field: "episodeCode",
    pattern: /([\[(]([a-z0-9]{8}|[A-Z0-9]{8})[\])])(?:\.[a-zA-Z0-9]{1,5}$|$)/,
    transform: toUppercase(),
    remove: true,
    matchGroup: 1,
    valueGroup: 2
  },
  {
    field: "episodeCode",
    pattern: /\[([A-Z0-9]{8})]/,
    validateMatch: validateMatch(/(?:[A-Z]+\d|\d+[A-Z])/),
    transform: toUppercase(),
    remove: true
  },
  // Resolution handlers (lines 330-378 in handlers.go)
  {
    field: "resolution",
    pattern: /\b(?:4k|2160p|1080p|720p|480p)\b.+\b(4k|2160p|1080p|720p|480p)\b/i,
    transform: toLowercase(),
    remove: true,
    matchGroup: 1
  },
  {
    field: "resolution",
    pattern: /\b[(\[]?4k[)\]]?\b/i,
    transform: toValue("4k"),
    remove: true
  },
  {
    field: "resolution",
    pattern: /21600?[pi]/i,
    transform: toValue("4k"),
    remove: true,
    keepMatching: true
  },
  {
    field: "resolution",
    pattern: /[(\[]?3840x\d{4}[)\]]?/i,
    transform: toValue("4k"),
    remove: true
  },
  {
    field: "resolution",
    pattern: /[(\[]?1920x\d{3,4}[)\]]?/i,
    transform: toValue("1080p"),
    remove: true
  },
  {
    field: "resolution",
    pattern: /[(\[]?1280x\d{3}[)\]]?/i,
    transform: toValue("720p"),
    remove: true
  },
  {
    field: "resolution",
    pattern: /[(\[]?\d{3,4}x(\d{3,4})[)\]]?/i,
    transform: toWithSuffix("p"),
    remove: true
  },
  {
    field: "resolution",
    pattern: /(480|720|1080)0[pi]/i,
    transform: toWithSuffix("p"),
    remove: true
  },
  {
    field: "resolution",
    pattern: /(?:BD|HD|M)(720|1080|2160)/i,
    transform: toWithSuffix("p"),
    remove: true
  },
  {
    field: "resolution",
    pattern: /(480|576|720|1080|2160)[pi]/i,
    transform: toWithSuffix("p"),
    remove: true
  },
  {
    field: "resolution",
    pattern: /(?<!\d)(\d{3,4})[pi]/i,
    transform: toWithSuffix("p"),
    remove: true
  },
  // Date handlers (lines 380-451 in handlers.go)
  {
    field: "date",
    pattern: /(?:\W|^)([(\[]?((?:19[6-9]|20[012])[0-9]([. \-/\\])(?:0[1-9]|1[012])([. \-/\\])(?:0[1-9]|[12][0-9]|3[01]))[)\]]?)(?:\W|$)/,
    validateMatch: validateMatchedGroupsAreSame(3, 4),
    transform: toDate("2006 01 02"),
    remove: true,
    valueGroup: 2,
    matchGroup: 1
  },
  {
    field: "date",
    pattern: /(?:\W|^)[(\[]?((?:0[1-9]|[12][0-9]|3[01])([. \-/\\])(?:0[1-9]|1[012])([. \-/\\])(?:19[6-9]|20[012])[0-9])[)\]]?(?:\W|$)/,
    validateMatch: validateMatchedGroupsAreSame(2, 3),
    transform: toDate("02 01 2006"),
    remove: true
  },
  {
    field: "date",
    pattern: /(?:\W)[(\[]?((?:0[1-9]|1[012])([. \-/\\])(?:0[1-9]|[12][0-9]|3[01])([. \-/\\])(?:19[6-9]|20[012])[0-9])[)\]]?(?:\W|$)/,
    validateMatch: validateMatchedGroupsAreSame(2, 3),
    transform: toDate("01 02 2006"),
    remove: true
  },
  {
    field: "date",
    pattern: /(?:\W)[(\[]?((?:0[1-9]|1[012])([. \-/\\])(?:0[1-9]|[12][0-9]|3[01])([. \-/\\])(?:[0][1-9]|[0126789][0-9]))[)\]]?(?:\W|$)/,
    validateMatch: validateMatchedGroupsAreSame(2, 3),
    transform: toDate("01 02 06"),
    remove: true
  },
  {
    field: "date",
    pattern: /(?:\W)[(\[]?((?:0[1-9]|[12][0-9]|3[01])([. \-/\\])(?:0[1-9]|1[012])([. \-/\\])(?:[0][1-9]|[0126789][0-9]))[)\]]?(?:\W|$)/,
    validateMatch: validateMatchedGroupsAreSame(2, 3),
    transform: toDate("02 01 06"),
    matchGroup: 1,
    remove: true
  },
  {
    field: "date",
    pattern: /(?:\W|^)[(\[]?((?:0?[1-9]|[12][0-9]|3[01])[. ]?(?:st|nd|rd|th)?([. \-/\\])(?:feb(?:ruary)?|jan(?:uary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)([. \-/\\])(?:19[7-9]|20[012])[0-9])[)\]]?(?:\W|$)/i,
    validateMatch: validateMatchedGroupsAreSame(2, 3),
    transform: (title, m, result) => {
      toCleanDate()(title, m, result);
      toCleanMonth()(title, m, result);
      toDate("_2 Jan 2006")(title, m, result);
    },
    remove: true
  },
  {
    field: "date",
    pattern: /(?:\W|^)[(\[]?((?:0?[1-9]|[12][0-9]|3[01])[. ]?(?:st|nd|rd|th)?([. \-/\\])(?:feb(?:ruary)?|jan(?:uary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)([. \-/\\])(?:0[1-9]|[0126789][0-9]))[)\]]?(?:\W|$)/i,
    validateMatch: validateMatchedGroupsAreSame(2, 3),
    transform: (title, m, result) => {
      toCleanDate()(title, m, result);
      toCleanMonth()(title, m, result);
      toDate("_2 Jan 06")(title, m, result);
    },
    remove: true
  },
  {
    field: "date",
    pattern: /(?:\W|^)[(\[]?(20[012][0-9](?:0[1-9]|1[012])(?:0[1-9]|[12][0-9]|3[01]))[)\]]?(?:\W|$)/,
    transform: toDate("20060102"),
    remove: true
  },
  // Year handlers (lines 456-542 in handlers.go)
  {
    field: "year",
    pattern: /[ .]?([(\[*]?((?:19\d|20[012])\d[ .]?-[ .]?(?:19\d|20[012])\d)[*)\]]?)[ .]?/,
    transform: (title, m, result) => {
      toYear()(title, m, result);
      if (!result.has("complete") && typeof m.value === "string" && m.value.includes("-")) {
        result.set("complete", {
          mIndex: m.mIndex,
          mValue: m.mValue,
          matched: [m.mValue],
          value: true,
          remove: false,
          processed: false
        });
      }
    },
    matchGroup: 1,
    valueGroup: 2,
    remove: true
  },
  {
    field: "year",
    pattern: /[(\[*][ .]?((?:19\d|20[012])\d[ .]?-[ .]?\d{2})(?:\s?[*)\]])?/,
    transform: (title, m, result) => {
      toYear()(title, m, result);
      if (!result.has("complete") && typeof m.value === "string" && m.value.includes("-")) {
        result.set("complete", {
          mIndex: m.mIndex,
          mValue: m.mValue,
          matched: [m.mValue],
          value: true,
          remove: false,
          processed: false
        });
      }
    },
    remove: true
  },
  {
    field: "year",
    pattern: /[(\[*]?\b(20[0-9]{2}|2100)[*\])]?/i,
    validateMatch: validateLookahead("(?:\\D*\\d{4}\\b)", "", false),
    transform: toYear(),
    remove: true
  },
  {
    field: "year",
    pattern: /(?:[(\[*]|.)((?:\d|[SE]|Cap[. ]?)?(?:19\d|20[012])\d(?:\d|kbps)?)[*)\]]?/i,
    validateMatch: (input, match) => {
      if (match[0] < 2) {
        return false;
      }
      return input.substring(match[2], match[3]).length === 4;
    },
    transform: toYear(),
    remove: true,
    matchGroup: 1
  },
  {
    field: "year",
    pattern: /^[(\[]?((?:19\d|20[012])\d)(?:\d|kbps)?[)\]]?/,
    validateMatch: (input, match) => {
      const mValue = input.substring(match[0], match[1]);
      if (mValue.length === 4) {
        return match[0] !== 0;
      }
      return mValue.replace(/[()[\]]/g, "").length === 4;
    },
    transform: toYear(),
    remove: true
  },
  // Extended handlers (lines 544-549 in handlers.go)
  {
    field: "extended",
    pattern: /EXTENDED/,
    transform: toBoolean()
  },
  {
    field: "extended",
    pattern: /- Extended/i,
    transform: toBoolean()
  },
  // Edition handlers (lines 551-606 in handlers.go)
  {
    field: "editions",
    pattern: /\b\d{2,3}(?:th)?[\.\s\-\+_\/(),]Anniversary[\.\s\-\+_\/(),](?:Edition|Ed)?\b/i,
    transform: toValueSet("Anniversary Edition"),
    keepMatching: true,
    remove: true,
    skipIfBefore: ["year"]
  },
  {
    field: "editions",
    pattern: /\b(?:D(ragon)?[\.\s\-\+_\/(),]?Box)\b/i,
    transform: toValueSet("Dragon Box"),
    keepMatching: true,
    remove: true
  },
  {
    field: "editions",
    pattern: /\bCC\b|\bcolou?r[.\s-]?corrected\b/i,
    transform: toValueSet("Color Corrected"),
    keepMatching: true,
    remove: true
  },
  {
    field: "editions",
    pattern: /\bUltimate[\.\s\-\+_\/(),]Edition\b/i,
    transform: toValueSet("Ultimate Edition"),
    keepMatching: true,
    remove: true
  },
  {
    // criterion collection
    field: "editions",
    pattern: /\bCriterion\.Collection\b/i,
    transform: toValueSet("Criterion Collection"),
    keepMatching: true,
    remove: true
  },
  {
    field: "editions",
    pattern: /\bDirector\W?s.?Cut\b/i,
    transform: toValueSet("Director's Cut"),
    keepMatching: true,
    remove: true
  },
  {
    field: "editions",
    pattern: /\bCollector\W?s\b/i,
    transform: toValueSet("Collector's Edition"),
    keepMatching: true,
    remove: true
  },
  {
    field: "editions",
    pattern: /\bTheatrical\b/i,
    transform: toValueSet("Theatrical"),
    keepMatching: true,
    remove: true
  },
  {
    field: "editions",
    pattern: /\buncut(?:.gems)?\b/i,
    validateMatch: validateNotMatch(/(?:.gems)/i),
    transform: toValueSet("Uncut"),
    keepMatching: true,
    remove: true
  },
  {
    field: "editions",
    pattern: /\bIMAX\b/i,
    transform: toValueSet("IMAX"),
    keepMatching: true,
    remove: true,
    skipFromTitle: true
  },
  {
    field: "editions",
    pattern: /\bDiamond[\s.]Edition\b/i,
    transform: toValueSet("Diamond Edition"),
    keepMatching: true,
    remove: true
  },
  {
    field: "editions",
    pattern: /\b\.Diamond\.\b/i,
    transform: toValueSet("Diamond Edition"),
    keepMatching: true,
    remove: true
  },
  {
    field: "editions",
    pattern: /\bRemaster(?:ed)?\b|\b[\[(]?REKONSTRUKCJA[\])]?\b/i,
    transform: toValueSet("Remastered"),
    keepMatching: true,
    remove: true
  },
  {
    field: "editions",
    pattern: /\bDC\b/,
    transform: toValueSet("Director's Cut"),
    keepMatching: true,
    remove: true,
    skipIfBefore: ["year"]
  },
  // Release Types handlers (lines 608-623 in handlers.go)
  {
    field: "releaseTypes",
    pattern: /\b((?:OAD|OAV|ODA|ONA|OVA)\b(?:[+&]\b(?:OAD|OAV|ODA|ONA|OVA)\b)?)/i,
    transform: toValueSetMultiWithTransform((v) => {
      const values = [];
      for (const part of v.split(nonAlphasRegex)) {
        if (part) {
          values.push(part.toUpperCase());
        }
      }
      return values;
    }),
    remove: true,
    matchGroup: 1
  },
  {
    field: "releaseTypes",
    pattern: /\b(OAD|OAV|ODA|ONA|OVA)(?:[ .-]*\d{1,3})?(?:v\d)?\b/i,
    transform: toValueSetWithTransform((v) => v.toUpperCase()),
    remove: true,
    matchGroup: 1
  },
  {
    field: "releaseTypes",
    pattern: /\b(?:[Ww]ith[ .])?ASL\b/,
    transform: toValueSet("ASL"),
    keepMatching: true,
    remove: true
  },
  {
    field: "releaseTypes",
    pattern: /\b(?:with[ .])?(?:Audio[ .]Description|Descriptive[ .]Audio)\b/i,
    transform: toValueSet("Audio Description"),
    keepMatching: true,
    remove: true
  },
  // Upscaled handlers (lines 625-636 in handlers.go)
  {
    field: "regraded",
    pattern: /\bRegraded?\b/i,
    transform: toBoolean(),
    remove: true
  },
  {
    field: "upscaled",
    pattern: /\b(?:AI.?)?(Upscal(ed?|ing)|Enhanced?)\b/i,
    transform: toBoolean()
  },
  {
    field: "upscaled",
    pattern: /\b(?:iris2|ups(?:uhd|fhd|hd|4k))\b/i,
    transform: toBoolean()
  },
  {
    field: "upscaled",
    pattern: /\bups\b/i,
    transform: toBoolean(),
    skipIfFirst: true
  },
  // Convert handler (lines 638-643 in handlers.go)
  {
    field: "convert",
    pattern: /\bCONVERT\b/,
    transform: toBoolean(),
    remove: true
  },
  // Hardcoded handler (lines 645-650 in handlers.go)
  {
    field: "hardcoded",
    pattern: /\b(?:HC|HARDCODED)\b/,
    transform: toBoolean(),
    remove: true
  },
  {
    field: "preair",
    pattern: /\bPRE[ .-]?AIR(?:ED)?\b/i,
    remove: true
  },
  // Proper handler (lines 652-657 in handlers.go)
  {
    field: "proper",
    pattern: /\b(?:REAL.)?PROPER\d?\b/i,
    transform: toBoolean(),
    remove: true
  },
  // Repack handler (lines 659-664 in handlers.go)
  {
    field: "repack",
    pattern: /\b(?:REPACK|RERIP)\d?\b/i,
    transform: toBoolean(),
    remove: true
  },
  // Retail handler (lines 666-670 in handlers.go)
  {
    field: "retail",
    pattern: /\bRetail\b/i,
    transform: toBoolean()
  },
  // Documentary handler (lines 672-677 in handlers.go)
  {
    field: "documentary",
    pattern: /\bDOCU(?:menta?ry)?\b/i,
    transform: toBoolean(),
    skipFromTitle: true
  },
  // Unrated handler (lines 679-684 in handlers.go)
  {
    field: "unrated",
    pattern: /\bunrated\b/i,
    transform: toBoolean(),
    remove: true
  },
  // Uncensored handler (lines 686-691 in handlers.go)
  {
    field: "uncensored",
    pattern: /\buncensored\b/i,
    transform: toBoolean(),
    remove: true
  },
  // Commentary handler (lines 693-698 in handlers.go)
  {
    field: "commentary",
    pattern: /\bcommentary\b/i,
    transform: toBoolean(),
    remove: true
  },
  // Region handlers (lines 700-710 in handlers.go)
  {
    field: "region",
    pattern: /R\dJ?\b/,
    remove: true,
    skipIfFirst: true
  },
  {
    field: "region",
    pattern: /\b(PAL|NTSC|SECAM)\b/,
    transform: toUppercase(),
    remove: true
  },
  // Quality/Source handlers (lines 712-1054 in handlers.go)
  {
    field: "quality",
    pattern: /\b(?:H[DQ][ .-]*)?S[ .-]+print/i,
    transform: toValue("CAM"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\b(?:HD[ .-]*)?T(?:ELE)?S(?:YNC)?(?:Rip)?\b/i,
    transform: toValue("TeleSync"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\b(?:HD[ .-]*)?T(?:ELE)?C(?:INE)?(?:Rip)?\b/,
    transform: toValue("TeleCine"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\b(?:DVD?|BD|BR|HD)?[ .-]*Scr(?:eener)?\b/i,
    transform: toValue("SCR"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bP(?:RE)?-?(HD|DVD)(?:Rip)?\b/i,
    transform: toValue("SCR"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\b(Blu[ .-]*Ray)\b(?:.*remux)/i,
    transform: toValue("BluRay REMUX"),
    remove: true,
    matchGroup: 1
  },
  {
    field: "quality",
    pattern: /(?:BD|BR|UHD)[- ]?remux/i,
    transform: toValue("BluRay REMUX"),
    remove: true
  },
  {
    field: "quality",
    pattern: /(?:remux.*)\bBlu[ .-]*Ray\b/i,
    transform: toValue("BluRay REMUX"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bremux\b/i,
    transform: toValue("REMUX"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bBlu[ .-]*Ray\b(?:[ .-]*Rip)?/i,
    validateMatch: (input, match) => {
      return !input.substring(match[0], match[1]).toLowerCase().endsWith("rip");
    },
    transform: toValue("BluRay"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bUHD[ .-]*Rip\b/i,
    transform: toValue("UHDRip"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bHD[ .-]*Rip\b/i,
    transform: toValue("HDRip"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bMicro[ .-]*HD\b/i,
    transform: toValue("HDRip"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\b(?:BR|Blu[ .-]*Ray)[ .-]*Rip\b/i,
    transform: toValue("BRRip"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bBD[ .-]*Rip\b|\bBDR\b|\bBD-RM\b|[\[(]BD[\]) .,-]/i,
    transform: toValue("BDRip"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bVOD[ .-]*Rip\b/i,
    transform: toValue("VODR"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\b(?:HD[ .-]*)?DVD[ .-]*Rip\b/i,
    transform: toValue("DVDRip"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bVHS[ .-]*Rip\b/i,
    transform: toValue("VHSRip"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\b(?:R\d?)?DVD(?:R\d?)?\b/i,
    transform: toValue("DVD"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bVHS\b/i,
    transform: toValue("DVD"),
    remove: true,
    skipIfFirst: true
  },
  {
    field: "quality",
    pattern: /\bPPV[ .-]*HD\b/i,
    transform: toValue("PPV"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bPPVRip\b/i,
    transform: toValue("PPVRip"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bHD.?TV.?Rip\b/i,
    transform: toValue("HDTVRip"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bDVB[ .-]*(?:Rip)?\b/i,
    transform: toValue("HDTV"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bSAT[ .-]*Rips?\b/i,
    transform: toValue("SATRip"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bTVRips?\b/i,
    transform: toValue("TVRip"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bR5\b/i,
    transform: toValue("R5"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bWEB[ .-]*Rip\b/i,
    transform: toValue("WEBRip"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bWEB[ .-]?Cap\b/i,
    transform: toValue("WEBCap"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bWEB[ .-]?DL[ .-]?Rip\b/i,
    transform: toValue("WEB-DLRip"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bWEB[ .-]*(DL|.BDrip|.DLRIP)\b/i,
    transform: toValue("WEB-DL"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bWEB[ .-]?HD\b/i,
    transform: toValue("WEB"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\b(?:DL|WEB|BD|BR)MUX\b/i,
    remove: true
  },
  {
    field: "quality",
    pattern: /\b(W(?:ORK)P(?:RINT))\b/,
    transform: toValue("WORKPRINT"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bPDTV\b/i,
    transform: toValue("PDTV"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bHD(?:.?TV)?\b(?!-ELITE\.NET)/i,
    transform: toValue("HDTV"),
    remove: true
  },
  {
    field: "quality",
    pattern: /\bSD(?:.?TV)?\b/i,
    transform: toValue("SDTV"),
    remove: true
  },
  // Bit Depth handlers (lines 1056-1077 in handlers.go)
  {
    field: "bitDepth",
    pattern: /(?:8|10|12)[-.]?bit\b/i,
    transform: toLowercase(),
    remove: true
  },
  {
    field: "bitDepth",
    pattern: /\bhevc\s?10\b/i,
    transform: toValue("10bit")
  },
  {
    field: "bitDepth",
    pattern: /\bhdr10(?:\+|plus)?\b/i,
    transform: toValue("10bit")
  },
  {
    field: "bitDepth",
    pattern: /\bhi10\b/i,
    transform: toValue("10bit")
  },
  {
    field: "bitDepth",
    process: removeFromValue(/[ -]/)
  },
  // HDR handlers (lines 1079-1101 in handlers.go)
  {
    field: "hdr",
    pattern: /\bDV\b|dolby.?vision|\bDoVi\b/i,
    transform: toValueSet("DV"),
    remove: true,
    keepMatching: true
  },
  {
    field: "hdr",
    pattern: /HDR10(?:\+|plus)/i,
    transform: toValueSet("HDR10+"),
    remove: true,
    keepMatching: true
  },
  {
    field: "hdr",
    pattern: /\bHDR(?:10)?\b/i,
    transform: toValueSet("HDR"),
    remove: true,
    keepMatching: true
  },
  {
    field: "hdr",
    pattern: /\bSDR\b/i,
    transform: toValueSet("SDR"),
    remove: true,
    keepMatching: true
  },
  // 3D handlers (lines 1103-1138 in handlers.go)
  {
    field: "threeD",
    pattern: /\b(3D)\b.*\b(Half-?SBS|H[-\\/]?SBS)\b/i,
    transform: toValue("3D HSBS")
  },
  {
    field: "threeD",
    pattern: /\bHalf.Side.?By.?Side\b/i,
    transform: toValue("3D HSBS")
  },
  {
    field: "threeD",
    pattern: /\b(3D)\b.*\b(Full-?SBS|SBS)\b/i,
    transform: toValue("3D SBS")
  },
  {
    field: "threeD",
    pattern: /\bSide.?By.?Side\b/i,
    transform: toValue("3D SBS")
  },
  {
    field: "threeD",
    pattern: /\b(3D)\b.*\b(Half-?OU|H[-\\/]?OU)\b/i,
    transform: toValue("3D HOU")
  },
  {
    field: "threeD",
    pattern: /\bHalf.?Over.?Under\b/i,
    transform: toValue("3D HOU")
  },
  {
    field: "threeD",
    pattern: /\b(3D)\b.*\b(OU)\b/i,
    transform: toValue("3D OU")
  },
  {
    field: "threeD",
    pattern: /\bOver.?Under\b/i,
    transform: toValue("3D OU")
  },
  {
    field: "threeD",
    pattern: /\b((?:BD)?3D)\b/i,
    transform: toValue("3D"),
    skipIfFirst: true
  },
  // Codec handlers (lines 1140-1167 in handlers.go)
  {
    field: "codec",
    pattern: /\b[xh][-. ]?26[45]/i,
    transform: toLowercase(),
    remove: true
  },
  {
    field: "codec",
    pattern: /\bhevc(?:\s?10)?\b/i,
    transform: toValue("hevc"),
    remove: true,
    keepMatching: true
  },
  {
    field: "codec",
    pattern: /\b(?:dvix|mpeg2|divx|xvid|avc)\b/i,
    transform: toLowercase(),
    remove: true,
    keepMatching: true
  },
  {
    field: "codec",
    pattern: /\bvp[89]\b/i,
    transform: toLowercase(),
    remove: true,
    keepMatching: true
  },
  {
    field: "codec",
    pattern: /\bAV1\b/i,
    transform: toValue("av1"),
    remove: true,
    keepMatching: true
  },
  {
    field: "codec",
    process: removeFromValue(/[ .-]/)
  },
  // Channels handlers (lines 1169-1199 in handlers.go)
  {
    field: "channels",
    pattern: /\bDDP?(51)\b/i,
    transform: toValueSet("5.1"),
    keepMatching: true,
    remove: true,
    matchGroup: 1
  },
  {
    field: "channels",
    pattern: /5[.\s]1(?:ch|-S\d+)?\b/i,
    transform: toValueSet("5.1"),
    keepMatching: true,
    remove: true
  },
  {
    field: "channels",
    pattern: /\b(?:x[2-4]|5[\W]1(?:x[2-4])?)\b/i,
    transform: toValueSet("5.1"),
    keepMatching: true,
    remove: true
  },
  {
    field: "channels",
    pattern: /\b7[.\- ]1(?:.?ch(?:annel)?)?\b/i,
    transform: toValueSet("7.1"),
    keepMatching: true,
    remove: true
  },
  {
    field: "channels",
    pattern: /(?:\b|AAC|DDP)\+?(2[.\s]0)(?:x[2-4])?\b/i,
    validateMatch: validateLookahead("[.\\s](?:19|20)\\d{2}\\b", "i", false),
    skipIfBefore: ["year"],
    transform: toValueSet("2.0"),
    keepMatching: true,
    skipFromTitle: true,
    matchGroup: 1
  },
  {
    field: "channels",
    pattern: /\b2\.0\b/i,
    validateMatch: validateLookahead("[.\\s](?:19|20)\\d{2}\\b", "i", false),
    skipIfBefore: ["year"],
    transform: toValueSet("2.0"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "channels",
    pattern: /\bstereo\b/i,
    transform: toValueSet("stereo"),
    keepMatching: true
  },
  {
    field: "channels",
    pattern: /\bmono\b/i,
    transform: toValueSet("mono"),
    keepMatching: true
  },
  // Audio handlers (lines 1201-1251 in handlers.go)
  {
    field: "audio",
    pattern: /\b(?:.+HR)?(?:DTS.?HD.?Ma(?:ster)?|DTS.?X)\b/i,
    validateMatch: validateNotMatch(/(?:.+HR)/i),
    transform: toValueSet("DTS Lossless"),
    remove: true,
    keepMatching: true
  },
  {
    field: "audio",
    pattern: /\bDTS(?:(?:.?HD.?Ma(?:ster)?|.X))?.?(?:HD.?HR|HD)?\b/i,
    validateMatch: validateNotMatch(/DTS(?:.?HD.?Ma(?:ster)?|.X)/i),
    transform: toValueSet("DTS Lossy"),
    remove: true,
    keepMatching: true
  },
  {
    field: "audio",
    pattern: /\b(?:Dolby.?)?Atmos\b/i,
    transform: toValueSet("Atmos"),
    remove: true,
    keepMatching: true
  },
  {
    field: "audio",
    pattern: /\bTrue[ .-]?HD\b/i,
    transform: toValueSet("TrueHD"),
    keepMatching: true,
    remove: true,
    skipFromTitle: true
  },
  {
    field: "audio",
    pattern: /\bTRUE\b/,
    transform: toValueSet("TrueHD"),
    keepMatching: true,
    remove: true,
    skipFromTitle: true,
    skipIfBefore: ["year", "seasons", "episodes"]
  },
  // More Audio handlers (lines 1253-1521 in handlers.go)
  {
    field: "audio",
    pattern: /\bFLAC(?:\d\.\d)?(?:x\d+)?\b/i,
    transform: toValueSet("FLAC"),
    keepMatching: true,
    remove: true
  },
  {
    field: "audio",
    pattern: /\bDD2?[+p]|DD Plus|Dolby Digital Plus|DDP5[ ._]1/i,
    transform: toValueSet("DDP"),
    keepMatching: true,
    remove: true
  },
  {
    field: "audio",
    pattern: /E-?AC-?3(?:-S\d+)?/i,
    transform: toValueSet("EAC3"),
    keepMatching: true,
    remove: true
  },
  {
    field: "audio",
    pattern: /\b(DD|Dolby.?Digital|DolbyD)\b/i,
    transform: toValueSet("DD"),
    keepMatching: true,
    remove: true
  },
  {
    field: "audio",
    pattern: /\b(AC-?3D?(?:x2)?(?:-S\d+)?)\b/i,
    transform: toValueSet("AC3"),
    keepMatching: true,
    remove: true
  },
  {
    field: "audio",
    pattern: /\bQ?AAC(?:[. ]?2[. ]0|x2)?\b/,
    transform: toValueSet("AAC"),
    keepMatching: true,
    remove: true
  },
  {
    field: "audio",
    pattern: /\bL?PCM\b/i,
    transform: toValueSet("PCM"),
    keepMatching: true,
    remove: true
  },
  {
    field: "audio",
    pattern: /\bOPUS(?:\b|\d)(?:.*[ ._-](?:\d{3,4}p))?/i,
    validateMatch: validateNotMatch(/OPUS(?:\b|\d)(?:.*[ ._-](?:\d{3,4}p))/i),
    transform: toValueSet("OPUS"),
    keepMatching: true,
    remove: true
  },
  {
    field: "audio",
    pattern: /\b(?:H[DQ])?.?(?:Clean.?Aud(?:io)?)\b/i,
    transform: toValueSet("HQ"),
    remove: true,
    keepMatching: true
  },
  {
    field: "channels",
    pattern: /\[([257][.-][01])]/,
    transform: toValueSetWithTransform((v) => v.toLowerCase()),
    remove: true,
    keepMatching: true
  },
  // Size handler
  {
    field: "size",
    pattern: /\b(\d+((\.|,)\d+)?[\s-]?(MB|GB|TB))\b/i,
    remove: true
  },
  // Container handler (lines 1530-1534 in handlers.go)
  {
    field: "container",
    pattern: /\.?[\[(]?\b(MKV|AVI|MP4|WMV|MPG|MPEG)\b[\])]?/i,
    transform: toLowercase()
  },
  // Batch 6: Volumes, Languages, Complete handlers (lines 1536-1749 in handlers.go)
  // Volumes handlers (lines 1548-1591 in handlers.go)
  {
    field: "volumes",
    pattern: /\bvol(?:s|umes?)?[. -]*(?:\d{1,3}[., +/\\&-]+)+\d{1,3}\b/i,
    transform: toIntRange(),
    remove: true
  },
  {
    field: "volumes",
    process: (title, m, result) => {
      const re = /\bvol(?:ume)?[. -]*(\d{1,3})/i;
      let startIndex = 0;
      if (result.has("year")) {
        const yr = result.get("year");
        startIndex = Math.min(yr.mIndex, title.length);
      }
      const match = title.substring(startIndex).match(re);
      if (match && match[1]) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num)) {
          m.mIndex = startIndex + match.index;
          m.mValue = match[0];
          m.value = [num];
          m.remove = true;
        }
      }
      return m;
    }
  },
  // Languages handlers (lines 1599-1612 in handlers.go)
  {
    field: "languages",
    pattern: /\b(temporadas?|completa)\b/i,
    transform: toValueSet("es"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(?:INT[EÉ]GRALE?)\b/i,
    transform: toValueSet("fr"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(?:Saison)\b/i,
    transform: toValueSet("fr"),
    keepMatching: true
  },
  // Complete handlers (lines 1614-1725 in handlers.go)
  {
    field: "complete",
    pattern: /\b(?:INTEGRALE?|INTÉGRALE?)\b/i,
    transform: toBoolean(),
    keepMatching: true,
    remove: true
  },
  {
    field: "complete",
    pattern: /(?:\bthe\W)?(?:\bcomplete|collection|dvd)?\b[ .]?\bbox[ .-]?set\b/i,
    transform: toBoolean()
  },
  {
    field: "complete",
    pattern: /(?:\bthe\W)?(?:\bcomplete|collection|dvd)?\b[ .]?\bmini[ .-]?series\b/i,
    transform: toBoolean()
  },
  {
    field: "complete",
    pattern: /(?:\bthe\W)?(?:\bcomplete|full|\ball)\b.*\b(?:series|seasons|collection|episodes|set|pack|movies)\b/i,
    transform: toBoolean()
  },
  {
    field: "complete",
    pattern: /\b(?:series|seasons|movies?)\b.*\b(?:complete|collection)\b/i,
    transform: toBoolean()
  },
  {
    field: "complete",
    pattern: /(?:\bthe\W)?\bultimate\b[ .]\bcollection\b/i,
    transform: toBoolean(),
    keepMatching: true
  },
  {
    field: "complete",
    pattern: /\bcollection\b.*\b(?:set|pack|movies)\b/i,
    transform: toBoolean()
  },
  {
    field: "complete",
    pattern: /\bcollection(?:(\s\[|\s\())/i,
    transform: toBoolean(),
    remove: true
  },
  {
    field: "complete",
    pattern: /\bkolekcja\b(?:\Wfilm(?:y|ów|ow)?)?/i,
    transform: toBoolean(),
    remove: true
  },
  {
    field: "complete",
    pattern: /duology|trilogy|quadr[oi]logy|tetralogy|pentalogy|hexalogy|heptalogy|anthology/i,
    transform: toBoolean(),
    keepMatching: true
  },
  {
    field: "complete",
    pattern: /\bcompleta\b/i,
    transform: toBoolean(),
    remove: true
  },
  {
    field: "complete",
    pattern: /\bsaga\b/i,
    transform: toBoolean(),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "complete",
    pattern: /\b\[Complete\]\b/i,
    transform: toBoolean(),
    remove: true
  },
  {
    field: "complete",
    pattern: /(?:A.?|The.?)?\bComplete\b/i,
    validateMatch: validateNotMatch(/(?:A.?|The.?)\bComplete/i),
    transform: toBoolean(),
    remove: true
  },
  {
    field: "complete",
    pattern: /\bCOMPLETE\b/,
    transform: toBoolean(),
    remove: true
  },
  // Batch 7: Seasons handlers (lines 1727-1868 in handlers.go)
  {
    field: "seasons",
    pattern: /(?:complete\W|seasons?\W|\W|^)((?:s\d{1,2}[., +/\\&-]+)+s\d{1,2}\b)/i,
    transform: toIntRange(),
    remove: true
  },
  {
    field: "seasons",
    pattern: /(?:complete\W|seasons?\W|\W|^)[(\[]?(s\d{2,}-\d{2,}\b)[)\]]?/i,
    transform: toIntRange(),
    remove: true
  },
  {
    field: "seasons",
    pattern: /(?:complete\W|seasons?\W|\W|^)[(\[]?(s[1-9]-[2-9]\b)[)\]]?/i,
    transform: toIntRange(),
    remove: true
  },
  {
    field: "seasons",
    pattern: /\d+ª(?:.+)?(?:a.?)?\d+ª(?:(?:.+)?(?:temporadas?))/i,
    transform: toIntRange(),
    remove: true
  },
  {
    field: "seasons",
    pattern: /(?:(?:\bthe\W)?\bcomplete\W)?(?:seasons?|[Сс]езон[иы]?|sezon|temporadas?|stagioni)[. ]?[-:]?[. ]?[(\[]?((?:\d{1,2} ?(?:[,/\\&]+ ?)+)+\d{1,2}\b)[)\]]?/i,
    transform: toIntRange()
  },
  {
    field: "seasons",
    pattern: /(?:(?:\bthe\W)?\bcomplete\W)?(?:seasons|(?<!(?:^|[^a-z\d])\d{1,2}(?:-?й)?[. _]?)[Сс]езон[иы]?|sezon|temporadas?|stagioni)[. ]?[-:]?[. ]?[(\[]?((?:\d{1,2}[. -]+)+0?[1-9]\d?\b)(?![. ]*(?:[Сс]ер|[Ээ]пиз))[)\]]?/i,
    transform: toIntRange(),
    remove: true
  },
  {
    field: "seasons",
    pattern: /(?:(?:\bthe\W)?\bcomplete\W)?season[. ]?[(\[]?((?:\d{1,2}[. -]+)+0?\d{1,2}\b)[)\]]?(?:.*\.\w{2,4}$)?/i,
    validateMatch: (input, idxs) => {
      if (/(?:.*\.\w{2,4}$)/i.test(input)) {
        return false;
      }
      const capturedRange = input.substring(idxs[2], idxs[3]);
      if (/\s{2,}/.test(capturedRange)) {
        return false;
      }
      if (/^\[[^\]]+\]/.test(input) && /^\d{1,2} - \d{2,4}$/.test(capturedRange)) {
        return false;
      }
      return true;
    },
    transform: toIntRange(),
    remove: true
  },
  {
    field: "seasons",
    pattern: /(?:(?:\bthe\W)?\bcomplete\W)?\bseasons?\b[. -]?(\d{1,2}[. -]?(?:to|thru|and|\+|:)[. -]?\d{1,2})\b/i,
    transform: toIntRange(),
    remove: true
  },
  {
    field: "seasons",
    pattern: /\bseason\b[ .-]?(\d{1,2}[ .-]?(?:to|thru|and|\+)[ .-]?\bseason\b[ .-]?\d{1,2})/i,
    transform: toIntRange()
  },
  {
    field: "seasons",
    pattern: /(?<!\d)(\d{1,2} ?[-–] ?\d{1,2})[. _]?[Сс]езон(?:[иы]|ов)?(?:\P{L}?\D|$)/iu,
    transform: toIntRange(),
    remove: true
  },
  {
    field: "seasons",
    pattern: /(\d{1,2})(?:-?й)?[. _]?(?:[Сс]езон|sez(?:on)?)(?:\P{L}?\D|$)/iu,
    transform: toIntArray(),
    remove: true
  },
  {
    field: "seasons",
    pattern: /(?:(?:\bthe\W)?\bcomplete\W)?(?:saison|seizoen|sezon(?:SO?)?|stagione|season|series|temp(?:orada)?):?[. ]?(\d{1,2})/i,
    transform: toIntArray()
  },
  {
    field: "seasons",
    pattern: /[Сс]езон:?[. _]?№?(\d{1,2})(?:\d)?/i,
    validateMatch: validateNotMatch(/\d{3}/i),
    transform: toIntArray(),
    remove: true
  },
  {
    field: "seasons",
    pattern: /(?:\D|^)(\d{1,2})Â?[°ºªa]?[. ]*temporada/i,
    transform: toIntArray(),
    remove: true
  },
  {
    field: "seasons",
    // Spanish "Cap.205" / "Cap.1901_1909" is a season+episode composite: SSEE (s2e05, s19e01-09)
    pattern: /\bcaa?p(?:itulo)?s?[. ]?(\d{1,2})\d{2}(?:[ _-]\d{1,4})?\b/i,
    transform: toIntArray()
  },
  {
    field: "seasons",
    pattern: /\bt(\d{1,3})(?:[ex]+|$)/i,
    transform: toIntArray(),
    remove: true
  },
  {
    field: "seasons",
    pattern: /(?:(?:\bthe\W)?\bcomplete)?(?:\W|^)so?([01]?[0-5]?[1-9])(?:[\Wex]|\d{2}\b)/i,
    validateMatch: validateNotStartSpaced(),
    transform: toIntArray(),
    keepMatching: true
  },
  {
    field: "seasons",
    pattern: /(?:so?|t)(\d{1,4})[. ]?[xх-]?[. ]?(?:e|x|х|ep|-|\.)[. ]?\d{1,4}(?:[abc]|v0?[1-4]|\D|$)/i,
    transform: toIntArray()
  },
  {
    field: "seasons",
    pattern: /(?:(?:\bthe\W)?\bcomplete\W)?(?:\W|^)(\d{1,2})[. ]?(?:st|nd|rd|th)[. ]*season/i,
    transform: toIntArray()
  },
  {
    field: "seasons",
    pattern: /(?:\D|^)(\d{1,2})[Xxх]\d{1,3}(?:\D|$)/,
    validateMatch: (input, idxs) => {
      return !(input[idxs[0]] === "." && idxs[0] > 0 && /\d/.test(input[idxs[0] - 1]));
    },
    transform: toIntArray()
  },
  {
    field: "seasons",
    pattern: /\bSn([1-9])(?:\D|$)/,
    transform: toIntArray()
  },
  {
    field: "seasons",
    pattern: /[\[(](\d{1,2})\.\d{1,3}[)\]]/,
    transform: toIntArray()
  },
  {
    field: "seasons",
    pattern: /-\s?(\d{1,2})\.\d{2,3}\s?-/,
    transform: toIntArray()
  },
  {
    field: "seasons",
    pattern: /^(\d{1,2})\.\d{2,3} - /,
    transform: toIntArray(),
    skipIfBefore: ["year", "source", "resolution"]
  },
  {
    field: "seasons",
    pattern: /(?:^|\/)(?:20-20)?(\d{1,2})-\d{2}\b(?:-\d)?/,
    validateMatch: validateNotMatch(/^(?:20-20)|(\d{1,2})-\d{2}\b(?:-\d)/),
    transform: toIntArray()
  },
  {
    field: "seasons",
    pattern: /[^\w-](\d{1,2})-\d{2}(?:\.\w{2,4}$)/,
    transform: toIntArray()
  },
  {
    field: "seasons",
    pattern: /(?:\bEp?(?:isode)? ?\d+\b.*)?\b(\d{2})[ ._]\d{2}(?:.F)?\.\w{2,4}$/,
    validateMatch: validateNotMatch(/(?:\bEp?(?:isode)? ?\d+\b.*)/),
    transform: toIntArray()
  },
  {
    field: "seasons",
    pattern: /\bEp(?:isode)?\W+(\d{1,2})\.\d{1,3}\b/i,
    transform: toIntArray()
  },
  {
    field: "seasons",
    pattern: /(?:(?:\bthe\W)?\bcomplete)?(?:[a-z])?\bs(\d{1,3})(?:[\Wex]|\d{2}\b|$)/i,
    validateMatch: validateAnd(validateNotMatch(/(?:[a-z])\bs\d{1,3}/i), validateNotStartSpaced()),
    transform: toIntArray(),
    keepMatching: true
  },
  {
    field: "seasons",
    pattern: /\bSeasons?\b.*\b(\d{1,2}-\d{1,2})\b/i,
    transform: toIntRange()
  },
  {
    field: "seasons",
    pattern: /(?:\W|^)(\d{1,2})(?:e|ep)\d{1,3}(?:\W|$)/i,
    transform: toIntArray()
  },
  /**
   * 	// ~ parser.add_handler("seasons", regex.compile(r"\bТВ-(\d{1,2})\b", regex.IGNORECASE), array(integer))
    {
        Field:     "seasons",
        Pattern:   regexp.MustCompile(`(?i)[\[\(]ТВ-(\d{1,2})[\)\]]`),
        Transform: to_int_array(),
    },
   */
  {
    field: "seasons",
    pattern: /[\[\(]ТВ-(\d{1,2})(?:[\)\]]|,(?!\s*(?:ТВ-|\d)))/i,
    transform: toIntArray()
  },
  // Batch 8: Episodes handlers (lines 1870-2125 in handlers.go)
  {
    field: "episodes",
    pattern: /(?:[\W\d]|^)e[ .]?[(\[]?(\d{1,3}(?:[à .-]*(?:[&+]|e){1,2}[ .]?\d{1,3})+)(?:\W|$)/i,
    transform: toIntRange()
  },
  {
    field: "episodes",
    pattern: /(?:[\W\d]|^)ep[ .]?[(\[]?(\d{1,3}(?:[ .-]*(?:[&+]|ep){1,2}[ .]?\d{1,3})+)(?:\W|$)/i,
    transform: toIntRange()
  },
  {
    field: "episodes",
    pattern: /(?:[\W\d]|^)\d+[xх][ .]?[(\[]?(\d{1,3}(?:[ .]?[xх][ .]?\d{1,3})+)(?:\W|$)/i,
    transform: toIntRange()
  },
  {
    field: "episodes",
    pattern: /(?:[\W\d]|^)(?:episodes?|[Сс]ерии:?)[ .]?[(\[]?(\d{1,3}(?:[ .+]*[&+][ .]?\d{1,3})+)(?:\W|$)/i,
    transform: toIntRange()
  },
  {
    field: "episodes",
    pattern: /[(\[]?(?:\D|^)(\d{1,3}[ .]?ao[ .]?\d{1,3})[)\]]?(?:\W|$)/i,
    transform: toIntRange()
  },
  {
    field: "episodes",
    pattern: /(?:[\W\d]|^)(?:e|eps?|episodes?|[Сс]ерии:?|\d+[xх])[ .]*[(\[]?(\d{1,3}(?:-\d{1,3})+)(?:\W|$)/i,
    transform: toIntRange()
  },
  {
    field: "episodes",
    pattern: /\bs\d{1,2}[ .]*-[ .]*\b(\d{1,3}(?:[ .]*~[ .]*\d{1,3})+)\b/i,
    transform: toIntRange()
  },
  {
    field: "episodes",
    pattern: /(?:so?|t)\d{1,4}[. ]?[xх-]?[. ]?(?:e|x|х|ep)[. ]?(\d{1,4})(?:[abc]|v0?[1-4]|\D|$)/i,
    remove: true,
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /(?:so?|t)\d{1,2}\s?[-.]\s?(\d{1,4})(?:[abc]|v0?[1-4]|\D|$)/i,
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /\b(?:so?|t)\d{2}(\d{2})\b/i,
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /(?:\W|^)(\d{1,3}(?:[ .]*~[ .]*\d{1,3})+)(?:\W|$)/i,
    transform: toIntRange()
  },
  {
    field: "episodes",
    pattern: /-\s(\d{1,3}[ .]*-[ .]*\d{1,3})(?:-\d*)?(?:\W|$)/i,
    validateMatch: validateNotMatch(/-\s(\d{1,3}[ .]*-[ .]*\d{1,3})(?:-\d*)/i),
    transform: toIntRange()
  },
  {
    field: "episodes",
    pattern: /s\d{1,2}\s?\((\d{1,3}[ .]*-[ .]*\d{1,3})\)/i,
    transform: toIntRange()
  },
  {
    field: "episodes",
    pattern: /(?:^|\/)(?:20-20)?\d{1,2}-(\d{2})\b(?:-\d)?/,
    validateMatch: validateNotMatch(/^(?:20-20)|\d{1,2}-(\d{2})\b(?:-\d)/),
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /(?:\d-)?\b\d{1,2}-(\d{2})(?:\.\w{2,4}$)/,
    validateMatch: validateNotMatch(/(?:\d-)\b\d{1,2}-(\d{2})/),
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /(?:^\[.+].+)([. ]+-[. ]*(\d{1,4})[. ]+)(?:\W)/i,
    transform: toIntArray(),
    valueGroup: 2,
    matchGroup: 1
  },
  {
    field: "episodes",
    pattern: /(?:(?:seasons?|[Сс]езон[иы]?)\P{L}*)?(?:[ .(\[-]|^)(\d{1,3}(?:[ .]?[,&+~][ .]?\d{1,3})+)(?:[ .)\]-]|$)/iu,
    validateMatch: validateAnd(validateNotMatch(/(?:(?:seasons?|[Сс]езон[иы]?)\P{L}*)/iu), (input, idxs) => {
      const capStart = idxs[2];
      const capEnd = idxs[3];
      if (capStart >= 2 && /\d\./.test(input.substring(capStart - 2, capStart))) {
        return false;
      }
      if (/^\.\d/.test(input.substring(capEnd, capEnd + 2))) {
        return false;
      }
      return true;
    }),
    transform: toIntRange()
  },
  {
    field: "episodes",
    pattern: /(?:(?:seasons?|[Сс]езон[иы]?)\P{L}*)?(?:20-20)?(?:[ .(\[-]|^)(\d{1,4}(?:-\d{1,4})+)(?:[ .)(\]]|[+-]\D|$)/iu,
    validateMatch: validateAnd(validateNotMatch(/(?:seasons?|[Сс]езон[иы]?)\P{L}*|^(?:20-20)/iu), validateOr(validateLookbehind("Tatsuki[\\s._-]Fujimoto", "i", false), validateNotMatch(/\b17-26\b/))),
    transform: toIntRange()
  },
  {
    field: "episodes",
    // "Season 3-01" is season 3 episode 1
    pattern: /\bseason[. ]?\d{1,2}[. ]?-[. ]?(\d{1,3})(?:\D|$)/i,
    transform: (title, m, result) => {
      const sm = result.get("seasons");
      if (sm && Array.isArray(sm.value) && sm.value.length > 1) {
        m.value = null;
        return;
      }
      toIntArray()(title, m, result);
    }
  },
  {
    field: "episodes",
    pattern: /\bEp(?:isode)?\W+\d{1,2}\.(\d{1,3})\b/i,
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /Ep.\d+.-.\d+/i,
    transform: toIntRange(),
    remove: true
  },
  {
    field: "episodes",
    pattern: /(\d{1,3})[. ]?(?:of|из|iz)[. ]?\d{1,3}/i,
    validateMatch: validateAnd(validateLookbehind("(?:\\D|^)", "i", true), validateLookahead("(?:\\D|$)", "i", true)),
    transform: toIntRangeTill()
  },
  {
    field: "episodes",
    // Spanish "Cap.205" / "Cap.1901_1909" is a season+episode composite: SSEE (s2e05, s19e01-09)
    pattern: /\bcaa?p(?:itulo)?s?[. ]?(\d{1,2})(\d{2})(?:[ _-](\d{1,2})(\d{2}))?\b/i,
    remove: true,
    transform: (title, m, result) => {
      const cm = /(\d{1,2})(\d{2})(?:[ _-](\d{1,2})(\d{2}))?\b\s*$/.exec(m.mValue);
      if (!cm) {
        m.value = null;
        return;
      }
      const season = parseInt(cm[1], 10);
      const epStart = parseInt(cm[2], 10);
      const epEnd = cm[4] !== void 0 ? parseInt(cm[4], 10) : NaN;
      const sm = result.get("seasons");
      const parsedSeason = sm && Array.isArray(sm.value) && sm.value.length === 1 ? sm.value[0] : void 0;
      if (parsedSeason !== void 0 && parsedSeason !== season) {
        const whole1 = parseInt(cm[1] + cm[2], 10);
        const whole2 = cm[3] !== void 0 ? parseInt(cm[3] + cm[4], 10) : NaN;
        if (!isNaN(whole2) && whole2 > whole1) {
          const eps = [];
          for (let i = whole1; i <= whole2; i++)
            eps.push(i);
          m.value = eps;
        } else {
          m.value = [whole1];
        }
        return;
      }
      if (!isNaN(epEnd) && epEnd > epStart) {
        const eps = [];
        for (let i = epStart; i <= epEnd; i++)
          eps.push(i);
        m.value = eps;
      } else {
        m.value = [epStart];
      }
    }
  },
  {
    field: "episodes",
    pattern: /(?:\b[ée]p?(?:isode)?|[Ээ]пизод|[Сс]ер(?:ии|ия|\.)?|caa?p(?:itulo)?|epis[oó]dio)[. ]?[-:#№]?[. ]?(\d{1,4})(?:[abc]|v0?[1-4]|\W|$)/i,
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /\b(\d{1,3})(?:-?я)?[ ._-]*(?:ser(?:i?[iyj]a|\b)|[Сс]ер(?:ии|ия|\.)?)/i,
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /(?:\D|^)\d{1,2}[. ]?[Xxх][. ]?(\d{1,3})(?:[abc]|v0?[1-4]|\D|$)/i,
    validateMatch: (input, idxs) => {
      return !(input[idxs[0]] === "." && idxs[0] > 0 && /\d/.test(input[idxs[0] - 1]));
    },
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /[\[(]\d{1,2}\.(\d{1,3})[)\]]/i,
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /\b[Ss](?:eason\W?)?\d{1,2}[ .](\d{1,2})\b/,
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /-\s?\d{1,2}\.(\d{2,3})\s?-/i,
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /^\d{1,2}\.(\d{2,3}) - /,
    skipIfBefore: ["year", "source", "resolution"],
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /\b\d{2}[ ._-](\d{2})(?:.F)?\.\w{2,4}$/i,
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /(?:^)?\[(\d{2,3})](?:(?:\.\w{2,4})?$)?/i,
    validateMatch: validateAnd(validateNotAtStart(), validateNotAtEnd(), validateNotMatch(/(?:720|1080)|\[(\d{2,3})](?:(?:\.\w{2,4})$)/i)),
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /\bodc[. ]+(\d{1,3})\b/i,
    transform: toIntArray()
  },
  {
    field: "episodes",
    pattern: /\b264\b|\b265\b/i,
    validateMatch: (input, match) => {
      const re = /\b[xh]\b/i;
      return !re.test(input.substring(0, match[0]));
    },
    transform: toIntArray(),
    remove: true
  },
  {
    field: "episodes",
    pattern: /(?:\W|^)(?:\d+)?(?:e|ep)(\d{1,3})(?:\W|$)/i,
    transform: toIntArray(),
    remove: true
  },
  {
    field: "episodes",
    pattern: /\d+.-.\d+TV/i,
    transform: toIntRange(),
    remove: true
  },
  {
    field: "episodes",
    pattern: /season\s*\d{1,2}\s*(\d{1,4}\s*-\s*\d{1,4})/i,
    validateMatch: validateNotMatch(/season\s*\d{1,2}\s*-/i),
    transform: toIntRange()
  },
  {
    field: "episodes",
    process: (title, m, result) => {
      if (m.value !== null && m.value !== void 0) {
        return m;
      }
      const btRe = /(?:movie\W*|film\W*|^)?(?:[ .]+-[ .]+|[(\[][ .]*)(\d{1,4})(?:a|b|v\d|\.\d)?(?:\W|$)(?:movie|film|\d+)?/i;
      const btReNegBefore = /(?:movie\W*|film\W*)(?:[ .]+-[ .]+|[(\[][ .]*)(\d{1,4})/i;
      const btReNegAfter = /(?:movie|film)|(\d{1,4})(?:a|b|v\d|\.\d)(?:\W)(?:\d+)/i;
      const mtRe = /^(?:[(\[-][ .]?)?(\d{1,4})(?:a|b|v\d)?(?:\Wmovie|\Wfilm|-\d)?(?:\W|$)/i;
      const mtReNegAfter = /(\d{1,4})(?:a|b|v\d)?(?:\Wmovie|\Wfilm|-\d)/i;
      const commonResolutionNeg = /\[(?:480|720|1080)\]/;
      const commonFPSNeg = /\d+(?:fps|帧率?)/i;
      let startIndex = 0;
      for (const component of ["year", "seasons"]) {
        if (result.has(component)) {
          const cm = result.get(component);
          if (cm.mIndex > 0 && (startIndex === 0 || cm.mIndex < startIndex)) {
            startIndex = cm.mIndex;
          }
        }
      }
      let endIndex = title.length;
      for (const component of ["resolution", "quality", "codec", "audio"]) {
        if (result.has(component)) {
          const cm = result.get(component);
          if (cm.mIndex > 0 && cm.mIndex < endIndex) {
            endIndex = cm.mIndex;
          }
        }
      }
      const beginningTitle = title.substring(0, endIndex);
      startIndex = Math.min(startIndex, title.length);
      const middleTitle = title.substring(startIndex, Math.max(endIndex, startIndex));
      let match = beginningTitle.match(btRe);
      let mStr = "";
      if (match && match.index !== void 0) {
        mStr = match[0];
        const matchEndPos = match.index + match[0].length;
        const nextCharIsWordChar = matchEndPos >= beginningTitle.length && endIndex < title.length && /\w/.test(title[endIndex]);
        if (match.index === 0 || btReNegBefore.test(mStr) || btReNegAfter.test(mStr) || commonResolutionNeg.test(mStr) || commonFPSNeg.test(mStr) || nextCharIsWordChar) {
          match = null;
          mStr = "";
        } else if (match[1]) {
          mStr = match[1];
        }
      }
      if (!mStr && endIndex > 0 && endIndex < title.length) {
        const dotEpisodeRe = /[ ._](\d{2,3})(?:[ ._]?v\d)?[ ._(\[]*$/i;
        const endSection = title.substring(0, endIndex);
        const dotMatch = endSection.match(dotEpisodeRe);
        if (dotMatch && dotMatch.index !== void 0 && dotMatch[1]) {
          const capStart = dotMatch.index + dotMatch[0].indexOf(dotMatch[1]);
          const sm = result.get("seasons");
          const overlapsSeasons = sm !== void 0 && sm.mValue !== "" && capStart >= sm.mIndex && capStart < sm.mIndex + sm.mValue.length;
          const ym = result.get("year");
          const yearInBetween = ym !== void 0 && ym.mIndex >= capStart && ym.mIndex <= endIndex;
          if (!overlapsSeasons && !yearInBetween) {
            mStr = dotMatch[1];
          }
        }
      }
      if (!mStr) {
        match = middleTitle.match(mtRe);
        if (match && match.index !== void 0 && match[1]) {
          const captureGroupIndex = match[0].indexOf(match[1]);
          const fromCaptureGroup = middleTitle.substring(match.index + captureGroupIndex);
          if (mtReNegAfter.test(fromCaptureGroup) || commonResolutionNeg.test(mStr)) {
            match = null;
            mStr = "";
          } else {
            mStr = match[1];
          }
        }
      }
      if (mStr) {
        mStr = mStr.replace(/\D/g, "");
        const ep = parseInt(mStr, 10);
        const ym = result.get("year");
        const isYearDuplicate = ym !== void 0 && String(ym.value) === mStr;
        if (!isNaN(ep) && !isYearDuplicate) {
          m.mIndex = title.indexOf(mStr);
          m.mValue = mStr;
          m.value = [ep];
        }
      }
      return m;
    }
  },
  // Batch 9: Subbed, Dubbed, Multi-language detection (lines 2259-2290 in handlers.go)
  {
    field: "quality",
    pattern: /\b(?:H[DQ][ .-]*)?CAM(?:H[DQ])?(?:[ .-]*Rip)?\b/i,
    transform: toValue("CAM"),
    skipIfFirst: true,
    remove: true,
    retryPastTitle: /^cam$/i
  },
  {
    field: "quality",
    pattern: /\b(?:\w.)?WEB\b|\bWEB(?:(?:[ \.\-\(\],]+\d))?\b/i,
    validateMatch: validateNotMatch(/\b(?:\w.)WEB\b|\bWEB(?:(?:[ \.\-\(\],]+\d))\b/i),
    transform: toValue("WEB"),
    remove: true,
    skipFromTitle: true,
    retryPastTitle: /^web$/i
  },
  {
    field: "country",
    pattern: /\b(US|UK|AU|NZ)\b/,
    mustEndTitle: true
  },
  {
    field: "editions",
    pattern: /\b(?:custom.?)?Extended(?:[\.\s\-\+_\/(),](?:Editions?|Cut))?\b/i,
    transform: toValueSet("Extended Edition"),
    keepMatching: true,
    remove: true,
    mustEndTitle: true
  },
  {
    field: "subbed",
    pattern: /\bSUB(?:FRENCH)\b|\b(?:DAN|E|FIN|PL|SLO|SWE)SUBS?\b/i,
    transform: toBoolean()
  },
  {
    field: "languages",
    pattern: /\bmulti(?:ple)?[ .-]*(?:su?$|sub\w*|dub\w*)\b|msub/i,
    transform: toValueSet("multi subs"),
    keepMatching: true,
    remove: true
  },
  {
    field: "languages",
    pattern: /\bmulti(?:ple)?[ .-]*(?:lang(?:uages?)?|audio|VF2)?\b/i,
    transform: toValueSet("multi audio"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\btri(?:ple)?[ .-]*(?:audio|dub\w*)\b/i,
    transform: toValueSet("multi audio"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bdual[ .-]*(?:au?$|[aá]udio|line)\b/i,
    transform: toValueSet("dual audio"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bdual\b(?:[ .-]*sub)?/i,
    validateMatch: validateNotMatch(/(?:[ .-]*sub)/i),
    transform: toValueSet("dual audio"),
    keepMatching: true
  },
  // Batch 10: Detailed language handlers, subbed/dubbed, network, size, group, extension (lines 2291-3592)
  // English language handlers
  {
    field: "languages",
    pattern: /\bengl?(?:sub[A-Z]*)?\b/i,
    transform: toValueSet("en"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\beng?sub[A-Z]*\b/i,
    transform: toValueSet("en"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bing(?:l[eéê]s)?\b/i,
    transform: toValueSet("en"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\besub\b/i,
    transform: toValueSet("en"),
    keepMatching: true,
    remove: true
  },
  {
    field: "languages",
    pattern: /\benglish\W+(?:subs?|sdh|hi)\b/i,
    transform: toValueSet("en"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bEN\b/i,
    transform: toValueSet("en"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\benglish?\b/i,
    transform: toValueSet("en"),
    keepMatching: true,
    skipIfFirst: true
  },
  // Japanese language handlers
  {
    field: "languages",
    pattern: /\b(?:JP|JAP|JPN)\b/i,
    transform: toValueSet("ja"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /(japanese|japon[eê]s)\b/i,
    transform: toValueSet("ja"),
    keepMatching: true,
    skipIfFirst: true
  },
  // Korean language handlers
  {
    field: "languages",
    pattern: /\b(?:KOR|kor[ .-]?sub)\b/i,
    transform: toValueSet("ko"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /(korean|coreano)\b/i,
    transform: toValueSet("ko"),
    keepMatching: true,
    skipIfFirst: true
  },
  // Chinese language handlers
  {
    field: "languages",
    pattern: /\b(?:traditional\W*chinese|chinese\W*traditional)(?:\Wchi)?\b/i,
    transform: toValueSet("zh-tw"),
    keepMatching: true,
    remove: true
  },
  {
    field: "languages",
    pattern: /\bzh-hant\b/i,
    transform: toValueSet("zh-tw"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(?:mand[ae]rin|ch[sn])\b/i,
    transform: toValueSet("zh"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /(?:shang-?)?\bCH(?:I|T)\b/i,
    validateMatch: validateNotMatch(/shang-?/i),
    transform: toValueSet("zh"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\b(chinese|chin[eê]s)\b/i,
    transform: toValueSet("zh"),
    keepMatching: true,
    skipIfFirst: true
  },
  {
    field: "languages",
    pattern: /\bzh-hans\b/i,
    transform: toValueSet("zh"),
    keepMatching: true
  },
  // French language handlers
  {
    field: "languages",
    pattern: /\bFR(?:a|e|anc[eê]s|VF[FQIB2]?)\b/i,
    transform: toValueSet("fr"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\b(?:TRUE|SUB).?FRENCH\b|\bFRENCH\b|\bFre?\b/,
    transform: toValueSet("fr"),
    keepMatching: true,
    remove: true
  },
  {
    field: "languages",
    pattern: /\b\[?(?:VF[FQRIB2]?\]?\b|(?:VOST)?FR2?)\b/,
    transform: toValueSet("fr"),
    keepMatching: true,
    remove: true
  },
  {
    field: "languages",
    pattern: /\bVOST(?:FR?|A)?\b/i,
    transform: toValueSet("fr"),
    keepMatching: true
  },
  // Spanish/Latino language handlers
  {
    field: "languages",
    pattern: /\b(?:spanish\W?latin|american\W*(?:spa|esp?))\b/i,
    transform: toValueSet("es-419"),
    keepMatching: true,
    remove: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\b(?:audio.)?lat(?:in?|ino)?\b/i,
    transform: toValueSet("es-419"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(?:audio.)?(?:ESP?|spa|(?:en[ .]+)?espa[nñ]ola?|castellano)\b/i,
    transform: toValueSet("es"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bes(?:\.(?:ass|ssa|srt|sub|idx)$)/i,
    transform: toValueSet("es"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bspanish\W+subs?\b/i,
    transform: toValueSet("es"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(spanish|espanhol)\b/i,
    transform: toValueSet("es"),
    keepMatching: true,
    skipIfFirst: true
  },
  {
    field: "languages",
    pattern: /\bSP\b/i,
    validateMatch: validateAnd(validateLookbehind("(?:w{3}\\.\\w+\\.)", "i", false), validateOr(validateLookahead("(?:[ .,/-]+(?:[A-Z]{2}[ .,/-]+){2,})", "i", true), validateLookbehind("(?:(?:[ .,/\\[-]+[A-Z]{2}){2,}[ .,/-]+)", "i", true), validateAnd(validateLookahead("(?:[ .,/-]+[A-Z]{2}(?:[ .,/-]|$))", "i", true), validateLookbehind("(?:[ .,/\\[-]+[A-Z]{2}[ .,/-]+)", "i", true)))),
    transform: toValueSet("es"),
    keepMatching: true,
    remove: true
  },
  // Portuguese language handlers
  {
    field: "languages",
    pattern: /\b(?:p[rt]|en|port)[. (\\/-]*BR\b/i,
    transform: toValueSet("pt"),
    keepMatching: true,
    remove: true
  },
  {
    field: "languages",
    pattern: /\bbr(?:a|azil|azilian)\W+(?:pt|por)\b/i,
    transform: toValueSet("pt"),
    keepMatching: true,
    remove: true
  },
  {
    field: "languages",
    pattern: /\b(?:leg(?:endado|endas?)?|dub(?:lado)?|portugu[eèê]se?)[. -]*BR\b/i,
    transform: toValueSet("pt"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bleg(?:endado|endas?)\b/i,
    transform: toValueSet("pt"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bportugu[eèê]s[ea]?\b/i,
    transform: toValueSet("pt"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bPT[. -]*(?:PT|ENG?|sub(?:s|titles?))\b/i,
    transform: toValueSet("pt"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bpt(?:\.(?:ass|ssa|srt|sub|idx)$)/i,
    transform: toValueSet("pt"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bpt\b/i,
    // `Pt 2` abbreviates Part, so a following number rules out the language.
    validateMatch: validateLookahead("[ ._-]*\\d", "i", false),
    transform: toValueSet("pt"),
    keepMatching: true,
    remove: true
  },
  {
    field: "languages",
    pattern: /\bpor\b/i,
    transform: toValueSet("pt"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Italian language handlers
  {
    field: "languages",
    pattern: /\bITA\b/i,
    transform: toValueSet("it"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bIT\b/i,
    validateMatch: validateAnd(validateLookbehind("(?:w{3}\\.\\w+\\.)", "i", false), validateOr(validateLookahead("(?:[ .,/-]+(?:[A-Z]{2}[ .,/-]+){2,})", "i", true), validateLookbehind("(?:(?:[ .,/\\[-]+[A-Z]{2}){2,}[ .,/-]+)", "i", true))),
    transform: toValueSet("it"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bit/i,
    validateMatch: validateLookahead("(?:\\.(?:ass|ssa|srt|sub|idx)$)", "i", true),
    transform: toValueSet("it"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bitaliano?\b/i,
    transform: toValueSet("it"),
    keepMatching: true,
    skipIfFirst: true
  },
  // Greek language handlers
  {
    field: "languages",
    pattern: /\bgreek[ .-]*(?:audio|lang(?:uage)?|subs?(?:titles?)?)?\b/i,
    transform: toValueSet("el"),
    keepMatching: true,
    skipIfFirst: true
  },
  // German language handlers
  {
    field: "languages",
    pattern: /\b(?:GER|DEU)\b/i,
    transform: toValueSet("de"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bde\b/i,
    validateMatch: validateLookahead("(?:[ .,/-]+(?:[A-Z]{2}[ .,/-]+){2,})", "i", true),
    transform: toValueSet("de"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bde\b/i,
    transform: toValueSet("de"),
    validateMatch: validateLookbehind("(?:[ .,/-]+(?:[A-Z]{2}[ .,/-]+){2,})", "i", true),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bde\b/i,
    transform: toValueSet("de"),
    validateMatch: validateAnd(validateLookbehind("(?:[ .,/-]+[A-Z]{2}[ .,/-]+)", "i", true), validateLookahead("(?:[ .,/-]+[A-Z]{2}[ .,/-]+)", "i", true)),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bde(?:\.(?:ass|ssa|srt|sub|idx)$)/i,
    transform: toValueSet("de"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\b(german|alem[aã]o)\b/i,
    transform: toValueSet("de"),
    keepMatching: true,
    skipIfFirst: true
  },
  // Russian language handlers
  {
    field: "languages",
    pattern: /\bRUS?\b/i,
    transform: toValueSet("ru"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /(russian|russo)\b/i,
    transform: toValueSet("ru"),
    keepMatching: true,
    skipIfFirst: true
  },
  // Ukrainian language handlers
  {
    field: "languages",
    pattern: /\bUKR\b/i,
    transform: toValueSet("uk"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bukrainian\b/i,
    transform: toValueSet("uk"),
    keepMatching: true,
    skipIfFirst: true
  },
  // Indian language handlers
  {
    field: "languages",
    pattern: /\bhin(?:di)?\b/i,
    transform: toValueSet("hi"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(?:(?:w{3}\.\w+\.)?tel(?:\W*aviv)?|telugu)\b/i,
    validateMatch: validateNotMatch(/(?:(?:w{3}\.\w+\.)tel)|(?:tel(?:\W*aviv))/i),
    transform: toValueSet("te"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bt[aâ]m(?:il)?\b/i,
    transform: toValueSet("ta"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(?:(?:w{3}\.\w+\.)?MAL(?:ay)?|malayalam)\b/i,
    validateMatch: validateNotMatch(/\b(?:(?:w{3}\.\w+\.)MAL)\b/i),
    transform: toValueSet("ml"),
    keepMatching: true,
    remove: true,
    skipIfFirst: true
  },
  {
    field: "languages",
    pattern: /\b(?:(?:w{3}\.\w+\.)?KAN(?:nada)?|kannada)\b/i,
    validateMatch: validateNotMatch(/\b(?:(?:w{3}\.\w+\.)KAN)\b/i),
    transform: toValueSet("kn"),
    keepMatching: true,
    remove: true
  },
  {
    field: "languages",
    pattern: /\b(?:(?:w{3}\.\w+\.)?MAR(?:a(?:thi)?)?|marathi)\b/i,
    validateMatch: validateNotMatch(/\b(?:(?:w{3}\.\w+\.)MAR)\b/i),
    transform: toValueSet("mr"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(?:(?:w{3}\.\w+\.)?GUJ(?:arati)?|gujarati)\b/i,
    validateMatch: validateNotMatch(/\b(?:(?:w{3}\.\w+\.)GUJ)\b/i),
    transform: toValueSet("gu"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(?:(?:w{3}\.\w+\.)?PUN(?:jabi)?|punjabi)\b/i,
    validateMatch: validateNotMatch(/\b(?:(?:w{3}\.\w+\.)PUN)\b/i),
    transform: toValueSet("pa"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(?:(?:w{3}\.\w+\.)?BEN(?:.\bThe|and|of\b)?(?:gali)?|bengali)\b/i,
    validateMatch: validateNotMatch(/\b(?:(?:w{3}\.\w+\.)BEN)|(?:BEN)(?:.\bThe|and|of\b)\b/i),
    transform: toValueSet("bn"),
    keepMatching: true,
    skipIfFirst: true
  },
  // Baltic language handlers
  {
    field: "languages",
    pattern: /\b(?:YTS\.)?LT\b/i,
    validateMatch: validateNotMatch(/(?:YTS\.)/i),
    transform: toValueSet("lt"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\blithuanian\b/i,
    transform: toValueSet("lt"),
    keepMatching: true,
    skipIfFirst: true
  },
  {
    field: "languages",
    pattern: /\blatvian\b/i,
    transform: toValueSet("lv"),
    keepMatching: true,
    skipIfFirst: true
  },
  {
    field: "languages",
    pattern: /\bestonian\b/i,
    transform: toValueSet("et"),
    keepMatching: true,
    skipIfFirst: true
  },
  // Polish language handlers
  {
    field: "languages",
    pattern: /\b(?:PLDUB|Dub(?:bing.?)?PL|Lek(?:tor.?)?PL|Film.Polski)\b/i,
    transform: toValueSet("pl"),
    keepMatching: true,
    remove: true
  },
  {
    field: "languages",
    pattern: /\b(?:Napisy.PL|PLSUB(?:BED)?)\b/i,
    transform: toValueSet("pl"),
    keepMatching: true,
    remove: true
  },
  {
    field: "languages",
    pattern: /\b(?:(?:w{3}\.\w+\.)?PL|pol)\b/i,
    validateMatch: validateNotMatch(/(?:w{3}\.\w+\.)/i),
    transform: toValueSet("pl"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(polish|polon[eê]s|polaco)\b/i,
    transform: toValueSet("pl"),
    keepMatching: true,
    skipIfFirst: true
  },
  // Czech/Slovak language handlers
  {
    field: "languages",
    pattern: /\bCZ[EH]?\b/i,
    transform: toValueSet("cs"),
    keepMatching: true,
    skipIfFirst: true
  },
  {
    field: "languages",
    pattern: /\bczech\b/i,
    transform: toValueSet("cs"),
    keepMatching: true,
    skipIfFirst: true
  },
  {
    field: "languages",
    pattern: /\bslo(?:vak|vakian|subs|[\]_)]?\.\w{2,4}$)\b/i,
    transform: toValueSet("sk"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Hungarian language handlers
  {
    field: "languages",
    pattern: /\bHU\b/i,
    validateMatch: validateLookahead("(?:[ .,/-]+(?:[A-Z]{2}[ .,/-]+){2,})", "i", true),
    transform: toValueSet("hu"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bHU\b/i,
    transform: toValueSet("hu"),
    validateMatch: validateLookbehind("(?:[ .,/-]+(?:[A-Z]{2}[ .,/-]+){2,})", "i", true),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bHU\b/i,
    transform: toValueSet("hu"),
    validateMatch: validateAnd(validateLookbehind("(?:[ .,/-]+[A-Z]{2}[ .,/-]+)", "i", true), validateLookahead("(?:[ .,/-]+[A-Z]{2}[ .,/-]+)", "i", true)),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bhu(?:\.(?:ass|ssa|srt|sub|idx)$)/i,
    transform: toValueSet("hu"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bHUN(?:garian)?\b/i,
    transform: toValueSet("hu"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Romanian language handlers
  {
    field: "languages",
    pattern: /\bROM(?:anian)?\b/i,
    transform: toValueSet("ro"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bRO(?:[ .,/-]*(?:[A-Z]{2}[ .,/-]+)*sub)/i,
    transform: toValueSet("ro"),
    keepMatching: true
  },
  // Bulgarian language handlers
  {
    field: "languages",
    pattern: /\bbul(?:garian)?\b/i,
    transform: toValueSet("bg"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bBGAUDIO\b/i,
    transform: toValueSet("bg"),
    keepMatching: true,
    remove: true,
    skipFromTitle: true
  },
  // Serbian/Croatian/Slovenian language handlers
  {
    field: "languages",
    pattern: /\b(?:srp|serbian)\b/i,
    transform: toValueSet("sr"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(?:HRV|croatian)\b/i,
    transform: toValueSet("hr"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bHR(?:[ .,/-]*(?:[A-Z]{2}[ .,/-]+)*sub\w*)\b/i,
    transform: toValueSet("hr"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bslovenian\b/i,
    transform: toValueSet("sl"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Dutch language handlers
  {
    field: "languages",
    pattern: /\b(?:(?:w{3}\.\w+\.)?NL|dut|holand[eê]s)\b/i,
    validateMatch: validateNotMatch(/(?:w{3}\.\w+\.)NL/i),
    transform: toValueSet("nl"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bdutch\b/i,
    transform: toValueSet("nl"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bflemish\b/i,
    transform: toValueSet("nl"),
    keepMatching: true
  },
  // Danish language handlers
  {
    field: "languages",
    pattern: /\b(?:DK|danska|dansub|nordic)\b/i,
    transform: toValueSet("da"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(danish|dinamarqu[eê]s)\b/i,
    transform: toValueSet("da"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bdan\b(?:.*\.(?:srt|vtt|ssa|ass|sub|idx)$)/i,
    transform: toValueSet("da"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Finnish language handlers
  {
    field: "languages",
    pattern: /\b(?:(?:w{3}\.\w+\.|Sci-)?FI|finsk|finsub|nordic)\b/i,
    validateMatch: validateNotMatch(/(?:w{3}\.\w+\.|Sci-)FI/i),
    transform: toValueSet("fi"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\bfinnish\b/i,
    transform: toValueSet("fi"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Swedish language handlers
  {
    field: "languages",
    pattern: /\b(?:(?:w{3}\.\w+\.)?SE|swe|swesubs?|sv(?:ensk)?|nordic)\b/i,
    validateMatch: validateNotMatch(/(?:w{3}\.\w+\.)SE/i),
    transform: toValueSet("sv"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(swedish|sueco)\b/i,
    transform: toValueSet("sv"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Norwegian language handlers
  {
    // Case-sensitive: `Nor` is the English conjunction, `NOR`/`nor` the code.
    field: "languages",
    pattern: /\b(NOR|nor)\b/,
    transform: toValueSet("no"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(?:norsk|norsub|nordic)\b/i,
    transform: toValueSet("no"),
    keepMatching: true
  },
  {
    field: "languages",
    pattern: /\b(norwegian|noruegu[eê]s|bokm[aå]l|nob|nor(?:[\]_)]?\.\w{2,4}$))\b/i,
    transform: toValueSet("no"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Arabic language handlers
  {
    field: "languages",
    pattern: /\b(?:arabic|[aá]rabe|ara)\b/i,
    transform: toValueSet("ar"),
    keepMatching: true,
    skipIfFirst: true
  },
  {
    field: "languages",
    pattern: /\barab.*(?:audio|lang(?:uage)?|sub(?:s|titles?)?)\b/i,
    transform: toValueSet("ar"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\bar(?:\.(?:ass|ssa|srt|sub|idx)$)/i,
    transform: toValueSet("ar"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Turkish language handlers
  {
    field: "languages",
    pattern: /\b(?:turkish|tur(?:co)?)\b/i,
    transform: toValueSet("tr"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /\b(TİVİBU|tivibu|bitturk(?:\.net)?|turktorrent)\b/i,
    transform: toValueSet("tr"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Vietnamese language handlers
  {
    field: "languages",
    pattern: /\bvietnamese\b|\bvie(?:[\]_)]?\.\w{2,4}$)/i,
    transform: toValueSet("vi"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Indonesian language handlers
  {
    field: "languages",
    pattern: /\bind(?:onesian)?\b/i,
    transform: toValueSet("id"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Thai language handlers
  {
    field: "languages",
    pattern: /\b(thai|tailand[eê]s)\b/i,
    transform: toValueSet("th"),
    keepMatching: true,
    skipIfFirst: true
  },
  {
    field: "languages",
    pattern: /\b(THA|tha)\b/,
    transform: toValueSet("th"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Malay language handlers
  {
    field: "languages",
    pattern: /\b(?:malay|may(?:[\]_)]?\.\w{2,4}$)|(?:subs?\([a-z,]+)may)\b/i,
    transform: toValueSet("ms"),
    keepMatching: true
  },
  // Hebrew language handlers
  {
    field: "languages",
    pattern: /\bheb(?:rew|raico)?\b/i,
    transform: toValueSet("he"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Persian language handlers
  {
    field: "languages",
    pattern: /\b(persian|persa)\b/i,
    transform: toValueSet("fa"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Unicode spt detection for languages
  {
    field: "languages",
    pattern: /[\u3040-\u30ff]+/i,
    transform: toValueSet("ja"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /[\u3400-\u4dbf]+/i,
    transform: toValueSet("zh"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /[\u4e00-\u9fff]+/i,
    transform: toValueSet("zh"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /[\uf900-\ufaff]+/i,
    transform: toValueSet("zh"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /[\uff66-\uff9f]+/i,
    transform: toValueSet("ja"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /[\u0400-\u04ff]+/i,
    transform: toValueSet("ru"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /[\u0600-\u06ff]+/i,
    transform: toValueSet("ar"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /[\u0750-\u077f]+/i,
    transform: toValueSet("ar"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /[\u0c80-\u0cff]+/i,
    transform: toValueSet("kn"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /[\u0d00-\u0d7f]+/i,
    transform: toValueSet("ml"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /[\u0e00-\u0e7f]+/i,
    transform: toValueSet("th"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /[\u0900-\u097f]+/i,
    transform: toValueSet("hi"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /[\u0980-\u09ff]+/i,
    transform: toValueSet("bn"),
    keepMatching: true,
    skipFromTitle: true
  },
  {
    field: "languages",
    pattern: /[\u0a00-\u0a7f]+/i,
    transform: toValueSet("gu"),
    keepMatching: true,
    skipFromTitle: true
  },
  // Portuguese/Spanish episode detection
  {
    field: "languages",
    process: (title, m, result) => {
      const ere = /capitulo|ao/i;
      const tre = /dublado/i;
      m.mIndex = 0;
      m.mValue = "";
      const vs = m.value;
      if (vs && vs.exists && (vs.exists("pt") || vs.exists("es"))) {
        return m;
      }
      const em = result.get("episodes");
      if (em && em.mValue && ere.test(em.mValue) || tre.test(title)) {
        if (!vs || !vs.append) {
          const newVs = new ValueSet();
          m.value = newVs.append("pt");
        } else {
          m.value = vs.append("pt");
        }
      }
      return m;
    }
  },
  // Subbed handlers
  {
    field: "subbed",
    pattern: /\b(?:DAN|E|FIN|PL|SLO|SWE|HEB|NOR|GER|ITA|SPA|POR|DUT|NL|CZE|GRE|TUR|ARA|RUS|HUN|HIN|ENG|KOR|JPN|CHI|VIE|THA)SUBS?\b/i,
    transform: toBoolean(),
    keepMatching: true,
    remove: true,
    skipIfFirst: true
  },
  {
    field: "subbed",
    pattern: /\b(?:Official.*?|Dual-?)?sub(?:s|bed)?\b/i,
    transform: toBoolean(),
    remove: true,
    skipIfFirst: true
  },
  {
    field: "subbed",
    pattern: /\b(?:Official.*?|Dual-?)sub(?:s|bed)?\b/i,
    transform: toBoolean(),
    remove: true
  },
  {
    field: "subbed",
    process: (title, m, result) => {
      const lm = result.get("languages");
      if (!lm) {
        return m;
      }
      const s = lm.value;
      if (s && s.exists && s.exists("multi subs")) {
        m.value = true;
      }
      return m;
    }
  },
  // Dubbed handlers
  {
    field: "dubbed",
    pattern: /\b(?:fan\s?dub)\b/i,
    transform: toBoolean(),
    remove: true,
    skipFromTitle: true
  },
  {
    field: "dubbed",
    pattern: /\bMULTi\b/i,
    transform: toBoolean(),
    remove: true
  },
  {
    field: "dubbed",
    pattern: /\b(?:Fan.*)?(?:DUBBED|dublado|dubbing|DUBS?)\b/i,
    transform: toBoolean(),
    remove: true
  },
  {
    field: "dubbed",
    pattern: /\b(?:.*\bsub(?:s|bed)?\b)?(?:[ _\-\[(\.])?(dual|multi)(?:[ _\-\[(\.])?(?:audio)\b/i,
    validateMatch: validateNotMatch(/\b(?:.*\bsub(s|bed)?\b)/i),
    transform: toBoolean(),
    remove: true
  },
  {
    field: "dubbed",
    pattern: /\b(?:DUBBED|dublado|dubbing|DUBS?)\b/i,
    transform: toBoolean()
  },
  {
    field: "dubbed",
    process: (title, m, result) => {
      const lm = result.get("languages");
      if (!lm) {
        return m;
      }
      const s = lm.value;
      if (s && s.exists && (s.exists("multi audio") || s.exists("dual audio"))) {
        m.value = true;
      }
      return m;
    }
  },
  // Site handlers
  {
    field: "site",
    pattern: /\[eztv\]/i,
    transform: toValue("eztv.re"),
    remove: true,
    skipFromTitle: true
  },
  {
    field: "site",
    pattern: /\beztv\b/i,
    transform: toValue("eztv.re"),
    remove: true,
    skipFromTitle: true
  },
  {
    field: "site",
    pattern: /(\[([^\[\].]+\.[^\].]+)\])(?:\.\w{2,4}$|\s)/i,
    transform: toTrimmed(),
    remove: true,
    matchGroup: 1,
    valueGroup: 2
  },
  {
    field: "site",
    pattern: /[\[{(](www.\w*.\w+)[)}\]]/i,
    remove: true,
    skipFromTitle: true
  },
  {
    field: "site",
    pattern: /[[(【].*?((?:www?.?)?(?:\w+-)?\w+(?:[.\s](?:com|org|net|ms|tv|mx|co|party|vip|nu|pics))\b).*?[\])】]/i,
    matchGroup: 0,
    remove: true,
    skipFromTitle: true
  },
  {
    field: "site",
    pattern: /-(www\.[\w-]+\.[\w-]+(?:\.[\w-]+)*)\.(\w{2,4})$/i,
    transform: toTrimmed(),
    remove: true,
    skipFromTitle: true,
    matchGroup: 1
  },
  {
    field: "site",
    pattern: /\[([^\[\].]+\.[^\].]+)\](?:\.\w{2,4})?(?:$|\s)/i,
    transform: toTrimmed(),
    remove: true,
    skipFromTitle: true,
    matchGroup: 1
  },
  {
    field: "site",
    pattern: /[\[{(](www\.[\w-]+\.[\w-]+(?:\.[\w-]+)*)[)}\]]/i,
    transform: toTrimmed(),
    remove: true,
    skipFromTitle: true,
    matchGroup: 1
  },
  // Network handlers
  {
    field: "network",
    pattern: /\b(?:ATVP?|APTV)\b|\bApple.?TV\+?/i,
    transform: toValue("Apple TV"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bAMZN\b|(?<=\W{2})\bAmazon(?:.?HD)?(?=\W{2})/i,
    transform: toValue("Prime Video"),
    remove: true,
    skipIfFirst: true
  },
  {
    field: "network",
    pattern: /\b(?:NF|Netflix)\b/i,
    transform: toValue("Netflix"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bNICK(?:elodeon)?\b/i,
    transform: toValue("Nickelodeon"),
    remove: true,
    skipIfFirst: true
  },
  {
    field: "network",
    pattern: /\bDSNY?P?\b|(?<=\W{2})\bDisney\+?(?=\W{2})/i,
    transform: toValue("Disney+"),
    remove: true,
    skipIfFirst: true
  },
  {
    field: "network",
    pattern: /\bSHO\b|(?<=\W{2})\bSHOWTIME(?=\W{2})/i,
    transform: toValue("Showtime"),
    remove: true,
    skipIfFirst: true
  },
  {
    field: "network",
    pattern: /\b(?:SKST|SKYSHO(?:WTIME)?)\b/i,
    transform: toValue("SkyShowtime"),
    remove: true
  },
  {
    field: "network",
    pattern: /\b(?:PMNT|PMTP)\b|\bParamount(?:\+|.?Plus)/i,
    transform: toValue("Paramount+"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bPCOK\b|(?<=\W{2})\bPeacock(?=\W{2})/i,
    transform: toValue("Peacock"),
    remove: true,
    skipIfFirst: true
  },
  {
    field: "network",
    pattern: /\bCRAV\b|(?<=\W{2})\bCRAVE(?=\W{2})/i,
    transform: toValue("Crave"),
    remove: true,
    skipIfFirst: true
  },
  {
    field: "network",
    pattern: /\bBCORE\b|(?<=\W{2})\bCORE(?=\W{2})/i,
    transform: toValue("Sony Pictures Core"),
    remove: true,
    skipIfFirst: true
  },
  {
    field: "network",
    pattern: /\b(HMAX|HBOM?(?:ax)?)\b/i,
    transform: toValue("HBO Max"),
    remove: true
  },
  {
    field: "network",
    pattern: /(?<=\W{2})MAX\b/i,
    transform: toValue("HBO Max"),
    remove: true,
    skipIfFirst: true
  },
  {
    field: "network",
    pattern: /(?<=\W{2})STAN\b/i,
    transform: toValue("Stan"),
    remove: true,
    skipIfFirst: true
  },
  {
    field: "network",
    pattern: /\bitunes\b/i,
    transform: toValue("iTunes"),
    remove: true
  },
  {
    field: "network",
    pattern: /\biT\b/,
    transform: toValue("iTunes"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bHULU\b/i,
    transform: toValue("Hulu"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bCBS\b/i,
    transform: toValue("CBS"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bNBC\b/i,
    transform: toValue("NBC"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bAMC\b/i,
    transform: toValue("AMC"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bPBS\b/i,
    transform: toValue("PBS"),
    remove: true
  },
  {
    field: "network",
    pattern: /\b(Crunchyroll|CR)\b/i,
    transform: toValue("Crunchyroll"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bVICE\b/,
    transform: toValue("VICE"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bSony\b/i,
    transform: toValue("Sony"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bHallmark\b/i,
    transform: toValue("Hallmark"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bAdult.?Swim\b/i,
    transform: toValue("Adult Swim"),
    remove: true
  },
  {
    field: "network",
    pattern: /\b(?:Animal.?Planet|ANPL)\b/i,
    transform: toValue("Animal Planet"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bCartoon.?Network(?:.TOONAMI.BROADCAST)?\b/i,
    transform: toValue("Cartoon Network"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bCRIT\b/i,
    transform: toValue("Criterion Channel"),
    remove: true
  },
  {
    field: "network",
    pattern: /(?<=\W{2})\bG?PLAY(?=\W{2})/i,
    transform: toValue("Google TV"),
    remove: true,
    skipIfFirst: true
  },
  {
    field: "network",
    pattern: /(?<=\W{2})\b(?:MA|YKW)(?=\W{2})/i,
    transform: toValue("Movies Anywhere"),
    remove: true,
    skipIfFirst: true
  },
  {
    field: "network",
    pattern: /\bROKU\b/i,
    transform: toValue("The Roku Channel"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bDCU\b/i,
    transform: toValue("DC Universe"),
    remove: true
  },
  {
    field: "network",
    pattern: /\bSYFY\b/i,
    transform: toValue("SYFY"),
    remove: true
  },
  {
    field: "network",
    pattern: /(?<=\W{2})\b(?:MGM[P+]|EPIX)/i,
    transform: toValue("MGM+"),
    remove: true,
    skipIfFirst: true
  },
  // Standalone AI upscale tag, late so the tags around it are already excised
  {
    field: "upscaled",
    pattern: /(?<=[^\w-]{2})AI\b/,
    transform: toBoolean(),
    remove: true,
    skipIfFirst: true
  },
  // Group handlers (final)
  {
    field: "group",
    pattern: /\b(\w+-raws)(?:\.com)?\b/i,
    remove: true
  },
  {
    field: "group",
    process: (title, m, result) => {
      if (m.value)
        return m;
      const g = extractGroup(title, result);
      if (g === null) {
        m.value = null;
        return m;
      }
      m.value = g.value;
      m.mValue = g.value;
      m.mIndex = g.index;
      return m;
    }
  },
  // Extension handler
  {
    field: "extension",
    pattern: /\.(3g2|3gp|avi|flv|mkv|mk3d|mov|mp2|mp4|m4v|mpe|mpeg|mpg|mpv|webm|wmv|ogm|divx|ts|m2ts|iso|vob|sub|idx|ttxt|txt|smi|srt|ssa|ass|vtt|nfo|html)$/i,
    transform: toLowercase()
  },
  // Final MP3 audio handler
  {
    field: "audio",
    pattern: /\bMP3\b/i,
    transform: toValueSet("MP3"),
    remove: true,
    keepMatching: true
  }
];

// ../../node_modules/.pnpm/@aiostreams+release-parser@1.0.1/node_modules/@aiostreams/release-parser/dist/index.js
function parseTorrentTitle(title) {
  return parse(title, handlers);
}

// src/index.ts
var DEFAULT_FILTERS = { blockedWords: [], minimumQuality: "SD", preferredLanguages: [], preferredSources: [], preferredAudio: [], preferredVisualTags: [], preferredCodecs: [], blockedReleaseTypes: [], minimumSeeders: 0, qualityWeights: { "4K": 40, "2160p": 40, "1080p": 30, "720p": 20, "480p": 10 }, cachedBonus: 15, seedersBonus: 3, catalogFilters: { blockedGenres: [], includeGenres: [], blockedWords: [], minYear: null, maxYear: null } };
var QUALITY = { SD: 0, "480p": 1, "720p": 2, "1080p": 3, "2160p": 4, "4K": 4 };
function response(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" } });
}
function error(message, status = 400) {
  return response({ error: message }, status);
}
function authorized(req, env) {
  return Boolean(env.ADMIN_TOKEN) && req.headers.get("authorization") === "Bearer " + env.ADMIN_TOKEN;
}
function safeManifestUrl(input) {
  const url = new URL(input);
  if (url.protocol !== "https:" || url.username || url.password) throw new Error("Use an HTTPS manifest URL without embedded credentials.");
  const host = url.hostname.toLowerCase();
  if (host.startsWith("[") || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) throw new Error("Use a public DNS hostname, not an IP address.");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || /^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host) || host === "0.0.0.0") throw new Error("Local and private network addresses are not allowed.");
  return url;
}
function addonBase(manifestUrl) {
  const u = new URL(manifestUrl);
  u.search = "";
  u.hash = "";
  u.pathname = u.pathname.replace(/\/manifest\.json\/?$/i, "").replace(/\/+$/, "") + "/";
  return u.toString();
}
async function fetchJson(url) {
  let current = safeManifestUrl(url);
  for (let redirects = 0; redirects <= 3; redirects++) {
    const res = await fetch(current, { headers: { accept: "application/json", "accept-language": "en-US,en;q=0.9", "user-agent": "Stremio/4.4.168" }, signal: AbortSignal.timeout(1e4), redirect: "manual" });
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const location = res.headers.get("location");
      if (!location) throw new Error("Upstream redirect did not include a location.");
      current = safeManifestUrl(new URL(location, current).toString());
      continue;
    }
    if (!res.ok) throw new Error("Upstream returned HTTP " + res.status);
    const data = await res.json();
    if (!data || typeof data !== "object") throw new Error("Upstream returned invalid JSON.");
    return data;
  }
  throw new Error("Upstream returned too many redirects.");
}
async function hashToken(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
async function profileAuthorized(request, profile) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  return Boolean(token && profile.edit_token_hash && await hashToken(token) === profile.edit_token_hash);
}
async function getProfile(env, id) {
  const row = await env.DB.prepare("SELECT id,name,config_json,edit_token_hash,created_at,updated_at FROM config_profiles WHERE id=?").bind(id).first();
  if (!row) return null;
  try {
    return { id: row.id, name: row.name, config: JSON.parse(row.config_json), edit_token_hash: row.edit_token_hash, created_at: row.created_at, updated_at: row.updated_at };
  } catch {
    return null;
  }
}
async function getSources(env, profileId) {
  if (profileId) {
    const profile = await getProfile(env, profileId);
    return (profile?.config.addons ?? []).filter((source) => source.enabled === 1);
  }
  const result = await env.DB.prepare("SELECT id,name,manifest_url,enabled FROM addon_sources WHERE enabled=1 ORDER BY name").all();
  return result.results ?? [];
}
async function getFilters(env, profileId) {
  if (profileId) {
    const profile = await getProfile(env, profileId);
    return profile?.config.filters ?? DEFAULT_FILTERS;
  }
  const row = await env.DB.prepare("SELECT value FROM manager_settings WHERE key='filters'").first();
  if (!row) return DEFAULT_FILTERS;
  try {
    return { ...DEFAULT_FILTERS, ...JSON.parse(row.value) };
  } catch {
    return DEFAULT_FILTERS;
  }
}
async function sourceManifest(source) {
  return fetchJson(source.manifest_url);
}
function sourceEndpoint(source, path) {
  const target = new URL(path.replace(/^\/+/, ""), addonBase(source.manifest_url));
  const original = new URL(source.manifest_url);
  original.searchParams.forEach((value, key) => target.searchParams.set(key, value));
  return target.toString();
}
function sourceRequestEndpoint(source, path, request) {
  const target = new URL(sourceEndpoint(source, path));
  new URL(request.url).searchParams.forEach((value, key) => {
    if (!target.searchParams.has(key)) target.searchParams.set(key, value);
  });
  return target.toString();
}
var releaseParseCache = /* @__PURE__ */ new Map();
function parseReleaseTitle(title) {
  const cached = releaseParseCache.get(title);
  if (cached) {
    releaseParseCache.delete(title);
    releaseParseCache.set(title, cached);
    return cached;
  }
  const parsed = parseTorrentTitle(title);
  if (releaseParseCache.size >= 2e3) {
    const oldest = releaseParseCache.keys().next().value;
    if (oldest !== void 0) releaseParseCache.delete(oldest);
  }
  releaseParseCache.set(title, parsed);
  return parsed;
}
function streamQuality(text) {
  const quickQuality = text.match(/\b(2160p|4k|1080p|720p|480p)\b/i)?.[1];
  const matchedQuality = quickQuality ?? parseReleaseTitle(text).resolution ?? "SD";
  return matchedQuality.toLowerCase() === "4k" ? "4K" : matchedQuality.toLowerCase();
}
function scoreStream(stream, filters) {
  const text = [stream.name, stream.title, stream.description].filter(Boolean).join(" ").toLowerCase();
  const quality = streamQuality(text);
  let score = filters.qualityWeights?.[quality] ?? 0;
  if (/cached|⚡|real.?debrid|torbox/i.test(text)) score += filters.cachedBonus ?? 0;
  if (filters.preferredLanguages?.some((v) => text.includes(v.toLowerCase()))) score += 20;
  if (filters.preferredSources?.some((v) => text.includes(v.toLowerCase()))) score += 15;
  if (filters.preferredAudio?.length || filters.preferredVisualTags?.length || filters.preferredCodecs?.length) {
    const parsed = parseReleaseTitle(text);
    const parsedAudio = (parsed.audio ?? []).map((value) => value.toLowerCase());
    const parsedVisual = (parsed.hdr ?? []).map((value) => value.toLowerCase());
    const parsedCodecs = (parsed.codec ? [parsed.codec] : []).map((value) => value.toLowerCase());
    if (filters.preferredAudio?.some((v) => text.includes(v.toLowerCase()) || parsedAudio.some((value) => value.includes(v.toLowerCase())))) score += 10;
    if (filters.preferredVisualTags?.some((v) => text.includes(v.toLowerCase()) || parsedVisual.some((value) => value.includes(v.toLowerCase())))) score += 10;
    if (filters.preferredCodecs?.some((v) => text.includes(v.toLowerCase()) || parsedCodecs.some((value) => value.includes(v.toLowerCase())))) score += 10;
  }
  const seeders = Number(stream.torrent?.seeders ?? stream.seeders ?? 0);
  if (Number.isFinite(seeders) && seeders > 0) score += Math.min(20, Math.round(Math.log2(seeders + 1) * (filters.seedersBonus ?? 3)));
  return score;
}
function isPlayableStream(stream) {
  if (!stream || typeof stream !== "object" || Array.isArray(stream)) return false;
  const text = [stream.name, stream.title, stream.description].filter(Boolean).join(" ").toLowerCase();
  if (/donat|support the project|join (our |the )?discord|no streams found|click here to donate|latest updates.*support|rate.?limit exceeded|too many requests|temporarily unavailable|service unavailable|upstream error|failed to fetch|request failed/i.test(text)) return false;
  return ["url", "infoHash", "ytId", "externalUrl"].some((key) => typeof stream[key] === "string" && stream[key].trim().length > 0) || typeof stream.torrent?.infoHash === "string" && stream.torrent.infoHash.trim().length > 0;
}
function isBlocked(stream, filters) {
  const text = [stream.name, stream.title, stream.description].filter(Boolean).join(" ").toLowerCase();
  if ((filters.blockedWords ?? []).some((word) => word && text.includes(word.toLowerCase()))) return true;
  const quality = streamQuality(text);
  if ((QUALITY[quality] ?? 0) < (QUALITY[filters.minimumQuality] ?? 0)) return true;
  const seeders = Number(stream.torrent?.seeders ?? stream.seeders ?? 0);
  const minimumSeeders = Number(filters.minimumSeeders ?? 0);
  if (minimumSeeders > 0 && (!Number.isFinite(seeders) || seeders < minimumSeeders)) return true;
  if (filters.blockedReleaseTypes?.length) {
    const releaseTypes = (parseReleaseTitle(text).releaseTypes ?? []).map((value) => value.toLowerCase());
    if (filters.blockedReleaseTypes.some((tag) => tag && (text.includes(tag.toLowerCase()) || releaseTypes.some((value) => value.includes(tag.toLowerCase()))))) return true;
  }
  return false;
}
function isRecord(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}
function deduplicateSubtitles(items) {
  const unique = [];
  const byKey = /* @__PURE__ */ new Map();
  for (const item of items) {
    const lang = String(item.lang ?? item.language ?? "").toLowerCase();
    const format = String(item.format ?? "").toLowerCase();
    const identity = typeof item.url === "string" && item.url ? "url:" + item.url : typeof item.id === "string" && item.id ? "id:" + item.id : "";
    if (!identity) {
      unique.push(item);
      continue;
    }
    const key = identity + "|lang:" + lang + "|format:" + format;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, item);
      unique.push(item);
    } else {
      Object.assign(existing, mergeMetadataObjects(existing, item));
    }
  }
  return unique;
}
function streamDedupKey(stream) {
  const fileIndex = stream.fileIdx ?? stream.torrent?.fileIdx ?? 0;
  if (typeof stream.url === "string" && stream.url) return "url:" + stream.url + "|file:" + fileIndex;
  if (typeof stream.externalUrl === "string" && stream.externalUrl) return "external:" + stream.externalUrl + "|file:" + fileIndex;
  if (typeof stream.ytId === "string" && stream.ytId) return "youtube:" + stream.ytId;
  const infoHash = stream.infoHash ?? stream.torrent?.infoHash;
  if (typeof infoHash === "string" && infoHash) return "hash:" + infoHash.toLowerCase() + "|file:" + fileIndex;
  return null;
}
function deduplicateStreams(streams) {
  const unique = [];
  const byKey = /* @__PURE__ */ new Map();
  for (const stream of streams) {
    const key = streamDedupKey(stream);
    if (!key) {
      unique.push(stream);
      continue;
    }
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, stream);
      unique.push(stream);
      continue;
    }
    const merged = mergeMetadataObjects(existing, stream);
    const descriptions = [...new Set([existing.description, stream.description].filter((value) => typeof value === "string" && value.trim()))];
    if (descriptions.length) merged.description = descriptions.join("\n");
    Object.assign(existing, merged);
  }
  return unique;
}
function metadataLookupIds(type, id) {
  const ids = [id];
  if (type === "series" || type.startsWith("anime")) {
    const seriesEpisodeId = id.match(/^(.*):([0-9]+):([0-9]+)$/);
    const animeEpisodeId = type.startsWith("anime") ? id.match(/^(.*):([0-9]+)$/) : null;
    const baseId = type.startsWith("anime") ? animeEpisodeId?.[1] ?? seriesEpisodeId?.[1] : seriesEpisodeId?.[1];
    if (baseId) ids.push(baseId);
  }
  return ids;
}
function mergeMetadataObjects(primary, fallback) {
  const merged = { ...fallback, ...primary };
  for (const [key, fallbackValue] of Object.entries(fallback)) {
    const primaryValue = primary[key];
    if (key === "videos" && Array.isArray(primaryValue) && Array.isArray(fallbackValue)) {
      const videos = /* @__PURE__ */ new Map();
      for (const video of [...primaryValue, ...fallbackValue]) {
        if (!isRecord(video)) continue;
        const videoKey = String(video.id ?? String(video.season ?? "") + ":" + String(video.episode ?? "") + ":" + String(video.title ?? ""));
        const existing = videos.get(videoKey);
        videos.set(videoKey, existing ? mergeMetadataObjects(existing, video) : video);
      }
      merged.videos = [...videos.values()];
    } else if (Array.isArray(primaryValue) && Array.isArray(fallbackValue)) {
      const values = /* @__PURE__ */ new Map();
      for (const value of [...primaryValue, ...fallbackValue]) {
        const valueKey = isRecord(value) ? String(value.id ?? value.name ?? JSON.stringify(value)) : String(value);
        if (!values.has(valueKey)) values.set(valueKey, value);
      }
      merged[key] = [...values.values()];
    } else if (isRecord(primaryValue) && isRecord(fallbackValue)) {
      merged[key] = mergeMetadataObjects(primaryValue, fallbackValue);
    } else if (primaryValue === void 0 || primaryValue === null || primaryValue === "") {
      merged[key] = fallbackValue;
    }
  }
  return merged;
}
function metadataAliases(metas, requestedId) {
  const aliases = /* @__PURE__ */ new Set();
  const add = (prefix, value) => {
    if (typeof value !== "string" && typeof value !== "number") return;
    const raw = String(value).trim();
    if (!raw) return;
    if (prefix === "imdb") {
      const imdb = raw.replace(/^imdb:/i, "");
      aliases.add(imdb.startsWith("tt") ? imdb : "tt" + imdb);
    } else {
      const normalized = raw.replace(new RegExp("^" + prefix + ":", "i"), "");
      aliases.add(prefix + ":" + normalized);
    }
  };
  const requestedEpisode = requestedId.match(/^(.*):([0-9]+):([0-9]+)$/);
  for (const meta of metas) {
    if (typeof meta.id === "string" && meta.id !== requestedId) aliases.add(meta.id);
    if (requestedEpisode && Array.isArray(meta.videos)) {
      const season = Number(requestedEpisode[2]), episode = Number(requestedEpisode[3]);
      for (const video of meta.videos) {
        if (isRecord(video) && Number(video.season) === season && Number(video.episode) === episode && typeof video.id === "string" && video.id !== requestedId) aliases.add(video.id);
      }
    }
    const ids = isRecord(meta.ids) ? meta.ids : {};
    const external = isRecord(meta.external_ids) ? meta.external_ids : {};
    add("imdb", meta.imdb_id ?? meta.imdbId ?? meta.imdb ?? ids.imdb ?? ids.imdb_id ?? external.imdb_id);
    add("tmdb", meta.tmdb_id ?? meta.tmdbId ?? meta.themoviedb_id ?? ids.tmdb ?? ids.tmdb_id ?? external.tmdb_id);
    add("tvdb", meta.tvdb_id ?? meta.tvdbId ?? meta.thetvdb_id ?? ids.tvdb ?? ids.tvdb_id ?? external.tvdb_id);
    add("mal", meta.mal_id ?? meta.malId ?? ids.mal ?? ids.mal_id);
    add("anilist", meta.anilist_id ?? meta.anilistId ?? ids.anilist ?? ids.anilist_id);
    add("kitsu", meta.kitsu_id ?? meta.kitsuId ?? ids.kitsu ?? ids.kitsu_id);
    add("anidb", meta.anidb_id ?? meta.anidbId ?? ids.anidb ?? ids.anidb_id);
  }
  return [...aliases].filter((id) => id !== requestedId).slice(0, 8);
}
function mergeMetadataList(items) {
  if (!items.length) return null;
  return items.slice(1).reduce((merged, item) => mergeMetadataObjects(merged, item), items[0]);
}
function uniqueMetas(items) {
  const metas = /* @__PURE__ */ new Map();
  for (const item of items) {
    const key = String(item.imdb_id || item.imdbId || item.id || String(item.name || item.title || "").toLowerCase() + "|" + (item.releaseInfo || ""));
    const existing = metas.get(key);
    metas.set(key, existing ? mergeMetadataObjects(existing, item) : item);
  }
  return [...metas.values()];
}
function catalogAllowed(meta, filters) {
  const rules = filters.catalogFilters ?? DEFAULT_FILTERS.catalogFilters;
  const genres = Array.isArray(meta.genres) ? meta.genres.map((g) => String(g).toLowerCase()) : String(meta.genres ?? "").split(/[,|]/).map((g) => g.trim().toLowerCase()).filter(Boolean);
  if (rules.blockedGenres.some((g) => genres.includes(g.toLowerCase()))) return false;
  if (rules.includeGenres.length && !rules.includeGenres.some((g) => genres.includes(g.toLowerCase()))) return false;
  const text = [meta.name, meta.title, meta.description].filter(Boolean).join(" ").toLowerCase();
  if (rules.blockedWords.some((word) => word && text.includes(word.toLowerCase()))) return false;
  const year = Number(String(meta.releaseInfo ?? meta.releaseDate ?? "").match(/(19|20)\d{2}/)?.[0] ?? 0);
  if (rules.minYear !== null && year && year < rules.minYear) return false;
  if (rules.maxYear !== null && year && year > rules.maxYear) return false;
  return true;
}
async function aggregateCatalog(type, req, env, extraSegment = "", profileId) {
  const sources = await getSources(env, profileId);
  const manifests = await Promise.all(sources.map(async (s) => {
    try {
      return { source: s, manifest: await sourceManifest(s) };
    } catch {
      return null;
    }
  }));
  const requested = new URLSearchParams(extraSegment);
  new URL(req.url).searchParams.forEach((value, key) => requested.set(key, value));
  const tasks = [];
  for (const item of manifests) {
    if (!item) continue;
    for (const catalog of (item.manifest.catalogs ?? []).filter((c) => c.type === type)) {
      const supported = /* @__PURE__ */ new Set([
        ...Array.isArray(catalog.extra) ? catalog.extra.map((v) => typeof v === "string" ? v : v?.name).filter((v) => typeof v === "string") : [],
        ...Array.isArray(catalog.extraSupported) ? catalog.extraSupported.filter((v) => typeof v === "string") : []
      ]);
      const forwarded = new URLSearchParams();
      requested.forEach((value, key) => {
        if (supported.has(key)) forwarded.set(key, value);
      });
      const extraPath = forwarded.toString().replace(/\+/g, "%20");
      const endpoint = "catalog/" + encodeURIComponent(type) + "/" + encodeURIComponent(catalog.id) + (extraPath ? "/" + extraPath : "") + ".json";
      tasks.push(fetchJson(sourceEndpoint(item.source, endpoint)).then((v) => Array.isArray(v.metas) ? v.metas : []).catch(() => []));
    }
  }
  const filters = await getFilters(env, profileId);
  return { metas: uniqueMetas((await Promise.all(tasks)).flat()).filter((meta) => catalogAllowed(meta, filters)) };
}
var DASHBOARD = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#10131b"><title>Nuvio Add-on Manager</title>
<style>
:root{color-scheme:dark;--bg:#0c0f16;--panel:#141a25;--panel2:#1a2230;--line:#283244;--muted:#9aa8bd;--text:#edf2fa;--blue:#6385f5;--green:#36c99a;--red:#e26b78;font:14px Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text)}button,input,select,textarea{font:inherit}button{cursor:pointer}.shell{min-height:100vh}.top{height:68px;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;padding:0 26px;background:#10151f;position:sticky;top:0;z-index:5}.brand{display:flex;align-items:center;gap:12px;font-weight:750;font-size:16px}.logo{width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#7090ff,#435bc4);display:grid;place-items:center;font-weight:900}.topright{display:flex;align-items:center;gap:10px}.profile-select{width:220px}.layout{display:grid;grid-template-columns:230px minmax(0,1fr);max-width:1440px;margin:auto}.side{padding:24px 14px;border-right:1px solid var(--line);min-height:calc(100vh - 68px)}.side-label{font-size:10px;letter-spacing:1.5px;color:#75839a;font-weight:800;padding:12px 12px 8px}.nav{width:100%;text-align:left;border:0;background:transparent;color:#aab6c9;padding:11px 12px;border-radius:9px;margin:2px 0;display:flex;gap:12px;align-items:center}.nav:hover{background:#1a2230;color:white}.nav.active{background:#202d4b;color:#cbd8ff}.nav .ico{width:18px;text-align:center}.main{padding:32px clamp(18px,4vw,54px);max-width:1120px;width:100%;margin:auto}.eyebrow{font-size:11px;text-transform:uppercase;letter-spacing:1.4px;color:#8fa6ff;font-weight:800}.heading{font-size:27px;letter-spacing:-.5px;margin:7px 0}.sub{color:var(--muted);line-height:1.6;margin:0 0 24px}.page{display:none}.page.active{display:block}.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:20px;margin:14px 0}.card h3{font-size:15px;margin:0 0 6px}.desc{color:var(--muted);font-size:12px;line-height:1.55;margin:0 0 16px}.grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.field{display:flex;flex-direction:column;gap:7px;margin:12px 0}.field label{font-size:12px;color:#c6d0df;font-weight:650}.field small{font-size:11px;color:#8492a8}.input,select,textarea{width:100%;background:#0e1420;border:1px solid #303c50;color:var(--text);border-radius:9px;padding:11px 12px;outline:none}.input:focus,select:focus,textarea:focus{border-color:var(--blue);box-shadow:0 0 0 3px #6385f522}.btn{border:1px solid #3a4963;background:#202a3b;color:#eaf0ff;padding:10px 14px;border-radius:9px;font-weight:650}.btn:hover{filter:brightness(1.12)}.btn.primary{background:var(--blue);border-color:var(--blue);color:white}.btn.ghost{background:transparent}.btn.danger{color:#ffabb2;border-color:#6a3943;background:#2a1c25}.btn.small{font-size:12px;padding:7px 10px}.actions{display:flex;gap:9px;flex-wrap:wrap;align-items:center}.addon{display:flex;align-items:center;gap:12px;padding:13px 0;border-top:1px solid var(--line)}.addon:first-child{border-top:0}.addon-icon{width:36px;height:36px;border-radius:10px;background:#26334a;display:grid;place-items:center;color:#a8bcff;font-weight:800;flex:none}.addon-info{min-width:0;flex:1}.addon-name{font-weight:700}.addon-url{color:#8594aa;font-size:11px;overflow-wrap:anywhere;margin-top:3px}.pill{font-size:10px;color:#83e1bf;background:#15372f;padding:4px 8px;border-radius:20px}.switch{width:38px;height:22px;border-radius:20px;background:#39465a;position:relative;border:0;flex:none}.switch:after{content:"";position:absolute;left:3px;top:3px;width:16px;height:16px;background:#dce4f1;border-radius:50%;transition:.15s}.switch.on{background:#357f6a}.switch.on:after{left:19px;background:white}.installbox{display:flex;gap:8px;align-items:center}.installbox input{font-family:ui-monospace,monospace;font-size:12px}.statrow{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.stat{background:#111824;border:1px solid var(--line);border-radius:11px;padding:16px}.stat b{display:block;font-size:23px;margin-bottom:3px}.stat span{color:var(--muted);font-size:11px}.notice{border:1px solid #355c54;background:#142720;color:#b9f1df;padding:12px 14px;border-radius:10px;font-size:12px;line-height:1.5}.warning{border-color:#66512e;background:#2a2418;color:#f3d8a3}.savebar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 0 4px}.save-status{color:var(--muted);font-size:12px}.empty{text-align:center;padding:28px;color:var(--muted)}.empty b{display:block;color:var(--text);margin-bottom:5px}.tokenrow{display:flex;gap:8px}.tokenrow input{flex:1}.mobile-menu{display:none}
@media(max-width:800px){.layout{grid-template-columns:1fr}.side{display:flex;overflow:auto;min-height:0;padding:8px;border-right:0;border-bottom:1px solid var(--line);position:sticky;top:68px;background:var(--bg);z-index:4}.side-label{display:none}.nav{white-space:nowrap;width:auto;padding:10px}.main{padding:24px 16px}.top{padding:0 14px}.profile-select{width:145px}.grid2{grid-template-columns:1fr}.statrow{grid-template-columns:1fr 1fr}.brand span:last-child{display:none}}
@media(max-width:450px){.topright .btn{display:none}.profile-select{width:135px}.heading{font-size:23px}.installbox{flex-direction:column;align-items:stretch}}
</style></head><body><div class="shell">
<header class="top"><div class="brand"><div class="logo">N</div><span>Nuvio Add-on Manager</span></div><div class="topright"><select id="profileSelect" class="input profile-select" aria-label="Configuration profile"></select><button class="btn primary" id="newProfile">\uFF0B New profile</button></div></header>
<div class="layout"><aside class="side"><div class="side-label">CONFIGURATION</div>
<button class="nav active" data-page="overview"><span class="ico">\u25EB</span>Overview</button><button class="nav" data-page="addons"><span class="ico">\u25A3</span>Add-ons</button><button class="nav" data-page="catalogs"><span class="ico">\u25A4</span>Catalogs</button><button class="nav" data-page="streams"><span class="ico">\u25B6</span>Streams</button><button class="nav" data-page="ranking"><span class="ico">\u2195</span>Sorting & ranking</button><div class="side-label">FINISH</div><button class="nav" data-page="install"><span class="ico">\u2197</span>Install in Nuvio</button><button class="nav" data-page="account"><span class="ico">\u2699</span>Dashboard access</button>
</aside><main class="main">
<section class="page active" id="page-overview"><div class="eyebrow">Configuration workspace</div><h1 class="heading">Build your add-on</h1><p class="sub">Combine your favourite add-ons, customise catalogs and tune stream results. Every profile gets its own installation URL.</p>
<div class="statrow"><div class="stat"><b id="statAddons">0</b><span>Configured add-ons</span></div><div class="stat"><b id="statCatalogs">2</b><span>Unified catalogs</span></div><div class="stat"><b id="statProfile">1</b><span>Active profile</span></div></div>
<div class="card"><h3>Current configuration</h3><p class="desc">Your changes are saved to this profile and used by its personal Nuvio installation URL.</p><div class="field"><label>Configuration name</label><input id="profileName" class="input" maxlength="80" placeholder="My Nuvio setup"></div><div class="actions"><button class="btn primary" id="saveOverview">Save configuration</button><button class="btn" data-goto="install">Get installation URL</button></div></div>
<div class="notice">Tip: create separate profiles for different devices or preferences. Each profile has its own add-ons, filters and installation link.</div>
</section>
<section class="page" id="page-addons"><div class="eyebrow">Sources</div><h1 class="heading">Add-ons</h1><p class="sub">Choose the add-ons that should contribute catalogs, metadata and streams to this profile.</p>
<div class="card"><h3>Add an add-on</h3><p class="desc">Paste the add-on's manifest URL. It must be an HTTPS URL ending in manifest.json.</p><div class="grid2"><div class="field"><label>Add-on name</label><input id="addonName" class="input" placeholder="Example: Torrentio"></div><div class="field"><label>Manifest URL</label><input id="addonUrl" class="input" placeholder="https://example.com/manifest.json"></div></div><button class="btn primary" id="addAddon">\uFF0B Add add-on</button></div>
<div class="card"><h3>Installed sources <span class="pill" id="addonCount">0</span></h3><p class="desc">Toggle a source off without removing it. Disabled sources are excluded from this installation.</p><div id="addonList" class="empty"><b>No add-ons yet</b>Add a source above to start building your unified add-on.</div></div>
<div class="card"><h3>Test provider streams</h3><p class="desc">Check which enabled providers return playable streams for a title, and whether your filters remove them.</p><div class="grid2"><div class="field"><label>Media type</label><select id="diagnosticType" class="input"><option value="movie">Movie</option><option value="series">Series / episode</option></select></div><div class="field"><label>Title ID</label><input id="diagnosticId" class="input" placeholder="IMDb, TVDB or TMDB ID"></div></div><button class="btn" id="runDiagnostics">Test enabled sources</button><div id="diagnosticResults" style="margin-top:12px"></div></div></section>
<section class="page" id="page-catalogs"><div class="eyebrow">Discovery</div><h1 class="heading">Catalog customisation</h1><p class="sub">Control which titles appear in your combined movie and series catalogs.</p>
<div class="card"><h3>Genre rules</h3><p class="desc">Use comma-separated genre names. Matching is case-insensitive.</p><div class="grid2"><div class="field"><label>Block these genres</label><input id="blockedGenres" class="input" placeholder="Horror, Romance"></div><div class="field"><label>Only include these genres</label><input id="includeGenres" class="input" placeholder="Action, Comedy"><small>Leave empty to allow every genre except blocked ones.</small></div></div></div>
<div class="card"><h3>Title and release year</h3><div class="field"><label>Hide titles containing these words</label><input id="catalogBlockedWords" class="input" placeholder="cam, sample"></div><div class="grid2"><div class="field"><label>Minimum release year</label><input id="minYear" class="input" type="number" min="1900" max="2100" placeholder="Any year"></div><div class="field"><label>Maximum release year</label><input id="maxYear" class="input" type="number" min="1900" max="2100" placeholder="Any year"></div></div></div></section>
<section class="page" id="page-streams"><div class="eyebrow">Playback</div><h1 class="heading">Stream filters</h1><p class="sub">Remove unwanted streams before Nuvio displays them.</p>
<div class="card"><h3>Quality requirements</h3><div class="field"><label>Minimum stream quality</label><select id="minimumQuality" class="input"><option value="SD">Any quality (SD+)</option><option value="480p">480p</option><option value="720p">720p HD</option><option value="1080p">1080p Full HD</option><option value="2160p">2160p 4K</option><option value="4K">4K</option></select></div><div class="field"><label>Block streams containing these words</label><input id="blockedWords" class="input" placeholder="cam, telesync, low bitrate"></div><div class="grid2"><div class="field"><label>Block release tags</label><input id="blockedReleaseTypes" class="input" placeholder="CAM, SCR, TS"></div><div class="field"><label>Minimum seeders</label><input id="minimumSeeders" class="input" type="number" min="0" max="100000" step="1"></div></div></div>
<div class="card"><h3>Language preferences</h3><div class="field"><label>Preferred languages</label><input id="preferredLanguages" class="input" placeholder="Hindi, English, Tamil"><small>Matching streams receive a ranking bonus on the next tab.</small></div><div class="field"><label>Preferred add-on sources</label><input id="preferredSources" class="input" placeholder="Torrentio, your trusted add-on"></div><div class="grid2"><div class="field"><label>Preferred audio</label><input id="preferredAudio" class="input" placeholder="Atmos, TrueHD, DTS-HD"></div><div class="field"><label>Preferred visual tags</label><input id="preferredVisualTags" class="input" placeholder="Dolby Vision, HDR10, HDR"></div><div class="field"><label>Preferred codecs</label><input id="preferredCodecs" class="input" placeholder="HEVC, AV1, x265"></div></div></div></section>
<section class="page" id="page-ranking"><div class="eyebrow">Personalisation</div><h1 class="heading">Sorting & ranking</h1><p class="sub">Tune how streams are ordered. Higher scores appear first. This runs locally in the Worker without a paid AI API.</p>
<div class="card"><h3>Quality score weights</h3><p class="desc">Set the points awarded to each quality. A stream can also receive language, source and cached bonuses.</p><div class="grid2"><div class="field"><label>4K score</label><input id="weight4k" class="input" type="number" min="-100" max="200"></div><div class="field"><label>2160p score</label><input id="weight2160" class="input" type="number" min="-100" max="200"></div><div class="field"><label>1080p score</label><input id="weight1080" class="input" type="number" min="-100" max="200"></div><div class="field"><label>720p score</label><input id="weight720" class="input" type="number" min="-100" max="200"></div><div class="field"><label>480p score</label><input id="weight480" class="input" type="number" min="-100" max="200"></div><div class="field"><label>Cached stream bonus</label><input id="cachedBonus" class="input" type="number" min="0" max="200"></div><div class="field"><label>Seeders bonus strength</label><input id="seedersBonus" class="input" type="number" min="0" max="10" step="0.5"></div></div><div class="notice">Preferred language adds 20 points and preferred source adds 15 points. Cached detection and seeders add configurable bonuses.</div></div></section>
<section class="page" id="page-install"><div class="eyebrow">Ready to use</div><h1 class="heading">Install in Nuvio</h1><p class="sub">Save your configuration, then copy this profile's installation URL into Nuvio's add-on installer.</p>
<div class="card"><h3>Your personal installation URL</h3><p class="desc">This URL loads only the add-ons and filters saved in the selected profile.</p><div class="installbox"><input id="installUrl" class="input" readonly placeholder="Save your profile to generate an installation URL"><button class="btn primary" id="copyInstall">Copy URL</button></div><div class="actions" style="margin-top:14px"><a id="openManifest" class="btn" href="#" target="_blank" rel="noreferrer">Open manifest</a><button class="btn" id="saveInstall">Save configuration</button></div></div>
<div class="notice warning">Keep your dashboard access token private. The installation URL is a shareable profile link; anyone who has it can use that profile's add-on configuration.</div>
</section>
<section class="page" id="page-account"><div class="eyebrow">Security</div><h1 class="heading">Dashboard access</h1><p class="sub">Connect with your private dashboard token. It is stored only in this browser's local storage and sent to protected management endpoints.</p><div class="card"><h3>Profile edit key</h3><p class="desc" id="connectionStatus">Your private edit key is stored in this browser. It is separate from the public installation URL.</p><button class="btn" id="copyEditKey">Copy profile edit key</button></div><div class="card"><h3>Configuration profiles</h3><p class="desc">Create separate setups for different devices, family members or preferences.</p><button class="btn danger" id="deleteProfile">Delete selected profile</button></div></section>
<div class="savebar"><span id="saveStatus" class="save-status">Ready</span><button class="btn primary" id="saveAll">Save configuration</button></div>
</main></div></div>
<script>
(function(){
const $=id=>document.getElementById(id), csv=id=>$(id).value.split(',').map(v=>v.trim()).filter(Boolean), token=()=>current?.editToken||'';
let profiles=[], current=null, config=null, activePage='overview';
const defaults=()=>({addons:[],filters:{blockedWords:[],minimumQuality:'SD',preferredLanguages:[],preferredSources:[],preferredAudio:[],preferredVisualTags:[],preferredCodecs:[],blockedReleaseTypes:[],minimumSeeders:0,qualityWeights:{'4K':40,'2160p':40,'1080p':30,'720p':20,'480p':10},cachedBonus:15,seedersBonus:3,catalogFilters:{blockedGenres:[],includeGenres:[],blockedWords:[],minYear:null,maxYear:null}}});
async function api(path,opts){const r=await fetch(path,Object.assign({},opts||{},{headers:Object.assign({'content-type':'application/json','authorization':'Bearer '+token()},(opts&&opts.headers)||{})}));let d={};try{d=await r.json()}catch(e){}if(!r.ok)throw Error(d.error||('Request failed: '+r.status));return d}
function say(s){$('saveStatus').textContent=s}
function goto(page){activePage=page;document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+page));document.querySelectorAll('.nav').forEach(n=>n.classList.toggle('active',n.dataset.page===page));window.scrollTo(0,0)}
document.querySelectorAll('.nav').forEach(n=>n.addEventListener('click',()=>goto(n.dataset.page)));document.querySelectorAll('[data-goto]').forEach(n=>n.addEventListener('click',()=>goto(n.dataset.goto)));
function fillForm(){const f=config.filters||defaults().filters, c=f.catalogFilters||defaults().filters.catalogFilters;$('profileName').value=current.name||'';$('blockedWords').value=(f.blockedWords||[]).join(', ');$('minimumQuality').value=f.minimumQuality||'SD';$('preferredLanguages').value=(f.preferredLanguages||[]).join(', ');$('preferredSources').value=(f.preferredSources||[]).join(', ');$('preferredAudio').value=(f.preferredAudio||[]).join(', ');$('preferredVisualTags').value=(f.preferredVisualTags||[]).join(', ');$('preferredCodecs').value=(f.preferredCodecs||[]).join(', ');$('blockedReleaseTypes').value=(f.blockedReleaseTypes||[]).join(', ');$('minimumSeeders').value=f.minimumSeeders??0;$('cachedBonus').value=f.cachedBonus??15;$('seedersBonus').value=f.seedersBonus??3;$('blockedGenres').value=(c.blockedGenres||[]).join(', ');$('includeGenres').value=(c.includeGenres||[]).join(', ');$('catalogBlockedWords').value=(c.blockedWords||[]).join(', ');$('minYear').value=c.minYear??'';$('maxYear').value=c.maxYear??'';const w=f.qualityWeights||{};$('weight4k').value=w['4K']??40;$('weight2160').value=w['2160p']??40;$('weight1080').value=w['1080p']??30;$('weight720').value=w['720p']??20;$('weight480').value=w['480p']??10;renderAddons();$('statAddons').textContent=config.addons.length;$('statProfile').textContent=profiles.length||1}
function collect(){const f=config.filters||defaults().filters;f.blockedWords=csv('blockedWords');f.minimumQuality=$('minimumQuality').value;f.preferredLanguages=csv('preferredLanguages');f.preferredSources=csv('preferredSources');f.preferredAudio=csv('preferredAudio');f.preferredVisualTags=csv('preferredVisualTags');f.preferredCodecs=csv('preferredCodecs');f.blockedReleaseTypes=csv('blockedReleaseTypes');f.minimumSeeders=Number($('minimumSeeders').value||0);f.cachedBonus=Number($('cachedBonus').value||0);f.seedersBonus=Number($('seedersBonus').value||0);f.qualityWeights={'4K':Number($('weight4k').value||0),'2160p':Number($('weight2160').value||0),'1080p':Number($('weight1080').value||0),'720p':Number($('weight720').value||0),'480p':Number($('weight480').value||0)};f.catalogFilters={blockedGenres:csv('blockedGenres'),includeGenres:csv('includeGenres'),blockedWords:csv('catalogBlockedWords'),minYear:$('minYear').value===''?null:Number($('minYear').value),maxYear:$('maxYear').value===''?null:Number($('maxYear').value)};config.filters=f;current.name=$('profileName').value.trim()||'My Nuvio configuration';return config}
function renderAddons(){const root=$('addonList');$('addonCount').textContent=config.addons.length;if(!config.addons.length){root.className='empty';root.innerHTML='<b>No add-ons yet</b>Add a source above to start building your unified add-on.';return}root.className='';root.innerHTML='';config.addons.forEach((a,i)=>{const row=document.createElement('div');row.className='addon';const icon=document.createElement('div');icon.className='addon-icon';icon.textContent=(a.name||'A').slice(0,1).toUpperCase();const info=document.createElement('div');info.className='addon-info';const name=document.createElement('div');name.className='addon-name';name.textContent=a.name;const url=document.createElement('div');url.className='addon-url';url.textContent=a.manifest_url;info.append(name,url);const toggle=document.createElement('button');toggle.className='switch'+(a.enabled?' on':'');toggle.title=a.enabled?'Disable source':'Enable source';toggle.setAttribute('aria-label',toggle.title);toggle.onclick=()=>{a.enabled=a.enabled?0:1;renderAddons()};const remove=document.createElement('button');remove.className='btn danger small';remove.textContent='Remove';remove.onclick=()=>{config.addons.splice(i,1);renderAddons()};row.append(icon,info,toggle,remove);root.append(row)})}
function persistProfiles(){localStorage.setItem('nuvio-profiles',JSON.stringify(profiles))}
async function loadProfiles(selectId){try{profiles=JSON.parse(localStorage.getItem('nuvio-profiles')||'[]')}catch(e){profiles=[]}if(!Array.isArray(profiles))profiles=[];if(!profiles.length){const p=await api('/api/profiles',{method:'POST',body:JSON.stringify({name:'My Nuvio setup'})});profiles=[{id:p.id,name:p.name,editToken:p.editToken,installUrl:p.installUrl}];persistProfiles()}const chosen=selectId||current?.id||profiles[0].id;current=profiles.find(p=>p.id===chosen)||profiles[0];$('profileSelect').innerHTML='';profiles.forEach(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.name;$('profileSelect').append(o)});$('profileSelect').value=current.id;try{await loadProfile()}catch(err){if(/Profile not found|Invalid profile edit token|Unauthorized/i.test(err.message)){const stale=current;profiles=profiles.filter(p=>p.id!==stale.id);const p=await api('/api/profiles',{method:'POST',body:JSON.stringify({name:stale.name||'My Nuvio setup'})});profiles.push({id:p.id,name:p.name,editToken:p.editToken,installUrl:p.installUrl});persistProfiles();current=profiles[profiles.length-1];$('profileSelect').innerHTML='';profiles.forEach(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.name;$('profileSelect').append(o)});$('profileSelect').value=current.id;await loadProfile();say('A stale profile was replaced. Your new profile is ready to save.');return}throw err}}
async function loadProfile(){const p=await api('/api/profiles/'+current.id);current=Object.assign({},p,{editToken:current.editToken});config=p.config||defaults();config.addons=config.addons||[];fillForm();updateInstall(p.installUrl)}
function updateInstall(url){$('installUrl').value=url||'';$('openManifest').href=url||'#';$('statAddons').textContent=config?.addons?.length||0}
async function save(){try{if(!current||!current.id||!current.editToken)throw Error('Your profile is not connected. Reload this page to create a fresh profile.');say('Saving configuration\u2026');collect();const editToken=current.editToken;const p=await api('/api/profiles/'+current.id,{method:'PUT',body:JSON.stringify({name:current.name,config:config})});current=Object.assign({},p,{editToken:editToken});const old=profiles.find(x=>x.id===p.id);if(old){old.name=p.name;old.installUrl=p.installUrl;}persistProfiles();const opt=$('profileSelect').selectedOptions[0];if(opt)opt.textContent=p.name;updateInstall(p.installUrl);say('Saved successfully');return p}catch(e){say('Save failed: '+e.message);alert('Save failed: '+e.message);throw e}}
$('profileSelect').addEventListener('change',async e=>{try{await loadProfileFor(e.target.value)}catch(err){say(err.message)}});async function loadProfileFor(id){await loadProfiles(id)}
$('newProfile').onclick=async()=>{const name=prompt('Name this configuration profile','My Nuvio setup');if(name===null)return;try{const p=await api('/api/profiles',{method:'POST',body:JSON.stringify({name:name})});profiles.push({id:p.id,name:p.name,editToken:p.editToken,installUrl:p.installUrl});persistProfiles();await loadProfiles(p.id);goto('overview');say('New profile created')}catch(e){say(e.message)}};
$('runDiagnostics').onclick=async()=>{const id=$('diagnosticId').value.trim();if(!id){say('Enter a title ID');return}try{await save();say('Checking enabled providers\u2026');const report=await api('/p/'+encodeURIComponent(current.id)+'/diagnostics/stream/'+encodeURIComponent($('diagnosticType').value)+'/'+encodeURIComponent(id)+'.json');const root=$('diagnosticResults');root.innerHTML='';if(!report.sources.length){root.textContent='No enabled sources in this profile.'}for(const source of report.sources){const row=document.createElement('div');row.className='addon';const info=document.createElement('div');info.className='addon-info';const title=document.createElement('div');title.className='addon-name';title.textContent=source.source+' \u2014 '+(source.status==='ok'?'OK':'Error');const detail=document.createElement('div');detail.className='addon-url';detail.textContent=source.status==='ok'?(source.returned+' returned \xB7 '+source.playable+' playable \xB7 '+source.afterFilters+' after filters'):(source.error||'Provider request failed');info.append(title,detail);row.append(info);root.append(row)}say('Provider test finished')}catch(e){say('Provider test failed: '+e.message)}};
$('addAddon').onclick=()=>{const name=$('addonName').value.trim(),url=$('addonUrl').value.trim();if(!name||!url){say('Enter an add-on name and manifest URL');return}if(!/^https:///i.test(url)||!url.toLowerCase().includes('manifest.json')){say('Enter a valid HTTPS manifest URL');return}config.addons.push({id:crypto.randomUUID(),name:name,manifest_url:url,enabled:1});$('addonName').value='';$('addonUrl').value='';renderAddons();say('Add-on added. Save to apply it.')};
$('saveAll').onclick=()=>save().catch(()=>{});$('saveOverview').onclick=()=>save().catch(()=>{});$('saveInstall').onclick=()=>save().catch(()=>{});$('copyInstall').onclick=async()=>{try{await save();await navigator.clipboard.writeText($('installUrl').value);say('Installation URL copied')}catch(e){say(e.message)}};
$('copyEditKey').onclick=async()=>{try{await navigator.clipboard.writeText(current.editToken);say('Profile edit key copied')}catch(e){say(e.message)}};
$('deleteProfile').onclick=async()=>{if(!confirm('Delete this profile? Its installation URL will stop working.'))return;try{await api('/api/profiles/'+current.id,{method:'DELETE'});profiles=profiles.filter(p=>p.id!==current.id);persistProfiles();current=null;await loadProfiles();say('Profile deleted')}catch(e){say(e.message)}};
async function init(){try{await loadProfiles();$('connectionStatus').textContent='This browser has access to your saved configuration profiles.';goto('overview')}catch(e){goto('account');$('connectionStatus').textContent=e.message}}
init();
})();
<\/script></body></html>`;
var index_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const profileMatch = url.pathname.match(/^\/p\/([a-f0-9-]+)(\/.*)$/i);
    const profileId = profileMatch?.[1];
    const path = profileMatch ? profileMatch[2] : url.pathname;
    if (request.method === "OPTIONS") return new Response(null, { headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS", "access-control-allow-headers": "content-type,authorization" } });
    if (path === "/" || path === "/dashboard") return new Response(DASHBOARD, { headers: { "content-type": "text/html; charset=utf-8" } });
    if (path === "/health") return response({ ok: true, service: "nuvio-addon-manager" });
    if (path.startsWith("/api/")) {
      if (!authorized(request, env) && !path.startsWith("/api/profiles")) return error("Unauthorized", 401);
      try {
        if (path === "/api/profiles" && request.method === "GET") {
          if (!authorized(request, env)) return error("Unauthorized", 401);
          const rows = await env.DB.prepare("SELECT id,name,created_at,updated_at FROM config_profiles ORDER BY created_at DESC").all();
          return response((rows.results ?? []).map((profile) => ({ ...profile, installUrl: url.origin + "/p/" + profile.id + "/manifest.json" })));
        }
        if (path === "/api/profiles" && request.method === "POST") {
          const body = await request.json();
          const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
          const windowKey = await hashToken(ip + ":" + Math.floor(Date.now() / 36e5));
          const limit = await env.DB.prepare("INSERT INTO profile_create_limits(window_key,count) VALUES(?,1) ON CONFLICT(window_key) DO UPDATE SET count=count+1 RETURNING count").bind(windowKey).first();
          if ((limit?.count ?? 0) > 5) return error("Profile creation limit reached. Try again in an hour.", 429);
          const name = typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0, 80) : "My Nuvio configuration";
          const id = crypto.randomUUID(), editToken = crypto.randomUUID() + crypto.randomUUID();
          const config = { addons: [], filters: DEFAULT_FILTERS };
          await env.DB.prepare("INSERT INTO config_profiles(id,name,config_json,edit_token_hash) VALUES(?,?,?,?)").bind(id, name, JSON.stringify(config), await hashToken(editToken)).run();
          return response({ id, name, config, editToken, installUrl: url.origin + "/p/" + id + "/manifest.json" }, 201);
        }
        const profileApiMatch = path.match(/^\/api\/profiles\/([a-f0-9-]+)$/i);
        if (profileApiMatch && request.method === "GET") {
          const profile = await getProfile(env, profileApiMatch[1]);
          if (profile && !await profileAuthorized(request, profile)) return error("Invalid profile edit token", 401);
          return profile ? response({ id: profile.id, name: profile.name, config: profile.config, installUrl: url.origin + "/p/" + profile.id + "/manifest.json" }) : error("Profile not found", 404);
        }
        if (profileApiMatch && request.method === "PUT") {
          const body = await request.json();
          const existing = await getProfile(env, profileApiMatch[1]);
          if (!existing) return error("Profile not found", 404);
          if (!await profileAuthorized(request, existing)) return error("Invalid profile edit token", 401);
          const config = body.config;
          if (!config || !Array.isArray(config.addons) || !config.filters || !Array.isArray(config.filters.blockedWords) || !Object.prototype.hasOwnProperty.call(QUALITY, config.filters.minimumQuality)) return error("Invalid profile configuration.");
          if (config.addons.length > 30) return error("A profile can contain at most 30 add-ons.");
          await Promise.all(config.addons.map(async (addon) => {
            if (typeof addon.name !== "string" || typeof addon.manifest_url !== "string" || ![0, 1].includes(addon.enabled)) throw new Error("Invalid add-on entry.");
            safeManifestUrl(addon.manifest_url);
          }));
          const name = typeof body.name === "string" && body.name.trim() ? body.name.trim().slice(0, 80) : existing.name;
          await env.DB.prepare("UPDATE config_profiles SET name=?,config_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(name, JSON.stringify(config), profileApiMatch[1]).run();
          return response({ id: existing.id, name, config, installUrl: url.origin + "/p/" + existing.id + "/manifest.json" });
        }
        if (profileApiMatch && request.method === "DELETE") {
          const existing = await getProfile(env, profileApiMatch[1]);
          if (!existing) return error("Profile not found", 404);
          if (!await profileAuthorized(request, existing)) return error("Invalid profile edit token", 401);
          await env.DB.prepare("DELETE FROM config_profiles WHERE id=?").bind(profileApiMatch[1]).run();
          return response({ ok: true });
        }
        if (path === "/api/addons" && request.method === "GET") return response((await env.DB.prepare("SELECT id,name,manifest_url,enabled FROM addon_sources ORDER BY created_at DESC").all()).results);
        if (path === "/api/addons" && request.method === "POST") {
          const body = await request.json();
          if (typeof body.name !== "string" || !body.name.trim() || typeof body.manifest_url !== "string") return error("Name and manifest_url are required.");
          const manifest = safeManifestUrl(body.manifest_url);
          await fetchJson(manifest.toString());
          const id = crypto.randomUUID();
          await env.DB.prepare("INSERT INTO addon_sources (id,name,manifest_url,enabled) VALUES (?,?,?,1)").bind(id, body.name.trim().slice(0, 100), manifest.toString()).run();
          return response({ id, name: body.name.trim(), manifest_url: manifest.toString(), enabled: 1 }, 201);
        }
        const addonMatch = path.match(/^\/api\/addons\/([a-f0-9-]+)$/i);
        if (addonMatch && request.method === "DELETE") {
          await env.DB.prepare("DELETE FROM addon_sources WHERE id=?").bind(addonMatch[1]).run();
          return response({ ok: true });
        }
        if (addonMatch && request.method === "PATCH") {
          const body = await request.json();
          if (typeof body.enabled !== "boolean") return error("enabled must be a boolean.");
          await env.DB.prepare("UPDATE addon_sources SET enabled=? WHERE id=?").bind(body.enabled ? 1 : 0, addonMatch[1]).run();
          return response({ ok: true });
        }
        if (path === "/api/filters" && request.method === "GET") return response(await getFilters(env));
        if (path === "/api/filters" && request.method === "PUT") {
          const body = await request.json();
          if (!Array.isArray(body.blockedWords) || !Array.isArray(body.preferredLanguages) || !Array.isArray(body.preferredSources) || typeof body.minimumQuality !== "string" || !Object.prototype.hasOwnProperty.call(QUALITY, body.minimumQuality) || !body.qualityWeights || typeof body.qualityWeights !== "object" || !body.catalogFilters || !Array.isArray(body.catalogFilters.blockedGenres) || !Array.isArray(body.catalogFilters.includeGenres) || !Array.isArray(body.catalogFilters.blockedWords)) return error("Invalid filter configuration.");
          await env.DB.prepare("INSERT INTO manager_settings(key,value,updated_at) VALUES('filters',?,CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=CURRENT_TIMESTAMP").bind(JSON.stringify(body)).run();
          return response(body);
        }
      } catch (e) {
        return error(e instanceof Error ? e.message : "Request failed", 400);
      }
      return error("Not found", 404);
    }
    try {
      if (profileId && !await getProfile(env, profileId)) return error("Configuration profile not found", 404);
      if (path === "/manifest.json") {
        const sources = await getSources(env, profileId);
        const manifests = await Promise.all(sources.map((s) => sourceManifest(s).catch(() => null)));
        const types = /* @__PURE__ */ new Set(["movie", "series"]);
        for (const manifest of manifests) for (const t of manifest?.types ?? []) types.add(t);
        const catalogs = ["movie", "series"].map((type) => {
          const extras = /* @__PURE__ */ new Map();
          for (const manifest of manifests) for (const catalog of (manifest?.catalogs ?? []).filter((c) => c.type === type)) {
            for (const extra of Array.isArray(catalog.extra) ? catalog.extra : []) {
              const name = typeof extra === "string" ? extra : extra?.name;
              if (typeof name === "string" && !extras.has(name)) extras.set(name, typeof extra === "string" ? { name } : extra);
            }
            for (const name of Array.isArray(catalog.extraSupported) ? catalog.extraSupported : []) if (typeof name === "string" && !extras.has(name)) extras.set(name, { name });
          }
          return { type, id: "nuvio_all_" + type, name: "All " + (type === "movie" ? "Movies" : "Series"), extra: [...extras.values()], pageSize: 100, showInHome: true };
        });
        return response({ id: "org.nuvio.addon-manager", version: "0.3.0", name: "Nuvio Add-on Manager", description: "Unified catalogs and streams from your configured add-ons.", resources: ["catalog", "meta", "stream", "subtitles"], types: [...types], catalogs, behaviorHints: { configurable: false, configurationRequired: false } });
      }
      const catalogMatch = path.match(/^\/catalog\/([^/]+)\/([^/]+?)(?:\/([^/]+))?\.json$/);
      if (catalogMatch) return response(await aggregateCatalog(decodeURIComponent(catalogMatch[1]), request, env, catalogMatch[3] ? decodeURIComponent(catalogMatch[3]) : "", profileId));
      const diagnosticMatch = path.match(/^\/diagnostics\/stream\/([^/]+)\/([^/]+)\.json$/);
      if (diagnosticMatch) {
        const type = decodeURIComponent(diagnosticMatch[1]), id = decodeURIComponent(diagnosticMatch[2]);
        const [sources, filters] = await Promise.all([getSources(env, profileId), getFilters(env, profileId)]);
        const checks = await Promise.all(sources.map(async (source) => {
          const endpoint = sourceRequestEndpoint(source, "stream/" + encodeURIComponent(type) + "/" + encodeURIComponent(id) + ".json", request);
          try {
            const data = await fetchJson(endpoint);
            const raw = Array.isArray(data.streams) ? data.streams : [];
            const playable = raw.filter(isPlayableStream);
            const accepted = playable.filter((s) => !isBlocked(s, filters));
            return { source: source.name, status: "ok", returned: raw.length, playable: playable.length, afterFilters: accepted.length, samples: playable.slice(0, 3).map((s) => ({ name: s.name || source.name, title: s.title || "", hasUrl: typeof s.url === "string", hasInfoHash: typeof s.infoHash === "string" })) };
          } catch (e) {
            return { source: source.name, status: "error", error: e instanceof Error ? e.message : "Request failed" };
          }
        }));
        return response({ type, id, sources: checks });
      }
      const streamMatch = path.match(/^\/stream\/([^/]+)\/([^/]+)\.json$/);
      if (streamMatch) {
        const type = decodeURIComponent(streamMatch[1]), id = decodeURIComponent(streamMatch[2]);
        const [sources, filters] = await Promise.all([getSources(env, profileId), getFilters(env, profileId)]);
        const results = await Promise.all(sources.map(async (source) => {
          try {
            const data = await fetchJson(sourceRequestEndpoint(source, "stream/" + encodeURIComponent(type) + "/" + encodeURIComponent(id) + ".json", request));
            return (Array.isArray(data.streams) ? data.streams : []).filter(isPlayableStream).map((s) => ({ ...s, name: s.name || source.name, description: [s.description, "Source: " + source.name].filter(Boolean).join("\n") }));
          } catch {
            return [];
          }
        }));
        const streams = deduplicateStreams(results.flat().filter((s) => !isBlocked(s, filters))).map((s) => ({ ...s, _score: scoreStream(s, filters) })).sort((a, b) => b._score - a._score).map(({ _score, ...s }) => s);
        return response({ streams });
      }
      const metaMatch = path.match(/^\/meta\/([^/]+)\/([^/]+)\.json$/);
      if (metaMatch) {
        const type = decodeURIComponent(metaMatch[1]), id = decodeURIComponent(metaMatch[2]), sources = await getSources(env, profileId);
        const lookupIds = metadataLookupIds(type, id);
        const firstPass = await Promise.all(sources.map(async (source) => {
          for (const lookupId of lookupIds) {
            try {
              const data = await fetchJson(sourceEndpoint(source, "meta/" + encodeURIComponent(type) + "/" + encodeURIComponent(lookupId) + ".json"));
              if (isRecord(data.meta)) return data.meta;
            } catch {
            }
          }
          return null;
        }));
        const foundMetas = firstPass.filter((item) => item !== null);
        const aliases = metadataAliases(foundMetas, id).filter((alias) => !lookupIds.includes(alias));
        const fallbackPass = aliases.length ? await Promise.all(sources.map(async (source, index) => {
          if (firstPass[index]) return null;
          for (const alias of aliases) {
            try {
              const data = await fetchJson(sourceEndpoint(source, "meta/" + encodeURIComponent(type) + "/" + encodeURIComponent(alias) + ".json"));
              if (isRecord(data.meta)) return data.meta;
            } catch {
            }
          }
          return null;
        })) : [];
        const meta = mergeMetadataList([...foundMetas, ...fallbackPass.filter((item) => item !== null)]);
        return meta ? response({ meta }) : response({ meta: null }, 404);
      }
      const subtitleMatch = path.match(/^\/subtitles\/([^/]+)\/([^/]+?)(?:\/([^/]+))?\.json$/);
      if (subtitleMatch) {
        const type = decodeURIComponent(subtitleMatch[1]), id = decodeURIComponent(subtitleMatch[2]), extra = subtitleMatch[3] ? "/" + new URLSearchParams(decodeURIComponent(subtitleMatch[3])).toString().replace(/\+/g, "%20") : "";
        const sources = await getSources(env, profileId);
        const results = await Promise.all(sources.map(async (source) => {
          try {
            const data = await fetchJson(sourceEndpoint(source, "subtitles/" + encodeURIComponent(type) + "/" + encodeURIComponent(id) + extra + ".json"));
            return Array.isArray(data.subtitles) ? data.subtitles : [];
          } catch {
            return [];
          }
        }));
        return response({ subtitles: deduplicateSubtitles(results.flat()) });
      }
      return error("Not found", 404);
    } catch (e) {
      return error(e instanceof Error ? e.message : "Unexpected error", 502);
    }
  }
};
export {
  index_default as default
};
