import React, { useState } from 'react';
import { ShieldAlert, Info, ShieldCheck, ArrowRight, CheckSquare, Cpu } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';

export default function Predictions() {
  const [dataType, setDataType] = useState('PII');
  const [exposureFreq, setExposureFreq] = useState(30);
  const [privilege, setPrivilege] = useState('Analyst');
  const [accessFreq, setAccessFreq] = useState(40);
  const [channel, setChannel] = useState('Slack/Teams');
  
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handlePredict = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch('/api/predictions/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          data_type: dataType,
          exposure_frequency: parseInt(exposureFreq),
          user_privileges: privilege,
          access_frequency: parseInt(accessFreq),
          sharing_channel: channel
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Prediction failed');
      }
      setResult(data);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatChartData = (importanceObj) => {
    if (!importanceObj) return [];
    return Object.keys(importanceObj).map(key => ({
      name: key,
      weight: importanceObj[key]
    })).sort((a, b) => b.weight - a.weight);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="border-b border-cyber-border/20 pb-4">
        <h1 className="text-xl font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-cyber-yellow animate-pulse" />
          AI Risk Prediction Sandbox
        </h1>
        <p className="text-xs text-gray-400 mt-1">Predictive breach risk assessments using Random Forest regression and Explainable AI.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Pane: Risk Parameters Inputs */}
        <div className="cyber-panel p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <h2 className="text-xs font-cyber font-bold text-white uppercase tracking-wider mb-4 border-b border-cyber-border/10 pb-2">
              Risk Indicator Factors
            </h2>
            <form onSubmit={handlePredict} className="space-y-4 text-xs">
              
              {/* Data Type */}
              <div className="space-y-1">
                <label className="block text-gray-400 font-mono">Asset Classification:</label>
                <select 
                  value={dataType} 
                  onChange={(e) => setDataType(e.target.value)}
                  className="w-full bg-black/60 border border-cyber-border/20 rounded px-3 py-1.5 text-white focus:outline-none focus:border-cyber-cyan font-cyber"
                >
                  <option value="Public">Public Data (Low Value)</option>
                  <option value="Internal">Internal Technical Documentation</option>
                  <option value="PII">Personally Identifiable Info (Names, Emails)</option>
                  <option value="Health">Medical / Health Records (Protected)</option>
                  <option value="Financial">Financial Details (Credit Cards, Accounts)</option>
                </select>
              </div>

              {/* Exposure Frequency Slider */}
              <div className="space-y-2">
                <div className="flex justify-between font-mono">
                  <span className="text-gray-400">Sharing Exposure rate:</span>
                  <span className="text-cyber-cyan font-bold">{exposureFreq}%</span>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="100" 
                  value={exposureFreq} 
                  onChange={(e) => setExposureFreq(parseInt(e.target.value))}
                  className="w-full h-1 bg-black/60 rounded-lg appearance-none cursor-pointer accent-cyber-cyan border border-cyber-border/20"
                />
              </div>

              {/* User Access Privileges */}
              <div className="space-y-1">
                <label className="block text-gray-400 font-mono">User Privilege Role:</label>
                <select 
                  value={privilege} 
                  onChange={(e) => setPrivilege(e.target.value)}
                  className="w-full bg-black/60 border border-cyber-border/20 rounded px-3 py-1.5 text-white focus:outline-none focus:border-cyber-cyan font-cyber"
                >
                  <option value="Admin">Administrator (High Trusted Account)</option>
                  <option value="Manager">Manager Profile (Standard Trust)</option>
                  <option value="Analyst">Security Analyst Profile</option>
                  <option value="Guest">Guest Account / External Partner (Untrusted)</option>
                </select>
              </div>

              {/* Access Frequency Slider */}
              <div className="space-y-2">
                <div className="flex justify-between font-mono">
                  <span className="text-gray-400">Access frequency rate:</span>
                  <span className="text-cyber-cyan font-bold">{accessFreq}%</span>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="100" 
                  value={accessFreq} 
                  onChange={(e) => setAccessFreq(parseInt(e.target.value))}
                  className="w-full h-1 bg-black/60 rounded-lg appearance-none cursor-pointer accent-cyber-cyan border border-cyber-border/20"
                />
              </div>

              {/* Sharing Channel */}
              <div className="space-y-1">
                <label className="block text-gray-400 font-mono">Transmission Channel:</label>
                <select 
                  value={channel} 
                  onChange={(e) => setChannel(e.target.value)}
                  className="w-full bg-black/60 border border-cyber-border/20 rounded px-3 py-1.5 text-white focus:outline-none focus:border-cyber-cyan font-cyber"
                >
                  <option value="Internal Network">Protected Local Network / VPN</option>
                  <option value="Slack/Teams">Corporate Messaging (Slack/Teams)</option>
                  <option value="Cloud Storage">Public Cloud Buckets (AWS S3/Drive)</option>
                  <option value="External Email">External Email SMTP Servers</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 bg-gradient-to-r from-cyber-cyan to-blue-500 text-black font-semibold font-cyber rounded hover:shadow-glow-cyan transition-all uppercase tracking-wider"
              >
                {loading ? 'Evaluating threat vector...' : 'RUN PREDICTIVE ANALYSIS'}
              </button>

            </form>
          </div>

          {result && (
            <div className="mt-6 p-4 rounded bg-black/40 border border-cyber-border/20 space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-cyber font-bold text-[10px] text-gray-400 uppercase">Predicted Risk Summary</span>
                <span className={`text-[10px] font-cyber px-2 py-0.5 rounded border uppercase ${result.risk_category === 'Critical' ? 'bg-cyber-red/10 border-cyber-red/30 text-cyber-red' : result.risk_category === 'High' ? 'bg-cyber-orange/10 border-cyber-orange/30 text-cyber-orange' : 'bg-cyber-green/10 border-cyber-green/30 text-cyber-green'}`}>
                  {result.risk_category} Risk
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-[10px] text-gray-500 font-mono">Breach Probability:</span>
                <span className={`text-xl font-cyber font-bold ${result.risk_score >= 75 ? 'text-cyber-red glow-text-red' : result.risk_score >= 45 ? 'text-cyber-orange' : 'text-cyber-green'}`}>
                  {result.risk_score}%
                </span>
              </div>
              <div className="text-[10px] text-gray-300 leading-normal">
                <span className="text-cyber-cyan font-cyber">AI Insight: </span>
                {result.prediction_summary}
              </div>
            </div>
          )}

        </div>

        {/* Right Pane: Explainable AI & Mitigation Recommendations */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* XAI Chart */}
          <div className="cyber-panel p-6 min-h-[250px] flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-4 border-b border-cyber-border/10 pb-2">
                <h2 className="text-xs font-cyber font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-cyber-cyan" />
                  Model Feature Importance Chart (XAI)
                </h2>
                <span className="text-[9px] text-gray-500 uppercase tracking-widest font-cyber">Local contribution weights</span>
              </div>

              {result ? (
                <div className="space-y-4">
                  <div className="h-[140px] w-full text-[10px] font-mono">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={formatChartData(result.feature_importance)} layout="vertical" margin={{ top: 5, right: 10, left: 95, bottom: 5 }}>
                        <XAxis type="number" stroke="#4b5563" hide />
                        <YAxis type="category" dataKey="name" stroke="#9ca3af" tickLine={false} axisLine={false} width={100} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#0d1426', borderColor: 'rgba(0, 242, 254, 0.3)', borderRadius: '6px' }}
                        />
                        <Bar dataKey="weight" fill="#00f2fe" radius={[0, 4, 4, 0]} barSize={12}>
                          {formatChartData(result.feature_importance).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index === 0 ? '#ff3b30' : index === 1 ? '#ffcc00' : '#00f2fe'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-[160px] text-gray-500 text-center text-xs">
                  Fill in sandbox risk parameters and trigger analysis to generate model feature explanation details.
                </div>
              )}
            </div>
          </div>

          {/* Recommendations checklist */}
          <div className="cyber-panel p-6 min-h-[200px]">
            <div className="flex items-center gap-2 mb-4 border-b border-cyber-border/10 pb-2">
              <CheckSquare className="w-4 h-4 text-cyber-green" />
              <h2 className="text-xs font-cyber font-bold text-white uppercase tracking-wider">AI Mitigation Action Checklist</h2>
            </div>
            
            <div className="space-y-3">
              {result ? (
                result.recommendations.map((rec, index) => (
                  <div key={index} className="flex gap-3 items-start p-3 bg-cyber-green/5 border border-cyber-green/20 rounded">
                    <ShieldCheck className="w-4 h-4 text-cyber-green shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <span className="text-[10px] font-cyber uppercase tracking-wider text-cyber-green font-semibold">ACTION ITEM #{index+1}</span>
                      <p className="text-xs text-gray-300 leading-normal">{rec}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-gray-500 text-xs gap-2">
                  <Info className="w-6 h-6 text-cyber-cyan animate-pulse" />
                  <span>No active recommendations. Execute simulator check to compile safety measures.</span>
                </div>
              )}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
