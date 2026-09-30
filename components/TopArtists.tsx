const artists = [
  {
    rank: 1,
    name: "Drake",
    minutes: 1240,
  },
  {
    rank: 2,
    name: "The Weeknd",
    minutes: 870,
  },
  {
    rank: 3,
    name: "Frank Ocean",
    minutes: 540,
  },
  {
    rank: 4,
    name: "Travis Scott",
    minutes: 420,
  },
  {
    rank: 5,
    name: "Future",
    minutes: 310,
  },
];

export default function TopArtists() {
  return (
    <div className="space-y-4">
      {artists.map((artist) => (
        <div key={artist.rank} className="flex items-center gap-4">
          <span className="w-6 text-sm font-medium text-zinc-500">{String(artist.rank).padStart(2, "0")}</span>

          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800">🎤</div>

          <div className="min-w-0 flex-1">
            <p className="font-medium text-white">{artist.name}</p>

            <p className="text-sm text-zinc-500">{artist.minutes.toLocaleString()} minutes</p>
          </div>
        </div>
      ))}
    </div>
  );
}
