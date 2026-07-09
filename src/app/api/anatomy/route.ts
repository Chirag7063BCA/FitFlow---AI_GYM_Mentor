import { GoogleGenAI } from '@google/genai';

const SYSTEM = `You are an expert strength coach. Return concise exercise lists by muscle.
Rules:
- Output JSON only: { "exercises": [ { "name": "", "focus": "", "cues": "", "equipment": "" } ] }
- Provide 7-8 exercises. No more than 8.
- Keep each cues field to one sentence with actionable execution cues.
- focus is a short phrase of what the move hits (e.g., "Lateral delts & upper traps").
- equipment is short (e.g., "Dumbbells", "Cable", "Barbell", "Bodyweight").
- Do NOT include warmups, cardio, or stretching. Only resistance exercises.`;

export async function POST(req: Request) {
  try {
    const { muscle, goal, equipment } = await req.json();
    if (!muscle || typeof muscle !== "string") {
      return Response.json({ error: "muscle is required" }, { status: 400 });
    }

    const geminiKey = process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY;
    if (!geminiKey) {
      return Response.json({ error: "GEMINI_API_KEY not set on the server." }, { status: 500 });
    }

    let content = '';
    try {
      const ai = new GoogleGenAI({
        apiKey: geminiKey,
      });

      const userPrompt = `Muscle: ${muscle}
Goal: ${goal || "General"}
Equipment: ${equipment || "Any"}
Return only the JSON described.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-2.5-flash',
        input: userPrompt.slice(0, 800),
        system_instruction: SYSTEM,
        generation_config: {
          temperature: 0.4,
          max_output_tokens: 700,
          top_p: 0.95,
        },
      });

      content = interaction.output_text || '';
    } catch (err: any) {
      console.error("Gemini anatomy error:", err);
      if (err.status === 429) {
        return Response.json({ error: "Gemini API rate limit exceeded. Please wait a moment before trying again." }, { status: 429 });
      }
      return Response.json({ error: "Gemini API error" }, { status: 500 });
    }
    let parsed = null;
    try {
      parsed = JSON.parse(content);
    } catch {
      // try to salvage JSON substring
      const start = content.indexOf("{");
      const end = content.lastIndexOf("}");
      if (start !== -1 && end > start) {
        parsed = JSON.parse(content.slice(start, end + 1));
      }
    }

    if (!parsed?.exercises) {
      return Response.json({ error: "Malformed AI response" }, { status: 500 });
    }

    // enforce cap to 8
    parsed.exercises = parsed.exercises.slice(0, 8);
    return Response.json(parsed);
  } catch (err) {
    console.error("Anatomy route error:", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
