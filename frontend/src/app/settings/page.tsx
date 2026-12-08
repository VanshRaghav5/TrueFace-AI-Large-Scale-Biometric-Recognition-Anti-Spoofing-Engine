"use client";

import { useState, useEffect, useCallback } from "react";
import { Save, Settings as SettingsIcon, TrendingUp, RefreshCw, CheckCircle, AlertCircle } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";

const apiBase =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:8000/api/v1";

interface ThresholdSettings {
  face_match_threshold: number;
  voice_match_threshold: number;
  face_liveness_min_confidence: number;
  face_deepfake_min_authenticity: number;
  voice_liveness_min_confidence: number;
  fusion_weight_face: number;
  fusion_weight_voice: number;
}

const DEFAULTS: ThresholdSettings = {
  face_match_threshold: 0.75,
  voice_match_threshold: 0.70,
  face_liveness_min_confidence: 0.80,
  face_deepfake_min_authenticity: 0.75,
  voice_liveness_min_confidence: 0.80,
  fusion_weight_face: 0.60,
  fusion_weight_voice: 0.40,
};

const generateDistributionData = (threshold: number) => {
  const data = [];
  for (let x = 0; x <= 1; x += 0.01) {
    const genuine = Math.exp(-Math.pow(x - 0.85, 2) / 0.02);
    const impostor = Math.exp(-Math.pow(x - 0.3, 2) / 0.03);
    data.push({ score: parseFloat(x.toFixed(2)), genuine, impostor, threshold: Math.abs(x - threshold) < 0.005 ? 1.5 : null });
  }
  return data;
};

export default function SettingsPage() {
  const [config, setConfig] = useState<ThresholdSettings>(DEFAULTS);
  const [saved, setSaved] = useState<ThresholdSettings>(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const isDirty = JSON.stringify(config) !== JSON.stringify(saved);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/settings/thresholds`);
      if (!res.ok) throw new Error("Failed to load settings");
      const data: ThresholdSettings = await res.json();
      setConfig(data);
      setSaved(data);
    } catch {
      // Backend not reachable — use defaults silently
      setConfig(DEFAULTS);
      setSaved(DEFAULTS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSave = async () => {
    setSaving(true);
    setSaveStatus("idle");
    setErrorMsg("");
    try {
      const res = await fetch(`${apiBase}/settings/thresholds`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail ?? "Save failed");
      }
      const data: ThresholdSettings = await res.json();
      setConfig(data);
      setSaved(data);
      setSaveStatus("success");
      setTimeout(() => setSaveStatus("idle"), 3000);
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "Save failed");
      setSaveStatus("error");
    } finally {
      setSaving(false);
    }
  };

  const set = (key: keyof ThresholdSettings, value: number) =>
    setConfig(prev => ({ ...prev, [key]: value }));

  const distributionData = generateDistributionData(config.face_match_threshold);

  const ThresholdSlider = ({
    label,
    fieldKey,
    description,
  }: {
    label: string;
    fieldKey: keyof ThresholdSettings;
    description?: string;
  }) => (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-sm font-mono text-gray-300">{label}</label>
        <span className={`text-sm font-mono tabular-nums ${
          config[fieldKey] !== saved[fieldKey] ? "text-yellow-400" : "text-tf-accent"
        }`}>
          {config[fieldKey].toFixed(2)}
          {config[fieldKey] !== saved[fieldKey] && (
            <span className="text-xs text-gray-500 ml-1">(unsaved)</span>
          )}
        </span>
      </div>
      {description && (
        <p className="text-xs text-gray-600 font-mono mb-2">{description}</p>
      )}
      <input
        type="range"
        min="0"
        max="1"
        step="0.01"
        value={config[fieldKey]}
        onChange={(e) => set(fieldKey, parseFloat(e.target.value))}
        className="w-full h-2 bg-tf-surface border border-tf-border appearance-none cursor-pointer
          [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4
          [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-tf-accent
          [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-tf-bg
          [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4
          [&::-moz-range-thumb]:bg-tf-accent [&::-moz-range-thumb]:border-2
          [&::-moz-range-thumb]:border-tf-bg [&::-moz-range-thumb]:rounded-none"
      />
      <div className="flex justify-between text-xs text-gray-600 font-mono mt-1">
        <span>0.00</span>
        <span className="text-gray-500">saved: {saved[fieldKey].toFixed(2)}</span>
        <span>1.00</span>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen p-6 space-y-6">
      {/* Header */}
      <div className="panel p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-tf-surface border border-tf-border flex items-center justify-center">
              <SettingsIcon className="w-6 h-6 text-tf-accent" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">SYSTEM CONFIGURATION</h1>
              <p className="text-xs text-gray-500 font-mono mt-1">DECISION POLICY THRESHOLDS AND CALIBRATION</p>
            </div>
          </div>
          <button
            onClick={fetchSettings}
            disabled={loading}
            className="btn-secondary text-xs flex items-center gap-2"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            Reload
          </button>
        </div>
      </div>

      {loading ? (
        <div className="panel p-12 text-center">
          <RefreshCw className="w-6 h-6 text-tf-accent animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500 font-mono">Loading configuration...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Threshold Controls */}
          <div className="panel p-6 space-y-6">
            <h2 className="text-sm font-mono uppercase tracking-wider text-gray-400 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-tf-accent" /> Acceptance Thresholds
            </h2>

            <div className="space-y-6">
              <ThresholdSlider
                label="Face Match (Cosine)"
                fieldKey="face_match_threshold"
                description="Minimum cosine similarity to accept a face identity match"
              />
              <ThresholdSlider
                label="Voice Match (Cosine)"
                fieldKey="voice_match_threshold"
                description="Minimum cosine similarity to accept a voice identity match"
              />
              <ThresholdSlider
                label="PAD Liveness Confidence"
                fieldKey="face_liveness_min_confidence"
                description="Minimum real-face probability from anti-spoof model"
              />
              <ThresholdSlider
                label="Deepfake Authenticity"
                fieldKey="face_deepfake_min_authenticity"
                description="Minimum authenticity score to pass deepfake gate"
              />
              <ThresholdSlider
                label="Voice Liveness Confidence"
                fieldKey="voice_liveness_min_confidence"
                description="Minimum genuine-speech probability from anti-spoof model"
              />
            </div>

            {/* Fusion Weights */}
            <div className="pt-4 border-t border-tf-border space-y-4">
              <h3 className="text-xs font-mono uppercase tracking-wider text-gray-500">
                Fusion Weights (must sum ≤ 1.0)
              </h3>
              <ThresholdSlider
                label="Face Weight"
                fieldKey="fusion_weight_face"
                description="Contribution of face score to fused identity score"
              />
              <ThresholdSlider
                label="Voice Weight"
                fieldKey="fusion_weight_voice"
                description="Contribution of voice score to fused identity score"
              />
              <div className="text-xs font-mono text-gray-500 text-right">
                Combined weight:{" "}
                <span className={
                  config.fusion_weight_face + config.fusion_weight_voice > 1.01
                    ? "text-tf-alert"
                    : "text-tf-accent"
                }>
                  {(config.fusion_weight_face + config.fusion_weight_voice).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Save button + status */}
            <div className="pt-4 border-t border-tf-border space-y-3">
              {saveStatus === "success" && (
                <div className="flex items-center gap-2 text-tf-accent text-xs font-mono panel p-3 border-tf-accent/30 bg-tf-accent/5">
                  <CheckCircle className="w-4 h-4" />
                  Configuration saved and applied to running service
                </div>
              )}
              {saveStatus === "error" && (
                <div className="flex items-center gap-2 text-tf-alert text-xs font-mono panel p-3 border-tf-alert/30 bg-tf-alert/5">
                  <AlertCircle className="w-4 h-4" />
                  {errorMsg}
                </div>
              )}
              {isDirty && saveStatus === "idle" && (
                <div className="text-xs text-yellow-400 font-mono panel p-3 border-yellow-500/30 bg-yellow-500/5">
                  ⚠ You have unsaved changes
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => { setConfig(saved); setSaveStatus("idle"); }}
                  disabled={!isDirty || saving}
                  className="btn-secondary flex-1 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Discard Changes
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving || !isDirty}
                  className="btn-primary flex-1 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <><RefreshCw className="w-4 h-4 animate-spin" /> Saving...</>
                  ) : (
                    <><Save className="w-4 h-4" /> Save Configuration</>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Score Distribution Visualization */}
          <div className="panel p-6">
            <h3 className="text-sm font-mono uppercase tracking-wider text-gray-400 mb-1">
              Score Distribution (Genuine vs Impostor)
            </h3>
            <p className="text-xs text-gray-600 font-mono mb-4">
              Dashed line shows current face match threshold ({config.face_match_threshold.toFixed(2)})
            </p>
            <ResponsiveContainer width="100%" height={380}>
              <AreaChart data={distributionData}>
                <defs>
                  <linearGradient id="genuineGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="impostorGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f97316" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                <XAxis
                  dataKey="score"
                  stroke="#6b7280"
                  style={{ fontSize: "11px", fontFamily: "monospace" }}
                  tickFormatter={(v) => v.toFixed(1)}
                />
                <YAxis stroke="#6b7280" style={{ fontSize: "11px", fontFamily: "monospace" }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#1a1a1a", border: "1px solid #2a2a2a", fontSize: "12px", fontFamily: "monospace" }}
                  formatter={(value: unknown) => typeof value === "number" ? value.toFixed(3) : String(value)}
                />
                <Area type="monotone" dataKey="genuine" stroke="#10b981" strokeWidth={2} fill="url(#genuineGradient)" name="Genuine" />
                <Area type="monotone" dataKey="impostor" stroke="#f97316" strokeWidth={2} fill="url(#impostorGradient)" name="Impostor" />
                <Line type="monotone" dataKey="threshold" stroke="#ffffff" strokeWidth={2} strokeDasharray="5 5" dot={false} connectNulls={false} name="Threshold" />
              </AreaChart>
            </ResponsiveContainer>
            <div className="mt-4 flex items-center justify-center gap-6 text-xs font-mono">
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-tf-accent" /><span className="text-gray-400">Genuine</span></div>
              <div className="flex items-center gap-2"><div className="w-3 h-3 bg-tf-alert" /><span className="text-gray-400">Impostor</span></div>
              <div className="flex items-center gap-2"><div className="w-3 h-1 bg-white" /><span className="text-gray-400">Threshold</span></div>
            </div>

            {/* Current saved values summary */}
            <div className="mt-6 panel p-4 space-y-2">
              <h4 className="text-xs font-mono uppercase tracking-wider text-gray-500 mb-3">Active Configuration</h4>
              {(Object.entries(saved) as [keyof ThresholdSettings, number][]).map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs font-mono">
                  <span className="text-gray-500">{k.replace(/_/g, " ")}</span>
                  <span className="text-tf-accent tabular-nums">{v.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
