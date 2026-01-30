// public/supabase.js
// REPLACED WITH LOCAL STORAGE IMPLEMENTATION FOR NO-AUTH MODE
// This allows the app to run without Supabase Authentication or Database credentials.

(function () {
    console.log("Running in NO-AUTH / LOCALSTORAGE mode.");

    // Mock User
    const MOCK_USER = {
        id: 'guest_user_123',
        email: 'guest@example.com',
        aud: 'authenticated',
        role: 'authenticated'
    };

    // Helper to simulate async delay
    const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    // Local Storage Keys
    const KEY_INTERVIEWS = 'si_interviews';
    const KEY_QUESTIONS = 'si_questions';
    const KEY_ANSWERS = 'si_answers';

    // Auth Functions (Mocked)
    async function signUp(email, password) {
        await delay(500);
        return { data: { user: MOCK_USER }, error: null };
    }

    async function signIn(email, password) {
        await delay(500);
        return { data: { user: MOCK_USER }, error: null };
    }

    async function signOut() {
        return { error: null };
    }

    async function getUser() {
        return MOCK_USER;
    }

    // DB Functions (LocalStorage)

    // 1. Interviews
    async function createInterview(userId, role, level) {
        await delay(300);
        const interviews = JSON.parse(localStorage.getItem(KEY_INTERVIEWS) || '[]');
        const newInterview = {
            id: crypto.randomUUID(),
            user_id: userId,
            role: role,
            experience_level: level,
            status: 'active',
            created_at: new Date().toISOString()
        };
        interviews.push(newInterview);
        localStorage.setItem(KEY_INTERVIEWS, JSON.stringify(interviews));
        return { data: newInterview, error: null };
    }

    async function fetchInterviews(userId) {
        await delay(300);
        const interviews = JSON.parse(localStorage.getItem(KEY_INTERVIEWS) || '[]');
        // Filter by user (though only guest exists) and sort
        const userInterviews = interviews
            .filter(i => i.user_id === userId)
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        return { data: userInterviews, error: null };
    }

    async function getInterview(interviewId) {
        await delay(100);
        const interviews = JSON.parse(localStorage.getItem(KEY_INTERVIEWS) || '[]');
        const interview = interviews.find(i => i.id === interviewId);
        if (!interview) return { data: null, error: { message: 'Not found' } };
        return { data: interview, error: null };
    }

    async function updateInterviewStatus(interviewId, status) {
        await delay(100);
        const interviews = JSON.parse(localStorage.getItem(KEY_INTERVIEWS) || '[]');
        const index = interviews.findIndex(i => i.id === interviewId);
        if (index !== -1) {
            interviews[index].status = status;
            localStorage.setItem(KEY_INTERVIEWS, JSON.stringify(interviews));
            return { data: interviews[index], error: null };
        }
        return { data: null, error: { message: 'Not found' } };
    }


    // 2. Questions
    async function saveQuestions(interviewId, questionsList) {
        await delay(300);
        const allQuestions = JSON.parse(localStorage.getItem(KEY_QUESTIONS) || '[]');

        const newQuestions = questionsList.map((qText, index) => ({
            id: crypto.randomUUID(),
            interview_id: interviewId,
            question_text: qText,
            question_order: index + 1,
            created_at: new Date().toISOString()
        }));

        allQuestions.push(...newQuestions);
        localStorage.setItem(KEY_QUESTIONS, JSON.stringify(allQuestions));

        return { data: newQuestions, error: null };
    }

    async function getQuestions(interviewId) {
        await delay(100);
        const allQuestions = JSON.parse(localStorage.getItem(KEY_QUESTIONS) || '[]');
        const list = allQuestions
            .filter(q => q.interview_id === interviewId)
            .sort((a, b) => a.question_order - b.question_order);
        return { data: list, error: null };
    }


    // 3. Answers
    async function saveAnswer(questionId, userAnswer, aiFeedback, score) {
        await delay(300);
        const allAnswers = JSON.parse(localStorage.getItem(KEY_ANSWERS) || '[]');

        // Remove existing answer for this question if any (upsert logic-ish)
        const filtered = allAnswers.filter(a => a.question_id !== questionId);

        const newAnswer = {
            id: crypto.randomUUID(),
            question_id: questionId,
            user_answer: userAnswer,
            ai_feedback: typeof aiFeedback === 'object' ? JSON.stringify(aiFeedback) : aiFeedback,
            score: score,
            created_at: new Date().toISOString()
        };

        filtered.push(newAnswer);
        localStorage.setItem(KEY_ANSWERS, JSON.stringify(filtered));
        return { data: newAnswer, error: null };
    }

    async function getFullInterviewData(interviewId) {
        const { data: questions } = await getQuestions(interviewId);
        if (!questions) return { error: 'No questions' };

        const qIds = questions.map(q => q.id);
        const allAnswers = JSON.parse(localStorage.getItem(KEY_ANSWERS) || '[]');
        const answers = allAnswers.filter(a => qIds.includes(a.question_id));

        return { data: { questions, answers }, error: null };
    }


    // Expose to window
    window.SupabaseService = {
        signUp,
        signIn,
        signOut,
        getUser,
        createInterview,
        fetchInterviews,
        saveQuestions,
        getInterview,
        getQuestions,
        saveAnswer,
        getFullInterviewData,
        updateInterviewStatus
    };
})();
