import { Link } from 'react-router-dom';
import { SEO } from '../../components/common/SEO';

export function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <SEO title="404 - Page Not Found" />
      <p className="text-sm uppercase tracking-widest text-accent font-semibold">404</p>
      <h1 className="font-serif text-3xl sm:text-4xl font-bold text-stone-900 mt-2">
        Page Not Found
      </h1>
      <p className="text-stone-500 mt-2 max-w-md text-sm">
        The page you are looking for might have been moved or does not exist.
      </p>
      <Link
        to="/"
        className="mt-6 px-6 py-2.5 bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg transition"
      >
        Back to Home
      </Link>
    </div>
  );
}
