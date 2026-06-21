import React, { useState, useEffect } from 'react';
import { Shield, LayoutDashboard, Search, AlertTriangle, ShieldCheck, HelpCircle, Users, Sliders, LogOut } from 'lucide-react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Scanner from './pages/Scanner';
import Threats from './pages/Threats';
import Predictions from './pages/Predictions';
import Chat from './pages/Chat';
import Admin from './pages/Admin';
import Settings from './pages/Settings';

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [role, setRole] = useState(localStorage.getItem('role'));
  const [username, setUsername] = useState(localStorage.getItem('username'));
  const [activePage, setActivePage] = useState('dashboard');

  const handleLoginSuccess = (authData) => {
    setToken(authData.access_token);
    setRole(authData.role);
    setUsername(authData.username);
  };

  const handleLogout = () => {
    localStorage.clear();
    setToken(null);
    setRole(null);
    setUsername(null);
    setActivePage('dashboard');
  };

  if (!token) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const navigationItems = [
    { id: 'dashboard', label: 'SOC Dashboard', icon: LayoutDashboard },
    { id: 'scanner', label: 'Privacy Scanner', icon: Search },
    { id: 'threats', label: 'Threat Intelligence', icon: AlertTriangle },
    { id: 'predictions', label: 'Risk Predictor', icon: ShieldCheck },
    { id: 'chat', label: 'AI Assistant', icon: HelpCircle },
    { id: 'admin', label: 'Admin Panel', icon: Users, adminOnly: true },
    { id: 'settings', label: 'System Settings', icon: Sliders },
  ];

  return (
    <div className="flex min-h-screen bg-cyber-bg text-gray-100 font-sans antialiased overflow-hidden">
      
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-black/60 border-r border-cyber-border/20 backdrop-blur-md flex flex-col justify-between z-20 shrink-0">
        
        {/* Logo Shield */}
        <div>
          <div className="p-6 flex items-center gap-3 border-b border-cyber-border/15">
            <div className="p-1.5 rounded bg-cyber-cyan/15 border border-cyber-cyan/30 text-cyber-cyan">
              <Shield className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <span className="font-cyber font-extrabold tracking-wider text-sm text-white block">PRIVACYGUARD</span>
              <span className="text-[9px] text-cyber-cyan font-cyber uppercase tracking-widest block font-bold">AI CYBER COPS</span>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="p-4 space-y-1">
            {navigationItems.map(item => {
              if (item.adminOnly && role !== 'admin') return null;
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActivePage(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded text-xs font-cyber font-medium tracking-wide transition-all ${isActive ? 'bg-cyber-cyan/10 border-l-2 border-cyber-cyan text-cyber-cyan shadow-glow-cyan' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
                >
                  <Icon className={`w-4.5 h-4.5 ${isActive ? 'text-cyber-cyan' : 'text-gray-500'}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* User profile / Log out */}
        <div className="p-4 border-t border-cyber-border/15 bg-black/35 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-cyber-cyan/20 border border-cyber-cyan/30 text-cyber-cyan flex items-center justify-center font-cyber font-bold uppercase text-xs">
              {username?.slice(0, 2)}
            </div>
            <div>
              <span className="text-xs font-semibold text-white block truncate w-32">{username}</span>
              <span className="text-[9px] text-cyber-cyan font-cyber uppercase block font-semibold">{role}</span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-1.5 border border-cyber-red/20 bg-cyber-red/5 hover:bg-cyber-red/10 text-cyber-red rounded text-[10px] font-cyber transition-all active:scale-95"
          >
            <LogOut className="w-3.5 h-3.5" />
            DISCONNECT CONSOLE
          </button>
        </div>

      </aside>

      {/* Main Panel Content Area */}
      <main className="flex-1 overflow-y-auto p-8 relative min-w-0">
        
        {/* Glow backdrop design decoration */}
        <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-cyber-cyan/5 rounded-full blur-[120px] pointer-events-none z-0"></div>
        <div className="absolute bottom-0 left-1/4 w-[500px] h-[500px] bg-cyber-purple/5 rounded-full blur-[120px] pointer-events-none z-0"></div>

        {/* Dynamic routing render */}
        <div className="relative z-10">
          {activePage === 'dashboard' && <Dashboard />}
          {activePage === 'scanner' && <Scanner />}
          {activePage === 'threats' && <Threats />}
          {activePage === 'predictions' && <Predictions />}
          {activePage === 'chat' && <Chat />}
          {activePage === 'admin' && <Admin />}
          {activePage === 'settings' && <Settings />}
        </div>

      </main>

    </div>
  );
}
