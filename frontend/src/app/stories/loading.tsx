export default function StoriesLoading() {
  return (
    <div className="bg-paper min-h-screen">
      <div className="border-b border-line py-14">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="max-w-2xl animate-pulse space-y-4">
            <div className="h-10 w-2/3 rounded-lg bg-paper-dim" />
            <div className="h-4 w-full rounded bg-paper-dim" />
            <div className="h-4 w-3/4 rounded bg-paper-dim" />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="bg-white border border-line rounded-2xl overflow-hidden shadow-diffused animate-pulse"
            >
              <div className="h-48 bg-paper-dim" />
              <div className="p-6 space-y-3">
                <div className="h-4 w-4/5 rounded bg-paper-dim" />
                <div className="h-3 w-full rounded bg-paper-dim" />
                <div className="h-3 w-2/3 rounded bg-paper-dim" />
                <div className="pt-5 mt-5 border-t border-line flex justify-between">
                  <div className="h-3 w-16 rounded bg-paper-dim" />
                  <div className="h-3 w-20 rounded bg-paper-dim" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
