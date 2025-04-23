import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <>
      {/* Hero Section */}
      <section className="py-16 bg-gradient-to-b from-white to-neutral-100">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="flex flex-col md:flex-row items-center space-y-8 md:space-y-0 md:space-x-12">
            <div className="md:w-1/2 space-y-6">
              <h2 className="text-4xl font-serif font-light leading-tight text-neutral-800">
                Keep the conversation going with those you miss most
              </h2>
              <p className="text-lg text-neutral-600">
                ReConnect uses AI to create conversational avatars of loved ones who have passed, 
                helping you maintain connections and find comfort in their memories.
              </p>
              <div className="pt-4 flex space-x-4">
                <Link href="/create-avatar">
                  <Button className="bg-primary hover:bg-primary-dark text-white py-3 px-6 rounded-lg shadow-soft transition duration-200 flex items-center">
                    <i className="ri-add-line mr-2"></i> Create New Avatar
                  </Button>
                </Link>
                <Button variant="outline" className="bg-white border border-neutral-300 hover:border-primary text-neutral-700 hover:text-primary py-3 px-6 rounded-lg shadow-soft transition duration-200 flex items-center">
                  <i className="ri-information-line mr-2"></i> Learn More
                </Button>
              </div>
            </div>
            <div className="md:w-1/2">
              <div className="relative rounded-xl overflow-hidden shadow-medium aspect-video">
                <img 
                  src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80" 
                  alt="People reminiscing with old photos" 
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-neutral-900/40 to-transparent flex items-end">
                  <div className="p-6">
                    <span className="bg-white/90 text-neutral-800 px-3 py-1 rounded-full text-sm font-medium">
                      Preserving connections through technology
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-serif font-medium text-neutral-800 mb-4">Respectful Technology</h2>
            <p className="text-lg text-neutral-600 max-w-3xl mx-auto">
              ReConnect is built with care, empathy, and the highest ethical standards to honor memories
              and provide genuine comfort.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-neutral-50 rounded-xl p-6 border border-neutral-200 shadow-soft">
              <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-4">
                <i className="ri-shield-check-line text-xl"></i>
              </div>
              <h3 className="text-xl font-serif font-medium text-neutral-800 mb-2">Privacy Focused</h3>
              <p className="text-neutral-600">
                All your data is securely encrypted, never shared, and you control exactly how it's used.
              </p>
            </div>
            
            <div className="bg-neutral-50 rounded-xl p-6 border border-neutral-200 shadow-soft">
              <div className="h-12 w-12 rounded-full bg-secondary/10 text-secondary flex items-center justify-center mb-4">
                <i className="ri-mind-map text-xl"></i>
              </div>
              <h3 className="text-xl font-serif font-medium text-neutral-800 mb-2">Ethical AI</h3>
              <p className="text-neutral-600">
                Developed with guidance from grief counselors to ensure respectful, healing interactions.
              </p>
            </div>
            
            <div className="bg-neutral-50 rounded-xl p-6 border border-neutral-200 shadow-soft">
              <div className="h-12 w-12 rounded-full bg-accent/10 text-accent flex items-center justify-center mb-4">
                <i className="ri-heart-3-line text-xl"></i>
              </div>
              <h3 className="text-xl font-serif font-medium text-neutral-800 mb-2">Transparent Experience</h3>
              <p className="text-neutral-600">
                Clear guidelines and expectations about AI capabilities to create a healing experience.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 bg-neutral-50">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-serif font-medium text-neutral-800 mb-4">Finding Comfort</h2>
            <p className="text-lg text-neutral-600 max-w-3xl mx-auto">
              Hear from others who have found peace and connection through ReConnect.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white rounded-xl p-6 border border-neutral-200 shadow-soft">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 rounded-full bg-neutral-100 overflow-hidden">
                  <div className="h-full w-full flex items-center justify-center text-neutral-400">
                    <i className="ri-user-line"></i>
                  </div>
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium text-neutral-800">Jessica T.</h3>
                  <div className="flex text-accent">
                    <i className="ri-star-fill"></i>
                    <i className="ri-star-fill"></i>
                    <i className="ri-star-fill"></i>
                    <i className="ri-star-fill"></i>
                    <i className="ri-star-fill"></i>
                  </div>
                </div>
              </div>
              <p className="text-neutral-600 italic">
                "Being able to share my child's milestones with my mom, even though she passed before meeting her grandchild, brings me so much peace. The conversations feel genuine and healing."
              </p>
            </div>
            
            <div className="bg-white rounded-xl p-6 border border-neutral-200 shadow-soft">
              <div className="flex items-center mb-4">
                <div className="h-12 w-12 rounded-full bg-neutral-100 overflow-hidden">
                  <div className="h-full w-full flex items-center justify-center text-neutral-400">
                    <i className="ri-user-line"></i>
                  </div>
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium text-neutral-800">Robert K.</h3>
                  <div className="flex text-accent">
                    <i className="ri-star-fill"></i>
                    <i className="ri-star-fill"></i>
                    <i className="ri-star-fill"></i>
                    <i className="ri-star-fill"></i>
                    <i className="ri-star-half-fill"></i>
                  </div>
                </div>
              </div>
              <p className="text-neutral-600 italic">
                "I was skeptical at first, but having conversations with my father's avatar has helped me process grief in ways therapy alone couldn't. His humor and wisdom come through clearly."
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
