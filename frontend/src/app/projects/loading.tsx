export default function ProjectsLoading() {
  return (
    <div className="bg-paper min-h-screen py-16">
      <div className="mx-auto max-w-7xl px-6 lg:px-8 space-y-12">
        <div className="max-w-2xl animate-pulse space-y-4">
          <div className="h-3 w-40 rounded bg-paper-dim" />
          <div className="h-10 w-3/4 rounded-lg bg-paper-dim" />
          <div className="h-4 w-full rounded bg-paper-dim" />
        </div>

        <div className="flex flex-wrap gap-2 border-b border-line pb-6 animate-pulse">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="h-9 w-24 rounded-xl bg-paper-dim" />
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="bg-white border border-line rounded-2xl p-8 h-[380px] animate-pulse space-y-6"
            >
              <div className="h-4 bg-paper-dim rounded w-1/4"></div>
              <div className="h-6 bg-paper-dim rounded w-3/4"></div>
              <div className="h-20 bg-paper-dim rounded"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
