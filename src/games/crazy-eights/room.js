import { generateSecretKey, getPublicKey, nip44 } from 'nostr-tools'
import { createPool, RELAYS, publishSignal, subscribeSignals } from '../../context/nostrChat.js'

// A fresh identity per table keeps game traffic separate from chat identities.
// The invitation is a prefix of the dealer's public key.
export function connect({invite,name,receive,status,snapshot}) {
  const sk = generateSecretKey()
  const pk = getPublicKey(sk)
  const code = invite || pk.slice(0,16)
  const room = 'eights-v1-'+code
  const pool = createPool()
  const peers = new Map()
  let host, closed = false, last = Date.now(), revision = 0, seen = -1
  const key = id => nip44.v2.utils.getConversationKey(sk,id)
  function send(to,data) {
    if (closed) return
    const box = nip44.v2.encrypt(JSON.stringify(data),key(to))
    publishSignal(pool,sk,room,{to,box})
  }
  function sync(id) {
    const p = peers.get(id)
    send(id,{state:snapshot(p.seat),revision:++revision})
  }
  function broadcast() { peers.forEach((_,id) => sync(id)) }
  function drop(id) {
    const p = peers.get(id)
    if (!p) return
    peers.delete(id)
    receive({leave:p.seat})
  }
  function hello() {
    if (host) send(host,{type:'ping'})
    else publishSignal(pool,sk,room,{type:'find'})
  }
  const sub = subscribeSignals(pool,room,(id,msg) => {
    if (closed || id === pk) return
    if (!invite && msg.type === 'find') return send(id,{type:'offer'})
    if (msg.to !== pk || typeof msg.box !== 'string') return
    let data
    try { data = JSON.parse(nip44.v2.decrypt(msg.box,key(id))) } catch { return }
    if (!data) return
    if (invite) {
      if (!id.startsWith(invite) || (host && id !== host)) return
      if (data.type === 'offer') {
        host = id
        send(id,{type:'join',name})
      } else if (data.type === 'full') status('Table full. Leave to try another code.')
      else if (data.type === 'gone') status('Table closed. Leave to play solo.')
      else if (data.type === 'retry') send(id,{type:'join',name})
      else if (data.state && data.revision > seen) {
        seen = data.revision
        last = Date.now()
        status('')
        receive(data.state)
      }
      return
    }
    let p = peers.get(id)
    if (data.type === 'leave') return drop(id)
    if (!p && data.type === 'join') {
      const seat = [1,2,3].find(i => !Array.from(peers.values()).some(x => x.seat === i))
      if (!seat) return send(id,{type:'full'})
      p = {seat}
      peers.set(id,p)
      receive({join:seat,name:String(data.name || 'Guest').slice(0,20)})
    }
    if (!p) return send(id,{type:'retry'})
    p.last = Date.now()
    if (data.type === 'play') receive({seat:p.seat,move:data.move})
    sync(id)
  })
  if (invite) hello()
  const timer = setInterval(() => {
    if (invite) {
      if (Date.now()-last > 16000) status('No response. Check the code or leave to play solo.')
      hello()
    } else {
      peers.forEach((p,id) => { if (Date.now()-p.last > 22000) drop(id) })
    }
  },4000)
  return {
    code,broadcast,
    play:move => { if (host) send(host,{type:'play',move}) },
    close() {
      if (host) send(host,{type:'leave'})
      peers.forEach((_,id) => send(id,{type:'gone'}))
      closed = true
      clearInterval(timer)
      sub.close()
      setTimeout(() => pool.close(RELAYS),1000)
    },
  }
}
