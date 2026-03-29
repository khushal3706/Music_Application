import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, Search, Home, Library, PlusCircle, VolumeX } from 'lucide-react';
import { Track, getAllTracks, addTrack, deleteTrack } from './db';

function App() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadTracks();
  }, []);

  const loadTracks = async () => {
    try {
      const storedTracks = await getAllTracks();
      setTracks(storedTracks);
    } catch (err) {
      console.error("Failed to load tracks", err);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    
    for (const file of files) {
      // Basic check if it's audio
      if (!file.type.startsWith('audio/')) continue;
      
      const newTrack: Track = {
        id: crypto.randomUUID(),
        name: file.name.replace(/\.[^/.]+$/, ""), // remove extension
        artist: "Unknown Artist", // We could extract ID3 tags here, but keeping it simple for now
        blob: file
      };
      
      await addTrack(newTrack);
    }
    
    await loadTracks();
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const currentTrack = currentTrackIndex >= 0 ? tracks[currentTrackIndex] : null;

  useEffect(() => {
    if (audioRef.current && currentTrack) {
      const url = URL.createObjectURL(currentTrack.blob);
      audioRef.current.src = url;
      audioRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(e => console.error("Playback failed", e));
      
      return () => {
        URL.revokeObjectURL(url);
      };
    }
  }, [currentTrack]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const togglePlay = () => {
    if (!audioRef.current || !currentTrack) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(e => console.error("Playback failed", e));
    }
  };

  const handleNext = () => {
    if (tracks.length === 0) return;
    setCurrentTrackIndex((prev) => (prev + 1) % tracks.length);
  };

  const handlePrev = () => {
    if (tracks.length === 0) return;
    setCurrentTrackIndex((prev) => (prev - 1 + tracks.length) % tracks.length);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setProgress(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const newTime = percent * duration;
    audioRef.current.currentTime = newTime;
    setProgress(newTime);
  };

  const handleVolumeChange = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const newVolume = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const formatTime = (time: number) => {
    if (!time || isNaN(time)) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const removeTrack = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await deleteTrack(id);
    if (currentTrack?.id === id) {
      setIsPlaying(false);
      setCurrentTrackIndex(-1);
    }
    loadTracks();
  };

  return (
    <div className="app-container">
      {/* Hidden audio element */}
      <audio 
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleNext}
      />
      <input 
        type="file" 
        multiple 
        accept="audio/*" 
        ref={fileInputRef} 
        style={{ display: 'none' }} 
        onChange={handleFileUpload}
      />

      <div className="main-content">
        {/* Sidebar */}
        <div className="sidebar">
          <div className="brand">
            <div style={{color: 'var(--primary)', display: 'flex'}}>
              <svg viewBox="0 0 24 24" width="32" height="32" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polygon points="10 8 16 12 10 16 10 8"></polygon></svg>
            </div>
            SuthaPlayer
          </div>
          
          <div style={{display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px'}}>
            <div className="nav-item">
              <Home size={20} /> Home
            </div>
            <div className="nav-item">
              <Search size={20} /> Search
            </div>
            <div className="nav-item">
              <Library size={20} /> Your Library
            </div>
          </div>

          <div style={{marginTop: '24px'}}>
            <button className="add-files-btn" onClick={() => fileInputRef.current?.click()}>
              <PlusCircle size={20} />
              Add Local Music
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="content-area">
          <h1 style={{fontSize: '32px', fontWeight: '800', marginTop: '0', marginBottom: '24px'}}>Good evening</h1>
          
          <h2 style={{fontSize: '24px', fontWeight: '700', marginBottom: '16px'}}>Your Offline Tracks</h2>
          
          {tracks.length === 0 ? (
            <div style={{
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              justifyContent: 'center',
              padding: '64px 0',
              color: 'var(--text-secondary)'
            }}>
              <Library size={48} style={{marginBottom: '16px', opacity: 0.5}} />
              <p>No tracks added yet. Add some local music to get started!</p>
              <button 
                className="add-files-btn" 
                style={{marginTop: '16px', backgroundColor: 'var(--primary)', color: '#000'}} 
                onClick={() => fileInputRef.current?.click()}
              >
                Browse Files
              </button>
            </div>
          ) : (
            <div className="track-list">
              {tracks.map((track, index) => (
                <div 
                  key={track.id} 
                  className={`track-item ${currentTrackIndex === index ? 'playing' : ''}`}
                  onClick={() => {
                    setCurrentTrackIndex(index);
                    if (currentTrackIndex === index) {
                      togglePlay();
                    }
                  }}
                >
                  <div className="track-info">
                    <div className="track-number">{index + 1}</div>
                    <div className="cover-art" style={{width: 40, height: 40, backgroundColor: 'rgba(255,255,255,0.1)'}}>
                      <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>
                    </div>
                    <div>
                      <div className="track-title">{track.name}</div>
                      <div style={{fontSize: '14px', color: 'var(--text-secondary)', marginTop: '4px'}}>{track.artist}</div>
                    </div>
                  </div>
                  <div>
                     <button className="btn" onClick={(e) => removeTrack(e, track.id)} title="Remove from Library">
                       <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                     </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Player Bar */}
      <div className="player-bar">
        <div className="now-playing">
          {currentTrack ? (
            <>
              <div className="cover-art" style={{backgroundImage: 'linear-gradient(135deg, #1db954, #121212)'}}>
                <svg viewBox="0 0 24 24" width="24" height="24" stroke="rgba(255,255,255,0.8)" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>
              </div>
              <div style={{overflow: 'hidden', whiteSpace: 'nowrap'}}>
                <div style={{fontWeight: 500, color: 'var(--text-primary)', textOverflow: 'ellipsis', overflow: 'hidden'}}>{currentTrack.name}</div>
                <div style={{fontSize: '12px', color: 'var(--text-secondary)'}}>{currentTrack.artist}</div>
              </div>
            </>
          ) : (
             <div style={{fontSize: '14px', color: 'var(--text-secondary)'}}>No track selected</div>
          )}
        </div>

        <div className="player-controls">
          <div className="player-buttons">
            <button className="btn" onClick={handlePrev} disabled={!currentTrack}>
              <SkipBack size={20} fill="currentColor" />
            </button>
            <button className="btn play-pause-btn" onClick={togglePlay} disabled={!currentTrack}>
              {isPlaying ? <Pause size={20} fill="#000" /> : <Play size={20} fill="#000" style={{marginLeft: '2px'}} />}
            </button>
            <button className="btn" onClick={handleNext} disabled={!currentTrack}>
              <SkipForward size={20} fill="currentColor" />
            </button>
          </div>
          
          <div className="progress-container">
            <span className="time">{formatTime(progress)}</span>
            <div className="progress-bar" onClick={handleSeek}>
              <div 
                className="progress-fill" 
                style={{width: `${duration ? (progress / duration) * 100 : 0}%`}}
              />
            </div>
            <span className="time">{formatTime(duration)}</span>
          </div>
        </div>

        <div className="volume-control">
          <button className="btn" onClick={() => setIsMuted(!isMuted)}>
            {isMuted || volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>
          <div className="volume-slider" onClick={handleVolumeChange}>
            <div 
              className="volume-fill" 
              style={{width: `${isMuted ? 0 : volume * 100}%`}}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
