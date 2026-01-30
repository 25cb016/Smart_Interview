// public/gemini.js
// Depends on window.CONFIG

(function () {
    const API_KEY = window.CONFIG.GEMINI_API_KEY;
    let selectedModel = null;
    let initializationPromise = null;

    async function initModel() {
        if (selectedModel) return selectedModel;

        try {
            console.log("Fetching available Gemini models...");
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`);
            const data = await response.json();

            if (!response.ok) {
                console.error("Failed to list models:", data);
                // Fallback
                return 'models/gemini-1.5-flash'; // Ensure fallback is also in 'models/...' format
            }

            const models = data.models || [];
            console.log("Available Models:", models);

            // Find prefered models in order
            const preferences = ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-1.0-pro', 'gemini-pro'];

            // Filter capability
            const capableModels = models.filter(m =>
                m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent')
            );

            // Try to match preference
            let bestMatch = null;
            for (const pref of preferences) {
                const found = capableModels.find(m => m.name.includes(pref));
                if (found) {
                    bestMatch = found;
                    break;
                }
            }

            // Default to first capable if no preference match
            if (!bestMatch && capableModels.length > 0) {
                bestMatch = capableModels[0];
            }

            if (bestMatch) {
                // name comes like "models/gemini-pro", we need just the name sometimes, 
                // but the API url usually accepts just the short name if we format it right, 
                // OR we can use the full name resource. 
                // The URL pattern is: .../models/{model}:generateContent
                // If bestMatch.name is "models/gemini-1.5-flash", we want just "gemini-1.5-flash" 
                // OR we construct url as .../{bestMatch.name}:generateContent

                // API expects: https://generativelanguage.googleapis.com/v1beta/{name}:generateContent
                // And 'name' in list is usually "models/some-model".

                selectedModel = bestMatch.name;
                console.log(`Selected Gemini Model: ${selectedModel}`);
            } else {
                console.warn("No suitable model found in list. Using fallback.");
                selectedModel = 'models/gemini-1.5-flash';
            }

        } catch (e) {
            console.error("Error initializing model:", e);
            selectedModel = 'models/gemini-1.5-flash';
        }
        return selectedModel;
    }

    initializationPromise = initModel();

    async function getApiUrl() {
        if (!selectedModel) await initializationPromise;
        // Clean up the model name just in case simpler one is needed, but "models/..." usually works in the url path
        return `https://generativelanguage.googleapis.com/v1beta/${selectedModel}:generateContent?key=${API_KEY}`;
    }

    async function generateQuestions(role, level) {
        const url = await getApiUrl();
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
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }]
                })
            });

            const data = await response.json();

            if (!response.ok) {
                console.error("Gemini API Error details:", data);
                if (response.status === 429 || (data.error && data.error.message.includes('quota'))) {
                    console.warn("Quota exceeded! Returning MOCK QUESTIONS.");
                    return getMockQuestions(role);
                }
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
            console.warn("Fallback to Mock Questions due to error.");
            return getMockQuestions(role);
        }
    }

    async function getFeedback(question, answer, role, level) {
        const url = await getApiUrl();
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
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }]
                })
            });

            const data = await response.json();
            if (!response.ok) {
                console.error("Gemini API Error details:", data);
                if (response.status === 429 || (data.error && data.error.message.includes('quota'))) {
                    console.warn("Quota exceeded! Returning MOCK FEEDBACK.");
                    return getMockFeedback();
                }
                throw new Error(data.error?.message || 'Failed to generate feedback');
            }

            const text = data.candidates[0].content.parts[0].text;
            const jsonText = text.replace(/```json/g, '').replace(/```/g, '').trim();
            return JSON.parse(jsonText);

        } catch (error) {
            console.error('Gemini Feedback Error:', error);
            console.warn("Fallback to Mock Feedback due to error.");
            return getMockFeedback();
        }
    }

    // --- Mock Data Helpers ---
    function getMockQuestions(role) {
        return [
            `What are the core principles of ${role}?`,
            `Explain a challenging problem you solved related to ${role}.`,
            `How do you handle tight deadlines in a ${role} position?`,
            `Describe your workflow when starting a new project.`,
            `What tools do you prefer using and why?`,
            `How do you stay updated with the latest trends in ${role}?`,
            `Explain a technical concept to a non-technical person.`,
            `What is your approach to debugging complex issues?`,
            `How do you prioritize tasks when everything is urgent?`,
            `Where do you see yourself in 5 years as a ${role}?`
        ];
    }

    function getMockFeedback() {
        return {
            feedback: "This is a MOCK response because the API quota was exceeded or an error occurred. Your answer was recorded.",
            strengths: ["Persistence", "Handling errors gracefully"],
            weaknesses: ["Reliance on external APIs (Mock)", "Generic response"],
            improvement: "Try again later when the API quota resets.",
            model_answer: "This is a model answer placeholder. In a real scenario, I would provide a detailed technical improvement.",
            score: 7
        };
    }

    // Expose to window
    window.GeminiService = {
        generateQuestions,
        getFeedback,
        initModel // Exposed for debugging
    };

})();
