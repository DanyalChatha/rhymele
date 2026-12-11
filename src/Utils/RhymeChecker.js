const rhymeCache = new Map();

export function countSyllables(word) {
  const clean = (word || "").toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return 0;
  if (clean.length <= 3) return 1;

  const trimmed = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "");
  const syllables = trimmed.match(/[aeiouy]{1,2}/g);
  return syllables ? Math.max(1, syllables.length) : 1;
}

function sharesSpellingEnding(word1, word2) {
  const w1 = (word1 || "").toLowerCase();
  const w2 = (word2 || "").toLowerCase();
  for (let len = 3; len >= 2; len--) {
    if (w1.length >= len && w2.length >= len && w1.slice(-len) === w2.slice(-len)) {
      return true;
    }
  }
  return false;
}

/**
 * Checks whether `word` actually rhymes with `target` using Datamuse `rel_rhy`,
 * with caching and a spelling-ending fallback if offline/API fails.
 */
export async function checkRhyme(word, target, knownRhymes = []) {
  const w = (word || "").toLowerCase().trim();
  const t = (target || "").toLowerCase().trim();
  if (!w || !t || w === t) return false;

  if (knownRhymes.includes(w)) {
    return true;
  }

  const cacheKey = `${t}::${w}`;
  if (rhymeCache.has(cacheKey)) {
    return rhymeCache.get(cacheKey);
  }

  try {
    const res = await fetch(
      `https://api.datamuse.com/words?rel_rhy=${encodeURIComponent(t)}&max=250`
    );
    if (!res.ok) throw new Error(`Datamuse status ${res.status}`);

    const data = await res.json();
    const rhymeSet = new Set(
      Array.isArray(data) ? data.map((item) => (item.word || "").toLowerCase()) : []
    );

    // Cache all rhymes found for `t` so subsequent guesses are instant
    for (const rhymeWord of rhymeSet) {
      rhymeCache.set(`${t}::${rhymeWord}`, true);
    }

    const matched = rhymeSet.has(w);
    rhymeCache.set(cacheKey, matched);
    return matched;
  } catch {
    const fallback = sharesSpellingEnding(w, t);
    rhymeCache.set(cacheKey, fallback);
    return fallback;
  }
}

export function rhymesWith(word, target) {
  return sharesSpellingEnding(word, target);
}