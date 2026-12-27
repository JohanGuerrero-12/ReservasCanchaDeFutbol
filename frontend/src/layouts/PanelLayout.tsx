import { ReactNode, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { JuventusLogo } from '../components/JuventusLogo';
import { BRAND_NAME } from '../utils/brand';

export interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}

export function PanelLayout({
  title,
  items,
  children,
}: {
  title: string;
  items: NavItem[];
  children: ReactNode;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#F3F3F3] text-[#171717] flex flex-col md:flex-row">
      {/* Header móvil */}
      <header className="md:hidden bg-black text-white px-4 py-3 flex items-center justify-between sticky top-0 z-30 border-b border-neutral-800">
        <Link to="/" className="flex items-center gap-2.5 font-bold text-sm">
          <JuventusLogo variant="light" className="w-8 h-8" />
          <span className="truncate">{BRAND_NAME}</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg hover:bg-neutral-800"
          aria-label="Menú"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileOpen ? 'block' : 'hidden'
        } md:flex md:w-68 md:flex-col md:fixed md:inset-y-0 bg-black text-white z-20 border-r border-neutral-800`}
      >
        <div className="hidden md:flex items-center gap-3 px-5 py-5 border-b border-neutral-800">
          <JuventusLogo variant="light" className="w-9 h-9 shrink-0" />
          <div className="min-w-0">
            <Link to="/" className="font-extrabold text-xs tracking-wide uppercase block leading-tight text-white">
              {BRAND_NAME}
            </Link>
            <span className="text-[11px] text-neutral-400">{title}</span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  isActive
                    ? 'bg-white text-black shadow-sm'
                    : 'text-neutral-300 hover:bg-[#171717] hover:text-white'
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-neutral-800 space-y-3">
          <div className="text-xs">
            <p className="font-bold text-white truncate">{user?.nombreCompleto}</p>
            <p className="text-neutral-400 truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-neutral-700 hover:bg-white hover:text-black text-sm font-semibold transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Contenido principal */}
      <main className="flex-1 md:pl-68">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
