export interface ChatMessage {
  message: string;
  response: string;
  timestamp: string;
  isUser: boolean;
}

export interface ChatbotResponse {
  response: string;
  timestamp: string;
}
