import { useQuery } from "../lib/useQuery";
import { getArtists, getVideos } from "../lib/api";
import VideoShowcase from "../components/VideoShowcase";

/* Все видео лейбла: тот же кинозал, что на главной, но с полным плейлистом */
export default function Videos() {
  const artists = useQuery(getArtists, []);
  const videos = useQuery(getVideos, [], { refreshOnFocus: true });
  if (!artists.data || !videos.data) return <div className="page-loading" />;
  return (
    <main className="page page--videos">
      {videos.data.length
        ? <VideoShowcase videos={videos.data} artists={artists.data} limit={Infinity} as="h1" />
        : <div className="wrap empty empty--big"><p>Видео скоро появятся здесь.</p></div>}
    </main>
  );
}
