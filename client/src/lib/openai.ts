import { apiRequest } from "./queryClient";
import type { Express } from "express";
import axios from "axios";
import { c } from "node_modules/vite/dist/node/types.d-aGj9QkWt";
import { getAnimation, getAvatar } from "./dummyResponse";
import { uploadToS3 } from "./s3";
import { relations } from "drizzle-orm";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const DUMMY_RESPONSE = true;
// dotenv.config();
// console.log(process.env); // Check if BucketName appears
// interface GenerateAvatarResponse {
//   success: boolean;
//   avatarId?: number;
//   error?: string;
// }
// Define types for better type safety
interface DIdTalkRequest {
  source_url: string;
  script: {
    type: "text";
    input: string;
  };
  webhook?: string; // Make webhook optional
}
interface DIdAnimationRequest {
  source_url: string;
  driver_url: string;
}
interface DIdTalkResponse {
  id: string;
  created_at: string;
  created_by: string;
  status: string;
  object: string;
}

interface DIdTalkStatusResponse {
  id: string;
  status: string;
  result_url?: string;
  error?: {
    kind: string;
    description: string;
  };
}

type GenerateAvatarResponse = {
  success: boolean;
  talkId?: string; // Changed from avatarId to match D-ID's response
  error?: string;
  resultUrl?: string;
  avatarId?: string; // Add this for backward compatibility
  animationId?: string; // Add this for backward compatibility
};

/**
 * Poll the D-ID API for the result_url of a talk
 * @param talkId The ID of the talk to poll for
 * @param authToken The authorization token for the D-ID API
 * @param maxAttempts Maximum number of polling attempts
 * @param interval Polling interval in milliseconds
 * @returns A promise that resolves to the result_url when available
 */
export async function pollForTalkCompletion(
  talkId: string,
  authToken: string
): Promise<any> {
  const apiUrl = "https://api.d-id.com/talks";

  try {
    const response = await axios.get<DIdTalkStatusResponse>(
      `${apiUrl}/${talkId}`,
      {
        headers: {
          Authorization: authToken,
          "Content-Type": "application/json",
        },
      }
    );

    console.log("response", response);
    if (response.data.status === "done" && response.data.result_url) {
      // Success - we have the video URL
      return response.data.result_url;
      // This return is important to exit the function
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error checking initial status:", error);
    throw error;
  }
}

export async function pollForAnimationCompletion(
  animationId: string,
  authToken: string
): Promise<any> {
  const apiUrl = "https://api.d-id.com/animations";

  try {
    const response = await axios.get<DIdTalkStatusResponse>(
      `${apiUrl}/${animationId}`,
      {
        headers: {
          Authorization: authToken,
          "Content-Type": "application/json",
        },
      }
    );

    console.log("response", response);
    if (response.data.status === "done" && response.data.result_url) {
      // Success - we have the video URL
      return response.data.result_url;
      // This return is important to exit the function
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error checking initial status:", error);
    throw error;
  }
}

export async function generateAvatarWithAnimation(avatarData: {
  name: string;
  photoFront: string;
  voiceRecording: string;
  biography: string;
  isDeceased: boolean;
  gender: string;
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
 
  if (DUMMY_RESPONSE) {
    uploadToS3("avatarimages-123455", "hello1234.jpg", avatarData.photoFront);
    return new Promise((resolve) => {
      setTimeout(() => {
        // uploadToS3("avatarimages-123455",avatarData.name,avatarData.photoFront)
        resolve({
          success: true,
          talkId: "tlk_0Id42kCk4g8YBX9IpAs3Y",
          avatarId: "tlk_0Id42kCk4g8YBX9IpAs3Y",
          animationId: "anm_1p-FxVKyuJJ8iYZB2e5M3",
          resultUrl:
            "https://d-id-talks-prod.s3.us-west-2.amazonaws.com/google-oauth2%7C107590665701445508591/tlk_0Id42kCk4g8YBX9IpAs3Y/1745670263914.mp4?AWSAccessKeyId=AKIA5CUMPJBIK65W6FGA&Expires=1745756772&Signature=SeIdBTRQusIH0Ft%2Foft3Ob%2BClj4%3D",
        });
      }, 5000);
    });
  }

  const apiUrl = "https://api.d-id.com/talks";
  const apiUrlAnimation = "https://api.d-id.com/animations";
  const authToken = "Basic MzltaG9uZGFAZ21haWwuY29t:JIKFwM79YcQ11abl9acYJ"; // Replace with env var in production

  // Use hardcoded image URL as requested
  const hardcodedImageUrl = "https://i.ibb.co/jkJ4cx16/images.jpg";
  const driverUrl = "bank://nostalgia/";

  // D-ID API expects this exact structure
  const requestBody: DIdTalkRequest = {
    source_url: hardcodedImageUrl,
    script: {
      type: "text",
      input: `Hi, I'm ${avatarData.name}. How can I help you today?`,
    },
  };
  // D-ID API expects this exact structure
  const requestBodyAnimation: DIdAnimationRequest = {
    source_url: hardcodedImageUrl,
    driver_url: driverUrl,
  };
  try {
    console.log("Sending request to D-ID API...");
    console.log("Using hardcoded image URL:", hardcodedImageUrl);

    const response = await axios.post<DIdTalkResponse>(apiUrl, requestBody, {
      headers: {
        Authorization: authToken,
        "Content-Type": "application/json",
      },
    });
    const responseAnimation = await axios.post<DIdTalkResponse>(
      apiUrlAnimation,
      requestBodyAnimation,
      {
        headers: {
          Authorization: authToken,
          "Content-Type": "application/json",
        },
      }
    );
    const talkId = response.data.id;
    const animationId = responseAnimation.data.id;
    console.log("D-ID talk created with ID:", talkId);
    console.log("D-ID animation created with ID:", animationId);
    // Now that we have the talk ID, let's check its initial status
    try {
      // Get initial status - this might already have the result URL in some cases
      const statusResponse = await getTalkStatus(talkId);
      console.log("Initial talk status:", statusResponse);

      // If we already have a result_url, return it
      if (statusResponse.result_url) {
        console.log("Video is already available:", statusResponse.result_url);
      }

      return {
        success: true,
        talkId: talkId,
        avatarId: talkId, // Added for backward compatibility
        resultUrl: statusResponse.result_url,
      };
    } catch (statusError) {
      // Still return success with talkId even if status check fails
      return {
        success: true,
        talkId: talkId,
        avatarId: talkId, // Added for backward compatibility
      };
    }
  } catch (error: any) {
    console.error("D-ID API Error:", error);
    // Log more details for better debugging
    if (axios.isAxiosError(error) && error.response) {
      console.error("D-ID API Response data:", error.response.data);
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

export async function generateAvatar(avatarData: {
  name: string;
  personName:string
  photoFront: string;
  voiceRecording: string;
  biography: string;
  relation: string;
  history: string;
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
  if (DUMMY_RESPONSE) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          talkId: "tlk_0Id42kCk4g8YBX9IpAs3Y",
          avatarId: "tlk_0Id42kCk4g8YBX9IpAs3Y",
          animationId: "anm_1p-FxVKyuJJ8iYZB2e5M3",
          resultUrl:
            "https://d-id-talks-prod.s3.us-west-2.amazonaws.com/google-oauth2%7C107590665701445508591/tlk_0Id42kCk4g8YBX9IpAs3Y/1745670263914.mp4?AWSAccessKeyId=AKIA5CUMPJBIK65W6FGA&Expires=1745756772&Signature=SeIdBTRQusIH0Ft%2Foft3Ob%2BClj4%3D",
        });
      }, 5000);
    });
  }

  const apiUrl = "https://api.d-id.com/talks";
  const authToken = "Basic MzltaG9uZGFAZ21haWwuY29t:JIKFwM79YcQ11abl9acYJ"; // Replace with env var in production

  // Use hardcoded image URL as requested
  const hardcodedImageUrl = "https://i.ibb.co/jkJ4cx16/images.jpg";

  // D-ID API expects this exact structure
  const requestBody: DIdTalkRequest = {
    source_url: hardcodedImageUrl,
    script: {
      type: "text",
      input: `Hi, I'm ${avatarData.name} I am your ${avatarData.relation}. How can I help you today ${avatarData.personName}?`,
    },
  };

  try {
    console.log("Sending request to D-ID API...");
    console.log("Using hardcoded image URL:", hardcodedImageUrl);

    const response = await axios.post<DIdTalkResponse>(apiUrl, requestBody, {
      headers: {
        Authorization: authToken,
        "Content-Type": "application/json",
      },
    });

    const talkId = response.data.id;
    console.log("D-ID talk created with ID:", talkId);
    // Now that we have the talk ID, let's check its initial status
    try {
      // Get initial status - this might already have the result URL in some cases
      const statusResponse = await getTalkStatus(talkId);
      console.log("Initial talk status:", statusResponse);

      // If we already have a result_url, return it
      if (statusResponse.result_url) {
        console.log("Video is already available:", statusResponse.result_url);
      }

      return {
        success: true,
        talkId: talkId,
        avatarId: talkId, // Added for backward compatibility
        resultUrl: statusResponse.result_url,
      };
    } catch (statusError) {
      // Still return success with talkId even if status check fails
    return {
      success: true,
        talkId: talkId,
        avatarId: talkId, // Added for backward compatibility
      };
    }
  } catch (error: any) {
    console.error("D-ID API Error:", error);
    // Log more details for better debugging
    if (axios.isAxiosError(error) && error.response) {
      console.error("D-ID API Response data:", error.response.data);
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
}

/**
 * Get the current status of a talk, including the result_url if available
 * @param talkId The ID of the talk to check
 * @returns The status response, including result_url if processing is complete
 */
export async function getTalkStatus(
  talkId: string
): Promise<DIdTalkStatusResponse> {
  if (DUMMY_RESPONSE) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(getAvatar);
      }, 5000);
    });
  }
  const apiUrl = "https://api.d-id.com/talks";
  const authToken = "Basic MzltaG9uZGFAZ21haWwuY29t:JIKFwM79YcQ11abl9acYJ"; // Replace with env var in production

  try {
    const response = await axios.get<DIdTalkStatusResponse>(
      `${apiUrl}/${talkId}`,
      {
        headers: {
          Authorization: authToken,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error("Error getting talk status:", error);
    throw error;
  }
}
export async function getAnimationStatus(
  animationId: string
): Promise<DIdTalkStatusResponse> {
  if (DUMMY_RESPONSE) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(getAnimation);
      }, 5000);
    });
  }
  const apiUrl = "https://api.d-id.com/animations";
  const authToken = "Basic MzltaG9uZGFAZ21haWwuY29t:JIKFwM79YcQ11abl9acYJ"; // Replace with env var in production

  try {
    const response = await axios.get<DIdTalkStatusResponse>(
      `${apiUrl}/${animationId}`,
      {
        headers: {
          Authorization: authToken,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;
  } catch (error) {
    console.error("Error getting talk status:", error);
    throw error;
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
    const response = await apiRequest(
      "POST",
      `/api/conversations/${conversationId}/messages`,
      {
      avatarId,
      content,
        isUser: true,
      }
    );
    
    const data = await response.json();
    return {
      success: true,
      message: data,
    };
  } catch (error) {
    console.error("Error sending message:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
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

export async function getConversation(
  conversationId: number
): Promise<ConversationDetails | null> {
  try {
    const response = await apiRequest(
      "GET",
      `/api/conversations/${conversationId}`
    );
    return await response.json();
  } catch (error) {
    console.error("Error fetching conversation:", error);
    return null;
  }
}

export async function createConversation(
  avatarId: number,
  title: string = "New Conversation"
): Promise<number | null> {
  try {
    const response = await apiRequest("POST", "/api/conversations", {
      avatarId,
      title,
    });
    
    const data = await response.json();
    return data.id;
  } catch (error) {
    console.error("Error creating conversation:", error);
    return null;
  }
}
