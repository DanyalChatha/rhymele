import { checkRhyme, countSyllables } from "./RhymeChecker";

export const RHYME_FAMILIES = {
  old: [
    "bold", "cold", "gold", "hold", "told", "sold", "mold", "fold", "scold",
    "behold", "unfold", "withhold", "foretold", "uphold", "retold", "untold",
    "manifold", "household", "threshold", "stronghold", "blindfold", "marigold",
  ],
  at: [
    "bat", "cat", "fat", "hat", "mat", "pat", "rat", "sat", "gnat", "that",
    "flat", "chat", "spat", "brat", "scat", "vat", "format", "combat",
    "habitat", "acrobat", "diplomat", "thermostat", "democrat", "aristocrat",
    "bureaucrat", "autocrat",
  ],
  ake: [
    "bake", "cake", "fake", "lake", "make", "rake", "sake", "take", "wake",
    "snake", "brake", "stake", "shake", "flake", "quake", "drake", "awake",
    "mistake", "remake", "forsake", "handshake", "overtake", "undertake",
    "earthquake", "snowflake", "namesake",
  ],
  ight: [
    "bright", "fight", "kite", "light", "might", "night", "right", "sight",
    "tight", "white", "bite", "cite", "quite", "spite", "write", "height",
    "flight", "fright", "knight", "slight", "blight", "delight", "insight",
    "invite", "ignite", "unite", "midnight", "daylight", "spotlight",
  ],
  een: [
    "bean", "clean", "green", "lean", "mean", "queen", "seen", "screen",
    "teen", "keen", "scene", "gene", "serene", "marine", "routine", "machine",
    "cuisine", "magazine", "thirteen", "fourteen", "fifteen", "sixteen",
    "seventeen", "eighteen", "nineteen",
  ],
  ore: [
    "bore", "core", "door", "four", "gore", "more", "pour", "roar", "sore",
    "store", "wore", "tore", "shore", "score", "before", "ignore", "adore",
    "explore", "restore", "encore", "galore", "offshore", "therefore",
    "furthermore", "carnivore", "herbivore",
  ],
  ay: [
    "bay", "clay", "day", "gray", "hay", "lay", "may", "pay", "play", "say",
    "spray", "stay", "tray", "way", "ray", "gay", "jay", "prey", "they",
    "obey", "delay", "decay", "relay", "display", "array", "birthday",
    "holiday", "runway", "highway", "subway", "doorway", "pathway", "railway",
  ],
  eep: [
    "cheap", "creep", "deep", "keep", "peep", "sheep", "sleep", "sweep",
    "weep", "leap", "heap", "steep", "asleep", "upkeep", "housekeep",
    "oversleep", "upswept",
  ],
  ow: [
    "bow", "cow", "how", "now", "plow", "sow", "wow", "brow", "vow", "allow",
    "endow", "meow", "somehow", "anyhow", "eyebrow", "kowtow",
  ],
  ing: [
    "bring", "cling", "king", "ring", "sing", "sling", "spring", "sting",
    "swing", "thing", "wing", "wring", "fling", "string", "offering",
    "morning", "evening", "nothing", "something", "anything", "everything",
    "wedding", "building", "feeling", "meaning", "beginning", "understanding",
  ],
  ame: [
    "came", "fame", "game", "name", "same", "tame", "blame", "flame", "frame",
    "shame", "claim", "acclaim", "defame", "nickname", "surname", "filename",
    "username", "mainframe",
  ],
  ice: [
    "dice", "mice", "nice", "rice", "vice", "price", "slice", "twice", "spice",
    "advice", "device", "notice", "office", "police", "service", "practice",
    "justice", "sacrifice",
  ],
  ound: [
    "bound", "found", "ground", "hound", "mound", "pound", "round", "sound",
    "wound", "around", "profound", "compound", "background", "playground",
    "underground", "surround",
  ],
  ack: [
    "back", "hack", "jack", "lack", "pack", "rack", "sack", "tack", "track",
    "crack", "black", "slack", "snack", "attack", "unpack", "feedback",
    "backpack", "soundtrack",
  ],
  ell: [
    "bell", "cell", "dell", "fell", "hell", "sell", "tell", "well", "yell",
    "shell", "spell", "smell", "dwell", "swell", "farewell", "doorbell",
    "seashell", "cartwheel",
  ],
};

const validationCache = new Map();

export async function validateWord(word) {
  if (!word || typeof word !== "string") return false;

  const cleanWord = word.toLowerCase().trim();
  if (validationCache.has(cleanWord)) {
    return validationCache.get(cleanWord);
  }

  try {
    const response = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${cleanWord}`
    );
    const isValid = response.ok;
    validationCache.set(cleanWord, isValid);
    return isValid;
  } catch (error) {
    console.warn("Dictionary API error:", error);
    return cleanWord.length >= 2 && /^[a-z]+$/.test(cleanWord);
  }
}

export async function validateWordMerriamWebster(word, apiKey) {
  if (!word || !apiKey) return false;

  const cleanWord = word.toLowerCase().trim();
  if (validationCache.has(cleanWord)) {
    return validationCache.get(cleanWord);
  }

  try {
    const response = await fetch(
      `https://www.dictionaryapi.com/api/v3/references/collegiate/json/${cleanWord}?key=${apiKey}`
    );
    const data = await response.json();
    const isValid =
      Array.isArray(data) &&
      data.length > 0 &&
      typeof data[0] === "object" &&
      data[0].meta;

    validationCache.set(cleanWord, isValid);
    return isValid;
  } catch (error) {
    console.warn("Merriam-Webster API error:", error);
    return false;
  }
}

export function getRhymeFamilyWords(family) {
  return RHYME_FAMILIES[family] || [];
}

export function getRandomWordFromFamily(family) {
  const words = getRhymeFamilyWords(family);
  return words[Math.floor(Math.random() * words.length)];
}

export function getUtcDayKey() {
  const now = new Date();
  const utcMidnight = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  return {
    dayIndex: Math.floor(utcMidnight / 86400000),
    dateStr: now.toISOString().slice(0, 10),
  };
}

function pickDistinctHint(words, target) {
  const candidates = words.filter(
    (w) =>
      w !== target &&
      !w.includes(target) &&
      !target.includes(w) &&
      w.slice(0, 3) !== target.slice(0, 3)
  );
  if (candidates.length > 0) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  const fallback = words.filter((w) => w !== target);
  return fallback.length > 0
    ? fallback[Math.floor(Math.random() * fallback.length)]
    : target;
}

export function pickPuzzle(mode = "daily") {
  const entries = Object.entries(RHYME_FAMILIES);
  const { dayIndex, dateStr } = getUtcDayKey();

  if (mode === "ladder") {
    const famIdx = Math.floor(Math.random() * entries.length);
    const [family, words] = entries[famIdx];
    const starter = words[Math.floor(Math.random() * words.length)];
    return {
      mode: "ladder",
      family,
      words,
      target: null,
      hint: starter,
      chainWord: starter,
      validAnswers: words,
      dayKey: null,
    };
  }

  const seed = mode === "daily" ? dayIndex : Math.floor(Math.random() * 1e9);
  const famIdx = seed % entries.length;
  const [family, words] = entries[famIdx];
  const targetIdx = (seed + famIdx) % words.length;
  const target = words[targetIdx];
  const hint =
    mode === "daily"
      ? words.find(
          (w) => w !== target && !w.includes(target) && !target.includes(w)
        ) ||
        words.find((w) => w !== target) ||
        target
      : pickDistinctHint(words, target);

  return {
    mode,
    family,
    words,
    target,
    hint,
    chainWord: null,
    validAnswers: words,
    dayKey: mode === "daily" ? dateStr : null,
  };
}

function buildRhymeClue(guess, target) {
  const syllables = countSyllables(target);
  const firstLetter = target[0]?.toUpperCase() || "?";
  const length = target.length;
  const sameInitial = guess[0]?.toLowerCase() === target[0]?.toLowerCase();
  return `Clue: ${length} letters • ~${syllables} ${
    syllables === 1 ? "syllable" : "syllables"
  } • Starts with "${firstLetter}"${sameInitial ? " (same first letter!)" : ""}`;
}

export async function validateGuess(guess, puzzle, previousGuesses = []) {
  const cleanGuess = guess.toLowerCase().trim();

  if (!cleanGuess || !/^[a-z]+$/.test(cleanGuess)) {
    return {
      valid: false,
      reason: "Only letters allowed",
      feedback: "invalid",
    };
  }

  if (puzzle.hint && cleanGuess === puzzle.hint.toLowerCase()) {
    return {
      valid: false,
      reason: `You can't guess the hint word "${puzzle.hint}"`,
      feedback: "invalid",
    };
  }

  if (previousGuesses.some((g) => g.word === cleanGuess)) {
    return {
      valid: false,
      reason: `You already guessed "${cleanGuess}"`,
      feedback: "invalid",
    };
  }

  const isRealWord = await validateWord(cleanGuess);
  if (!isRealWord) {
    return {
      valid: false,
      reason: "Not found in dictionary",
      feedback: "invalid",
    };
  }

  // Ladder mode: chain distinct rhyming words without repeating the anchor word
  if (puzzle.mode === "ladder") {
    const anchor = puzzle.chainWord || puzzle.hint;
    if (cleanGuess === anchor) {
      return {
        valid: false,
        reason: `Try a new rhyme instead of "${cleanGuess}"`,
        feedback: "invalid",
      };
    }

    const rhymesWithAnchor = await checkRhyme(cleanGuess, anchor, puzzle.words);
    if (rhymesWithAnchor) {
      return {
        valid: true,
        reason: `Rhymes with "${anchor}"!`,
        feedback: "chain",
        nextChainWord: cleanGuess,
        clue: `${cleanGuess.length} letters • ~${countSyllables(cleanGuess)} syllables`,
      };
    }

    return {
      valid: true,
      reason: `Doesn't rhyme with "${anchor}"`,
      feedback: "wrong",
      clue: "",
    };
  }

  // Standard / Daily / Unlimited modes
  if (cleanGuess === puzzle.target) {
    return {
      valid: true,
      reason: "Correct answer!",
      feedback: "correct",
      clue: "",
    };
  }

  const isRhyming = await checkRhyme(cleanGuess, puzzle.target, puzzle.words);
  if (isRhyming) {
    return {
      valid: true,
      reason: "Rhymes with target",
      feedback: "rhyme",
      clue: buildRhymeClue(cleanGuess, puzzle.target),
    };
  }

  return {
    valid: true,
    reason: "Valid word, no rhyme",
    feedback: "wrong",
    clue: "",
  };
}

export const TOTAL_WORDS = Object.values(RHYME_FAMILIES).reduce(
  (sum, words) => sum + words.length,
  0
);
export const TOTAL_FAMILIES = Object.keys(RHYME_FAMILIES).length;