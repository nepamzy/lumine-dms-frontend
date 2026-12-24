import { Component } from "react";
import { reportError } from "../utils/reportError";

export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    reportError(error, { extra: { componentStack: info?.componentStack } });
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
