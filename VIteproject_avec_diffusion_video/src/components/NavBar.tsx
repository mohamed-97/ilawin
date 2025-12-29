import { Link, NavLink } from "react-router-dom";

export default function NavBar() {
  return (
    <header className="fixed top-0 inset-x-0 z-40">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mt-4 flex items-center justify-between rounded-3xl bg-white/10 backdrop-blur-xl border border-white/15 px-4 py-3 shadow-soft">
          <Link to="/" className="text-white font-semibold tracking-wide">iLawinn</Link>
          <nav className="flex items-center gap-6">
            <NavLink to="/" className={({isActive}) => `text-white/80 hover:text-white ${isActive ? 'font-semibold' : ''}`}>Connexion</NavLink>
            <NavLink to="/signup" className={({isActive}) => `text-white/80 hover:text-white ${isActive ? 'font-semibold' : ''}`}>Inscription</NavLink>
          </nav>
        </div>
      </div>
    </header>
  );
}