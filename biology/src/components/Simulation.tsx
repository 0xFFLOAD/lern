import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { cn } from '../lib/utils';
import { GraphContainer } from './GraphContainer';

interface SimulationProps {
  templateStrand: string;
  windowSize: number;
  transcriptionOffset: number;
  showHydrogenBonds: boolean;
  showCodingStrand: boolean;
  onUpdate?: (data: {
    gcContent: number;
    codonCount: number;
    startCodons: number;
    stopCodons: number;
    sequenceLength: number;
    codingStrand: string;
    mrna: string;
  }) => void;
}

const DNA_MAP: Record<string, string> = { A: 'T', T: 'A', C: 'G', G: 'C' };
const RNA_MAP: Record<string, string> = { A: 'U', T: 'A', C: 'G', G: 'C' };

const sanitizeDna = (input: string) => input.toUpperCase().replace(/[^ATCG]/g, '');

const codonize = (sequence: string) => {
  const codons: string[] = [];
  for (let index = 0; index + 2 < sequence.length; index += 3) {
    codons.push(sequence.slice(index, index + 3));
  }
  return codons;
};

export const Simulation: React.FC<SimulationProps> = ({
  templateStrand,
  windowSize,
  transcriptionOffset,
  showHydrogenBonds,
  showCodingStrand,
  onUpdate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [canvasSizeTick, setCanvasSizeTick] = useState(0);

  const cleanTemplate = useMemo(() => sanitizeDna(templateStrand), [templateStrand]);

  const codingStrand = useMemo(() => {
    let output = '';
    for (const nucleotide of cleanTemplate) {
      output += DNA_MAP[nucleotide] ?? '';
    }
    return output;
  }, [cleanTemplate]);

  const mrna = useMemo(() => {
    let output = '';
    for (const nucleotide of cleanTemplate) {
      output += RNA_MAP[nucleotide] ?? '';
    }
    return output;
  }, [cleanTemplate]);

  const metrics = useMemo(() => {
    const gcCount = [...cleanTemplate].filter((base) => base === 'G' || base === 'C').length;
    const gcContent = cleanTemplate.length ? (gcCount / cleanTemplate.length) * 100 : 0;

    const codons = codonize(mrna);
    const stopSet = new Set(['UAA', 'UAG', 'UGA']);

    return {
      gcContent,
      codonCount: codons.length,
      startCodons: codons.filter((codon) => codon === 'AUG').length,
      stopCodons: codons.filter((codon) => stopSet.has(codon)).length,
      sequenceLength: cleanTemplate.length,
      codingStrand,
      mrna,
    };
  }, [cleanTemplate, codingStrand, mrna]);

  useEffect(() => {
    onUpdate?.(metrics);
  }, [metrics, onUpdate]);

  useEffect(() => {
    const step = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const deltaSeconds = Math.max(0, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;
      setTime((prev) => prev + deltaSeconds);
      rafRef.current = requestAnimationFrame(step);
    };

    if (isPlaying) {
      lastFrameRef.current = null;
      rafRef.current = requestAnimationFrame(step);
    }

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastFrameRef.current = null;
    };
  }, [isPlaying]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let rafId: number | null = null;
    const bump = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        setCanvasSizeTick((prev) => prev + 1);
      });
    };

    const observer = new ResizeObserver(bump);
    observer.observe(canvas);
    bump();

    return () => {
      observer.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext('2d');
    if (!context) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const width = rect.width;
    const height = rect.height;

    context.clearRect(0, 0, width, height);

    if (!cleanTemplate.length) {
      context.fillStyle = '#9fb0c9';
      context.font = '18px "Spot Mono", monospace';
      context.textAlign = 'center';
      context.fillText('Enter a DNA template sequence to begin.', width / 2, height / 2);
      return;
    }

    const yTemplate = Math.max(110, height * 0.28);
    const yCoding = yTemplate + 70;
    const yRna = yCoding + 95;

    const maxOffset = Math.max(0, cleanTemplate.length - windowSize);
    const dynamicOffset = isPlaying
      ? Math.floor((time * 3.2) % (maxOffset + 1 || 1))
      : Math.max(0, Math.min(maxOffset, transcriptionOffset));

    const segmentStart = dynamicOffset;
    const segmentEnd = Math.min(cleanTemplate.length, segmentStart + windowSize);
    const templateSegment = cleanTemplate.slice(segmentStart, segmentEnd);
    const codingSegment = codingStrand.slice(segmentStart, segmentEnd);
    const mrnaSegment = mrna.slice(segmentStart, segmentEnd);

    const margin = 30;
    const cellWidth = Math.max(16, Math.min(28, (width - margin * 2) / Math.max(6, windowSize)));
    const strandWidth = templateSegment.length * cellWidth;
    const x0 = Math.max(margin, (width - strandWidth) / 2);

    context.strokeStyle = '#38bdf8';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x0 - 16, yTemplate);
    context.lineTo(x0 + strandWidth + 16, yTemplate);
    context.moveTo(x0 - 16, yCoding);
    context.lineTo(x0 + strandWidth + 16, yCoding);
    context.stroke();

    if (showHydrogenBonds) {
      context.strokeStyle = 'rgba(159,176,201,0.45)';
      context.lineWidth = 1.5;
      for (let index = 0; index < templateSegment.length; index += 1) {
        const x = x0 + index * cellWidth + cellWidth / 2;
        context.beginPath();
        context.moveTo(x, yTemplate + 9);
        context.lineTo(x, yCoding - 9);
        context.stroke();
      }
    }

    context.font = '16px "Spot Mono", monospace';
    context.textAlign = 'center';

    for (let index = 0; index < templateSegment.length; index += 1) {
      const x = x0 + index * cellWidth + cellWidth / 2;
      const templateBase = templateSegment[index];
      const codingBase = codingSegment[index];
      const rnaBase = mrnaSegment[index];

      context.fillStyle = '#38bdf8';
      context.fillText(templateBase, x, yTemplate - 12);

      if (showCodingStrand) {
        context.fillStyle = '#e5edf8';
        context.fillText(codingBase, x, yCoding + 22);
      }

      context.fillStyle = '#22d3ee';
      context.fillText(rnaBase, x, yRna);
    }

    context.fillStyle = '#9fb0c9';
    context.font = '13px "Spot Mono", monospace';
    context.textAlign = 'left';
    context.fillText(`Template DNA (3'→5') | window ${segmentStart + 1}-${segmentEnd}`, x0 - 8, yTemplate - 34);
    if (showCodingStrand) {
      context.fillText(`Coding DNA (5'→3')`, x0 - 8, yCoding + 44);
    }
    context.fillText(`mRNA transcript (5'→3')`, x0 - 8, yRna + 30);

    const codons = codonize(mrnaSegment);
    const codonY = Math.min(height - 30, yRna + 62);
    context.fillStyle = '#7dd3fc';
    context.font = '12px "Spot Mono", monospace';
    context.fillText(`Codons: ${codons.join(' ') || '—'}`, x0 - 8, codonY);
  }, [canvasSizeTick, cleanTemplate, codingStrand, isPlaying, mrna, showCodingStrand, showHydrogenBonds, time, transcriptionOffset, windowSize]);

  return (
    <GraphContainer
      centerContent={
        <div className="flex items-center gap-8 text-xs">
          <div className="text-center px-3">
            <div className="text-text-secondary uppercase tracking-wider font-semibold">GC CONTENT</div>
            <div className="text-lg font-mono font-medium text-text-primary">
              {metrics.gcContent.toFixed(1)}<span className="text-sm opacity-60 ml-1">%</span>
            </div>
          </div>
          <div className="text-center px-3">
            <div className="text-text-secondary uppercase tracking-wider font-semibold">CODONS</div>
            <div className="text-lg font-mono font-medium text-text-primary">{metrics.codonCount}</div>
          </div>
          <div className="text-center px-3">
            <div className="text-text-secondary uppercase tracking-wider font-semibold">STOPS</div>
            <div className="text-lg font-mono font-medium text-text-primary">{metrics.stopCodons}</div>
          </div>
        </div>
      }
      rightControls={
        <>
          <button
            onClick={() => setIsPlaying((value) => !value)}
            className={cn(
              'p-1.5 bg-bg-primary border border-border rounded-lg shadow-sm hover:bg-bg-secondary',
              isPlaying ? 'text-red-400' : 'text-text-secondary'
            )}
            title={isPlaying ? 'Pause polymerase walk' : 'Play polymerase walk'}
          >
            {isPlaying ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <button
            onClick={() => {
              setIsPlaying(false);
              setTime(0);
              lastFrameRef.current = null;
            }}
            className="p-1.5 bg-bg-primary border border-border rounded-lg shadow-sm hover:bg-bg-secondary transition-colors text-text-secondary"
            title="Reset"
          >
            <RotateCcw size={18} />
          </button>
        </>
      }
    >
      <canvas ref={canvasRef} className="w-full h-full touch-none block" />
    </GraphContainer>
  );
};
