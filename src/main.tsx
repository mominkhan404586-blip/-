import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('BatchFee ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#052360',
            color: '#ffffff',
            padding: '24px',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <div
            style={{
              maxWidth: '400px',
              width: '100%',
              backgroundColor: '#0B3B8C',
              borderRadius: '16px',
              padding: '24px',
              textAlign: 'center',
              boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
            }}
          >
            <h1 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 8px' }}>
              Batch<span style={{ color: '#FF8A00' }}>Fee</span>
            </h1>
            <p style={{ fontSize: '14px', opacity: 0.9, margin: '0 0 12px' }}>
              অ্যাপ চালু হতে একটি সমস্যা হয়েছে। নিচের বাটনে ট্যাপ করে আবার চেষ্টা করুন।
            </p>
            <p
              style={{
                fontSize: '11px',
                backgroundColor: 'rgba(0,0,0,0.28)',
                borderRadius: '8px',
                padding: '10px',
                wordBreak: 'break-word',
                margin: '0 0 16px',
                textAlign: 'left',
                fontFamily: 'monospace',
              }}
            >
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                width: '100%',
                minHeight: '44px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: '#F97316',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              পুনরায় চালু করুন (Reload)
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
}
