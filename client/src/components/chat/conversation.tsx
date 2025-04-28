import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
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
  avatarName = "Saad",
  isProcessing = false,
  onSendMessage,
}: ConversationProps) {
  const [messageInput, setMessageInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const conversationRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (messageInput.trim() && !isProcessing) {
      onSendMessage(messageInput);
      setMessageInput("");
    }
  };

  const startVoiceInput = () => {
    debugger;
    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();

      recognition.lang = "en-US";
      recognition.interimResults = false;

      recognition.onresult = (event) => {
        const speechResult = event.results[0][0].transcript;
        setMessageInput(messageInput + speechResult);
      };

      recognition.start();
    } else {
      alert(
        "Speech recognition is not supported in your browser. Please type your message instead."
      );
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-soft flex flex-col overflow-hidden h-full">
      <div className="p-4 border-b border-neutral-200 flex items-center justify-between">
        <div className="flex items-center">
          <div className="h-10 w-10 rounded-full bg-accent flex items-center justify-center text-white">
            <i className="ri-user-heart-line"></i>
          </div>
          <div className="ml-3">
            <h3 className="text-base font-medium text-neutral-800">
              {avatarName}
            </h3>
            <p className="text-xs text-neutral-500">
              <span className="inline-block h-2 w-2 rounded-full bg-green-500 mr-1"></span>
              Active now
            </p>
          </div>
        </div>
        <div>
          <button className="text-neutral-500 hover:text-neutral-700">
            <i className="ri-more-2-fill"></i>
          </button>
        </div>
      </div>

      <div
        ref={conversationRef}
        className="flex-grow p-4 overflow-y-auto bg-neutral-50 space-y-4"
        style={{ height: "400px" }}
      >
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.isUser ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`conversation-bubble ${
                message.isUser ? "user-bubble" : "ai-bubble"
              } p-3`}
            >
              <p>{message.content}</p>
            </div>
          </div>
        ))}

        {isProcessing && (
          <div className="flex justify-start">
            <div className="conversation-bubble ai-bubble p-3">
              <div className="flex items-center space-x-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <p>Thinking...</p>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-neutral-200 bg-white"
      >
        <div className="flex">
          <Input
            type="text"
            placeholder="Type your message..."
            className="flex-grow py-2 px-4 border border-neutral-300 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition"
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            disabled={isProcessing}
          />
          <Button
            type="submit"
            className="ml-2 bg-primary hover:bg-primary-dark text-white py-2 px-4 rounded-r-lg transition duration-200 flex items-center"
            disabled={isProcessing || !messageInput.trim()}
          >
            <i className="ri-send-plane-line mr-2"></i> Send
          </Button>
        </div>
        <div className="mt-2 flex justify-between items-center text-xs text-neutral-500">
          <div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="hover:text-primary transition"
              onClick={startVoiceInput}
            >
              <i className="ri-mic-line mr-1"></i> Voice Input
            </Button>
          </div>
          <div>
            <span className="text-info">
              This is an AI representation, not the actual person
            </span>
          </div>
        </div>
      </form>
    </div>
  );
}
