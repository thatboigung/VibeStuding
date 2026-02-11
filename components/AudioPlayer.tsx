
import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Volume2, X, Square } from 'lucide-react';

interface AudioPlayerProps {
  text: string;
  onClose: () => void;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ text, onClose }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    utteranceRef.current = utterance;

    utterance.onboundary = (event) => {
      const charCount = text.length;
      if (charCount > 0) {
        setProgress((event.charIndex / charCount) * 100);
      }
    };

    utterance.onend = () => {
      setIsPlaying(false);
      setProgress(100);
      setIsDone(true);
    };

    return () => {
      synth.cancel();
    };
  }, [text]);

  const togglePlay = () => {
    const synth = window.speechSynthesis;
    if (isPlaying) {
      synth.pause();
      setIsPlaying(false);
    } else {
      if (synth.paused) {
        synth.resume();
      } else {
        if (isDone) {
          setProgress(0);
          setIsDone(false);
        }
        synth.speak(utteranceRef.current!);
      }
      setIsPlaying(true);
    }
  };

  const stop = () => {
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setProgress(0);
  };

  return (
    <div className="w-full">
      <div className="flex flex-col items-center gap-6">
        <div className="flex items-center gap-4">
          <button 
            onClick={togglePlay}
            className="w-16 h-16 bg-indigo-600 text-white rounded-3xl flex items-center justify-center shadow-xl shadow-indigo-100 hover:scale-110 active:scale-95 transition-all"
          >
            {isPlaying ? <Pause size={32} /> : <Play size={32} className="ml-1" />}
          </button>
          <button 
            onClick={stop}
            className="w-12 h-12 bg-gray-100 text-gray-400 rounded-2xl flex items-center justify-center hover:bg-gray-200 transition-all"
          >
            <Square size={20} />
          </button>
        </div>
        
        <div className="w-full space-y-2">
          <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
            <div 
              className="h-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-black text-gray-300 uppercase tracking-widest">
            <span>Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AudioPlayer;
