"use client";

import { useState } from "react";
import { Copy, ChevronDown, ChevronUp, Mic, Shield } from "lucide-react";

export interface Passphrase {
  id: string;
  label: string;
  text: string;
  category: "standard" | "protocol" | "custom";
}

const PASSPHRASES: Passphrase[] = [
  // Standard biometric
  {
    id: "passport",
    label: "Classic Passport",
    text: "My voice is my passport. Verify me.",
    category: "standard",
  },
  {
    id: "identity",
    label: "Identity Declaration",
    text: "My identity is verified by my voice alone.",
    category: "standard",
  },
  // Mission-control protocol style
  {
    id: "access_code",
    label: "Access Code Protocol",
    text: "Authorization request. Voice print confirmed. Grant access.",
    category: "protocol",
  },
  {
    id: "biometric_auth",
    label: "Biometric Clearance",
    text: "Biometric authentication initiated. Voice signature active. Clearance requested.",
    category: "protocol",
  },
  {
    id: "zero_trust",
    label: "Zero Trust Protocol",
    text: "Zero trust verification. Speaker identity: confirmed. Requesting system access.",
    category: "protocol",
  },
  // Mission impossible style (name + code)
  {
    id: "mission_alpha",
    label: "Field Agent Alpha",
    text: "Agent reporting. Voice code: Alpha. One. Seven. Access granted.",
    category: "protocol",
  },
  {
    id: "mission_bravo",
    label: "Field Agent Bravo",
    text: "Identity confirmed. Code Bravo. Nine. Four. Two. Proceed.",
    category: "protocol",
  },
];

interface VoicePassphraseProps {
  onSelect?: (text: string) => void;
  compact?: boolean;
}

export default function VoicePassphrase({ onSelect, compact = false }: VoicePassphraseProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const handleCopy = async (passphrase: Passphrase) => {
    try {
      await navigator.clipboard.writeText(passphrase.text);
      setCopied(passphrase.id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // clipboard not available
    }
  };

  const handleSelect = (passphrase: Passphrase) => {
    setSelected(passphrase.id);
    onSelect?.(passphrase.text);
    handleCopy(passphrase);
  };

  const categoryColor = (cat: Passphrase["category"]) => {
    switch (cat) {
      case "standard": return "text-tf-accent border-tf-accent/30 bg-tf-accent/5";
      case "protocol": return "text-blue-400 border-blue-400/30 bg-blue-400/5";
      default: return "text-gray-400 border-gray-600/30 bg-gray-800/30";
    }
  };

  const categoryLabel = (cat: Passphrase["category"]) => {
    switch (cat) {
      case "standard": return "STD";
      case "protocol": return "OPS";
      default: return "USR";
    }
  };

  return (
    <div className="panel border border-tf-border">
      {/* Header — always visible */}
      <button
        type="button"
        onClick={() => setExpanded(v => !v)}
        className="w-full flex items-center justify-between p-3 hover:bg-tf-surface/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-tf-accent" />
          <span className="text-xs font-mono uppercase tracking-wider text-gray-400">
            Voice Passphrases
          </span>
          <span className="text-xs font-mono text-gray-600">
            — say one of these when recording
          </span>
        </div>
        {expanded ? (
          <ChevronUp className="w-3 h-3 text-gray-500" />
        ) : (
          <ChevronDown className="w-3 h-3 text-gray-500" />
        )}
      </button>

      {/* Collapsed hint — show the most iconic one */}
      {!expanded && (
        <div className="px-3 pb-3">
          <div
            className="flex items-center justify-between panel p-3 cursor-pointer hover:border-tf-accent/50 transition-colors group"
            onClick={() => handleSelect(PASSPHRASES[0])}
          >
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <Mic className="w-3 h-3 text-tf-accent flex-shrink-0" />
              <span className="text-sm font-mono text-white truncate italic">
                "{PASSPHRASES[0].text}"
              </span>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0 ml-2">
              <span className="text-xs text-gray-500 font-mono group-hover:text-tf-accent transition-colors">
                {copied === PASSPHRASES[0].id ? "copied!" : "click to copy"}
              </span>
            </div>
          </div>
          <p className="text-xs text-gray-600 font-mono mt-2 text-center">
            ↑ click to copy · expand for more options
          </p>
        </div>
      )}

      {/* Expanded list */}
      {expanded && (
        <div className="px-3 pb-3 space-y-2">
          <p className="text-xs text-gray-600 font-mono mb-3">
            Click any passphrase to copy it. Read it aloud when recording your voice sample.
            Using the same passphrase for both enrollment and verification improves match accuracy.
          </p>
          {PASSPHRASES.map((p) => (
            <div
              key={p.id}
              onClick={() => handleSelect(p)}
              className={`panel p-3 cursor-pointer transition-all hover:border-tf-accent/50 group ${
                selected === p.id ? "border-tf-accent/60 bg-tf-accent/5" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs font-mono px-1.5 py-0.5 border ${categoryColor(p.category)}`}>
                      {categoryLabel(p.category)}
                    </span>
                    <span className="text-xs text-gray-500 font-mono">{p.label}</span>
                    {selected === p.id && (
                      <span className="text-xs text-tf-accent font-mono">✓ selected</span>
                    )}
                  </div>
                  <p className="text-sm font-mono text-white italic leading-relaxed">
                    "{p.text}"
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); handleCopy(p); }}
                  className="flex-shrink-0 p-1.5 text-gray-600 hover:text-tf-accent transition-colors"
                  title="Copy to clipboard"
                >
                  <Copy className="w-3 h-3" />
                </button>
              </div>
              {copied === p.id && (
                <p className="text-xs text-tf-accent font-mono mt-1">✓ Copied to clipboard</p>
              )}
            </div>
          ))}

          <div className="panel p-3 border-dashed mt-2">
            <p className="text-xs text-gray-500 font-mono">
              💡 <span className="text-gray-400">Pro tip:</span> Use the same passphrase every time 
              for both enrollment and verification. This gives the model consistent phoneme patterns 
              and improves similarity scores.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
