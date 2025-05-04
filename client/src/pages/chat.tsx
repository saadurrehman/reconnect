import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import AvatarPreview from "@/components/chat/avatar-preview";
import Conversation, { Message } from "@/components/chat/conversation";
import { sendMessage, getConversation, createConversation } from "@/lib/openai";
import { Skeleton } from "@/components/ui/skeleton";

export default function Chat() {
  const [_, params] = useRoute("/chat/:id");
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const avatarName = localStorage.getItem("avatarName") || "AI";
  const avatarId = params?.id ? parseInt(params.id) : 0;
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Fetch avatar details
  const avatarQuery = useQuery({
    queryKey: [`/api/avatars/${avatarId}`],
    enabled: !!avatarId,
  });

  // Create conversation if needed and fetch existing messages
  // useEffect(() => {
  //   const initializeConversation = async () => {
  //     if (!avatarId) return;

  //     try {
  //       // If we don't have a conversation ID yet, create one
  //       if (!conversationId) {
  //         const newConversationId = await createConversation(avatarId);
  //         if (newConversationId) {
  //           setConversationId(newConversationId);
  //         }
  //       }
  //     } catch (error) {
  //       console.error("Error initializing conversation:", error);
  //       toast({
  //         title: "Error",
  //         description: "Failed to initialize conversation. Please try again.",
  //         variant: "destructive"
  //       });
  //     }
  //   };

  //   initializeConversation();
  // }, [avatarId]);

  // // Fetch conversation details
  // const conversationQuery = useQuery({
  //   queryKey: [`/api/conversations/${conversationId}`],
  //   enabled: !!conversationId,
  // });

  // // Send message mutation
  // const sendMessageMutation = useMutation({
  //   mutationFn: async (content: string) => {
  //     if (!avatarId || !conversationId) {
  //       throw new Error("Avatar or conversation not initialized");
  //     }

  //     setIsProcessing(true);

  //     // First send the user message
  //     const userMessageResult = await sendMessage(avatarId, conversationId, content);

  //     if (!userMessageResult.success) {
  //       throw new Error(userMessageResult.error || "Failed to send message");
  //     }

  //     // The AI will automatically respond through the backend
  //     // We'll refetch the conversation to get the AI's response
  //     await queryClient.invalidateQueries({ queryKey: [`/api/conversations/${conversationId}`] });

  //     setIsProcessing(false);
  //   }
  // });

  // const handleSendMessage = (content: string) => {
  //   sendMessageMutation.mutate(content);
  // };

  // const handleModifyAvatar = () => {
  //   // Navigate to the edit avatar page
  //   setLocation(`/edit-avatar/${avatarId}`);
  // };

  // // Transform the raw message data to the format expected by the Conversation component
  // const messages: Message[] = conversationQuery.data?.messages?.map((msg: any) => ({
  //   id: msg.id,
  //   content: msg.content,
  //   isUser: msg.isUser,
  //   createdAt: new Date(msg.createdAt)
  // })) || [];

  // Get memory topics as array for the avatar preview
  // const getMemoryTopics = () => {
  //   if (!avatarQuery.data?.memories) return [];

  //   const topics = [];
  //   const memories = avatarQuery.data.memories;

  //   if (memories.childhood) topics.push("Childhood Stories");
  //   if (memories.familyTraditions) topics.push("Family Traditions");
  //   if (memories.career) topics.push("Career Memories");
  //   if (memories.specialEvents) topics.push("Special Events");
  //   if (memories.hobbies) topics.push("Hobbies & Interests");

  //   return topics;
  // };

  if (avatarQuery.isLoading) {
    return (
      <section className="py-16 bg-neutral-100">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-[600px]">
            <div className="lg:col-span-1">
              <Skeleton className="h-full w-full rounded-xl" />
            </div>
            <div className="lg:col-span-2">
              <Skeleton className="h-full w-full rounded-xl" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (avatarQuery.isError || !avatarQuery.data) {
    return (
      <section className="py-16 bg-neutral-100">
        <div className="container mx-auto px-4 max-w-5xl text-center">
          <h2 className="text-2xl font-serif text-neutral-800 mb-4">
            Avatar Not Found
          </h2>
          <p className="text-neutral-600">
            We couldn't find this avatar. Please check the URL or create a new
            avatar.
          </p>
        </div>
      </section>
    );
  }
// this name is empty thats why not showned in the chats only you is shown
  const avatar = avatarQuery.data;
  console.log("avatarQuery: ",avatarQuery);
  return (
    <section className="py-16 bg-neutral-100">
      <div className="container mx-auto px-4 max-w-5xl">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-serif font-medium text-neutral-800 mb-4">
            Meaningful Conversations
          </h2>
          <p className="text-lg text-neutral-600 max-w-3xl mx-auto">
            Connect through natural and respectful conversations that feel
            familiar and provide comfort during difficult moments.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <AvatarPreview
            // this name is empty thats why not showned in the chats , as its sending to avatarPreview
            // have to get this data from dynamoDb to show
              name={localStorage.getItem("name") || " AI"}
              // createdAt={new Date(avatar.createdAt)}
              personalityTraits={JSON.parse(localStorage.getItem("personalityTraits") || "{}")}
              memoryTopics={JSON.parse(localStorage.getItem("memoryTopics") || "{}")}
              // onModifyClick={handleModifyAvatar}
            />
          </div>

          <div className="lg:col-span-2">
            <Conversation
              messages={messages}
              avatarName={avatar.name}
              isProcessing={isProcessing}
              onSendMessage={handleSendMessage}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
