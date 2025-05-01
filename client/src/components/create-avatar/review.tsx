import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useState, useRef } from "react";
import { Loader2 } from "lucide-react";

interface ReviewProps {
  name: string;
  gender: "male" | "female" | "non-binary" | "other";
  personName: string;
  history: string;
  relation: string;
  isDeceased: boolean;
  biography: string;
  photoFrontUrl: string | null;
  audioUrl: string | null;
  personalityTraits: {
    humor: number;
    expressiveness: number;
    warmth: number;
  };
  memoryTopics: {
    childhood: boolean;
    familyTraditions: boolean;
    career: boolean;
    specialEvents: boolean;
    hobbies: boolean;
  };
  onSubmit: () => void;
  onBack: () => void;
  isSubmitting: boolean;
}

export default function Review({
  name,
  personName,
  gender,
  isDeceased,
  biography,
  photoFrontUrl,
  history,
  relation,
  audioUrl,
  personalityTraits,
  memoryTopics,
  onSubmit,
  onBack,
  isSubmitting,
}: ReviewProps) {
  const [showPlayAudio, setShowPlayAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const playAudio = () => {
    if (audioRef.current) {
      audioRef.current.play();
    }
  };

  return (
    <div className="space-y-8">
      <div className="text-center mb-6">
        <h3 className="text-2xl font-serif text-neutral-800 mb-2">
          Review Your Avatar
        </h3>
        <p className="text-neutral-600">
          Please review all information before creating your AI avatar.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl shadow-soft overflow-hidden">
          <div className="p-6">
            <div className="flex items-center mb-6">
              <div className="h-12 w-12 rounded-full bg-accent flex items-center justify-center text-white text-lg">
                <i className="ri-user-heart-line"></i>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-neutral-800">{name}</h3>
                <div className="flex items-center space-x-2 mt-1">
                  <span className="text-xs px-2 py-0.5 bg-neutral-100 text-neutral-600 rounded-full capitalize">
                    {gender}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      isDeceased
                        ? "bg-neutral-200 text-neutral-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {isDeceased ? "Deceased" : "Alive"}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex justify-center mb-4">
                <div className="grid grid-cols-3 gap-2 w-full max-w-xs">
                  {photoFrontUrl && (
                    <div className="aspect-square rounded-md overflow-hidden">
                      <img
                        src={photoFrontUrl}
                        alt="Front view"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>

              {audioUrl && (
                <div className="text-center">
                  {showPlayAudio ? (
                    <audio ref={audioRef} controls className="w-full">
                      <source src={audioUrl} type="audio/webm" />
                      Your browser does not support the audio element.
                    </audio>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setShowPlayAudio(true);
                        setTimeout(playAudio, 100);
                      }}
                    >
                      <i className="ri-play-line mr-2"></i> Play Voice Sample
                    </Button>
                  )}
                </div>
              )}

              <div className="border-t border-neutral-200 pt-4">
                <h4 className="text-sm font-medium text-neutral-700 mb-3">
                  Personality Profile
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-xs text-neutral-500">
                      Humor Level
                    </span>
                    <div className="flex space-x-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <div
                          key={`humor-${i}`}
                          className={`h-2 w-6 ${
                            i < personalityTraits.humor
                              ? "bg-accent"
                              : "bg-neutral-200"
                          } rounded`}
                        ></div>
                      ))}
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-xs text-neutral-500">
                      Expressiveness
                    </span>
                    <div className="flex space-x-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <div
                          key={`express-${i}`}
                          className={`h-2 w-6 ${
                            i < personalityTraits.expressiveness
                              ? "bg-accent"
                              : "bg-neutral-200"
                          } rounded`}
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
                          className={`h-2 w-6 ${
                            i < personalityTraits.warmth
                              ? "bg-accent"
                              : "bg-neutral-200"
                          } rounded`}
                        ></div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-neutral-200 pt-4">
                <h4 className="text-sm font-medium text-neutral-700 mb-3">
                  Memory Access
                </h4>
                <div className="space-y-2 text-xs">
                  {Object.entries(memoryTopics).map(([key, value]) => (
                    <div
                      key={key}
                      className="flex justify-between items-center"
                    >
                      <span className="text-neutral-600">
                        {key
                          .replace(/([A-Z])/g, " $1")
                          .replace(/^./, (str) => str.toUpperCase())}
                      </span>
                      <span
                        className={`${
                          value
                            ? "bg-green-100 text-green-800"
                            : "bg-neutral-100 text-neutral-600"
                        } px-2 py-0.5 rounded-full`}
                      >
                        {value ? "Included" : "Not Included"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-soft overflow-hidden">
          <div className="p-6">
            <h3 className="text-lg font-medium text-neutral-800 mb-4">
              Biography & Memories
            </h3>

            <div className="space-y-6">
            <div>
                <h4 className="text-sm font-medium text-neutral-700 mb-2">
                  Relation of {personName} with {name}
                </h4>
                <p className="text-sm text-neutral-600 bg-neutral-50 p-3 rounded-md">
                  {relation}
                </p>
              </div>
              <div>
                <h4 className="text-sm font-medium text-neutral-700 mb-2">
                  Biography
                </h4>
                <p className="text-sm text-neutral-600 bg-neutral-50 p-3 rounded-md">
                  {biography}
                </p>
              </div>
              <div>
                <h4 className="text-sm font-medium text-neutral-700 mb-2">
                  Memories with the {name}
                </h4>
                <p className="text-sm text-neutral-600 bg-neutral-50 p-3 rounded-md">
                  {history}
                </p>
              </div>
              <div>
                <h4 className="text-sm font-medium text-neutral-700 mb-2">
                  AI Processing Information
                </h4>
                <div className="bg-neutral-50 rounded-md p-3 space-y-4">
                  <div>
                    <p className="text-xs text-neutral-500 mb-1">
                      Photo Analysis:
                    </p>
                    <div className="flex items-center">
                      <div className="h-5 w-5 mr-2">
                        {photoFrontUrl ? (
                          <i className="ri-checkbox-circle-fill text-green-500"></i>
                        ) : (
                          <i className="ri-error-warning-fill text-amber-500"></i>
                        )}
                      </div>
                      <p className="text-sm">
                        {photoFrontUrl
                          ? "All required photos provided"
                          : "Some photos missing (avatar may be limited)"}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-neutral-500 mb-1">
                      Voice Analysis:
                    </p>
                    <div className="flex items-center">
                      <div className="h-5 w-5 mr-2">
                        {audioUrl ? (
                          <i className="ri-checkbox-circle-fill text-green-500"></i>
                        ) : (
                          <i className="ri-error-warning-fill text-amber-500"></i>
                        )}
                      </div>
                      <p className="text-sm">
                        {audioUrl
                          ? "Voice sample provided"
                          : "No voice sample (default voice will be used)"}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-neutral-500 mb-1">
                      Memory Richness:
                    </p>
                    <div className="flex items-center">
                      <div className="h-5 w-5 mr-2">
                        <i className="ri-checkbox-circle-fill text-green-500"></i>
                      </div>
                      <p className="text-sm">Biography and memories provided</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 rounded-md p-4 border border-amber-200">
                <div className="flex items-start">
                  <div className="mr-3 mt-1 text-amber-500">
                    <i className="ri-information-line"></i>
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-amber-800">
                      Important Information
                    </h4>
                    <p className="text-xs text-amber-700 mt-1">
                      This AI avatar is designed to provide comfort and honor
                      the memory of your loved one. While it learns from the
                      information you provide, it is still an AI representation
                      and may not perfectly capture every nuance of the person.
                      The quality of interactions will improve as you provide
                      more context through conversations.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onBack}>
          <i className="ri-arrow-left-line mr-2"></i> Back to Context
        </Button>
        <Button
          className="bg-primary hover:bg-primary-dark text-white"
          onClick={onSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Creating Avatar...
            </>
          ) : (
            <>
              <i className="ri-check-line mr-2"></i> Create Avatar
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
