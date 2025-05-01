import Conversation from "@/components/chat/conversation";
import { useState, useRef, useEffect } from "react";
import Webcam from "react-webcam";
import { v4 as uuidv4 } from "uuid";
import { generatePersonalizedGreeting } from "@/lib/queryLlm";
import { putMessage, getMessagesByAvatarId } from "@/lib/dynamo-service";
import { createMessagesTable } from "@/lib/dynamo-service";
import { createSummaryTable } from "@/lib/summary-service";

export default function Preview() {
  const videoUrl = localStorage.getItem("video") || "";
  const animationUrl = localStorage.getItem("animationUrl") || "";
  const avatarName =
    localStorage.getItem("name") ||
    localStorage.getItem("avatarName") ||
    "AI";
  const biography = localStorage.getItem("biography") || "";
  const personName = localStorage.getItem("personName") || "";

  const history = localStorage.getItem("history") || "";
  const relation = localStorage.getItem("relation") || "";
  const personalityTraits = JSON.parse(
    localStorage.getItem("personalityTraits") ||
      '{"humor": 3, "expressiveness": 3, "warmth": 3}'
  );
  const memoryTopics = JSON.parse(localStorage.getItem("memoryTopics") || "{}");
  const memoryDetails = localStorage.getItem("memoryDetails") || "";

  const webcamRef = useRef<Webcam>(null);
  const [isWebcamActive, setIsWebcamActive] = useState(true);
  const [isVideoEnded, setIsVideoEnded] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(true);
  const [sessionId, setSessionId] = useState<string>("");
  const [messages, setMessages] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  // Debug localStorage values on component mount
  useEffect(() => {
    console.log(
      "Avatar Name:",
      localStorage.getItem("name"),
      localStorage.getItem("avatarName")
    );
    console.log("Person Name:", localStorage.getItem("personName"));
    console.log("Relation:", localStorage.getItem("relation"));

    // Ensure avatarName is consistently stored across localStorage keys
    if (avatarName) {
      if (!localStorage.getItem("name")) {
        localStorage.setItem("name", avatarName);
      }
      if (!localStorage.getItem("avatarName")) {
        localStorage.setItem("avatarName", avatarName);
      }
    }
  }, [avatarName]);

  // Debug localStorage values
  useEffect(() => {
    console.log("Debug localStorage values:");
    console.log(
      "- avatarName:",
      localStorage.getItem("name") || localStorage.getItem("avatarName")
    );
    console.log("- personName:", localStorage.getItem("personName"));
    console.log("- sessionId:", localStorage.getItem("chatSessionId"));
    console.log("- relation:", localStorage.getItem("relation"));
  }, []);

  // Create necessary DynamoDB tables on component mount
  useEffect(() => {
    const createTables = async () => {
      try {
        await createMessagesTable();
        await createSummaryTable();
      } catch (error) {
        console.error("Error creating tables:", error);
      }
    };

    createTables();
  }, []);

  // Initialize chat session and load messages
  useEffect(() => {
    const initializeChat = async () => {
      setIsInitializing(true);
      console.log("Initializing chat session...");

      try {
        // Check if we have a session ID in localStorage
        let currentSessionId = localStorage.getItem("chatSessionId");

        // If no session ID, create one
        if (!currentSessionId) {
          currentSessionId = uuidv4();
          localStorage.setItem("chatSessionId", currentSessionId);
          console.log("Created new session ID:", currentSessionId);
        } else {
          console.log("Using existing session ID:", currentSessionId);
        }

        setSessionId(currentSessionId);

        // Attempt to load existing messages
        console.log("Loading messages for session ID:", currentSessionId);
        const existingMessages = await getMessagesByAvatarId(currentSessionId);
        console.log(
          "Retrieved messages from DynamoDB:",
          existingMessages?.length || 0
        );

        if (existingMessages && existingMessages.length > 0) {
          // Convert to the format expected by the Conversation component
          const formattedMessages = existingMessages.map((msg, index) => ({
            id: index + 1,
            content: msg.message,
            isUser: !!msg.isUser,
            createdAt: new Date(msg.createdAt || new Date()),
          }));

          console.log("Setting formatted messages:", formattedMessages.length);
          setMessages(formattedMessages);
        } else {
          // Generate a personalized greeting and save it as the first message
          console.log("No existing messages found, generating greeting");
          const avatarContext = getAvatarContext();

          console.log("Generated avatar context for greeting");
          const greeting = await generatePersonalizedGreeting(
            avatarName,
            personName || "there",
            avatarContext
          );
          console.log("Generated greeting:", greeting);

          const initialMessage = {
            id: 1,
            content: greeting,
            isUser: false,
            createdAt: new Date(),
          };

          setMessages([initialMessage]);
          console.log("Set initial greeting message");

          // Save to DynamoDB
          await putMessage({
            id: `${currentSessionId}_msg_1`,
            name: avatarName,
            message: greeting,
            createdAt: new Date().toISOString(),
            avatarid: currentSessionId,
            isUser: false,
            role: "assistant",
          });
          console.log("Saved greeting to DynamoDB");
        }
      } catch (error) {
        console.error("Error initializing chat:", error);

        // Fallback greeting
        const fallbackMessage = {
          id: 1,
          content: `Hello${
            personName ? ` ${personName}` : ""
          }! I'm ${avatarName}. It's nice to connect with you today.`,
          isUser: false,
          createdAt: new Date(),
        };
        console.log("Using fallback greeting:", fallbackMessage.content);
        setMessages([fallbackMessage]);
      } finally {
        setIsInitializing(false);
        console.log("Chat initialization complete");
      }
    };

    initializeChat();
  }, []);

  // Debug hook to monitor message state changes
  useEffect(() => {
    console.log(
      "Messages state updated in Preview:",
      messages.length,
      "messages"
    );
    if (messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      console.log("Latest message:", lastMessage);

      // Check if this is a bot message being added
      if (!lastMessage.isUser) {
        console.log(
          "BOT MESSAGE ADDED TO STATE:",
          lastMessage.content.substring(0, 50) +
            (lastMessage.content.length > 50 ? "..." : "")
        );
      }
    }
  }, [messages]);

  // Toggle chat panel open/close
  const toggleChat = () => {
    setIsChatOpen(!isChatOpen);
  };

  // Handle sending chat messages
  const handleSendMessage = (content: string) => {
    console.log(
      "Sending message in Preview:",
      content.substring(0, 50) + "..."
    );

    // Add user message to state in Preview component
    const userMessage = {
      id: messages.length + 1,
      content,
      isUser: true,
      createdAt: new Date(),
    };

    console.log("Adding user message to state:", userMessage);
    setMessages((prevMessages) => [...prevMessages, userMessage]);

    // Show processing indicator until we get a response from the bot
    setIsProcessing(true);
    console.log("Message sent, isProcessing set to true");
  };

  // Callback to handle bot responses and update messages
  const handleBotResponse = async (response: string) => {
    console.log(
      "Received bot response in Preview:",
      response.substring(0, 50) + "..."
    );

    // Create the bot message object
    const botMessage = {
      id: messages.length + 1,
      content: response,
      isUser: false,
      createdAt: new Date(),
    };

    // Explicitly update the messages state by creating a new array
    const updatedMessages = [...messages, botMessage];
    console.log(
      "Setting messages state with updated array:",
      updatedMessages.length,
      "messages"
    );

    // Use the setState function directly
    setMessages(updatedMessages);

    // Stop showing the processing indicator
    setIsProcessing(false);
    console.log("Message processing complete, isProcessing set to false");
  };

  // Create avatar context for context-aware responses
  const getAvatarContext = () => {
    return `
      IDENTITY AND BACKGROUND:
      Name: ${avatarName}
      Biography: ${biography}
      
      PERSONALITY TRAITS: 
      - Humor level: ${personalityTraits.humor}/5 ${
      personalityTraits.humor >= 4
        ? "(very humorous)"
        : personalityTraits.humor <= 2
        ? "(quite serious)"
        : "(moderate sense of humor)"
    }
      - Expressiveness: ${personalityTraits.expressiveness}/5 ${
      personalityTraits.expressiveness >= 4
        ? "(very expressive)"
        : personalityTraits.expressiveness <= 2
        ? "(quite reserved)"
        : "(moderately expressive)"
    }
      - Warmth: ${personalityTraits.warmth}/5 ${
      personalityTraits.warmth >= 4
        ? "(very warm and affectionate)"
        : personalityTraits.warmth <= 2
        ? "(more formal and reserved)"
        : "(moderately warm)"
    }
      
      RELATIONSHIP WITH USER:
      - User's name: ${personName}
      - Relationship type: I am the ${relation} of ${personName}
      - Our shared memories and history: ${history}
      
      MEMORY DETAILS:
      ${memoryDetails}
      
      TOPICS I KNOW ABOUT:
      ${Object.entries(memoryTopics)
        .filter(([_, value]) => value)
        .map(([key]) => `- ${key.replace(/([A-Z])/g, " $1").trim()}`)
        .join("\n      ")}
      
      INTERACTION GUIDANCE:
      - Remember that I am speaking directly to ${personName}, with whom I have a ${relation} relationship
      - My responses should reflect our relationship history and shared memories
      - I should maintain my unique personality traits in all responses
      - If asked about something outside my experiences, I should naturally say I don't recall rather than making things up
    `;
  };

  return (
    <div className="h-screen bg-[#202124] flex flex-col">
      {/* Debug Panel (visible only in development) */}
      {process.env.NODE_ENV !== "production" && (
        <div
          className="bg-black text-green-400 p-2 text-xs overflow-auto max-h-32"
          style={{ fontFamily: "monospace" }}
        >
          <div>Debug Info:</div>
          <div>Messages count: {messages.length}</div>
          <div>Session ID: {sessionId}</div>
          <div>Avatar Name: {avatarName}</div>
          <div>Person Name: {personName}</div>
          <div>isProcessing: {isProcessing ? "true" : "false"}</div>
          <div>
            Last message:{" "}
            {messages.length > 0
              ? `${
                  messages[messages.length - 1].isUser ? "User" : "Bot"
                }: ${messages[messages.length - 1].content.substring(0, 50)}...`
              : "none"}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-grow flex overflow-hidden relative">
        {/* Video Grid - Takes up most of the space */}
        <div
          className={`flex-grow ${
            isChatOpen ? "mr-80" : ""
          } p-4 flex transition-all duration-300`}
        >
          <div className="flex w-full h-full max-h-[90vh]">
            {/* Avatar Video - Left side (50%) */}
            <div className="relative rounded-lg overflow-hidden bg-black w-1/2 h-full flex items-center justify-center mr-2">
              <video
                key={videoUrl}
                src={videoUrl}
                controls
                autoPlay
                className={`w-full h-full object-contain transition-opacity duration-500 ${
                  isVideoEnded ? "opacity-0" : "opacity-100"
                }`}
                onEnded={() => {
                  setIsVideoEnded(true);
                }}
                onError={(e) => {
                  console.error("Video error:", e);
                }}
              />

              {isVideoEnded && (
                <video
                  key={animationUrl}
                  src={animationUrl}
                  autoPlay
                  loop
                  muted
                  className="absolute top-0 left-0 w-full h-full object-contain opacity-100 transition-opacity duration-500"
                  onError={(e) => {
                    console.error("Animation error:", e);
                  }}
                />
              )}

              <div className="absolute bottom-4 left-4 text-white bg-black bg-opacity-60 px-2 py-1 rounded-lg text-sm flex items-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 mr-1"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>{avatarName}</span>
              </div>
            </div>

            {/* Webcam - Right side (50%) */}
            <div className="relative rounded-lg overflow-hidden bg-[#3c4043] w-1/2 h-full flex items-center justify-center ml-2">
              {isWebcamActive ? (
                <Webcam
                  ref={webcamRef}
                  audio={false}
                  screenshotFormat="image/jpeg"
                  className="w-full h-full object-cover"
                  videoConstraints={{
                    width: 1280,
                    height: 720,
                    facingMode: "user",
                  }}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#3c4043]">
                  <div className="text-white text-center">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-16 w-16 mx-auto mb-2 text-gray-500"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                    <p>Camera is off</p>
                  </div>
                </div>
              )}

              <div className="absolute bottom-4 left-4 text-white bg-black bg-opacity-60 px-2 py-1 rounded-lg text-sm flex items-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 mr-1"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>You{personName ? ` (${personName})` : ""}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Chat Panel - Right sidebar */}
        <div
          className={`w-80 bg-white border-l border-[#3c4043] flex flex-col h-full absolute right-0 top-0 bottom-0 z-10 transition-transform duration-300 ${
            isChatOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          {isInitializing ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
                <p className="mt-4 text-gray-600">
                  Initializing conversation...
                </p>
              </div>
            </div>
          ) : (
            <Conversation
              messages={messages}
              avatarName={avatarName}
              personName={personName}
              isProcessing={isProcessing}
              onSendMessage={handleSendMessage}
              onBotResponse={handleBotResponse}
              sessionId={sessionId}
              avatarContext={getAvatarContext()}
            />
          )}
        </div>

        {/* Chat toggle button - floating */}
        <button
          onClick={toggleChat}
          className={`absolute bottom-6 right-6 p-3 rounded-full shadow-lg z-20 ${
            isChatOpen
              ? "bg-[#8ab4f8] text-[#202124]"
              : "bg-[#3c4043] hover:bg-[#4a4d51] text-white"
          }`}
          title="Toggle chat"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
