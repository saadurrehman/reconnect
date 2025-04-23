import { Link } from "wouter";

export default function Footer() {
  return (
    <footer className="bg-neutral-800 text-white py-12">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-1">
            <div className="flex items-center space-x-2 mb-4">
              <div className="h-8 w-8 rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center">
                <i className="ri-heart-pulse-line text-white"></i>
              </div>
              <h3 className="text-xl font-serif font-medium text-white">ReConnect</h3>
            </div>
            <p className="text-neutral-300 text-sm">
              Creating healing conversations through compassionate technology.
            </p>
            <div className="mt-4 flex space-x-4">
              <a href="#" className="text-neutral-300 hover:text-white transition">
                <i className="ri-facebook-fill"></i>
              </a>
              <a href="#" className="text-neutral-300 hover:text-white transition">
                <i className="ri-twitter-fill"></i>
              </a>
              <a href="#" className="text-neutral-300 hover:text-white transition">
                <i className="ri-instagram-line"></i>
              </a>
              <a href="#" className="text-neutral-300 hover:text-white transition">
                <i className="ri-linkedin-fill"></i>
              </a>
            </div>
          </div>
          
          <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h4 className="text-lg font-medium mb-4">Product</h4>
              <ul className="space-y-2">
                <li><Link href="/how-it-works"><a className="text-neutral-300 hover:text-white transition">How It Works</a></Link></li>
                <li><Link href="/pricing"><a className="text-neutral-300 hover:text-white transition">Pricing</a></Link></li>
                <li><Link href="/use-cases"><a className="text-neutral-300 hover:text-white transition">Use Cases</a></Link></li>
                <li><Link href="/technology"><a className="text-neutral-300 hover:text-white transition">AI Technology</a></Link></li>
                <li><Link href="/ethics"><a className="text-neutral-300 hover:text-white transition">Ethics & Guidelines</a></Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="text-lg font-medium mb-4">Resources</h4>
              <ul className="space-y-2">
                <li><Link href="/grief-support"><a className="text-neutral-300 hover:text-white transition">Grief Support</a></Link></li>
                <li><Link href="/help"><a className="text-neutral-300 hover:text-white transition">Help Center</a></Link></li>
                <li><Link href="/blog"><a className="text-neutral-300 hover:text-white transition">Blog</a></Link></li>
                <li><Link href="/faq"><a className="text-neutral-300 hover:text-white transition">FAQs</a></Link></li>
                <li><Link href="/contact"><a className="text-neutral-300 hover:text-white transition">Contact Support</a></Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="text-lg font-medium mb-4">Company</h4>
              <ul className="space-y-2">
                <li><Link href="/about"><a className="text-neutral-300 hover:text-white transition">About Us</a></Link></li>
                <li><Link href="/careers"><a className="text-neutral-300 hover:text-white transition">Careers</a></Link></li>
                <li><Link href="/privacy-policy"><a className="text-neutral-300 hover:text-white transition">Privacy Policy</a></Link></li>
                <li><Link href="/terms"><a className="text-neutral-300 hover:text-white transition">Terms of Service</a></Link></li>
                <li><Link href="/press"><a className="text-neutral-300 hover:text-white transition">Press</a></Link></li>
              </ul>
            </div>
          </div>
        </div>
        
        <div className="border-t border-neutral-700 mt-8 pt-8 text-center text-neutral-400 text-sm">
          <p>© {new Date().getFullYear()} ReConnect. All rights reserved. ReConnect is designed to provide emotional support and is not a replacement for professional grief counseling.</p>
        </div>
      </div>
    </footer>
  );
}
