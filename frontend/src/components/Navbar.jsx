import { Link, NavLink } from 'react-router'
import { useAuth } from '../context/useAuth'
import Button from './Button'

const Navbar = () => {
  const { user, logout } = useAuth()
  const linkClass = ({ isActive }) => (
    `border-2 border-black px-3 py-2 text-xs font-black uppercase transition ${isActive ? 'bg-[#ffdd2d] text-black shadow-[4px_4px_0_#000]' : 'bg-[#18151f] text-[#fff7df] hover:bg-[#2a2534]'}`
  )
  const copyId = async () => {
    if (user?.userId) await navigator.clipboard.writeText(user.userId)
  }

  return (
    <header className="sticky top-0 z-20 border-b-4 border-black bg-[#0c0b10]">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
        <Link to="/" className="border-2 border-black bg-[#ff4f64] px-3 py-2 text-lg font-black uppercase tracking-wide text-black shadow-[5px_5px_0_#000]">
          Poker Haus
        </Link>
        {user && (
          <div className="flex flex-wrap items-center gap-2">
            <NavLink className={linkClass} to="/">Games</NavLink>
            <NavLink className={linkClass} to="/poker">Poker</NavLink>
            <button
              type="button"
              onClick={copyId}
              className="border-2 border-black bg-[#43dfff] px-3 py-2 text-xs font-black uppercase text-black shadow-[4px_4px_0_#000] transition hover:-translate-y-0.5"
            >
              Copy ID: {user.userId}
            </button>
            <Button type="button" variant="secondary" onClick={logout}>Logout</Button>
          </div>
        )}
      </nav>
    </header>
  )
}

export default Navbar
