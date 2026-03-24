import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Home, PieChart, Newspaper, MessageSquare, Settings, LogOut, Sun, Moon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { AiWidget } from './AiWidget';
import { motion, AnimatePresence } from 'framer-motion';

export function Layout() {
  const [isDark, setIsDark] = useState(true);
  const location = useLocation();
  const { signOut } = useAuth();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }, [isDark]);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/auth');
  };

  return (
    <div className="app-container">
      <aside className="sidebar" style={{
        width: 'var(--sidebar-width)',
        backgroundColor: 'var(--panel-bg)',
        borderRight: '1px solid var(--border-color)',
        padding: '1.5rem',
        display: 'flex',
        flexDirection: 'column'
      }}>
        <div className="logo" style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <PieChart className="text-primary" size={28} />
            <h1 className="text-xl font-bold">FinAdvisor AI</h1>
          </div>
          <button onClick={() => setIsDark(!isDark)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
          <NavLink to="/dashboard" className={({isActive}) => isActive ? 'nav-link active' : 'nav-link'}>
            <Home size={20} /> Dashboard
          </NavLink>
          <NavLink to="/portfolio" className={({isActive}) => isActive ? 'nav-link active' : 'nav-link'}>
            <PieChart size={20} /> Portfolio
          </NavLink>
          <NavLink to="/market" className={({isActive}) => isActive ? 'nav-link active' : 'nav-link'}>
            <Newspaper size={20} /> Market
          </NavLink>
          <NavLink to="/assistant" className={({isActive}) => isActive ? 'nav-link active' : 'nav-link'}>
            <MessageSquare size={20} /> AI Advisor
          </NavLink>
          <NavLink to="/settings" className={({isActive}) => isActive ? 'nav-link active' : 'nav-link'}>
            <Settings size={20} /> Settings
          </NavLink>
        </nav>

        <button onClick={handleLogout} className="btn-outline mt-4" style={{
          display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', padding: '0.75rem', 
          backgroundColor: 'transparent', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)',
          color: 'var(--danger-color)', cursor: 'pointer', fontWeight: 600
        }}>
          <LogOut size={20} /> Logout
        </button>
      </aside>

      <main className="main-content">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2 }}
            style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <style>{`
        .nav-link {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.75rem 1rem;
          border-radius: var(--radius-md);
          color: var(--text-secondary);
          text-decoration: none;
          font-weight: 500;
          transition: background-color 0.2s, color 0.2s;
        }
        .nav-link:hover {
          background-color: var(--bg-color);
          text-decoration: none;
        }
        .nav-link.active {
          background-color: var(--primary-color);
          color: white;
        }
      `}</style>
      <AiWidget />
    </div>
  );
}
