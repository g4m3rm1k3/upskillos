import { useEffect, useRef, useState } from 'react'
import { deal, move, nextRound, view } from './game.js'
import { choose, practice } from './bots.js'
import { connect } from './room.js'

const bots = ['','Ada','Blaise','Grace']

export function useTable(name) {
  const [initial] = useState(() => deal(Math.floor(Math.random()*4)))
  const game = useRef(initial)
  const people = useRef([name,null,null,null])
  const room = useRef(null)
  const [mode,setMode] = useState('solo')
  const [status,setStatus] = useState('')
  function snapshot(seat) {
    return {...view(game.current,seat),players:people.current.map((n,i) => ({name:n || bots[i],bot:!n}))}
  }
  const [state,setState] = useState(() => snapshot(0))
  function refresh() {
    setState(snapshot(0))
    room.current?.broadcast()
  }
  function advance(seat,m) {
    const next = move(game.current,seat,m)
    if (next === game.current) return
    game.current = next
    refresh()
  }
  function open(invite) {
    if (room.current) return
    setMode(invite ? 'guest' : 'host')
    setStatus(invite ? 'Looking for the host…' : '')
    room.current = connect({invite,name,snapshot,status:setStatus,receive(data) {
      if (invite) return setState(data)
      if (data.move) return advance(data.seat,data.move)
      people.current[data.join || data.leave] = data.name || null
      refresh()
    }})
  }
  function leave() {
    room.current?.close()
    room.current = null
    people.current = [name,null,null,null]
    setMode('solo')
    setStatus('')
    refresh()
  }
  function again() {
    game.current = nextRound(game.current)
    refresh()
  }
  useEffect(() => () => room.current?.close(),[])
  useEffect(() => {
    if (mode === 'guest' || state.winner !== null || !state.players[state.turn].bot) return
    const t = setTimeout(() => {
      if (people.current[state.turn] || game.current.step !== state.step) return
      advance(state.turn,choose(game.current,practice.weights))
    },950)
    return () => clearTimeout(t)
  },[state,mode])
  function play(card,active) {
    const m = {step:state.step,card,active}
    if (mode === 'guest') room.current?.play(m)
    else advance(0,m)
  }
  return {state,mode,status,open,leave,again,play,code:room.current?.code}
}
