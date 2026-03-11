export interface UserPhotos {
  front: string | null;
  left: string | null;
  right: string | null;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  images?: string[];
  isGeneratingImage?: boolean;
}

export type ApiContent = {
  role: string;
  parts: any[];
};

export interface AnalysisResult {
  message: string;
  prompts: string[];
}

export interface ChatSession {
  id: string;
  title: string;
  timestamp: number;
  photos: UserPhotos;
  analysisResult: AnalysisResult;
  messages: Message[];
  apiHistory: ApiContent[];
}

export interface SavedStyle {
  id: string;
  imageUrl: string;
  prompt: string;
  date: number;
}
