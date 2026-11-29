"use client";

import { AlertCircle, CheckCircle, Info, AlertTriangle, XCircle } from "lucide-react";

interface ReasonExplanation {
  code: string;
  category: string;
  severity: "success" | "error" | "warning" | "info";
  short_message: string;
  detailed_explanation: string;
  user_action?: string;
}

interface ReasonExplanationProps {
  reasons: ReasonExplanation[];
  primaryReason?: ReasonExplanation;
  decision: string;
}

export default function ReasonExplanation({ reasons, primaryReason, decision }: ReasonExplanationProps) {
  const getIcon = (severity: string) => {
    switch (severity) {
      case "success":
        return <CheckCircle className="w-5 h-5 text-tf-accent" />;
      case "error":
        return <XCircle className="w-5 h-5 text-tf-alert" />;
      case "warning":
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      default:
        return <Info className="w-5 h-5 text-blue-400" />;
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

  const getDecisionMessage = () => {
    switch (decision) {
      case "allow":
        return {
          title: "✅ ACCESS GRANTED",
          message: "All verification checks passed successfully.",
          color: "text-tf-accent",
        };
      case "block":
        return {
          title: "❌ ACCESS DENIED",
          message: "Verification failed. See details below.",
          color: "text-tf-alert",
        };
      case "step_up":
        return {
          title: "⚠️ ADDITIONAL VERIFICATION REQUIRED",
          message: "Partial verification successful. Additional factors needed.",
          color: "text-yellow-500",
        };
      default:
        return {
          title: "❓ VERIFICATION ERROR",
          message: "An error occurred during verification.",
          color: "text-gray-400",
        };
    }
  };

  const decisionInfo = getDecisionMessage();

  return (
    <div className="space-y-4">
      {/* Overall Decision */}
      <div className={`panel p-6 border-2 ${decision === "allow" ? "border-tf-accent" : decision === "block" ? "border-tf-alert" : "border-yellow-500"}`}>
        <h3 className={`text-xl font-bold font-mono ${decisionInfo.color} mb-2`}>
          {decisionInfo.title}
        </h3>
        <p className="text-sm text-gray-400">{decisionInfo.message}</p>
      </div>

      {/* Primary Failure Reason (if blocked/step_up) */}
      {primaryReason && decision !== "allow" && (
        <div className={`panel p-6 ${getSeverityColor(primaryReason.severity)} border-2`}>
          <div className="flex items-start gap-3">
            <div className="mt-1">{getIcon(primaryReason.severity)}</div>
            <div className="flex-1">
              <h4 className="text-base font-bold text-white mb-2">
                Primary Issue: {primaryReason.short_message}
              </h4>
              <p className="text-sm text-gray-300 mb-3">
                {primaryReason.detailed_explanation}
              </p>
              {primaryReason.user_action && (
                <div className="panel p-3 border-dashed">
                  <p className="text-xs font-mono text-gray-400 uppercase tracking-wider mb-1">
                    What You Can Do:
                  </p>
                  <p className="text-sm text-gray-300">{primaryReason.user_action}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* All Verification Steps */}
      <div className="panel p-6">
        <h4 className="text-sm font-mono uppercase tracking-wider text-gray-400 mb-4">
          Verification Details
        </h4>
        <div className="space-y-3">
          {reasons.map((reason, index) => (
            <div
              key={index}
              className={`panel p-4 ${getSeverityColor(reason.severity)} border`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5">{getIcon(reason.severity)}</div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h5 className="text-sm font-bold text-white">
                      {reason.short_message}
                    </h5>
                    <span className="text-xs font-mono text-gray-500 uppercase">
                      {reason.category}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mb-2">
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

      {/* Quick Tips */}
      {decision !== "allow" && (
        <div className="panel p-4 border-dashed">
          <p className="text-xs font-mono uppercase tracking-wider text-gray-500 mb-2">
            💡 Quick Tips for Better Verification:
          </p>
          <ul className="text-xs text-gray-400 space-y-1 ml-4 list-disc">
            <li>Ensure good lighting conditions (avoid backlighting)</li>
            <li>Face the camera directly with no obstructions</li>
            <li>Remove glasses, hats, or accessories if possible</li>
            <li>Use clear, high-quality images</li>
            <li>Record audio in a quiet environment</li>
            <li>Verify you're enrolled in the system before authenticating</li>
          </ul>
        </div>
      )}
    </div>
  );
}
