(() => {
  "use strict";
  const KEY = "eightBallPoolPro.extras.v1";
  const $ = id => document.getElementById(id);
  const today = () => new Date().toLocaleDateString("en-CA");
  const defaults = { spinDate: "", spins: 0, achievements: [] };
  let state;
  try { state = { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
  catch { state = { ...defaults }; }
  if (!Array.isArray(state.achievements)) state.achievements = [];
  const prizes = [100, 150, 250, 500, 750, 1000];
  const achievements = [
    { id: "first-shot", title: "First Shot", detail: "Take your first shot", test: s => s.shots >= 1 },
    { id: "sharpshooter", title: "Sharpshooter", detail: "Take 25 shots", test: s => s.shots >= 25 },
    { id: "pool-veteran", title: "Pool Veteran", detail: "Take 100 shots", test: s => s.shots >= 100 },
    { id: "first-win", title: "First Victory", detail: "Win your first match", test: s => s.wins >= 1 }
  ];
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); render(); }
  function profileStats() {
    try {
      const p = JSON.parse(localStorage.getItem("eightBallPoolPro.profile.v2") || "{}");
      return { shots: Number(p.shots) || 0, wins: Number(p.wins) || 0 };
    } catch { return { shots: 0, wins: 0 }; }
  }
  function render() {
    const claimed = state.spinDate === today();
    $("spinButton").disabled = claimed;
    $("spinButton").textContent = claimed ? "COME BACK TOMORROW" : "SPIN & WIN";
    $("spinStatus").textContent = claimed ? "Your daily spin has been used." : "One free spin every day.";
    $("spinCount").textContent = "Total spins: " + state.spins;
    const stats = profileStats();
    for (const item of achievements) {
      const unlocked = state.achievements.includes(item.id) || item.test(stats);
      const node = document.querySelector('[data-achievement="' + item.id + '"]');
      if (unlocked && !state.achievements.includes(item.id)) state.achievements.push(item.id);
      node.classList.toggle("unlocked", unlocked);
      node.querySelector("em").textContent = unlocked ? "UNLOCKED" : "LOCKED";
    }
    localStorage.setItem(KEY, JSON.stringify(state));
  }
  $("spinButton").addEventListener("click", () => {
    if (state.spinDate === today()) return;
    const reward = prizes[Math.floor(Math.random() * prizes.length)];
    state.spinDate = today();
    state.spins += 1;
    if (window.poolProfile?.addCoins) window.poolProfile.addCoins(reward);
    else {
      try {
        const key = "eightBallPoolPro.profile.v2";
        const p = JSON.parse(localStorage.getItem(key) || "{}");
        p.coins = (Number(p.coins) || 0) + reward;
        localStorage.setItem(key, JSON.stringify(p));
      } catch {}
    }
    $("spinStatus").textContent = "You won " + reward.toLocaleString("en-IN") + " coins!";
    $("spinResult").textContent = "+" + reward;
    save();
    window.dispatchEvent(new CustomEvent("pool-wallet-updated"));
  });
  window.addEventListener("pool-shot", render);
  window.addEventListener("pool-match-result", render);
  window.addEventListener("pool-wallet-updated", render);
  render();
})();