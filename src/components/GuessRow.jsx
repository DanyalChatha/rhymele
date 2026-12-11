const META = {
  correct: { cls: "box green", badge: "MATCH" },
  rhyme: { cls: "box yellow", badge: "RHYME" },
  chain: { cls: "box green", badge: "LINKED" },
  wrong: { cls: "box gray", badge: "NO RHYME" },
  none: { cls: "box", badge: "" },
};

export default function GuessRow({ guess }) {
  const { cls, badge } = guess ? META[guess.feedback] || META.none : META.none;

  return (
    <div className="row">
      <div className={cls}>
        <span className="guess-word">{guess ? guess.word : ""}</span>
        {guess && (
          <span className="guess-meta">
            {guess.clue && <span className="guess-clue">{guess.clue}</span>}
            <span className="guess-badge">{badge}</span>
          </span>
        )}
      </div>
    </div>
  );
}