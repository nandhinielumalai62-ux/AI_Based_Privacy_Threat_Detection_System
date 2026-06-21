import React, { useState, useEffect } from 'react';
import { Upload, FileText, Shield, ShieldCheck, Download, AlertCircle, RefreshCw, Eye, EyeOff, Info, HelpCircle } from 'lucide-react';

export default function Scanner() {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [protectionAction, setProtectionAction] = useState('mask');
  const [protecting, setProtecting] = useState(false);
  const [protectedResult, setProtectedResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [showOriginal, setShowOriginal] = useState(true);
  const [activeTab, setActiveTab] = useState('upload'); // upload, history, detail

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/scan/history', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setScanResult(null);
    setProtectedResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/scan/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'File scan failed');
      }
      setScanResult(data);
      setActiveTab('detail');
      fetchHistory();
    } catch (err) {
      alert(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleProtect = async () => {
    if (!scanResult) return;
    setProtecting(true);

    try {
      const formData = new FormData();
      formData.append('action', protectionAction);

      const res = await fetch(`/api/scan/redact/${scanResult.id}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: formData
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Data protection failed');
      }
      setProtectedResult(data);
      fetchHistory();
    } catch (err) {
      alert(err.message);
    } finally {
      setProtecting(false);
    }
  };

  const selectHistoryItem = async (id) => {
    setUploading(true);
    try {
      const res = await fetch(`/api/scan/detail/${id}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setScanResult(data);
        setProtectedResult(null); // Clear previous redactions
        setActiveTab('detail');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header Tabs */}
      <div className="flex justify-between items-center border-b border-cyber-border/20 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Shield className="w-5 h-5 text-cyber-cyan" />
            AI Sensitive Data Scanner
          </h1>
          <p className="text-xs text-gray-400 mt-1">Automatic Named Entity Recognition, regex classification, and PII anonymization.</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setActiveTab('upload')} 
            className={`px-4 py-1.5 font-cyber text-xs border rounded transition-all ${activeTab === 'upload' ? 'bg-cyber-cyan/15 border-cyber-cyan text-cyber-cyan' : 'border-cyber-border/30 text-gray-400 hover:border-cyber-border/60'}`}
          >
            SCAN ASSET
          </button>
          <button 
            onClick={() => { setActiveTab('history'); fetchHistory(); }} 
            className={`px-4 py-1.5 font-cyber text-xs border rounded transition-all ${activeTab === 'history' ? 'bg-cyber-cyan/15 border-cyber-cyan text-cyber-cyan' : 'border-cyber-border/30 text-gray-400 hover:border-cyber-border/60'}`}
          >
            SCAN REGISTRY
          </button>
        </div>
      </div>

      {/* TAB 1: File Uploader */}
      {activeTab === 'upload' && (
        <div className="max-w-xl mx-auto py-12">
          <form onSubmit={handleUpload} className="cyber-panel p-8 space-y-6">
            <h2 className="text-center font-cyber text-sm font-semibold tracking-wider text-white uppercase">VULNERABILITY UPLOAD CHANNEL</h2>
            
            <div className="border border-dashed border-cyber-border/30 hover:border-cyber-cyan/60 rounded-lg p-8 text-center bg-black/30 cursor-pointer hover:bg-cyber-cyan/5 transition-all relative flex flex-col items-center justify-center min-h-[200px]">
              <input 
                type="file" 
                id="file-upload" 
                onChange={handleFileChange}
                accept=".txt,.docx,.pdf,.png,.jpg,.jpeg" 
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
              />
              <Upload className="w-10 h-10 text-cyber-cyan animate-pulse mb-3" />
              {file ? (
                <div className="space-y-1">
                  <p className="text-sm text-white font-semibold">{file.name}</p>
                  <p className="text-[10px] text-gray-500 font-mono">{(file.size / 1024).toFixed(1)} KB</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm text-gray-300">Drag & drop files or click to browse</p>
                  <p className="text-[10px] text-gray-500 font-cyber">SUPPORTS: PDF, DOCX, TXT, PNG, JPG</p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={!file || uploading}
              className="w-full py-2.5 bg-gradient-to-r from-cyber-cyan to-blue-500 text-black font-semibold rounded font-cyber text-sm tracking-widest hover:shadow-glow-cyan transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {uploading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  ANALYZING SCHEMATICS...
                </>
              ) : (
                'INJECT SECURITY SCANNER'
              )}
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: Scan Registry (History) */}
      {activeTab === 'history' && (
        <div className="cyber-panel overflow-hidden">
          <div className="p-4 bg-black/40 border-b border-cyber-border/10">
            <h2 className="text-xs font-cyber font-bold uppercase tracking-wider text-white">Scanned Documents Register</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-black/20 text-gray-400 font-cyber font-semibold border-b border-cyber-border/10">
                  <th className="p-4">FILE NAME</th>
                  <th className="p-4">RISK INDEX</th>
                  <th className="p-4">EXPOSURES</th>
                  <th className="p-4">STATUS</th>
                  <th className="p-4">SCANNED DATE</th>
                  <th className="p-4 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyber-border/5">
                {history.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="p-12 text-center text-gray-500">
                      No scanned logs recorded. Upload files to populate registry database.
                    </td>
                  </tr>
                ) : (
                  history.map(item => {
                    const score = item.risk_score;
                    const badge = score >= 70 ? 'border-cyber-red text-cyber-red bg-cyber-red/5' : score >= 40 ? 'border-cyber-orange text-cyber-orange bg-cyber-orange/5' : 'border-cyber-green text-cyber-green bg-cyber-green/5';
                    const statusColor = item.status === 'protected' ? 'text-cyber-green' : 'text-cyber-yellow';
                    return (
                      <tr key={item.id} className="hover:bg-cyber-cyan/5 transition-all">
                        <td className="p-4 font-semibold text-white flex items-center gap-2">
                          <FileText className="w-4 h-4 text-cyber-cyan" />
                          {item.filename}
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded border text-[10px] font-cyber ${badge}`}>
                            {score}%
                          </span>
                        </td>
                        <td className="p-4 font-mono font-semibold">{item.leak_count} Items</td>
                        <td className="p-4 font-cyber uppercase tracking-wider text-[10px] font-semibold">
                          <span className={statusColor}>{item.status}</span>
                        </td>
                        <td className="p-4 text-gray-400 font-mono">{new Date(item.uploaded_at).toLocaleDateString()}</td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => selectHistoryItem(item.id)}
                            className="px-3 py-1 font-cyber border border-cyber-cyan text-cyber-cyan hover:bg-cyber-cyan/15 rounded text-[10px] transition-all"
                          >
                            OPEN REPORT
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
      )}

      {/* TAB 3: Report & Redaction Workspace (Details) */}
      {activeTab === 'detail' && scanResult && (
        <div className="space-y-6">
          {/* File summary details panel */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* KPI Details */}
            <div className="cyber-panel p-5 md:col-span-2 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-cyber font-bold text-white uppercase">{scanResult.filename}</span>
                <span className="text-xs font-mono text-gray-400">ID: #{scanResult.id}</span>
              </div>
              <div className="grid grid-cols-3 gap-4 border-t border-cyber-border/10 pt-4 text-center">
                <div>
                  <span className="text-[10px] text-gray-500 uppercase tracking-widest block font-cyber">Risk Level</span>
                  <span className={`text-2xl font-cyber font-extrabold ${scanResult.risk_score >= 70 ? 'text-cyber-red' : scanResult.risk_score >= 40 ? 'text-cyber-orange' : 'text-cyber-green'}`}>
                    {scanResult.risk_score}%
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 uppercase tracking-widest block font-cyber">Exposures</span>
                  <span className="text-2xl font-cyber font-extrabold text-cyber-yellow">
                    {scanResult.leak_count}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 uppercase tracking-widest block font-cyber">Format</span>
                  <span className="text-2xl font-cyber font-extrabold text-white uppercase">
                    {scanResult.file_type}
                  </span>
                </div>
              </div>
            </div>

            {/* Redaction Controls */}
            <div className="cyber-panel p-5 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-cyber font-bold text-white uppercase tracking-wider mb-3">Automatic Protection Module</h3>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 p-2 rounded hover:bg-black/30 cursor-pointer border border-cyber-border/5">
                    <input 
                      type="radio" 
                      name="protectionAction" 
                      value="mask" 
                      checked={protectionAction === 'mask'} 
                      onChange={(e) => setProtectionAction(e.target.value)} 
                      className="accent-cyber-cyan"
                    />
                    <div className="text-xs">
                      <span className="font-semibold text-white block">Data Masking</span>
                      <span className="text-[9px] text-gray-500">e.g. Card numbers: **** **** **** 9876</span>
                    </div>
                  </label>
                  <label className="flex items-center gap-2 p-2 rounded hover:bg-black/30 cursor-pointer border border-cyber-border/5">
                    <input 
                      type="radio" 
                      name="protectionAction" 
                      value="redact" 
                      checked={protectionAction === 'redact'} 
                      onChange={(e) => setProtectionAction(e.target.value)} 
                      className="accent-cyber-cyan"
                    />
                    <div className="text-xs">
                      <span className="font-semibold text-white block">Full Redaction</span>
                      <span className="text-[9px] text-gray-500">e.g. replaced with [CREDIT_CARD_REDACTED]</span>
                    </div>
                  </label>
                  <label className="flex items-center gap-2 p-2 rounded hover:bg-black/30 cursor-pointer border border-cyber-border/5">
                    <input 
                      type="radio" 
                      name="protectionAction" 
                      value="anonymize" 
                      checked={protectionAction === 'anonymize'} 
                      onChange={(e) => setProtectionAction(e.target.value)} 
                      className="accent-cyber-cyan"
                    />
                    <div className="text-xs">
                      <span className="font-semibold text-white block">Anonymization</span>
                      <span className="text-[9px] text-gray-500">e.g. Person Name becomes ANON_PERSON_134</span>
                    </div>
                  </label>
                  <label className="flex items-center gap-2 p-2 rounded hover:bg-black/30 cursor-pointer border border-cyber-border/5">
                    <input 
                      type="radio" 
                      name="protectionAction" 
                      value="encrypt" 
                      checked={protectionAction === 'encrypt'} 
                      onChange={(e) => setProtectionAction(e.target.value)} 
                      className="accent-cyber-cyan"
                    />
                    <div className="text-xs">
                      <span className="font-semibold text-white block">Encryption Simulation</span>
                      <span className="text-[9px] text-gray-500">Encodes raw values into Base64 hash segments</span>
                    </div>
                  </label>
                </div>
              </div>
              <button
                onClick={handleProtect}
                disabled={protecting || scanResult.leak_count === 0}
                className="w-full mt-4 py-2 bg-gradient-to-r from-cyber-cyan to-blue-500 text-black font-semibold font-cyber text-xs rounded hover:shadow-glow-cyan tracking-wider disabled:opacity-50 transition-all uppercase flex items-center justify-center gap-1.5"
              >
                {protecting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    REDACTING DATA...
                  </>
                ) : (
                  'EXECUTE REDACTION POLICY'
                )}
              </button>
            </div>

          </div>

          {/* Interactive document viewer / diff side-by-side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Raw Text Viewer with highlighted locations */}
            <div className="cyber-panel p-5 flex flex-col h-[350px]">
              <div className="flex justify-between items-center mb-3 pb-2 border-b border-cyber-border/10">
                <span className="text-xs font-cyber font-bold text-white uppercase flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-cyber-cyan" />
                  Source Document (Scan Highlight)
                </span>
                <span className="text-[10px] text-cyber-red font-cyber">EXPOSURE INJECTED</span>
              </div>
              <div className="flex-1 overflow-y-auto bg-black/60 rounded p-4 font-mono text-xs leading-relaxed text-gray-300 select-all max-h-[260px]">
                {/* Loop and render lines, matching content triggers a color label */}
                {scanResult.leaks && scanResult.leaks.length > 0 ? (
                  <div className="space-y-2 whitespace-pre-wrap">
                    {/* We can construct a nice highlighted rendering. To be simple and robust, let's show the text snippet with highlights */}
                    <div className="text-[11px] text-cyber-text">
                      For demonstration, the detected leak vectors are summarized in the database analyzer below. Here is the context matched by the parser:
                    </div>
                    {scanResult.leaks.map((leak, idx) => (
                      <div key={leak.id || idx} className="p-2 border border-cyber-border/10 bg-cyber-bg/40 rounded space-y-1">
                        <div className="flex justify-between">
                          <span className="text-[10px] font-cyber font-bold uppercase text-cyber-purple">{leak.leak_type}</span>
                          <span className="text-[10px] font-mono text-cyber-red">{leak.risk_level} Risk</span>
                        </div>
                        <div className="text-[11px] font-mono text-gray-300">
                          <span className="bg-red-500/10 text-cyber-red border border-red-500/30 px-1 rounded mr-1">Original:</span>
                          <code className="text-white font-bold">{leak.original_content}</code>
                        </div>
                        <div className="text-[10px] text-gray-500 italic">Location: {leak.location}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-500 font-cyber uppercase tracking-wider text-[11px]">
                    No sensitive elements found in document content.
                  </div>
                )}
              </div>
            </div>

            {/* Redacted Text Preview Pane */}
            <div className="cyber-panel p-5 flex flex-col h-[350px]">
              <div className="flex justify-between items-center mb-3 pb-2 border-b border-cyber-border/10">
                <span className="text-xs font-cyber font-bold text-cyber-green uppercase flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-cyber-green" />
                  Protected Document (Anonymized View)
                </span>
                {protectedResult && (
                  <a 
                    href={protectedResult.download_url} 
                    className="text-[10px] bg-cyber-green/10 border border-cyber-green/30 text-cyber-green hover:bg-cyber-green/20 px-2 py-0.5 rounded flex items-center gap-1 font-cyber transition-all"
                  >
                    <Download className="w-3 h-3" />
                    DOWNLOAD REDACTED
                  </a>
                )}
              </div>
              <div className="flex-1 overflow-y-auto bg-black/60 rounded p-4 font-mono text-xs leading-relaxed text-gray-300 max-h-[260px]">
                {protectedResult ? (
                  <pre className="whitespace-pre-wrap text-[11px] text-gray-300 leading-normal">
                    {protectedResult.protected_content}
                  </pre>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-gray-500 font-cyber text-[10px] text-center gap-2">
                    <Info className="w-6 h-6 text-cyber-cyan animate-pulse" />
                    <span>Select a policy above and click <br />'EXECUTE REDACTION' to secure the file.</span>
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Table: Leaks log & XAI descriptions */}
          <div className="cyber-panel overflow-hidden">
            <div className="p-4 bg-black/40 border-b border-cyber-border/10">
              <h2 className="text-xs font-cyber font-bold uppercase tracking-wider text-white">Explainable AI (XAI) scan diagnostics</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-black/20 text-gray-400 font-cyber font-semibold border-b border-cyber-border/10">
                    <th className="p-4">DETECTION TYPE</th>
                    <th className="p-4">RISK LEVEL</th>
                    <th className="p-4">CONFIDENCE</th>
                    <th className="p-4">SCAN RATIONALE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cyber-border/5">
                  {scanResult.leaks?.map((leak, idx) => {
                    const sevColor = leak.risk_level === 'Critical' ? 'text-cyber-red border-cyber-red/30 bg-cyber-red/5' : leak.risk_level === 'Medium' ? 'text-cyber-yellow border-cyber-yellow/30 bg-cyber-yellow/5' : 'text-cyber-green border-cyber-green/30 bg-cyber-green/5';
                    return (
                      <tr key={leak.id || idx} className="hover:bg-black/20">
                        <td className="p-4 font-cyber font-semibold text-white">{leak.leak_type}</td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded border text-[9px] font-cyber ${sevColor}`}>
                            {leak.risk_level}
                          </span>
                        </td>
                        <td className="p-4 font-mono font-bold text-cyber-cyan">{(leak.confidence * 100).toFixed(0)}%</td>
                        <td className="p-4 text-gray-300 leading-normal font-sans text-xs">{leak.explanation}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
