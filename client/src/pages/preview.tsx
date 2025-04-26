import { useRoute, useLocation } from "wouter";

export default function Preview() {
  const videoUrl = localStorage.getItem("video") || "";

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
        <video
          key={videoUrl} // Add key to force re-render when URL changes
          src={videoUrl}
          controls
          autoPlay
          className="w-full max-w-md mt-4 rounded-lg shadow-md"
          onError={(e) => {
            console.error("Video error:", e);
          }}
        />
      
          </div>
        </div>
      </div>
    </section>
  );
}
