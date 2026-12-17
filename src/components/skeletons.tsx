// Shown the instant a page is opened, while its data loads. Each page has its
// own, so moving between pages never waits on a blank screen.

const block = "animate-pulse rounded-[20px] bg-card";

export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="mb-6 h-9 w-56 animate-pulse rounded-xl bg-card" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`h-28 ${block}`} />
        ))}
      </div>
      <div className={`mt-6 h-64 ${block}`} />
    </div>
  );
}

export function ListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="mb-2 h-9 w-48 animate-pulse rounded-xl bg-card" />
      <div className="mb-6 h-4 w-80 max-w-full animate-pulse rounded bg-card" />
      <div className="mb-6 h-10 w-full max-w-xl animate-pulse rounded-xl bg-card" />
      <div className={`h-96 ${block}`} />
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="mb-6 h-9 w-64 animate-pulse rounded-xl bg-card" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className={`h-72 lg:col-span-2 ${block}`} />
        <div className={`h-72 ${block}`} />
      </div>
    </div>
  );
}

export function TopbarSkeleton() {
  return <div className="h-5 w-32 animate-pulse rounded bg-card" />;
}
