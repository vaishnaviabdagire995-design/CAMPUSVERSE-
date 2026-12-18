import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F9FB] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#C5C6D0] rounded-xl p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3 text-[#BA1A1A]">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="font-display text-xl font-bold text-[#0B1D46]">
                Application Error
              </h1>
            </div>
            <p className="text-sm text-[#45464F] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B1D46] text-white text-sm font-medium hover:bg-[#2563EB] transition-colors self-start"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload CAMPUSVERSE</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
