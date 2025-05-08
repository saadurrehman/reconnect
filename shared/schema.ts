import { pgTable, text, serial, integer, boolean, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// User accounts
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").notNull().unique(),
  fullName: text("full_name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  email: true,
  fullName: true,
});

// Avatar data (memorial person)
export const avatars = pgTable("avatars", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  gender: text("gender").notNull(), // "male", "female", "non-binary", "other"
  isDeceased: boolean("is_deceased").notNull(), // true if the person is deceased
  photoFront: text("photo_front").notNull(), // Base64 encoded image or file path
  photoSide: text("photo_side").notNull(), // Base64 encoded image or file path
  photoAngle: text("photo_angle").notNull(), // Base64 encoded image or file path
  // voiceRecording: text("voice_recording").notNull(), // Base64 encoded audio or file path
  biography: text("biography").notNull(),
  personalityTraits: json("personality_traits").notNull(),
  memories: json("memories").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Modified schema to make photoSide, photoAngle and voiceRecording optional
export const insertAvatarSchema = createInsertSchema(avatars)
  .pick({
    name: true,
    photoFront: true,
    biography: true,
    personalityTraits: true,
    memories: true,
  })
  .extend({
    gender: z.enum(['male', 'female', 'non-binary', 'other']),
    isDeceased: z.boolean(),
    photoSide: z.string().optional(),
    photoAngle: z.string().optional(),
    // voiceRecording: z.string().optional(),
    userId: z.number().optional(), // Made userId optional, will be added in the route
  });

// Conversation history
export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  avatarId: integer("avatar_id").notNull().references(() => avatars.id),
  userId: integer("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  lastMessageAt: timestamp("last_message_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertConversationSchema = createInsertSchema(conversations)
  .pick({
    avatarId: true,
    title: true,
  })
  .extend({
    userId: z.number().optional(), // Made userId optional, will be added in the route
  });

// Messages within conversations
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull().references(() => conversations.id),
  content: text("content").notNull(),
  isUser: boolean("is_user").notNull(), // true if sent by user, false if by AI
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMessageSchema = createInsertSchema(messages).pick({
  conversationId: true,
  content: true,
  isUser: true,
});

// Export types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Avatar = typeof avatars.$inferSelect;
export type InsertAvatar = z.infer<typeof insertAvatarSchema>;

export type Conversation = typeof conversations.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
