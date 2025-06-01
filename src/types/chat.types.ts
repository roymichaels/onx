export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  timestamp: number;
}

interface Chat {
  id: string;
  participants: Record<string, boolean>;
  lastMessageText?: string;
  lastMessageTime?: number;
  unreadCount: number;
  isSavedMessages?: boolean; // Add this field
}

export interface User {
  id: string; // Gun public-key
  username: string;
  isAdmin: boolean;
}

export interface PinnedChat {
  chatId: string;
  label: string;
  img?: string;
  pub?: string;
  onClick: (chatId: string) => void;
  selected?: boolean;
  isSavedMessages: boolean; // Make this required
}
