import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import { Send, Bot, User, Sparkles, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export type SimulationType = 'kinematics' | 'waves' | 'cases' | 'glossary';

interface ChatProps {
  simulationType: SimulationType;
  simulationState: {
    templateStrand?: string;
    codingStrand?: string;
    mrna?: string;
    gcContent?: number;
    codonCount?: number;
    startCodons?: number;
    stopCodons?: number;
    alleleFrequencyP?: number;
    populationSize?: number;
    observedAA?: number;
    observedAa?: number;
    observedaa?: number;
    expectedAA?: number;
    expectedAa?: number;
    expectedaa?: number;
    chiSquare?: number;
    pBand?: string;
  }; 
}

interface Message {
  role: 'user' | 'model';
  text: string;
}

export const Chat: React.FC<ChatProps> = ({ simulationType, simulationState }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Reset chat when simulation type changes
  useEffect(() => {
      if (simulationType === 'kinematics') {
        setMessages([{ role: 'model', text: "Hi! I’m your biology tutor. Let’s analyze DNA replication and transcription. Try asking how the template strand maps to coding DNA and mRNA." }]);
      } else if (simulationType === 'waves') {
        setMessages([{ role: 'model', text: "Hello! Let’s work through χ² analysis in population genetics. Ask me whether your observed genotype counts fit Hardy-Weinberg expectations." }]);
      } else if (simulationType === 'cases') {
        setMessages([{ role: 'model', text: "Welcome to Biology Cases. I can help unpack molecular genetics and biostatistics questions step by step." }]);
      }
  }, [simulationType]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      let context = '';
      
      if (simulationType === 'kinematics') {
          context = `
            Current Simulation State (Molecular Genetics):
            - Template DNA: ${simulationState.templateStrand ?? 'N/A'}
            - Coding DNA: ${simulationState.codingStrand ?? 'N/A'}
            - mRNA: ${simulationState.mrna ?? 'N/A'}
            - GC Content: ${simulationState.gcContent?.toFixed(2)} %
            - Codon Count: ${simulationState.codonCount}
            - Start Codons: ${simulationState.startCodons}
            - Stop Codons: ${simulationState.stopCodons}
          `;
      } else if (simulationType === 'waves') {
          context = `
            Current Simulation State (Population Genetics χ²):
            - Population Size: ${simulationState.populationSize}
            - Allele Frequency p: ${simulationState.alleleFrequencyP}
            - Observed AA/Aa/aa: ${simulationState.observedAA} / ${simulationState.observedAa} / ${simulationState.observedaa}
            - Expected AA/Aa/aa: ${simulationState.expectedAA?.toFixed(2)} / ${simulationState.expectedAa?.toFixed(2)} / ${simulationState.expectedaa?.toFixed(2)}
            - Chi-square Statistic: ${simulationState.chiSquare?.toFixed(3)}
            - Inference Band: ${simulationState.pBand}
          `;
      } else {
          context = `
            Current Context: The user is in the "Cases" section, taking a quiz on university-level biology.
            They might ask for help on molecular genetics, transcription, translation, Hardy-Weinberg assumptions, or chi-square interpretation.
          `;
      }
      
      const prompt = `
        ${context}
        
        User Query: ${userMessage}
        
        Role: You are a supportive, patient, and clear university-level biology tutor for a student who has ADHD and anxiety.
        Guidelines:
        - Keep answers concise and structured. Use bullet points.
        - Avoid walls of text.
        - Be encouraging.
        - If explaining a model or formula, explain *why* it works, not just the equation.
        - Relate the answer back to the current simulation values.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-lite-latest",
        contents: prompt,
      });

      const text = response.text;
      setMessages(prev => [...prev, { role: 'model', text: text || "I couldn't generate a response." }]);
    } catch (error) {
      console.error("Error generating response:", error);
      setMessages(prev => [...prev, { role: 'model', text: "I'm having trouble connecting right now. Please check your connection and try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-bg-secondary rounded-2xl border border-border overflow-hidden">
      {/* input at top now */}
      <div className="p-4 border-b border-border bg-bg-secondary/80 backdrop-blur-sm">
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSend(); }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your tutor..."
            className="flex-1 px-4 py-2 bg-bg-primary border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-accent-teal/20 focus:border-accent-teal transition-all text-sm text-text-primary placeholder:text-text-secondary/50"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="p-2 bg-accent-teal text-bg-primary rounded-xl hover:bg-accent-teal/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send size={18} />
          </button>
        </form>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide" ref={scrollRef}>
        <AnimatePresence initial={false}>
          {messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "flex gap-3 max-w-[90%]",
                msg.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
              )}
            >
              <div className={cn(
                "w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0",
                msg.role === 'user' ? "bg-accent-teal text-bg-primary" : "bg-accent-teal text-bg-primary"
              )}>
                {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
              </div>
              <div className={cn(
                "p-3 rounded-2xl text-sm leading-relaxed border",
                msg.role === 'user' 
                  ? "bg-bg-primary text-text-primary border-accent-teal/30 rounded-tr-none" 
                  : "bg-bg-primary text-text-primary border-accent-teal/20 rounded-tl-none"
              )}>
                <div className="prose prose-invert prose-sm max-w-none">
                  <ReactMarkdown>{msg.text}</ReactMarkdown>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {isLoading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 mr-auto">
             <div className="w-8 h-8 rounded-xl bg-accent-teal text-bg-primary flex items-center justify-center flex-shrink-0">
                <Bot size={14} />
              </div>
              <div className="bg-bg-primary border border-accent-teal/20 p-3 rounded-2xl rounded-tl-none flex items-center gap-2 text-text-secondary text-sm">
                <Loader2 className="animate-spin text-accent-teal" size={14} />
                <span className="text-xs font-medium">ANALYZING...</span>
              </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};
