import React, { ErrorInfo } from 'react';

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<{ children?: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: {}) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="p-8 text-center">
          <h1 className="text-xl font-bold text-red-600">Something went wrong</h1>
          <pre className="whitespace-pre-wrap text-sm mt-4 text-text-secondary">
            {this.state.error.toString()}
          </pre>
        </div>
      );
    }
    return this.props.children;
  }
}
