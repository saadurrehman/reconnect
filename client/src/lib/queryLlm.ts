import OpenAI from "openai";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { PromptTemplate } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { BufferMemory } from "langchain/memory";

// Initialize OpenAI client with browser compatibility
const openai = new OpenAI({
  apiKey: import.meta.env.VITE_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true, // Required for browser environments
});

// Initialize LangChain ChatOpenAI model
const chatModel = new ChatOpenAI({
  openAIApiKey: import.meta.env.VITE_OPENAI_API_KEY,
  modelName: "gpt-4o",
  temperature: 0.7,
});

// Initialize OpenAI embeddings for context-awareness
const embeddings = new OpenAIEmbeddings({
  openAIApiKey: import.meta.env.VITE_OPENAI_API_KEY,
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
    avatarContext?: string;
    memoryDetails?: string;
    gender?: string;
    relation?: string;
  } = {}
) {
  let fullResponse = "";

  try {
    // If there's avatar context, use LangChain for enhanced context awareness
    if (options.avatarContext) {
      // Use LangChain ChatOpenAI with streaming
      const model = new ChatOpenAI({
        openAIApiKey: import.meta.env.VITE_OPENAI_API_KEY,
        modelName: options.model || "gpt-4o",
        temperature: options.temperature || 0.7,
        maxTokens: options.max_tokens || 500,
        streaming: true,
        callbacks: [
          {
            handleLLMNewToken(token) {
              fullResponse += token;
              onChunk(token);
            },
          },
        ],
      });

      // Extract system message
      const systemMessage = messages.find((msg) => msg.role === "system");
      const systemContent = systemMessage ? systemMessage.content : "";

      // Create context-aware prompt template
      const contextPrompt = PromptTemplate.fromTemplate(`
        System: {system_message}
        
        Avatar Context: {avatar_context}

        Your gender: {gender}

        Your memories: {memories}

        Your relationship with the user: {relation}
      
        Remember to stay in character based on the context provided. Respond as if you are the person described.
        Your response should be warm, natural, and conversational.
        Be especially aware of your relationship with the user - respond as you would to someone with whom you have this relationship.
        Use first-person perspective and maintain your unique personality throughout the conversation.
        
        Message History:
        {message_history}
        
        Current message: {current_message}
      `);

      // Format message history
      const messageHistory = messages
        .filter((msg) => msg.role !== "system")
        .map(
          (msg) => `${msg.role === "user" ? "User" : "Avatar"}: ${msg.content}`
        )
        .join("\n");

      // Extract current message (last user message)
      const userMessages = messages.filter((msg) => msg.role === "user");
      const currentMessage =
        userMessages.length > 0
          ? userMessages[userMessages.length - 1].content
          : "";

      // Create runnable chain
      const chain = RunnableSequence.from([
        contextPrompt,
        model,
        new StringOutputParser(),
      ]);

      // Run chain with streaming
      await chain.invoke({
        system_message: systemContent,
        avatar_context: options.avatarContext,
        message_history: messageHistory,
        current_message: currentMessage,
        memories: options.memoryDetails,
        relation: options.relation,
        gender: options.gender,
      });
    } else {
      // Use regular OpenAI streaming for messages without context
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
          fullResponse += content;
          onChunk(content);
        }
      }
    }
    //call the d-id api to generate the video
    //store the url 
    return fullResponse;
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
    avatarContext?: string;
  } = {}
): Promise<string> {
  try {
    // If there's avatar context, use LangChain for enhanced context awareness
    if (options.avatarContext) {
      // Extract system message
      const systemMessage = messages.find((msg) => msg.role === "system");
      const systemContent = systemMessage ? systemMessage.content : "";

      // Create context-aware prompt template
      const contextPrompt = PromptTemplate.fromTemplate(`
        System: {system_message}
        
        Avatar Context: {avatar_context}
        
        Remember to stay in character based on the context provided. Respond as if you are the person described.
        Your response should be warm, natural, and conversational.
        
        Message History:
        {message_history}
        
        Current message: {current_message}
      `);

      // Format message history
      const messageHistory = messages
        .filter((msg) => msg.role !== "system")
        .map(
          (msg) => `${msg.role === "user" ? "User" : "Avatar"}: ${msg.content}`
        )
        .join("\n");

      // Extract current message (last user message)
      const userMessages = messages.filter((msg) => msg.role === "user");
      const currentMessage =
        userMessages.length > 0
          ? userMessages[userMessages.length - 1].content
          : "";

      // Create runnable chain
      const chain = RunnableSequence.from([
        contextPrompt,
        chatModel,
        new StringOutputParser(),
      ]);

      // Run chain
      return await chain.invoke({
        system_message: systemContent,
        avatar_context: options.avatarContext,
        message_history: messageHistory,
        current_message: currentMessage,
      });
    } else {
      // Use regular OpenAI completion for messages without context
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
    }
  } catch (error) {
    console.error("Error getting chat completion:", error);
    throw error;
  }
}

/**
 * Generate a personalized greeting using avatar context with LangChain
 * @param avatarData The avatar's data including biography, personality, etc.
 * @param personName The name of the person interacting with the avatar
 * @returns A personalized greeting
 */
export async function generatePersonalizedGreeting(
  avatarName: string,
  personName: string,
  avatarContext?: string,
  gender?: string
): Promise<string> {
  try {
    if (avatarContext) {
      // Create a LangChain prompt template for personalized greeting
      const greetingPrompt = PromptTemplate.fromTemplate(`
        You are {avatar_name}, an AI representation created for meaningful conversations.
        
        Context about you: {avatar_context}
        
        Generate a warm, personal greeting to {person_name} that sounds natural and conversational.
        Your response should reflect your personality and relationship with {person_name}.
        Your gender is ${gender}.
        Keep it short (1 sentence) but make it feel welcoming and authentic.
        
        Greeting:
      `);

      // Create a chain
      const chain = RunnableSequence.from([
        greetingPrompt,
        chatModel,
        new StringOutputParser(),
      ]);

      // Execute the chain
      return await chain.invoke({
        avatar_name: avatarName,
        avatar_context: avatarContext,
        person_name: personName,
        gender: gender,
      });
    } else {
      // Fallback to regular OpenAI if no context is provided
      const promptMessages = [
        {
          role: "system",
          content: `You are ${avatarName}, an AI representation created for meaningful conversations.
            
            Generate a warm, personal greeting to ${personName} that sounds natural and conversational. 
            Keep it brief (2-3 sentences) but make it feel welcoming and authentic.`,
        },
      ];

      return await getChatCompletion(promptMessages, {
        max_tokens: 150, // Short greeting to save credits
        temperature: 0.7,
      });
    }
  } catch (error) {
    console.error("Error generating personalized greeting:", error);
    return `Hello ${personName}! I'm ${avatarName}. It's wonderful to connect with you today.`;
  }
}

/**
 * Generate a summary of the conversation for efficient storage
 * Uses LangChain for more efficient summarization to conserve tokens
 * @param messages The array of chat messages to summarize
 * @returns A concise summary of the conversation
 */
export async function generateConversationSummary(
  messages: Array<{ role: string; content: string }>
): Promise<string> {
  try {
    // Filter out system messages and very short messages to reduce token usage
    const significantMessages = messages.filter(
      (msg) => msg.role !== "system" && msg.content.length > 10
    );

    // Use a subset of messages if there are too many (to save tokens)
    const messagesToSummarize =
      significantMessages.length > 20
        ? [
            ...significantMessages.slice(0, 5), // Include first few messages
            ...significantMessages.slice(-15), // Include most recent messages
          ]
        : significantMessages;

    // Create a LangChain prompt template for efficient summarization
    const summaryPrompt = PromptTemplate.fromTemplate(`
      Create a comprehensive but concise summary of this conversation.
      Focus on the most important topics discussed, key points of interest, and any conclusions reached.
      The summary should be useful as context for future AI responses to maintain continuity.
      Keep the summary under 200 words to optimize for token usage.
      
      Conversation:
      {message_history}
      
      Summary:
    `);

    // Format message history to reduce tokens
    const messageHistory = messagesToSummarize
      .map(
        (msg) =>
          `${
            msg.role === "user" ? "User" : "Assistant"
          }: ${msg.content.substring(0, 300)}`
      )
      .join("\n\n");

    // Create and execute the chain
    const chain = RunnableSequence.from([
      summaryPrompt,
      chatModel,
      new StringOutputParser(),
    ]);

    return await chain.invoke({
      message_history: messageHistory,
    });
  } catch (error) {
    console.error("Error generating conversation summary:", error);
    return "Summary generation failed. The conversation covered various topics.";
  }
}

/**
 * Generate a contextual response using LangChain with the avatarContext
 * This is optimized for making the AI avatar respond as the person it represents
 */
export async function generateContextualResponse(
  messages: Array<{ role: string; content: string }>,
  avatarContext: string,
  avatarName: string,
  options: {
    model?: string;
    temperature?: number;
    max_tokens?: number;
  } = {}
): Promise<string> {
  try {
    // Create a LangChain prompt template for contextual responses
    const contextPrompt = PromptTemplate.fromTemplate(`
      You are {avatar_name}, responding based on your personal context and memories.
      
      Your personal context: {avatar_context}
      
      Important guidelines:
      1. Always respond AS IF YOU ARE THE REAL PERSON described in the context
      2. Use first-person perspective in your responses
      3. Your tone should match the personality traits described
      4. Draw from the memories and biography when relevant
      5. Be positive, warm, and engaging in your responses
      6. Consider your relationship with the user in every response - this is crucial
      7. If asked about topics outside your experiences, respond naturally with "I don't recall" or similar
      
      Recent conversation:
      {message_history}
      
      User's message: {current_message}
      
      Your response (as {avatar_name}):
    `);

    // Extract and format the messages
    const userMessages = messages.filter((msg) => msg.role === "user");
    const currentMessage =
      userMessages.length > 0
        ? userMessages[userMessages.length - 1].content
        : "";

    // Get recent conversation history (last 6 messages maximum)
    const recentMessages = messages
      .filter((msg) => msg.role !== "system")
      .slice(-6)
      .map(
        (msg) => `${msg.role === "user" ? "User" : avatarName}: ${msg.content}`
      )
      .join("\n\n");

    // Create and execute the chain
    const model = new ChatOpenAI({
      openAIApiKey: import.meta.env.VITE_OPENAI_API_KEY,
      modelName: options.model || "gpt-4o",
      temperature: options.temperature || 0.8, // Slightly higher for more personality
      maxTokens: options.max_tokens || 300,
    });

    const chain = RunnableSequence.from([
      contextPrompt,
      model,
      new StringOutputParser(),
    ]);

    return await chain.invoke({
      avatar_name: avatarName,
      avatar_context: avatarContext,
      message_history: recentMessages,
      current_message: currentMessage,
    });
  } catch (error) {
    console.error("Error generating contextual response:", error);
    return "I'm having trouble responding right now. Let's continue our conversation in a moment.";
  }
}
