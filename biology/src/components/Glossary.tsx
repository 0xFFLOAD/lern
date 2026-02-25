import React from 'react';
import { BookOpen } from 'lucide-react';

const GLOSSARY_TERMS = {
  molecular: [
    { term: 'Template Strand', definition: 'The DNA strand read by RNA polymerase during transcription, typically in the 3’→5’ direction.' },
    { term: 'Coding Strand', definition: 'The non-template DNA strand with sequence matching mRNA except T replaces U.' },
    { term: 'mRNA', definition: 'Messenger RNA that carries codon information from DNA to the ribosome for translation.' },
    { term: 'Codon', definition: 'A three-nucleotide sequence in mRNA that specifies an amino acid or stop signal.' },
    { term: 'AUG', definition: 'Canonical start codon in mRNA; recruits initiator tRNA and sets the reading frame.' },
    { term: 'Stop Codons', definition: 'Termination codons UAA, UAG, and UGA that recruit release factors to end translation.' },
    { term: 'GC Content', definition: 'Fraction of guanine and cytosine nucleotides in a nucleic acid sequence, often tied to duplex stability.' },
  ],
  biostats: [
    { term: 'Hardy-Weinberg Equilibrium', definition: 'Null model where genotype frequencies are stable across generations under ideal assumptions.' },
    { term: 'p and q', definition: 'Allele frequencies for a two-allele locus, constrained by p + q = 1.' },
    { term: 'Expected Genotypes', definition: 'Under HWE: p² for AA, 2pq for Aa, and q² for aa, scaled by sample size.' },
    { term: 'χ² Statistic', definition: 'Goodness-of-fit measure Σ((Observed - Expected)² / Expected) used to compare observed and expected counts.' },
    { term: 'Degrees of Freedom', definition: 'Number of independent values in a test after accounting for constraints and estimated parameters.' },
    { term: 'p-value', definition: 'Probability of obtaining a χ² value at least as extreme as observed under the null hypothesis.' },
    { term: 'Type I Error', definition: 'Rejecting the null hypothesis when it is actually true, controlled by α.' },
  ],
};

export const Glossary: React.FC = () => {
  return (
    <div className="h-full flex flex-col bg-bg-secondary rounded-2xl shadow-sm border border-border overflow-hidden px-4 md:px-6">
      <div className="p-4 border-b border-border bg-bg-primary/50 flex justify-between items-center">
        <h3 className="font-semibold text-text-primary flex items-center gap-2">
          <BookOpen size={18} className="text-accent-teal" />
          Biology Glossary
        </h3>
      </div>
      <div className="flex-1 py-6 px-4 md:px-6 overflow-y-auto space-y-8">
        <div>
          <h4 className="text-2xl font-bold text-text-primary mb-4 tracking-tight">Molecular Genetics</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
            {GLOSSARY_TERMS.molecular.map((item) => (
              <div key={item.term} className="flex items-start">
                <dt className="w-32 flex-shrink-0 font-mono text-slate-700 font-medium text-base">{item.term}</dt>
                <dd className="text-lg text-text-secondary">{item.definition}</dd>
              </div>
            ))}
          </div>
        </div>
        <div>
          <h4 className="text-2xl font-bold text-text-primary mb-4 tracking-tight">Population Genetics & Biostatistics</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
            {GLOSSARY_TERMS.biostats.map((item) => (
              <div key={item.term} className="flex items-start">
                <dt className="w-32 flex-shrink-0 font-mono text-slate-700 font-medium text-base">{item.term}</dt>
                <dd className="text-lg text-text-secondary">{item.definition}</dd>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
