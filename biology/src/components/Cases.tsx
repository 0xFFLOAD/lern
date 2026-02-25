import React, { useState } from 'react';
import { CheckCircle, XCircle, HelpCircle, ChevronRight, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

type SimulationType = 'molecular' | 'biostats';

interface Question {
  id: string;
  question: string;
  options: readonly { id: string; text: string; isCorrect: boolean }[];
  explanation: string;
}

const QUESTIONS: Record<SimulationType, Question[]> = {
  molecular: [
    {
      id: 'm1',
      question: 'During transcription, which description is most accurate for how RNA polymerase uses a DNA template strand?',
      options: [
        { id: 'a', text: 'It reads the template strand 3’→5’ and synthesizes RNA 5’→3’.', isCorrect: true },
        { id: 'b', text: 'It reads the coding strand 5’→3’ and synthesizes RNA 3’→5’.', isCorrect: false },
        { id: 'c', text: 'It reads both strands simultaneously to maximize fidelity.', isCorrect: false },
        { id: 'd', text: 'It transcribes only exons in prokaryotes before translation.', isCorrect: false },
      ],
      explanation:
        'RNA polymerase tracks along the template strand in the 3’→5’ direction while adding ribonucleotides to the 3’ end of the growing RNA, producing RNA in the 5’→3’ direction.',
    },
    {
      id: 'm2',
      question: 'A coding DNA segment is 5’-ATG GAA TTT TGA-3’. What is the corresponding mRNA sequence?',
      options: [
        { id: 'a', text: '5’-AUG GAA UUU UGA-3’', isCorrect: true },
        { id: 'b', text: '5’-UAC CUU AAA ACU-3’', isCorrect: false },
        { id: 'c', text: '3’-AUG GAA UUU UGA-5’', isCorrect: false },
        { id: 'd', text: '5’-ATG GAA TTT TGA-3’', isCorrect: false },
      ],
      explanation:
        'mRNA matches the coding strand except thymine is replaced by uracil. So ATG→AUG, GAA→GAA, TTT→UUU, TGA→UGA.',
    },
    {
      id: 'm3',
      question: 'Why can GC-rich DNA regions have higher thermal stability than AT-rich regions?',
      options: [
        { id: 'a', text: 'GC pairs form three hydrogen bonds and often stronger base stacking interactions.', isCorrect: true },
        { id: 'b', text: 'GC pairs are larger nucleotides and therefore diffuse more slowly.', isCorrect: false },
        { id: 'c', text: 'AT pairs are not true Watson-Crick base pairs at physiological pH.', isCorrect: false },
        { id: 'd', text: 'GC-rich regions are always transcriptionally silent heterochromatin.', isCorrect: false },
      ],
      explanation:
        'GC base pairs contribute three hydrogen bonds (vs two for AT), and local stacking energetics often increase duplex stability, increasing melting temperature.',
    },
  ],
  biostats: [
    {
      id: 'b1',
      question: 'In a Hardy-Weinberg χ² goodness-of-fit test with genotype classes AA, Aa, aa and one estimated allele-frequency parameter, what are the degrees of freedom?',
      options: [
        { id: 'a', text: 'df = 1', isCorrect: true },
        { id: 'b', text: 'df = 2', isCorrect: false },
        { id: 'c', text: 'df = 3', isCorrect: false },
        { id: 'd', text: 'df = n - 1', isCorrect: false },
      ],
      explanation:
        'For goodness-of-fit, df = categories - 1 - estimated parameters = 3 - 1 - 1 = 1.',
    },
    {
      id: 'b2',
      question: 'A χ² statistic of 5.2 (df=1) implies which interpretation at α = 0.05?',
      options: [
        { id: 'a', text: 'Reject HWE because 5.2 > 3.841.', isCorrect: true },
        { id: 'b', text: 'Fail to reject HWE because p > 0.10.', isCorrect: false },
        { id: 'c', text: 'Cannot interpret without computing F-statistics first.', isCorrect: false },
        { id: 'd', text: 'Always reject only if χ² > 6.635.', isCorrect: false },
      ],
      explanation:
        'For df=1, the 5% critical value is 3.841. A value of 5.2 exceeds that threshold, so the observed genotype counts significantly deviate from HWE expectations at α=0.05.',
    },
    {
      id: 'b3',
      question: 'Which condition would most directly violate the assumptions of Hardy-Weinberg equilibrium?',
      options: [
        { id: 'a', text: 'Non-random mating or strong inbreeding.', isCorrect: true },
        { id: 'b', text: 'Very high sequencing depth.', isCorrect: false },
        { id: 'c', text: 'Using codominant genetic markers.', isCorrect: false },
        { id: 'd', text: 'Expressing allele frequencies as decimals.', isCorrect: false },
      ],
      explanation:
        'HWE assumes random mating, no strong selection, no migration, no mutation, and large population size. Inbreeding violates random mating and can shift genotype frequencies.',
    },
  ],
};

interface CasesProps {
  type: SimulationType;
}

const shuffle = <T,>(array: T[]): T[] => {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
};

export const Cases: React.FC<CasesProps> = ({ type }) => {
  const [shuffledQuestions, setShuffledQuestions] = useState<Question[]>(() => shuffle(QUESTIONS[type]));
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [showSummary, setShowSummary] = useState(false);

  React.useEffect(() => {
    setShuffledQuestions(shuffle(QUESTIONS[type]));
    setCurrentQuestionIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setShowSummary(false);
  }, [type]);

  const questions = shuffledQuestions;
  const currentQuestion = questions[currentQuestionIndex];

  if (!currentQuestion) return null;

  const handleOptionSelect = (optionId: string) => {
    if (isAnswered) return;
    setSelectedOption(optionId);
    setIsAnswered(true);

    const correct = currentQuestion.options.find((option) => option.id === optionId)?.isCorrect;
    if (correct) {
      setScore((previous) => previous + 1);
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((previous) => previous + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      setShowSummary(true);
    }
  };

  const handleReset = () => {
    setCurrentQuestionIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setShowSummary(false);
  };

  if (showSummary) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-bg-secondary rounded-2xl shadow-sm border border-border">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-accent-teal mb-4">
          <CheckCircle size={32} />
        </div>
        <h3 className="text-xl font-bold text-text-primary mb-2">Case Set Complete</h3>
        <p className="text-text-secondary mb-6">
          You scored <span className="font-bold text-accent-teal">{score}</span> out of{' '}
          <span className="font-bold">{questions.length}</span>
        </p>
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-6 py-3 bg-accent-teal text-white rounded-xl hover:bg-accent-teal/80 transition-colors font-medium"
        >
          <RefreshCw size={18} />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-bg-secondary rounded-2xl shadow-sm border border-border overflow-hidden">
      <div className="p-4 border-b border-border bg-bg-primary/50 flex justify-between items-center">
        <h3 className="font-semibold text-text-primary flex items-center gap-2">
          <HelpCircle size={18} className="text-accent-teal" />
          Biology Cases
        </h3>
        <span className="text-xs font-medium text-text-secondary bg-bg-secondary px-2 py-1 rounded-md border border-border">
          {currentQuestionIndex + 1} / {questions.length}
        </span>
      </div>

      <div className="flex-1 p-6 overflow-y-auto">
        <h4 className="text-lg font-medium text-text-primary mb-6 leading-relaxed">{currentQuestion.question}</h4>

        <div className="space-y-1">
          {currentQuestion.options.map((option) => {
            let stateStyle = 'border-border text-white bg-bg-secondary hover:bg-bg-primary hover:border-accent-teal/50 hover:text-white';
            let icon = null;

            if (isAnswered) {
              if (option.isCorrect) {
                stateStyle = 'border-accent-teal text-white bg-bg-secondary shadow-[0_0_10px_theme(colors.accent.teal)]';
                icon = <CheckCircle size={18} className="text-accent-teal" />;
              } else if (selectedOption === option.id) {
                stateStyle = 'border-border text-white bg-bg-secondary';
                icon = <XCircle size={18} className="text-text-secondary" />;
              } else {
                stateStyle = 'border-border text-white bg-bg-secondary opacity-50';
              }
            } else if (selectedOption === option.id) {
              stateStyle = 'border-accent-teal text-white bg-bg-secondary shadow-[0_0_10px_theme(colors.accent.teal)]';
            }

            return (
              <button
                key={option.id}
                onClick={() => handleOptionSelect(option.id)}
                disabled={isAnswered}
                className={cn(
                  'w-full text-left p-3 rounded-xl border-2 transition-all duration-200 flex items-center justify-between group',
                  stateStyle
                )}
              >
                <span className="font-mono text-base">{option.text}</span>
                {icon}
              </button>
            );
          })}
        </div>

        <AnimatePresence>
          {isAnswered && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-100 text-blue-800 text-sm leading-relaxed"
            >
              <span className="font-bold block mb-1">Explanation:</span>
              {currentQuestion.explanation}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="p-4 border-t border-border bg-bg-primary/50 flex justify-end">
        <button
          onClick={handleNext}
          disabled={!isAnswered}
          className="flex items-center gap-2 px-6 py-2 bg-accent-teal text-white rounded-lg hover:bg-accent-teal/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium shadow-sm"
        >
          {currentQuestionIndex === questions.length - 1 ? 'Finish' : 'Next'}
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};
