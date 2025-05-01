import OpenAI from "openai";

// Initialize OpenAI client with browser compatibility
const openai = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true, // Required for browser environments
});

/**
 * Stream response from OpenAI (for realtime chat experiences)
 * @param messages Array of message objects with role and content
 * @param onChunk Callback function for each text chunk received
 * @param options Additional options for the API call
 */
export async function streamChatCompletion(
  messages: Array<{ role: string; content: string }>,
  onChunk: (text: string) => void,
  options: {
    model?: string;
    temperature?: number;
    max_tokens?: number;
  } = {}
) {
  try {
    const stream = await openai.chat.completions.create({
      model: options.model || "gpt-4o",
      messages: messages,
      temperature: options.temperature || 0.7,
      max_tokens: options.max_tokens || 500,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) {
        onChunk(content);
      }
    }
  } catch (error) {
    console.error("Error streaming chat completion:", error);
    throw error;
  }
}

/**
 * Get a non-streaming chat completion (simpler to use)
 * @param messages Array of message objects with role and content
 * @param options Additional options for the API call
 * @returns The completion text
 */
export async function getChatCompletion(
  messages: Array<{ role: string; content: string }>,
  options: {
    model?: string;
    temperature?: number;
    max_tokens?: number;
  } = {}
): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: options.model || "gpt-4o",
      messages: messages,
      temperature: options.temperature || 0.7,
      max_tokens: options.max_tokens || 500,
    });

    return (
      response.choices[0]?.message?.content ||
      "Sorry, I couldn't generate a response."
    );
  } catch (error) {
    console.error("Error getting chat completion:", error);
    throw error;
  }
}

/**
 * Generate a personalized greeting using avatar context
 * @param avatarData The avatar's data including biography, personality, etc.
 * @param personName The name of the person interacting with the avatar
 * @returns A personalized greeting
 */
export async function generatePersonalizedGreeting(
  avatarName: string,
  personName: string,
  avatarContext?: string
): Promise<string> {
  try {
    const promptMessages = [
      {
        role: "system",
        content: `You are ${avatarName}, an AI representation created for meaningful conversations. ${
          avatarContext ? `Context about you: ${avatarContext}` : ""
        } 
        
        Generate a warm, personal greeting to ${personName} that sounds natural and conversational. 
        Keep it brief (2-3 sentences) but make it feel welcoming and authentic.`,
      },
    ];

    return await getChatCompletion(promptMessages, {
      max_tokens: 150, // Short greeting to save credits
      temperature: 0.7,
    });
  } catch (error) {
    console.error("Error generating personalized greeting:", error);
    return `Hello ${personName}! I'm ${avatarName}. It's wonderful to connect with you today.`;
  }
}

/**
 * Generate a summary of the conversation for efficient storage
 * @param messages The array of chat messages to summarize
 * @returns A concise summary of the conversation
 */
export async function generateConversationSummary(
  messages: Array<{ role: string; content: string }>
): Promise<string> {
  try {
    const promptMessages = [
      {
        role: "system",
        content:
          "Create a comprehensive but concise summary of this conversation. Capture all key points, topics discussed, and any important details. This summary will be used as context for future AI responses, so include relevant information that would help maintain continuity.",
      },
      ...messages,
    ];

    return await getChatCompletion(promptMessages, {
      max_tokens: 300,
      temperature: 0.5,
    });
  } catch (error) {
    console.error("Error generating conversation summary:", error);
    return "Summary generation failed. The conversation covered various topics.";
  }
}
