import Sidebar from "@/components/Sidebar";

export default function HistoryPage() {
  return (
    <div className="flex min-h-screen bg-black">
      <Sidebar />

      <main className="flex-1 p-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white">Listening History</h1>

            <p className="mt-2 text-zinc-400">Explore everything you have listened to.</p>
          </div>

          {/* Filters */}
          <div className="mb-6 flex flex-col gap-3 md:flex-row">
            <input
              type="text"
              placeholder="Search songs, artists, or albums..."
              className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-zinc-600"
            />

            <button className="rounded-xl border border-zinc-800 bg-zinc-900 px-5 py-3 text-sm text-zinc-300 transition hover:bg-zinc-800">
              All Time
            </button>
          </div>

          {/* History */}
          <div className="rounded-2xl bg-zinc-900 p-6">
            <div className="mb-5">
              <h2 className="text-lg font-semibold text-white">Recent Listening</h2>

              <p className="text-sm text-zinc-500">Your listening history will appear here.</p>
            </div>

            <div className="flex min-h-72 items-center justify-center">
              <div className="text-center">
                <p className="text-zinc-300">No listening history yet</p>

                <p className="mt-2 text-sm text-zinc-500">Import your Spotify history to get started.</p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
