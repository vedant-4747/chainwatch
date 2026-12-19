import { Link, Route, Routes } from 'react-router-dom'

function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">
          Ethereum wallet monitoring
        </p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
          ChainWatch
        </h1>
        <p className="mt-4 max-w-xl text-lg text-slate-300">
          A clear view of wallet activity and unusual transactions.
        </p>
        <Link
          className="mt-8 inline-flex rounded-lg bg-cyan-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300"
          to="/dashboard"
        >
          Open dashboard
        </Link>
      </div>
    </main>
  )
}

function DashboardPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">
          Dashboard
        </p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight">Coming soon</h1>
        <p className="mt-4 text-slate-300">
          Wallet monitoring will be available here.
        </p>
        <Link className="mt-6 inline-block text-cyan-400 hover:text-cyan-300" to="/">
          Back to home
        </Link>
      </div>
    </main>
  )
}

function App() {
  return (
    <Routes>
      <Route element={<HomePage />} path="/" />
      <Route element={<DashboardPage />} path="/dashboard" />
      <Route element={<HomePage />} path="*" />
    </Routes>
  )
}

export default App
