// src/components/AISettingsModal.jsx
import React, { useState } from "react";
import toast from "react-hot-toast";
import { getAIConfig, saveAIConfig, testAIConnection } from "../services/aiEngine";
import { IconSparkles, IconX } from "./Icons";

const AISettingsModal = ({ onClose, onConfigChange }) => {
  const initial = getAIConfig();
  const [provider, setProvider] = useState(initial.provider || "simulation");
  const [apiKey, setApiKey] = useState(initial.apiKey || "");
  const [model, setModel] = useState(initial.model || "");
  const [autoStream, setAutoStream] = useState(Boolean(initial.autoStream));
  const [testing, setTesting] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    const saved = saveAIConfig({
      provider,
      apiKey: apiKey.trim(),
      model: model.trim(),
      autoStream,
    });
    if (provider !== "simulation" && apiKey.trim()) {
      setTesting(true);
      const ok = await testAIConnection();
      setTesting(false);
      if (ok) {
        toast.success("ConnectAI connected to live LLM!");
      } else {
        toast("Saved! Couldn't verify key right now — Smart Simulation fallback remains active.", { icon: "⚡" });
      }
    } else {
      toast.success("ConnectAI settings updated");
    }
    if (onConfigChange) onConfigChange(saved);
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="badge badge-indigo" style={{ padding: "6px 8px" }}>
              <IconSparkles size={16} />
            </span>
            <div>
              <h3 style={{ margin: 0, fontSize: 17 }}>ConnectAI Engine Settings</h3>
              <p style={{ margin: 0, fontSize: 12.5, color: "var(--text-muted)" }}>
                Powers live feed simulation, post polishing, icebreakers & mentor matching
              </p>
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost" aria-label="Close">
            <IconX />
          </button>
        </div>

        <form onSubmit={handleSave}>
          <label style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-secondary)" }}>Engine Mode</label>
          <select
            className="input-box"
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
          >
            <option value="simulation">Built-in Smart Simulation (Zero Config — Recommended)</option>
            <option value="gemini">Google Gemini API Key + Smart Fallback</option>
            <option value="openai">OpenAI API Key + Smart Fallback</option>
          </select>

          {provider !== "simulation" && (
            <>
              <label style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-secondary)" }}>
                {provider === "gemini" ? "Gemini API Key" : "OpenAI API Key"}
              </label>
              <input
                type="password"
                className="input-box"
                placeholder={provider === "gemini" ? "AIza..." : "sk-..."}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />

              <label style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-secondary)" }}>
                Model Name (Optional)
              </label>
              <input
                type="text"
                className="input-box"
                placeholder={provider === "gemini" ? "gemini-2.5-flash" : "gpt-4o-mini"}
                value={model}
                onChange={(e) => setModel(e.target.value)}
              />
            </>
          )}

          <div
            className="surface-subtle"
            style={{
              padding: "12px 14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: 18,
            }}
          >
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>Auto-Stream Live Activity</div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                Periodically injects fresh alumni posts, likes & replies into your feed
              </div>
            </div>
            <input
              type="checkbox"
              checked={autoStream}
              onChange={(e) => setAutoStream(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: "var(--primary)", cursor: "pointer" }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={testing}>
              {testing ? "Testing Key..." : "Save Engine Config"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AISettingsModal;
