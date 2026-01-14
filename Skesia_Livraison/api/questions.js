import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = process.env.GEMINI_API_KEY || 'AIzaSyAwlGqXz6NFwBswIwJmrTnEylFlcu19xFE';
const genAI = new GoogleGenerativeAI(API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-flash-lite-latest" });

function safeJsonParse(str) {
    try { return JSON.parse(str); } catch { return null; }
}

export default async function handler(req, res) {
    // Configurer les headers CORS
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader(
        'Access-Control-Allow-Headers',
        'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
    );

    // Gérer la requête OPTIONS (preflight)
    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        const count = Math.max(1, Math.min(20, Number(req.body?.count || 10)));
        const difficulty = Math.max(1, Math.min(5, Number(req.body?.difficulty || 1)));
        const category = String(req.body?.category || "mix");

        const prompt = `
Tu génères des questions de maths pour un jeu vidéo familial (enfants + parents).
Réponds STRICTEMENT en JSON valide, sans texte autour. Langue: FR.

Format EXACT:
{
  "questions": [
    { "text": "...", "answer": 0, "wrongChoices": [0,0,0], "difficulty": 1, "type": "arith|sequence|fill|compare" }
  ]
}

Contraintes:
- count=${count}
- difficulty=${difficulty} (1 à 5)
- category="${category}" (arith|sequence|fill|compare|mix)
- answer doit être un nombre entier (pas de texte).
- wrongChoices: 3 entiers distincts et != answer.
- Évite les nombres trop grands (|answer| <= 200).
- Chaque question doit être différente (structure ET nombres).
- Style lisible: 1 phrase max, pas de jargon, pas de fractions/decimaux, pas de Vrai/Faux.
- Utilise des symboles simples: + - × ÷ (pas de **, pas de parenthèses trop longues).

Habillage ludique (OBLIGATOIRE mais court):
- Commence chaque text par un mini-contexte en 2-4 mots + emoji (ex: "🧙 Petit sort :", "🏹 Flèche rapide :", "🧩 Trou mystère :", "🚀 Mission :")
- Puis la question math.

Renvoie uniquement un JSON valide.
`;

        const result = await model.generateContent(prompt);
        const raw = result.response.text().trim();

        const clean = raw.replace(/```json/g, "").replace(/```/g, "").trim();
        const parsed = safeJsonParse(clean);

        if (!parsed?.questions || !Array.isArray(parsed.questions)) {
            return res.status(500).json({ error: "bad_llm_json", raw: clean });
        }

        const questions = parsed.questions
            .filter(q => q?.text && Number.isFinite(q.answer) && Array.isArray(q.wrongChoices))
            .slice(0, count)
            .map(q => ({
                text: String(q.text).trim(),
                answer: Math.trunc(q.answer),
                wrongChoices: q.wrongChoices.map((n) => Math.trunc(n)).slice(0, 3),
                difficulty: Math.max(1, Math.min(5, Math.trunc(q.difficulty || difficulty)))
            }));

        if (questions.length === 0) return res.status(200).json({ questions: [] });

        res.status(200).json({ questions });
    } catch (e) {
        console.error("🔥 Erreur Vercel Function :", e?.message || e);
        res.status(500).json({ error: "llm_failed" });
    }
}
