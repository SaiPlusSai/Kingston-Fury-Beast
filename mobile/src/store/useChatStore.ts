import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';
import { chatMascots, type MascotId } from '../components/chatMascots';

export type ChatMessage = {
  id: string;
  text: string;
  sender: 'user' | 'bot' | 'system';
  mascot?: MascotId;
};
const initialReplies = [
  'Reportar incidente',
  'Mis reportes',
  'Números de emergencia',
  'Ayuda',
];
const defaultMascot: MascotId = 'kuntur';

function welcome(mascot: MascotId, id = 'welcome'): ChatMessage {
  return { id, sender: 'bot', mascot, text: chatMascots[mascot].greeting };
}

type ChatState = {
  messages: ChatMessage[];
  mascot: MascotId;
  replies: string[];
  selectMascot: (mascot: MascotId) => void;
  append: (
    text: string,
    sender: ChatMessage['sender'],
    replies?: string[]
  ) => void;
  reset: () => void;
};

export const useChatStore = create<ChatState>((set) => ({
  mascot: defaultMascot,
  messages: [welcome(defaultMascot)],
  replies: initialReplies,
  selectMascot: (mascot) =>
    set((state) => {
      if (mascot === state.mascot) return state;
      return {
        mascot,
        messages:
          state.messages.length === 1
            ? [welcome(mascot)]
            : [welcome(mascot, randomUUID()), ...state.messages],
      };
    }),
  append: (text, sender, replies) =>
    set((state) => ({
      messages: [
        {
          id: randomUUID(),
          text,
          sender,
          mascot: sender === 'bot' ? state.mascot : undefined,
        },
        ...state.messages,
      ],
      replies: replies ?? (sender === 'user' ? [] : state.replies),
    })),
  reset: () =>
    set({
      mascot: defaultMascot,
      messages: [welcome(defaultMascot)],
      replies: initialReplies,
    }),
}));
