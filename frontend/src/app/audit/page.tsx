"use client";

import { useEffect, useState, useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { ChevronDown, ChevronUp, AlertCircle, CheckCircle, Info, AlertTriangle, RefreshCw } from "lucide-react";

const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

type AuditEvent = {
  timestamp: string;
  session_id: string;
  claimed_subject_id?: string | null;
  overall_decision: string;
  reason_codes: string[];
  reason_explanations?: Array<{
    code: string;
    category: string;
    severity: "success" | "error" | "warning" | "info";
    short_message: string;
    detailed_explanation: string;
    user_action?: string;
  }>;
  primary_failure_reason?: {
    code: string;
    category: string;
    severity: "success" | "error" | "warning" | "info";
    short_message: string;
    detailed_explanation: string;
    user_action?: string;
  };
  face_similarity?: number | null;
  face_liveness?: number | null;
  face_pad_spoof?: number | null;
  voice_similarity?: number | null;
  voice_antispoof?: number | null;
  latency_ms: number;
};

export default function AuditPage() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [error, setError] = useState("");
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchEvents = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${apiBase}/audit/events?limit=50`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.detail ?? "Audit log unavailable");
      setEvents(payload.items ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Audit log unavailable");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);
  
  const getIcon = (severity: string) => {
    switch (severity) {
      case "success":
        return <CheckCircle className="w-4 h-4 text-tf-accent" />;
      case "error":
        return <AlertCircle className="w-4 h-4 text-tf-alert" />;
      case "warning":
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default:
        return <Info className="w-4 h-4 text-blue-400" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "success":
        return "border-tf-accent/30 bg-tf-accent/5";
      case "error":
        return "border-tf-alert/30 bg-tf-alert/5";
      case "warning":
        return "border-yellow-500/30 bg-yellow-500/5";
      default:
        return "border-blue-400/30 bg-blue-400/5";
    }
  };
  
  const toggleRow = (sessionId: string) => {
    setExpandedRow(expandedRow === sessionId ? null : sessionId);
  };

  const stats = useMemo(() => {
    const total = events.length;
    const allowed = events.filter(e => e.overall_decision === "allow").length;
    const blocked = total - allowed;
    const avgLatency = total > 0 
      ? Math.round(events.reduce((sum, e) => sum + e.latency_ms, 0) / total)
      : 0;
    
    return { total, allowed, blocked, avgLatency };
  }, [events]);

  const pieData = [
    { name: "Allow", value: stats.allowed, color: "#10b981" },
    { name: "Block", value: stats.blocked, color: "#f97316" },
  ];

  return (
    <div className="min-h-screen p-6 space-y-6">
      {/* Header */}
      <div className="panel p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">AUDIT LOG & FORENSICS</h1>
            <p className="text-xs text-gray-500 font-mono mt-1">
              Tamper-evident record of verification attempts, decisions, calibrated scores, and reason codes
            </p>
          </div>
          <button
            onClick={fetchEvents}
            disabled={loading}
            className="btn-secondary text-xs flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* Summary Strip with Donut Chart */}
      <div className="panel p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-center">
          <div className="text-center">
            <div className="text-3xl font-mono font-bold text-white telemetry">
              {stats.total}
            </div>
            <div className="text-xs text-gray-600 font-mono uppercase tracking-wider mt-1">
              Total Attempts
            </div>
          </div>
          
          <div className="flex justify-center">
            <ResponsiveContainer width={100} height={100}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx={50}
                  cy={50}
                  innerRadius={30}
                  outerRadius={45}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          
          <div className="text-center">
            <div className="text-3xl font-mono font-bold text-tf-accent telemetry">
              {stats.avgLatency}ms
            </div>
            <div className="text-xs text-gray-600 font-mono uppercase tracking-wider mt-1">
              Avg Latency
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <div className="text-xl font-mono font-bold text-tf-accent telemetry">
                {stats.allowed}
              </div>
              <div className="text-xs text-gray-600 font-mono">Allowed</div>
            </div>
            <div>
              <div className="text-xl font-mono font-bold text-tf-alert telemetry">
                {stats.blocked}
              </div>
              <div className="text-xs text-gray-600 font-mono">Blocked</div>
            </div>
          </div>
        </div>
      </div>

      {/* Audit Table */}
      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-tf-border text-sm">
            <thead className="bg-tf-surface text-left">
              <tr>
                <th className="px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-500">Timestamp</th>
                <th className="px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-500">Session</th>
                <th className="px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-500">Subject</th>
                <th className="px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-500">Decision</th>
                <th className="px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-500">Scores</th>
                <th className="px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-500">Reason Codes</th>
                <th className="px-4 py-3 text-xs font-mono uppercase tracking-wider text-gray-500">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-tf-border">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <div className="text-gray-600 font-mono text-sm">
                      {error || "No recent audit events recorded"}
                    </div>
                  </td>
                </tr>
              ) : events.map((event) => (
                <>
                  <tr 
                    key={event.session_id} 
                    className="hover:bg-tf-surface transition-colors cursor-pointer"
                    onClick={() => toggleRow(event.session_id)}
                  >
                    <td className="px-4 py-3 text-xs text-gray-400 font-mono">
                      {new Date(event.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-gray-500">
                      <div className="flex items-center gap-2">
                        {expandedRow === event.session_id ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                        {event.session_id.substring(0, 12)}...
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-white">
                      {event.claimed_subject_id ?? "Auto-ID"}
                    </td>
                    <td className="px-4 py-3">
                      {event.overall_decision === "allow" ? (
                        <span className="badge-verified text-xs">ALLOW</span>
                      ) : (
                        <span className="badge-denied text-xs">BLOCK</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs space-y-1">
                      {/* Visual Score Bars */}
                      {event.face_liveness != null && (
                        <div className="flex items-center gap-2">
                          <span className="text-gray-600 font-mono w-12">Real:</span>
                          <div className="flex-1 h-1 bg-tf-border">
                            <div 
                              className="h-full bg-tf-accent"
                              style={{ width: `${event.face_liveness * 100}%` }}
                            />
                          </div>
                          <span className="text-xs font-mono telemetry text-tf-accent w-12">
                            {(event.face_liveness * 100).toFixed(0)}%
                          </span>
                        </div>
                      )}
                      {event.face_pad_spoof != null && (
                        <div className="flex items-center gap-2">
                          <span className="text-gray-600 font-mono w-12">Spoof:</span>
                          <div className="flex-1 h-1 bg-tf-border">
                            <div 
                              className="h-full bg-tf-alert"
                              style={{ width: `${event.face_pad_spoof * 100}%` }}
                            />
                          </div>
                          <span className="text-xs font-mono telemetry text-tf-alert w-12">
                            {(event.face_pad_spoof * 100).toFixed(0)}%
                          </span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-mono text-gray-500">
                        {event.reason_codes.length} reason{event.reason_codes.length !== 1 ? 's' : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono telemetry text-gray-400">
                      {event.latency_ms}ms
                    </td>
                  </tr>
                  
                  {/* Expandable Details Row */}
                  {expandedRow === event.session_id && (
                    <tr key={`${event.session_id}-details`}>
                      <td colSpan={7} className="px-4 py-6 bg-tf-surface/50">
                        <div className="space-y-4 max-w-5xl">
                          {/* Decision Summary */}
                          <div className={`panel p-4 border-2 ${event.overall_decision === "allow" ? "border-tf-accent" : "border-tf-alert"}`}>
                            <div className="flex items-center gap-3">
                              {event.overall_decision === "allow" ? (
                                <CheckCircle className="w-6 h-6 text-tf-accent" />
                              ) : (
                                <AlertCircle className="w-6 h-6 text-tf-alert" />
                              )}
                              <div>
                                <h3 className={`text-lg font-bold font-mono ${event.overall_decision === "allow" ? "text-tf-accent" : "text-tf-alert"}`}>
                                  {event.overall_decision === "allow" ? "✅ ACCESS GRANTED" : "❌ ACCESS DENIED"}
                                </h3>
                                <p className="text-xs text-gray-400 font-mono mt-1">
                                  Session: {event.session_id} | Latency: {event.latency_ms}ms
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Primary Failure Reason */}
                          {event.primary_failure_reason && event.overall_decision !== "allow" && (
                            <div className={`panel p-4 ${getSeverityColor(event.primary_failure_reason.severity)} border-2`}>
                              <div className="flex items-start gap-3">
                                <div className="mt-1">{getIcon(event.primary_failure_reason.severity)}</div>
                                <div className="flex-1">
                                  <h4 className="text-sm font-bold text-white mb-2">
                                    Primary Failure: {event.primary_failure_reason.short_message}
                                  </h4>
                                  <p className="text-xs text-gray-300 mb-2">
                                    {event.primary_failure_reason.detailed_explanation}
                                  </p>
                                  {event.primary_failure_reason.user_action && (
                                    <div className="panel p-2 border-dashed mt-2">
                                      <p className="text-xs text-gray-400">
                                        💡 {event.primary_failure_reason.user_action}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* All Verification Details */}
                          {event.reason_explanations && event.reason_explanations.length > 0 && (
                            <div className="panel p-4">
                              <h4 className="text-xs font-mono uppercase tracking-wider text-gray-400 mb-3">
                                Verification Details ({event.reason_explanations.length} checks)
                              </h4>
                              <div className="space-y-2">
                                {event.reason_explanations.map((reason, idx) => (
                                  <div
                                    key={idx}
                                    className={`panel p-3 ${getSeverityColor(reason.severity)} border`}
                                  >
                                    <div className="flex items-start gap-2">
                                      <div className="mt-0.5">{getIcon(reason.severity)}</div>
                                      <div className="flex-1">
                                        <div className="flex items-center justify-between mb-1">
                                          <h5 className="text-xs font-bold text-white">
                                            {reason.short_message}
                                          </h5>
                                          <span className="text-xs font-mono text-gray-500 uppercase">
                                            {reason.category}
                                          </span>
                                        </div>
                                        <p className="text-xs text-gray-400">
                                          {reason.detailed_explanation}
                                        </p>
                                        {reason.user_action && reason.severity !== "success" && (
                                          <div className="mt-2 pt-2 border-t border-gray-800">
                                            <p className="text-xs text-gray-500 font-mono">
                                              💡 {reason.user_action}
                                            </p>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Biometric Scores */}
                          <div className="panel p-4">
                            <h4 className="text-xs font-mono uppercase tracking-wider text-gray-400 mb-3">
                              Biometric Scores
                            </h4>
                            <div className="grid grid-cols-2 gap-3 text-xs">
                              {event.face_similarity != null && (
                                <div>
                                  <span className="text-gray-500 font-mono">Face Similarity:</span>
                                  <span className="ml-2 font-mono telemetry text-white">
                                    {(event.face_similarity * 100).toFixed(1)}%
                                  </span>
                                </div>
                              )}
                              {event.face_liveness != null && (
                                <div>
                                  <span className="text-gray-500 font-mono">Liveness:</span>
                                  <span className="ml-2 font-mono telemetry text-tf-accent">
                                    {(event.face_liveness * 100).toFixed(1)}%
                                  </span>
                                </div>
                              )}
                              {event.voice_similarity != null && (
                                <div>
                                  <span className="text-gray-500 font-mono">Voice Similarity:</span>
                                  <span className="ml-2 font-mono telemetry text-white">
                                    {(event.voice_similarity * 100).toFixed(1)}%
                                  </span>
                                </div>
                              )}
                              {event.voice_antispoof != null && (
                                <div>
                                  <span className="text-gray-500 font-mono">Voice Antispoof:</span>
                                  <span className="ml-2 font-mono telemetry text-tf-accent">
                                    {(event.voice_antispoof * 100).toFixed(1)}%
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Footer */}
      <div className="text-center text-xs text-gray-600 font-mono">
        © {new Date().getFullYear()} TrueFace AI-X. All rights reserved.
      </div>
    </div>
  );
}
