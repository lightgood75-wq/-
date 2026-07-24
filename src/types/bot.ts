export interface InlineButton {
  id: string;
  text: string;
  type: 'url' | 'callback';
  value: string; // URL link or callback_data string
}

export interface BotCommand {
  id: string;
  command: string; // e.g. "/start", "/help", "/price"
  description: string;
  responseType: 'text' | 'ai' | 'photo' | 'menu';
  responseText?: string;
  photoUrl?: string;
  buttons?: InlineButton[][]; // Row of buttons
  enabled: boolean;
}

export interface KeywordRule {
  id: string;
  keywords: string[]; // List of keywords e.g. ["سلام", "درود", "hello"]
  matchType: 'contains' | 'exact';
  responseType: 'text' | 'ai';
  responseText?: string;
  enabled: boolean;
}

export interface BotConfig {
  name: string;
  username: string;
  token: string;
  webhookUrl: string;
  aiEnabled: boolean;
  aiSystemPrompt: string;
  aiModel: string;
  welcomeMessage: string;
  defaultFallbackType: 'ai' | 'text' | 'none';
  defaultFallbackText: string;
  commands: BotCommand[];
  keywordRules: KeywordRule[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot' | 'system';
  text?: string;
  photoUrl?: string;
  buttons?: InlineButton[][];
  timestamp: string;
  status?: 'sending' | 'sent' | 'delivered';
  metadata?: {
    commandTriggered?: string;
    keywordTriggered?: string;
    matchedRule?: string;
    isAiResponse?: boolean;
    processingTimeMs?: number;
    rawPayload?: any;
  };
}

export interface Subscriber {
  chatId: number | string;
  firstName: string;
  username?: string;
  joinedAt: string;
  lastActive: string;
  messageCount: number;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warn' | 'error';
  type: 'webhook' | 'command' | 'ai' | 'telegram_api' | 'broadcast';
  message: string;
  details?: any;
}

export interface TelegramMe {
  id: number;
  is_bot: boolean;
  first_name: string;
  username: string;
  can_join_groups?: boolean;
  can_read_all_group_messages?: boolean;
  supports_inline_queries?: boolean;
}

export interface WebhookInfo {
  url: string;
  has_custom_certificate: boolean;
  pending_update_count: number;
  last_error_date?: number;
  last_error_message?: string;
  max_connections?: number;
}
