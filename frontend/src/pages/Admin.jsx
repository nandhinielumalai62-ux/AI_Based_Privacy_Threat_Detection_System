import React, { useState, useEffect } from 'react';
import { ShieldAlert, Users, Trash2, ShieldCheck, UserMinus, UserPlus, Cpu, RefreshCw, AlertOctagon } from 'lucide-react';

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [authorized, setAuthorized] = useState(true);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin/users', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.status === 403) {
        setAuthorized(false);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleStatus = async (id, currentStatus) => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      const res = await fetch(`/api/admin/users/status/${id}?status=${nextStatus}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        setUsers(prev => prev.map(u => u.id === id ? { ...u, status: nextStatus } : u));
      } else {
        const err = await res.json();
        alert(err.detail || 'Action failed');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleRole = async (id, currentRole) => {
    const nextRole = currentRole === 'admin' ? 'analyst' : 'admin';
    try {
      const res = await fetch(`/api/admin/users/role/${id}?role=${nextRole}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        setUsers(prev => prev.map(u => u.id === id ? { ...u, role: nextRole } : u));
      } else {
        const err = await res.json();
        alert(err.detail || 'Action failed');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetSystem = async () => {
    const confirm = window.confirm("WARNING: Are you absolutely sure you want to clear all document scans, threat logs, and audit entries? This action cannot be undone.");
    if (!confirm) return;

    setResetting(true);
    try {
      const res = await fetch('/api/admin/reset-system', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        alert("System databases successfully cleared and reset to baseline.");
        fetchUsers();
      } else {
        const err = await res.json();
        alert(err.detail || 'Reset failed');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setResetting(false);
    }
  };

  if (!authorized) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <div className="inline-flex p-4 bg-cyber-red/10 border border-cyber-red/30 rounded-full text-cyber-red animate-pulse">
          <AlertOctagon className="w-10 h-10" />
        </div>
        <h2 className="text-lg font-cyber font-bold text-white uppercase tracking-wider">SECURE CHANNEL RESTRICTED</h2>
        <p className="text-xs text-gray-400 leading-relaxed">
          Access Denied. Your credential token does not possess the administrative authorization codes required to interact with this operational panel.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="border-b border-cyber-border/20 pb-4">
        <h1 className="text-xl font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Users className="w-5 h-5 text-cyber-cyan" />
          Administrative Control Center
        </h1>
        <p className="text-xs text-gray-400 mt-1">Configure security privilege roles, suspend analyst profiles, and reset baseline states.</p>
      </div>

      {/* Grid: User list and System tools */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Analyst Registry List */}
        <div className="cyber-panel overflow-hidden lg:col-span-8">
          <div className="p-4 bg-black/40 border-b border-cyber-border/10">
            <h2 className="text-xs font-cyber font-bold uppercase tracking-wider text-white">Enrollment Database</h2>
          </div>
          
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-black/20 text-gray-400 font-cyber font-semibold border-b border-cyber-border/10">
                  <th className="p-3">ANALYST</th>
                  <th className="p-3">EMAIL ADDRESS</th>
                  <th className="p-3">ROLE</th>
                  <th className="p-3">STATUS</th>
                  <th className="p-3 text-right">CONTROLS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyber-border/5">
                {loading ? (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-cyber-cyan font-cyber animate-pulse">Loading profiles...</td>
                  </tr>
                ) : (
                  users.map(u => (
                    <tr key={u.id} className="hover:bg-black/20">
                      <td className="p-3 font-semibold text-white">{u.username}</td>
                      <td className="p-3 font-mono text-gray-400">{u.email}</td>
                      <td className="p-3 font-cyber uppercase tracking-wider text-[10px] text-cyber-cyan font-bold">{u.role}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded border text-[9px] font-cyber ${u.status === 'active' ? 'bg-cyber-green/5 border-cyber-green/30 text-cyber-green' : 'bg-cyber-red/5 border-cyber-red/30 text-cyber-red'}`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-2">
                        {/* Prevent acting on self */}
                        {u.username !== localStorage.getItem('username') ? (
                          <>
                            <button
                              onClick={() => handleToggleRole(u.id, u.role)}
                              className="px-2 py-1 font-cyber border border-cyber-cyan text-cyber-cyan hover:bg-cyber-cyan/15 rounded text-[9px] transition-all"
                            >
                              {u.role === 'admin' ? 'DEMOTE' : 'PROMOTE'}
                            </button>
                            <button
                              onClick={() => handleToggleStatus(u.id, u.status)}
                              className={`px-2 py-1 font-cyber border rounded text-[9px] transition-all ${u.status === 'active' ? 'border-cyber-red text-cyber-red hover:bg-cyber-red/15' : 'border-cyber-green text-cyber-green hover:bg-cyber-green/15'}`}
                            >
                              {u.status === 'active' ? 'SUSPEND' : 'ACTIVATE'}
                            </button>
                          </>
                        ) : (
                          <span className="text-[10px] text-gray-600 italic">Self Profile</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Global Administrative Tools */}
        <div className="cyber-panel p-5 lg:col-span-4 space-y-6">
          <h2 className="text-xs font-cyber font-bold text-white uppercase tracking-wider border-b border-cyber-border/10 pb-2">
            System Maintenance Tools
          </h2>

          {/* Reset System Trigger */}
          <div className="space-y-3 bg-cyber-red/5 border border-cyber-red/20 rounded p-4">
            <div className="flex gap-2 text-cyber-red">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 animate-pulse" />
              <div className="text-xs font-cyber font-bold uppercase">FACTORY STATE RESET</div>
            </div>
            <p className="text-[10px] text-gray-400 leading-relaxed">
              Purges all document scanner uploads, extracted leak details, Isolation Forest behavioral alarms, and matching audit activity trails. Keeps registered analyst profiles.
            </p>
            <button
              onClick={handleResetSystem}
              disabled={resetting}
              className="w-full py-2 bg-cyber-red hover:bg-red-600 text-white font-semibold font-cyber text-xs rounded hover:shadow-glow-red tracking-wider transition-all uppercase flex items-center justify-center gap-1.5"
            >
              {resetting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  RESETTING FILES...
                </>
              ) : (
                <>
                  <Trash2 className="w-3.5 h-3.5" />
                  PURGE DATA RECORDS
                </>
              )}
            </button>
          </div>

          {/* Configuration Parameters Info */}
          <div className="space-y-2 text-xs">
            <span className="text-[10px] font-cyber uppercase tracking-wider text-gray-500">System Information</span>
            <div className="bg-black/40 border border-cyber-border/10 rounded p-3 font-mono text-[10px] space-y-1">
              <div className="flex justify-between">
                <span>AI Models Status:</span>
                <span className="text-cyber-green">ONLINE</span>
              </div>
              <div className="flex justify-between">
                <span>Anomalies Contamination:</span>
                <span className="text-cyber-cyan">8.0%</span>
              </div>
              <div className="flex justify-between">
                <span>Database File:</span>
                <span className="text-gray-400">privacy_guard.db</span>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
