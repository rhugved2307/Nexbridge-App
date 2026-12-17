import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let msg = error.message;
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && parsed.error) {
        msg = `${parsed.operationType?.toUpperCase() || 'Database'} error on ${parsed.path || 'record'}: ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, errorMessage: msg };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('NEXBRIDGE ErrorBoundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070707] px-6">
          <div className="max-w-lg w-full rounded-xl border border-slate-200 dark:border-[#262626] bg-white dark:bg-[#121212] p-8">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
              Something interrupted this workspace
            </h2>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed break-words">
              {this.state.errorMessage || 'An unexpected application error occurred.'}
            </p>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, errorMessage: '' });
                  window.location.href = '/';
                }}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-[#FF8C1A] text-neutral-950 font-semibold hover:bg-[#FFA23A] transition-colors"
              >
                Return to Home
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, errorMessage: '' })}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 dark:border-[#262626] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
