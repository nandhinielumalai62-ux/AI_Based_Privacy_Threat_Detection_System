import React, { useState, useEffect } from 'react';
import { Shield, Key, Mail, Terminal, AlertTriangle, Cpu } from 'lucide-react';

export default function Login({ onLoginSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // Terminal log simulation for cybersecurity aesthetic
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    const defaultLogs = [
      'SYS_INIT: PrivacyGuard AI Core v1.0.0 initializing...',
      'NET_STATUS: Secure socket listening on port 8000',
      'SEC_MODULE: Isolation Forest anomaly parameters loaded',
      'NLP_ENGINE: Named Entity recognition databases online',
      'AWAITING_CREDENTIALS: Enter secure token or analyst profile...'
    ];
    let currentIdx = 0;
    const interval = setInterval(() => {
      if (currentIdx < defaultLogs.length) {
        setLogs(prev => [...prev, defaultLogs[currentIdx]]);
        currentIdx++;
      } else {
        clearInterval(interval);
      }
    }, 800);
    return () => clearInterval(interval);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);

    if (isRegister) {
      if (password !== confirmPassword) {
        setError('Passwords do not match');
        setLoading(false);
        return;
      }
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || 'Registration failed');
        }
        setInfo('Registration successful! Accessing console...');
        setIsRegister(false);
        setPassword('');
        setConfirmPassword('');
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    } else {
      try {
        const formData = new URLSearchParams();
        formData.append('username', username);
        formData.append('password', password);

        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: formData.toString(),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.detail || 'Invalid credentials');
        }
        
        // Save token to localStorage
        localStorage.setItem('token', data.access_token);
        localStorage.setItem('role', data.role);
        localStorage.setItem('username', data.username);
        
        onLoginSuccess(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-cyber-bg scanline">
      {/* Decorative cyber grid overlay */}
      <div className="absolute inset-0 bg-grid-pattern bg-[size:24px_24px] opacity-20 pointer-events-none"></div>

      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-8 z-10">
        
        {/* Left Side: Aesthetic Cybersecurity Monitor */}
        <div className="cyber-panel p-6 flex flex-col justify-between hidden md:flex min-h-[500px]">
          <div>
            <div className="flex items-center gap-2 text-cyber-cyan mb-6">
              <Cpu className="w-6 h-6 animate-pulse" />
              <span className="font-cyber font-semibold tracking-wider text-sm">SECURITY MONITOR</span>
            </div>
            <div className="space-y-4">
              <h1 className="text-3xl font-bold text-white leading-tight">
                AI-Based Privacy Threat <br />
                <span className="text-cyber-cyan glow-text-cyan">Detection System</span>
              </h1>
              <p className="text-gray-400 text-sm leading-relaxed">
                Protecting enterprise assets with automated Named Entity Recognition, machine learning anomaly scoring, and cryptographic redaction algorithms.
              </p>
            </div>
          </div>

          {/* Interactive Hacker Logs Terminal */}
          <div className="bg-black/80 rounded border border-cyber-border/30 p-4 font-mono text-[11px] text-cyber-green h-[220px] overflow-y-auto space-y-1 select-none">
            <div className="text-gray-500 mb-2 border-b border-cyber-border/20 pb-1 flex items-center justify-between">
              <span>CONSOLE MONITOR [SESSION_0]</span>
              <span className="w-2 h-2 rounded-full bg-cyber-green animate-pulse"></span>
            </div>
            {logs.map((log, index) => (
              <div key={index} className="flex gap-2">
                <span className="text-cyber-cyan">&gt;</span>
                <span>{log}</span>
              </div>
            ))}
            <div className="flex items-center gap-1 text-cyber-cyan">
              <span className="animate-pulse">_</span>
            </div>
          </div>

          <div className="border-t border-cyber-border/20 pt-4 flex items-center justify-between text-xs text-gray-500">
            <span>STATUS: READY</span>
            <span>SECURE AES-256 CONTEXT</span>
          </div>
        </div>

        {/* Right Side: Login Form panel */}
        <div className="cyber-panel p-8 flex flex-col justify-center min-h-[500px]">
          <div className="text-center mb-8">
            <div className="inline-flex p-3 rounded-full bg-cyber-cyan/10 border border-cyber-cyan/30 text-cyber-cyan mb-4 animate-bounce">
              <Shield className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold text-white font-cyber uppercase tracking-wider">
              {isRegister ? 'Register Analyst' : 'SOC Console Access'}
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              {isRegister ? 'Create security credentials' : 'Authenticate to access operational dashboard'}
            </p>
          </div>

          {error && (
            <div className="bg-cyber-red/10 border border-cyber-red/30 rounded p-3 text-cyber-red text-xs flex items-center gap-2 mb-4">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="bg-cyber-green/10 border border-cyber-green/30 rounded p-3 text-cyber-green text-xs flex items-center gap-2 mb-4">
              <Terminal className="w-4 h-4 shrink-0" />
              <span>{info}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-cyber">Analyst ID</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                  <Terminal className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  required
                  placeholder="analyst_smith"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-black/60 border border-cyber-border/30 rounded text-sm text-white focus:outline-none focus:border-cyber-cyan focus:ring-1 focus:ring-cyber-cyan transition-all"
                />
              </div>
            </div>

            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-cyber">Secure Email</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    required
                    placeholder="analyst@cyberguard-soc.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-black/60 border border-cyber-border/30 rounded text-sm text-white focus:outline-none focus:border-cyber-cyan focus:ring-1 focus:ring-cyber-cyan transition-all"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-cyber">Access Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                  <Key className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-black/60 border border-cyber-border/30 rounded text-sm text-white focus:outline-none focus:border-cyber-cyan focus:ring-1 focus:ring-cyber-cyan transition-all"
                />
              </div>
            </div>

            {isRegister && (
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-cyber">Confirm Password</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                    <Key className="w-4 h-4" />
                  </span>
                  <input
                    type="password"
                    required
                    placeholder="••••••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-black/60 border border-cyber-border/30 rounded text-sm text-white focus:outline-none focus:border-cyber-cyan focus:ring-1 focus:ring-cyber-cyan transition-all"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-6 py-2.5 bg-gradient-to-r from-cyber-cyan to-blue-500 text-black font-semibold rounded font-cyber text-sm tracking-widest hover:shadow-glow-cyan hover:brightness-110 active:scale-[0.99] disabled:opacity-50 transition-all uppercase"
            >
              {loading ? 'Decrypting...' : isRegister ? 'Enroll Analyst' : 'Enter SOC Console'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setError('');
                setInfo('');
              }}
              className="text-xs text-cyber-cyan hover:underline tracking-wider font-cyber bg-transparent border-none outline-none cursor-pointer"
            >
              {isRegister ? 'Already enrolled? Log in' : 'Enroll new analyst profile'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
