import { useState, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import PhotoUpload from "@/components/create-avatar/photo-upload";
import AudioUpload from "@/components/create-avatar/audio-upload";
import ContextForm from "@/components/create-avatar/context-form";
import Review from "@/components/create-avatar/review";
import { generateAvatar, generateAvatarWithAnimation } from "@/lib/openai";
import VideoCreator from "@/components/create-avatar/video-creator";
import { relations } from "drizzle-orm";

// Define step types for type safety
type Step = "photos" | "voice" | "context" | "review";

export default function CreateAvatar() {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();

  // Step state
  const [currentStep, setCurrentStep] = useState<Step>("photos");

  // Form data state
  const [photoFront, setPhotoFront] = useState<File | null>(null);

  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);

  const [personalityData, setPersonalityData] = useState<any>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Added state for talk ID - to pass to VideoCreator
  const [currentTalkId, setCurrentTalkId] = useState<string | null>("");
  const [currentAnimationId, setCurrentAnimationId] = useState<string>("");

  // Preview URLs for uploaded files
  const [photoFrontUrl, setPhotoFrontUrl] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  // Handle file uploads
  const handlePhotoFrontChange = useCallback((file: File) => {
    setPhotoFront(file);
    setPhotoFrontUrl(URL.createObjectURL(file));
  }, []);

  const handleAudioRecorded = useCallback((blob: Blob) => {
    if (blob.size > 0) {
      setAudioBlob(blob);
      setAudioUrl(URL.createObjectURL(blob));
    } else {
      setAudioBlob(null);
      setAudioUrl(null);
    }
  }, []);

  // Handle navigation between steps
  const goToNextStep = useCallback(() => {
    if (currentStep === "photos") {
      setCurrentStep("voice");
    } else if (currentStep === "voice") {
      setCurrentStep("context");
    } else if (currentStep === "context") {
      setCurrentStep("review");
    }
  }, [currentStep]);

  const goToPreviousStep = useCallback(() => {
    if (currentStep === "voice") {
      setCurrentStep("photos");
    } else if (currentStep === "context") {
      setCurrentStep("voice");
    } else if (currentStep === "review") {
      setCurrentStep("context");
    }
  }, [currentStep]);

  // Handle personality form submission
  // all values stored in data
  const handlePersonalitySubmit = (data: any) => {
    setPersonalityData(data);
    localStorage.setItem("name", data.name);
    localStorage.setItem("avatarName", data.name);
    localStorage.setItem("personName", data.personName);
    localStorage.setItem("relation", data.relation);
    localStorage.setItem("history", data.history);
    localStorage.setItem("biography", data.biography);
    localStorage.setItem("memoryTopics", JSON.stringify(data.memoryTopics));
    localStorage.setItem("memoryDetails", data.memoryDetails);
    localStorage.setItem(
      "personalityTraits",
      JSON.stringify(data.personalityTraits)
    );
    localStorage.setItem("isDeceased", data.isDeceased);
    localStorage.setItem("gender", data.gender);
    const storedData = {
      name: localStorage.getItem("name"),
      avatarName: localStorage.getItem("avatarName"),
      personName: localStorage.getItem("personName"),
      relation: localStorage.getItem("relation"),
      history: localStorage.getItem("history"),
      biography: localStorage.getItem("biography"),
      memoryTopics: JSON.parse(localStorage.getItem("memoryTopics") || "{}"),
      memoryDetails: localStorage.getItem("memoryDetails"),
      personalityTraits: JSON.parse(
        localStorage.getItem("personalityTraits") || "{}"
      ),
      gender: localStorage.getItem("gender"),
      isDeceased: localStorage.getItem("isDeceased"),
    };
    console.log("Create avartar tsx Stored Data:", storedData);
    //before create avatar button is clicked
    console.log("Personality Data in create-avatar.tsx: ", data);
    console.log("Personality STATE  ", personalityData);
    goToNextStep();
  };

  // Handle final submission
  const handleCreateAvatar = async () => {
    if (!photoFront || !personalityData) {
      toast({
        title: "Missing Information",
        description:
          "Please complete all required fields to create your avatar.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Convert files to base64 for sending to API
      const photoFrontBase64 = await fileToBase64(photoFront);
      const audioBase64 = audioBlob ? await blobToBase64(audioBlob) : "";

      // Log sizes to help debug potential issues
      console.log("Photo Front size (bytes):", photoFrontBase64.length * 0.75); // Approx size in bytes

      toast({
        title: "Processing",
        description: "Creating your AI avatar. This may take a moment...",
      });

      const result = await generateAvatarWithAnimation({
        name: localStorage.getItem("name") || "",
        photoFront: photoFrontBase64,
        voiceRecording: audioBase64,
        biography: localStorage.getItem("biography") || "",
        personalityTraits: JSON.parse(
          localStorage.getItem("personalityTraits") || "{}"
        ),
        memories: {
          topics: JSON.parse(localStorage.getItem("memoryTopics") || "{}"),
          details: localStorage.getItem("memoryDetails") || "",
        },
        gender: localStorage.getItem("gender") || "male",
        isDeceased:
          localStorage.getItem("isDeceased")?.toLowerCase() === "true" || true,
      });

      if (
        result.success &&
        (result.talkId || result.avatarId) &&
        result.animationId
      ) {
        // We could have either talkId or avatarId depending on implementation
        const id = result.talkId || result.avatarId || "";

        // Store the talk ID to pass to VideoCreator
        setCurrentTalkId(id);
        setCurrentAnimationId(result.animationId);

        toast({
          title: "Avatar Created!",
          description:
            "Your AI avatar has been successfully created. Processing video...",
        });

        // We don't navigate away immediately - we'll wait for the video to be ready
        // The VideoCreator component will poll for the video URL
      } else {
        throw new Error(result.error || "Failed to create avatar");
      }
    } catch (error) {
      console.error("Error creating avatar:", error);

      // Provide more specific error message based on common issues
      let errorMessage =
        error instanceof Error
          ? error.message
          : "An unexpected error occurred.";

      // Check for common error patterns
      if (
        errorMessage.includes("network") ||
        errorMessage.includes("timeout")
      ) {
        errorMessage =
          "Network error: Please check your internet connection and try again.";
      } else if (
        errorMessage.toLowerCase().includes("unauthorized") ||
        errorMessage.includes("auth")
      ) {
        errorMessage =
          "Authorization error: The service token may have expired.";
      } else if (
        errorMessage.includes("too large") ||
        errorMessage.includes("size")
      ) {
        errorMessage =
          "The image size is too large. Please try a smaller image.";
      } else if (errorMessage.includes("format")) {
        errorMessage = "Unsupported image format. Please use JPEG or PNG.";
      }

      toast({
        title: "Creation Failed",
        description: errorMessage,
        variant: "destructive",
        duration: 6000, // Show longer for error messages
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper functions for file conversion
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        if (typeof reader.result === "string") {
          // Remove the data URL prefix (e.g., "data:image/jpeg;base64,")
          const base64 = reader.result.split(",")[1];
          resolve(base64);
        } else {
          reject(new Error("Failed to convert file to base64"));
        }
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onload = () => {
        if (typeof reader.result === "string") {
          // Remove the data URL prefix
          const base64 = reader.result.split(",")[1];
          resolve(base64);
        } else {
          reject(new Error("Failed to convert blob to base64"));
        }
      };
      reader.onerror = (error) => reject(error);
    });
  };

  return (
    <section className="py-16 bg-white">
      <div className="container mx-auto px-4 max-w-5xl">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-serif font-medium text-neutral-800 mb-4">
            Create Your ReConnection
          </h2>
          <p className="text-lg text-neutral-600 max-w-3xl mx-auto">
            Our AI technology carefully crafts a digital representation from
            photos and voice recordings, allowing meaningful conversations that
            honor your loved one's memory.
          </p>
        </div>

        <Card className="bg-neutral-100 rounded-xl p-8 shadow-soft">
          {/* Step Indicator */}
          <div className="flex items-center justify-center mb-8">
            <div className="flex items-center w-full max-w-3xl">
              <div
                className={`flex items-center flex-1 relative ${
                  currentStep === "photos" ? "text-primary" : ""
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full ${
                    currentStep === "photos" ||
                    currentStep === "voice" ||
                    currentStep === "context" ||
                    currentStep === "review"
                      ? "bg-primary text-white"
                      : "bg-neutral-300 text-neutral-600"
                  } flex items-center justify-center font-medium z-10`}
                >
                  1
                </div>
                <div
                  className={`h-1 ${
                    currentStep === "photos" ||
                    currentStep === "voice" ||
                    currentStep === "context" ||
                    currentStep === "review"
                      ? "bg-primary"
                      : "bg-neutral-300"
                  } absolute left-0 right-0 z-0`}
                ></div>
                <span className="absolute whitespace-nowrap mt-16 -ml-4 text-sm font-medium text-neutral-700">
                  Upload Photos
                </span>
              </div>

              <div
                className={`flex items-center flex-1 relative ${
                  currentStep === "voice" ? "text-primary" : ""
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full ${
                    currentStep === "voice" ||
                    currentStep === "context" ||
                    currentStep === "review"
                      ? "bg-primary text-white"
                      : "bg-neutral-300 text-neutral-600"
                  } flex items-center justify-center font-medium z-10`}
                >
                  2
                </div>
                <div
                  className={`h-1 ${
                    currentStep === "voice" ||
                    currentStep === "context" ||
                    currentStep === "review"
                      ? "bg-primary"
                      : "bg-neutral-300"
                  } absolute left-0 right-0 z-0`}
                ></div>
                <span className="absolute whitespace-nowrap mt-16 -ml-4 text-sm font-medium text-neutral-500">
                  Add Voice
                </span>
              </div>

              <div
                className={`flex items-center flex-1 relative ${
                  currentStep === "context" ? "text-primary" : ""
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full ${
                    currentStep === "context" || currentStep === "review"
                      ? "bg-primary text-white"
                      : "bg-neutral-300 text-neutral-600"
                  } flex items-center justify-center font-medium z-10`}
                >
                  3
                </div>
                <div
                  className={`h-1 ${
                    currentStep === "context" || currentStep === "review"
                      ? "bg-primary"
                      : "bg-neutral-300"
                  } absolute left-0 right-0 z-0`}
                ></div>
                <span className="absolute whitespace-nowrap mt-16 -ml-8 text-sm font-medium text-neutral-500">
                  Provide Context
                </span>
              </div>

              <div
                className={`flex items-center relative ${
                  currentStep === "review" ? "text-primary" : ""
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-full ${
                    currentStep === "review"
                      ? "bg-primary text-white"
                      : "bg-neutral-300 text-neutral-600"
                  } flex items-center justify-center font-medium z-10`}
                >
                  4
                </div>
                <span className="absolute whitespace-nowrap mt-16 -ml-4 text-sm font-medium text-neutral-500">
                  Review
                </span>
              </div>
            </div>
          </div>

          <CardContent className="space-y-6">
            {/* Step Content - Photos */}
            {currentStep === "photos" && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-serif text-neutral-800 mb-2">
                    Upload Photos
                  </h3>
                  <p className="text-neutral-600">
                    Please provide 3 different angles of your loved one's face
                    for the best results.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-1">
                  <PhotoUpload
                    label="Front View"
                    description="Direct face view with good lighting"
                    onFileChange={handlePhotoFrontChange}
                    previewUrl={photoFrontUrl}
                  />
                </div>

                <div className="bg-neutral-50 rounded-lg p-4 border border-neutral-200">
                  <div className="flex items-start">
                    <div className="mr-3 mt-1 text-info">
                      <i className="ri-information-line"></i>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-neutral-800">
                        Photo Guidelines
                      </h4>
                      <ul className="text-xs text-neutral-600 mt-1 list-disc pl-4 space-y-1">
                        <li>Clear, well-lit photos without strong shadows</li>
                        <li>Neutral expression or natural smile</li>
                        <li>Ideally from the same time period</li>
                        <li>Minimal obstruction (glasses, hats, etc.)</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    className="bg-primary hover:bg-primary-dark text-white py-2 px-6 rounded-lg transition duration-200"
                    onClick={goToNextStep}
                    disabled={!photoFront} // At least front photo is required
                  >
                    Continue to Voice
                  </button>
                </div>
              </div>
            )}

            {/* Step Content - Voice Recording */}
            {currentStep === "voice" && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-serif text-neutral-800 mb-2">
                    Add Voice Recording
                  </h3>
                  <p className="text-neutral-600">
                    A voice sample helps create a more authentic representation
                    of your loved one.
                  </p>
                </div>

                <AudioUpload
                  onAudioRecorded={handleAudioRecorded}
                  audioUrl={audioUrl}
                />

                <div className="flex justify-between pt-4">
                  <button
                    className="border border-neutral-300 bg-white text-neutral-700 py-2 px-6 rounded-lg transition duration-200"
                    onClick={goToPreviousStep}
                  >
                    Back to Photos
                  </button>

                  <button
                    className="bg-primary hover:bg-primary-dark text-white py-2 px-6 rounded-lg transition duration-200"
                    onClick={goToNextStep}
                  >
                    Continue to Context
                  </button>
                </div>
              </div>
            )}

            {/* Step Content - Context Information */}
            {currentStep === "context" && (
              <div className="space-y-6">
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-serif text-neutral-800 mb-2">
                    Provide Context
                  </h3>
                  <p className="text-neutral-600">
                    Share information about your loved one to help create a
                    meaningful avatar.
                  </p>
                </div>

                <ContextForm onComplete={handlePersonalitySubmit} />

                <div className="flex justify-start pt-4">
                  <button
                    className="border border-neutral-300 bg-white text-neutral-700 py-2 px-6 rounded-lg transition duration-200"
                    onClick={goToPreviousStep}
                  >
                    Back to Voice
                  </button>
                </div>
              </div>
            )}

            {/* Step Content - Review */}
            {currentStep === "review" && personalityData && (
              <>
                <Review
                  name={personalityData.name}
                  personName={personalityData.personName}
                  gender={personalityData.gender}
                  isDeceased={personalityData.isDeceased}
                  biography={personalityData.biography}
                  photoFrontUrl={photoFrontUrl}
                  history={personalityData.history}
                  relation={personalityData.relation}
                  audioUrl={audioUrl}
                  personalityTraits={personalityData.personalityTraits}
                  memoryTopics={personalityData.memoryTopics}
                  onSubmit={handleCreateAvatar}
                  onBack={goToPreviousStep}
                  isSubmitting={isSubmitting}
                />

                {/* Add VideoCreator component to display the video when ready */}
                {currentTalkId && (
                  <div className="mt-8 p-6 bg-white rounded-xl shadow-soft">
                    <h3 className="text-lg font-medium text-neutral-800 mb-4">
                      Avatar Preview
                    </h3>
                    <p className="text-neutral-600 mb-4">
                      Your AI avatar video is being processed. This may take a
                      few moments.
                    </p>

                    <VideoCreator
                      animationId={currentAnimationId}
                      talkId={currentTalkId}
                      className="mt-4"
                      onVideoReady={(url) => {
                        toast({
                          title: "Video Ready!",
                          description: "Your AI avatar video is ready to view.",
                        });
                      }}
                    />

                    {/* Button to continue to chat once avatar is created */}
                    <div className="mt-6 flex justify-center">
                      <button
                        className="bg-primary hover:bg-primary-dark text-white py-2 px-6 rounded-lg transition duration-200"
                        onClick={() =>
                          currentTalkId && setLocation(`/chat/${currentTalkId}`)
                        }
                      >
                        Continue to Chat with Your Avatar
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
