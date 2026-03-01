import { Document, PodcastPart, QuizConfig } from "../types";

const DEEPSEEK_API_URL = "https://api.deepseek.com/v1/chat/completions";

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
    let lastError: any;
    for (let i = 0; i < maxRetries; i++) {
        try {
            return await fn();
        } catch (error: any) {
            lastError = error;
            const errorStr = JSON.stringify(error);
            const isRetryable =
                errorStr.includes('429') ||
                errorStr.includes('503') ||
                errorStr.includes('502') ||
                error?.status === 429 ||
                error?.status === 503;

            if (isRetryable && i < maxRetries - 1) {
                const delay = Math.pow(2, i) * 2000 + Math.random() * 1000;
                console.warn(`[DeepSeekService] Retryable error hit, retrying in ${Math.round(delay)}ms...`);
                await new Promise(resolve => setTimeout(resolve, delay));
                continue;
            }
            throw error;
        }
    }
    throw lastError;
}

const callDeepSeek = async (messages: any[], responseFormat?: any) => {
    const apiKey = import.meta.env.VITE_DEEPSEEK_API_KEY;
    if (!apiKey) throw new Error("DeepSeek API Key is missing.");

    const response = await fetch(DEEPSEEK_API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: "deepseek-chat",
            messages,
            response_format: responseFormat,
            temperature: 0.7
        })
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw { status: response.status, message: errorData.error?.message || response.statusText };
    }

    const data = await response.json();
    return data.choices[0].message.content;
};

export const generateSummary = async (text: string, fileName: string) => {
    return withRetry(async () => {
        const content = await callDeepSeek([
            { role: "system", content: "You are a helpful study assistant that creates detailed Markdown summaries of educational content." },
            { role: "user", content: `Provide a detailed Markdown summary of the following document: "${fileName}"\n\nContent:\n${text.substring(0, 30000)}` }
        ]);
        return content;
    });
};

export const generateFlashcards = async (text: string, count: number) => {
    return withRetry(async () => {
        const content = await callDeepSeek([
            { role: "system", content: "You are a study assistant that generates interactive flashcards. Return only a JSON array of {question, answer} objects." },
            { role: "user", content: `Create exactly ${count} interactive flashcards for active recall study based on this content:\n\n${text.substring(0, 20000)}` }
        ], { type: "json_object" });

        // DeepSeek might return the array directly or wrapped in a json object depending on prompt
        const parsed = JSON.parse(content);
        return Array.isArray(parsed) ? parsed : (parsed.flashcards || parsed.cards || []);
    });
};

export const generateQuiz = async (text: string, config: QuizConfig) => {
    return withRetry(async () => {
        const prompt = config.type === 'Exam'
            ? `Create a complex exam-style quiz with ${config.count} multi-step reasoning questions at ${config.complexity} level. Options should be distinct and challenging.`
            : `Create a general 10-minute study quiz with ${config.count} questions at ${config.complexity} level to check basic understanding.`;

        const content = await callDeepSeek([
            { role: "system", content: "You are an educator creating quizzes. Return only a JSON array of {question, options, correctAnswer (index 0-3)} objects." },
            { role: "user", content: `${prompt} Based on this content:\n\n${text.substring(0, 20000)}` }
        ], { type: "json_object" });

        const parsed = JSON.parse(content);
        return Array.isArray(parsed) ? parsed : (parsed.questions || parsed.quiz || []);
    });
};

export const generateCollectiveSummary = async (texts: string[], subjectName: string) => {
    return withRetry(async () => {
        const combinedContent = texts.map((t, i) => `Doc ${i + 1}:\n${t.substring(0, 5000)}`).join('\n\n');
        const content = await callDeepSeek([
            { role: "system", content: "You are a helpful study assistant synthesizing multiple documents." },
            { role: "user", content: `Synthesize these documents for "${subjectName}". Use Markdown.\n\n${combinedContent}` }
        ]);
        return content;
    });
};

export const generateCollectiveFlashcards = async (texts: string[]) => {
    return withRetry(async () => {
        const combinedContent = texts.map((t, i) => `Doc ${i + 1}:\n${t.substring(0, 4000)}`).join('\n\n');
        const content = await callDeepSeek([
            { role: "system", content: "You are a study assistant that generates interactive flashcards. Return only a JSON array of {question, answer} objects." },
            { role: "user", content: `Generate 10 collective flashcards across these documents:\n\n${combinedContent}` }
        ], { type: "json_object" });

        const parsed = JSON.parse(content);
        return Array.isArray(parsed) ? parsed : (parsed.flashcards || parsed.cards || []);
    });
};

export const generateCollectiveQuiz = async (texts: string[]) => {
    return withRetry(async () => {
        const combinedContent = texts.map((t, i) => `Doc ${i + 1}:\n${t.substring(0, 4000)}`).join('\n\n');
        const content = await callDeepSeek([
            { role: "system", content: "You are an educator creating quizzes. Return only a JSON array of {question, options, correctAnswer (index 0-3)} objects." },
            { role: "user", content: `Create a 10-question comprehensive quiz across these documents as JSON array:\n\n${combinedContent}` }
        ], { type: "json_object" });

        const parsed = JSON.parse(content);
        return Array.isArray(parsed) ? parsed : (parsed.questions || parsed.quiz || []);
    });
};
