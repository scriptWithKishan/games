import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import Card from '../components/Card'
import { request } from '../services/api'
import heroImg from '../assets/hero.png'

const HomePage = () => {
  const [games, setGames] = useState([])

  useEffect(() => {
    request('/games').then(setGames)
  }, [])

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <section className="mb-8 grid overflow-hidden border-4 border-black bg-[#fff7df] text-black shadow-[12px_12px_0_#000] md:grid-cols-[0.85fr_1.15fr]">
        <div className="grid min-h-72 place-items-center border-b-4 border-black bg-[#43dfff] p-8 md:border-b-0 md:border-r-4">
          <img className="max-h-64 w-full object-contain drop-shadow-[8px_8px_0_#000]" src={heroImg} alt="Poker table preview" />
        </div>
        <div className="p-6 md:p-10">
          <p className="inline-block border-2 border-black bg-[#bbff2c] px-3 py-1 text-xs font-black uppercase shadow-[4px_4px_0_#000]">Game lobby</p>
          <h1 className="mt-5 max-w-2xl text-4xl font-black leading-none md:text-6xl">Pick a table. Invite by ID. Play the hand.</h1>
          <p className="mt-5 max-w-xl text-base font-semibold text-stone-800">Your account has a copyable player ID, friend connections, room invites, and shared card-game rooms. Poker is the first live game in the hub.</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {['Fast rooms', 'Friend invites', 'Chip control'].map((item) => (
              <div key={item} className="border-2 border-black bg-[#ffdd2d] px-3 py-3 text-sm font-black shadow-[4px_4px_0_#000]">{item}</div>
            ))}
          </div>
        </div>
      </section>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <p className="text-sm font-black uppercase text-[#43dfff]">Available games</p>
          <h2 className="text-3xl font-black text-[#fff7df]">Choose your game</h2>
        </div>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {games.map((game) => (
          <Link key={game.key} to={`/${game.key}`} className="block">
            <Card className="group bg-[#18151f] transition duration-200 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[12px_12px_0_#000]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="inline-block border-2 border-black bg-[#ffdd2d] px-2 py-1 text-xs font-black uppercase text-black">{game.minPlayers}-{game.maxPlayers} players</p>
                  <h3 className="mt-4 text-3xl font-black text-[#fff7df]">{game.name}</h3>
                  <p className="mt-2 text-sm font-semibold text-[#d8cfb7]">{game.info}</p>
                </div>
                <div className="grid h-20 w-20 rotate-3 place-items-center border-2 border-black bg-[#ff4f64] text-5xl text-black shadow-[6px_6px_0_#000] transition group-hover:rotate-0">♠</div>
              </div>
              <div className="mt-6 flex items-center justify-between border-t-2 border-[#fff7df]/20 pt-4 text-sm font-black uppercase text-[#bbff2c]">
                <span>Enter table lobby</span>
                <span className="text-2xl">→</span>
              </div>
            </Card>
          </Link>
        ))}
        {!games.length && (
          <Card>
            <div>
              <p className="text-sm font-bold text-[#d8cfb7]">Loading games...</p>
            </div>
          </Card>
        )}
      </div>
    </main>
  )
}

export default HomePage
