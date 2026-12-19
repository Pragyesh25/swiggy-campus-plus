'use client';

import { AlertTriangle } from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-md p-6">
      <Card className="p-6 text-center space-y-4">
        <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
        <h2 className="text-lg font-bold">Something went wrong</h2>
        <p className="text-sm text-[var(--text-muted)]">
          {error.message || 'An unexpected error occurred in this prototype view.'}
        </p>
        <Button onClick={reset}>Recover View</Button>
      </Card>
    </div>
  );
}
