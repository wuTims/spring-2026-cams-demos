// leaderboard.js — localStorage read/write for top 5 scores

const Leaderboard = (() => {
  const STORAGE_KEY = 'snake_leaderboard';
  const MAX_ENTRIES = 5;

  function getScores() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (!data) return [];
      const scores = JSON.parse(data);
      return Array.isArray(scores) ? scores.sort((a, b) => b - a).slice(0, MAX_ENTRIES) : [];
    } catch {
      return [];
    }
  }

  function addScore(score) {
    const scores = getScores();
    scores.push(score);
    scores.sort((a, b) => b - a);
    const top = scores.slice(0, MAX_ENTRIES);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(top));
    return top;
  }

  function isHighScore(score) {
    const scores = getScores();
    if (scores.length < MAX_ENTRIES) return true;
    return score > scores[scores.length - 1];
  }

  return { getScores, addScore, isHighScore };
})();
