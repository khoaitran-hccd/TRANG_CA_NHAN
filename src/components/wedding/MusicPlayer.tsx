import React, { useEffect, useRef, useState } from 'react';
import { Disc3, Volume2, VolumeX } from 'lucide-react';

interface MusicPlayerProps {
  enabled: boolean;
  title: string;
  url: string;
  autoPlayOnInteract: boolean;
}

export const MusicPlayer: React.FC<MusicPlayerProps> = ({
  enabled,
  title,
  url,
  autoPlayOnInteract,
}) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!enabled || !url || !autoPlayOnInteract) return;

    const tryPlay = () => {
      const audio = audioRef.current;
      if (!audio) return;
      audio
        .play()
        .then(() => {
          setPlaying(true);
          cleanup();
        })
        .catch(() => {
          // Trình duyệt chặn autoplay, chờ tương tác tiếp theo
        });
    };

    const cleanup = () => {
      window.removeEventListener('click', tryPlay);
      window.removeEventListener('touchstart', tryPlay);
    };

    window.addEventListener('click', tryPlay, { passive: true });
    window.addEventListener('touchstart', tryPlay, { passive: true });
    return cleanup;
  }, [enabled, url, autoPlayOnInteract]);

  if (!enabled || !url) return null;

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => {});
    }
  };

  return (
    <>
      <audio ref={audioRef} src={url} loop preload="none" />
      <button
        type="button"
        onClick={toggle}
        title={playing ? `Đang phát: ${title}` : `Bật nhạc: ${title}`}
        className="fixed bottom-5 left-5 z-40 flex items-center gap-2 rounded-full bg-white/90 backdrop-blur border border-stone-200 px-3.5 py-2 shadow-lg hover:bg-white transition"
      >
        <Disc3
          className={`h-5 w-5 text-rose-700 ${playing ? 'animate-spin-slow' : ''}`}
        />
        <span className="hidden sm:inline max-w-[140px] truncate text-xs font-medium text-stone-700">
          {title || 'Nhạc nền'}
        </span>
        {playing ? (
          <Volume2 className="h-4 w-4 text-rose-700" />
        ) : (
          <VolumeX className="h-4 w-4 text-stone-400" />
        )}
      </button>
    </>
  );
};
