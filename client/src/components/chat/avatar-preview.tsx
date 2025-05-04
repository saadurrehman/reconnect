import { useState, useEffect } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

interface AvatarPreviewProps {
  name: string;
  // createdAt: Date;
  personalityTraits: {
    humor: number;
    expressiveness: number;
    warmth: number;
  };
  memoryTopics: string[];
  // onModifyClick: () => void;
}

export default function AvatarPreview({
  name,
  // createdAt,
  personalityTraits,
  memoryTopics,
  // onModifyClick
}: AvatarPreviewProps) {
  const [speechText, setSpeechText] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    }).format(date);
  };

  // Randomly select a message for the avatar to speak when the component loads
  useEffect(() => {
    const greetings = [
      `Hello, I'm ${name}. It's nice to connect with you.`,
      `Welcome back! I'm here whenever you want to talk.`,
      `I'm ready to chat about anything you'd like to discuss.`,
      `It's good to see you. How can I help you today?`,
      `I've been waiting to talk with you. How are you feeling?`
    ];
    
    const randomGreeting = greetings[Math.floor(Math.random() * greetings.length)];
    setSpeechText(randomGreeting);
    
    // Simulate the avatar speaking by cycling the text
    const speakInterval = setInterval(() => {
      setIsSpeaking(prev => !prev);
    }, 1500);
    
    return () => clearInterval(speakInterval);
  }, [name]);

  return (
    <div className="bg-white rounded-xl shadow-soft overflow-hidden h-full flex flex-col">
      <div className="p-6 flex-grow">
        {/* <div className="flex items-center mb-6">
          <div className="h-12 w-12 rounded-full bg-accent flex items-center justify-center text-white text-lg">
            <i className="ri-user-heart-line"></i>
          </div>
          <div className="ml-4">
            <h3 className="text-lg font-medium text-neutral-800">{name}</h3>
            <p className="text-sm text-neutral-500">Created on {formatDate(createdAt)}</p>
          </div>
        </div> */}
        
        <div className="space-y-4">
          <div className="avatar-placeholder rounded-lg h-48 overflow-hidden relative">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="h-20 w-20 mx-auto rounded-full bg-accent flex items-center justify-center text-white text-3xl relative">
                  <i className="ri-user-heart-line"></i>
                  
                  {/* Speech bubble for the avatar */}
                  {speechText && (
                    <div className="absolute top-[-65px] left-[-100px] w-[220px] bg-white p-3 rounded-lg shadow-md text-sm text-neutral-800 bubble-speech">
                      <p className="text-xs">{speechText}</p>
                      {isSpeaking && <span className="animate-pulse">...</span>}
                    </div>
                  )}
                </div>
                <p className="text-neutral-600 mt-3">Avatar Preview</p>
              </div>
            </div>
          </div>
          
          <div className="border-t border-neutral-200 pt-4">
            <h4 className="text-sm font-medium text-neutral-700 mb-3">Personality Profile</h4>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-xs text-neutral-500">Humor Level</span>
                <div className="flex space-x-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div 
                      key={`humor-${i}`}
                      className={`h-2 w-6 ${i < personalityTraits.humor ? 'bg-accent' : 'bg-neutral-200'} rounded`}
                    ></div>
                  ))}
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-neutral-500">Expressiveness</span>
                <div className="flex space-x-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div 
                      key={`express-${i}`}
                      className={`h-2 w-6 ${i < personalityTraits.expressiveness ? 'bg-accent' : 'bg-neutral-200'} rounded`}
                    ></div>
                  ))}
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-neutral-500">Warmth</span>
                <div className="flex space-x-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div 
                      key={`warmth-${i}`}
                      className={`h-2 w-6 ${i < personalityTraits.warmth ? 'bg-accent' : 'bg-neutral-200'} rounded`}
                    ></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          
          <div className="border-t border-neutral-200 pt-4">
            <h4 className="text-sm font-medium text-neutral-700 mb-3">Memory Access</h4>
            <div className="space-y-2 text-xs">
              {memoryTopics.length > 0 ? (
                memoryTopics.map((topic, index) => (
                  <div key={index} className="flex justify-between items-center">
                    <span className="text-neutral-600">{topic}</span>
                    <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded-full">Included</span>
                  </div>
                ))
              ) : (
                <p className="text-neutral-500">No specific memory topics included</p>
              )}
            </div>
          </div>
        </div>
      </div>
      
      <div className="bg-neutral-50 p-4 border-t border-neutral-200">
        <Button 
          className="w-full py-2 px-4 bg-primary hover:bg-primary-dark text-white rounded-lg transition duration-200 flex items-center justify-center"
          onClick={onModifyClick}
        >
          <i className="ri-settings-3-line mr-2"></i> Modify Avatar
        </Button>
      </div>
    </div>
  );
}
