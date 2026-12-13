import { NavLink } from 'react-router-dom';
import Brand from './Brand';
import { CalendarDays, LogOut, Settings2, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }) =>
  `flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors ${
    isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-off-soft hover:text-ink'
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const links = [
    { to: '/', label: 'Events', icon: CalendarDays },
    { to: '/bookings', label: 'My Bookings', icon: Ticket },
    ...(user.role === 'admin' ? [{ to: '/admin', label: 'Admin', icon: Settings2 }] : []),
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 px-4 sm:px-6">
        <div className="flex h-16 items-center">
          <Brand />
        </div>
        <nav aria-label="Main" className="order-3 flex w-full gap-1 pb-3 sm:order-none sm:w-auto sm:flex-1 sm:pb-0">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end className={linkClass}>
              <Icon size={16} strokeWidth={1.5} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <span className="hidden max-w-[12rem] truncate text-sm text-muted md:inline">{user.name}</span>
          <button type="button" onClick={logout} className="btn-secondary h-9 px-3">
            <LogOut size={16} strokeWidth={1.5} />
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
