import { 
  User, InsertUser, 
  Avatar, InsertAvatar,
  Conversation, InsertConversation,
  Message, InsertMessage 
} from "@shared/schema";

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Avatar operations
  getAvatar(id: number): Promise<Avatar | undefined>;
  getAvatarsByUserId(userId: number): Promise<Avatar[]>;
  createAvatar(avatar: InsertAvatar): Promise<Avatar>;
  
  // Conversation operations
  getConversation(id: number): Promise<Conversation | undefined>;
  getConversationsByAvatarId(avatarId: number): Promise<Conversation[]>;
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  
  // Message operations
  getMessage(id: number): Promise<Message | undefined>;
  getMessages(conversationId: number): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private avatars: Map<number, Avatar>;
  private conversations: Map<number, Conversation>;
  private messages: Map<number, Message>;
  
  private nextUserId: number;
  private nextAvatarId: number;
  private nextConversationId: number;
  private nextMessageId: number;
  
  constructor() {
    this.users = new Map();
    this.avatars = new Map();
    this.conversations = new Map();
    this.messages = new Map();
    
    this.nextUserId = 1;
    this.nextAvatarId = 1;
    this.nextConversationId = 1;
    this.nextMessageId = 1;
    
    // Create a default user for development
    this.createUser({
      username: "testuser",
      password: "password",
      email: "test@example.com",
      fullName: "Test User"
    });
  }
  
  // User operations
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }
  
  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }
  
  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.nextUserId++;
    const now = new Date();
    
    const user: User = {
      id,
      ...insertUser,
      createdAt: now
    };
    
    this.users.set(id, user);
    return user;
  }
  
  // Avatar operations
  async getAvatar(id: number): Promise<Avatar | undefined> {
    return this.avatars.get(id);
  }
  
  async getAvatarsByUserId(userId: number): Promise<Avatar[]> {
    return Array.from(this.avatars.values()).filter(
      (avatar) => avatar.userId === userId
    );
  }
  
  async createAvatar(insertAvatar: InsertAvatar): Promise<Avatar> {
    const id = this.nextAvatarId++;
    const now = new Date();
    
    const avatar: Avatar = {
      id,
      ...insertAvatar,
      createdAt: now
    };
    
    this.avatars.set(id, avatar);
    return avatar;
  }
  
  // Conversation operations
  async getConversation(id: number): Promise<Conversation | undefined> {
    return this.conversations.get(id);
  }
  
  async getConversationsByAvatarId(avatarId: number): Promise<Conversation[]> {
    return Array.from(this.conversations.values()).filter(
      (conversation) => conversation.avatarId === avatarId
    );
  }
  
  async createConversation(insertConversation: InsertConversation): Promise<Conversation> {
    const id = this.nextConversationId++;
    const now = new Date();
    
    const conversation: Conversation = {
      id,
      ...insertConversation,
      lastMessageAt: now,
      createdAt: now
    };
    
    this.conversations.set(id, conversation);
    return conversation;
  }
  
  // Message operations
  async getMessage(id: number): Promise<Message | undefined> {
    return this.messages.get(id);
  }
  
  async getMessages(conversationId: number): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter((message) => message.conversationId === conversationId)
      .sort((a, b) => {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });
  }
  
  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = this.nextMessageId++;
    const now = new Date();
    
    const message: Message = {
      id,
      ...insertMessage,
      createdAt: now
    };
    
    this.messages.set(id, message);
    
    // Update the conversation's lastMessageAt timestamp
    const conversation = this.conversations.get(insertMessage.conversationId);
    if (conversation) {
      conversation.lastMessageAt = now;
      this.conversations.set(conversation.id, conversation);
    }
    
    return message;
  }
}

export const storage = new MemStorage();
