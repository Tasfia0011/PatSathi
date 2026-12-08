import { Link } from 'react-router-dom';
import { Button } from './ui/Button';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <div className="card-surface p-8">
        <p className="text-4xl font-extrabold text-[#1F6B45]">404</p>
        <h1 className="mt-2 text-2xl font-extrabold text-[#12372A]">Page not found</h1>
        <p className="mt-2 text-sm text-[#4A534D]">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/">
            <Button>Back to Home</Button>
          </Link>
          <Link to="/marketplace">
            <Button variant="secondary">Explore Marketplace</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
