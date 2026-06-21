import React, { useState, useEffect } from 'react';
import { ShieldAlert, Cpu, Network, Clock, UserCheck, AlertTriangle, ShieldCheck, Activity, Eye, RefreshCw } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';

export default function Threats() {
  // Simulator state
  const [hour, setHour] = useState(13);
  const [scans, setScans] = useState(2);
  const [riskSum, setRiskSum] = useState(20);
  const [external, setExternal] = useState(0);
  const [roleWeight, setRoleWeight] = useState(3); // Analyst
  const [simResult, setSimResult] = useState(null);
  const [simulating, setSimulating] = useState(false);

  // Threat history logs state
  const [threats, setThreats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedThreat, setSelectedThreat] = useState(null);
  const [xaiLoading, setXaiLoading] = useState(false);

  const fetchThreats = async () => {
    try {
      const res = await fetch('/api/threats/reports', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setThreats(data);
        if (data.length > 0 && !selectedThreat) {
          loadThreatXai(data[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchThreats();
  }, []);

  const handleSimulate = async (e) => {
    e.preventDefault();
    setSimulating(true);
    setSimResult(null);

    try {
      const query = `hour=${hour}&scans=${scans}&risk_sum=${riskSum}&external=${external}&role_weight=${roleWeight}`;
      const res = await fetch(`/api/threats/simulate?${query}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Simulation failed');
      }
      setSimResult(data);
      fetchThreats(); // Refresh threat history list if simulated anomaly was logged
    } catch (err) {
      alert(err.message);
    } finally {
      setSimulating(false);
    }
  };

  const loadThreatXai = async (id) => {
    setXaiLoading(true);
    try {
      const res = await fetch(`/api/threats/details/${id}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSelectedThreat(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setXaiLoading(false);
    }
  };

  // Format Recharts data for XAI feature contributions
  const formatXaiData = (contributionsObj) => {
    if (!contributionsObj) return [];
    return Object.keys(contributionsObj).map(key => ({
      name: key,
      weight: contributionsObj[key]
    })).sort((a, b) => b.weight - a.weight);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="border-b border-cyber-border/20 pb-4">
        <h1 className="text-xl font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-cyber-red animate-pulse" />
          Intelligent Privacy Threat Detection
        </h1>
        <p className="text-xs text-gray-400 mt-1">AI-driven behavioral anomaly logs and real-time insider threat monitoring.</p>
      </div>

      {/* Grid: Simulator on Left, XAI Details / Alerts on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Pane: Behavior Profile Simulator */}
        <div className="cyber-panel p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <h2 className="text-xs font-cyber font-bold text-white uppercase tracking-wider mb-4 border-b border-cyber-border/10 pb-2">
              Behavioral Signature Simulator
            </h2>
            <form onSubmit={handleSimulate} className="space-y-4 text-xs">
              
              {/* Hour of Access Slider */}
              <div className="space-y-2">
                <div className="flex justify-between font-mono">
                  <span className="text-gray-400">Hour of Access:</span>
                  <span className="text-cyber-cyan font-bold">{Math.floor(hour)}:00</span>
                </div>
                <input 
                  type="range" 
                  min="0" 
                  max="23.9" 
                  step="0.5" 
                  value={hour} 
                  onChange={(e) => setHour(parseFloat(e.target.value))}
                  className="w-full h-1 bg-black/60 rounded-lg appearance-none cursor-pointer accent-cyber-cyan border border-cyber-border/20"
                />
              </div>

              {/* Scanned Files Counter */}
              <div className="space-y-2">
                <label className="block text-gray-400 font-mono">Files Scanned (Last Hour):</label>
                <input 
                  type="number" 
                  min="1" 
                  max="50" 
                  value={scans} 
                  onChange={(e) => setScans(parseInt(e.target.value) || 1)}
                  className="w-full bg-black/60 border border-cyber-border/20 rounded px-3 py-1.5 text-white focus:outline-none focus:border-cyber-cyan font-mono"
                />
              </div>

              {/* Aggregated Risk Sum */}
              <div className="space-y-2">
                <label className="block text-gray-400 font-mono">Aggregated Risk Sum:</label>
                <input 
                  type="number" 
                  min="0" 
                  max="500" 
                  value={riskSum} 
                  onChange={(e) => setRiskSum(parseInt(e.target.value) || 0)}
                  className="w-full bg-black/60 border border-cyber-border/20 rounded px-3 py-1.5 text-white focus:outline-none focus:border-cyber-cyan font-mono"
                />
              </div>

              {/* Access Channel Select */}
              <div className="space-y-2">
                <label className="block text-gray-400 font-mono">Access Network Location:</label>
                <select 
                  value={external} 
                  onChange={(e) => setExternal(parseInt(e.target.value))}
                  className="w-full bg-black/60 border border-cyber-border/20 rounded px-3 py-1.5 text-white focus:outline-none focus:border-cyber-cyan font-cyber"
                >
                  <option value={0}>Internal Network / Enterprise VPN</option>
                  <option value={1}>External Untrusted IP Address</option>
                </select>
              </div>

              {/* User Role Weights */}
              <div className="space-y-2">
                <label className="block text-gray-400 font-mono">Analyst Credentials Level:</label>
                <select 
                  value={roleWeight} 
                  onChange={(e) => setRoleWeight(parseInt(e.target.value))}
                  className="w-full bg-black/60 border border-cyber-border/20 rounded px-3 py-1.5 text-white focus:outline-none focus:border-cyber-cyan font-cyber"
                >
                  <option value={1}>Admin Account (Trust: Max)</option>
                  <option value={2}>Manager Profile (Trust: High)</option>
                  <option value={3}>Security Analyst (Trust: Med)</option>
                  <option value={4}>Guest Account / External Partner (Trust: Low)</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={simulating}
                className="w-full py-2 bg-gradient-to-r from-cyber-cyan to-blue-500 text-black font-semibold font-cyber rounded hover:shadow-glow-cyan transition-all uppercase tracking-wider"
              >
                {simulating ? 'Analyzing signature...' : 'INJECT BEHAVIOR PROFILE'}
              </button>

            </form>
          </div>

          {/* Simulation Result Output */}
          {simResult && (
            <div className="mt-6 p-4 rounded bg-black/40 border border-cyber-border/20 space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-cyber font-bold text-[10px] text-gray-400 uppercase">AI Diagnosis Result</span>
                <span className={`text-[10px] font-cyber px-2 py-0.5 rounded border ${simResult.score_results.is_anomaly ? 'bg-cyber-red/10 border-cyber-red/30 text-cyber-red' : 'bg-cyber-green/10 border-cyber-green/30 text-cyber-green'}`}>
                  {simResult.score_results.is_anomaly ? 'ANOMALY DETECTED' : 'NORMAL ACTIVITY'}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-[10px] text-gray-500 font-mono">Threat Score:</span>
                <span className={`text-xl font-cyber font-bold ${simResult.score_results.is_anomaly ? 'text-cyber-red glow-text-red' : 'text-cyber-green'}`}>
                  {simResult.score_results.threat_score.toFixed(1)}%
                </span>
              </div>
              <div className="text-[10px] text-gray-300 leading-normal">
                <span className="text-cyber-cyan font-cyber">AI Reason: </span>
                {simResult.xai_explanation.reasons.join(' ')}
              </div>
            </div>
          )}

        </div>

        {/* Right Pane: Explainable AI Anomaly Breakdown Details */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Selected Alert Feature Chart */}
          <div className="cyber-panel p-6 flex flex-col justify-between min-h-[300px]">
            <div>
              <div className="flex justify-between items-center mb-4 border-b border-cyber-border/10 pb-2">
                <h2 className="text-xs font-cyber font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-cyber-cyan animate-pulse" />
                  Explainable AI (XAI) feature impact
                </h2>
                {selectedThreat && (
                  <span className="text-[10px] font-mono text-gray-400">Alert ID: #{selectedThreat.threat_id}</span>
                )}
              </div>

              {xaiLoading ? (
                <div className="flex items-center justify-center h-[180px] text-xs text-cyber-cyan font-cyber animate-pulse">
                  Querying isolation forest path weights...
                </div>
              ) : selectedThreat ? (
                <div className="space-y-4">
                  <div className="text-xs text-gray-300 leading-normal p-3 bg-cyber-red/5 border border-cyber-red/20 rounded">
                    <span className="text-cyber-red font-cyber font-semibold uppercase tracking-wider block text-[10px] mb-1">Alert Details</span>
                    {selectedThreat.description}
                  </div>
                  
                  {/* Recharts horizontal Bar Chart for feature impacts */}
                  <div className="h-[140px] w-full text-[10px] font-mono">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={formatXaiData(selectedThreat.contributions)} layout="vertical" margin={{ top: 5, right: 10, left: 75, bottom: 5 }}>
                        <XAxis type="number" stroke="#4b5563" hide />
                        <YAxis type="category" dataKey="name" stroke="#9ca3af" tickLine={false} axisLine={false} width={80} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#0d1426', borderColor: 'rgba(0, 242, 254, 0.3)', borderRadius: '6px' }}
                        />
                        <Bar dataKey="weight" fill="#ff3b30" radius={[0, 4, 4, 0]} barSize={12}>
                          {formatXaiData(selectedThreat.contributions).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index === 0 ? '#ff3b30' : index === 1 ? '#ff9500' : '#00f2fe'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-[180px] text-gray-500 text-center text-xs">
                  Select an alert from the table below to inspect model feature impact details.
                </div>
              )}
            </div>
          </div>

          {/* Historical Alert Log List */}
          <div className="cyber-panel overflow-hidden">
            <div className="p-4 bg-black/40 border-b border-cyber-border/10 flex justify-between items-center">
              <h2 className="text-xs font-cyber font-bold uppercase tracking-wider text-white">Historical Anomaly Logs</h2>
              <button 
                onClick={fetchThreats}
                className="p-1 hover:bg-cyber-cyan/15 rounded text-cyber-cyan transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
            
            <div className="overflow-y-auto max-h-[200px] text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-black/25 text-gray-400 font-cyber font-semibold border-b border-cyber-border/10">
                    <th className="p-3">TYPE</th>
                    <th className="p-3">SEVERITY</th>
                    <th className="p-3">RISK SCORE</th>
                    <th className="p-3">TIMESTAMP</th>
                    <th className="p-3 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cyber-border/5">
                  {loading ? (
                    <tr>
                      <td colSpan="5" className="p-8 text-center text-cyber-cyan font-cyber animate-pulse">Loading reports...</td>
                    </tr>
                  ) : threats.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="p-8 text-center text-gray-500">No anomaly reports recorded. Use simulator to trigger alerts.</td>
                    </tr>
                  ) : (
                    threats.map(threat => {
                      const score = threat.risk_score;
                      const sevBadge = threat.severity === 'Critical' ? 'border-cyber-red text-cyber-red bg-cyber-red/5' : 'border-cyber-orange text-cyber-orange bg-cyber-orange/5';
                      return (
                        <tr key={threat.id} className="hover:bg-cyber-cyan/5 transition-all">
                          <td className="p-3 font-semibold text-white">{threat.threat_type}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded border text-[9px] font-cyber ${sevBadge}`}>
                              {threat.severity}
                            </span>
                          </td>
                          <td className="p-3 font-mono font-bold text-cyber-cyan">{score.toFixed(1)}%</td>
                          <td className="p-3 text-gray-400 font-mono">{new Date(threat.timestamp).toLocaleTimeString()}</td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => loadThreatXai(threat.id)}
                              className="p-1 text-cyber-cyan hover:bg-cyber-cyan/15 rounded flex items-center justify-center ml-auto transition-all"
                            >
                              <Eye className="w-4.5 h-4.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
