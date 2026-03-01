import { GoogleGenAI, Modality } from "@google/genai";
import { PodcastPart } from "../types";

export const getGeminiModel = () => {
  return 'gemini-2.0-flash';
};

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      const errorStr = JSON.stringify(error);
      const isRetryable =
        error?.message?.includes('429') ||
        error?.message?.includes('503') ||
        error?.status === 'RESOURCE_EXHAUSTED' ||
        error?.status === 'UNAVAILABLE' ||
        errorStr.includes('RESOURCE_EXHAUSTED') ||
        errorStr.includes('UNAVAILABLE') ||
        errorStr.includes('429') ||
        errorStr.includes('503');

      if (isRetryable && i < maxRetries - 1) {
        const delay = Math.pow(2, i) * 2000 + Math.random() * 1000;
        console.warn(`[GeminiService] ${error?.status || 'Error'} hit, retrying in ${Math.round(delay)}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export const generateSummary = async (base64Data: string, fileName: string, mimeType: string): Promise<string> => {
  const start = Date.now();
  console.log(`[GeminiService] Starting summary generation for: ${fileName}`);
  const result = await withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          { text: `Provide a detailed Markdown summary of the following document: "${fileName}". Focus on key concepts and actionable insights.` },
        ],
      },
    });
    return response.text?.trim() || "No summary available.";
  });
  console.log(`[GeminiService] Summary generated in ${Date.now() - start}ms`);
  return result;
};

export const generateFlashcards = async (base64Data: string, mimeType: string, count: number): Promise<any[]> => {
  return withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          { text: `Create exactly ${count} interactive flashcards for active recall study based on this content. Return only a JSON array of {question, answer} objects.` },
        ],
      },
      config: { responseMimeType: "application/json" },
    });
    const parsed = JSON.parse(response.text?.trim() || "[]");
    return Array.isArray(parsed) ? parsed : (parsed.flashcards || parsed.cards || []);
  });
};

export const generateQuiz = async (base64Data: string, mimeType: string, config: { count: number, complexity: string, type: string }): Promise<any[]> => {
  return withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
    const prompt = config.type === 'Exam'
      ? `Create a complex exam-style quiz with ${config.count} multi-step reasoning questions at ${config.complexity} level. Options should be distinct and challenging.`
      : `Create a general 10-minute study quiz with ${config.count} questions at ${config.complexity} level to check basic understanding.`;

    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          { text: `${prompt} Return only a JSON array of {question, options, correctAnswer (index 0-3)} objects.` },
        ],
      },
      config: { responseMimeType: "application/json" },
    });
    const parsed = JSON.parse(response.text?.trim() || "[]");
    return Array.isArray(parsed) ? parsed : (parsed.questions || parsed.quiz || []);
  });
};

export const generateCollectiveSummary = async (docs: { base64: string, mimeType: string, name: string }[], subjectName: string): Promise<string> => {
  return withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
    const parts = docs.map(doc => ({ inlineData: { mimeType: doc.mimeType, data: doc.base64 } }));
    parts.push({ text: `Synthesize these documents for "${subjectName}". Focus on themes that connect them. Use Markdown.` } as any);

    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: { parts },
    });
    return response.text?.trim() || "No summary available.";
  });
};

export const generateCollectiveFlashcards = async (docs: { base64: string, mimeType: string, name: string }[], subjectName: string, count: number): Promise<any[]> => {
  return withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
    const parts = docs.map(doc => ({ inlineData: { mimeType: doc.mimeType, data: doc.base64 } }));
    parts.push({ text: `Create ${count} high-level flashcards that connect concepts across all these documents for "${subjectName}". Return only a JSON array of {question, answer} objects.` } as any);

    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: { parts },
      config: { responseMimeType: "application/json" }
    });
    const parsed = JSON.parse(response.text?.trim() || "[]");
    return Array.isArray(parsed) ? parsed : (parsed.flashcards || parsed.cards || []);
  });
};

export const generateCollectiveQuiz = async (docs: { base64: string, mimeType: string, name: string }[], subjectName: string, count: number): Promise<any[]> => {
  return withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
    const parts = docs.map(doc => ({ inlineData: { mimeType: doc.mimeType, data: doc.base64 } }));
    parts.push({ text: `Create a comprehensive ${count}-question quiz covering major themes in "${subjectName}" based on all these documents. Return only a JSON array of {question, options, correctAnswer (index 0-3)} objects.` } as any);

    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: { parts },
      config: { responseMimeType: "application/json" }
    });
    const parsed = JSON.parse(response.text?.trim() || "[]");
    return Array.isArray(parsed) ? parsed : (parsed.questions || parsed.quiz || []);
  });
};

export const generatePodcastScript = async (base64Data: string, fileName: string, mimeType: string): Promise<PodcastPart[]> => {
  const start = Date.now();
  console.log(`[GeminiService] Starting podcast script generation for: ${fileName}`);
  const result = await withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          {
            text: `Create a "NotebookLM-style" deep dive podcast script between Alex (inquisitive) and Sam (expert) discussing "${fileName}". 
          Structure the script into 3 distinct, high-impact chapters. Every 3-4 lines of dialogue should transition to a new major headline/topic.
          Keep it concise but deeply informative.
          Return a JSON array of objects with: 'speaker' (Alex/Sam), 'text' (dialogue), and 'headline' (only include this if it's the start of a new section).` },
        ],
      },
      config: {
        responseMimeType: "application/json",
      },
    });
    return JSON.parse(response.text?.trim() || "[]");
  });
  console.log(`[GeminiService] Podcast script generated in ${Date.now() - start}ms`);
  return result;
};

export const generatePodcastAudio = async (script: PodcastPart[]): Promise<string> => {
  const start = Date.now();
  console.log(`[GeminiService] Starting audio synthesis for ${script.length} parts...`);
  const result = await withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });
    const fullScriptText = script.map(p => `${p.speaker}: ${p.text}`).join('\n\n');
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: [{ parts: [{ text: `High-fidelity human discussion. TTS the following:\n\n${fullScriptText}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: [
              { speaker: 'Alex', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } },
              { speaker: 'Sam', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } }
            ]
          }
        }
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || "";
  });
  console.log(`[GeminiService] Audio synthesized in ${Date.now() - start}ms`);
  return result;
};
