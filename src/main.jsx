import { Component } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import bloom from './bloom.jpg'
import './styles.css'

// Some in-app browsers disable WebGL. Keep a frame of the actual bloom visible.
class FlowerBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <figure>
        <img src={bloom} alt="A pink rose made of ‘I love you Riya’ in 117 languages" />
        <figcaption>Open this page in a browser with WebGL 2 enabled to watch the flower bloom.</figcaption>
      </figure>
    )
  }
}

createRoot(document.getElementById('root')).render(<FlowerBoundary><App /></FlowerBoundary>)
