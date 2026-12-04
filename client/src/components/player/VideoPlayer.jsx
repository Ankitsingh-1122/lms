import React, { useEffect, useRef, useState } from 'react';
import { Captions, Maximize, Minimize, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { BorderBeam } from '../magicui/BorderBeam';
import { resolveAsset } from '../../services/backendUrl';

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function formatTime(sec = 0) {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function VideoPlayer({
  src,
  poster,
  title = 'Course Demo Video',
  captionUrl = '/uploads/sample-captions.vtt',
  captionSegments,
  playbackRate = 1,
  onPlaybackRateChange,
  initialTime = 0,
  onPause,
  onEnded,
  videoRef: externalVideoRef,
}) {
  const internalVideoRef = useRef(null);
  const videoElRef = externalVideoRef || internalVideoRef;
  const containerRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [captionsEnabled, setCaptionsEnabled] = useState(true);
  const [activeCueText, setActiveCueText] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [speed, setSpeed] = useState(playbackRate || 1);

  const defaultCues = captionSegments || [
    { start: 0, end: 5, text: `Welcome to ${title}. Let's explore the core concepts step by step.` },
    { start: 5, end: 10, text: 'Pay close attention to the syntax, practical examples, and architecture patterns.' },
    { start: 10, end: 60, text: 'Click the Content button below the video anytime to read the full lesson summary.' },
  ];

  useEffect(() => {
    setSpeed(playbackRate || 1);
    if (videoElRef.current) {
      videoElRef.current.playbackRate = playbackRate || 1;
    }
  }, [playbackRate, videoElRef]);

  useEffect(() => {
    const vid = videoElRef.current;
    if (!vid) return;
    vid.playbackRate = speed;

    const handleLoaded = () => {
      setDuration(vid.duration || 0);
      if (initialTime > 3 && initialTime < (vid.duration || 99999) - 5) {
        vid.currentTime = initialTime;
      }
      // Disable native browser track rendering so we render crisp styled captions cleanly
      if (vid.textTracks) {
        for (let i = 0; i < vid.textTracks.length; i++) {
          vid.textTracks[i].mode = 'hidden';
        }
      }
    };

    const handleTimeUpdate = () => {
      const t = vid.currentTime || 0;
      setCurrentTime(t);
      const matched = defaultCues.find((c) => t >= c.start && t <= c.end);
      setActiveCueText(matched ? matched.text : '');
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => {
      setIsPlaying(false);
      if (onPause) onPause(vid.currentTime || 0);
    };
    const handleEnded = () => {
      setIsPlaying(false);
      if (onEnded) onEnded();
    };

    vid.addEventListener('loadedmetadata', handleLoaded);
    vid.addEventListener('timeupdate', handleTimeUpdate);
    vid.addEventListener('play', handlePlay);
    vid.addEventListener('pause', handlePause);
    vid.addEventListener('ended', handleEnded);

    return () => {
      vid.removeEventListener('loadedmetadata', handleLoaded);
      vid.removeEventListener('timeupdate', handleTimeUpdate);
      vid.removeEventListener('play', handlePlay);
      vid.removeEventListener('pause', handlePause);
      vid.removeEventListener('ended', handleEnded);
    };
  }, [src, initialTime, speed]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlay = () => {
    const vid = videoElRef.current;
    if (!vid) return;
    if (vid.paused) vid.play().catch(() => {});
    else vid.pause();
  };

  const toggleMute = () => {
    const vid = videoElRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  };

  const handleSpeedChange = (nextRate) => {
    setSpeed(nextRate);
    if (videoElRef.current) {
      videoElRef.current.playbackRate = nextRate;
    }
    if (onPlaybackRateChange) {
      onPlaybackRateChange(nextRate);
    }
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    const vid = videoElRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if (vid?.webkitEnterFullscreen) {
          vid.webkitEnterFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // fallback to native video fullscreen if container fullscreen is blocked
      if (vid?.requestFullscreen) vid.requestFullscreen().catch(() => {});
    }
  };

  const handleSeek = (e) => {
    const vid = videoElRef.current;
    if (!vid || !duration) return;
    const nextTime = Number(e.target.value);
    vid.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  return (
    <div
      ref={containerRef}
      className="relative rounded-2xl overflow-hidden bg-black border border-border shadow-2xl flex flex-col justify-between group"
    >
      <BorderBeam size={100} duration={12} colorFrom="#6366f1" colorTo="#38bdf8" />

      <div className="relative w-full aspect-video bg-black flex items-center justify-center">
        <video
          ref={videoElRef}
          src={resolveAsset(src)}
          poster={poster}
          playsInline
          onClick={togglePlay}
          className="w-full h-full object-contain cursor-pointer"
        >
          {captionUrl && <track kind="captions" src={resolveAsset(captionUrl)} srcLang="en" label="English" default />}
        </video>

        {/* Caption Overlay */}
        {captionsEnabled && activeCueText && (
          <div className="pointer-events-none absolute bottom-4 inset-x-4 flex justify-center z-10">
            <span className="px-3.5 py-1.5 rounded-lg bg-black/80 text-white text-xs sm:text-sm font-medium text-center shadow-lg border border-white/10 max-w-2xl">
              {activeCueText}
            </span>
          </div>
        )}
      </div>

      {/* Control Bar: Play/Pause, Timeline, Speed, Captions, Big Screen (Fullscreen) */}
      <div className="px-4 py-3 bg-zinc-950/95 border-t border-zinc-800 text-zinc-100 space-y-2 relative z-20">
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(currentTime, duration || 0)}
          onChange={handleSeek}
          aria-label="Seek video timeline"
          className="w-full h-1.5 accent-indigo-500 bg-zinc-800 rounded-lg cursor-pointer"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={togglePlay}
              className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white cursor-pointer transition-colors"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 cursor-pointer transition-colors"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <span className="font-mono text-[11px] text-zinc-300">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Speed Control */}
            <div className="inline-flex items-center gap-1 bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1">
              <span className="text-[11px] text-zinc-400">Speed:</span>
              <select
                value={speed}
                onChange={(e) => handleSpeedChange(Number(e.target.value))}
                aria-label="Playback speed"
                className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                {SPEED_OPTIONS.map((rate) => (
                  <option key={rate} value={rate} className="bg-zinc-900 text-white">
                    {rate}x
                  </option>
                ))}
              </select>
            </div>

            {/* Captions Toggle */}
            <button
              type="button"
              onClick={() => setCaptionsEnabled((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                captionsEnabled
                  ? 'bg-indigo-600/20 border-indigo-500/60 text-indigo-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
              title="Toggle Captions (CC)"
            >
              <Captions className="w-3.5 h-3.5" />
              <span>Captions {captionsEnabled ? 'On' : 'Off'}</span>
            </button>

            {/* Big Screen / Fullscreen Button */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-medium cursor-pointer transition-colors"
              title={isFullscreen ? 'Exit Big Screen' : 'Big Screen'}
            >
              {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
              <span>{isFullscreen ? 'Exit Big Screen' : 'Big Screen'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
