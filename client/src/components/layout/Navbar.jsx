import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const navItems = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/transactions', label: 'Tranzacții' },
    { to: '/budgets', label: 'Bugete' },
    { to: '/goals', label: 'Goals' },
    { to: '/recurring', label: 'Recurente' },
    { to: '/statistics', label: 'Statistici' },
    { to: '/profiles', label: 'Profiluri' },
  ];

  if (user?.role === 'admin') {
    navItems.push({ to: '/admin', label: 'Admin' });
  }

  return (
    <header className="border-b border-gray-400">
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <Link to="/dashboard" className="font-bold text-lg">
            SmartBudget
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  isActive ? 'font-semibold underline' : 'text-gray-600 hover:text-black'
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-600">{user?.email}</span>
          <button type="button" onClick={handleLogout} className="underline">
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
