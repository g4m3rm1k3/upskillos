// The lessons' widgets, by name. Each gets `fns`: the functions it calls, from the learner's codes.js once
// it passes the lesson's checks, otherwise from the lab's reference code.
import { Component } from 'react'
import LampWidget from './Lamp.jsx'
import MorseWidget from './Morse.jsx'
import BrailleWidget from './Braille.jsx'
import ShorterWidget from './Shorter.jsx'
import TelegraphWidget from './Telegraph.jsx'
import RelayWidget from './Relay.jsx'

export const WIDGETS = {
  lamp: LampWidget,
  morse: MorseWidget,
  braille: BrailleWidget,
  shorter: ShorterWidget,
  telegraph: TelegraphWidget,
  relay: RelayWidget,
}

/** Keeps a mistake in the learner's functions from taking the lesson down with the widget. */
class Guard extends Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(error) { return { error } }
  componentDidUpdate(prev) { if (prev.fns !== this.props.fns && this.state.error) this.setState({ error: null }) }
  render() {
    if (this.state.error) return <p className="fcu-feedback fcu-fail" role="alert">The widget stopped: {String(this.state.error.message || this.state.error)}. If it's running on your code, check the function it names.</p>
    return this.props.children
  }
}

export function Widget({ name, fns }) {
  const Shown = WIDGETS[name]
  if (!Shown) return <p className="fcu-muted">No widget called {name}.</p>
  return <Guard fns={fns}><Shown fns={fns} /></Guard>
}
