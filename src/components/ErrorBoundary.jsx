import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { logClientError } from '../lib/security';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error, info) {
    logClientError({
      source: 'react_error_boundary',
      severity: 'critical',
      message: error?.message,
      stack: `${error?.stack || ''}\n${info?.componentStack || ''}`,
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-royal-black p-6">
          <div className="royal-card max-w-md w-full p-8 text-center space-y-4">
            <AlertTriangle className="w-12 h-12 text-gold mx-auto" />
            <h1 className="font-display text-xl font-bold gold-text">Something Went Wrong</h1>
            <p className="text-xs text-[#BEB5CA]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="btn-gold text-sm"
            >
              <RotateCcw className="w-4 h-4" /> Return to Lobby
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
