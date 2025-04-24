import { apiRequest } from "./queryClient";
import type { Express } from "express";
import axios from 'axios';
// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user

// interface GenerateAvatarResponse {
//   success: boolean;
//   avatarId?: number;
//   error?: string;
// }
// Define types for better type safety
interface DIdTalkRequest {
  source_url: string;
  script: {
    type: 'text';
    input: string;
  };
  webhook: string;
}

interface DIdTalkResponse {
  id: string;
  created_at: string;
  created_by: string;
  status: string;
  object: string;
}

type GenerateAvatarResponse = {
  success: boolean;
  talkId?: string;  // Changed from avatarId to match D-ID's response
  error?: string;
  resultUrl?:string;
};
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
},app: Express): Promise<GenerateAvatarResponse> {
  // try {
  //   const response = await apiRequest('POST', 'https://api.d-id.com/talks', avatarData);
  //   const data = await response.json();
  //   return {
  //     success: true,
  //     avatarId: data.id
  //   };
  // } catch (error) {
  //   console.error('Error generating avatar:', error);
  //   return {
  //     success: false,
  //     error: error instanceof Error ? error.message : 'Unknown error occurred'
  //   };
  // }
  const apiUrl = 'https://api.d-id.com/talks';
  const authToken = 'Basic MzltaG9uZGFAZ21haWwuY29t:JIKFwM79YcQ11abl9acYJ'; // Replace with env var in production

  // D-ID API expects this exact structure
  const requestBody: DIdTalkRequest = {
    source_url: 'https://i.ibb.co/jkJ4cx16/images.jpg',
    script: {
      type: 'text',
      input: 'Hi i am ${avatarData.name} , How can I help you today?'
    },
      webhook: "https://myhost.com/webhook"
  };

  try {
    const response = await axios.post<DIdTalkResponse>(apiUrl, requestBody, {
      headers: {
        'Authorization': authToken,
        'Content-Type': 'application/json'
      }
    });
    
    const response2 = await axios.get<any>(`${apiUrl}/${response.data.id}`, {
      headers: {
        'Authorization': authToken,
        'Content-Type': 'application/json'
      }
    });
    const videoStore = new Map<string, string>(); // talkId → resultUrl

// Webhook endpoint (called by D-ID when video is ready)
app.post('/webhook', (req, res) => {
  const { id, result_url, status } = req.body;
  
  if (status === 'done' && result_url) {
    videoStore.set(id, result_url); // Store the URL
  }
  
  res.sendStatus(200);
});

// Frontend can check this endpoint
app.get('/video-url/', (req, res) => {
  const url = videoStore.get(req.query.talkId as string);
  res.json({ url });
});
    return {
      success: true,
      talkId: response2.data.id,          // The talk ID (e.g., "tlk_VZutqS39UACpn2XGstWSb")
      resultUrl: response2.data.result_url // The video URL (key is "result_url" in the response)
    };
  } catch (error) {
    console.error('D-ID API Error:', error);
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
