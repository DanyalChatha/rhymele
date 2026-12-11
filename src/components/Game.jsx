import { useEffect, useRef, useState } from "react";
import GuessRow from "./GuessRow";
import {
  pickPuzzle,
  validateGuess,
  getUtcDayKey,
  TOTAL_WORDS,
  TOTAL_FAMILIES,
} from "../Utils/Wordbank";

const MAX_GUESSES = 6;
const STREAK_STORAGE_KEY = "rhymele_streak_v1";
const DAILY_STORAGE_KEY = "rhymele_daily_v1";

function loadStreak() {
  try {
    const raw = localStorage.getItem(STREAK_STORAGE_KEY);
    if (!raw) return { current: 0, best: 0 };
    const parsed = JSON.parse(raw);
    return {
      current: Number(parsed.current) || 0,
      best: Number(parsed.best) || 0,
    };
  } catch {
    return { current: 0, best: 0 };
  }
}

function loadDailyState(dayKey) {
  try {
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed.dayKey !== dayKey) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveDailyState(dayKey, payload) {
  try {
    localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify({ dayKey, ...payload }));
  } catch {
    // Ignore storage quota errors
  }
}

function createInitialStateForMode(targetMode) {
  const puzzle = pickPuzzle(targetMode);
  if (targetMode === "daily") {
    const { dateStr } = getUtcDayKey();
    const saved = loadDailyState(dateStr);
    if (saved) {
      return {
        puzzle,
        guesses: Array.isArray(saved.guesses) ? saved.guesses : [],
        status: saved.status || "playing",
      };
    }
  }
  return {
    puzzle,
    guesses: [],
    status: "playing",
  };
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy
    }
  }

  const textArea = document.createElement("textarea");
  textArea.value = text;
  textArea.setAttribute("readonly", "");
  textArea.style.position = "fixed";
  textArea.style.top = "-9999px";
  textArea.style.left = "-9999px";
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();

  let success = false;
  try {
    success = document.execCommand("copy");
  } catch {
    success = false;
  }
  document.body.removeChild(textArea);
  return success;
}

export default function Game() {
  const [mode, setMode] = useState("daily"); // "daily", "unlimited", or "ladder"
  const [state, setState] = useState(() => createInitialStateForMode("daily"));
  const { puzzle, guesses, status } = state;

  const [input, setInput] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [lastError, setLastError] = useState("");
  const [copied, setCopied] = useState(false);
  const [streak, setStreak] = useState(loadStreak);

  const inputRef = useRef(null);

  const isUnlimitedMode = mode === "unlimited";
  const isLadderMode = mode === "ladder";
  const maxGuessesForMode = isUnlimitedMode
    ? Math.max(MAX_GUESSES, guesses.length + 1)
    : MAX_GUESSES;

  useEffect(() => {
    try {
      localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(streak));
    } catch {
      // Ignore storage errors
    }
  }, [streak]);

  useEffect(() => {
    if (mode === "daily") {
      const { dateStr } = getUtcDayKey();
      saveDailyState(dateStr, { guesses, status });
    }
  }, [mode, guesses, status]);

  useEffect(() => {
    if (status === "playing" && !isValidating) {
      inputRef.current?.focus();
    }
  }, [status, isValidating, mode]);

  function recordOutcome(didWin) {
    setStreak((prev) => {
      if (didWin) {
        const nextCurrent = prev.current + 1;
        return {
          current: nextCurrent,
          best: Math.max(prev.best, nextCurrent),
        };
      }
      return { current: 0, best: prev.best };
    });
  }

  async function submitGuess() {
    if (status !== "playing" || isValidating) return;

    const guess = input.trim().toLowerCase();
    if (!guess) return;

    setIsValidating(true);
    setLastError("");

    try {
      const validation = await validateGuess(guess, puzzle, guesses);

      if (!validation.valid) {
        setLastError(validation.reason);
        setIsValidating(false);
        return;
      }

      const nextEntry = {
        word: guess,
        feedback: validation.feedback,
        clue: validation.clue || "",
      };
      const nextGuesses = [...guesses, nextEntry];
      setInput("");

      if (isLadderMode) {
        if (validation.feedback === "chain") {
          const won = nextGuesses.length >= MAX_GUESSES;
          setState((prev) => ({
            ...prev,
            puzzle: {
              ...prev.puzzle,
              chainWord: validation.nextChainWord,
            },
            guesses: nextGuesses,
            status: won ? "won" : "playing",
          }));
          if (won) recordOutcome(true);
        } else {
          setState((prev) => ({
            ...prev,
            guesses: nextGuesses,
            status: "lost",
          }));
          recordOutcome(false);
        }
      } else if (validation.feedback === "correct") {
        setState((prev) => ({
          ...prev,
          guesses: nextGuesses,
          status: "won",
        }));
        recordOutcome(true);
      } else if (!isUnlimitedMode && nextGuesses.length >= MAX_GUESSES) {
        setState((prev) => ({
          ...prev,
          guesses: nextGuesses,
          status: "lost",
        }));
        recordOutcome(false);
      } else {
        setState((prev) => ({
          ...prev,
          guesses: nextGuesses,
        }));
      }
    } catch (error) {
      console.error("Validation error:", error);
      setLastError("Unable to validate word. Please try again.");
    }

    setIsValidating(false);
  }

  function reset(newMode = mode, forceFreshDaily = false) {
    let nextState = createInitialStateForMode(newMode);
    if (newMode === "daily" && forceFreshDaily) {
      const { dateStr } = getUtcDayKey();
      saveDailyState(dateStr, { guesses: [], status: "playing" });
      nextState = {
        puzzle: pickPuzzle("daily"),
        guesses: [],
        status: "playing",
      };
    }

    setMode(newMode);
    setState(nextState);
    setInput("");
    setLastError("");
    setCopied(false);
    setIsValidating(false);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter") {
      submitGuess();
    } else if (e.key === "Escape") {
      setLastError("");
    }
  }

  function buildShareText() {
    const squares = guesses
      .map((g) => {
        if (g.feedback === "correct" || g.feedback === "chain") return "🟩";
        if (g.feedback === "rhyme") return "🟨";
        return "⬛";
      })
      .join("");

    const label =
      mode === "daily"
        ? `Rhymele Daily (${puzzle.dayKey})`
        : mode === "ladder"
        ? "Rhymele Ladder"
        : "Rhymele Unlimited";

    const scoreText = isLadderMode
      ? `${guesses.filter((g) => g.feedback === "chain").length}/${MAX_GUESSES} chain`
      : isUnlimitedMode
      ? `${guesses.length} ${guesses.length === 1 ? "guess" : "guesses"}`
      : status === "won"
      ? `${guesses.length}/${MAX_GUESSES}`
      : `X/${MAX_GUESSES}`;

    const siteUrl =
      typeof window !== "undefined" && window.location?.origin
        ? `\n${window.location.origin}`
        : "";

    return `${label} — ${scoreText}\n${squares}${siteUrl}`;
  }

  async function handleCopyShare() {
    const summary = buildShareText();
    const ok = await copyTextToClipboard(summary);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      setLastError("Could not copy result to clipboard.");
    }
  }

  function handleShareTwitter() {
    const summary = buildShareText();
    const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      summary
    )}`;
    window.open(tweetUrl, "_blank", "noopener,noreferrer");
  }

  async function handleNativeShare() {
    const summary = buildShareText();
    try {
      await navigator.share({
        title: "Rhymele",
        text: summary,
      });
    } catch (err) {
      if (err?.name !== "AbortError") {
        handleCopyShare();
      }
    }
  }

  const activeAnchor = isLadderMode ? puzzle.chainWord || puzzle.hint : puzzle.hint;
  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <div className="game">
      <div className="controls">
        <div className="modes">
          <button
            className={mode === "daily" ? "active" : ""}
            onClick={() => reset("daily")}
            disabled={isValidating}
          >
            Daily
          </button>
          <button
            className={mode === "unlimited" ? "active" : ""}
            onClick={() => reset("unlimited")}
            disabled={isValidating}
          >
            Unlimited
          </button>
          <button
            className={mode === "ladder" ? "active" : ""}
            onClick={() => reset("ladder")}
            disabled={isValidating}
          >
            Rhyme Ladder
          </button>
        </div>
        <button
          className="newgame"
          onClick={() => reset(mode, mode === "daily")}
          disabled={isValidating}
        >
          {mode === "daily" ? "Reset Daily" : "New Game"}
        </button>
      </div>

      <div className="hint-bar">
        <div className="hint">
          {isLadderMode ? (
            <>
              Rhyme with: <span className="hint-word">{activeAnchor}</span>
            </>
          ) : (
            <>
              Hint word: <span className="hint-word">{puzzle.hint}</span>
            </>
          )}
          <div className="word-stats">
            {TOTAL_WORDS.toLocaleString()} curated words across {TOTAL_FAMILIES}{" "}
            families • Phonetic rhyme check
            {mode === "daily" && ` • Daily (${puzzle.dayKey})`}
            {isUnlimitedMode && " • Unlimited tries!"}
            {isLadderMode && " • Chain 6 rhymes in a row!"}
          </div>
        </div>

        <div className="streak-pill" title="Consecutive wins across rounds">
          🔥 Streak: <strong>{streak.current}</strong>{" "}
          <span>(Best {streak.best})</span>
        </div>
      </div>

      <div
        className={`board ${
          isUnlimitedMode && guesses.length > MAX_GUESSES
            ? "unlimited-board"
            : ""
        }`}
      >
        {Array.from({ length: maxGuessesForMode }).map((_, i) => (
          <GuessRow key={i} guess={guesses[i]} />
        ))}
      </div>

      <div className="input-row">
        <input
          ref={inputRef}
          type="text"
          value={input}
          disabled={status !== "playing" || isValidating}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isValidating
              ? "Checking dictionary & rhyme..."
              : isLadderMode
              ? `Type a word that rhymes with "${activeAnchor}"...`
              : "Type your guess..."
          }
          maxLength={24}
          autoFocus
        />
        <button
          onClick={submitGuess}
          disabled={status !== "playing" || isValidating || !input.trim()}
        >
          {isValidating ? <span className="spinner" aria-hidden="true" /> : "Guess"}
        </button>
      </div>

      {lastError && <div className="error-message">⚠️ {lastError}</div>}

      <div className={`status ${status}`}>
        {status === "won" && (
          <>
            {isLadderMode ? (
              <>
                🎉 Ladder complete! You chained <strong>{MAX_GUESSES}</strong>{" "}
                rhymes in a row.
              </>
            ) : (
              <>
                🎉 Excellent! The word was <strong>{puzzle.target}</strong>.
                {isUnlimitedMode && (
                  <div className="sub-status">
                    Solved in {guesses.length}{" "}
                    {guesses.length === 1 ? "try" : "tries"}!
                  </div>
                )}
                <div className="possible-answers">
                  Other valid answers:{" "}
                  {puzzle.validAnswers
                    .filter((w) => w !== puzzle.target)
                    .slice(0, 5)
                    .join(", ")}
                  {puzzle.validAnswers.length > 6 && " and more..."}
                </div>
              </>
            )}
            <div className="share-actions">
              <button type="button" className="share-btn" onClick={handleCopyShare}>
                {copied ? "✓ Copied Result!" : "Copy Result"}
              </button>
              <button
                type="button"
                className="share-btn share-btn-x"
                onClick={handleShareTwitter}
              >
                𝕏 Post on X
              </button>
              {canNativeShare && (
                <button
                  type="button"
                  className="share-btn"
                  onClick={handleNativeShare}
                >
                  Share...
                </button>
              )}
            </div>
          </>
        )}

        {status === "lost" && (
          <>
            {isLadderMode ? (
              <>
                💥 Chain broken! You linked{" "}
                <strong>
                  {guesses.filter((g) => g.feedback === "chain").length}
                </strong>{" "}
                of {MAX_GUESSES} rhymes.
              </>
            ) : (
              <>
                😞 Out of guesses! The word was <strong>{puzzle.target}</strong>.
                <div className="possible-answers">
                  Valid answers included:{" "}
                  {puzzle.validAnswers.slice(0, 5).join(", ")}
                  {puzzle.validAnswers.length > 5 &&
                    ` and ${puzzle.validAnswers.length - 5} more`}
                </div>
              </>
            )}
            <div className="share-actions">
              <button type="button" className="share-btn" onClick={handleCopyShare}>
                {copied ? "✓ Copied Result!" : "Copy Result"}
              </button>
              <button
                type="button"
                className="share-btn share-btn-x"
                onClick={handleShareTwitter}
              >
                𝕏 Post on X
              </button>
              {canNativeShare && (
                <button
                  type="button"
                  className="share-btn"
                  onClick={handleNativeShare}
                >
                  Share...
                </button>
              )}
            </div>
          </>
        )}

        {status === "playing" && (
          <span>
            {isUnlimitedMode
              ? `Guesses made: ${guesses.length}`
              : isLadderMode
              ? `Links made: ${
                  guesses.filter((g) => g.feedback === "chain").length
                } / ${MAX_GUESSES}`
              : `Guesses left: ${MAX_GUESSES - guesses.length}`}
          </span>
        )}
      </div>

      <div className="tips">
        <p className="tip">
          {isLadderMode
            ? "Rhyme Ladder: Each guess must be a real word that rhymes with the active word—no repeats!"
            : "Yellow = rhymes with target (+ clues). Green = exact match. Gray = no rhyme."}
        </p>
        <p className="tip">
          {isUnlimitedMode
            ? "Unlimited mode: Keep guessing until you find the answer!"
            : "Only real dictionary words are accepted; the hint word and duplicates are blocked."}
        </p>
      </div>
    </div>
  );
}