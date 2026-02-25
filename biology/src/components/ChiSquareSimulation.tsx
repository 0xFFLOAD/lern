import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { cn } from '../lib/utils';
import { GraphContainer } from './GraphContainer';

interface ChiSquareSimulationProps {
  populationSize: number;
  alleleFrequencyP: number;
  observedAA: number;
  observedAa: number;
  observedaa: number;
  onUpdate?: (data: {
    chiSquare: number;
    df: number;
    pBand: string;
    expectedAA: number;
    expectedAa: number;
    expectedaa: number;
    observedAA: number;
    observedAa: number;
    observedaa: number;
  }) => void;
}

const pBandForChiSquare = (chiSquare: number) => {
  if (chiSquare >= 10.828) return 'p < 0.001 (strong deviation from HWE)';
  if (chiSquare >= 6.635) return 'p < 0.01 (significant deviation from HWE)';
  if (chiSquare >= 3.841) return 'p < 0.05 (reject HWE at 5%)';
  if (chiSquare >= 2.706) return '0.05 < p < 0.10 (borderline)';
  return 'p > 0.10 (consistent with HWE)';
};

export const ChiSquareSimulation: React.FC<ChiSquareSimulationProps> = ({
  populationSize,
  alleleFrequencyP,
  observedAA,
  observedAa,
  observedaa,
  onUpdate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [animationTime, setAnimationTime] = useState(0);
  const [canvasSizeTick, setCanvasSizeTick] = useState(0);

  const safePopulation = Number.isFinite(populationSize) ? Math.max(3, populationSize) : 3;
  const safeP = Number.isFinite(alleleFrequencyP) ? Math.min(0.99, Math.max(0.01, alleleFrequencyP)) : 0.5;

  const normalizedObserved = useMemo(() => {
    const rawAA = Math.max(0, Math.round(observedAA));
    const rawAa = Math.max(0, Math.round(observedAa));
    const rawaa = Math.max(0, Math.round(observedaa));

    const total = rawAA + rawAa + rawaa;
    if (total === 0) {
      const third = Math.floor(safePopulation / 3);
      return {
        AA: third,
        Aa: third,
        aa: safePopulation - third * 2,
      };
    }

    return {
      AA: (rawAA / total) * safePopulation,
      Aa: (rawAa / total) * safePopulation,
      aa: (rawaa / total) * safePopulation,
    };
  }, [observedAA, observedAa, observedaa, safePopulation]);

  const expected = useMemo(() => {
    const q = 1 - safeP;
    return {
      AA: safePopulation * safeP * safeP,
      Aa: safePopulation * 2 * safeP * q,
      aa: safePopulation * q * q,
    };
  }, [safeP, safePopulation]);

  const chiSquare = useMemo(() => {
    const components = [
      [normalizedObserved.AA, expected.AA],
      [normalizedObserved.Aa, expected.Aa],
      [normalizedObserved.aa, expected.aa],
    ];

    return components.reduce((sum, [obs, exp]) => {
      if (!Number.isFinite(exp) || exp <= 0) return sum;
      return sum + ((obs - exp) ** 2) / exp;
    }, 0);
  }, [expected.AA, expected.Aa, expected.aa, normalizedObserved.AA, normalizedObserved.Aa, normalizedObserved.aa]);

  useEffect(() => {
    onUpdate?.({
      chiSquare,
      df: 1,
      pBand: pBandForChiSquare(chiSquare),
      expectedAA: expected.AA,
      expectedAa: expected.Aa,
      expectedaa: expected.aa,
      observedAA: normalizedObserved.AA,
      observedAa: normalizedObserved.Aa,
      observedaa: normalizedObserved.aa,
    });
  }, [chiSquare, expected.AA, expected.Aa, expected.aa, normalizedObserved.AA, normalizedObserved.Aa, normalizedObserved.aa, onUpdate]);

  useEffect(() => {
    const step = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const deltaSeconds = Math.max(0, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;
      setAnimationTime((prev) => prev + deltaSeconds);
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

    const margin = 56;
    const baselineY = height - 58;
    const plotHeight = Math.max(80, height - 150);

    const categories = ['AA', 'Aa', 'aa'] as const;
    const observedValues = [normalizedObserved.AA, normalizedObserved.Aa, normalizedObserved.aa];
    const expectedValues = [expected.AA, expected.Aa, expected.aa];
    const maxValue = Math.max(1, ...observedValues, ...expectedValues);

    const scaleY = plotHeight / maxValue;
    const clusterWidth = (width - margin * 2) / categories.length;
    const barWidth = Math.min(46, clusterWidth * 0.3);

    context.strokeStyle = '#9fb0c9';
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(margin, baselineY);
    context.lineTo(width - margin + 8, baselineY);
    context.stroke();

    context.fillStyle = '#9fb0c9';
    context.font = '13px "Spot Mono", monospace';
    context.textAlign = 'right';
    context.fillText('Individuals', margin - 10, margin - 8);

    const bobbingOffset = isPlaying ? Math.sin(animationTime * 2.5) * 4 : 0;

    categories.forEach((category, index) => {
      const centerX = margin + clusterWidth * (index + 0.5);
      const obs = observedValues[index];
      const exp = expectedValues[index];

      const obsHeight = obs * scaleY;
      const expHeight = exp * scaleY;

      const obsX = centerX - barWidth - 4;
      const expX = centerX + 4;

      context.fillStyle = '#38bdf8';
      context.fillRect(obsX, baselineY - obsHeight - bobbingOffset, barWidth, obsHeight);

      context.fillStyle = '#14b8a6';
      context.fillRect(expX, baselineY - expHeight + bobbingOffset, barWidth, expHeight);

      context.fillStyle = '#e5edf8';
      context.textAlign = 'center';
      context.font = '12px "Spot Mono", monospace';
      context.fillText(category, centerX, baselineY + 24);

      context.fillStyle = '#9fb0c9';
      context.font = '11px "Spot Mono", monospace';
      context.fillText(obs.toFixed(1), obsX + barWidth / 2, baselineY - obsHeight - 8 - bobbingOffset);
      context.fillText(exp.toFixed(1), expX + barWidth / 2, baselineY - expHeight - 8 + bobbingOffset);
    });

    context.fillStyle = '#9fb0c9';
    context.textAlign = 'left';
    context.font = '12px "Spot Mono", monospace';
    context.fillText('Observed (blue) vs Expected under Hardy-Weinberg (teal)', margin, height - 18);
  }, [animationTime, canvasSizeTick, expected.AA, expected.Aa, expected.aa, isPlaying, normalizedObserved.AA, normalizedObserved.Aa, normalizedObserved.aa]);

  return (
    <GraphContainer
      centerContent={
        <div className="flex items-center gap-8 text-xs">
          <div className="text-center px-3">
            <div className="text-text-secondary uppercase tracking-wider font-semibold">CHI-SQUARE</div>
            <div className="text-lg font-mono font-medium text-text-primary">{chiSquare.toFixed(3)}</div>
          </div>
          <div className="text-center px-3">
            <div className="text-text-secondary uppercase tracking-wider font-semibold">DF</div>
            <div className="text-lg font-mono font-medium text-text-primary">1</div>
          </div>
          <div className="text-center px-3 min-w-[220px]">
            <div className="text-text-secondary uppercase tracking-wider font-semibold">INFERENCE</div>
            <div className="text-sm font-mono font-medium text-text-primary">{pBandForChiSquare(chiSquare)}</div>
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
            title={isPlaying ? 'Pause bar animation' : 'Play bar animation'}
          >
            {isPlaying ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <button
            onClick={() => {
              setIsPlaying(false);
              setAnimationTime(0);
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
