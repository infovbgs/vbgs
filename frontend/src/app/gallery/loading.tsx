export default function GalleryLoading() {
  return (
    <div className="bg-paper min-h-screen py-16">
      <div className="mx-auto max-w-7xl px-6 lg:px-8 space-y-12">
        <div className="max-w-2xl space-y-3 animate-pulse">
          <div className="h-3 w-40 rounded bg-paper-dim" />
          <div className="h-10 w-3/4 rounded-lg bg-paper-dim" />
          <div className="h-4 w-full rounded bg-paper-dim" />
        </div>

        <div className="flex flex-wrap gap-2 border-b border-line pb-6 animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-9 w-24 rounded-xl bg-paper-dim" />
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="bg-white border border-line rounded-3xl p-3 shadow-diffused animate-pulse"
            >
              <div className="h-[240px] rounded-2xl bg-paper-dim" />
              <div className="p-3 space-y-2">
                <div className="h-3 w-2/3 rounded bg-paper-dim" />
                <div className="h-3 w-1/3 rounded bg-paper-dim" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
