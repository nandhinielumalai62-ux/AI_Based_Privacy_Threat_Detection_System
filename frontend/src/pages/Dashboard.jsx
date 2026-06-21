import React, { useState, useEffect } from 'react';
import { Shield, ShieldAlert, FileText, Database, Radio, CheckCircle, RefreshCw, AlertTriangle, ArrowUpRight, Cpu } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [trends, setTrends] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const headers = { 'Authorization': `Bearer ${localStorage.getItem('token')}` };
      
      const [statsRes, trendsRes, alertsRes, activityRes] = await Promise.all([
        fetch('/api/dashboard/stats', { headers }),
        fetch('/api/dashboard/trends', { headers }),
        fetch('/api/dashboard/alerts', { headers }),
        fetch('/api/dashboard/activity', { headers })
      ]);

      if (statsRes.status === 401) {
        // Handle session expiration
        localStorage.clear();
        window.location.reload();
        return;
      }

      const statsData = await statsRes.json();
      const trendsData = await trendsRes.json();
      const alertsData = await alertsRes.json();
      const activityData = await activityRes.json();

      setStats(statsData);
      setTrends(trendsData);
      setAlerts(alertsData);
      setActivity(activityData);
    } catch (err) {
      console.error("Failed to fetch dashboard data", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Auto-refresh every 15 seconds to simulate a live SOC feeling
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleResolveAlert = async (id) => {
    try {
      const res = await fetch(`/api/dashboard/alerts/resolve/${id}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        // Remove from local alert list and refresh stats
        setAlerts(prev => prev.filter(a => a.id !== id));
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const triggerManualRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <Cpu className="w-10 h-10 text-cyber-cyan animate-spin" />
        <span className="font-cyber text-xs tracking-widest text-cyber-cyan">DECRYPTING SOC CHANNEL...</span>
      </div>
    );
  }

  const riskScore = stats?.risk_stats?.avg_risk_score || 0;
  const riskColor = riskScore >= 75 ? 'text-cyber-red' : riskScore >= 50 ? 'text-cyber-orange' : riskScore >= 25 ? 'text-cyber-yellow' : 'text-cyber-green';
  const riskBg = riskScore >= 75 ? 'bg-cyber-red/15 border-cyber-red/30' : riskScore >= 50 ? 'bg-cyber-orange/15 border-cyber-orange/30' : riskScore >= 25 ? 'bg-cyber-yellow/15 border-cyber-yellow/30' : 'bg-cyber-green/15 border-cyber-green/30';

  return (
    <div className="space-y-6">
      
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-cyber-border/20 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Radio className="w-5 h-5 text-cyber-cyan animate-pulse" />
            Security Operations Center (SOC)
          </h1>
          <p className="text-xs text-gray-400 mt-1">Real-time enterprise privacy monitoring and threat analytics.</p>
        </div>
        <button 
          onClick={triggerManualRefresh} 
          disabled={refreshing}
          className="cyber-btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5 active:scale-95 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Live Sync'}
        </button>
      </div>

      {/* Grid: KPI Statistics Panels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* KPI: Real-time Privacy Risk Score */}
        <div className="cyber-panel p-5 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider font-cyber">Privacy Risk index</span>
            <Shield className="w-4 h-4 text-cyber-cyan" />
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-4xl font-extrabold font-cyber tracking-tight ${riskColor} glow-text-cyan`}>
              {riskScore}%
            </span>
            <span className={`text-xs px-2 py-0.5 rounded border uppercase font-cyber ${riskBg}`}>
              {stats?.risk_stats?.risk_level}
            </span>
          </div>
          <div className="mt-2 text-[10px] text-gray-500">Combined average score of scanned files</div>
        </div>

        {/* KPI: Total Scans */}
        <div className="cyber-panel p-5">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider font-cyber">Monitored Assets</span>
            <FileText className="w-4 h-4 text-cyber-purple" />
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-4xl font-extrabold font-cyber text-white">
              {stats?.risk_stats?.total_scans}
            </span>
            <span className="text-[10px] text-gray-500 uppercase tracking-wider font-cyber">Documents Scanned</span>
          </div>
          <div className="mt-2 text-[10px] text-gray-500">PDF, Word, Text and Images parsed</div>
        </div>

        {/* KPI: Detected Leaks */}
        <div className="cyber-panel p-5">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider font-cyber">PII Exposures</span>
            <Database className="w-4 h-4 text-cyber-yellow" />
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-4xl font-extrabold font-cyber text-cyber-yellow glow-text-yellow">
              {stats?.risk_stats?.total_leaks}
            </span>
            <span className="text-[10px] text-gray-500 uppercase tracking-wider font-cyber">Exposed Items</span>
          </div>
          <div className="mt-2 text-[10px] text-gray-500">Emails, Credit cards, SSNs, Accounts</div>
        </div>

        {/* KPI: Active Threats */}
        <div className="cyber-panel p-5">
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider font-cyber">Active Threats</span>
            <ShieldAlert className="w-4 h-4 text-cyber-red animate-pulse" />
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-4xl font-extrabold font-cyber text-cyber-red glow-text-red">
              {stats?.risk_stats?.active_threats}
            </span>
            <span className="text-[10px] text-gray-500 uppercase tracking-wider font-cyber">Unresolved Alerts</span>
          </div>
          <div className="mt-2 text-[10px] text-gray-500">Behavioral anomalies flagged by AI</div>
        </div>

      </div>

      {/* Grid: Charts & AI Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Risk Trend Chart */}
        <div className="cyber-panel p-6 lg:col-span-2 flex flex-col justify-between">
          <div className="mb-4">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-cyber">Risk Trend History</h2>
            <p className="text-[10px] text-gray-500">7-day rolling window of risk and threat fluctuations.</p>
          </div>
          <div className="h-[250px] w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRisk" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00f2fe" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#00f2fe" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke="#4b5563" tickLine={false} />
                <YAxis stroke="#4b5563" tickLine={false} domain={[0, 100]} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0d1426', borderColor: 'rgba(0, 242, 254, 0.3)', borderRadius: '6px' }}
                  labelStyle={{ color: '#fff', fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="avg_risk" stroke="#00f2fe" strokeWidth={2} fillOpacity={1} fill="url(#colorRisk)" name="Risk Score (%)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Recommendations Panel */}
        <div className="cyber-panel p-6 flex flex-col">
          <div className="mb-4 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyber-cyan animate-pulse" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-cyber">AI Security Assistant</h2>
          </div>
          <div className="space-y-4 flex-1 overflow-y-auto max-h-[250px] pr-2">
            {stats?.ai_recommendations?.map((rec, index) => (
              <div key={rec.id || index} className="p-3 bg-cyber-cyan/5 border border-cyber-cyan/20 rounded space-y-1">
                <span className="text-[10px] font-cyber uppercase tracking-wider text-cyber-cyan font-semibold block">{rec.type}</span>
                <p className="text-xs text-gray-300 leading-normal">{rec.content}</p>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Grid: Active Security Alerts & System Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Active Alerts Log */}
        <div className="cyber-panel p-6">
          <div className="flex justify-between items-center mb-4 border-b border-cyber-border/10 pb-2">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-cyber flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-cyber-red animate-pulse" />
              Active Anomaly Alerts
            </h2>
            <span className="text-[10px] text-gray-500 uppercase font-cyber tracking-widest">{alerts.length} threats pending</span>
          </div>

          <div className="space-y-3 overflow-y-auto max-h-[300px] pr-2">
            {alerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-500 gap-2 border border-dashed border-cyber-border/20 rounded">
                <CheckCircle className="w-8 h-8 text-cyber-green" />
                <span className="text-xs uppercase font-cyber tracking-wider">All threat channels clean</span>
              </div>
            ) : (
              alerts.map(alert => {
                const sevColor = alert.severity === 'Critical' ? 'bg-cyber-red/10 border-cyber-red/30 text-cyber-red' : 'bg-cyber-orange/10 border-cyber-orange/30 text-cyber-orange';
                return (
                  <div key={alert.id} className="p-3 bg-black/40 border border-cyber-border/20 rounded flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] px-2 py-0.5 rounded border font-cyber font-semibold uppercase tracking-wider ${sevColor}`}>
                          {alert.severity}
                        </span>
                        <span className="text-xs font-cyber font-semibold text-white">{alert.threat_type}</span>
                      </div>
                      <p className="text-xs text-gray-400 leading-normal">{alert.description}</p>
                      <div className="flex items-center gap-4 text-[10px] text-gray-500 font-cyber">
                        <span>IP: {alert.source_ip}</span>
                        <span>{new Date(alert.timestamp).toLocaleTimeString()}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleResolveAlert(alert.id)}
                      className="px-2.5 py-1 text-[10px] font-cyber border border-cyber-green/40 text-cyber-green hover:bg-cyber-green/10 rounded transition-all active:scale-95 shrink-0"
                    >
                      RESOLVE
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Audit Log Panel */}
        <div className="cyber-panel p-6">
          <div className="flex justify-between items-center mb-4 border-b border-cyber-border/10 pb-2">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-cyber flex items-center gap-2">
              <Database className="w-4 h-4 text-cyber-cyan" />
              SOC Activity Logs
            </h2>
            <span className="text-[10px] text-gray-500 uppercase font-cyber tracking-widest">Live Audit trail</span>
          </div>

          <div className="space-y-3 overflow-y-auto max-h-[300px] pr-2 font-mono text-[11px] text-gray-400">
            {activity.map(log => (
              <div key={log.id} className="py-2 border-b border-cyber-border/5 flex items-start gap-3">
                <span className="text-cyber-cyan font-cyber">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                <div className="flex-1">
                  <span className="text-white font-semibold">{log.action}: </span>
                  <span>{log.details}</span>
                  <span className="text-gray-600 block text-[10px]">Host IP: {log.ip_address}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
