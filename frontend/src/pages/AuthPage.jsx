import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import Button from '../components/Button'
import Card from '../components/Card'
import { useAuth } from '../context/useAuth'

const AuthPage = () => {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { user, login } = useAuth()
  const navigate = useNavigate()

  if (user) return <Navigate to="/" replace />

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')

    try {
      await login(mode, form)
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#0c0b10] px-4 py-10">
      <Card className="w-full max-w-md animate-[fadeIn_0.35s_ease-out] bg-[#fff7df] text-black">
        <div className="mb-6">
          <p className="inline-block border-2 border-black bg-[#bbff2c] px-3 py-1 text-xs font-black uppercase shadow-[3px_3px_0_#000]">Cards game hub</p>
          <h1 className="mt-4 text-4xl font-black leading-none">Play poker with friends</h1>
          <p className="mt-3 text-sm font-bold text-stone-700">Create your account, share your unique ID, and meet at the table.</p>
        </div>
        <div className="mb-5 grid grid-cols-2 border-2 border-black bg-white p-1">
          {['login', 'register'].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setMode(item)}
              className={`px-3 py-2 text-sm font-black uppercase transition ${mode === item ? 'bg-[#ffdd2d] text-black shadow-[3px_3px_0_#000]' : 'text-black'}`}
            >
              {item}
            </button>
          ))}
        </div>
        <form className="space-y-4" onSubmit={submit}>
          <label className="block text-sm font-bold text-stone-700">
            Username
            <input
              className="mt-2 w-full border-2 border-black px-3 py-3 font-bold outline-none transition focus:bg-[#bbff2c]"
              value={form.username}
              onChange={(event) => setForm({ ...form, username: event.target.value })}
              required
            />
          </label>
          <label className="block text-sm font-bold text-stone-700">
            Password
            <input
              className="mt-2 w-full border-2 border-black px-3 py-3 font-bold outline-none transition focus:bg-[#bbff2c]"
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              required
            />
          </label>
          {error && <p className="border-2 border-black bg-[#ff4f64] px-3 py-2 text-sm font-black text-black">{error}</p>}
          <Button className="w-full py-3" disabled={busy}>{busy ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create account'}</Button>
        </form>
      </Card>
    </main>
  )
}

export default AuthPage
