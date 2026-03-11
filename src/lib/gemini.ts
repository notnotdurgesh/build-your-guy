import { GoogleGenAI, Type } from '@google/genai';

export const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const textModel = 'gemini-3-flash-preview';
export const imageModel = 'gemini-2.5-flash-image';

export { Type };
