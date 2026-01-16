import { kv } from "@vercel/kv";

export default async function handler(req, res) {
  // CORS
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method Not Allowed" });

  try {
    const { username, mode, score, correctAnswers } = req.body || {};

    if (!username || !mode || typeof score !== "number" || typeof correctAnswers !== "number") {
      return res.status(400).json({ error: "Invalid data" });
    }

    // ✅ Uniquement les joueurs "connectés"
    // -> si vous avez un vrai login, remplacez par un check session
    if (username === "guest") {
      return res.status(200).json({ ignored: true });
    }

    const userKey = `skesia:user:${username}`;

    // Stats existantes
    const existing = (await kv.hgetall(userKey)) || {};
    const totalCorrect = Number(existing.totalCorrect || 0) + correctAnswers;
    const totalScore = Number(existing.totalScore || 0) + score;

    // Best score par mode
    const bestField = `best:${mode}`;
    const prevBest = Number(existing[bestField] || 0);
    const bestScoreMode = Math.max(prevBest, score);

    // Sauvegarde stats joueur
    await kv.hset(userKey, {
      username,
      totalCorrect,
      totalScore,
      [bestField]: bestScoreMode,
      updatedAt: Date.now()
    });

    // ✅ Leaderboard bonnes réponses (global)
    await kv.zadd("skesia:leaderboard:correct_total", { member: username, score: totalCorrect });

    // ✅ Leaderboard score (par mode = meilleur score)
    await kv.zadd(`skesia:leaderboard:${mode}_score`, { member: username, score: bestScoreMode });

    return res.status(200).json({
      success: true,
      username,
      totalCorrect,
      totalScore,
      bestScoreMode
    });
  } catch (err) {
    console.error("submitStats error:", err?.stack || err);
    return res.status(500).json({ error: "Database error" });
  }
}
