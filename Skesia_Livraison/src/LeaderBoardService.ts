export class LeaderboardService {
  static async submitRun(params: {
    username: string;
    mode: "mathrunner" | "quiz" | "flappy" | "darts" | "memory";
    score: number;
    correctAnswers: number;
  }) {
    const { username, mode, score, correctAnswers } = params;

    if (!username || username === "guest") return;

    // En dev: utilise le proxy Vite (/api) qui redirige vers http://localhost:3000
    // En prod: utilise le chemin relatif /api
    const res = await fetch("/api/submitStats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, mode, score, correctAnswers }),
    });

    if (!res.ok) {
      const t = await res.text();
      throw new Error(`Leaderboard submit failed: ${res.status} ${t}`);
    }
  }
}
