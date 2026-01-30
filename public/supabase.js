// public/supabase.js
// Depends on window.CONFIG and window.supabase (from CDN)

(function () {
    if (typeof supabase === 'undefined') {
        console.error('Supabase client library not found.');
    }

    const _supabase = window.supabase.createClient(window.CONFIG.SUPABASE_URL, window.CONFIG.SUPABASE_ANON_KEY);

    // Auth Functions
    async function signUp(email, password) {
        const { data, error } = await _supabase.auth.signUp({ email, password });
        return { data, error };
    }

    async function signIn(email, password) {
        const { data, error } = await _supabase.auth.signInWithPassword({ email, password });
        return { data, error };
    }

    async function signOut() {
        const { error } = await _supabase.auth.signOut();
        return { error };
    }

    async function getUser() {
        const { data: { session } } = await _supabase.auth.getSession();
        return session?.user ?? null;
    }

    // DB Functions
    async function createInterview(userId, role, level) {
        const { data, error } = await _supabase
            .from('interviews')
            .insert([{ user_id: userId, role: role, experience_level: level, status: 'active' }])
            .select()
            .single();
        return { data, error };
    }

    async function fetchInterviews(userId) {
        const { data, error } = await _supabase
            .from('interviews')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });
        return { data, error };
    }

    async function saveQuestions(interviewId, questionsList) {
        const questionsData = questionsList.map((qText, index) => ({
            interview_id: interviewId,
            question_text: qText,
            question_order: index + 1
        }));

        const { data, error } = await _supabase
            .from('questions')
            .insert(questionsData)
            .select();

        return { data, error };
    }

    async function getInterview(interviewId) {
        const { data, error } = await _supabase
            .from('interviews')
            .select('*')
            .eq('id', interviewId)
            .single();
        return { data, error };
    }

    async function getQuestions(interviewId) {
        const { data, error } = await _supabase
            .from('questions')
            .select('*')
            .eq('interview_id', interviewId)
            .order('question_order', { ascending: true });
        return { data, error };
    }

    async function saveAnswer(questionId, userAnswer, aiFeedback, score) {
        const { data, error } = await _supabase
            .from('answers')
            .insert([{
                question_id: questionId,
                user_answer: userAnswer,
                ai_feedback: typeof aiFeedback === 'object' ? JSON.stringify(aiFeedback) : aiFeedback,
                score: score
            }]);
        return { data, error };
    }

    async function getFullInterviewData(interviewId) {
        const { data: questions } = await getQuestions(interviewId);
        if (!questions) return { error: 'No questions' };

        const qIds = questions.map(q => q.id);
        const { data: answers, error } = await _supabase
            .from('answers')
            .select('*')
            .in('question_id', qIds);

        return { data: { questions, answers }, error };
    }

    async function updateInterviewStatus(interviewId, status) {
        const { data, error } = await _supabase
            .from('interviews')
            .update({ status: status })
            .eq('id', interviewId);
        return { data, error };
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
