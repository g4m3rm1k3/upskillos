// The row of bits every figure draws. Each bit can carry a caption under it (its worth) and a tone:
// 'label' (UTF-8's own bits), 'left', 'right', or none. With onPick a bit is a button.
export default function Bits({ bits, tones = [], under, onPick, picked, label, cut }) {
  return (
    <span className="bb-bits" role="group" aria-label={label}>
      {[...bits].map((bit, i) => {
        const className = `bb-bit ${bit === '1' ? 'on' : ''} ${tones[i] ?? ''} ${picked === i ? 'picked' : ''} ${cut === i ? 'cut' : ''}`
        const inside = <><b>{bit}</b>{under && <small>{under[i]}</small>}</>
        return onPick
          ? <button key={i} type="button" className={className} onClick={() => onPick(i)} aria-pressed={picked === undefined ? bit === '1' : picked === i} aria-label={`${under ? `worth ${under[i]}, ` : `bit ${i + 1}, `}${bit === '1' ? 'on' : 'off'}`}>{inside}</button>
          : <span key={i} className={className}>{inside}</span>
      })}
    </span>
  )
}

export const worthsOf = width => Array.from({ length: width }, (_, i) => 2 ** (width - 1 - i))
