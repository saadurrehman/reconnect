import { apiRequest } from "./queryClient";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user

interface GenerateAvatarResponse {
  success: boolean;
  avatarId?: number;
  error?: string;
}

export async function generateAvatar(avatarData: {
  name: string;
  photoFront: string;
  photoSide: string;
  photoAngle: string;
  voiceRecording: string;
  biography: string;
  personalityTraits: {
    humor: number;
    expressiveness: number;
    warmth: number;
  };
  memories: {
    topics: Record<string, boolean>;
    details: string;
  };
}): Promise<GenerateAvatarResponse> {
  try {
    const response = await apiRequest('POST', '/api/avatars', avatarData);
    const data = await response.json();
    return {
      success: true,
      avatarId: data.id
    };
  } catch (error) {
    console.error('Error generating avatar:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
}

interface SendMessageResponse {
  success: boolean;
  message?: {
    id: number;
    content: string;
    isUser: boolean;
    createdAt: string;
  };
  error?: string;
}

export async function sendMessage(
  avatarId: number,
  conversationId: number,
  content: string
): Promise<SendMessageResponse> {
  try {
    const response = await apiRequest('POST', `/api/conversations/${conversationId}/messages`, {
      avatarId,
      content,
      isUser: true
    });
    
    const data = await response.json();
    return {
      success: true,
      message: data
    };
  } catch (error) {
    console.error('Error sending message:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
}

interface ConversationDetails {
  id: number;
  title: string;
  avatarId: number;
  lastMessageAt: string;
  createdAt: string;
  messages: Array<{
    id: number;
    content: string;
    isUser: boolean;
    createdAt: string;
  }>;
}

export async function getConversation(conversationId: number): Promise<ConversationDetails | null> {
  try {
    const response = await apiRequest('GET', `/api/conversations/${conversationId}`);
    return await response.json();
  } catch (error) {
    console.error('Error fetching conversation:', error);
    return null;
  }
}

export async function createConversation(avatarId: number, title: string = "New Conversation"): Promise<number | null> {
  try {
    const response = await apiRequest('POST', '/api/conversations', {
      avatarId,
      title
    });
    
    const data = await response.json();
    return data.id;
  } catch (error) {
    console.error('Error creating conversation:', error);
    return null;
  }
}
