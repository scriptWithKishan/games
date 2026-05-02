import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Button from '../components/Button'
import Card from '../components/Card'
import { useAuth } from '../context/useAuth'
import { request } from '../services/api'
import heroImg from '../assets/hero.png'

const PokerPage = () => {
  const [rooms, setRooms] = useState([])
  const [showCreate, setShowCreate] = useState(false)
  const [friendId, setFriendId] = useState('')
  const [message, setMessage] = useState('')
  const [form, setForm] = useState({ name: 'Friday Poker', chip500: 4, chip1000: 3, chip2000: 2, invitedUserIds: '' })
  const { user, setUser } = useAuth()
  const navigate = useNavigate()

  const loadRooms = () => request('/rooms').then(setRooms)

  useEffect(() => {
    loadRooms()
  }, [])

  const addFriend = async (event) => {
    event.preventDefault()
    setMessage('')
    const data = await request('/auth/friends', {
      method: 'POST',
      body: JSON.stringify({ userId: friendId }),
    })
    const profile = await request('/auth/me')
    setUser(profile)
    localStorage.setItem('poker_user', JSON.stringify(profile))
    setFriendId('')
    setMessage(data.message)
  }

  const createRoom = async (event) => {
    event.preventDefault()
    const invitedUserIds = form.invitedUserIds.split(',').map((item) => item.trim()).filter(Boolean)
    const room = await request('/rooms', {
      method: 'POST',
      body: JSON.stringify({
        name: form.name,
        chipSet: {
          chip500: form.chip500,
          chip1000: form.chip1000,
          chip2000: form.chip2000,
        },
        smallBlind: 500,
        bigBlind: 1000,
        invitedUserIds,
      }),
    })
    setShowCreate(false)
    navigate(`/rooms/${room._id}`)
  }

  const deleteRoom = async (event, roomId) => {
    event.preventDefault()
    event.stopPropagation()
    setMessage('')
    try {
      await request(`/rooms/${roomId}`, { method: 'DELETE' })
      setRooms((currentRooms) => currentRooms.filter((room) => room._id !== roomId))
      setMessage('Group deleted')
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <section className="mb-8 grid overflow-hidden border-4 border-black bg-[#18151f] shadow-[12px_12px_0_#000] lg:grid-cols-[1.15fr_0.85fr]">
        <div className="p-6 md:p-10">
          <p className="inline-block border-2 border-black bg-[#ff4f64] px-3 py-1 text-xs font-black uppercase text-black shadow-[4px_4px_0_#000]">Texas table</p>
          <h1 className="mt-5 text-4xl font-black leading-none text-[#fff7df] md:text-6xl">Poker rooms for your crew.</h1>
          <p className="mt-4 max-w-2xl text-base font-semibold text-[#d8cfb7]">Create a table, distribute chips, invite friends by ID, or jump into rooms already waiting for players.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={() => setShowCreate(true)}>Create room</Button>
            <a href="#rooms" className="border-2 border-black bg-[#43dfff] px-4 py-2 text-sm font-black uppercase text-black shadow-[4px_4px_0_#000] transition hover:-translate-y-0.5">Join room</a>
          </div>
        </div>
        <div className="grid min-h-64 place-items-center border-t-4 border-black bg-[#ffdd2d] p-8 lg:border-l-4 lg:border-t-0">
          <img className="max-h-56 object-contain drop-shadow-[8px_8px_0_#000]" src={heroImg} alt="Poker banner" />
        </div>
      </section>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <section id="rooms">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <p className="text-sm font-black uppercase text-[#bbff2c]">Rooms</p>
              <h2 className="text-4xl font-black text-[#fff7df]">Rooms</h2>
            </div>
          </div>
          <div className="grid gap-4">
          {rooms.map((room) => (
            <Link key={room._id} to={`/rooms/${room._id}`} className="block">
              <Card className="group bg-[#fff7df] text-black transition hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[12px_12px_0_#000]">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <span className="border-2 border-black bg-[#bbff2c] px-2 py-1 text-xs font-black uppercase">{room.phase}</span>
                    <span className="border-2 border-black bg-[#43dfff] px-2 py-1 text-xs font-black uppercase">{room.players.length} players</span>
                  </div>
                  <h3 className="mt-3 text-2xl font-black">{room.name}</h3>
                  <p className="mt-1 text-sm font-bold text-stone-700">Pot {room.pot} · {room.lastAction}</p>
                </div>
                <div className="flex items-center gap-3">
                  {room.admin === user.id && (
                    <button
                      className="border-2 border-black bg-[#ff4f64] px-3 py-2 text-xs font-black uppercase text-black shadow-[3px_3px_0_#000] transition hover:-translate-y-0.5"
                      type="button"
                      onClick={(event) => deleteRoom(event, room._id)}
                    >
                      Delete group
                    </button>
                  )}
                  <span className="text-3xl font-black transition group-hover:translate-x-1">→</span>
                </div>
                </div>
              </Card>
            </Link>
          ))}
          {!rooms.length && <Card><p className="text-sm font-bold text-[#d8cfb7]">No rooms yet. Create the first poker table.</p></Card>}
          </div>
        </section>
        <aside>
          <Card className="bg-[#18151f]">
            <h2 className="text-xl font-black text-[#fff7df]">Friends</h2>
            <p className="mt-1 text-sm font-semibold text-[#d8cfb7]">Your ID is <span className="font-black text-[#43dfff]">{user.userId}</span></p>
            <form className="mt-4 flex gap-2" onSubmit={addFriend}>
              <input className="min-w-0 flex-1 border-2 border-black bg-[#fff7df] px-3 py-2 font-bold text-black outline-none" placeholder="Friend user ID" value={friendId} onChange={(event) => setFriendId(event.target.value)} required />
              <Button>Add</Button>
            </form>
            {message && <p className="mt-3 border-2 border-black bg-[#bbff2c] px-3 py-2 text-sm font-black text-black">{message}</p>}
            <div className="mt-4 space-y-2">
              {(user.friends || []).map((friend) => (
                <div key={friend.userId} className="border-2 border-black bg-[#43dfff] px-3 py-2 text-sm font-black text-black shadow-[3px_3px_0_#000]">{friend.username} · {friend.userId}</div>
              ))}
              {!(user.friends || []).length && <p className="text-sm font-semibold text-[#d8cfb7]">Add friends with their player ID.</p>}
            </div>
          </Card>
        </aside>
      </div>
      {showCreate && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/70 px-4">
          <Card className="w-full max-w-lg animate-[popIn_0.2s_ease-out] bg-[#fff7df] text-black">
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-2xl font-black">Create poker room</h2>
              <button className="border-2 border-black bg-[#ff4f64] px-3 py-1 text-sm font-black shadow-[3px_3px_0_#000]" type="button" onClick={() => setShowCreate(false)}>Close</button>
            </div>
            <form className="space-y-3" onSubmit={createRoom}>
              <input className="w-full border-2 border-black bg-white px-3 py-3 font-bold outline-none" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
              <div className="grid grid-cols-3 gap-2">
                {[
                  ['chip500', '500'],
                  ['chip1000', '1000'],
                  ['chip2000', '2000'],
                ].map(([key, label]) => (
                  <label key={key} className="text-xs font-black uppercase text-stone-800">
                    {label} chips
                    <input className="mt-1 w-full border-2 border-black bg-white px-2 py-2 font-bold" min="0" type="number" value={form[key]} onChange={(event) => setForm({ ...form, [key]: Number(event.target.value) })} />
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm font-black uppercase">
                <div className="border-2 border-black bg-[#43dfff] px-3 py-2 shadow-[3px_3px_0_#000]">Small blind 500</div>
                <div className="border-2 border-black bg-[#bbff2c] px-3 py-2 shadow-[3px_3px_0_#000]">Big blind 1000</div>
              </div>
              <input
                className="w-full border-2 border-black bg-white px-3 py-3 font-bold outline-none"
                placeholder="Invite user IDs, comma separated"
                value={form.invitedUserIds}
                onChange={(event) => setForm({ ...form, invitedUserIds: event.target.value })}
              />
              <Button className="w-full">Create room</Button>
            </form>
          </Card>
        </div>
      )}
    </main>
  )
}

export default PokerPage
