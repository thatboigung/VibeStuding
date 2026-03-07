
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { Document, PodcastPart, QuizConfig } from "../types";

export const getEngineModel = () => {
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
      const isRetryableError =
        error?.message?.includes('429') ||
        error?.message?.includes('503') ||
        error?.status === 'RESOURCE_EXHAUSTED' ||
        errorStr.includes('RESOURCE_EXHAUSTED') ||
        errorStr.includes('503') ||
        errorStr.includes('429');

      if (isRetryableError && i < maxRetries - 1) {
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
    const engine = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await engine.models.generateContent({
      model: getEngineModel(),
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
    const engine = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await engine.models.generateContent({
      model: getEngineModel(),
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          {
            text: `Create a "NotebookLM-style" deep dive podcast script between Alex (inquisitive) and Sam (expert) discussing "${fileName}". 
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
    const engine = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const fullScriptText = script.map(p => `${p.speaker}: ${p.text}`).join('\n\n');
    const response = await engine.models.generateContent({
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
    const engine = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await engine.models.generateContent({
      model: getEngineModel(),
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          {
            text: `Create exactly ${count} educational "tutorial" cards for this document. 
          Each card should focus on a core concept and provide a deep, clear explanation followed by a key takeaway.
          Format as JSON array of {question: (The Concept Name), answer: (Detailed pedagogical explanation + 1-sentence TL;DR)}.` },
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
    const engine = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = config.type === 'Exam'
      ? `Create a complex exam-style quiz with ${config.count} multi-step reasoning questions at ${config.complexity} level. Options should be distinct and challenging.`
      : `Create a general 10-minute study quiz with ${config.count} questions at ${config.complexity} level to check basic understanding.`;

    const response = await engine.models.generateContent({
      model: getEngineModel(),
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

export const generateCollectiveSummary = async (docs: Pick<Document, 'base64' | 'name' | 'mimeType'>[], subjectName: string) => {
  return withRetry(async () => {
    const engine = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const parts = docs.map(doc => ({ inlineData: { mimeType: doc.mimeType || 'application/pdf', data: doc.base64 } }));
    const response = await engine.models.generateContent({
      model: getEngineModel(),
      contents: {
        parts: [...parts, { text: `Synthesize these ${docs.length} documents for "${subjectName}". Use Markdown.` }],
      },
    });
    return response.text;
  });
};

export const generateCollectiveFlashcards = async (docs: Pick<Document, 'base64' | 'name' | 'mimeType'>[], subjectName: string, count: number) => {
  return withRetry(async () => {
    const engine = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const parts = docs.map(doc => ({ inlineData: { mimeType: doc.mimeType || 'application/pdf', data: doc.base64 } }));
    const response = await engine.models.generateContent({
      model: getEngineModel(),
      contents: {
        parts: [...parts, {
          text: `Generate exactly ${count} deep-dive tutorial cards for the subject "${subjectName}" synthesizing these documents. 
        Each card should explain a unifying theme or complex relationship across the sources for deep understanding.
        Format as JSON array of {question: (Theme/Relationship Name), answer: (Comprehensive educational explanation)}.` }],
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

export const generateCollectiveQuiz = async (docs: Pick<Document, 'base64' | 'name' | 'mimeType'>[], subjectName: string, count: number) => {
  return withRetry(async () => {
    const engine = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const parts = docs.map(doc => ({ inlineData: { mimeType: doc.mimeType || 'application/pdf', data: doc.base64 } }));
    const response = await engine.models.generateContent({
      model: getEngineModel(),
      contents: {
        parts: [...parts, { text: `Create a ${count}-question comprehensive quiz across these documents for the subject "${subjectName}". Return as JSON array of {question, options, correctAnswer (index 0-3)}.` }],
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
export const generateDeepSummary = async (base64Data: string, fileName: string, mimeType: string) => {
  return withRetry(async () => {
    const engine = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await engine.models.generateContent({
      model: getEngineModel(),
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          {
            text: `Provide a 'Deep Summary' of "${fileName}". 
          Unlike a standard summary, this should be a highly detailed, explanatory guide. 
          Break down the document into its most critical components and explain each one deeply, 
          using multiple bullet points and clear, pedagogical language. 
          The goal is for the reader to gain a comprehensive and deep understanding of the material.
          Use Markdown for structure (headers, bolding, lists).` },
        ],
      },
    });
    return response.text;
  });
};

export const generateAssignmentSolution = async (base64Data: string, fileName: string, mimeType: string) => {
  return withRetry(async () => {
    const engine = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await engine.models.generateContent({
      model: getEngineModel(),
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          {
            text: `Analyze this document as an "Assignment" and provide a comprehensive solution.
          1. Identify all questions, tasks, or requirements within the document.
          2. For each identified item, provide a detailed, accurate, and step-by-step solution.
          3. Conduct internal research and reasoning based on the document's context to ensure the answers are pedagogically sound and deeply explained.
          4. Format the output with clear Markdown structure: headings for each question/task, bold key terms, and use lists for steps or points.
          The goal is to provide a complete guide that effectively "solves" the assignment while helping the student understand the 'why' behind each answer.` },
        ],
      },
    });
    return response.text;
  });
};
