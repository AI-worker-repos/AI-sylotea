"use client";

import { Component, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  title?: string;
};

type State = { hasError: boolean };

/**
 * Keeps the rest of an admin page usable if a client panel throws
 * (e.g. a malformed change-request payload).
 */
export default class PanelErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[PanelErrorBoundary]", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-semibold">
            {this.props.title ?? "This section could not be displayed."}
          </p>
          <p className="mt-1 text-xs text-amber-800">
            The rest of the page should still work. Reload the page, or approve
            the request from another browser if this keeps happening.
          </p>
          <button
            type="button"
            className="mt-2 text-xs font-semibold text-[var(--color-primary)] underline"
            onClick={() => this.setState({ hasError: false })}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
