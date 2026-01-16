import { kv } from "@vercel/kv";

export default async function handler(req, res) {
  const key = req.query.key || "skesia:leaderboard:quiz_score";
  const data = await kv.zrange(key, 0, 20, { rev: true, withScores: true });
  res.status(200).json({ key, data });
}
