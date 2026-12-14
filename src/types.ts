export type Role = 'user' | 'assistant' | 'system';

export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  timestamp: string;
  threatLevel?: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  category?: string;
  audioUrl?: string;
  isAudioLoading?: boolean;
}

export type ActiveModule = 'chat' | 'terminal' | 'live' | 'scanner' | 'crypto' | 'matrix';

export type LanguageMode = 'auto' | 'en' | 'bn';

export interface AudioVisualizerState {
  isActive: boolean;
  isSpeaking: boolean;
  isListening: boolean;
  volume: number;
}
