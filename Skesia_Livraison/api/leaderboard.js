import { kv } from '@vercel/kv';

export default async function handler(req, res) {
    // Configurer les headers CORS
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
    res.setHeader(
        'Access-Control-Allow-Headers',
        'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
    );

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    // GET: Récupérer le classement
    if (req.method === 'GET') {
        const { game } = req.query;
        if (!game) return res.status(400).json({ error: 'Game required' });

        try {
            // Récupère le Top 10 (Rev rang 0 à 9)
            // Format attendu dans Redis: ZSET skesia:leaderboard:{game}
            const leaderboard = await kv.zrange(`skesia:leaderboard:${game}`, 0, 9, {
                rev: true,
                withScores: true
            });

            // Le format retourné est [user1, score1, user2, score2...]
            // On le transforme en [{username, score}, ...]
            const formatted = [];
            for (let i = 0; i < leaderboard.length; i += 2) {
                formatted.push({
                    username: leaderboard[i],
                    score: Number(leaderboard[i + 1])
                });
            }

            return res.status(200).json(formatted);
        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: 'Database error' });
        }
    }

    // POST: Ajouter un score
    if (req.method === 'POST') {
        const { game, username, score } = req.body;

        if (!game || !username || typeof score !== 'number') {
            return res.status(400).json({ error: 'Invalid data' });
        }

        try {
            // Ajoute le score (ZADD). 
            // Note: Si l'utilisateur existe déjà, on garde son meilleur score (GT: Greater Than)
            await kv.zadd(`skesia:leaderboard:${game}`, { score, member: username }, { gt: true });
            return res.status(200).json({ success: true });
        } catch (error) {
            console.error(error);
            return res.status(500).json({ error: 'Database error' });
        }
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
}
