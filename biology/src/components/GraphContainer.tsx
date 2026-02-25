import React from 'react';

interface GraphContainerProps {
  leftControls?: React.ReactNode;
  centerContent?: React.ReactNode;
  rightControls?: React.ReactNode;
  children: React.ReactNode;
}

export const GraphContainer: React.FC<GraphContainerProps> = ({
  leftControls,
  centerContent,
  rightControls,
  children,
}) => {
  return (
    <div className="w-full h-full min-h-[360px] flex flex-col bg-bg-secondary rounded-2xl shadow-lg border border-border overflow-hidden">
      <div className="flex flex-wrap items-center p-3 border-b border-border bg-bg-primary/50 gap-3">
        <div className="flex items-center gap-2 shrink-0">{leftControls}</div>
        <div className="ml-auto flex items-center justify-end gap-2 shrink-0">{rightControls}</div>
        <div className="order-3 w-full sm:order-none sm:w-auto sm:flex-1 flex items-center justify-center min-w-0">{centerContent}</div>
      </div>
      <div className="flex-1 relative min-h-0 bg-bg-primary">{children}</div>
    </div>
  );
};
