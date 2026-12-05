import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }

  componentDidCatch(error: Error) {
    console.error('LUMEN ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF9F7] dark:bg-[#0B0C0E] px-6 py-16 text-center">
          <div className="max-w-md w-full border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#14161A] rounded-2xl p-8">
            <p className="text-xs font-mono uppercase tracking-wider text-neutral-500 mb-2">
              Recovery View
            </p>
            <h1 className="text-2xl font-semibold text-neutral-900 dark:text-neutral-100 mb-3">
              Something went wrong
            </h1>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-medium hover:bg-[#1E40AF] transition-colors"
            >
              Return to LUMEN Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
