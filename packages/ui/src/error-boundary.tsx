'use client';

import React from 'react';
import { ErrorState } from './error-state';
import { resolveHttpErrorMeta } from './http-error-catalog';

export interface ErrorBoundaryProps {
  children: React.ReactNode;
  title?: string;
  fallback?: React.ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = { error: null };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  private readonly handleReset = () => {
    this.setState({ error: null });
    this.props.onReset?.();
  };

  public override render() {
    if (this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      const { descriptor, requestId } = resolveHttpErrorMeta(this.state.error);
      return (
        <ErrorState
          title={this.props.title ?? descriptor.title}
          message={descriptor.description}
          requestId={requestId}
          retry={this.handleReset}
          retryLabel="Reload Section"
        />
      );
    }
    return this.props.children;
  }
}
