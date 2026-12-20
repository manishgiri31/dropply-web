"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-white p-6 text-center font-sans text-neutral-900">
        <h1 className="text-2xl font-bold">Dropply Enterprises — Service Interruption</h1>
        <p className="mt-2 max-w-md text-sm text-neutral-600">{error.message}</p>
        <button
          onClick={reset}
          className="mt-6 rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Reload Portal
        </button>
      </body>
    </html>
  );
}
