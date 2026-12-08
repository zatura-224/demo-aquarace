import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan sistem.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('AQUARACE ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="sport-card rounded-3xl p-8 max-w-md w-full text-center border-t-4 border-orange-500">
            <div className="w-16 h-16 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">
              <i className="fas fa-exclamation-triangle"></i>
            </div>
            <h2 className="text-xl font-black text-sky-950 mb-2">Terjadi Kendala Aplikasi</h2>
            <p className="text-xs text-slate-600 mb-6 break-words">
              {this.state.message.startsWith('{')
                ? 'Akses database ditolak atau sesi perlu disegarkan. Silakan muat ulang halaman.'
                : this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="btn-orange px-6 py-3 rounded-xl font-extrabold text-sm transition"
            >
              <i className="fas fa-redo mr-2"></i>Muat Ulang Arena
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
