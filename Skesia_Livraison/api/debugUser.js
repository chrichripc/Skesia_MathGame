import { kv } from "@vercel/kv";

export default async function handler(req, res) {
  const username = req.query.username || "Chris";
  const userKey = `skesia:user:${username}`;
  const data = await kv.hgetall(userKey);
  res.status(200).json({ userKey, data });
}
