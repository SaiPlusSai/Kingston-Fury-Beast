import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';

export type ChatMessage = {
  id: string;
  text: string;
  sender: 'user' | 'bot' | 'system';
};
const initialReplies = ['Reportar incidente', 'Mis reportes', 'Ayuda'];
const welcome: ChatMessage = {
  id: 'welcome',
  sender: 'bot',
  text: 'Hola, soy HALO. Puedo ayudarte a reportar un incidente o consultar un reporte.',
};

type ChatState = {
  messages: ChatMessage[];
  replies: string[];
  append: (
    text: string,
    sender: ChatMessage['sender'],
    replies?: string[]
  ) => void;
  reset: () => void;
};

export const useChatStore = create<ChatState>((set) => ({
  messages: [welcome],
  replies: initialReplies,
  append: (text, sender, replies) =>
    set((state) => ({
      messages: [{ id: randomUUID(), text, sender }, ...state.messages],
      replies: replies ?? state.replies,
    })),
  reset: () => set({ messages: [welcome], replies: initialReplies }),
}));
