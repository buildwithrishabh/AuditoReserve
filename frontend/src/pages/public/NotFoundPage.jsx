import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Button from '../../components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
      <p className="font-mono-num text-sm font-semibold text-[var(--accent-primary)]">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
        The link you followed may be outdated or moved. Head back to the home page or browse campus auditoriums.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/">
          <Button variant="primary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back home
          </Button>
        </Link>
        <Link to="/auditoriums">
          <Button variant="secondary">Browse venues</Button>
        </Link>
      </div>
    </div>
  );
}
