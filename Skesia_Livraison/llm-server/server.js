import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";

/**
 * Serveur Backend pour SKESIA
 * Gère l'interaction avec l'API Google Gemini pour générer des questions mathématiques.
 * Fournit une API REST simple pour le client Phaser.
 */

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3001;
const KEY = process.env.GEMINI_API_KEY;

if (!KEY) {
  console.error("❌ GEMINI_API_KEY manquante dans llm-server/.env");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(KEY);
const model = genAI.getGenerativeModel({ model: "gemini-flash-lite-latest" });

function safeJsonParse(str) {
  try { return JSON.parse(str); } catch { return null; }
}

app.get("/health", (_, res) => res.json({ ok: true }));
app.get("/debug-gemini", async (req, res) => {
  try {
    const result = await model.generateContent("Dis juste: OK");
    res.json({ text: result.response.text() });
  } catch (e) {
    console.error("🔥 Erreur de débogage Gemini :", e?.message || e);
    res.status(500).json({ error: String(e?.message || e) });
  }
});

app.post("/questions", async (req, res) => {
  try {
    const count = Math.max(1, Math.min(20, Number(req.body?.count || 10)));
    const difficulty = Math.max(1, Math.min(5, Number(req.body?.difficulty || 1)));
    const mode = String(req.body?.mode || "global");
    const category = String(req.body?.category || "mix");
    const prompt = `const prompt = 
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
Exemples acceptés:
- " calcul mental : 7 × 8 = ?"
- " Trou mystère : 3 + __ = 11"
- " Complète la suite : 2, 4, 8, 16, ?"
- " Quel est le plus grand ? 17 ou 23"

Types autorisés:
1) arith:
   - additions/soustractions/multiplications
   - division exacte seulement si difficulty >= 3 (résultat entier)
2) sequence:
   - "Complète la suite : a, b, c, d, ?"
3) fill:
   - "Trou à compléter : 3 + __ = 11" (answer=valeur manquante)
4) compare:
   - "Quel est le plus grand ? A ou B" (answer = max)
   - ou "Le plus petit ? A ou B" (answer = min)
   - A et B entiers.

Règles par difficulté:
- 1: + / - simples, suites +2/+3, trous simples, compare <= 20
- 2: + - ×, suites ×2 ou +5, trous avec ×, compare <= 50
- 3: inclure ÷ exact (entier), suites alternées simples, trous avec 2 opérations, compare <= 100
- 4: expressions courtes (ex: 3 × (4 + 2)), suites +3 puis +5, compare <= 200
- 5: mini équations (ex: "x + 7 = 20, x = ?"), suites mixtes, trous plus durs

Qualité des wrongChoices (TRÈS IMPORTANT):
- Doivent sembler plausibles: erreurs fréquentes (ex: inversion, off-by-one, oubli de priorité, confusion ×/+, mauvaise étape de suite).
- Pas juste answer±1 tout le temps. Varie.

RÈGLE ABSOLUE (OBLIGATOIRE):
- Si category = "arith" → NE GÉNÈRE QUE des questions de type arith
- Si category = "sequence" → NE GÉNÈRE QUE des questions de type sequence
- Si category = "fill" → NE GÉNÈRE QUE des questions de type fill
- Si category = "compare" → NE GÉNÈRE QUE des questions de type compare
- Si category = "mix" → mélange équilibré des types
Toute question hors catégorie est INTERDITE.

Renvoie uniquement un JSON valide.
`;



    const result = await model.generateContent(prompt);
    const raw = result.response.text().trim();

    // Certains modèles mettent ```json ... ```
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


    res.json({ questions });
  } catch (e) {
    console.error("🔥 Erreur /questions :", e?.message || e);
    console.error(e);

    res.status(500).json({ error: "llm_failed" });
  }
});

app.listen(PORT, () => {
  console.log(`🤖 Serveur de questions Gemini démarré sur http://localhost:${PORT}`);
});
