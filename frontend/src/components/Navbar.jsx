import { Link, NavLink, useNavigate } from 'react-router-dom';

import { useAuth } from '../context/AuthContext.jsx';

const navLinkClass = ({ isActive }) =>
  `text-[13.5px] transition-colors ${isActive ? 'text-ink' : 'text-ink-dim hover:text-ink'}`;

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-hair bg-[rgba(11,10,8,0.82)] backdrop-blur-md">
      <div className="shell flex h-[74px] items-center gap-6 sm:gap-9">
        <Link to="/" className="flex items-center gap-3 font-serif text-xl font-semibold">
          <span className="grid h-[34px] w-[34px] place-items-center rounded-[9px] border border-accent-line text-base text-accent">
            &#9878;
          </span>
          GlobalAuction
        </Link>

        <nav className="mr-auto hidden gap-6 sm:flex">
          <NavLink to="/" end className={navLinkClass}>
            Auctions
          </NavLink>
          <NavLink to="/sell" className={navLinkClass}>
            Sell
          </NavLink>
        </nav>

        <div className="ml-auto flex items-center gap-3 sm:ml-0">
          {isAuthenticated ? (
            <>
              <Link to="/sell" className="hidden text-[13.5px] text-ink-dim hover:text-ink sm:block">
                Sell an item
              </Link>
              <div className="flex items-center gap-3 rounded-full border border-hair py-1.5 pl-3.5 pr-1.5">
                <span className="max-w-[120px] truncate text-[13px] text-ink">{user?.username}</span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-ghost btn-sm !bg-white/[0.05]"
                >
                  Sign out
                </button>
              </div>
            </>
          ) : (
            <>
              <Link to="/account" className="btn btn-ghost">
                Sign in
              </Link>
              <Link to="/account?tab=register" className="btn btn-solid">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
