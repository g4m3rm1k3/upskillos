// The dice and card tables on their own, for the statistics and discrete maths lessons that show them.
import { FreePlay } from './OddsLab.jsx'

export default function CardDiceLab() {
  return <div className="od-lab is-embedded"><FreePlay tables={['dice', 'cards', 'streak', 'bets']} /></div>
}
