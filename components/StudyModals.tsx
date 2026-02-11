
import React, { useState } from 'react';
import { X, Check, Brain, ChevronLeft, ChevronRight, HelpCircle } from 'lucide-react';
import { Flashcard, QuizQuestion } from '../types';

interface FlashcardModalProps {
  cards: Flashcard[];
  onClose: () => void;
}

export const FlashcardModal: React.FC<FlashcardModalProps> = ({ cards, onClose }) => {
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const next = () => {
    if (index < cards.length - 1) {
      setIndex(index + 1);
      setIsFlipped(false);
    }
  };

  const prev = () => {
    if (index > 0) {
      setIndex(index - 1);
      setIsFlipped(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in duration-200">
        <div className="p-6 border-b flex justify-between items-center bg-indigo-50/50">
          <div className="flex items-center gap-3">
            <Brain className="text-indigo-600" size={24} />
            <h2 className="text-lg font-bold text-gray-800">Review Flashcards</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-8 flex flex-col items-center">
          <div className="mb-6 text-sm font-semibold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">
            Card {index + 1} of {cards.length}
          </div>

          <div 
            onClick={() => setIsFlipped(!isFlipped)}
            className="w-full aspect-[16/10] relative cursor-pointer group perspective-1000"
          >
             <div className={`relative w-full h-full text-center transition-transform duration-500 preserve-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
                {/* Front */}
                <div className="absolute inset-0 bg-white border-2 border-indigo-100 rounded-2xl flex items-center justify-center p-8 backface-hidden shadow-sm group-hover:shadow-md transition-shadow">
                   <p className="text-xl font-semibold text-gray-800 leading-relaxed">{cards[index].question}</p>
                   <p className="absolute bottom-4 text-xs text-indigo-400 font-medium">Click to see answer</p>
                </div>
                {/* Back */}
                <div className="absolute inset-0 bg-indigo-600 text-white rounded-2xl flex items-center justify-center p-8 rotate-y-180 backface-hidden shadow-lg">
                   <p className="text-xl font-medium leading-relaxed">{cards[index].answer}</p>
                   <p className="absolute bottom-4 text-xs text-indigo-200 font-medium">Click to see question</p>
                </div>
             </div>
          </div>

          <div className="flex items-center gap-6 mt-10">
            <button 
              onClick={prev}
              disabled={index === 0}
              className={`p-3 rounded-full border ${index === 0 ? 'text-gray-300 border-gray-100' : 'text-indigo-600 border-indigo-200 hover:bg-indigo-50'}`}
            >
              <ChevronLeft size={24} />
            </button>
            <button 
              onClick={next}
              disabled={index === cards.length - 1}
              className={`p-3 rounded-full border ${index === cards.length - 1 ? 'text-gray-300 border-gray-100' : 'text-indigo-600 border-indigo-200 hover:bg-indigo-50'}`}
            >
              <ChevronRight size={24} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface QuizModalProps {
  questions: QuizQuestion[];
  onClose: () => void;
}

export const QuizModal: React.FC<QuizModalProps> = ({ questions, onClose }) => {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const handleSelect = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    if (idx === questions[index].correctAnswer) {
      setScore(score + 1);
    }
  };

  const next = () => {
    if (index < questions.length - 1) {
      setIndex(index + 1);
      setSelected(null);
    } else {
      setIsFinished(true);
    }
  };

  if (isFinished) {
    const percentage = Math.round((score / questions.length) * 100);
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
        <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl p-10 text-center animate-in zoom-in duration-200">
           <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
             <Check className="text-green-600" size={48} />
           </div>
           <h2 className="text-2xl font-bold text-gray-800 mb-2">Quiz Completed!</h2>
           <p className="text-gray-500 mb-8">Great job on finishing your study session.</p>
           
           <div className="bg-gray-50 rounded-2xl p-6 mb-8 flex items-center justify-around">
              <div>
                <p className="text-3xl font-bold text-indigo-600">{score}/{questions.length}</p>
                <p className="text-sm text-gray-500">Correct Answers</p>
              </div>
              <div className="w-px h-10 bg-gray-200" />
              <div>
                <p className="text-3xl font-bold text-indigo-600">{percentage}%</p>
                <p className="text-sm text-gray-500">Score</p>
              </div>
           </div>

           <button 
             onClick={onClose}
             className="w-full bg-indigo-600 text-white font-bold py-4 rounded-xl hover:bg-indigo-700 transition-colors shadow-lg"
           >
             Finish Review
           </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in duration-200">
        <div className="p-6 border-b flex justify-between items-center bg-blue-50/50">
          <div className="flex items-center gap-3">
            <HelpCircle className="text-blue-600" size={24} />
            <h2 className="text-lg font-bold text-gray-800">Knowledge Quiz</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-8">
          <div className="mb-2 text-xs font-bold text-blue-600 uppercase tracking-widest">Question {index + 1} of {questions.length}</div>
          <h3 className="text-xl font-bold text-gray-800 mb-8">{questions[index].question}</h3>

          <div className="space-y-3 mb-10">
            {questions[index].options.map((option, i) => (
              <button
                key={i}
                onClick={() => handleSelect(i)}
                className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-center justify-between group
                  ${selected === null 
                    ? 'border-gray-100 hover:border-blue-200 hover:bg-blue-50' 
                    : i === questions[index].correctAnswer
                      ? 'border-green-500 bg-green-50'
                      : i === selected
                        ? 'border-red-500 bg-red-50'
                        : 'border-gray-100 opacity-50'
                  }
                `}
              >
                <span className={`font-medium ${selected !== null && i === questions[index].correctAnswer ? 'text-green-700' : 'text-gray-700'}`}>
                  {option}
                </span>
                {selected !== null && i === questions[index].correctAnswer && (
                  <Check size={20} className="text-green-600" />
                )}
              </button>
            ))}
          </div>

          <button
            onClick={next}
            disabled={selected === null}
            className={`w-full font-bold py-4 rounded-xl transition-all shadow-md 
              ${selected === null 
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200'
              }
            `}
          >
            {index === questions.length - 1 ? 'Finish Quiz' : 'Next Question'}
          </button>
        </div>
      </div>
    </div>
  );
};
