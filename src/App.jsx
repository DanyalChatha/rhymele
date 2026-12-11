import Game from "./components/Game";

export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>
          Rhymele{" "}
          <span>
            <img className="logo" src="/microphone.png" alt="Rhymele Logo" />
          </span>
        </h1>
        <p className="subtitle">
          Guess a word that rhymes with the hint—or chain rhymes on the ladder.
        </p>
      </header>
      <Game />
    </div>
  );
}