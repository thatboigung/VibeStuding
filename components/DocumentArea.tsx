
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { ViewerTab, Document, Flashcard, QuizQuestion, PodcastPart, QuizConfig } from '../types';
import {
  FileText, AlignLeft, Info, ExternalLink, FileType, Presentation,
  Download, Volume2, Brain, HelpCircle, Save, Maximize2, Minimize2,
  ChevronLeft, ChevronRight, Check, AlertCircle, Headphones, Play, Pause, Square, Music, List, Settings, Sparkles, X, RotateCcw, FastForward, PlayCircle, Plus,
  Lock, Clipboard, Printer
} from 'lucide-react';
import {
  generatePodcastAudio,
  generatePodcastScript,
  generateSummary,
  generateFlashcards,
  generateQuiz,
  generateDeepSummary,
  generateAssignmentSolution
} from '../services/studyEngine';
import { useGatekeeper } from '../hooks/useGatekeeper';

interface DocumentAreaProps {
  tab: ViewerTab;
  setTab: (tab: ViewerTab) => void;
  document: Document;
  isGenerating: string | null;
  onSave: (type: 'summary' | 'flashcards' | 'quiz' | 'podcast') => void;
  onUpdateDoc: (updates: Partial<Document>) => void;
  onGeneratingState: (state: string | null) => void;
  onPodcastGenerate: () => void;
}

const MarkdownView: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');
  return (
    <div className="space-y-4">
      {lines.map((line, idx) => {
        if (line.startsWith('###')) return <h3 key={idx} className="text-xl font-black text-indigo-800 mt-6 mb-2">{line.replace('###', '').trim()}</h3>;
        if (line.startsWith('##')) return <h2 key={idx} className="text-2xl font-black text-indigo-900 mt-8 mb-3">{line.replace('##', '').trim()}</h2>;
        if (line.trim().startsWith('* ') || line.trim().startsWith('- ')) {
          return (
            <div key={idx} className="flex gap-3 pl-2">
              <span className="text-indigo-500 font-bold">•</span>
              <p className="text-base text-gray-700 leading-relaxed">{renderBold(line.trim().substring(2))}</p>
            </div>
          );
        }
        if (!line.trim()) return <div key={idx} className="h-2" />;
        return <p key={idx} className="text-base text-gray-700 leading-relaxed">{renderBold(line)}</p>;
      })}
    </div>
  );
};

function renderBold(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={i} className="font-black text-gray-900">{part.slice(2, -2)}</strong>;
    return part;
  });
}

const PodcastViewer: React.FC<{ script: PodcastPart[], audio?: string, onUpdateAudio: (base64: string) => void }> = ({ script, audio, onUpdateAudio }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [audioContext] = useState(() => new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 }));
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [startTime, setStartTime] = useState(0);
  const [pausedAt, setPausedAt] = useState(0);

  useEffect(() => {
    const initAudio = async () => {
      if (audio && !audioBuffer) {
        try {
          const buffer = await decodeAudio(audio);
          setAudioBuffer(buffer);
        } catch (e) { console.error('Failed to init cached audio:', e); }
      }
    };
    initAudio();
  }, [audio]);

  const headlines = useMemo(() => script.filter(p => !!p.headline), [script]);

  const activeBubbleIndex = useMemo(() => {
    if (!audioBuffer) return -1;
    const ratio = progress / 100;
    return Math.floor(ratio * script.length);
  }, [progress, script.length, audioBuffer]);

  useEffect(() => {
    return () => {
      if (sourceRef.current) {
        sourceRef.current.stop();
        sourceRef.current = null;
      }
    };
  }, []);

  const decodeAudio = async (base64: string) => {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
    const dataInt16 = new Int16Array(bytes.buffer);
    const buffer = audioContext.createBuffer(1, dataInt16.length, 24000);
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;
    return buffer;
  };

  const handlePlayToggle = async () => {
    if (isPlaying) {
      const elapsed = (audioContext.currentTime - startTime) * playbackSpeed;
      setPausedAt(elapsed);
      sourceRef.current?.stop();
      setIsPlaying(false);
      return;
    }

    if (!audioBuffer) {
      setIsLoadingAudio(true);
      try {
        const base64 = await generatePodcastAudio(script);
        const buffer = await decodeAudio(base64);
        setAudioBuffer(buffer);
        onUpdateAudio(base64);
        startPlayback(buffer, 0);
      } catch (e) { console.error(e); } finally { setIsLoadingAudio(false); }
    } else {
      startPlayback(audioBuffer, pausedAt);
    }
  };

  const startPlayback = (buffer: AudioBuffer, offsetSec = 0) => {
    if (sourceRef.current) {
      sourceRef.current.stop();
      sourceRef.current = null;
    }
    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = playbackSpeed;
    source.connect(audioContext.destination);

    source.onended = () => {
      const currentElapsed = (audioContext.currentTime - startTime) * playbackSpeed;
      if (currentElapsed >= buffer.duration - 0.2) {
        setIsPlaying(false);
        setPausedAt(0);
        setProgress(0);
      }
    };

    source.start(0, offsetSec / playbackSpeed);
    sourceRef.current = source;
    setIsPlaying(true);
    setStartTime(audioContext.currentTime - (offsetSec / playbackSpeed));
  };

  const jumpToBubble = (index: number) => {
    if (!audioBuffer) return;
    const ratio = index / script.length;
    const newOffset = ratio * audioBuffer.duration;
    setPausedAt(newOffset);
    if (isPlaying) {
      startPlayback(audioBuffer, newOffset);
    } else {
      setProgress(ratio * 100);
    }

    // Auto-scroll to current bubble
    const element = scrollRef.current?.querySelector(`[data-index="${index}"]`);
    element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioBuffer) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const clickedProgress = x / rect.width;
    const newOffset = clickedProgress * audioBuffer.duration;

    setPausedAt(newOffset);
    if (isPlaying) {
      startPlayback(audioBuffer, newOffset);
    } else {
      setProgress(clickedProgress * 100);
    }
  };

  useEffect(() => {
    let interval: any;
    if (isPlaying && audioBuffer) {
      interval = setInterval(() => {
        const elapsed = (audioContext.currentTime - startTime) * playbackSpeed;
        const newProgress = (elapsed / audioBuffer.duration) * 100;
        setProgress(Math.min(newProgress, 100));
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isPlaying, audioBuffer, audioContext, startTime, playbackSpeed]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const duration = audioBuffer?.duration || 0;
  const currentTime = (progress / 100) * duration;

  return (
    <div className="flex flex-col h-full bg-white relative">
      <div className="flex-1 overflow-hidden flex">
        <div className="hidden lg:block w-80 border-r bg-gray-50/30 p-8 overflow-y-auto no-scrollbar shrink-0">
          <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-indigo-400 mb-8 flex items-center gap-3">
            <List size={14} className="text-indigo-600" /> Podcast Chapters
          </h3>
          <div className="space-y-4">
            {headlines.map((h, i) => {
              const scriptIdx = script.indexOf(h);
              const isActive = activeBubbleIndex >= scriptIdx && (i === headlines.length - 1 || activeBubbleIndex < script.indexOf(headlines[i + 1]));
              return (
                <button
                  key={i}
                  onClick={() => jumpToBubble(scriptIdx)}
                  className={`w-full text-left p-5 rounded-[1.5rem] transition-all group border-2 ${isActive ? 'bg-indigo-600 text-white border-indigo-600 shadow-xl shadow-indigo-100 scale-[1.02]' : 'bg-white text-gray-800 border-gray-50 hover:border-indigo-100'}`}
                >
                  <span className={`text-[9px] font-black block mb-2 uppercase tracking-widest ${isActive ? 'text-indigo-200' : 'text-indigo-400 opacity-60'}`}>Chapter {i + 1}</span>
                  <p className="text-sm font-black leading-snug">{h.headline}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 md:p-16 space-y-10 no-scrollbar scroll-smooth bg-white">
          <div className="max-w-3xl mx-auto pb-44">
            {script.map((part, i) => {
              const isActive = activeBubbleIndex === i;
              return (
                <div
                  key={i}
                  data-index={i}
                  onClick={() => jumpToBubble(i)}
                  className={`mb-12 flex gap-5 items-start cursor-pointer transition-all duration-500 ${part.speaker === 'Alex' ? 'flex-row' : 'flex-row-reverse'} ${isActive ? 'scale-[1.02] opacity-100' : 'opacity-60 grayscale-[40%] hover:grayscale-0 hover:opacity-100'}`}
                >
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-lg ${part.speaker === 'Alex' ? 'bg-gradient-to-br from-indigo-500 to-indigo-700 text-white' : 'bg-gradient-to-br from-purple-500 to-purple-700 text-white'}`}>
                    <span className="font-black text-sm">{part.speaker[0]}</span>
                  </div>
                  <div className="flex-1 max-w-[85%]">
                    {part.headline && (
                      <div className="mb-6 text-center">
                        <span className="bg-white border-2 border-indigo-100 px-6 py-2.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] text-indigo-600 shadow-sm inline-block">
                          {part.headline}
                        </span>
                      </div>
                    )}
                    <div className={`p-8 rounded-[2.5rem] shadow-sm border-2 transition-all duration-500 ${isActive ? 'ring-8 ring-indigo-50 shadow-2xl border-indigo-200' : 'border-transparent'} ${part.speaker === 'Alex' ? 'bg-indigo-50/50 rounded-tl-none border-indigo-50 text-gray-900' : 'bg-indigo-600 text-white rounded-tr-none border-indigo-700'}`}>
                      <p className={`text-[9px] font-black uppercase tracking-[0.3em] mb-3 ${part.speaker === 'Alex' ? 'text-indigo-500' : 'text-indigo-200 opacity-80'}`}>{part.speaker}</p>
                      <p className="text-lg font-bold leading-relaxed tracking-tight">{part.text}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Responsive Play Bar */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[95%] max-w-5xl z-40 px-4 md:px-0">
        <div className="bg-white/80 backdrop-blur-2xl border-2 border-white/50 p-4 md:p-8 rounded-[3rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] flex flex-col gap-4 md:gap-6">

          {/* Main Progress Bar & Timestamps */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between px-2">
              <span className="text-[10px] font-black text-indigo-600 tabular-nums">{formatTime(currentTime)}</span>
              <span className="text-[10px] font-black text-gray-400 tabular-nums">{formatTime(duration)}</span>
            </div>
            <div
              className="h-4 w-full bg-gray-100/50 rounded-full cursor-pointer relative overflow-hidden group shadow-inner border border-gray-100 flex items-center"
              onClick={seek}
            >
              <div className="absolute inset-0 bg-indigo-50/30 opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="h-full bg-gradient-to-r from-indigo-500 to-indigo-700 transition-all duration-300 shadow-[0_0_12px_rgba(79,70,229,0.3)] relative z-10 rounded-full" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            {/* Speed Control - Hidden on mobile, shown on desktop */}
            <div className="hidden md:flex items-center gap-3 bg-gray-50/50 px-5 py-3 rounded-2xl border border-gray-100">
              <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Pace</span>
              <button
                onClick={() => {
                  const speeds = [0.8, 1.0, 1.25, 1.5, 2.0];
                  const currentIdx = speeds.indexOf(playbackSpeed);
                  const nextSpeed = speeds[(currentIdx + 1) % speeds.length];
                  setPlaybackSpeed(nextSpeed);
                  if (isPlaying && audioBuffer) startPlayback(audioBuffer, (audioContext.currentTime - startTime) * playbackSpeed);
                }}
                className="text-xs font-black text-indigo-700 hover:scale-110 transition-transform w-8"
              >
                {playbackSpeed}x
              </button>
            </div>

            {/* Main Controls - Center of the bar */}
            <div className="flex items-center gap-4 md:gap-8 flex-1 justify-center">
              <button
                onClick={() => jumpToBubble(Math.max(0, activeBubbleIndex - 1))}
                className="p-3 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all active:scale-95"
              >
                <FastForward size={22} className="rotate-180" />
              </button>

              <button
                onClick={handlePlayToggle}
                disabled={isLoadingAudio}
                className={`w-16 h-16 md:w-20 md:h-20 rounded-3xl flex items-center justify-center shadow-2xl transition-all disabled:opacity-50 hover:scale-110 active:scale-95 ${!audioBuffer ? 'bg-indigo-500 shadow-indigo-200' : 'bg-indigo-600 shadow-indigo-100'}`}
              >
                {isLoadingAudio ? <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin" /> : !audioBuffer ? <Sparkles size={32} className="text-white" /> : isPlaying ? <Pause size={36} fill="white" className="text-white" /> : <Play size={36} className="ml-1 text-white" fill="white" />}
              </button>

              <button
                onClick={() => jumpToBubble(Math.min(script.length - 1, activeBubbleIndex + 1))}
                className="p-3 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all active:scale-95"
              >
                <FastForward size={22} />
              </button>
            </div>

            {/* Extra Options - Responsive hide */}
            <div className="flex items-center gap-3">
              <button onClick={() => { setProgress(0); setPausedAt(0); if (isPlaying && audioBuffer) startPlayback(audioBuffer, 0); }} className="p-3 bg-gray-50/50 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-2xl border border-gray-100 transition-all md:flex hidden">
                <RotateCcw size={20} />
              </button>

              <div className="md:hidden flex items-center gap-2 bg-indigo-600 text-white px-3 py-2 rounded-xl text-[10px] font-black">
                {playbackSpeed}x
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const FlashcardSlider: React.FC<{ cards: Flashcard[] }> = ({ cards }) => {
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const next = () => {
    setIsFlipped(false);
    setIndex((index + 1) % cards.length);
  };
  const prev = () => {
    setIsFlipped(false);
    setIndex((index - 1 + cards.length) % cards.length);
  };

  return (
    <div className="flex flex-col items-center py-10 md:py-20 w-full animate-in fade-in duration-500">
      <div className="mb-12 text-center">
        <span className="text-[11px] font-black text-indigo-600 bg-indigo-50/50 backdrop-blur-sm px-6 py-2.5 rounded-full uppercase tracking-[0.3em] border border-indigo-100/50 shadow-sm">
          Educational Concept {index + 1} of {cards.length}
        </span>
      </div>

      <div className="relative w-full max-w-3xl px-6 flex items-center gap-6 md:gap-12">
        <button
          onClick={prev}
          className="hidden md:flex p-5 bg-white/80 backdrop-blur-xl border border-white/50 rounded-full text-gray-400 hover:text-indigo-600 shadow-xl hover:shadow-indigo-100/50 transition-all active:scale-90 hover:scale-110 group"
        >
          <ChevronLeft size={32} className="group-hover:-translate-x-1 transition-transform" />
        </button>

        <div
          onClick={() => setIsFlipped(!isFlipped)}
          className="flex-1 h-[450px] md:h-[550px] relative cursor-pointer group perspective-2000"
        >
          <div className={`relative w-full h-full text-center transition-transform duration-1000 preserve-3d ${isFlipped ? 'rotate-y-180' : ''}`}>

            {/* Front of Card */}
            <div className="absolute inset-0 bg-white border-2 border-indigo-50 rounded-[3rem] flex flex-col items-center justify-center p-8 md:p-12 backface-hidden shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] transition-all group-hover:border-indigo-200 group-hover:shadow-indigo-100/30 overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full -mr-20 -mt-20 blur-3xl opacity-50 group-hover:opacity-80 transition-opacity" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-50 rounded-full -ml-20 -mb-20 blur-3xl opacity-50 group-hover:opacity-80 transition-opacity" />

              <div className="relative z-10 w-16 h-16 bg-indigo-600 text-white rounded-2xl flex items-center justify-center mb-6 md:mb-8 shadow-2xl shadow-indigo-100 group-hover:scale-110 transition-transform shrink-0">
                <Brain size={28} />
              </div>

              <div className="relative z-10 flex-1 flex items-center justify-center w-full min-h-0">
                <p className="text-xl md:text-3xl font-black text-gray-950 leading-tight tracking-tight max-w-md">{cards[index].question}</p>
              </div>

              <div className="relative z-10 mt-6 md:mt-8 flex flex-col items-center gap-3 shrink-0">
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] flex items-center gap-2 bg-indigo-50/50 px-4 py-2 rounded-full border border-indigo-100/30">
                  <RotateCcw size={14} className="animate-spin-slow" /> Tap to reveal logic
                </span>
                <div className="flex gap-1.5 opacity-20">
                  {[...Array(3)].map((_, i) => <div key={i} className="w-1.5 h-1.5 rounded-full bg-indigo-600" />)}
                </div>
              </div>
            </div>

            {/* Back of Card */}
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-600 to-indigo-800 text-white rounded-[3rem] flex flex-col items-center justify-center p-8 md:p-16 rotate-y-180 backface-hidden shadow-2xl border-4 border-white/10 overflow-hidden">
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 mix-blend-overlay" />
              <div className="absolute -top-32 -left-32 w-96 h-96 bg-white/20 rounded-full blur-[100px]" />

              <div className="relative z-10 bg-white/10 backdrop-blur-md border border-white/20 px-6 py-2 rounded-full mb-6 md:mb-8 shrink-0">
                <span className="text-[10px] font-black uppercase tracking-[0.3em]">The Deep Logic</span>
              </div>

              <div className="relative z-10 flex-1 w-full overflow-y-auto no-scrollbar py-2 min-h-0">
                <p className="text-lg md:text-2xl font-bold leading-relaxed tracking-tight selection:bg-white selection:text-indigo-900">{cards[index].answer}</p>
              </div>

              <div className="relative z-10 mt-6 md:mt-8 pt-6 border-t border-white/10 w-full flex justify-between items-center shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                    <Sparkles size={16} />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest opacity-60">Concept {index + 1}</span>
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest opacity-80 bg-white/10 px-4 py-2 rounded-xl">Tap return</span>
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={next}
          className="hidden md:flex p-5 bg-white/80 backdrop-blur-xl border border-white/50 rounded-full text-gray-400 hover:text-indigo-600 shadow-xl hover:shadow-indigo-100/50 transition-all active:scale-90 hover:scale-110 group"
        >
          <ChevronRight size={32} className="group-hover:translate-x-1 transition-transform" />
        </button>
      </div>

      <div className="flex md:hidden items-center gap-8 mt-16">
        <button onClick={prev} className="p-6 bg-white/80 backdrop-blur-xl border border-gray-100 shadow-xl rounded-[2rem] text-gray-600 active:scale-90 transition-all shrink-0"><ChevronLeft size={28} /></button>
        <button onClick={next} className="p-6 bg-white/80 backdrop-blur-xl border border-gray-100 shadow-xl rounded-[2rem] text-gray-600 active:scale-90 transition-all shrink-0"><ChevronRight size={28} /></button>
      </div>
    </div>
  );
};

const QuizResults: React.FC<{ questions: QuizQuestion[], onRetry: () => void, onSaveResults: () => void }> = ({ questions, onRetry, onSaveResults }) => {
  const score = questions.filter(q => q.userAnswer === q.correctAnswer).length;
  return (
    <div className="max-w-3xl mx-auto py-8 md:py-12 px-4 md:px-6 animate-in fade-in duration-500 pb-20 md:pb-32">
      <div className="text-center mb-10 md:mb-12">
        <div className="w-16 h-16 md:w-24 md:h-24 bg-green-50 text-green-600 rounded-[1.5rem] md:rounded-[2rem] flex items-center justify-center mx-auto mb-4 md:mb-6 shadow-xl shadow-green-100/50">
          <Check className="w-8 h-8 md:w-12 md:h-12" />
        </div>
        <h3 className="text-2xl md:text-4xl font-black text-gray-900 tracking-tighter leading-tight">Mastery Score: {score}/{questions.length}</h3>
        <p className="text-gray-500 font-medium mt-2 text-sm md:text-base">Here's how you did on your latest study session!</p>
      </div>

      <div className="space-y-8 mb-16">
        {questions.map((q, idx) => (
          <div key={idx} className="bg-white p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex flex-col md:flex-row items-start gap-4 md:gap-6 mb-6 md:mb-8">
              <div className={`w-8 h-8 md:w-10 md:h-10 rounded-xl md:rounded-2xl flex items-center justify-center shrink-0 font-black text-xs md:text-sm shadow-sm ${q.userAnswer === q.correctAnswer ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                {idx + 1}
              </div>
              <h4 className="text-lg md:text-xl font-black text-gray-950 leading-tight">{q.question}</h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {q.options.map((opt, i) => {
                const isCorrect = i === q.correctAnswer;
                const isSelected = i === q.userAnswer;
                return (
                  <div key={i} className={`p-5 rounded-2xl border-2 text-sm font-bold flex justify-between items-center transition-all ${isCorrect ? 'bg-green-50 border-green-500 text-green-950' : isSelected ? 'bg-red-50 border-red-500 text-red-950' : 'bg-gray-50 border-transparent text-gray-500 opacity-60'}`}>
                    {opt}
                    {isCorrect && <Check size={20} className="text-green-600" />}
                    {isSelected && !isCorrect && <X size={20} className="text-red-600" />}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col md:flex-row gap-4 md:gap-6">
        <button onClick={onRetry} className="flex-1 bg-white border-2 md:border-3 border-indigo-600 text-indigo-600 py-4 md:py-6 rounded-2xl md:rounded-[1.5rem] font-black uppercase tracking-widest hover:bg-indigo-50 transition-all active:scale-95 shadow-xl shadow-indigo-100/20 text-xs md:text-sm">Retry Session</button>
        <button onClick={onSaveResults} className="flex-1 bg-indigo-600 text-white py-4 md:py-6 rounded-2xl md:rounded-[1.5rem] font-black uppercase tracking-widest shadow-2xl shadow-indigo-200 hover:scale-[1.02] active:scale-95 transition-all text-xs md:text-sm">Save to History</button>
      </div>
    </div>
  );
};

const QuizView: React.FC<{ questions: QuizQuestion[], onFinish: (results: QuizQuestion[]) => void }> = ({ questions, onFinish }) => {
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [sessionResults, setSessionResults] = useState<QuizQuestion[]>(questions);

  const handleSelect = (i: number) => {
    if (selected !== null) return;
    setSelected(i);
    const updated = [...sessionResults];
    updated[idx] = { ...updated[idx], userAnswer: i };
    setSessionResults(updated);
  };

  const next = () => {
    if (idx < questions.length - 1) {
      setIdx(idx + 1);
      setSelected(null);
    } else {
      onFinish(sessionResults);
    }
  };

  const question = questions[idx];

  return (
    <div className="max-w-2xl mx-auto py-8 md:py-16 px-4 md:px-6">
      <div className="mb-4 text-[10px] md:text-[11px] font-black text-rose-500 uppercase tracking-[0.2em] bg-rose-50 px-3 md:px-4 py-1 md:py-1.5 rounded-full inline-block">Study Quest {idx + 1} / {questions.length}</div>
      <h3 className="text-2xl md:text-3xl font-black text-gray-950 mb-8 md:mb-12 tracking-tight leading-tight">{question.question}</h3>
      <div className="space-y-4 md:space-y-5 mb-10 md:mb-14">
        {question.options.map((opt, i) => (
          <button
            key={i} onClick={() => handleSelect(i)}
            className={`w-full text-left p-7 rounded-[1.5rem] border-3 font-bold transition-all flex justify-between items-center group active:scale-[0.98] ${selected === null ? 'border-gray-100 hover:border-indigo-400 hover:bg-indigo-50/50 hover:shadow-xl' : i === question.correctAnswer ? 'border-green-500 bg-green-50 text-green-950 shadow-lg' : i === selected ? 'border-red-500 bg-red-50 text-red-950 shadow-lg' : 'border-gray-50 opacity-40 text-gray-500'}`}
          >
            <span className="text-lg text-indigo-950 font-black">{opt}</span>
            {selected !== null && i === question.correctAnswer && <div className="bg-green-500 text-white p-1 rounded-full"><Check size={20} /></div>}
          </button>
        ))}
      </div>
      {selected !== null && (
        <button onClick={next} className="w-full bg-indigo-700 text-white py-5 md:py-6 rounded-[1.25rem] md:rounded-[1.5rem] font-black uppercase tracking-[0.2em] md:tracking-[0.3em] shadow-2xl shadow-indigo-200 hover:scale-[1.02] active:scale-95 transition-all text-xs md:text-sm">
          {idx === questions.length - 1 ? 'Reveal Results' : 'Continue Quest'}
        </button>
      )}
    </div>
  );
};

const FlashcardConfigView: React.FC<{ onGenerate: (count: number) => void }> = ({ onGenerate }) => {
  const [count, setCount] = useState(10);
  return (
    <div className="max-w-xl mx-auto py-10 md:py-20 animate-in fade-in zoom-in duration-300">
      <div className="text-center mb-8 md:mb-12 px-4">
        <div className="w-16 h-16 md:w-20 md:h-20 bg-indigo-50 text-indigo-600 rounded-[1.5rem] md:rounded-[2rem] flex items-center justify-center mx-auto mb-6 md:mb-8 shadow-xl shadow-indigo-100/50">
          <Brain className="w-8 h-8 md:w-10 md:h-10" />
        </div>
        <h3 className="text-2xl md:text-4xl font-black text-gray-950 tracking-tighter">Study Mode</h3>
        <p className="text-gray-500 font-medium text-base md:text-lg mt-2">Deep dive into the core concepts and master your material.</p>
      </div>
      <div className="bg-white p-8 md:p-12 rounded-[2rem] md:rounded-[3rem] border border-gray-100 shadow-sm space-y-10 md:space-y-12 mx-4">
        <div className="space-y-4 md:space-y-6 text-center">
          <div className="flex flex-col items-center">
            <span className="text-6xl md:text-8xl font-black text-indigo-700 tracking-tighter">{count}</span>
            <p className="text-[10px] md:text-[11px] font-black uppercase tracking-widest text-gray-400 mt-1 md:mt-2">Study Concepts</p>
          </div>
          <input
            type="range" min="5" max="30" step="1"
            value={count} onChange={(e) => setCount(parseInt(e.target.value))}
            className="w-full h-2 md:h-3 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>
        <button
          onClick={() => onGenerate(count)}
          className="w-full bg-indigo-700 text-white py-4 md:py-6 rounded-2xl md:rounded-[1.5rem] font-black uppercase tracking-widest md:tracking-[0.2em] shadow-2xl shadow-indigo-200 hover:scale-105 active:scale-95 transition-all text-sm"
        >
          Start Study Session <Sparkles size={18} className="md:w-5 md:h-5 ml-2 inline" />
        </button>
      </div>
    </div>
  );
};

const QuizConfigView: React.FC<{ onGenerate: (config: QuizConfig) => void }> = ({ onGenerate }) => {
  const [config, setConfig] = useState<QuizConfig>({ count: 10, complexity: 'Medium', type: 'General' });

  return (
    <div className="max-w-xl mx-auto py-8 md:py-12 animate-in fade-in zoom-in duration-300">
      <div className="text-center mb-10 md:mb-12 px-4">
        <div className="w-16 h-16 md:w-20 md:h-20 bg-rose-50 text-rose-500 rounded-[1.5rem] md:rounded-[2rem] flex items-center justify-center mx-auto mb-6 md:mb-8 shadow-xl shadow-rose-100/50">
          <Settings className="w-8 h-8 md:w-10 md:h-10" />
        </div>
        <h3 className="text-2xl md:text-4xl font-black text-gray-950 tracking-tighter">Quiz Setup</h3>
        <p className="text-gray-500 font-medium text-base md:text-lg mt-2">Set up your quiz to focus on what you want to practice today.</p>
      </div>

      <div className="space-y-8 md:space-y-10 bg-white p-8 md:p-12 rounded-[2rem] md:rounded-[3rem] border border-gray-100 shadow-sm mx-4">
        <div className="space-y-4 md:space-y-6">
          <label className="text-[10px] md:text-[11px] font-black uppercase tracking-widest text-gray-400">Number of Questions: {config.count}</label>
          <input
            type="range" min="5" max="30" step="5"
            value={config.count} onChange={(e) => setConfig({ ...config, count: parseInt(e.target.value) })}
            className="w-full h-2 md:h-3 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-rose-500"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <div className="space-y-3 md:space-y-4">
            <label className="text-[10px] md:text-[11px] font-black uppercase tracking-widest text-gray-400">Difficulty</label>
            <select value={config.complexity} onChange={(e) => setConfig({ ...config, complexity: e.target.value as any })} className="w-full p-4 md:p-5 bg-gray-50 border-none rounded-2xl md:rounded-[1.5rem] font-black text-xs md:text-sm text-gray-950 outline-none focus:ring-4 focus:ring-rose-200 shadow-inner">
              <option>Easy</option><option>Medium</option><option>Hard</option>
            </select>
          </div>
          <div className="space-y-3 md:space-y-4">
            <label className="text-[10px] md:text-[11px] font-black uppercase tracking-widest text-gray-400">Type</label>
            <select value={config.type} onChange={(e) => setConfig({ ...config, type: e.target.value as any })} className="w-full p-4 md:p-5 bg-gray-50 border-none rounded-2xl md:rounded-[1.5rem] font-black text-xs md:text-sm text-gray-950 outline-none focus:ring-4 focus:ring-rose-200 shadow-inner">
              <option value="General">Study Flow</option><option value="Exam">Final Exam</option>
            </select>
          </div>
        </div>

        <button onClick={() => onGenerate(config)} className="w-full bg-rose-500 text-white py-4 md:py-6 rounded-2xl md:rounded-[1.5rem] font-black uppercase tracking-widest md:tracking-[0.2em] shadow-2xl shadow-rose-200 hover:scale-105 active:scale-95 transition-all text-sm">
          Start Quiz <Sparkles size={18} className="md:w-5 md:h-5 ml-2 inline" />
        </button>
      </div>
    </div>
  );
};

const DocumentArea: React.FC<DocumentAreaProps> = ({ tab, setTab, document, isGenerating, onSave, onUpdateDoc, onGeneratingState, onPodcastGenerate }) => {
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'slider'>('slider');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { gatekeep } = useGatekeeper();

  const handlePrint = (tabName: string) => {
    window.print();
  };

  const handleTabChange = (newTab: ViewerTab) => {
    setTab(newTab);
  };

  const fileUrl = useMemo(() => {
    if (!document.base64) return null;
    try {
      const binaryString = window.atob(document.base64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
      const blob = new Blob([bytes], { type: 'application/pdf' });
      return URL.createObjectURL(blob);
    } catch (e) { return null; }
  }, [document.base64]);

  const startPodcastGeneration = async () => {
    if (document.podcastScript) return;
    if (!gatekeep('podcasts')) return;

    onGeneratingState('podcast');
    setErrorMessage(null);
    try {
      const script = await generatePodcastScript(document.base64, document.name, document.mimeType);
      onUpdateDoc({ podcastScript: script });
      onPodcastGenerate();
    } catch (e: any) {
      console.error(e);
      setErrorMessage(e?.message?.includes('503') || e?.message?.includes('demand')
        ? "We're juggling a lot of study sessions right now! Give us a quick moment and try again."
        : "Oops, we couldn't create your podcast. Let's try once more?");
    } finally { onGeneratingState(null); }
  };

  const triggerSummary = async () => {
    if (document.summary && document.summary !== 'No summary available.') return;

    onGeneratingState('summary');
    setErrorMessage(null);
    try {
      const summary = await generateSummary(document.base64, document.name, document.mimeType);
      onUpdateDoc({ summary: summary || 'No summary available.' });
    } catch (e: any) {
      console.error(e);
      setErrorMessage("Lots of people are studying today! Let's wait a few seconds and try once more.");
    } finally { onGeneratingState(null); }
  };

  const triggerFlashcards = async (count: number) => {
    if (!gatekeep('flow_maps', document.flashcards?.length ? 3 : 0)) return;

    onGeneratingState('flashcards');
    setErrorMessage(null);
    try {
      const cards = await generateFlashcards(document.base64, document.mimeType, count);
      const newDeck = [...(document.flashcards || []), ...cards.map((c: any) => ({ ...c, id: Date.now().toString() + Math.random() }))];
      onUpdateDoc({ flashcards: newDeck });
    } catch (e: any) {
      console.error(e);
      setErrorMessage("Whew! We're processing a lot of notes right now. Let's try again in 30 seconds!");
    } finally { onGeneratingState(null); }
  };
  const triggerDeepSummary = async () => {
    onGeneratingState('flow');
    setErrorMessage(null);
    try {
      const deepSummary = await generateDeepSummary(document.base64, document.name, document.mimeType);
      onUpdateDoc({ deepSummary: deepSummary || 'No deep summary available.' });
    } catch (e: any) {
      console.error(e);
      setErrorMessage("We're catching our breath from all the studying! Try again in a few seconds.");
    } finally { onGeneratingState(null); }
  };

  const triggerQuiz = async (config: QuizConfig) => {
    if (!gatekeep('quizzes', document.quiz?.length ? 3 : 0)) return;

    onGeneratingState('quiz');
    setErrorMessage(null);
    try {
      const questions = await generateQuiz(document.base64, document.mimeType, config);
      onUpdateDoc({ quiz: questions });
      setShowResults(false);
    } catch (e: any) {
      console.error(e);
      setErrorMessage("We're setting up other quizzes right now. Let's try again in a bit!");
    } finally { onGeneratingState(null); }
  };

  const triggerAssignment = async () => {
    onGeneratingState('assignment');
    setErrorMessage(null);
    try {
      const solution = await generateAssignmentSolution(document.base64, document.name, document.mimeType);
      onUpdateDoc({ assignmentSolution: solution || 'No assignment solution available.' });
    } catch (e: any) {
      console.error(e);
      setErrorMessage("We're hard at work on other assignments. Give us a few minutes!");
    } finally { onGeneratingState(null); }
  };

  const tabs: { id: ViewerTab; icon: any; label: string }[] = [
    { id: 'read', icon: FileText, label: 'Read' },
    { id: 'summary', icon: AlignLeft, label: 'Summary' },
    { id: 'podcast', icon: Headphones, label: 'Podcast' },
    { id: 'flow', icon: Sparkles, label: 'Deep Summary' },
    { id: 'assignment', icon: Clipboard, label: 'Assignment' },
    { id: 'quiz', icon: HelpCircle, label: 'Quiz' }
  ];

  return (
    <div className={`bg-white rounded-2xl md:rounded-3xl shadow-xl border border-gray-100 flex flex-col overflow-hidden transition-all duration-500 ${isFullScreen ? 'fixed inset-0 z-[200] h-screen w-screen rounded-none' : 'min-h-[800px] flex-1 relative'}`}>
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between border-b bg-gray-50/90 backdrop-blur-xl px-1 md:px-6 py-1 md:py-0 shrink-0 z-30">
        <div className="flex justify-around md:justify-start md:overflow-x-auto no-scrollbar gap-1 md:gap-4 flex-1 scroll-smooth snap-x snap-mandatory">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => handleTabChange(t.id)}
              className={`flex-shrink-0 snap-start flex items-center gap-2 px-4 md:px-6 py-4 md:py-5 border-b-2 transition-all relative
                ${tab === t.id
                  ? 'border-indigo-600 text-indigo-700 bg-white/50'
                  : 'border-transparent text-gray-400 hover:text-gray-600 hover:border-gray-200'}
              `}
            >
              <t.icon size={20} className={`md:w-[18px] md:h-[18px] ${tab === t.id ? 'text-indigo-600' : ''}`} />
              <span className="hidden md:inline text-[10px] md:text-xs font-black uppercase tracking-widest whitespace-nowrap">{t.label}</span>
              {tab === t.id && (
                <div className="absolute inset-x-0 bottom-[-2px] h-[2px] bg-indigo-600 animate-in fade-in duration-300" />
              )}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 py-2 md:py-0">
          <button onClick={() => setIsFullScreen(!isFullScreen)} className="p-3 text-gray-400 hover:text-indigo-600 hover:bg-white rounded-2xl transition-all shadow-sm">
            {isFullScreen ? <Minimize2 size={24} /> : <Maximize2 size={24} />}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden relative flex flex-col bg-white">
        {/* Error Toast */}
        {errorMessage && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md px-4 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="bg-rose-50 border-2 border-rose-200 p-5 rounded-[2rem] shadow-2xl flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-rose-500 text-white rounded-2xl flex items-center justify-center shrink-0">
                  <AlertCircle size={20} />
                </div>
                <p className="text-sm font-black text-rose-950 leading-tight">{errorMessage}</p>
              </div>
              <button
                onClick={() => setErrorMessage(null)}
                className="p-2 hover:bg-rose-100 rounded-xl transition-colors text-rose-400 hover:text-rose-600"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        )}

        {isGenerating === tab && (
          <div className="absolute inset-0 z-50 bg-white/98 backdrop-blur-md flex flex-col items-center justify-center text-center p-12 animate-in fade-in duration-300">
            <div className="w-20 h-20 border-5 border-indigo-600 border-t-transparent rounded-full animate-spin mb-8 shadow-2xl shadow-indigo-100" />
            <h3 className="text-3xl font-black text-gray-950 mb-3 tracking-tighter">Generating..</h3>
            <p className="text-gray-500 font-bold text-lg max-w-sm">Our engine is synthesizing deep context for your session.</p>
          </div>
        )}

        {tab === 'read' && (
          <div className="flex-1 w-full bg-white flex flex-col min-h-0">
            {fileUrl ? (
              <iframe src={fileUrl} className="flex-1 w-full border-none" title="Doc Viewer" key={fileUrl} />
            ) : (
              <div className="flex flex-col items-center justify-center h-full p-20 text-center">
                <FileType size={80} className="text-indigo-200 mb-8" />
                <h3 className="text-3xl font-black text-gray-950 mb-4">{document.name}</h3>
                <a href={fileUrl || '#'} target="_blank" rel="noreferrer" className="bg-indigo-600 text-white px-12 py-5 rounded-[1.5rem] font-black uppercase tracking-widest shadow-2xl shadow-indigo-100">Open Full Viewer</a>
              </div>
            )}
          </div>
        )}

        {tab === 'summary' && (
          <div className="p-4 md:p-20 overflow-y-auto no-scrollbar flex-1 bg-white">
            <div className="max-w-5xl mx-auto">
              {document.summary && document.summary !== 'No summary available.' ? (
                <>
                  <div className="flex justify-end mb-12 print:hidden">
                    <button onClick={() => handlePrint('Summary')} className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-indigo-700 bg-indigo-50 px-6 py-3.5 rounded-[1.25rem] border-2 border-indigo-100 hover:bg-indigo-100 transition-all shadow-sm active:scale-95">
                      <Printer size={16} /> Print Summary
                    </button>
                  </div>
                  <MarkdownView content={document.summary} />
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 md:py-20 text-center animate-in zoom-in duration-500">
                  <div className="w-16 h-16 md:w-24 md:h-24 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center mb-6 md:mb-10 shadow-xl shadow-blue-50">
                    <FileText className="w-8 h-8 md:w-12 md:h-12" />
                  </div>
                  <h3 className="text-2xl md:text-4xl font-black text-gray-950 mb-3 md:mb-4 tracking-tighter">Smart Summary</h3>
                  <p className="text-gray-500 max-w-sm mb-8 md:mb-10 text-base md:text-lg font-medium leading-relaxed">Let's turn this document into a clear, structured summary to help you master the material faster.</p>
                  <button
                    onClick={triggerSummary}
                    className="bg-indigo-600 text-white px-8 md:px-12 py-4 md:py-5 rounded-2xl font-black uppercase tracking-widest shadow-2xl shadow-indigo-100 hover:scale-105 active:scale-95 transition-all flex items-center gap-3 text-xs md:text-sm"
                  >
                    Generate Summary <Sparkles size={18} className="md:w-5 md:h-5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'podcast' && (
          <div className="flex-1 overflow-hidden bg-white flex flex-col">
            {document.podcastScript ? (
              <>
                <div className="px-6 py-4 flex justify-end border-b bg-gray-50/50 print:hidden">
                  <button onClick={() => handlePrint('Podcast Script')} className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-indigo-700 bg-white px-5 py-3 rounded-xl border border-indigo-100 hover:bg-indigo-50 transition-all shadow-sm active:scale-95">
                    <Printer size={14} /> Print Podcast Script
                  </button>
                </div>
                <PodcastViewer
                  script={document.podcastScript}
                  audio={document.podcastAudio}
                  onUpdateAudio={(base64) => onUpdateDoc({ podcastAudio: base64 })}
                />
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full p-8 md:p-20 text-center animate-in zoom-in duration-500">
                <div className="w-24 h-24 md:w-32 md:h-32 bg-purple-50 text-purple-600 rounded-[2rem] md:rounded-[3rem] flex items-center justify-center mb-8 md:mb-10 shadow-2xl shadow-purple-100/50">
                  <Headphones className="w-12 h-12 md:w-16 md:h-16" />
                </div>
                <h3 className="text-3xl md:text-5xl font-black text-gray-950 mb-4 md:mb-6 tracking-tighter">Podcast Deep Dive</h3>
                <p className="text-gray-500 max-w-md mb-10 md:mb-12 text-lg md:text-xl font-medium leading-relaxed">Turn your notes into a natural discussion between two hosts. Master concepts by listening on the go.</p>
                <button
                  onClick={startPodcastGeneration}
                  disabled={isGenerating === 'podcast'}
                  className="relative overflow-hidden bg-indigo-700 text-white px-10 md:px-16 py-5 md:py-6 rounded-[1.5rem] md:rounded-[2rem] font-black uppercase tracking-[0.2em] md:tracking-[0.3em] shadow-2xl shadow-indigo-200 hover:scale-105 active:scale-95 transition-all flex items-center gap-3 md:gap-4 text-xs md:text-sm disabled:opacity-50"
                >
                  {isGenerating === 'podcast' ? (
                    <>Processing Analysis... <div className="w-4 h-4 md:w-5 md:h-5 border-2 md:border-3 border-white/30 border-t-white rounded-full animate-spin" /></>
                  ) : (
                    <>Generate Podcast <Sparkles size={20} className="md:w-6 md:h-6" /></>
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'flow' && (
          <div className="p-4 md:p-20 overflow-y-auto no-scrollbar flex-1 bg-white">
            <div className="max-w-5xl mx-auto">
              {document.deepSummary && document.deepSummary !== 'No deep summary available.' ? (
                <>
                  <div className="flex justify-end mb-12 print:hidden">
                    <button onClick={() => handlePrint('Deep Summary')} className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-indigo-700 bg-indigo-50 px-6 py-3.5 rounded-[1.25rem] border-2 border-indigo-100 hover:bg-indigo-100 transition-all shadow-sm active:scale-95">
                      <Printer size={16} /> Print Deep Summary
                    </button>
                  </div>
                  <MarkdownView content={document.deepSummary} />
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 md:py-20 text-center animate-in zoom-in duration-500">
                  <div className="w-16 h-16 md:w-24 md:h-24 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center mb-6 md:mb-10 shadow-xl shadow-indigo-50">
                    <Sparkles className="w-8 h-8 md:w-12 md:h-12" />
                  </div>
                  <h3 className="text-2xl md:text-4xl font-black text-gray-950 mb-3 md:mb-4 tracking-tighter">Deep Summary</h3>
                  <p className="text-gray-500 max-w-sm mb-8 md:mb-10 text-base md:text-lg font-medium leading-relaxed">Get a detailed, deep-dive explanation of your material. Perfect for complex topics!</p>
                  <button
                    onClick={triggerDeepSummary}
                    className="bg-indigo-600 text-white px-8 md:px-12 py-4 md:py-5 rounded-2xl font-black uppercase tracking-widest shadow-2xl shadow-indigo-100 hover:scale-105 active:scale-95 transition-all flex items-center gap-3 text-xs md:text-sm"
                  >
                    Generate Deep Summary <Sparkles size={18} className="md:w-5 md:h-5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'assignment' && (
          <div className="p-4 md:p-20 overflow-y-auto no-scrollbar flex-1 bg-white">
            <div className="max-w-5xl mx-auto">
              {document.assignmentSolution && document.assignmentSolution !== 'No assignment solution available.' ? (
                <>
                  <div className="flex justify-end mb-12 print:hidden">
                    <button onClick={() => handlePrint('Assignment Solution')} className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-indigo-700 bg-indigo-50 px-6 py-3.5 rounded-[1.25rem] border-2 border-indigo-100 hover:bg-indigo-100 transition-all shadow-sm active:scale-95">
                      <Printer size={16} /> Print Solution
                    </button>
                  </div>
                  <MarkdownView content={document.assignmentSolution} />
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 md:py-20 text-center animate-in zoom-in duration-500">
                  <div className="w-16 h-16 md:w-24 md:h-24 bg-rose-50 text-rose-600 rounded-3xl flex items-center justify-center mb-6 md:mb-10 shadow-xl shadow-rose-50">
                    <Clipboard className="w-8 h-8 md:w-12 md:h-12" />
                  </div>
                  <h3 className="text-2xl md:text-4xl font-black text-gray-950 mb-3 md:mb-4 tracking-tighter">Smart Assignment Solver</h3>
                  <p className="text-gray-500 max-w-sm mb-8 md:mb-10 text-base md:text-lg font-medium leading-relaxed">Turn your PDF into a completed guide. We'll help research, explain, and solve every requirement for you.</p>
                  <button
                    onClick={triggerAssignment}
                    className="bg-rose-600 text-white px-8 md:px-12 py-4 md:py-5 rounded-2xl font-black uppercase tracking-widest shadow-2xl shadow-rose-100 hover:scale-105 active:scale-95 transition-all flex items-center gap-3 text-xs md:text-sm"
                  >
                    Solve Assignment <Sparkles size={18} className="md:w-5 md:h-5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'quiz' && (
          <div className="p-4 md:p-16 overflow-y-auto no-scrollbar flex-1 bg-white">
            {showResults && document.quiz ? (
              <QuizResults questions={document.quiz} onRetry={() => setShowResults(false)} onSaveResults={() => onSave('quiz')} />
            ) : document.quiz ? (
              <div className="flex flex-col items-center">
                <div className="w-full max-w-2xl flex justify-between mb-8">
                  <button onClick={() => onUpdateDoc({ quiz: undefined })} className="text-[10px] font-black text-gray-400 uppercase tracking-widest hover:text-rose-500 flex items-center gap-2">
                    <RotateCcw size={14} /> New Quiz
                  </button>
                </div>
                <QuizView questions={document.quiz} onFinish={(res) => { onUpdateDoc({ quiz: res }); setShowResults(true); }} />
              </div>
            ) : <QuizConfigView onGenerate={triggerQuiz} />}
          </div>
        )}
      </div>
    </div>
  );
};

export default DocumentArea;
