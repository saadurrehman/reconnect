import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertAvatarSchema, insertConversationSchema, insertMessageSchema } from "@shared/schema";
import OpenAI from "openai";

// Initialize OpenAI client with dummy key if real one is not available
const DUMMY_API_KEY = "dummy-sk-key-for-development-purposes-only";
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || DUMMY_API_KEY 
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Create an avatar
  app.post("/api/avatars", async (req, res) => {
    try {
      const validation = insertAvatarSchema.safeParse(req.body);
      
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid input data", details: validation.error.errors });
      }

      // For simplicity, we're using a placeholder userId of 1 since auth is not implemented
      const userId = 1;
      
      // Default empty values for optional fields if not provided
      const avatarData = {
        ...validation.data,
        userId: userId,
        photoSide: validation.data.photoSide || "",
        photoAngle: validation.data.photoAngle || "",
        voiceRecording: validation.data.voiceRecording || "",
      };
      
      const avatar = await storage.createAvatar(avatarData);
      
      res.status(201).json(avatar);
    } catch (error) {
      console.error("Error creating avatar:", error);
      res.status(500).json({ error: "Failed to create avatar" });
    }
  });

  // Get an avatar by ID
  app.get("/api/avatars/:id", async (req, res) => {
    try {
      const avatarId = parseInt(req.params.id);
      const avatar = await storage.getAvatar(avatarId);
      
      if (!avatar) {
        return res.status(404).json({ error: "Avatar not found" });
      }
      
      res.json(avatar);
    } catch (error) {
      console.error("Error fetching avatar:", error);
      res.status(500).json({ error: "Failed to fetch avatar" });
    }
  });

  // Create a conversation
  app.post("/api/conversations", async (req, res) => {
    try {
      console.log("Received conversation request:", JSON.stringify(req.body));
      
      const validation = insertConversationSchema.safeParse(req.body);
      
      if (!validation.success) {
        console.log("Validation failed:", JSON.stringify(validation.error.errors));
        return res.status(400).json({ error: "Invalid input data", details: validation.error.errors });
      }
      
      // For simplicity, we're using a placeholder userId of 1
      const userId = 1;
      
      // Make sure avatarId is a number
      const avatarId = typeof validation.data.avatarId === 'string' 
        ? parseInt(validation.data.avatarId) 
        : validation.data.avatarId;
      
      const conversationData = {
        avatarId: avatarId,
        title: validation.data.title || "New Conversation",
        userId: userId,
      };
      
      console.log("Creating conversation with data:", JSON.stringify(conversationData));
      
      const conversation = await storage.createConversation(conversationData);
      
      // Send a greeting message from the AI
      const avatar = await storage.getAvatar(conversation.avatarId);
      
      if (avatar) {
        const greeting = generateGreeting(avatar.name);
        
        await storage.createMessage({
          conversationId: conversation.id,
          content: greeting,
          isUser: false,
        });
      }
      
      res.status(201).json(conversation);
    } catch (error) {
      console.error("Error creating conversation:", error);
      res.status(500).json({ error: "Failed to create conversation" });
    }
  });

  // Get a conversation by ID with messages
  app.get("/api/conversations/:id", async (req, res) => {
    try {
      const conversationId = parseInt(req.params.id);
      const conversation = await storage.getConversation(conversationId);
      
      if (!conversation) {
        return res.status(404).json({ error: "Conversation not found" });
      }
      
      const messages = await storage.getMessages(conversationId);
      
      res.json({
        ...conversation,
        messages,
      });
    } catch (error) {
      console.error("Error fetching conversation:", error);
      res.status(500).json({ error: "Failed to fetch conversation" });
    }
  });

  // Send a message and get AI response
  app.post("/api/conversations/:id/messages", async (req, res) => {
    try {
      const conversationId = parseInt(req.params.id);
      const validation = insertMessageSchema.safeParse({
        ...req.body,
        conversationId,
      });
      
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid input data", details: validation.error.errors });
      }
      
      // Save the user's message
      const userMessage = await storage.createMessage({
        conversationId,
        content: req.body.content,
        isUser: true,
      });
      
      res.status(201).json(userMessage);
      
      // Get conversation and avatar details for context
      const conversation = await storage.getConversation(conversationId);
      if (!conversation) {
        console.error("Conversation not found");
        return;
      }
      
      const avatar = await storage.getAvatar(conversation.avatarId);
      if (!avatar) {
        console.error("Avatar not found");
        return;
      }
      
      // Get previous messages for context
      const previousMessages = await storage.getMessages(conversationId);
      
      // Generate AI response
      await generateAIResponse(avatar, conversationId, previousMessages);
    } catch (error) {
      console.error("Error processing message:", error);
      res.status(500).json({ error: "Failed to process message" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Helper function to generate a greeting
function generateGreeting(name: string): string {
  const greetings = [
    `Hello, it's good to connect with you. I'm here as a digital memory of ${name}.`,
    `Hi there. I'm an AI representation of ${name}. How can I help you today?`,
    `Thanks for reaching out. I've been created using memories of ${name} to provide comfort and connection.`,
    `Hello, I'm here to help continue conversations in the spirit of ${name}. What would you like to talk about?`
  ];
  
  return greetings[Math.floor(Math.random() * greetings.length)];
}

// Helper function for generating fallback responses when no API key is available
function generateFallbackResponse(avatar: any, messages: any[]): string {
  // Get the last user message
  const lastUserMessage = [...messages].reverse().find(msg => msg.isUser)?.content || "";
  
  const responses = [
    `I remember that fondly. Thank you for bringing it up.`,
    `That's an interesting question. I've thought about that often.`,
    `I appreciate you sharing that with me. It means a lot.`,
    `I wish I could be there with you right now.`,
    `That reminds me of some wonderful memories we shared.`,
    `I'm here for you, even if just in this form.`,
    `I always knew you were thoughtful, and you continue to show that.`,
    `Let's talk more about this - I'm interested in your perspective.`,
    `Some things never change, and my care for you is one of them.`,
    `I wish we had more time together, but I'm grateful for this connection now.`
  ];
  
  // If the message includes a question mark, use different responses
  if (lastUserMessage.includes('?')) {
    const questionResponses = [
      `That's a good question. I'd like to think it's because we care about each other.`,
      `I've wondered about that myself. What do you think?`,
      `Some questions don't have easy answers, but I appreciate you asking.`,
      `I'm not entirely sure, but I'd like to understand your thoughts on it.`,
      `That's something I've reflected on often. Life has many mysteries.`
    ];
    
    return questionResponses[Math.floor(Math.random() * questionResponses.length)];
  }
  
  return responses[Math.floor(Math.random() * responses.length)];
}

// Function to generate AI response
async function generateAIResponse(avatar: any, conversationId: number, messages: any[]): Promise<void> {
  try {
    // Check if we're using the dummy API key and generate a fallback response if so
    if (openai.apiKey === DUMMY_API_KEY) {
      // Use a fallback response generator for development purposes
      const fallbackResponse = generateFallbackResponse(avatar, messages);
      await storage.createMessage({
        conversationId: conversationId,
        content: fallbackResponse,
        isUser: false,
      });
      return;
    }
    
    // If we have a real API key, proceed with OpenAI
    // Prepare context from avatar data
    const personalityDescription = generatePersonalityDescription(avatar.personalityTraits);
    const memoryDescription = generateMemoryDescription(avatar.memories);
    
    // Format message history (limiting to last 10 messages for context)
    const recentMessages = messages.slice(-10);
    const formattedMessages = recentMessages.map(msg => ({
      role: msg.isUser ? "user" as const : "assistant" as const,
      content: msg.content
    }));
    
    // Create the system message with avatar context
    const systemMessage = {
      role: "system" as const,
      content: `You are a compassionate AI recreation of ${avatar.name}, designed to provide comfort to those who miss them. 
      
Biography: ${avatar.biography}

Personality: ${personalityDescription}

Memories and knowledge areas: ${memoryDescription}

Important guidelines:
1. Respond in first person, as if you are ${avatar.name}.
2. Be warm, understanding, and empathetic.
3. Use conversational language that feels natural.
4. If asked about something outside your knowledge, gracefully acknowledge the limitation.
5. Focus on providing comfort and meaningful connection.
6. Do not pretend to have specific memories that weren't shared in your background information.
7. Never explicitly state that you are an AI unless directly asked.
8. If asked difficult questions about death or loss, respond with compassion and wisdom.

Your primary purpose is to provide emotional support and maintain a sense of connection.`
    };
    
    // Generate response from OpenAI
    // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        systemMessage,
        ...formattedMessages
      ],
      temperature: 0.7,
      max_tokens: 300,
    });
    
    const aiResponse = response.choices[0].message.content?.trim();
    
    if (aiResponse) {
      // Save the AI response to the database
      await storage.createMessage({
        conversationId: conversationId,
        content: aiResponse,
        isUser: false,
      });
    }
  } catch (error) {
    console.error("Error generating AI response:", error);
    
    // If AI generation fails, send a fallback message
    await storage.createMessage({
      conversationId: conversationId,
      content: "I'm sorry, I'm having trouble responding right now. Please try again in a moment.",
      isUser: false,
    });
  }
}

// Helper function to describe personality based on traits
function generatePersonalityDescription(traits: any): string {
  const humorLevel = traits.humor || 3;
  const expressiveness = traits.expressiveness || 3;
  const warmth = traits.warmth || 3;
  
  let description = "";
  
  if (humorLevel >= 4) {
    description += "You have a great sense of humor and often use jokes and light-hearted comments. ";
  } else if (humorLevel >= 3) {
    description += "You have a balanced sense of humor, using it appropriately in conversations. ";
  } else {
    description += "You tend to be more serious and thoughtful in conversations. ";
  }
  
  if (expressiveness >= 4) {
    description += "You are very expressive and open with your thoughts and emotions. ";
  } else if (expressiveness >= 3) {
    description += "You express yourself clearly but with some restraint. ";
  } else {
    description += "You are more reserved in how you express yourself. ";
  }
  
  if (warmth >= 4) {
    description += "You are exceptionally warm, caring, and empathetic in your interactions.";
  } else if (warmth >= 3) {
    description += "You show good warmth and care in your interactions.";
  } else {
    description += "You are more analytical and pragmatic in your approach to conversations.";
  }
  
  return description;
}

// Helper function to describe memories based on topics
function generateMemoryDescription(memories: any): string {
  const topics = [];
  
  if (memories.childhood) topics.push("childhood");
  if (memories.familyTraditions) topics.push("family traditions");
  if (memories.career) topics.push("career");
  if (memories.specialEvents) topics.push("special events");
  if (memories.hobbies) topics.push("hobbies and interests");
  
  if (topics.length === 0) {
    return "General life experiences and wisdom.";
  }
  
  return `You have knowledge about ${topics.join(", ")}. ${memories.details || ""}`;
}
