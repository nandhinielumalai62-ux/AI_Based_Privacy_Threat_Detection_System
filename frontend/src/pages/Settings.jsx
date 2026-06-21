import React, { useState } from 'react';
import { Shield, Eye, EyeOff, Save, CheckCircle, RefreshCw, Sliders, Bell } from 'lucide-react';

export default function Settings() {
  const [anomalyThreshold, setAnomalyThreshold] = useState(-0.15);
  const [autoMask, setAutoMask] = useState(true);
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setShowConfirm(true);
      setTimeout(() => setShowConfirm(false), 2000);
    }, 800);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="border-b border-cyber-border/20 pb-4">
        <h1 className="text-xl font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Sliders className="w-5 h-5 text-cyber-cyan" />
          System Security Settings
        </h1>
        <p className="text-xs text-gray-400 mt-1">Configure global AI models parameters, threshold values, and notification feeds.</p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Model Thresholds */}
        <div className="cyber-panel p-6 space-y-4">
          <h2 className="text-xs font-cyber font-bold text-white uppercase tracking-wider border-b border-cyber-border/10 pb-2">
            AI Anomaly Parameters
          </h2>

          <div className="space-y-4 text-xs">
            {/* Anomaly Slider */}
            <div className="space-y-2">
              <div className="flex justify-between font-mono">
                <span className="text-gray-300">Isolation Forest Contamination Threshold:</span>
                <span className="text-cyber-cyan font-bold font-cyber">{anomalyThreshold.toFixed(2)}</span>
              </div>
              <input 
                type="range" 
                min="-0.4" 
                max="0.1" 
                step="0.05" 
                value={anomalyThreshold} 
                onChange={(e) => setAnomalyThreshold(parseFloat(e.target.value))}
                className="w-full h-1 bg-black/60 rounded-lg appearance-none cursor-pointer accent-cyber-cyan border border-cyber-border/20"
              />
              <p className="text-[10px] text-gray-500 leading-normal">
                Adjusts the sensitivity of the behavioral anomaly detector. Lower values represent stricter outlier flagging (higher threshold requirement). Default is -0.15.
              </p>
            </div>
          </div>
        </div>

        {/* Global Policy Toggles */}
        <div className="cyber-panel p-6 space-y-4">
          <h2 className="text-xs font-cyber font-bold text-white uppercase tracking-wider border-b border-cyber-border/10 pb-2">
            Automation Policies
          </h2>

          <div className="space-y-4 text-xs">
            {/* Auto Redaction Toggle */}
            <label className="flex justify-between items-center p-3 bg-black/30 rounded border border-cyber-border/5 cursor-pointer">
              <div className="space-y-0.5">
                <span className="font-semibold text-white block">Auto Masking Enforcement</span>
                <span className="text-[9px] text-gray-500">Automatically apply default masking policies on scanner upload.</span>
              </div>
              <input 
                type="checkbox" 
                checked={autoMask} 
                onChange={(e) => setAutoMask(e.target.checked)} 
                className="w-4 h-4 accent-cyber-cyan rounded"
              />
            </label>

            {/* Notifications Toggle */}
            <label className="flex justify-between items-center p-3 bg-black/30 rounded border border-cyber-border/5 cursor-pointer">
              <div className="space-y-0.5">
                <span className="font-semibold text-white block">Real-time SOC Notifications</span>
                <span className="text-[9px] text-gray-500">Trigger UI dashboard popups when an anomaly threat is scored.</span>
              </div>
              <input 
                type="checkbox" 
                checked={alertsEnabled} 
                onChange={(e) => setAlertsEnabled(e.target.checked)} 
                className="w-4 h-4 accent-cyber-cyan rounded"
              />
            </label>
          </div>
        </div>

        {/* Save button & confirm */}
        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-gradient-to-r from-cyber-cyan to-blue-500 text-black font-semibold font-cyber text-xs rounded hover:shadow-glow-cyan transition-all uppercase tracking-wider flex items-center gap-2"
          >
            {saving ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                SAVING PARAMS...
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                SAVE CONFIGURATION
              </>
            )}
          </button>

          {showConfirm && (
            <div className="text-cyber-green text-xs font-cyber flex items-center gap-1.5 animate-fade-in">
              <CheckCircle className="w-4 h-4" />
              SETTINGS SUCCESSFULLY UPDATED
            </div>
          )}
        </div>
      </form>

    </div>
  );
}
