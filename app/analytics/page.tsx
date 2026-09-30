import Sidebar from "@/components/Sidebar";

export default function AnalyticsPage() {
  return (
    <div className="flex min-h-screen bg-black">
      <Sidebar />

      <main className="flex-1 p-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white">Analytics</h1>

            <p className="mt-2 text-zinc-400">Understand your listening habits and music taste.</p>
          </div>

          {/* Overview */}
          <section className="mb-8">
            <h2 className="mb-4 text-lg font-semibold text-white">Overview</h2>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {["Listening Time", "Average Daily Listening", "Most Active Day", "Most Active Hour"].map((title) => (
                <div key={title} className="rounded-2xl bg-zinc-900 p-5">
                  <p className="text-sm text-zinc-400">{title}</p>

                  <p className="mt-3 text-2xl font-bold text-white">—</p>

                  <p className="mt-1 text-xs text-zinc-500">Waiting for your listening data</p>
                </div>
              ))}
            </div>
          </section>

          {/* Listening Patterns */}
          <section className="mb-8">
            <h2 className="mb-4 text-lg font-semibold text-white">Listening Patterns</h2>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="flex min-h-72 items-center justify-center rounded-2xl bg-zinc-900">
                <div className="text-center">
                  <p className="text-zinc-300">Listening Activity</p>

                  <p className="mt-2 text-sm text-zinc-500">Your listening activity will appear here.</p>
                </div>
              </div>

              <div className="flex min-h-72 items-center justify-center rounded-2xl bg-zinc-900">
                <div className="text-center">
                  <p className="text-zinc-300">Listening by Hour</p>

                  <p className="mt-2 text-sm text-zinc-500">Your hourly pattern will appear here.</p>
                </div>
              </div>
            </div>
          </section>

          {/* Music Taste */}
          <section>
            <h2 className="mb-4 text-lg font-semibold text-white">Music Taste</h2>

            <div className="grid gap-6 lg:grid-cols-3">
              <div className="rounded-2xl bg-zinc-900 p-6">
                <p className="text-sm text-zinc-400">Top Genre</p>

                <p className="mt-3 text-xl font-semibold text-white">—</p>
              </div>

              <div className="rounded-2xl bg-zinc-900 p-6">
                <p className="text-sm text-zinc-400">Favorite Era</p>

                <p className="mt-3 text-xl font-semibold text-white">—</p>
              </div>

              <div className="rounded-2xl bg-zinc-900 p-6">
                <p className="text-sm text-zinc-400">Music Diversity</p>

                <p className="mt-3 text-xl font-semibold text-white">—</p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
