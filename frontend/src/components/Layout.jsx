import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  ArrowLeftRight,
  PieChart,
  BarChart2,
  Repeat,
  Lightbulb,
  CreditCard,
  Settings,
  Shield,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useCurrency } from '../context/CurrencyContext';
import { CURRENCY_META } from '../utils/format';

const NAV_LINKS = [
  { to: '/dashboard', label: 'Overview', icon: Home },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/budgets', label: 'Budgets', icon: PieChart },
  { to: '/analytics', label: 'Reports', icon: BarChart2 },
  { to: '/recurring', label: 'Recurring', icon: Repeat },
  { to: '/insights', label: 'Insights', icon: Lightbulb },
  { to: '/billing', label: 'Billing', icon: CreditCard },
  { to: '/profile', label: 'Settings', icon: Settings },
];

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { currency, changeCurrency } = useCurrency();
  const navigate = useNavigate();
  const location = useLocation();

  const links =
    user?.role === 'ADMIN'
      ? [...NAV_LINKS, { to: '/admin', label: 'Admin', icon: Shield }]
      : NAV_LINKS;

  const currentNav = links.find((l) => location.pathname.startsWith(l.to));
  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full p-3.5 gap-6">
      <div className="flex items-center justify-between px-2 pt-1">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 flex items-center justify-center font-bold text-xs">
            E
          </div>
          <span className="font-semibold text-sm tracking-tight">Expense Tracker</span>
        </div>
        <button
          className="lg:hidden p-1 rounded-md hover:bg-zinc-100 dark:hover:bg-[#1f232b]"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm transition ${
                isActive
                  ? 'bg-zinc-100 dark:bg-[#1f232b] text-zinc-900 dark:text-white font-medium'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-[#1f232b]/70 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0 opacity-80" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="pt-3 border-t border-zinc-200 dark:border-[#282d37] flex items-center gap-2.5 px-1">
        {user?.avatarUrl ? (
          <img src={user.avatarUrl} alt={user.name} className="w-8 h-8 rounded-full object-cover" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-[#282d37] text-zinc-700 dark:text-zinc-200 flex items-center justify-center text-xs font-semibold shrink-0">
            {initials}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="text-xs font-medium truncate">{user?.name}</div>
          <div className="text-xs muted truncate">{user?.email}</div>
        </div>
        <button
          onClick={handleLogout}
          title="Sign out"
          aria-label="Sign out"
          className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-[#1f232b] transition"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f8f9fa] dark:bg-[#0f1115] text-zinc-900 dark:text-zinc-100">
      <aside className="hidden lg:flex w-60 shrink-0 border-r border-zinc-200 dark:border-[#282d37] bg-white dark:bg-[#13151a] sticky top-0 h-screen flex-col">
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-50 w-60 max-w-[80vw] bg-white dark:bg-[#13151a] h-full border-r border-zinc-200 dark:border-[#282d37]">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 border-b border-zinc-200 dark:border-[#282d37] bg-white dark:bg-[#13151a] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              className="lg:hidden p-1.5 rounded-md border border-zinc-200 dark:border-[#282d37]"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h2 className="text-sm font-semibold truncate">{currentNav?.label || 'Overview'}</h2>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={currency}
              onChange={(e) => changeCurrency(e.target.value)}
              aria-label="Display currency"
              className="h-8 px-2 rounded-md border border-zinc-200 dark:border-[#282d37] bg-white dark:bg-[#17191e] text-xs font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
            >
              {Object.entries(CURRENCY_META).map(([code, meta]) => (
                <option key={code} value={code}>
                  {code} ({meta.symbol})
                </option>
              ))}
            </select>

            <button
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="h-8 w-8 flex items-center justify-center rounded-md border border-zinc-200 dark:border-[#282d37] bg-white dark:bg-[#17191e] hover:bg-zinc-50 dark:hover:bg-[#1f232b] transition"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-zinc-300" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-zinc-600" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
