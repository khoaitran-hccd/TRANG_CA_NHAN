import React, { useEffect, useRef, useState } from 'react';
import { Disc3, Music2 } from 'lucide-react';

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
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!enabled || !url || !autoPlayOnInteract) return;

    const tryPlay = (e: Event) => {
      if (buttonRef.current?.contains(e.target as Node)) {
        cleanup();
        return;
      }
      const audio = audioRef.current;
      if (!audio || !audio.paused) return;
      audio
        .play()
        .then(() => {
          setPlaying(true);
          cleanup();
        })
        .catch(() => {});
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
    if (!audio.paused) {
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
      <audio ref={audioRef} src={url} loop preload="auto" />
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-label={playing ? `Tạm dừng: ${title}` : `Phát nhạc: ${title}`}
        title={playing ? `Đang phát: ${title}` : `Bật nhạc: ${title}`}
        className={`fixed bottom-5 left-5 z-40 h-12 w-12 rounded-full flex items-center justify-center shadow-lg border transition-all duration-300 ${
          playing
            ? 'bg-gradient-to-tr from-[#7c1d2e] to-[#9b2439] text-white border-[#c59b27]/60 ring-4 ring-[#7c1d2e]/25'
            : 'bg-white/95 text-[#7c1d2e] border-[#d9b99b] hover:border-[#7c1d2e] hover:scale-105'
        }`}
      >
        {playing ? (
          <Disc3 className="h-5 w-5 animate-spin-slow" />
        ) : (
          <Music2 className="h-5 w-5" />
        )}
      </button>
    </>
  );
};
