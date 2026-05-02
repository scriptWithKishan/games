import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import Button from '../components/Button'
import Card from '../components/Card'
import PlayingCard from '../components/PlayingCard'
import { useAuth } from '../context/useAuth'
import { request } from '../services/api'

const ChatPanel = ({ messageText, room, sendMessage, setMessageText }) => (
  <Card className="flex h-full min-h-96 flex-col bg-[#fff7df] text-black">
    <div className="mb-4 flex items-center justify-between border-b-2 border-black pb-3">
      <div>
        <p className="text-xs font-black uppercase text-stone-600">Room chat</p>
        <h2 className="text-2xl font-black">Table talk</h2>
      </div>
      <span className="border-2 border-black bg-[#43dfff] px-2 py-1 text-xs font-black shadow-[3px_3px_0_#000]">{room.messages?.length || 0}</span>
    </div>
    <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
      {(room.messages || []).map((message) => (
        <div key={message._id || `${message.username}-${message.createdAt}`} className="border-2 border-black bg-white p-3 shadow-[3px_3px_0_#000]">
          <p className="text-xs font-black uppercase text-[#ff4f64]">{message.username}</p>
          <p className="mt-1 text-sm font-bold">{message.text}</p>
        </div>
      ))}
      {!(room.messages || []).length && <p className="text-sm font-bold text-stone-600">No messages yet. Start the table talk.</p>}
    </div>
    <form className="mt-4 flex gap-2" onSubmit={sendMessage}>
      <input
        className="min-w-0 flex-1 border-2 border-black bg-white px-3 py-2 font-bold outline-none"
        placeholder="Message"
        value={messageText}
        onChange={(event) => setMessageText(event.target.value)}
      />
      <Button>Send</Button>
    </form>
  </Card>
)

const BET_CHIPS = [
  { value: 500, className: 'poker-chip--red' },
  { value: 1000, className: 'poker-chip--blue' },
  { value: 2000, className: 'poker-chip--gold' },
]

const Toast = ({ message, onClose }) => (
  <div className="fixed right-4 top-20 z-50 w-[min(24rem,calc(100vw-2rem))] animate-[toastIn_0.18s_ease-out] border-4 border-black bg-[#ff4f64] p-4 text-black shadow-[8px_8px_0_#000]" role="alert">
    <div className="flex items-start justify-between gap-4">
      <p className="text-sm font-black">{message}</p>
      <button className="border-2 border-black bg-[#fff7df] px-2 py-1 text-xs font-black shadow-[2px_2px_0_#000]" type="button" onClick={onClose}>Close</button>
    </div>
  </div>
)

const RoomPage = () => {
  const { id } = useParams()
  const { user } = useAuth()
  const [room, setRoom] = useState(null)
  const [error, setError] = useState('')
  const [inviteId, setInviteId] = useState('')
  const [messageText, setMessageText] = useState('')
  const [raiseAmount, setRaiseAmount] = useState(0)
  const [showFriends, setShowFriends] = useState(false)
  const [showChat, setShowChat] = useState(false)

  const loadRoom = useCallback(() => {
    request(`/rooms/${id}`).then(setRoom).catch((err) => setError(err.message))
  }, [id])

  useEffect(() => {
    loadRoom()
    const timer = setInterval(loadRoom, 3500)
    return () => clearInterval(timer)
  }, [loadRoom])

  useEffect(() => {
    if (!error) return undefined
    const timer = setTimeout(() => setError(''), 3500)
    return () => clearTimeout(timer)
  }, [error])

  const me = useMemo(() => room?.players.find((player) => player.user === user.id), [room, user])
  const isAdmin = room?.admin === user.id
  const currentPlayer = room?.players[room.currentTurnIndex]
  const isMyTurn = currentPlayer?.user === user.id && room?.phase === 'playing'
  const raiseMax = Math.max(me?.chips || 500, 1)
  const callAmount = Math.max((room?.currentBet || 0) - (me?.currentBet || 0), 0)
  const minRaise = Math.min(room?.minRaise || room?.bigBlind || 50, raiseMax)
  const selectedBet = Math.min(raiseAmount, raiseMax)
  const minimumChipAction = Math.min(room?.currentBet ? minRaise : room?.smallBlind || 500, raiseMax)
  const isSeated = Boolean(me)

  const updateRoom = async (path, body = {}) => {
    setError('')
    try {
      const data = await request(path, { method: 'POST', body: JSON.stringify(body) })
      setRoom(data)
      return data
    } catch (err) {
      setError(err.message)
      return null
    }
  }

  const invite = async (event) => {
    event?.preventDefault()
    if (!inviteId) return
    await updateRoom(`/rooms/${id}/invite`, { userId: inviteId })
    setInviteId('')
  }

  const inviteFriend = async (friendUserId) => {
    await updateRoom(`/rooms/${id}/invite`, { userId: friendUserId })
  }

  const sendMessage = async (event) => {
    event.preventDefault()
    if (!messageText.trim()) return
    await updateRoom(`/rooms/${id}/messages`, { text: messageText })
    setMessageText('')
  }

  const addBetChip = (chipValue) => {
    if (!isMyTurn || !me?.chips) return
    setRaiseAmount((currentAmount) => Math.min(currentAmount + chipValue, raiseMax))
  }

  const clearBetChips = () => {
    setRaiseAmount(0)
  }

  const submitChipBet = async () => {
    if (!selectedBet) return
    const updatedRoom = await updateRoom(`/rooms/${id}/action`, { action: 'raise', amount: selectedBet })
    if (updatedRoom) setRaiseAmount(0)
  }

  if (!room) return <main className="grid min-h-screen place-items-center text-[#fff7df]">Loading room...</main>

  return (
    <main className="mx-auto max-w-7xl px-4 py-6">
      <section className="mb-5 border-4 border-black bg-[#18151f] p-5 shadow-[10px_10px_0_#000]">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="inline-block border-2 border-black bg-[#ffdd2d] px-3 py-1 text-xs font-black uppercase text-black shadow-[4px_4px_0_#000]">{room.phase}</p>
            <h1 className="mt-4 text-4xl font-black leading-none text-[#fff7df] md:text-6xl">{room.name}</h1>
            <p className="mt-2 text-sm font-bold text-[#d8cfb7]">
              Street: {(room.street || room.phase).toUpperCase()} · Dealer button rotates each hand · {room.lastAction}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {!isSeated && <Button variant="cyan" onClick={() => updateRoom(`/rooms/${id}/join`)}>Join room</Button>}
            <Button variant="secondary" onClick={() => setShowFriends(true)}>Add friends</Button>
            <Button className="lg:hidden" variant="cyan" onClick={() => setShowChat(true)}>Chat</Button>
            {isAdmin && <Button onClick={() => updateRoom(`/rooms/${id}/start`)}>Start next hand</Button>}
          </div>
        </div>
      </section>
      {error && <Toast message={error} onClose={() => setError('')} />}

      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <aside className="hidden lg:block">
          <ChatPanel messageText={messageText} room={room} sendMessage={sendMessage} setMessageText={setMessageText} />
        </aside>

        <section className="border-4 border-black bg-[#0f3b2e] p-4 text-[#fff7df] shadow-[10px_10px_0_#000]">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="border-2 border-black bg-[#bbff2c] px-4 py-3 text-black shadow-[5px_5px_0_#000]">
              <p className="text-xs font-black uppercase">Pot</p>
              <p className="text-4xl font-black">{room.pot}</p>
            </div>
            <div className="grid gap-2 text-black sm:grid-cols-3">
              <div className="border-2 border-black bg-[#43dfff] px-3 py-2 shadow-[4px_4px_0_#000]">
                <p className="text-xs font-black uppercase">Blinds</p>
                <p className="text-sm font-black">{room.smallBlind}/{room.bigBlind}</p>
              </div>
              <div className="border-2 border-black bg-[#fff7df] px-3 py-2 shadow-[4px_4px_0_#000]">
                <p className="text-xs font-black uppercase">To call</p>
                <p className="text-sm font-black">{callAmount}</p>
              </div>
              <div className="border-2 border-black bg-[#ffdd2d] px-3 py-2 shadow-[4px_4px_0_#000]">
                <p className="text-xs font-black uppercase">Min raise</p>
                <p className="text-sm font-black">{room.minRaise || room.bigBlind}</p>
              </div>
            </div>
            {room.winner && <p className="border-2 border-black bg-[#ffdd2d] px-3 py-2 text-sm font-black text-black shadow-[4px_4px_0_#000]">{room.winner}</p>}
          </div>

          <div className="mb-6 flex min-h-28 flex-wrap justify-center gap-3 border-4 border-black bg-[#0c0b10] p-4 shadow-[inset_0_0_0_2px_#fff7df]">
            {room.communityCards.map((card) => <PlayingCard key={card} card={card} />)}
            {!room.communityCards.length && <p className="self-center text-sm font-black uppercase text-[#bbff2c]">Community cards appear when the hand starts.</p>}
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {room.players.map((player, index) => {
              const activeTurn = index === room.currentTurnIndex && room.phase === 'playing'
              return (
                <div key={player.userId} className={`border-4 border-black p-4 transition duration-200 ${activeTurn ? 'scale-[1.02] bg-[#ffdd2d] text-black shadow-[8px_8px_0_#000]' : 'bg-[#18151f] text-[#fff7df] shadow-[5px_5px_0_#000]'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-black">{player.username}</h2>
                      <p className="text-xs font-black uppercase opacity-80">{player.userId}</p>
                    </div>
                    <div className="flex flex-wrap justify-end gap-1">
                      {index === room.dealerIndex && <span className="border-2 border-black bg-[#fff7df] px-2 py-1 text-xs font-black text-black shadow-[3px_3px_0_#000]">D</span>}
                      {index === room.smallBlindIndex && <span className="border-2 border-black bg-[#43dfff] px-2 py-1 text-xs font-black text-black shadow-[3px_3px_0_#000]">SB</span>}
                      {index === room.bigBlindIndex && <span className="border-2 border-black bg-[#bbff2c] px-2 py-1 text-xs font-black text-black shadow-[3px_3px_0_#000]">BB</span>}
                      {activeTurn && <span className="border-2 border-black bg-[#ff4f64] px-2 py-1 text-xs font-black text-black shadow-[3px_3px_0_#000]">TURN</span>}
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    {player.hand.map((card, cardIndex) => <PlayingCard key={`${card}-${cardIndex}`} card={card} />)}
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-sm font-black">
                    <span className="border-2 border-black bg-[#fff7df] px-2 py-1 text-black">Chips: {player.chips}</span>
                    <span className="border-2 border-black bg-[#43dfff] px-2 py-1 text-black">Bet: {player.currentBet}</span>
                    <span className="border-2 border-black bg-[#ffdd2d] px-2 py-1 text-black">Hand: {player.totalBet || 0}</span>
                    {player.lastHandRank && <span className="border-2 border-black bg-[#bbff2c] px-2 py-1 text-black">{player.lastHandRank}</span>}
                    {player.folded && <span className="border-2 border-black bg-[#ff4f64] px-2 py-1 text-black">Folded</span>}
                    {player.isAllIn && <span className="border-2 border-black bg-[#bbff2c] px-2 py-1 text-black">All in</span>}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      <Card className="mt-5 bg-[#fff7df] text-black">
        <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
          <div>
            <h2 className="text-2xl font-black">Your action</h2>
            <p className="mt-1 text-sm font-bold text-stone-700">{isMyTurn ? 'It is your turn. Choose how to play this hand.' : `Waiting for ${currentPlayer?.username || 'the table'}.`}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {callAmount === 0 ? (
                <Button disabled={!isMyTurn} variant="secondary" onClick={() => updateRoom(`/rooms/${id}/action`, { action: 'check' })}>Check</Button>
              ) : (
                <Button disabled={!isMyTurn} onClick={() => updateRoom(`/rooms/${id}/action`, { action: 'call' })}>Call {callAmount}</Button>
              )}
              <Button disabled={!isMyTurn} variant="danger" onClick={() => updateRoom(`/rooms/${id}/action`, { action: 'fold' })}>Fold</Button>
              <Button disabled={!isMyTurn || !me?.chips} variant="dark" onClick={() => updateRoom(`/rooms/${id}/action`, { action: 'all-in' })}>All in</Button>
            </div>
          </div>
          <div>
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-sm font-black uppercase">{room.currentBet ? 'Raise amount' : 'Bet amount'}</p>
                <p className="mt-1 text-xs font-bold text-stone-700">Stack available: {me?.chips || 0}</p>
              </div>
              <span className="border-2 border-black bg-[#43dfff] px-3 py-1 text-sm font-black shadow-[3px_3px_0_#000]">{selectedBet}</span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {BET_CHIPS.map((chip) => (
                <button
                  key={chip.value}
                  className={`poker-chip ${chip.className}`}
                  disabled={!isMyTurn || !me?.chips}
                  type="button"
                  onClick={() => addBetChip(chip.value)}
                >
                  <span>{chip.value}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button disabled={!isMyTurn || selectedBet < minimumChipAction} onClick={submitChipBet}>Submit</Button>
              <Button disabled={!selectedBet} variant="secondary" onClick={clearBetChips}>Clear</Button>
              <span className="self-center text-xs font-black uppercase text-stone-600">Minimum {minimumChipAction}</span>
            </div>
          </div>
        </div>
      </Card>

      {(room.pots || []).length > 0 && (
        <Card className="mt-5 bg-[#18151f]">
          <h2 className="text-2xl font-black text-[#fff7df]">Pot results</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {room.pots.map((pot, index) => (
              <div key={`${pot.amount}-${index}`} className="border-2 border-black bg-[#fff7df] p-3 text-black shadow-[4px_4px_0_#000]">
                <p className="text-sm font-black uppercase">{index === 0 ? 'Main pot' : `Side pot ${index}`}: {pot.amount}</p>
                <p className="mt-1 text-xs font-bold">Eligible: {pot.eligibleUserIds?.join(', ') || 'none'}</p>
                <p className="mt-1 text-xs font-bold">Winners: {pot.winners?.join(', ') || 'pending'}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {showFriends && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/70 px-4">
          <Card className="w-full max-w-lg animate-[popIn_0.2s_ease-out] bg-[#fff7df] text-black">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-2xl font-black">Add friends to game</h2>
              <button className="border-2 border-black bg-[#ff4f64] px-3 py-1 text-sm font-black shadow-[3px_3px_0_#000]" type="button" onClick={() => setShowFriends(false)}>Close</button>
            </div>
            <form className="flex gap-2" onSubmit={invite}>
              <input className="min-w-0 flex-1 border-2 border-black bg-white px-3 py-2 font-bold outline-none" placeholder="User ID" value={inviteId} onChange={(event) => setInviteId(event.target.value)} />
              <Button disabled={!isAdmin}>Invite</Button>
            </form>
            <div className="mt-4 grid gap-2">
              {(user.friends || []).map((friend) => (
                <button key={friend.userId} type="button" onClick={() => inviteFriend(friend.userId)} disabled={!isAdmin} className="border-2 border-black bg-[#43dfff] px-3 py-3 text-left text-sm font-black text-black shadow-[3px_3px_0_#000] disabled:opacity-50">
                  {friend.username} · {friend.userId}
                </button>
              ))}
              {!(user.friends || []).length && <p className="text-sm font-bold text-stone-700">Add friends from the poker lobby first, or invite by ID above.</p>}
            </div>
            <p className="mt-4 text-sm font-black text-stone-700">Invited: {room.invitedUserIds.length ? room.invitedUserIds.join(', ') : 'none'}</p>
          </Card>
        </div>
      )}

      {showChat && (
        <div className="fixed inset-0 z-30 bg-black/70 p-4 lg:hidden">
          <div className="mx-auto flex h-full max-w-md flex-col">
            <button className="mb-3 self-end border-2 border-black bg-[#ff4f64] px-3 py-2 text-sm font-black text-black shadow-[3px_3px_0_#000]" type="button" onClick={() => setShowChat(false)}>Close chat</button>
            <ChatPanel messageText={messageText} room={room} sendMessage={sendMessage} setMessageText={setMessageText} />
          </div>
        </div>
      )}
    </main>
  )
}

export default RoomPage
