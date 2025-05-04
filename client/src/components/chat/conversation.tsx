import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import {
  getChatCompletion,
  streamChatCompletion,
  generateConversationSummary,
  generateContextualResponse,
} from "@/lib/queryLlm";
import {
  putMessage,
  getMessagesByAvatarId,
  updateMessagesWithSummaryId,
} from "@/lib/dynamo-service";
import {
  saveSummary,
  getLatestSummaryForConversation,
} from "@/lib/summary-service";

// TypeScript declarations for the SpeechRecognition API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export interface Message {
  id: number;
  content: string;
  isUser: boolean;
  createdAt: Date;
}

interface ConversationProps {
  messages: Message[];
  avatarName: string;
  isProcessing: boolean;
  onSendMessage: (content: string) => void;
  sessionId?: string;
  avatarContext?: string;
  personName?: string;
  onBotResponse?: (response: string) => void;
}

// Used to convert Message format to OpenAI message format
const messageToOpenAIFormat = (message: Message) => ({
  role: message.isUser ? "user" : "assistant",
  content: message.content,
});

export default function Conversation({
  messages = [],
  avatarName = localStorage.getItem("avatarName") || "AI",
  isProcessing = false,
  onSendMessage,
  sessionId,
  avatarContext = localStorage.getItem("biography") || "",
  personName = localStorage.getItem("personName") || "",
  onBotResponse,
}: ConversationProps) {
  const [messageInput, setMessageInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typingMessage, setTypingMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Reference to track if we're generating a summary
  const isSummarizingRef = useRef<boolean>(false);

  // Track when last summary was generated (to avoid too frequent summaries)
  const lastSummarizedMsgCountRef = useRef<number>(0);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, typingMessage]);

  // Debug messages when they change
  useEffect(() => {
    console.log("Current messages in Conversation:", messages);
  }, [messages]);

  // Cleanup recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  // Add debugging hook to monitor messages prop changes
  useEffect(() => {
    console.log(
      "Messages prop updated in Conversation component:",
      messages.length,
      "messages"
    );
    if (messages.length > 0) {
      console.log("First message:", messages[0]);
      console.log("Last message:", messages[messages.length - 1]);
    }
  }, [messages]);

  // Handle local message submission - calls the parent onSendMessage
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (messageInput.trim() && !isProcessing && !isTyping) {
      console.log(
        "Submitting message in Conversation component:",
        messageInput
      );

      // Clear the input field immediately to prevent double submissions
      const messageToSend = messageInput.trim();
      setMessageInput("");

      // First send the message to parent component (Preview) - this will add it to messages state
      // and the message will appear in the UI managed by Preview
      onSendMessage(messageToSend);
      console.log("Message sent to Preview component via onSendMessage");

      // Then get a GPT response if we have a sessionId
      if (sessionId) {
        console.log("Will generate AI response since sessionId is available");
        // This will save both the user message and the bot response to DynamoDB,
        // and call onBotResponse() with the bot's reply
        handleGPTResponse(messageToSend);
      } else {
        console.log("No sessionId, skipping AI response generation");
      }
    }
  };

  // Handle getting a response from GPT-4
  const handleGPTResponse = async (userMessage: string) => {
    if (!sessionId) return;

    try {
      console.log(
        "Starting to process user message in Conversation:",
        userMessage
      );
      console.log("Current messages state:", messages.length, "messages");

      // Save user message to DynamoDB
      const messageId = `${sessionId}_msg_${messages.length + 1}`;
      await putMessage({
        id: messageId,
        name: "User",
        message: userMessage,
        createdAt: new Date().toISOString(),
        avatarid: sessionId,
        isUser: true,
        role: "user",
      });

      console.log("User message saved to DynamoDB with ID:", messageId);

      // Start typing animation
      setIsTyping(true);
      setTypingMessage("");

      // Get the latest summary if we have more than 10 messages
      let context = "";
      let summaryId = null;

      if (messages.length > 10) {
        const latestSummary = await getLatestSummaryForConversation(sessionId);
        if (latestSummary) {
          context = `Previous conversation summary: ${latestSummary.content}\n\n`;
          summaryId = latestSummary.id;
        }
      }

      // Format messages for OpenAI (limit to recent messages to save tokens)
      const recentMessages = messages.slice(-8).map(messageToOpenAIFormat);
      console.log("Sending recent messages to OpenAI:", recentMessages.length);

      // Use the contextual response if we have avatarContext
      let fullResponse = "";

      console.log("Using avatarContext for response:", !!avatarContext);
      if (avatarContext) {
        // Use streaming for better UX
        await streamChatCompletion(
          [
            {
              role: "system",
              content: `You are ${avatarName}, an AI representation designed to respond exactly as the real person would. You have following biography ${context}`,
            },
            ...recentMessages,
            { role: "user", content: userMessage },
          ],
          (chunk) => {
            fullResponse += chunk;
            setTypingMessage(fullResponse);
          },
          {
            max_tokens: 250,
            avatarContext: avatarContext, // Pass avatar context to enable LangChain processing
          }
        );
      } else {
        // Legacy behavior if no avatarContext is provided
        const openAIMessages = [
          {
            role: "system",
            content: `You are ${avatarName}, an AI representation designed to have meaningful conversations. ${context}
            Respond naturally and conversationally as if you are a real person. Keep responses concise and engaging.
            Always stay in character as ${avatarName}.`,
          },
          ...recentMessages,
          { role: "user", content: userMessage },
        ];

        await streamChatCompletion(
          openAIMessages,
          (chunk) => {
            fullResponse += chunk;
            setTypingMessage(fullResponse);
          },
          { max_tokens: 250 }
        );
      }

      console.log("Received full response from OpenAI:", fullResponse);

      // Save AI response to DynamoDB
      const aiMessageId = `${sessionId}_msg_${messages.length + 2}`;
      await putMessage({
        id: aiMessageId,
        name: avatarName,
        message: fullResponse,
        createdAt: new Date().toISOString(),
        avatarid: sessionId,
        isUser: false,
        role: "assistant",
        summaryId: summaryId, // Link to the summary if we have one
      });

      console.log("AI response saved to DynamoDB with ID:", aiMessageId);

      // Notify parent component about bot response if callback provided
      if (onBotResponse) {
        console.log(
          "Calling onBotResponse with full response, length:",
          fullResponse.length
        );
        console.log(
          "Response content:",
          fullResponse.substring(0, 50) +
            (fullResponse.length > 50 ? "..." : "")
        );
        console.log(
          "Is onBotResponse a function?",
          typeof onBotResponse === "function"
        );
        onBotResponse(fullResponse);
      } else {
        console.warn(
          "onBotResponse callback is not provided, messages won't update in Preview!"
        );
      }

      // Generate summary if we have enough new messages since last summary
      const currentMsgCount = messages.length + 2; // +2 for the new user and AI messages
      const messagesSinceLastSummary =
        currentMsgCount - lastSummarizedMsgCountRef.current;

      if (messagesSinceLastSummary >= 10 && !isSummarizingRef.current) {
        generateConversationSummaryAsync(sessionId);
        lastSummarizedMsgCountRef.current = currentMsgCount;
      }

      console.log("handleGPTResponse complete - response processing finished");
    } catch (error) {
      console.error("Error in GPT conversation:", error);

      // Even in case of error, notify parent that processing is complete
      if (onBotResponse) {
        const errorMessage =
          "Sorry, I couldn't process that message. Please try again.";
        console.log("Calling onBotResponse with error message");
        onBotResponse(errorMessage);
      }
    } finally {
      setIsTyping(false);
    }
  };

  // Generate and save conversation summary
  const generateConversationSummaryAsync = async (conversationId: string) => {
    // Set flag to prevent multiple summaries being generated at once
    if (isSummarizingRef.current) return;
    isSummarizingRef.current = true;

    try {
      // Get all messages for this conversation
      const allMessages = await getMessagesByAvatarId(conversationId);

      // Format messages for OpenAI
      const formattedMessages = allMessages.map((msg) => ({
        role: msg.isUser ? "user" : "assistant",
        content: msg.message,
      }));

      // Generate summary
      const summary = await generateConversationSummary(formattedMessages);

      // Save summary to DynamoDB
      const summaryId = `${conversationId}_summary_${Date.now()}`;
      const savedSummary = await saveSummary({
        id: summaryId,
        conversationId,
        content: summary,
        lastMessageId: allMessages[allMessages.length - 1].id,
        messageCount: allMessages.length,
      });

      // Update all messages to reference this summary
      await updateMessagesWithSummaryId(conversationId, summaryId);

      console.log("Generated and saved conversation summary:", savedSummary.id);
    } catch (error) {
      console.error("Error generating conversation summary:", error);
    } finally {
      isSummarizingRef.current = false;
    }
  };

  // Voice input function
  const startVoiceInput = () => {
    if (typeof window === "undefined") {
      console.error("Window is not available in this environment");
      return;
    }

    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;

      // Stop any existing recognition instance
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        return;
      }

      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.continuous = false;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        const speechResult = event.results[0][0].transcript;
        setMessageInput(messageInput + speechResult);
      };

      recognition.onerror = (event) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognition.start();
    } else {
      alert(
        "Speech recognition is not supported in your browser. Please type your message instead."
      );
    }
  };

  // Format timestamp in a user-friendly way (like Google Meet)
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="p-3 border-b border-gray-200 flex justify-between items-center bg-gray-50">
        <h3 className="text-base font-medium text-gray-800">
          Chat with {avatarName}
        </h3>
        <button className="text-gray-500 hover:text-gray-700">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>

      {/* Message area */}
      <div
        ref={conversationRef}
        className="flex-grow p-4 overflow-y-auto space-y-4"
        style={{ height: "calc(100vh - 190px)" }}
        key={`message-list-${messages.length}`}
      >
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500 text-center">
            <div>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-12 w-12 mx-auto mb-3 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
              <p>No messages yet</p>
              <p className="text-sm mt-1">
                Messages sent here are only visible to people in this call
              </p>
            </div>
          </div>
        ) : (
          messages.map((message, index) => {
            console.log(
              `Rendering message ${index + 1}/${messages.length}:`,
              message
            );
            return (
              <div key={message.id} className="flex flex-col">
                {/* Sender info */}
                <div className="flex items-center mb-1">
                  <span className="font-medium text-sm text-gray-800">
                    {message.isUser
                      ? `You${personName ? ` (${personName})` : ""}`
                      : avatarName}
                  </span>
                  <span className="text-xs text-gray-500 ml-2">
                    {formatTime(new Date(message.createdAt))}
                  </span>
                </div>

                {/* Message content */}
                <div
                  className={`rounded-lg p-3 max-w-[90%] ${
                    message.isUser
                      ? "bg-blue-100 text-blue-900"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">
                    {message.content}
                  </p>
                </div>
              </div>
            );
          })
        )}

        {/* AI Typing Indicator */}
        {isTyping && typingMessage && (
          <div className="flex flex-col">
            <div className="flex items-center mb-1">
              <span className="font-medium text-sm text-gray-800">
                {avatarName}
              </span>
              <span className="text-xs text-gray-500 ml-2">
                {formatTime(new Date())}
              </span>
            </div>
            <div className="rounded-lg p-3 bg-gray-100 text-gray-800 max-w-[90%]">
              <p className="text-sm whitespace-pre-wrap">{typingMessage}</p>
            </div>
          </div>
        )}

        {/* Processing Indicator */}
        {isProcessing && !isTyping && (
          <div className="flex flex-col">
            <div className="flex items-center mb-1">
              <span className="font-medium text-sm text-gray-800">
                {avatarName}
              </span>
              <span className="text-xs text-gray-500 ml-2">
                {formatTime(new Date())}
              </span>
            </div>
            <div className="rounded-lg p-3 bg-gray-100 text-gray-800 max-w-[90%]">
              <div className="flex items-center space-x-2">
                <Loader2 className="h-4 w-4 animate-spin text-gray-600" />
                <p className="text-sm">Typing...</p>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Message input */}
      <div className="border-t border-gray-200 p-3 bg-white">
        <form onSubmit={handleSubmit} className="flex items-center space-x-2">
          <Input
            type="text"
            placeholder="Send a message to everyone"
            className="flex-grow py-2 px-4 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            disabled={isProcessing || isTyping}
          />
          <Button
            type="submit"
            className={`p-2 rounded-full ${
              !messageInput.trim() || isProcessing || isTyping
                ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                : "bg-blue-500 hover:bg-blue-600 text-white"
            } transition-colors`}
            disabled={isProcessing || !messageInput.trim() || isTyping}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </Button>
        </form>
        <div className="mt-2 flex justify-between items-center text-xs text-neutral-500">
          <div>
            <Button
              type="button"
              variant={isListening ? "default" : "ghost"}
              size="sm"
              className={`transition-colors ${
                isListening
                  ? "bg-blue-500 text-white hover:bg-blue-600"
                  : "hover:text-primary"
              }`}
              onClick={startVoiceInput}
              disabled={isProcessing || isTyping}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className={`h-4 w-4 mr-1 ${isListening ? "animate-pulse" : ""}`}
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z"
                  clipRule="evenodd"
                />
              </svg>
              {isListening ? "Listening..." : "Voice Input"}
            </Button>
          </div>
          <div>
            <span className="text-info">
              This is an AI representation, not the actual person
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
