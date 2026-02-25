/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Simulation } from './components/Simulation';
import { ChiSquareSimulation } from './components/ChiSquareSimulation';
import { Cases } from './components/Cases';
import { Glossary } from './components/Glossary';
import { Settings, BookOpen, Puzzle, BookText, Dna, Sigma } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { Card } from './components/Card';

type AppTab = 'molecular' | 'chi-square' | 'cases' | 'glossary';
type CasesType = 'molecular' | 'biostats';

type MolecularResults = {
  gcContent: number;
  codonCount: number;
  startCodons: number;
  stopCodons: number;
  sequenceLength: number;
  codingStrand: string;
  mrna: string;
};

type ChiSquareResults = {
  chiSquare: number;
  df: number;
  pBand: string;
  expectedAA: number;
  expectedAa: number;
  expectedaa: number;
  observedAA: number;
  observedAa: number;
  observedaa: number;
};

const DNA_PRESETS: Record<string, string> = {
  'Lac Operon Fragment': 'TACGGTATGCCGATTTACCGATGATGCTTTAGCGTACCGAT',
  'Mitochondrial Segment': 'ATGCCCTTAACGGTGATCATCGTAGCTAACGGTATAA',
  'Kinase-like Coding Region': 'ATGGCTGACCTGAAGTTCGACCGTAACTGATGCTGA',
};

const sanitizeDna = (raw: string) => raw.toUpperCase().replace(/[^ATCG]/g, '').slice(0, 240);

export default function App() {
    const [activeTab, setActiveTab] = useState<AppTab>(() => {
        if (typeof window === 'undefined') return 'molecular';
        const raw = localStorage.getItem('biology:activeTab');
        if (raw === 'molecular' || raw === 'chi-square' || raw === 'cases' || raw === 'glossary') {
            return raw;
        }
        return 'molecular';
    });

    useEffect(() => {
        try {
            localStorage.setItem('biology:activeTab', activeTab);
        } catch (e) {}
    }, [activeTab]);

    const loadMolecularSettings = () => {
        try {
            const raw = localStorage.getItem('biology:molecularSettings');
            if (!raw) return null;
            return JSON.parse(raw);
        } catch (e) {
            return null;
        }
    };

    const persistedMolecular = typeof window !== 'undefined' ? loadMolecularSettings() : null;

    const [templateStrand, setTemplateStrand] = useState<string>(
        sanitizeDna(persistedMolecular?.templateStrand ?? DNA_PRESETS['Lac Operon Fragment'])
    );
    const [windowSize, setWindowSize] = useState<number>(Math.min(32, Math.max(8, persistedMolecular?.windowSize ?? 18)));
    const [transcriptionOffset, setTranscriptionOffset] = useState<number>(Math.max(0, persistedMolecular?.transcriptionOffset ?? 0));
    const [showHydrogenBonds, setShowHydrogenBonds] = useState<boolean>(persistedMolecular?.showHydrogenBonds ?? true);
    const [showCodingStrand, setShowCodingStrand] = useState<boolean>(persistedMolecular?.showCodingStrand ?? true);

    const [molecularResults, setMolecularResults] = useState<MolecularResults>({
        gcContent: 0,
        codonCount: 0,
        startCodons: 0,
        stopCodons: 0,
        sequenceLength: templateStrand.length,
        codingStrand: '',
        mrna: '',
    });

    useEffect(() => {
        try {
            const toStore = { templateStrand, windowSize, transcriptionOffset, showHydrogenBonds, showCodingStrand };
            localStorage.setItem('biology:molecularSettings', JSON.stringify(toStore));
        } catch (e) {}
    }, [templateStrand, windowSize, transcriptionOffset, showHydrogenBonds, showCodingStrand]);

    const loadChiSquareSettings = () => {
        try {
            const raw = localStorage.getItem('biology:chiSquareSettings');
            if (!raw) return null;
            return JSON.parse(raw);
        } catch (e) {
            return null;
        }
    };

    const persistedChiSquare = typeof window !== 'undefined' ? loadChiSquareSettings() : null;

    const [populationSize, setPopulationSize] = useState<number>(Math.max(60, persistedChiSquare?.populationSize ?? 500));
    const [alleleFrequencyP, setAlleleFrequencyP] = useState<number>(Math.min(0.99, Math.max(0.01, persistedChiSquare?.alleleFrequencyP ?? 0.6)));
    const [observedAA, setObservedAA] = useState<number>(persistedChiSquare?.observedAA ?? 180);
    const [observedAa, setObservedAa] = useState<number>(persistedChiSquare?.observedAa ?? 230);
    const [observedaa, setObservedaa] = useState<number>(persistedChiSquare?.observedaa ?? 90);

    useEffect(() => {
        try {
            const toStore = {
                populationSize,
                alleleFrequencyP,
                observedAA,
                observedAa,
                observedaa,
            };
            localStorage.setItem('biology:chiSquareSettings', JSON.stringify(toStore));
        } catch (e) {
            // ignore storage errors
        }
    }, [populationSize, alleleFrequencyP, observedAA, observedAa, observedaa]);

    const [chiSquareResults, setChiSquareResults] = useState<ChiSquareResults>({
        chiSquare: 0,
        df: 1,
        pBand: 'p > 0.05',
        expectedAA: 0,
        expectedAa: 0,
        expectedaa: 0,
        observedAA: 0,
        observedAa: 0,
        observedaa: 0,
    });

    const [caseType, setCaseType] = useState<CasesType>('molecular');

    const applyPreset = useCallback((key: string) => {
        const seq = DNA_PRESETS[key];
        if (!seq) return;
        setTemplateStrand(sanitizeDna(seq));
        setTranscriptionOffset(0);
    }, []);

    const boundedOffset = useMemo(() => {
        const maxOffset = Math.max(0, templateStrand.length - windowSize);
        return Math.min(maxOffset, transcriptionOffset);
    }, [templateStrand.length, transcriptionOffset, windowSize]);

    useEffect(() => {
        setTranscriptionOffset(boundedOffset);
    }, [boundedOffset]);

    return (
        <div className="ui-scale-wrapper">
            <div className="ui-scale min-h-screen bg-bg-primary text-text-primary font-sans flex flex-col relative overflow-hidden bg-[url('/grid.svg')] bg-repeat animate-grid-pan">
    <header className="bg-bg-secondary border-b border-border px-6 pt-0 pb-2 flex items-center justify-between shadow-lg z-10 relative">
        <div className="flex items-center gap-3">
          <div>
                        <h1
                            className="!text-6xl font-bold tracking-tight font-display text-accent-teal"
                            style={{
                                textShadow:
                                    '0 0 10px rgba(0,245,255,0.45), 0 0 20px rgba(0,245,255,0.2)',
                            }}
                        >
                            FIZZ
                        </h1>
                        <p className="text-[10px] leading-none text-text-secondary font-medium tracking-[0.42em] pl-[0.42em]">BIOLOGY LAB</p>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
    <div className="px-6 pt-3 pb-0 relative z-10">
        <div className="flex gap-0 border-b border-border">
            <button
                onClick={() => setActiveTab('molecular')}
                className={cn(
                    "flex-1 pb-3 px-2 text-sm font-medium transition-colors relative flex items-center justify-center gap-2",
                    activeTab === 'molecular' ? "text-accent-teal" : "text-text-secondary hover:text-text-primary"
                )}
            >
                <Dna size={18} />
                DNA Replication + Transcription
                {activeTab === 'molecular' && (
                    <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-teal shadow-[0_0_10px_theme(colors.accent.teal)]" />
                )}
            </button>
            <button
                onClick={() => setActiveTab('chi-square')}
                className={cn(
                    "flex-1 pb-3 px-2 text-sm font-medium transition-colors relative flex items-center justify-center gap-2",
                    activeTab === 'chi-square' ? "text-accent-teal" : "text-text-secondary hover:text-text-primary"
                )}
            >
                <Sigma size={18} />
                Chi-Square Genetics
                {activeTab === 'chi-square' && (
                    <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-teal shadow-[0_0_10px_theme(colors.accent.teal)]" />
                )}
            </button>
            <button
                onClick={() => setActiveTab('cases')}
                className={cn(
                    "flex-1 pb-3 px-2 text-sm font-medium transition-colors relative flex items-center justify-center gap-2",
                    activeTab === 'cases' ? "text-accent-teal" : "text-text-secondary hover:text-text-primary"
                )}
            >
                <Puzzle size={18} />
                Cases
                {activeTab === 'cases' && (
                    <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-teal shadow-[0_0_10px_theme(colors.accent.teal)]" />
                )}
            </button>
            <button
                onClick={() => setActiveTab('glossary')}
                className={cn(
                    "flex-1 pb-3 px-2 text-sm font-medium transition-colors relative flex items-center justify-center gap-2",
                    activeTab === 'glossary' ? "text-accent-teal" : "text-text-secondary hover:text-text-primary"
                )}
            >
                <BookText size={18} />
                Glossary
                {activeTab === 'glossary' && (
                    <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-teal shadow-[0_0_10px_theme(colors.accent.teal)]" />
                )}
            </button>
        </div>
      </div>

      {/* Main Content */}
    <main className="flex-1 px-4 md:px-6 py-4 md:py-6 overflow-y-auto lg:overflow-hidden flex flex-col lg:flex-row lg:items-start gap-4 lg:gap-6 relative">
                <div className="flex-1 flex flex-col gap-4 lg:gap-6 min-w-0 h-auto lg:h-full overflow-visible lg:overflow-hidden pr-0 lg:pr-6">
                                        <div className={cn(
                                            "flex-[1] relative flex flex-col gap-6 min-h-[360px]",
                                            activeTab === 'glossary' ? "max-h-[860px]" : "max-h-[720px]"
                                        )}>
                                            <Card className="flex-1 relative min-h-[360px]" padded={false}>
                                                    <div className="absolute inset-0 flex flex-col min-h-0 overflow-hidden">
                                                        <AnimatePresence>
                                                            {activeTab === 'molecular' && (
                                                                <div className="flex-1 relative min-h-0">
                                                                    <Simulation
                                                                        templateStrand={templateStrand}
                                                                        windowSize={windowSize}
                                                                        transcriptionOffset={boundedOffset}
                                                                        showHydrogenBonds={showHydrogenBonds}
                                                                        showCodingStrand={showCodingStrand}
                                                                        onUpdate={setMolecularResults}
                                                                    />
                                                                </div>
                                                            )}

             {activeTab === 'chi-square' && (
                 <div className="flex-1 relative min-h-0">
                    <ChiSquareSimulation 
                        populationSize={populationSize}
                        alleleFrequencyP={alleleFrequencyP}
                        observedAA={observedAA}
                        observedAa={observedAa}
                        observedaa={observedaa}
                        onUpdate={setChiSquareResults}
                    />
                 </div>
             )}

             {activeTab === 'cases' && (
                 <div className="flex-1 relative min-h-0">
                    <Cases type={caseType} />
                 </div>
             )}

             {activeTab === 'glossary' && (
                 <div className="flex-1 relative min-h-0">
                    <Glossary />
                 </div>
             )}
                                                        </AnimatePresence>
                                                    </div>
                                                </Card>
          </div>
        </div>

        {/* Right Column: Parameters (only for non-glossary) */}
        {activeTab !== 'glossary' && (
                    <div className="flex flex-col items-stretch lg:items-stretch pointer-events-none w-full lg:w-auto mt-1 lg:mt-0">
                        <div className="pointer-events-auto transition-all duration-300 ease-in-out flex flex-col gap-6 w-full lg:w-[400px] h-auto lg:h-full opacity-100 translate-x-0">
                {activeTab === 'cases' ? (
                    <Card className="w-full flex flex-col relative z-10" padded={false}>
                        <div className="p-6 bg-bg-secondary rounded-2xl border border-border">
                            <div className="bg-accent-teal/10 rounded-xl p-4 border border-accent-teal/20 shadow-inner-glow-sm">
                                <h4 className="text-sm font-bold text-accent-teal mb-2 flex items-center gap-2 font-display">
                                    <BookOpen size={16} />
                                    SELECT BIOLOGY TOPIC
                                </h4>
                                <p className="text-xs text-text-secondary mb-4">
                                    Switch between molecular genetics and biostatistics question sets.
                                </p>
                                <div className="flex flex-col gap-2">
                                    <button
                                        onClick={() => setCaseType('molecular')}
                                        className={cn(
                                            "p-3 rounded-lg text-sm font-medium text-left transition-all border bg-bg-secondary hover:bg-bg-primary",
                                            caseType === 'molecular'
                                                ? "border-accent-teal text-accent-teal shadow-[0_0_10px_theme(colors.accent.teal)]" 
                                                : "border-border text-text-secondary hover:border-accent-teal/50 hover:text-text-primary"
                                        )}
                                    >
                                        Molecular Genetics
                                    </button>
                                    <button
                                        onClick={() => setCaseType('biostats')}
                                        className={cn(
                                            "p-3 rounded-lg text-sm font-medium text-left transition-all border bg-bg-secondary hover:bg-bg-primary",
                                            caseType === 'biostats'
                                                ? "border-accent-teal text-accent-teal shadow-[0_0_10px_theme(colors.accent.teal)]"
                                                : "border-border text-text-secondary hover:border-accent-teal/50 hover:text-text-primary"
                                        )}
                                    >
                                        Population Genetics + χ²
                                    </button>
                                </div>
                            </div>
                        </div>
                    </Card>
                ) : (
                    <Card className="w-full flex flex-col relative z-10" padded={false}>
                        <div className="p-6 overflow-y-auto bg-bg-secondary rounded-2xl border border-border">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-sm font-semibold text-text-primary flex items-center gap-2 font-display">
                                <Settings size={16} className="text-accent-teal" />
                                PARAMETERS
                                </h3>

                                {activeTab === 'molecular' && (
                                    <div className="flex flex-col gap-2 text-xs">
                                        <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer select-none">
                                            <input 
                                                type="checkbox" 
                                                checked={showHydrogenBonds}
                                                onChange={(e) => setShowHydrogenBonds(e.target.checked)}
                                                className="rounded text-accent-teal focus:ring-accent-teal bg-bg-primary border-border"
                                            />
                                            HYDROGEN BONDS
                                        </label>
                                        <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={showCodingStrand}
                                                onChange={(e) => setShowCodingStrand(e.target.checked)}
                                                className="rounded text-accent-teal focus:ring-accent-teal bg-bg-primary border-border"
                                            />
                                            SHOW CODING STRAND
                                        </label>
                                    </div>
                                )}
                                </div>

                        {activeTab === 'molecular' ? (
                            <div className="space-y-3">
                                <div className="space-y-2">
                                    <label className="text-text-secondary font-medium text-xs block">DNA TEMPLATE (3'→5')</label>
                                    <textarea
                                        value={templateStrand}
                                        rows={4}
                                        onChange={(e) => {
                                            setTemplateStrand(sanitizeDna(e.target.value));
                                            setTranscriptionOffset(0);
                                        }}
                                        className="w-full rounded-lg bg-bg-primary border border-border px-3 py-2 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-teal/30"
                                        placeholder="Enter DNA template with A/T/C/G"
                                    />
                                    <div className="flex flex-wrap gap-2">
                                        {Object.keys(DNA_PRESETS).map((key) => (
                                            <button
                                                key={key}
                                                onClick={() => applyPreset(key)}
                                                className="px-2 py-1 rounded-md text-[11px] bg-bg-primary border border-border text-text-secondary hover:text-text-primary hover:border-accent-teal/50"
                                            >
                                                {key}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center justify-between gap-2 text-xs min-w-0 w-[40%]">
                                    <label className="text-text-secondary font-medium">WINDOW SIZE</label>
                                    <span className="w-16 shrink-0 text-right tabular-nums text-lg font-mono font-medium text-text-primary leading-none">{windowSize}</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="8" max="32" 
                                    value={windowSize} 
                                    onChange={(e) => setWindowSize(Number(e.target.value))}
                                    className="w-[60%] min-w-[180px] h-1 bg-border rounded-lg appearance-none cursor-pointer param-slider shrink-0"
                                />
                                </div>

                                <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center justify-between gap-2 text-xs min-w-0 w-[40%]">
                                    <label className="text-text-secondary font-medium">TRANSCRIPTION OFFSET</label>
                                    <span className="w-16 shrink-0 text-right tabular-nums text-lg font-mono font-medium text-text-primary leading-none">{boundedOffset}</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="0" max={Math.max(0, templateStrand.length - windowSize)} 
                                    value={boundedOffset} 
                                    onChange={(e) => setTranscriptionOffset(Number(e.target.value))}
                                    className="w-[60%] min-w-[180px] h-1 bg-border rounded-lg appearance-none cursor-pointer param-slider shrink-0"
                                />
                                </div>

                                <div className="rounded-lg border border-border bg-bg-primary p-3 text-xs space-y-1">
                                    <div className="text-text-secondary">GC content: <span className="text-text-primary font-semibold">{molecularResults.gcContent.toFixed(1)}%</span></div>
                                    <div className="text-text-secondary">Codons in mRNA: <span className="text-text-primary font-semibold">{molecularResults.codonCount}</span></div>
                                    <div className="text-text-secondary">Start codons (AUG): <span className="text-text-primary font-semibold">{molecularResults.startCodons}</span></div>
                                    <div className="text-text-secondary">Stop codons (UAA/UAG/UGA): <span className="text-text-primary font-semibold">{molecularResults.stopCodons}</span></div>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center justify-between gap-2 text-xs min-w-0 w-[40%]">
                                        <label className="text-text-secondary font-medium">ALLELE FREQUENCY (p)</label>
                                        <span className="w-16 shrink-0 text-right tabular-nums text-lg font-mono font-medium text-text-primary leading-none">{alleleFrequencyP.toFixed(2)}</span>
                                    </div>
                                    <input 
                                        type="range" 
                                        min="0.01" max="0.99" step="0.01"
                                        value={alleleFrequencyP} 
                                        onChange={(e) => setAlleleFrequencyP(Number(e.target.value))}
                                        className="w-[60%] min-w-[180px] h-1 bg-border rounded-lg appearance-none cursor-pointer param-slider shrink-0"
                                    />
                                </div>

                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center justify-between gap-2 text-xs min-w-0 w-[40%]">
                                        <label className="text-text-secondary font-medium">POPULATION SIZE</label>
                                        <span className="w-16 shrink-0 text-right tabular-nums text-lg font-mono font-medium text-text-primary leading-none">{populationSize}</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="60" max="4000" step="20"
                                        value={populationSize}
                                        onChange={(e) => setPopulationSize(Number(e.target.value))}
                                        className="w-[60%] min-w-[180px] h-1 bg-border rounded-lg appearance-none cursor-pointer param-slider shrink-0"
                                    />
                                </div>

                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center justify-between gap-2 text-xs min-w-0 w-[40%]">
                                        <label className="text-text-secondary font-medium">OBSERVED AA</label>
                                        <span className="w-16 shrink-0 text-right tabular-nums text-lg font-mono font-medium text-text-primary leading-none">{observedAA}</span>
                                    </div>
                                    <input 
                                        type="range" 
                                        min="0" max={populationSize} step="1"
                                        value={observedAA} 
                                        onChange={(e) => setObservedAA(Number(e.target.value))}
                                        className="w-[60%] min-w-[180px] h-1 bg-border rounded-lg appearance-none cursor-pointer accent-accent-teal param-slider shrink-0"
                                    />
                                </div>

                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center justify-between gap-2 text-xs min-w-0 w-[40%]">
                                        <label className="text-text-secondary font-medium">OBSERVED Aa</label>
                                        <span className="w-16 shrink-0 text-right tabular-nums text-lg font-mono font-medium text-text-primary leading-none">{observedAa}</span>
                                    </div>
                                    <input 
                                        type="range" 
                                        min="0" max={populationSize} step="1"
                                        value={observedAa} 
                                        onChange={(e) => setObservedAa(Number(e.target.value))}
                                        className="w-[60%] min-w-[180px] h-1 bg-border rounded-lg appearance-none cursor-pointer accent-accent-teal param-slider shrink-0"
                                    />
                                </div>

                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center justify-between gap-2 text-xs min-w-0 w-[40%]">
                                        <label className="text-text-secondary font-medium">OBSERVED aa</label>
                                        <span className="w-16 shrink-0 text-right tabular-nums text-lg font-mono font-medium text-text-primary leading-none">{observedaa}</span>
                                    </div>
                                    <input 
                                        type="range" 
                                        min="0" max={populationSize} step="1"
                                        value={observedaa} 
                                        onChange={(e) => setObservedaa(Number(e.target.value))}
                                        className="w-[60%] min-w-[180px] h-1 bg-border rounded-lg appearance-none cursor-pointer accent-accent-teal param-slider shrink-0"
                                    />
                                </div>

                                <div className="rounded-lg border border-border bg-bg-primary p-3 text-xs space-y-1">
                                    <div className="text-text-secondary">Expected: AA <span className="text-text-primary font-semibold">{chiSquareResults.expectedAA.toFixed(1)}</span>, Aa <span className="text-text-primary font-semibold">{chiSquareResults.expectedAa.toFixed(1)}</span>, aa <span className="text-text-primary font-semibold">{chiSquareResults.expectedaa.toFixed(1)}</span></div>
                                    <div className="text-text-secondary">χ² statistic: <span className="text-text-primary font-semibold">{chiSquareResults.chiSquare.toFixed(3)}</span></div>
                                    <div className="text-text-secondary">Inference: <span className="text-text-primary font-semibold">{chiSquareResults.pBand}</span></div>
                                </div>
                            </div>
                        )}
                        </div>
                    </Card>
                )}
            </div>
          </div>
        )}
    </main>
    </div>
    </div>
);}
