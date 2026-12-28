import { useEffect, useRef, useState } from 'react'
import { useChat } from '../../hooks/useChat.js'
import GameHelp from '../shared/GameHelp.jsx'
import { matches, rank, sorted, suit, wild, suits, names, TARGET } from './game.js'
import { ROUNDS, startPractice } from './bots.js'
import { useTable } from './useTable.js'
import './table.css'

export const meta = {key:'crazy-eights',label:'Crazy Eights'}
const help = learned => [
  {heading:'Goal',body:'Empty your hand first to win a round. The winner of the round scores the cards left in everyone else’s hands: 50 for an eight, 10 for a jack, queen or king, 1 for an ace, and the number on any other card. First to '+TARGET+' wins the game.'},
  {heading:'How to play',body:'Everyone starts with five cards. Play goes clockwise, and a different seat starts each round. On your turn, either play one card or draw one. A card must match the suit or the rank of the top card. An eight goes on anything, and you name the suit that must follow.'},
  {heading:'Drawing',body:'You may draw even if you could play. Drawing ends your turn, so a drawn card waits until your next one. When the deck runs out, the discards are shuffled into a new one. If there is nothing left to draw you may pass, and four passes in a row end the round with no score.'},
  {heading:'Play together',body:'Host and share the code. Anyone with it can take a bot seat, including its current cards. The host runs the deck and must keep the table open. Disconnected guests become bots.'},
  {heading:'What the bots learn',body:'Bots start knowing only the rules, then play '+ROUNDS.toLocaleString()+' practice rounds against each other on your computer. Choices that led to a win gain weight, such as saving eights and keeping cards of the same suit. '+(learned ? 'Against three beginners, a bot won '+percent(learned.before)+' of rounds before practice and '+percent(learned.after)+' after (25% is even). ' : 'They are practising now. ')+'They never see your cards, only how many you have.'},
]
const percent = x => Math.round(x*100)+'%'
const label = c => rank(c)+' of '+names[suits.indexOf(suit(c))]
function pipLayout(n) {
  if (n < 4) return n === 2 ? [[50,0],[50,100]] : [[50,0],[50,50],[50,100]]
  const rows = n < 6 ? [0,100] : n < 9 ? [0,50,100] : [0,33,67,100]
  const points = rows.flatMap(y => [[0,y],[100,y]])
  if (n === 7 || n === 8) points.push([50,25])
  if (n === 8) points.push([50,75])
  if (n === 10) points.push([50,17],[50,83])
  if (n === 5 || n === 9) points.push([50,50])
  return points
}
function Face({card}) {
  const r = rank(card), s = suit(card)
  const corner = <span>{r}<br/>{s}</span>
  const n = Number(r)
  return <span aria-hidden="true" className={'ce-face '+('♥♦'.includes(s) ? 'ce-red' : '')}>
    {corner}
    {n ? <span className="ce-pips">{pipLayout(n).map(([x,y],i) =>
      <i key={i} style={{left:x+'%',top:y+'%'}}>{s}</i>)}</span>
      : <b>{({K:'♚',Q:'♛',J:'♞'})[r] || s}</b>}
    {corner}
  </span>
}
function Seat({player,count,score,current}) {
  return <div className={'ce-seat '+(current ? 'ce-current':'')}>
    <div aria-hidden="true">{Array.from({length:Math.min(8,count)},(_,i) => <i className="ce-back" key={i}/>)}</div>
    <strong>{player.name}</strong>
    <small>{player.bot ? 'BOT' : 'LIVE'} · {count} {count===1?'card':'cards'} · {score} pts</small>
  </div>
}

export default function CrazyEights({onClose,onBack}) {
  const chat = useChat()
  const {state:g,mode,status,code,open,play,leave,again} = useTable(chat?.username || 'Host')
  const [input,setInput] = useState('')
  const [choice,setChoice] = useState(null)
  const [copied,setCopied] = useState(false)
  const [note,setNote] = useState(null)
  const [learned,setLearned] = useState(null)
  const hand = useRef(null)
  const refocus = useRef(null)
  const finished = g.winner !== null
  const mine = g.turn === g.seat && !finished && !status
  const picking = mine && choice?.step === g.step && g.hand.includes(choice.card)
  const who = i => i===g.seat ? 'You' : g.players[i].name
  const rival = offset => {
    const i = (g.seat+offset)%4
    return <Seat player={g.players[i]} count={g.counts[i]} score={g.scores[i]} current={!finished && i===g.turn}/>
  }
  const active = names[suits.indexOf(g.active)]
  const cards = sorted(g.hand)
  const gameOver = Math.max(...g.scores) >= TARGET
  const end = g.winner===-1 ? 'Nobody can play. No score this round.' : finished
    && who(g.winner)+(g.winner===g.seat ? ' win' : ' wins')+(gameOver ? ' the game!' : ' the round')+' · +'+g.won+' points'
  const lastSeat = (g.turn+3)%4
  const from = (lastSeat-g.seat+4)%4

  useEffect(() => {
    let open = true
    startPractice().then(result => { if (open) setLearned(result) })
    return () => { open = false }
  },[])
  // A played card leaves the page and takes the keyboard focus with it, so hand
  // the focus to the card that is now in its place.
  useEffect(() => {
    if (refocus.current === null || picking) return
    if (document.activeElement !== document.body) { refocus.current = null; return }
    const left = hand.current?.children
    if (!left?.length) return
    left[Math.min(refocus.current,left.length-1)].focus()
    refocus.current = null
  },[g.step,picking])

  function playCard(c,i) {
    if (finished) return
    if (!mine) return setNote({step:g.step,text:'Wait for your turn.'})
    if (!matches(g,c)) return setNote({step:g.step,text:'You can’t play the '+label(c)+' here. Match the suit or rank, or play an eight.'})
    setNote(null)
    refocus.current = i
    if (wild(c)) setChoice({card:c,step:g.step})
    else play(c)
  }
  return <section className="ce">
    <header>
      {(onClose || onBack) && <button onClick={onClose || onBack}>← Back</button>}
      <h1>Crazy Eights</h1>
      {mode==='solo' ? <>
        <button onClick={() => {setCopied(false);open()}}>Host table</button>
        <form onSubmit={e => {e.preventDefault();setChoice(null);open(input)}}>
          <input aria-label="Table code" placeholder="Table code" required pattern="[0-9a-f]{16}" title="Enter the host’s 16-character code"
            value={input} onChange={e => setInput(e.target.value.trim().toLowerCase())}/>
          <button>Join</button>
        </form>
      </> : <>
        <code>{code}</code>
        {mode==='host' && <button onClick={async () => {
          try { await navigator.clipboard.writeText(code); setCopied(true) } catch { setCopied(false) }
        }}>{copied?'Copied':'Copy code'}</button>}
        <button onClick={() => {setChoice(null);leave()}}>{mode==='host'?'Close table':'Leave'}</button>
      </>}
    </header>
    <GameHelp title="Crazy Eights" sections={help(learned)}/>
    <div className="ce-felt">
      {status ? <p role="status">{status}</p> : <>
        {rival(2)}
        <div className="ce-row">
          {rival(1)}
          <div className="ce-center">
            <button className="ce-deck" disabled={!mine || picking} onClick={() => {setNote(null);play(null)}}>
              <span className="ce-back">♠</span>
              {g.last==='drew a card' && <i key={g.step} aria-hidden="true" className={'ce-back ce-drawn ce-seat-'+from}/>}{g.left ? 'Draw · '+g.left : 'Pass'}
            </button>
            <div>
              <div key={g.top} className={g.last.startsWith('played') ? 'ce-played ce-seat-'+from : ''}><Face card={g.top}/></div>
              <span className="ce-active">{g.active} {active}</span>
            </div>
          </div>
          {rival(3)}
        </div>
        <div className="ce-message" role="status">
          {finished ? <>{end} {mode==='guest' ? ' · Waiting for the host' : <button onClick={() => {refocus.current = 0;again()}}>{gameOver ? 'New game' : 'Next round'}</button>}</>
          : picking ? <>Choose a suit {suits.map((s,i) => <button key={s} autoFocus={i===0} aria-label={names[i]} className={'ce-suit '+('♥♦'.includes(s) ? 'ce-red' : '')} onClick={() => {
            play(choice.card,s);setChoice(null)
          }}>{s}</button>)} <button onClick={() => setChoice(null)}>Cancel</button></>
          : note?.step===g.step ? note.text : mine ? 'Your turn' : who(g.turn)+'’s turn'}
        </div>
        <small>{g.last==='New deal' ? '' : who(lastSeat)+' '}{g.last} · Your hand ({g.hand.length}) · Your score {g.scores[g.seat]}</small>
        <div className="ce-hand" ref={hand} style={{'--gaps':Math.max(1,cards.length-1)}}>
          {cards.map((c,i) => <button key={c} aria-label={label(c)} className={picking && choice.card===c ? 'ce-chosen' : ''}
            disabled={picking} onClick={() => playCard(c,i)}><Face card={c}/></button>)}
        </div>
      </>}
    </div>
  </section>
}
