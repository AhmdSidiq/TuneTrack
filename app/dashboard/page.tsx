import Sidebar from "@/components/Sidebar";
import ListeningChart from "@/components/ListeningChart";
import TopSongs from "@/components/TopSongs";
import TopArtists from "@/components/TopArtists";
import ConnectSpotify from "@/components/ConnectSpotify";

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <Sidebar />

      <main className="ml-64 p-8">
        {/* Header */}
        <div>
          <p className="text-sm font-medium text-green-400">YOUR MUSIC</p>

          <h1 className="mt-2 text-3xl font-bold">Good evening 👋</h1>

          <p className="mt-2 text-zinc-400">Here's your music journey.</p>
        </div>

        {/* Connect Spotify */}
        <div className="mt-6">
          <ConnectSpotify />
        </div>

        {/* Statistics */}
        <div className="mt-8 grid grid-cols-3 gap-5">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <p className="text-sm text-zinc-400">Listening Time</p>

            <h2 className="mt-2 text-3xl font-bold">127.4h</h2>

            <p className="mt-2 text-sm text-green-400">All time</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <p className="text-sm text-zinc-400">Songs</p>

            <h2 className="mt-2 text-3xl font-bold">1,284</h2>

            <p className="mt-2 text-sm text-zinc-500">Unique songs</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <p className="text-sm text-zinc-400">Artists</p>

            <h2 className="mt-2 text-3xl font-bold">186</h2>

            <p className="mt-2 text-sm text-zinc-500">Unique artists</p>
          </div>
        </div>

        {/* Listening Activity */}
        <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <div className="mb-6">
            <h2 className="text-lg font-semibold">Listening Activity</h2>

            <p className="mt-1 text-sm text-zinc-500">Your listening time throughout the year</p>
          </div>

          <ListeningChart />
        </section>

        {/* Bottom Section */}
        <div className="mt-6 grid grid-cols-2 gap-6">
          {/* Top Songs */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <div className="mb-6">
              <h2 className="text-lg font-semibold">Top Songs</h2>

              <p className="mt-1 text-sm text-zinc-500">Your most played songs</p>
            </div>

            <TopSongs />
          </section>

          {/* Top Artists */}
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
            <div className="mb-6">
              <h2 className="text-lg font-semibold">Top Artists</h2>

              <p className="mt-1 text-sm text-zinc-500">Artists you listen to the most</p>
            </div>

            <TopArtists />
          </section>
        </div>
      </main>
    </div>
  );
}
