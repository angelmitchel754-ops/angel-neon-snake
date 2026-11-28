import { useState, useEffect, useCallback } from "react";
import "./App.css";

const GRID = 20;
const START_SNAKE = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
const START_FOOD = { x: 15, y: 10 };
const SPEEDS = { Easy: 200, Medium: 150, Hard: 90 };

function App() {
  const [snake, setSnake] = useState(START_SNAKE);
  const [food, setFood] = useState(START_FOOD);
  const [dir, setDir] = useState({ x: 1, y: 0 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => Number(localStorage.getItem("snakeHighScore") || 0));
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [difficulty, setDifficulty] = useState("Medium");
  const [speed, setSpeed] = useState(SPEEDS.Medium);
  const [playerName, setPlayerName] = useState(() => localStorage.getItem("snakePlayerName") || "Angel");
  const [leaderboard, setLeaderboard] = useState(() => JSON.parse(localStorage.getItem("snakeLeaderboard") || "[]"));

  const playSound = (freq, duration = 0.1) => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.value = freq; gain.gain.value = 0.15;
      osc.start(); osc.stop(ctx.currentTime + duration);
    } catch (e) {}
  };

  const newFood = (currentSnake) => {
    let f;
    do { f = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) }; }
    while (currentSnake.some((s) => s.x === f.x && s.y === f.y));
    return f;
  };

  const saveScore = (finalScore) => {
    if (finalScore <= 0) return;
    const newBoard = [...leaderboard, { name: playerName || "Player", score: finalScore, date: new Date().toLocaleDateString() }]
      .sort((a, b) => b.score - a.score).slice(0, 5);
    setLeaderboard(newBoard);
    localStorage.setItem("snakeLeaderboard", JSON.stringify(newBoard));
    localStorage.setItem("snakePlayerName", playerName);
  };

  const move = useCallback(() => {
    if (!started || gameOver || paused) return;
    setSnake((prev) => {
      const head = { x: prev[0].x + dir.x, y: prev[0].y + dir.y };
      if (head.x < 0 || head.y < 0 || head.x >= GRID || head.y >= GRID || prev.some((s) => s.x === head.x && s.y === head.y)) {
        setGameOver(true);
        playSound(150, 0.4);
        return prev;
      }
      const newSnake = [head, ...prev];
      if (head.x === food.x && head.y === food.y) {
        playSound(600, 0.1);
        setScore((s) => {
          const newScore = s + 10;
          if (newScore > highScore) { setHighScore(newScore); localStorage.setItem("snakeHighScore", newScore); }
          if (newScore % 30 === 0) setSpeed((sp) => Math.max(50, sp - 20));
          return newScore;
        });
        setFood(newFood(newSnake));
      } else newSnake.pop();
      return newSnake;
    });
  }, [dir, food, started, gameOver, paused, highScore]);

  // Save to leaderboard when game over
  useEffect(() => { if (gameOver) saveScore(score); }, [gameOver]);

  useEffect(() => { const t = setInterval(move, speed); return () => clearInterval(t); }, [move, speed]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "ArrowUp" && dir.y !== 1) setDir({ x: 0, y: -1 });
      if (e.key === "ArrowDown" && dir.y !== -1) setDir({ x: 0, y: 1 });
      if (e.key === "ArrowLeft" && dir.x !== 1) setDir({ x: -1, y: 0 });
      if (e.key === "ArrowRight" && dir.x !== -1) setDir({ x: 1, y: 0 });
      if (e.key === " " ) { e.preventDefault(); if (!started) setStarted(true); else setPaused(p => !p); }
      if (e.key === "p" || e.key === "P") setPaused(p => !p);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [dir, started]);

  const startGame = () => {
    setSnake(START_SNAKE); setFood(START_FOOD); setDir({ x: 1, y: 0 });
    setScore(0); setSpeed(SPEEDS[difficulty]); setGameOver(false); setStarted(true); setPaused(false);
    localStorage.setItem("snakePlayerName", playerName);
  };

  return (
    <div className="container">
      <h1>🐍 NEON SNAKE</h1>
      <div className="top-bar">
        <input value={playerName} onChange={(e) => setPlayerName(e.target.value)} placeholder="Your name" className="name-input" />
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="select">
          <option>Easy</option><option>Medium</option><option>Hard</option>
        </select>
      </div>
      <p>Score: {score} | 🏆 Best: {highScore} | ⚡ {difficulty} | {paused ? "⏸️ PAUSED" : ""}</p>

      {!started && !gameOver && <button onClick={startGame}>▶ Start Game</button>}
      {started && !gameOver && <button onClick={() => setPaused(p => !p)}>{paused ? "▶ Resume" : "⏸ Pause (Space / P)"}</button>}
      {gameOver && (
        <div>
          <h2>Game Over! Score: {score}</h2>
          {score >= highScore && score > 0 && <h3>🎉 NEW HIGH SCORE! 🎉</h3>}
          <button onClick={startGame}>Play Again</button>
        </div>
      )}

      <div className="board">
        {Array.from({ length: GRID * GRID }).map((_, i) => {
          const x = i % GRID, y = Math.floor(i / GRID);
          const isSnake = snake.some((s) => s.x === x && s.y === y);
          const isHead = snake[0].x === x && snake[0].y === y;
          const isFood = food.x === x && food.y === y;
          return <div key={i} className={`cell ${isSnake ? "snake" : ""} ${isHead ? "head" : ""} ${isFood ? "food" : ""}`} />;
        })}
      </div>

      <p>Use Arrow Keys ↑ ↓ ← → | Space = Pause</p>
      <div className="controls">
        <button onClick={() => dir.y !== 1 && setDir({ x: 0, y: -1 })}>↑</button>
        <div>
          <button onClick={() => dir.x !== 1 && setDir({ x: -1, y: 0 })}>←</button>
          <button onClick={() => dir.x !== -1 && setDir({ x: 1, y: 0 })}>→</button>
        </div>
        <button onClick={() => dir.y !== -1 && setDir({ x: 0, y: 1 })}>↓</button>
      </div>

      <div className="leaderboard">
        <h3>🏆 Leaderboard - Top 5</h3>
        {leaderboard.length === 0 ? <p>No scores yet. Be the first!</p> : leaderboard.map((l, i) => (
          <p key={i}>{i + 1}. {l.name} - {l.score} pts</p>
        ))}
      </div>
    </div>
  );
}
export default App;