import { Skeleton } from "./ui";

// Grey shapes the size of a page while it loads. Full height on purpose: it
// stops the footer from jumping when the real page arrives.
export default function PageSkeleton() {
  return (
    <div className="min-h-screen max-w-page mx-auto px-4 sm:px-6 py-8" role="status" aria-label="Loading">
      <Skeleton className="h-10 w-56 mb-3" />
      <Skeleton className="h-5 w-72 max-w-full mb-8" />
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <Skeleton className="h-72 !rounded-card" />
        <Skeleton className="h-72 !rounded-card" />
      </div>
    </div>
  );
}
