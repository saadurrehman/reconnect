import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";

export default function Header() {
  const [location] = useLocation();

  return (
    <header className="bg-white shadow-soft py-4">
      <div className="container mx-auto px-4 flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <div className="h-8 w-8 rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center">
            <i className="ri-heart-pulse-line text-white"></i>
          </div>
          <Link href="/">
            <h1 className="text-2xl font-serif font-medium text-neutral-800 cursor-pointer">ReConnect</h1>
          </Link>
        </div>
        
        <nav className="hidden md:block">
          <ul className="flex space-x-6">
            <li>
              <Link href="/">
                <a className={`${location === '/' ? 'text-primary' : 'text-neutral-600'} hover:text-primary transition duration-200`}>
                  Home
                </a>
              </Link>
            </li>
            <li>
              <Link href="/how-it-works">
                <a className={`${location === '/how-it-works' ? 'text-primary' : 'text-neutral-600'} hover:text-primary transition duration-200`}>
                  How It Works
                </a>
              </Link>
            </li>
            <li>
              <Link href="/privacy">
                <a className={`${location === '/privacy' ? 'text-primary' : 'text-neutral-600'} hover:text-primary transition duration-200`}>
                  Privacy
                </a>
              </Link>
            </li>
            <li>
              <Link href="/support">
                <a className={`${location === '/support' ? 'text-primary' : 'text-neutral-600'} hover:text-primary transition duration-200`}>
                  Support
                </a>
              </Link>
            </li>
          </ul>
        </nav>
        
        <div>
          <Button className="bg-primary hover:bg-primary-dark text-white py-2 px-4 rounded-lg transition duration-200">
            Sign In
          </Button>
        </div>
      </div>
    </header>
  );
}
