import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function Meter({ label, value, target, tone = "gold" }) {
  return (
    <div className="meter-wrap">
      <div className="meter-label">
        <span>{label}</span>
        <strong>{Math.round(value)}%</strong>
      </div>
      <div className={`meter ${tone}`}>
        {target !== undefined && (
          <span className="target" style={{ left: `${target}%` }} />
        )}
        <span className="meter-fill" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function App() {
  const [player, setPlayer] = useState("Vikash");
  const [phase, setPhase] = useState("aim");
  const [aim, setAim] = useState(50);
  const [power, setPower] = useState(0);
  const [timing, setTiming] = useState(0);
  const [direction, setDirection] = useState(1);
  const [result, setResult] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [message, setMessage] = useState("Set your aim, then lift the gilli.");
  const frame = useRef(null);
  const timingTarget = useMemo(() => 40 + Math.random() * 20, [phase]);

  const loadScores = useCallback(async () => {
    try {
      const response = await fetch("/api/scores?limit=8");
      if (!response.ok) throw new Error("Leaderboard unavailable");
      setLeaderboard(await response.json());
    } catch {
      setMessage("Game is ready; leaderboard is temporarily unavailable.");
    }
  }, []);

  useEffect(() => {
    loadScores();
  }, [loadScores]);

  useEffect(() => {
    if (phase !== "power" && phase !== "timing") return undefined;
    let previous = performance.now();

    const animate = (now) => {
      const delta = (now - previous) / 10;
      previous = now;
      const setter = phase === "power" ? setPower : setTiming;
      setter((current) => {
        let next = current + delta * direction;
        if (next >= 100) {
          next = 100;
          setDirection(-1);
        } else if (next <= 0) {
          next = 0;
          setDirection(1);
        }
        return next;
      });
      frame.current = requestAnimationFrame(animate);
    };

    frame.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame.current);
  }, [phase, direction]);

  const reset = () => {
    setPhase("aim");
    setAim(50);
    setPower(0);
    setTiming(0);
    setDirection(1);
    setResult(null);
    setMessage("Set your aim, then lift the gilli.");
  };

  const moveAim = (delta) => {
    if (phase !== "aim") return;
    setAim((current) => clamp(current + delta, 10, 90));
  };

  const advance = async () => {
    if (phase === "aim") {
      setPhase("power");
      setPower(0);
      setDirection(1);
      setMessage("Build power. Stop near the top.");
      return;
    }

    if (phase === "power") {
      setPhase("timing");
      setTiming(0);
      setDirection(1);
      setMessage("Time the swing inside the green zone.");
      return;
    }

    if (phase !== "timing") return;

    const accuracy = clamp(1 - Math.abs(timing - timingTarget) / 55, 0, 1);
    const aimQuality = clamp(1 - Math.abs(aim - 50) / 80, 0.45, 1);
    const caught = accuracy < 0.3 || (power > 88 && aimQuality < 0.64);
    const distance = caught
      ? Math.round(power * accuracy * 0.18 * 10) / 10
      : Math.round((8 + power * 1.45 * accuracy * aimQuality) * 10) / 10;
    const runs = caught ? 0 : clamp(Math.floor(distance / 12), 1, 12);
    const outcome = caught ? "caught" : "scored";
    const shot = { distance, runs, outcome };

    setPhase("complete");
    setResult(shot);
    setMessage(
      caught
        ? "Caught! Reset and try a cleaner strike."
        : `${runs} run${runs === 1 ? "" : "s"} — a ${distance} metre strike!`,
    );

    try {
      const response = await fetch("/api/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          player: player.trim() || "Guest Player",
          runs,
          distance,
          outcome,
        }),
      });
      if (response.ok) await loadScores();
    } catch {
      setMessage((current) => `${current} Score could not be saved.`);
    }
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "ArrowLeft") moveAim(-5);
      if (event.key === "ArrowRight") moveAim(5);
      if (event.code === "Space") {
        event.preventDefault();
        if (phase === "complete") reset();
        else advance();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const actionLabel = {
    aim: "Lift the Gilli",
    power: "Lock Power",
    timing: "Swing the Danda",
    complete: "Play Again",
  }[phase];

  return (
    <main className="page-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">DEVSECOPS IDP SHOWCASE</p>
          <h1>Gilli Danda Arena</h1>
          <p className="subtitle">
            A village classic, delivered through a modern secure platform.
          </p>
        </div>
        <div className="live-badge"><span /> LIVE ON AKS</div>
      </header>

      <section className="layout">
        <article className="game-card">
          <div className="field">
            <div className="sun" />
            <div className="cloud cloud-one" />
            <div className="cloud cloud-two" />
            <div className="hills" />
            <div className="hut">
              <span className="roof" />
              <span className="door" />
            </div>
            <div className="tree"><span /><i /></div>
            <div
              className={`player ${phase === "timing" ? "ready" : ""} ${
                phase === "complete" ? "swing" : ""
              }`}
            >
              <span className="head" />
              <span className="body" />
              <span className="arm" />
              <span className="danda" />
            </div>
            <div
              className={`gilli ${phase === "complete" ? "flying" : ""}`}
              style={{ "--aim": `${(aim - 50) * 2}px` }}
            />
            {result && (
              <div className={`result-burst ${result.outcome}`}>
                <strong>{result.outcome === "caught" ? "OUT!" : `${result.runs} RUNS`}</strong>
                <span>{result.distance} m</span>
              </div>
            )}
          </div>

          <div className="controls">
            <div className="player-row">
              <label htmlFor="player">Player</label>
              <input
                id="player"
                value={player}
                maxLength="32"
                onChange={(event) => setPlayer(event.target.value)}
                disabled={phase !== "aim"}
              />
            </div>

            <Meter label="Aim" value={aim} tone="earth" />
            <Meter label="Power" value={power} />
            <Meter label="Timing" value={timing} target={timingTarget} tone="green" />

            <p className="message">{message}</p>

            <div className="action-row">
              <button
                className="aim-button"
                onClick={() => moveAim(-5)}
                disabled={phase !== "aim"}
                aria-label="Aim left"
              >
                ←
              </button>
              <button
                className="primary-button"
                onClick={phase === "complete" ? reset : advance}
              >
                {actionLabel}
                <small>SPACE</small>
              </button>
              <button
                className="aim-button"
                onClick={() => moveAim(5)}
                disabled={phase !== "aim"}
                aria-label="Aim right"
              >
                →
              </button>
            </div>
          </div>
        </article>

        <aside className="score-card">
          <div className="score-heading">
            <div>
              <p className="eyebrow">VILLAGE CHAMPIONS</p>
              <h2>Leaderboard</h2>
            </div>
            <button onClick={loadScores} aria-label="Refresh leaderboard">↻</button>
          </div>

          <ol className="leaderboard">
            {leaderboard.length === 0 && (
              <li className="empty">Play the first shot and claim the top spot.</li>
            )}
            {leaderboard.map((entry, index) => (
              <li key={entry.id}>
                <span className={`rank rank-${index + 1}`}>{index + 1}</span>
                <span className="leader-name">{entry.player}</span>
                <span className="leader-result">
                  <strong>{entry.runs}</strong> runs
                  <small>{entry.distance.toFixed(1)} m</small>
                </span>
              </li>
            ))}
          </ol>

          <div className="platform-proof">
            <h3>Platform proof</h3>
            <ul>
              <li><span>✓</span> Immutable ACR image</li>
              <li><span>✓</span> Policy-controlled AKS</li>
              <li><span>✓</span> GitOps reconciliation</li>
              <li><span>✓</span> Persistent leaderboard</li>
            </ul>
          </div>
        </aside>
      </section>

      <footer>
        <span>Built from the Backstage golden path</span>
        <span>FastAPI · React · PostgreSQL · AKS · Argo CD</span>
      </footer>
    </main>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
