import apiClient from './api';

export interface ChatMessage {
  id?: number;
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

export interface AIChatResponse {
  success: boolean;
  message: string;
  source?: 'gemini-rag' | 'gemini-rag-no-match' | 'huggingface-rag' | 'huggingface-rag-no-match';
}

export const aiChatService = {
  sendMessage: async (message: string, conversationHistory: ChatMessage[] = []): Promise<string> => {
    const response = await apiClient.post<AIChatResponse>('/chat/ai', {
      message,
      history: conversationHistory.slice(-6),
    });

    if (!response.data.success || !response.data.message) {
      throw new Error(response.data.message || 'لم تصل استجابة صالحة من خدمة الذكاء الاصطناعي');
    }

    return response.data.message;
  },

  getSuggestedQuestions: (): string[] => [
    'ما هي أفضل الأماكن السياحية في دمشق؟',
    'كيف يمكنني الحجز؟',
    'ما أسعار الحجوزات؟',
    'ما ساعات العمل؟',
    'هل هناك عروض خاصة؟',
  ],
};
