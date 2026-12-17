import { Component } from 'react';

export default class MapAvailabilityBoundary extends Component {
  state = { unavailable: false };

  static getDerivedStateFromError() {
    return { unavailable: true };
  }

  render() {
    return this.state.unavailable ? this.props.fallback : this.props.children;
  }
}
