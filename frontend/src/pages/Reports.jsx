import React, { useState, useEffect } from 'react';
import { FileText, Printer, Search, Database, ShieldCheck, AlertCircle, RefreshCw, Calendar } from 'lucide-react';

export default function Reports() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterAction, setFilterAction] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [summary, setSummary] = useState({
    totalLogs: 0,
    scansCount: 0,
    alertsCount: 0,
    resolutionsCount: 0
  });

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/admin/audit-logs', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
        
        // Calculate counts
        const scans = data.filter(l => l.action === 'FILE_UPLOAD').length;
        const alerts = data.filter(l => l.action === 'SECURITY_ALERT' || l.action === 'SECURITY_ALERT_SIMULATED').length;
        const resolves = data.filter(l => l.action === 'SECURITY_ALERT_RESOLVED').length;

        setSummary({
          totalLogs: data.length,
          scansCount: scans,
          alertsCount: alerts,
          resolutionsCount: resolves
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handlePrintReport = () => {
    window.print();
  };

  const filteredLogs = logs.filter(log => {
    const matchesAction = filterAction === 'ALL' || log.action === filterAction;
    const matchesSearch = log.details?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          log.action?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesAction && matchesSearch;
  });

  const uniqueActions = ['ALL', 'USER_LOGIN', 'FILE_UPLOAD', 'FILE_REDACTED', 'SECURITY_ALERT', 'SECURITY_ALERT_RESOLVED', 'SYSTEM_RESET'];

  return (
    <div className="space-y-6 print:bg-white print:text-black">
      
      {/* Header (hidden on print) */}
      <div className="flex justify-between items-center border-b border-cyber-border/20 pb-4 print:hidden">
        <div>
          <h1 className="text-xl font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <FileText className="w-5 h-5 text-cyber-cyan" />
            Audit & Compliance Reports
          </h1>
          <p className="text-xs text-gray-400 mt-1">Generate print-ready compliance summaries and filter audit trail logs.</p>
        </div>
        <button
          onClick={handlePrintReport}
          className="cyber-btn px-4 py-1.5 text-xs flex items-center gap-1.5 active:scale-95 transition-all"
        >
          <Printer className="w-4 h-4" />
          GENERATE COMPLIANCE PDF
        </button>
      </div>

      {/* Printable Report Header Block (Visible only when printing) */}
      <div className="hidden print:block space-y-4 mb-8">
        <div className="border-b-2 border-black pb-4 text-center">
          <h1 className="text-2xl font-bold tracking-wider uppercase">PrivacyGuard AI Security Compliance Audit</h1>
          <p className="text-sm text-gray-600 font-mono mt-1">CONFIDENTIAL // INTERNAL ONLY // SYS_AUDIT_REPORT</p>
        </div>
        <div className="grid grid-cols-2 gap-4 text-xs font-mono text-gray-800">
          <div>Report Timestamp: {new Date().toLocaleString()}</div>
          <div>Auditor Signature: _______________________</div>
        </div>
      </div>

      {/* High Level Report Summary Panels */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="cyber-panel p-5 print:border-black print:text-black print:bg-transparent">
          <span className="text-[10px] text-gray-500 uppercase tracking-widest block font-cyber">Audited Events</span>
          <span className="text-2xl font-cyber font-extrabold text-white print:text-black">{summary.totalLogs}</span>
        </div>
        <div className="cyber-panel p-5 print:border-black print:text-black print:bg-transparent">
          <span className="text-[10px] text-gray-500 uppercase tracking-widest block font-cyber">Secure Scans</span>
          <span className="text-2xl font-cyber font-extrabold text-cyber-green print:text-black">{summary.scansCount}</span>
        </div>
        <div className="cyber-panel p-5 print:border-black print:text-black print:bg-transparent">
          <span className="text-[10px] text-gray-500 uppercase tracking-widest block font-cyber">Alerts Triggered</span>
          <span className="text-2xl font-cyber font-extrabold text-cyber-red print:text-black">{summary.alertsCount}</span>
        </div>
        <div className="cyber-panel p-5 print:border-black print:text-black print:bg-transparent">
          <span className="text-[10px] text-gray-500 uppercase tracking-widest block font-cyber">Remediations</span>
          <span className="text-2xl font-cyber font-extrabold text-cyber-cyan print:text-black">{summary.resolutionsCount}</span>
        </div>
      </div>

      {/* Logs Filters Panel (hidden on print) */}
      <div className="cyber-panel p-4 flex flex-col md:flex-row gap-4 justify-between items-center print:hidden">
        {/* Search input */}
        <div className="relative w-full md:w-80">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
            <Search className="w-4 h-4" />
          </span>
          <input 
            type="text" 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search audit trail..."
            className="w-full pl-10 pr-4 py-1.5 bg-black/60 border border-cyber-border/20 rounded text-xs text-white focus:outline-none focus:border-cyber-cyan transition-all"
          />
        </div>

        {/* Action type filters */}
        <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {uniqueActions.map(act => (
            <button
              key={act}
              onClick={() => setFilterAction(act)}
              className={`px-3 py-1 font-cyber text-[9px] border rounded transition-all whitespace-nowrap ${filterAction === act ? 'bg-cyber-cyan/15 border-cyber-cyan text-cyber-cyan' : 'border-cyber-border/15 text-gray-400 hover:border-cyber-border/30'}`}
            >
              {act.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Audit Trail Log Table */}
      <div className="cyber-panel overflow-hidden print:border-black print:text-black">
        <div className="p-4 bg-black/40 border-b border-cyber-border/10 flex justify-between items-center print:hidden">
          <h2 className="text-xs font-cyber font-bold uppercase tracking-wider text-white">System Audit Log Trail</h2>
          <button 
            onClick={fetchLogs}
            className="p-1 hover:bg-cyber-cyan/15 rounded text-cyber-cyan transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs print:text-[10px]">
            <thead>
              <tr className="bg-black/25 text-gray-400 font-cyber font-semibold border-b border-cyber-border/10 print:bg-gray-100 print:text-black print:border-black">
                <th className="p-3">TIMESTAMP</th>
                <th className="p-3">ACTION EVENT</th>
                <th className="p-3">AUDIT DETAILS</th>
                <th className="p-3">HOST IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyber-border/5 print:divide-gray-300">
              {loading ? (
                <tr>
                  <td colSpan="4" className="p-12 text-center text-cyber-cyan font-cyber animate-pulse">Loading compliance data...</td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan="4" className="p-12 text-center text-gray-500">No matching logs identified in registry database.</td>
                </tr>
              ) : (
                filteredLogs.map(log => (
                  <tr key={log.id} className="hover:bg-black/20 print:hover:bg-transparent">
                    <td className="p-3 text-gray-400 font-mono whitespace-nowrap print:text-black">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="p-3 font-cyber font-bold text-white print:text-black">{log.action}</td>
                    <td className="p-3 text-gray-300 leading-normal font-sans print:text-black">{log.details}</td>
                    <td className="p-3 font-mono text-gray-500 print:text-black">{log.ip_address}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
