import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";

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
}

export default function Conversation({
  messages = [],
  avatarName = "ReConnection",
  isProcessing = false,
  onSendMessage,
}: ConversationProps) {
  const [messageInput, setMessageInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // Cleanup recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (messageInput.trim() && !isProcessing) {
      onSendMessage(messageInput);
      setMessageInput("");
    }
  };

  // Voice input function
  const startVoiceInput = () => {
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
          In-call messages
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
          messages.map((message, index) => (
            <div key={message.id} className="flex flex-col">
              {/* Sender info */}
              <div className="flex items-center mb-1">
                <span className="font-medium text-sm text-gray-800">
                  {message.isUser ? "You" : avatarName}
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
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              </div>
            </div>
          ))
        )}

        {isProcessing && (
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
            disabled={isProcessing}
          />
          <Button
            type="submit"
            className={`p-2 rounded-full ${
              !messageInput.trim() || isProcessing
                ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                : "bg-blue-500 hover:bg-blue-600 text-white"
            } transition-colors`}
            disabled={isProcessing || !messageInput.trim()}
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
