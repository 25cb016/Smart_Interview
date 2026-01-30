// public/gemini.js
// Depends on window.CONFIG

(function () {
    const API_KEY = window.CONFIG.GEMINI_API_KEY;
    const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${API_KEY}`;

    async function generateQuestions(role, level) {
        const prompt = `You are a professional technical interviewer.
    Generate 10 interview questions for a ${role} position at ${level} level.
    Rules:
    - Questions must be realistic
    - Mix theory, practical, and scenario-based
    - Increase difficulty gradually
    - Do not include answers
    - Return only a numbered list (e.g., 1. Question text)
    - Do not add any introduction or conclusion`;

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }]
                })
            });

            const data = await response.json();

            if (!response.ok) {
                console.error("Gemini API Error details:", data);
                throw new Error(data.error?.message || 'Failed to generate questions');
            }

            const text = data.candidates[0].content.parts[0].text;

            const questions = text.split('\n')
                .map(line => line.trim())
                .filter(line => line.match(/^\d+\./))
                .map(line => line.replace(/^\d+\.\s*/, '').trim());

            return questions;

        } catch (error) {
            console.error('Gemini API Error:', error);
            throw error;
        }
    }

    async function getFeedback(question, answer, role, level) {
        const prompt = `You are an expert interview coach.

    Interview Question:
    "${question}"

    Candidate Answer:
    "${answer}"

    Job Role: ${role}
    Experience Level: ${level}

    Provide:
    1. Clear feedback
    2. Strengths
    3. Weaknesses
    4. Improvement suggestions
    5. A concise model answer
    6. Score from 1 to 10

    Tone: professional and constructive.
    Output format: JSON with keys: feedback, strengths, weaknesses, improvement, model_answer, score.
    Ensure the JSON is valid and do not wrap it in markdown code blocks.`;

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }]
                })
            });

            const data = await response.json();
            if (!response.ok) {
                console.error("Gemini API Error details:", data);
                throw new Error(data.error?.message || 'Failed to generate feedback');
            }

            const text = data.candidates[0].content.parts[0].text;
            const jsonText = text.replace(/```json/g, '').replace(/```/g, '').trim();
            return JSON.parse(jsonText);

        } catch (error) {
            console.error('Gemini Feedback Error:', error);
            throw error;
        }
    }

    // Expose to window
    window.GeminiService = {
        generateQuestions,
        getFeedback
    };

})();
