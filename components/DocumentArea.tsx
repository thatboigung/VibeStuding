
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { ViewerTab, Document, Flashcard, QuizQuestion, PodcastPart, QuizConfig } from '../types';
import {
  FileText, AlignLeft, Info, ExternalLink, FileType, Presentation,
  Download, Volume2, Brain, HelpCircle, Save, Maximize2, Minimize2,
  ChevronLeft, ChevronRight, Check, AlertCircle, Headphones, Play, Pause, Square, Music, List, Settings, Sparkles, X, RotateCcw, FastForward, PlayCircle, Plus,
  Lock
} from 'lucide-react';
import {
  generatePodcastAudio,
  generatePodcastScript,
  generateSummary,
  generateFlashcards,
  generateQuiz
} from '../services/geminiService';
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

const PodcastViewer: React.FC<{ script: PodcastPart[] }> = ({ script }) => {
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

  return (
    <div className="flex flex-col h-full bg-indigo-50/20">
      <div className="flex-1 overflow-hidden flex">
        <div className="hidden lg:block w-72 border-r bg-white p-6 overflow-y-auto no-scrollbar shrink-0">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-indigo-400 mb-6 flex items-center gap-2">
            <List size={14} /> Chapters
          </h3>
          <div className="space-y-4">
            {headlines.map((h, i) => {
              const scriptIdx = script.indexOf(h);
              const isActive = activeBubbleIndex >= scriptIdx && (i === headlines.length - 1 || activeBubbleIndex < script.indexOf(headlines[i + 1]));
              return (
                <button
                  key={i}
                  onClick={() => jumpToBubble(scriptIdx)}
                  className={`w-full text-left p-4 rounded-2xl transition-all group border ${isActive ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg scale-105' : 'bg-white text-gray-800 border-gray-100 hover:border-indigo-200'}`}
                >
                  <span className={`text-[10px] font-black block mb-1 uppercase tracking-widest ${isActive ? 'text-indigo-200' : 'text-indigo-400 opacity-60'}`}>Chapter 0{i + 1}</span>
                  <p className="text-xs font-bold leading-tight">{h.headline}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 md:p-12 space-y-8 no-scrollbar scroll-smooth">
          <div className="max-w-3xl mx-auto pb-32">
            {script.map((part, i) => {
              const isActive = activeBubbleIndex === i;
              return (
                <div
                  key={i}
                  data-index={i}
                  onClick={() => jumpToBubble(i)}
                  className={`mb-10 flex gap-4 items-start cursor-pointer transition-all duration-300 ${part.speaker === 'Alex' ? 'flex-row' : 'flex-row-reverse'} ${isActive ? 'scale-105 opacity-100' : 'opacity-70 grayscale-[30%] hover:grayscale-0 hover:opacity-100'}`}
                >
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-md ${part.speaker === 'Alex' ? 'bg-indigo-600 text-white' : 'bg-purple-600 text-white'}`}>
                    <span className="font-black text-xs">{part.speaker[0]}</span>
                  </div>
                  <div className="flex-1">
                    {part.headline && (
                      <div className="mb-4 text-center">
                        <span className="bg-indigo-600 border border-indigo-700 px-5 py-2 rounded-full text-[11px] font-black uppercase tracking-widest text-white shadow-xl shadow-indigo-100/50">
                          {part.headline}
                        </span>
                      </div>
                    )}
                    <div className={`p-6 rounded-[2.5rem] shadow-sm border transition-all ${isActive ? 'ring-4 ring-indigo-500/20 shadow-indigo-100 border-indigo-300' : 'border-transparent'} ${part.speaker === 'Alex' ? 'bg-white rounded-tl-none border-indigo-50 text-gray-800' : 'bg-indigo-700 text-white rounded-tr-none border-indigo-800'}`}>
                      <p className={`text-[10px] font-black uppercase tracking-widest mb-2 ${part.speaker === 'Alex' ? 'text-indigo-400' : 'text-indigo-200 opacity-80'}`}>{part.speaker}</p>
                      <p className="text-base font-bold leading-relaxed">{part.text}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="bg-white border-t p-6 md:px-10 md:py-8 shadow-2xl">
        <div className="max-w-4xl mx-auto flex flex-col gap-4">
          <div
            className="h-3 w-full bg-gray-100 rounded-full cursor-pointer relative overflow-hidden group shadow-inner"
            onClick={seek}
          >
            <div className="absolute inset-0 bg-indigo-50 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="h-full bg-indigo-600 transition-all duration-300 shadow-sm relative z-10" style={{ width: `${progress}%` }} />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <button
                onClick={handlePlayToggle}
                disabled={isLoadingAudio}
                className={`w-14 h-14 rounded-[1.25rem] flex items-center justify-center shadow-xl transition-all disabled:opacity-50 hover:scale-110 active:scale-95 ${!audioBuffer ? 'bg-indigo-500 shadow-indigo-200' : 'bg-indigo-600 shadow-indigo-100'}`}
              >
                {isLoadingAudio ? <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin" /> : !audioBuffer ? <Sparkles size={24} /> : isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} className="ml-1" fill="currentColor" />}
              </button>
              <div className="hidden md:block">
                <p className="text-sm font-black text-gray-900 tracking-tight">{!audioBuffer ? 'Synthesize Audio Analysis' : 'Vibe Audio Analysis'}</p>
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">{!audioBuffer ? 'Generate AI Discussion' : 'AI Discussion • Natural Flow'}</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="bg-gray-100 px-4 py-2 rounded-xl flex items-center gap-3">
                <span className="text-[10px] font-black text-gray-400 uppercase">Speed</span>
                <button
                  onClick={() => {
                    const speeds = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];
                    const currentIdx = speeds.indexOf(playbackSpeed);
                    const nextSpeed = speeds[(currentIdx + 1) % speeds.length];
                    setPlaybackSpeed(nextSpeed);
                    if (isPlaying && audioBuffer) startPlayback(audioBuffer, (audioContext.currentTime - startTime) * playbackSpeed);
                  }}
                  className="text-xs font-black text-indigo-600 hover:scale-110 transition-transform"
                >
                  {playbackSpeed}x
                </button>
              </div>
              <button onClick={handlePlayToggle} className="p-3 text-gray-400 hover:text-indigo-600 transition-colors">
                <RotateCcw size={20} />
              </button>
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
        <span className="text-[11px] font-black text-indigo-600 bg-indigo-50 px-6 py-2.5 rounded-full uppercase tracking-widest border border-indigo-100 shadow-sm">
          Mastery Concept {index + 1} of {cards.length}
        </span>
      </div>

      <div className="relative w-full max-w-2xl px-6 flex items-center gap-10">
        <button onClick={prev} className="hidden md:flex p-5 bg-white border border-gray-100 rounded-[2rem] text-gray-400 hover:text-indigo-600 shadow-md hover:shadow-xl transition-all active:scale-90">
          <ChevronLeft size={32} />
        </button>

        <div
          onClick={() => setIsFlipped(!isFlipped)}
          className="flex-1 aspect-[16/10] relative cursor-pointer group perspective-1000"
        >
          <div className={`relative w-full h-full text-center transition-transform duration-700 preserve-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
            <div className="absolute inset-0 bg-white border-2 border-indigo-100 rounded-[3rem] flex items-center justify-center p-12 backface-hidden shadow-2xl shadow-indigo-100/20 transition-colors group-hover:border-indigo-400">
              <p className="text-2xl md:text-3xl font-black text-gray-950 leading-tight">{cards[index].question}</p>
              <span className="absolute bottom-12 text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] flex items-center gap-2">
                <RotateCcw size={14} className="animate-spin-slow" /> Tap to reveal answer
              </span>
            </div>
            <div className="absolute inset-0 bg-indigo-600 text-white rounded-[3rem] flex items-center justify-center p-12 rotate-y-180 backface-hidden shadow-2xl">
              <p className="text-2xl md:text-4xl font-bold leading-relaxed">{cards[index].answer}</p>
              <span className="absolute bottom-12 text-[10px] font-black text-indigo-200 uppercase tracking-widest">Tap to flip back</span>
            </div>
          </div>
        </div>

        <button onClick={next} className="hidden md:flex p-5 bg-white border border-gray-100 rounded-[2rem] text-gray-400 hover:text-indigo-600 shadow-md hover:shadow-xl transition-all active:scale-90">
          <ChevronRight size={32} />
        </button>
      </div>

      <div className="flex md:hidden items-center gap-8 mt-16">
        <button onClick={prev} className="p-6 bg-white border shadow-md rounded-2xl text-gray-600 active:scale-90 transition-transform"><ChevronLeft size={28} /></button>
        <button onClick={next} className="p-6 bg-white border shadow-md rounded-2xl text-gray-600 active:scale-90 transition-transform"><ChevronRight size={28} /></button>
      </div>
    </div>
  );
};

const QuizResults: React.FC<{ questions: QuizQuestion[], onRetry: () => void, onSaveResults: () => void }> = ({ questions, onRetry, onSaveResults }) => {
  const score = questions.filter(q => q.userAnswer === q.correctAnswer).length;
  return (
    <div className="max-w-3xl mx-auto py-12 px-6 animate-in fade-in duration-500 pb-32">
      <div className="text-center mb-12">
        <div className="w-24 h-24 bg-green-50 text-green-600 rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-xl shadow-green-100/50">
          <Check size={48} />
        </div>
        <h3 className="text-4xl font-black text-gray-900 tracking-tighter">Session Mastery: {score}/{questions.length}</h3>
        <p className="text-gray-500 font-medium mt-2">Personalized active recall report based on your choices.</p>
      </div>

      <div className="space-y-8 mb-16">
        {questions.map((q, idx) => (
          <div key={idx} className="bg-white p-10 rounded-[3rem] border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start gap-6 mb-8">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 font-black text-sm shadow-sm ${q.userAnswer === q.correctAnswer ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                {idx + 1}
              </div>
              <h4 className="text-xl font-black text-gray-950 leading-tight">{q.question}</h4>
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

      <div className="flex flex-col sm:flex-row gap-6">
        <button onClick={onRetry} className="flex-1 bg-white border-3 border-indigo-600 text-indigo-600 py-6 rounded-[1.5rem] font-black uppercase tracking-widest hover:bg-indigo-50 transition-all active:scale-95 shadow-xl shadow-indigo-100/20">Retry Session</button>
        <button onClick={onSaveResults} className="flex-1 bg-indigo-600 text-white py-6 rounded-[1.5rem] font-black uppercase tracking-widest shadow-2xl shadow-indigo-200 hover:scale-[1.02] active:scale-95 transition-all">Save to Vyb History</button>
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
    <div className="max-w-2xl mx-auto py-16 px-6">
      <div className="mb-4 text-[11px] font-black text-rose-500 uppercase tracking-[0.2em] bg-rose-50 px-4 py-1.5 rounded-full inline-block">Vyb Recall Quest {idx + 1} / {questions.length}</div>
      <h3 className="text-3xl font-black text-gray-950 mb-12 tracking-tight leading-tight">{question.question}</h3>
      <div className="space-y-5 mb-14">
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
        <button onClick={next} className="w-full bg-indigo-700 text-white py-6 rounded-[1.5rem] font-black uppercase tracking-[0.3em] shadow-2xl shadow-indigo-200 hover:scale-[1.02] active:scale-95 transition-all text-sm">
          {idx === questions.length - 1 ? 'Reveal Results' : 'Continue Quest'}
        </button>
      )}
    </div>
  );
};

const FlashcardConfigView: React.FC<{ onGenerate: (count: number) => void }> = ({ onGenerate }) => {
  const [count, setCount] = useState(10);
  return (
    <div className="max-w-xl mx-auto py-20 animate-in fade-in zoom-in duration-300">
      <div className="text-center mb-12">
        <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-xl shadow-indigo-100/50">
          <Brain size={40} />
        </div>
        <h3 className="text-4xl font-black text-gray-950 tracking-tighter">Vyb Flow Deck</h3>
        <p className="text-gray-500 font-medium text-lg mt-2">Choose your active recall intensity.</p>
      </div>
      <div className="bg-white p-12 rounded-[3rem] border border-gray-100 shadow-sm space-y-12">
        <div className="space-y-6 text-center">
          <div className="flex flex-col items-center">
            <span className="text-8xl font-black text-indigo-700 tracking-tighter">{count}</span>
            <p className="text-[11px] font-black uppercase tracking-widest text-gray-400 mt-2">Study Concepts</p>
          </div>
          <input
            type="range" min="5" max="30" step="1"
            value={count} onChange={(e) => setCount(parseInt(e.target.value))}
            className="w-full h-3 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>
        <button
          onClick={() => onGenerate(count)}
          className="w-full bg-indigo-700 text-white py-6 rounded-[1.5rem] font-black uppercase tracking-[0.2em] shadow-2xl shadow-indigo-200 hover:scale-105 active:scale-95 transition-all"
        >
          Generate Deck <Sparkles size={20} className="ml-2 inline" />
        </button>
      </div>
    </div>
  );
};

const QuizConfigView: React.FC<{ onGenerate: (config: QuizConfig) => void }> = ({ onGenerate }) => {
  const [config, setConfig] = useState<QuizConfig>({ count: 10, complexity: 'Medium', type: 'General' });

  return (
    <div className="max-w-xl mx-auto py-12 animate-in fade-in zoom-in duration-300">
      <div className="text-center mb-12">
        <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-xl shadow-rose-100/50">
          <Settings size={40} />
        </div>
        <h3 className="text-4xl font-black text-gray-950 tracking-tighter">Mission Control</h3>
        <p className="text-gray-500 font-medium text-lg mt-2">Target your weak points with precision.</p>
      </div>

      <div className="space-y-10 bg-white p-12 rounded-[3rem] border border-gray-100 shadow-sm">
        <div className="space-y-6">
          <label className="text-[11px] font-black uppercase tracking-widest text-gray-400">Question Intensity: {config.count}</label>
          <input
            type="range" min="5" max="30" step="5"
            value={config.count} onChange={(e) => setConfig({ ...config, count: parseInt(e.target.value) })}
            className="w-full h-3 bg-gray-100 rounded-lg appearance-none cursor-pointer accent-rose-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-4">
            <label className="text-[11px] font-black uppercase tracking-widest text-gray-400">Toughness</label>
            <select value={config.complexity} onChange={(e) => setConfig({ ...config, complexity: e.target.value as any })} className="w-full p-5 bg-gray-50 border-none rounded-[1.5rem] font-black text-sm text-gray-950 outline-none focus:ring-4 focus:ring-rose-200 shadow-inner">
              <option>Easy</option><option>Medium</option><option>Hard</option>
            </select>
          </div>
          <div className="space-y-4">
            <label className="text-[11px] font-black uppercase tracking-widest text-gray-400">Vyb Type</label>
            <select value={config.type} onChange={(e) => setConfig({ ...config, type: e.target.value as any })} className="w-full p-5 bg-gray-50 border-none rounded-[1.5rem] font-black text-sm text-gray-950 outline-none focus:ring-4 focus:ring-rose-200 shadow-inner">
              <option value="General">Study Flow</option><option value="Exam">Final Exam</option>
            </select>
          </div>
        </div>

        <button onClick={() => onGenerate(config)} className="w-full bg-rose-500 text-white py-6 rounded-[1.5rem] font-black uppercase tracking-[0.2em] shadow-2xl shadow-rose-200 hover:scale-105 active:scale-95 transition-all">
          Generate Quest <Sparkles size={20} className="ml-2 inline" />
        </button>
      </div>
    </div>
  );
};

const DocumentArea: React.FC<DocumentAreaProps> = ({ tab, setTab, document, isGenerating, onSave, onUpdateDoc, onGeneratingState, onPodcastGenerate }) => {
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'slider'>('slider');
  const { gatekeep } = useGatekeeper();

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
    try {
      const script = await generatePodcastScript(document.base64, document.name, document.mimeType);
      onUpdateDoc({ podcastScript: script });
      onPodcastGenerate();
    } catch (e) { console.error(e); } finally { onGeneratingState(null); }
  };

  const triggerSummary = async () => {
    if (document.summary && document.summary !== 'No summary available.') return;

    onGeneratingState('summary');
    try {
      const summary = await generateSummary(document.base64, document.name, document.mimeType);
      onUpdateDoc({ summary: summary || 'No summary available.' });
    } catch (e) { console.error(e); } finally { onGeneratingState(null); }
  };

  const triggerFlashcards = async (count: number) => {
    if (!gatekeep('flow_maps', document.flashcards?.length ? 3 : 0)) return;

    onGeneratingState('flashcards');
    try {
      const cards = await generateFlashcards(document.base64, document.mimeType, count);
      const newDeck = [...(document.flashcards || []), ...cards.map((c: any) => ({ ...c, id: Date.now().toString() + Math.random() }))];
      onUpdateDoc({ flashcards: newDeck });
    } catch (e) { console.error(e); } finally { onGeneratingState(null); }
  };

  const triggerQuiz = async (config: QuizConfig) => {
    if (!gatekeep('quizzes', document.quiz?.length ? 3 : 0)) return;

    onGeneratingState('quiz');
    try {
      const questions = await generateQuiz(document.base64, document.mimeType, config);
      onUpdateDoc({ quiz: questions });
      setShowResults(false);
    } catch (e) { console.error(e); } finally { onGeneratingState(null); }
  };

  const tabs: { id: ViewerTab; icon: any; label: string }[] = [
    { id: 'read', icon: FileText, label: 'Read' },
    { id: 'summary', icon: AlignLeft, label: 'Summary' },
    { id: 'podcast', icon: Headphones, label: 'Podcast' },
    { id: 'flow', icon: Brain, label: 'Flow' },
    { id: 'quiz', icon: HelpCircle, label: 'Quiz' }
  ];

  return (
    <div className={`bg-white rounded-2xl md:rounded-3xl shadow-xl border border-gray-100 flex flex-col overflow-hidden transition-all duration-500 ${isFullScreen ? 'fixed inset-0 z-[200] h-screen w-screen rounded-none' : 'min-h-[800px] relative'}`}>
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between border-b bg-gray-50/90 backdrop-blur-xl px-4 md:px-6 py-2 md:py-0 shrink-0 z-30">
        <div className="flex overflow-x-auto no-scrollbar gap-1 md:gap-4 flex-1">
          {tabs.map(t => (
            <button key={t.id} onClick={() => handleTabChange(t.id)} className={`flex items-center gap-2 px-3 md:px-6 py-4 md:py-6 text-[10px] md:text-[11px] font-black uppercase tracking-[0.2em] transition-all relative shrink-0 ${tab === t.id ? 'text-indigo-600' : 'text-gray-400 hover:text-gray-700'}`}>
              <t.icon size={16} />
              <span className="hidden sm:inline">{t.label}</span>
              {tab === t.id && <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-indigo-600 rounded-t-full shadow-lg shadow-indigo-200" />}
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
        {isGenerating === tab && (
          <div className="absolute inset-0 z-50 bg-white/98 backdrop-blur-md flex flex-col items-center justify-center text-center p-12 animate-in fade-in duration-300">
            <div className="w-20 h-20 border-5 border-indigo-600 border-t-transparent rounded-full animate-spin mb-8 shadow-2xl shadow-indigo-100" />
            <h3 className="text-3xl font-black text-gray-950 mb-3 tracking-tighter">AI Vyb Generation...</h3>
            <p className="text-gray-500 font-bold text-lg max-w-sm">Gemini 3 is synthesizing deep context for your session.</p>
          </div>
        )}

        {tab === 'read' && (
          <div className="flex-1 w-full h-full bg-gray-100">
            {fileUrl ? (
              <iframe src={fileUrl} className="w-full h-full border-none bg-white" title="Doc Viewer" key={fileUrl} />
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
          <div className="p-8 md:p-20 overflow-y-auto no-scrollbar flex-1 bg-white">
            <div className="max-w-5xl mx-auto">
              {document.summary && document.summary !== 'No summary available.' ? (
                <>
                  <div className="flex justify-end mb-12">
                    <button onClick={() => onSave('summary')} className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.2em] text-indigo-700 bg-indigo-50 px-6 py-3.5 rounded-[1.25rem] border-2 border-indigo-100 hover:bg-indigo-100 transition-all shadow-sm active:scale-95">
                      <Save size={16} /> Save Master Analysis
                    </button>
                  </div>
                  <MarkdownView content={document.summary} />
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center animate-in zoom-in duration-500">
                  <div className="w-24 h-24 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center mb-10 shadow-xl shadow-blue-50">
                    <FileText size={48} />
                  </div>
                  <h3 className="text-4xl font-black text-gray-950 mb-4 tracking-tighter">DeepSeek Summary</h3>
                  <p className="text-gray-500 max-w-sm mb-10 text-lg font-medium leading-relaxed">Let DeepSeek-V3 analyze this document and generate a structured masterpiece summary for you.</p>
                  <button
                    onClick={triggerSummary}
                    className="bg-indigo-600 text-white px-12 py-5 rounded-2xl font-black uppercase tracking-widest shadow-2xl shadow-indigo-100 hover:scale-105 active:scale-95 transition-all flex items-center gap-3 text-sm"
                  >
                    Generate Summary <Sparkles size={20} />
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
                <div className="px-6 py-4 flex justify-end border-b bg-gray-50/50">
                  <button onClick={() => onSave('podcast')} className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-indigo-700 bg-white px-5 py-3 rounded-xl border border-indigo-100 hover:bg-indigo-50 transition-all shadow-sm active:scale-95">
                    <Save size={14} /> Save Master Analysis
                  </button>
                </div>
                <PodcastViewer script={document.podcastScript} />
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full p-20 text-center animate-in zoom-in duration-500">
                <div className="w-32 h-32 bg-purple-50 text-purple-600 rounded-[3rem] flex items-center justify-center mb-10 shadow-2xl shadow-purple-100/50">
                  <Headphones size={64} />
                </div>
                <h3 className="text-5xl font-black text-gray-950 mb-6 tracking-tighter">Vyb Podcast Deep Dive</h3>
                <p className="text-gray-500 max-w-md mb-12 text-xl font-medium leading-relaxed">Synthesize this document into a natural discussion between two AI hosts. Master concepts by listening.</p>
                <button
                  onClick={startPodcastGeneration}
                  disabled={isGenerating === 'podcast'}
                  className="relative overflow-hidden bg-indigo-700 text-white px-16 py-6 rounded-[2rem] font-black uppercase tracking-[0.3em] shadow-2xl shadow-indigo-200 hover:scale-105 active:scale-95 transition-all flex items-center gap-4 text-sm disabled:opacity-50"
                >
                  {isGenerating === 'podcast' ? (
                    <>Processing Analysis... <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" /></>
                  ) : (
                    <>Generate Podcast <Sparkles size={24} /></>
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'flow' && (
          <div className="p-8 md:p-16 overflow-y-auto no-scrollbar flex-1 bg-gray-50/30">
            {document.flashcards && document.flashcards.length > 0 ? (
              <div className="max-w-6xl mx-auto flex flex-col items-center">
                <div className="flex items-center justify-between w-full mb-12 bg-white p-6 rounded-[2rem] shadow-sm border border-indigo-50">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => setViewMode('slider')}
                      className={`p-4 rounded-2xl transition-all shadow-sm ${viewMode === 'slider' ? 'bg-indigo-600 text-white shadow-indigo-100' : 'bg-gray-50 text-gray-400 hover:bg-white'}`}
                    >
                      <ChevronRight size={20} />
                    </button>
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`p-4 rounded-2xl transition-all shadow-sm ${viewMode === 'grid' ? 'bg-indigo-600 text-white shadow-indigo-100' : 'bg-gray-50 text-gray-400 hover:bg-white'}`}
                    >
                      <List size={20} />
                    </button>
                    <div className="ml-4">
                      <p className="text-sm font-black text-gray-950 uppercase tracking-widest">{document.flashcards.length} Flashcards</p>
                      <p className="text-[10px] text-gray-400 font-bold uppercase mt-0.5">Iterative Mastery Session</p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <button onClick={() => triggerFlashcards(5)} className="bg-white border-3 border-indigo-600 text-indigo-700 px-8 py-3.5 rounded-[1.5rem] font-black uppercase text-[10px] tracking-widest hover:bg-indigo-50 transition-all active:scale-95 flex items-center gap-2">
                      <Plus size={16} /> Add 5 More
                    </button>
                    <button onClick={() => onSave('flashcards')} className="bg-indigo-700 text-white px-8 py-3.5 rounded-[1.5rem] font-black uppercase text-[10px] tracking-widest shadow-2xl shadow-indigo-100 transition-all hover:scale-105 active:scale-95">
                      Save Collection
                    </button>
                  </div>
                </div>

                {viewMode === 'slider' ? (
                  <FlashcardSlider cards={document.flashcards} />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full animate-in fade-in duration-500 pb-20">
                    {document.flashcards.map((c, i) => (
                      <div key={c.id} className="bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-sm hover:shadow-xl transition-all group">
                        <div className="flex justify-between items-center mb-6">
                          <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest bg-indigo-50 px-3 py-1 rounded-full">Recall {i + 1}</span>
                          <RotateCcw size={14} className="text-gray-200 group-hover:text-indigo-300 transition-colors" />
                        </div>
                        <h4 className="font-black text-gray-950 mb-6 text-lg leading-tight">{c.question}</h4>
                        <div className="pt-6 border-t border-gray-50">
                          <p className="text-sm font-bold text-gray-600 leading-relaxed italic">"{c.answer}"</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : <FlashcardConfigView onGenerate={triggerFlashcards} />}
          </div>
        )}

        {tab === 'quiz' && (
          <div className="p-8 md:p-16 overflow-y-auto no-scrollbar flex-1 bg-white">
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
