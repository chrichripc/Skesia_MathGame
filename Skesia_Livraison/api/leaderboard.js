import { kv } from "@vercel/kv";

export default async function handler(req, res) {
  // CORS
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,POST");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  if (req.method === "OPTIONS") return res.status(200).end();

  // ✅ GET: lire un leaderboard
  if (req.method === "GET") {
    res.setHeader("X-Leaderboard-Version", "v2-2026-01-14");
    if (req.query?.ping === "1") {
  return res.status(200).json({ ok: true, version: "v2-2026-01-14" });
}

    try {
      // Support 1: /api/leaderboard?game=quiz_score
      // Support 2: /api/leaderboard?board=score&mode=quiz  OU  board=correct
      const { game, board, mode } = req.query;

      let key = null;

      if (game) {
        // ex: quiz_score, correct_total
        key = `skesia:leaderboard:${game}`;
      } else if (board === "correct") {
        key = "skesia:leaderboard:correct_total";
      } else if (board === "score" && mode) {
        key = `skesia:leaderboard:${mode}_score`;
      } else {
        return res.status(400).json({
          error: "Missing params",
          hint: "Use ?game=quiz_score OR ?board=correct OR ?board=score&mode=quiz"
        });
      }

      const raw = await kv.zrange(key, 0, 9, { rev: true, withScores: true });

      // ✅ support des 2 formats possibles
      let formatted = [];

      // Format A: ["Chris", 1200, "yoplait", 5]
      if (Array.isArray(raw) && (typeof raw[0] === "string" || typeof raw[0] === "number")) {
        for (let i = 0; i < raw.length; i += 2) {
          formatted.push({
            username: String(raw[i]),
            score: Number(raw[i + 1])
          });
        }
      }
      // Format B: [{ member:"Chris", score:1200 }, ...]
      else if (Array.isArray(raw) && raw[0]?.member) {
        formatted = raw.map((x) => ({
          username: String(x.member),
          score: Number(x.score)
        }));
      }

      return res.status(200).json(formatted);
    } catch (err) {
      console.error("leaderboard GET error:", err?.stack || err);
      return res.status(500).json({ error: "Database error" });
    }
  }

  // ✅ POST: soumettre un score
  if (req.method === "POST") {
    try {
      const { game, username, score, mode } = req.body;

      if (!username || score === undefined) {
        return res.status(400).json({
          error: "Missing required fields",
          hint: "Provide username and score"
        });
      }

      // Support deux formats:
      // Format 1: ?game=quiz_score (ancien format GameDataManager)
      // Format 2: ?mode=quiz (nouveau format LeaderboardService)
      let key = null;

      if (game) {
        // ex: quiz_score, correct_total
        key = `skesia:leaderboard:${game}`;
      } else if (mode) {
        // ex: mode=quiz → skesia:leaderboard:quiz_score
        key = `skesia:leaderboard:${mode}_score`;
      } else {
        return res.status(400).json({
          error: "Missing params",
          hint: "Provide game parameter (e.g., quiz_score) or mode parameter (e.g., quiz)"
        });
      }

      // Vérifier que le score est un nombre valide
      const numScore = Number(score);
      if (!Number.isFinite(numScore)) {
        return res.status(400).json({ error: "Score must be a valid number" });
      }

      // Écrire dans Redis avec ZADD (sorted set) - ne garde que le score le plus élevé
      await kv.zadd(key, { score: numScore, member: username });

      return res.status(200).json({
        ok: true,
        message: `Score ${numScore} submitted for ${username} to ${key}`,
        username,
        score: numScore,
        key
      });
    } catch (err) {
      console.error("leaderboard POST error:", err?.stack || err);
      return res.status(500).json({ error: "Database error" });
    }
  }

  // Autres méthodes non supportées
  return res.status(405).json({ error: "Method Not Allowed" });
}
