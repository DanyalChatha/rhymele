# 🎤 Rhymele

**Rhymele** is a phonetic word-guessing and rhyme-chaining web game built with React. Inspired by daily word puzzles but centered on **sound, rhythm, and wordplay** rather than letter positions, Rhymele challenges players to deduce hidden target words using real dictionary rhymes or build uninterrupted rhyme chains.

🔗 **Live Demo:** [rhymele.netlify.app](https://rhymele.netlify.app/)

---

## ✨ Features & Game Modes

* **📅 Daily Mode:** A deterministic puzzle synced to UTC midnight so everyone plays the same word each day. Progress and completion states persist automatically in `localStorage`.
* **♾️ Unlimited Mode:** Practice freely with unlimited guesses and dynamic row expansion until you crack the target word.
* **🪜 Rhyme Ladder:** Chain **6 distinct rhyming words in a row**—each new guess must be a valid dictionary word that rhymes with the previous guess without repeating words.
* **💡 Smart Tactical Clues:** Guessing a valid rhyme (yellow) reveals helpful deductions about the hidden target—including **word length**, **estimated syllable count**, and **starting letter**—so players can narrow down answers strategically.
* **🔥 Streak Tracking:** Tracks current and best win streaks across rounds via `localStorage`.
* **📤 Social & Clipboard Sharing:** Share emoji scorecards (`🟩` `🟨` `⬛`) with one click via **Copy Result**, **Post on X (Twitter)**, or the native **Web Share API** on supported devices.

---

## 🧠 How the Rhyme & Validation Engine Works

1. **Input Guardrails:** Blocks non-alphabetic characters, duplicate guesses, and direct submissions of the active hint/anchor word before hitting external APIs.
2. **Dictionary Verification:** Validates guesses in real time against the [Free Dictionary API](https://dictionaryapi.dev/) with an in-memory `Map` cache to eliminate redundant network calls.
3. **Phonetic Rhyme Detection:** Queries the [Datamuse API](https://www.datamuse.com/api/) (`rel_rhy`)—paired with curated rhyme families and a spelling-ending fallback—so true phonetic rhymes match accurately while spelling-only lookalikes (e.g., *love* / *move*) are avoided.
4. **Distinct Hint Selection:** Automatically selects hint words from the same rhyme family while filtering out obvious compound overlaps with the target word.

---

## 🛠️ Tech Stack

* **Frontend:** React (Hooks: `useState`, `useEffect`, `useRef`), CSS3 (custom properties, grid/flexbox layouts, keyframe animations)
* **APIs:** Free Dictionary API (word validation), Datamuse API (phonetic rhyme matching)
* **Persistence & Sharing:** Browser `localStorage`, Clipboard API (with legacy fallback), Web Share API, X/Twitter Web Intent
* **Hosting:** Netlify

---

## 📂 Project Structure

```text
rhymele/
├── public/
│   ├── index.html
│   └── microphone.png
├── src/
│   ├── components/
│   │   ├── Game.jsx          # Core game loop, modes, streaks, and share actions
│   │   └── GuessRow.jsx      # Guess row rendering with status badges & clues
│   ├── Utils/
│   │   ├── RhymeChecker.js   # Phonetic rhyme checks (Datamuse) & syllable counter
│   │   └── Wordbank.js       # Curated rhyme families, UTC daily seeding, & validation
│   ├── App.jsx               # Application shell and header
│   ├── index.css             # Dark studio theme, responsive layout, & animations
│   └── index.js              # React root entry point
└── package.json
```

---

## 🚀 Getting Started Locally

1. **Clone the repository:**
   ```bash
   git clone https://github.com/<your-username>/rhymele.git
   cd rhymele
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm start
   ```
   Open [http://localhost:3000](http://localhost:3000) to play locally.

4. **Create a production build:**
   ```bash
   npm run build
   ```

---

## 🔄 Key Engineering Improvements

* **Upgraded from suffix matching to phonetic rhyme checking:** Replaced raw character-ending checks with Datamuse phonetic lookups and caching to reduce false positives and false negatives.
* **Added strategic progression:** Introduced syllable, length, and initial-letter clues on yellow rhyme guesses plus the **Rhyme Ladder** mode to differentiate gameplay from standard Wordle clones.
* **Hardened state & UX:** Synchronized UTC daily puzzle persistence, prevented hint-word and duplicate guesses, refined responsive row styling, and added multi-platform result sharing.