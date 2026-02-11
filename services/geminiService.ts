
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Document, PodcastPart, QuizConfig } from "../types";

export const getGeminiModel = () => {
  return 'gemini-3-flash-preview';
};

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      const errorStr = JSON.stringify(error);
      const isQuotaError = 
        error?.message?.includes('429') || 
        error?.status === 'RESOURCE_EXHAUSTED' ||
        errorStr.includes('RESOURCE_EXHAUSTED') ||
        errorStr.includes('429');

      if (isQuotaError && i < maxRetries - 1) {
        const delay = Math.pow(2, i) * 1000 + Math.random() * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export const generateSummary = async (base64Data: string, fileName: string, mimeType: string) => {
  return withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          { text: `Provide a detailed Markdown summary of "${fileName}". Include headers for main sections.` },
        ],
      },
    });
    return response.text;
  });
};

export const generatePodcastScript = async (base64Data: string, fileName: string, mimeType: string): Promise<PodcastPart[]> => {
  return withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          { text: `Create a "NotebookLM-style" deep dive podcast script between Alex (inquisitive) and Sam (expert) discussing "${fileName}". 
          Structure the script into 5 distinct chapters. Every 2-3 lines of dialogue should transition to a new major headline/topic.
          Return a JSON array of objects with: 'speaker' (Alex/Sam), 'text' (dialogue), and 'headline' (only include this if it's the start of a new section).` },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              speaker: { type: Type.STRING },
              text: { type: Type.STRING },
              headline: { type: Type.STRING },
            },
            required: ["speaker", "text"],
          },
        },
      },
    });
    return JSON.parse(response.text?.trim() || "[]");
  });
};

export const generatePodcastAudio = async (script: PodcastPart[]): Promise<string> => {
  return withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const fullScriptText = script.map(p => `${p.speaker}: ${p.text}`).join('\n\n');
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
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
};

export const generateFlashcards = async (base64Data: string, mimeType: string, count: number) => {
  return withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          { text: `Create exactly ${count} interactive flashcards for active recall study. Format as JSON array of {question, answer}.` },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              answer: { type: Type.STRING },
            },
            required: ["question", "answer"],
          },
        },
      },
    });
    return JSON.parse(response.text?.trim() || "[]");
  });
};

export const generateQuiz = async (base64Data: string, mimeType: string, config: QuizConfig) => {
  return withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = config.type === 'Exam' 
      ? `Create a complex exam-style quiz with ${config.count} multi-step reasoning questions at ${config.complexity} level. Options should be distinct and challenging.`
      : `Create a general 10-minute study quiz with ${config.count} questions at ${config.complexity} level to check basic understanding.`;

    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          { text: `${prompt} Return as JSON array of {question, options, correctAnswer (index 0-3)}.` },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctAnswer: { type: Type.INTEGER },
            },
            required: ["question", "options", "correctAnswer"],
          },
        },
      },
    });
    return JSON.parse(response.text?.trim() || "[]");
  });
};

export const generateCollectiveSummary = async (docs: Document[], subjectName: string) => {
  return withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const parts = docs.map(doc => ({ inlineData: { mimeType: 'application/pdf', data: doc.base64 } }));
    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: {
        parts: [...parts, { text: `Synthesize these ${docs.length} documents for "${subjectName}". Use Markdown.` }],
      },
    });
    return response.text;
  });
};

export const generateCollectiveFlashcards = async (docs: Document[]) => {
  return withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const parts = docs.map(doc => ({ inlineData: { mimeType: 'application/pdf', data: doc.base64 } }));
    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: {
        parts: [...parts, { text: "Generate 10 collective flashcards as JSON array." }],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              answer: { type: Type.STRING },
            },
          },
        },
      },
    });
    return JSON.parse(response.text?.trim() || "[]");
  });
};

export const generateCollectiveQuiz = async (docs: Document[]) => {
  return withRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const parts = docs.map(doc => ({ inlineData: { mimeType: 'application/pdf', data: doc.base64 } }));
    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: {
        parts: [...parts, { text: "Create a 10-question comprehensive quiz across these docs as JSON array." }],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctAnswer: { type: Type.INTEGER },
            },
          },
        },
      },
    });
    return JSON.parse(response.text?.trim() || "[]");
  });
};
