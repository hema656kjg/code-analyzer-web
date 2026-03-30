import { useState, useRef, useCallback } from "react";

// ── Helpers ──────────────────────────────────────────────────────────────────
const API = "http://localhost:3001/api";

const SEV_COLOR = { critical: "#ff4444", high: "#ff8c00", medium: "#ffd700", low: "#51cf66" };
const RISK_COLOR = { high: "#ff4444", medium: "#ff8c00", low: "#51cf66" };
const VERDICT_COLOR = { "GO": "#51cf66", "NO-GO": "#ff4444", "CONDITIONAL": "#ff8c00" };
const PRI_COLOR = { P1: "#ff4444", P2: "#ff8c00", P3: "#51cf66" };

function Badge({ label, color, bg }) {
  return (
    <span style={{
      padding: "2px 10px", borderRadius: 99, fontSize: 11, fontWeight: 700,
      letterSpacing: 0.5, textTransform: "uppercase",
      background: bg || (color + "22"), color: color || "#aaa",
      border: `1px solid ${color || "#aaa"}44`,
    }}>{label}</span>
  );
}

function StatCard({ title, value, color, sub }) {
  return (
    <div style={{
      background: "#13131f", border: "1px solid #ffffff0f", borderRadius: 14,
      padding: "20px 24px", display: "flex", flexDirection: "column", gap: 4,
    }}>
      <div style={{ color: "#666", fontSize: 11, textTransform: "uppercase", letterSpacing: 1 }}>{title}</div>
      <div style={{ color: color || "#00d4ff", fontSize: 36, fontWeight: 900, lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ color: "#555", fontSize: 12 }}>{sub}</div>}
    </div>
  );
}

// ── File Tree ─────────────────────────────────────────────────────────────────
function FileTree({ node, depth = 0 }) {
  const [open, setOpen] = useState(depth < 2);
  if (!node) return null;
  const isDir = node.type === "dir";
  return (
    <div style={{ paddingLeft: depth > 0 ? 16 : 0 }}>
      <div onClick={() => isDir && setOpen(!open)} style={{
        display: "flex", alignItems: "center", gap: 6, padding: "3px 6px",
        cursor: isDir ? "pointer" : "default", borderRadius: 4, fontSize: 13,
        color: isDir ? "#00d4ff" : "#ccc",
        background: "transparent",
      }}
        onMouseEnter={e => e.currentTarget.style.background = "#ffffff08"}
        onMouseLeave={e => e.currentTarget.style.background = "transparent"}
      >
        <span style={{ fontSize: 11 }}>{isDir ? (open ? "📂" : "📁") : "📄"}</span>
        <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{node.name}</span>
        {!isDir && node.language && <span style={{ color: "#555", fontSize: 10 }}>{node.lines}L</span>}
      </div>
      {isDir && open && node.children?.map((child, i) => (
        <FileTree key={i} node={child} depth={depth + 1} />
      ))}
    </div>
  );
}

// ── Tabs ──────────────────────────────────────────────────────────────────────
const TABS = [
  { id: "overview", label: "📊 Overview" },
  { id: "errors", label: "🐛 Errors" },
  { id: "tests", label: "🧪 Test Cases" },
  { id: "risks", label: "⚠️ Risks" },
  { id: "improvements", label: "✨ Improvements" },
];

// ── Overview Tab ──────────────────────────────────────────────────────────────
function OverviewTab({ report }) {
  const { summary, stats } = report;
  const score = summary?.productionReadinessScore ?? 0;
  const verdict = summary?.verdict || "PENDING";
  const vc = VERDICT_COLOR[verdict] || "#aaa";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Score + Verdict */}
      <div style={{
        background: "linear-gradient(135deg, #13131f, #1a1a2e)",
        border: `1px solid ${vc}44`, borderRadius: 16, padding: 32,
        display: "flex", alignItems: "center", gap: 32, flexWrap: "wrap",
      }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 72, fontWeight: 900, color: vc, lineHeight: 1 }}>{score}</div>
          <div style={{ color: "#666", fontSize: 13 }}>/ 100 Production Score</div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{
            display: "inline-block", padding: "8px 28px", borderRadius: 99,
            background: vc + "22", color: vc, border: `2px solid ${vc}`,
            fontWeight: 900, fontSize: 22, letterSpacing: 2, marginBottom: 12,
          }}>{verdict}</div>
          <div style={{ color: "#ddd", fontSize: 15, marginBottom: 8 }}>{summary?.verdictReason}</div>
          <div style={{ color: "#999", fontSize: 13, lineHeight: 1.6 }}>{summary?.executiveSummary}</div>
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
        <StatCard title="Critical Errors" value={stats.errors.bySeverity.critical} color="#ff4444" />
        <StatCard title="High Errors" value={stats.errors.bySeverity.high} color="#ff8c00" />
        <StatCard title="Medium Errors" value={stats.errors.bySeverity.medium} color="#ffd700" />
        <StatCard title="High Risks" value={stats.risks.byLevel.high} color="#ff4444" />
        <StatCard title="Test Cases" value={stats.testCases.total} color="#4ecdc4" sub={`P1: ${stats.testCases.byPriority.P1}`} />
        <StatCard title="Improvements" value={stats.improvements.total} color="#a8e6cf" />
      </div>

      {/* Production Blockers */}
      {summary?.productionBlockers?.length > 0 && (
        <div>
          <h3 style={{ color: "#ff4444", marginBottom: 12, fontSize: 15 }}>🚫 Production Blockers — Must Fix Before Go-Live</h3>
          {summary.productionBlockers.map((b, i) => (
            <div key={i} style={{
              background: "#1f0a0a", border: "1px solid #ff444433", borderRadius: 8,
              padding: "10px 16px", marginBottom: 8, color: "#ffaaaa", fontSize: 13,
            }}>
              🔴 {b}
            </div>
          ))}
        </div>
      )}

      {/* Top Priority Fixes */}
      {summary?.topPriorityFixes?.length > 0 && (
        <div>
          <h3 style={{ color: "#00d4ff", marginBottom: 12, fontSize: 15 }}>🎯 Top Priority Fixes</h3>
          {summary.topPriorityFixes.map((fix, i) => (
            <div key={i} style={{
              background: "#13131f", border: "1px solid #ffffff0f", borderRadius: 8,
              padding: "12px 16px", marginBottom: 8, display: "flex", gap: 16, alignItems: "flex-start",
            }}>
              <div style={{
                width: 28, height: 28, borderRadius: "50%", background: "#00d4ff22",
                color: "#00d4ff", fontWeight: 900, display: "flex", alignItems: "center",
                justifyContent: "center", fontSize: 13, flexShrink: 0,
              }}>{fix.rank}</div>
              <div style={{ flex: 1 }}>
                <div style={{ color: "#fff", fontWeight: 600, fontSize: 13 }}>{fix.action}</div>
                <div style={{ color: "#888", fontSize: 12, marginTop: 2 }}>{fix.impact}</div>
              </div>
              <Badge label={fix.effort} color={fix.effort === "low" ? "#51cf66" : fix.effort === "high" ? "#ff4444" : "#ff8c00"} />
            </div>
          ))}
        </div>
      )}

      {/* Strengths */}
      {summary?.strengths?.length > 0 && (
        <div>
          <h3 style={{ color: "#51cf66", marginBottom: 12, fontSize: 15 }}>✅ Strengths</h3>
          {summary.strengths.map((s, i) => (
            <div key={i} style={{
              background: "#0a1f0a", border: "1px solid #51cf6633", borderRadius: 8,
              padding: "10px 16px", marginBottom: 8, color: "#a5d6a7", fontSize: 13,
            }}>✅ {s}</div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Errors Tab ────────────────────────────────────────────────────────────────
function ErrorsTab({ errors }) {
  const [filter, setFilter] = useState("all");
  const filtered = filter === "all" ? errors : errors.filter(e => e.severity === filter);

  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {["all", "critical", "high", "medium", "low"].map(s => (
          <button key={s} onClick={() => setFilter(s)} style={{
            padding: "6px 16px", borderRadius: 99, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600,
            background: filter === s ? (SEV_COLOR[s] || "#00d4ff") : "#1a1a2e",
            color: filter === s ? "#000" : "#aaa", textTransform: "uppercase", letterSpacing: 0.5,
          }}>
            {s === "all" ? `All (${errors.length})` : `${s} (${errors.filter(e => e.severity === s).length})`}
          </button>
        ))}
      </div>
      {filtered.length === 0 && <div style={{ color: "#555", textAlign: "center", padding: 40 }}>No errors in this category 🎉</div>}
      {filtered.map((e, i) => (
        <div key={i} style={{
          background: "#13131f", border: `1px solid ${SEV_COLOR[e.severity]}33`,
          borderLeft: `3px solid ${SEV_COLOR[e.severity]}`, borderRadius: 10,
          padding: 16, marginBottom: 10,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
            <Badge label={e.severity} color={SEV_COLOR[e.severity]} />
            <Badge label={e.category} color="#666" bg="#ffffff0a" />
            <span style={{ color: "#4ecdc4", fontFamily: "monospace", fontSize: 12 }}>
              {e.file}{e.line ? `:${e.line}` : ""}
            </span>
            <span style={{ color: "#444", fontSize: 11, marginLeft: "auto" }}>{e.id}</span>
          </div>
          <div style={{ color: "#fff", fontWeight: 600, marginBottom: 4 }}>{e.title}</div>
          <div style={{ color: "#aaa", fontSize: 13, lineHeight: 1.6, marginBottom: 8 }}>{e.description}</div>
          {e.codeSnippet && (
            <pre style={{
              background: "#0a0a15", border: "1px solid #ffffff0a", borderRadius: 6,
              padding: 12, fontSize: 12, color: "#e0e0e0", overflow: "auto", marginBottom: 8,
            }}>{e.codeSnippet}</pre>
          )}
          {e.suggestion && (
            <div style={{
              background: "#0d2b1d", borderLeft: "3px solid #51cf66", borderRadius: 4,
              padding: "8px 12px", color: "#a5d6a7", fontSize: 13,
            }}>💡 Fix: {e.suggestion}</div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Test Cases Tab ────────────────────────────────────────────────────────────
function TestCasesTab({ testCases }) {
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState(null);
  const filtered = filter === "all" ? testCases : testCases.filter(t => t.priority === filter || t.type === filter);

  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {["all", "P1", "P2", "P3", "unit", "integration", "e2e", "security"].map(f => {
          const count = f === "all" ? testCases.length :
            testCases.filter(t => t.priority === f || t.type === f).length;
          return (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: "6px 14px", borderRadius: 99, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600,
              background: filter === f ? "#4ecdc4" : "#1a1a2e", color: filter === f ? "#000" : "#aaa",
              textTransform: "uppercase", letterSpacing: 0.5,
            }}>{f === "all" ? `All (${count})` : `${f} (${count})`}</button>
          );
        })}
      </div>
      {filtered.map((t, i) => (
        <div key={i} style={{
          background: "#13131f", border: "1px solid #ffffff0f", borderRadius: 10,
          marginBottom: 8, overflow: "hidden",
        }}>
          <div onClick={() => setExpanded(expanded === i ? null : i)} style={{
            display: "flex", alignItems: "center", gap: 8, padding: "14px 16px",
            cursor: "pointer", flexWrap: "wrap",
          }}>
            <span style={{ color: PRI_COLOR[t.priority], fontWeight: 700, fontSize: 12 }}>{t.priority}</span>
            <Badge label={t.type} color="#4ecdc4" bg="#4ecdc422" />
            <span style={{ color: "#fff", fontWeight: 600, fontSize: 13, flex: 1 }}>{t.title}</span>
            <span style={{ color: "#555", fontSize: 11 }}>{t.id}</span>
            <span style={{ color: "#555" }}>{expanded === i ? "▲" : "▼"}</span>
          </div>
          {expanded === i && (
            <div style={{ padding: "0 16px 16px", borderTop: "1px solid #ffffff08" }}>
              {t.module && <div style={{ color: "#888", fontSize: 12, marginTop: 8 }}>Module: <span style={{ color: "#4ecdc4" }}>{t.module}</span> {t.function && `→ ${t.function}()`}</div>}
              {t.description && <div style={{ color: "#bbb", fontSize: 13, margin: "10px 0", lineHeight: 1.6 }}>{t.description}</div>}
              {t.preconditions && (
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: "#666", fontSize: 11, textTransform: "uppercase", marginBottom: 4 }}>Preconditions</div>
                  <div style={{ color: "#aaa", fontSize: 13 }}>{t.preconditions}</div>
                </div>
              )}
              {t.steps?.length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: "#666", fontSize: 11, textTransform: "uppercase", marginBottom: 6 }}>Test Steps</div>
                  <ol style={{ paddingLeft: 20 }}>
                    {t.steps.map((s, si) => <li key={si} style={{ color: "#ccc", fontSize: 13, marginBottom: 4 }}>{s}</li>)}
                  </ol>
                </div>
              )}
              {t.testData && (
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: "#666", fontSize: 11, textTransform: "uppercase", marginBottom: 4 }}>Test Data</div>
                  <pre style={{ background: "#0a0a15", padding: 10, borderRadius: 6, fontSize: 12, color: "#e0e0e0", overflow: "auto" }}>{t.testData}</pre>
                </div>
              )}
              <div style={{ background: "#0d2b1d", borderLeft: "3px solid #51cf66", padding: "8px 12px", borderRadius: 4 }}>
                <div style={{ color: "#666", fontSize: 11, textTransform: "uppercase", marginBottom: 2 }}>Expected Result</div>
                <div style={{ color: "#a5d6a7", fontSize: 13 }}>{t.expectedResult}</div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Risks Tab ─────────────────────────────────────────────────────────────────
function RisksTab({ risks }) {
  return (
    <div>
      {["high", "medium", "low"].map(level => {
        const levelRisks = risks.filter(r => r.level === level);
        if (!levelRisks.length) return null;
        return (
          <div key={level} style={{ marginBottom: 24 }}>
            <h3 style={{ color: RISK_COLOR[level], marginBottom: 12, fontSize: 14, textTransform: "uppercase", letterSpacing: 1 }}>
              {level === "high" ? "🔴" : level === "medium" ? "🟠" : "🟡"} {level} Risk ({levelRisks.length})
            </h3>
            {levelRisks.map((r, i) => (
              <div key={i} style={{
                background: "#13131f", border: `1px solid ${RISK_COLOR[r.level]}33`,
                borderLeft: `3px solid ${RISK_COLOR[r.level]}`, borderRadius: 10, padding: 16, marginBottom: 10,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
                  <Badge label={r.category} color="#aaa" bg="#ffffff0a" />
                  <span style={{ color: "#444", fontSize: 11, marginLeft: "auto" }}>{r.id}</span>
                </div>
                <div style={{ color: "#fff", fontWeight: 600, marginBottom: 6 }}>{r.title}</div>
                <div style={{ color: "#aaa", fontSize: 13, lineHeight: 1.6, marginBottom: 8 }}>{r.description}</div>
                <div style={{ color: "#ffaa00", fontSize: 13, marginBottom: 8 }}>⚡ Production Impact: {r.impact}</div>
                {r.affectedFiles?.length > 0 && (
                  <div style={{ marginBottom: 8 }}>
                    {r.affectedFiles.map((f, fi) => (
                      <span key={fi} style={{ background: "#ffffff0a", color: "#4ecdc4", fontFamily: "monospace", fontSize: 11, padding: "2px 8px", borderRadius: 4, marginRight: 6 }}>{f}</span>
                    ))}
                  </div>
                )}
                {r.mitigation && (
                  <div style={{ background: "#0d2b1d", borderLeft: "3px solid #51cf66", borderRadius: 4, padding: "8px 12px", color: "#a5d6a7", fontSize: 13 }}>
                    🛡️ Mitigation: {r.mitigation}
                  </div>
                )}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

// ── Improvements Tab ──────────────────────────────────────────────────────────
function ImprovementsTab({ improvements }) {
  return (
    <div>
      {improvements.map((imp, i) => (
        <div key={i} style={{
          background: "#13131f", border: "1px solid #a8e6cf22",
          borderLeft: "3px solid #a8e6cf", borderRadius: 10, padding: 16, marginBottom: 10,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
            <Badge label={imp.category} color="#a8e6cf" bg="#a8e6cf11" />
            <Badge label={imp.priority} color={PRI_COLOR[imp.priority] || "#aaa"} />
            <span style={{ color: "#4ecdc4", fontFamily: "monospace", fontSize: 12 }}>{imp.file}</span>
          </div>
          <div style={{ color: "#fff", fontWeight: 600, marginBottom: 4 }}>{imp.title}</div>
          <div style={{ color: "#aaa", fontSize: 13, lineHeight: 1.6, marginBottom: 8 }}>{imp.description}</div>
          {imp.suggestion && (
            <div style={{ background: "#1a2b1a", borderLeft: "3px solid #a8e6cf", borderRadius: 4, padding: "8px 12px", color: "#c8e6c9", fontSize: 13 }}>
              💡 {imp.suggestion}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [apiKey, setApiKey] = useState("");
  const [provider, setProvider] = useState("anthropic");
  const [model, setModel] = useState("");
  const [providers, setProviders] = useState({
    anthropic: { name: "Anthropic Claude", models: [{ id: "claude-sonnet-4-20250514", label: "Claude Sonnet 4 (Recommended)" }], defaultModel: "claude-sonnet-4-20250514" },
    openai:    { name: "OpenAI",           models: [{ id: "gpt-4o", label: "GPT-4o (Recommended)" }], defaultModel: "gpt-4o" },
    google:    { name: "Google Gemini",    models: [{ id: "gemini-2.0-flash", label: "Gemini 2.0 Flash (Recommended)" }], defaultModel: "gemini-2.0-flash" },
    groq:      { name: "Groq",            models: [{ id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B (Recommended)" }], defaultModel: "llama-3.3-70b-versatile" },
  });
  const [gitUrl, setGitUrl] = useState("");
  const [gitToken, setGitToken] = useState("");
  const [branch, setBranch] = useState("main");
  const [step, setStep] = useState("input"); // input | loading | result
  const [progress, setProgress] = useState([]);
  const [progressBar, setProgressBar] = useState(0);
  const [projectInfo, setProjectInfo] = useState(null);
  const [report, setReport] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [error, setError] = useState(null);
  const [inputMode, setInputMode] = useState("git"); // git | upload
  const fileInputRef = useRef();

  const addProgress = (msg) => setProgress(p => [...p, msg]);

  const handleGitClone = async () => {
    if (!gitUrl.trim()) return setError("Please enter a Git URL");
    if (!apiKey.trim()) return setError("Please enter your Anthropic API key");
    setError(null);
    setStep("loading");
    setProgress(["🔗 Connecting to repository..."]);

    try {
      const res = await fetch(`${API}/git/clone`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: gitUrl.trim(), branch, token: gitToken || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setProjectInfo(data);
      addProgress(`✅ Cloned: ${data.totalFiles} files found`);
      await runAnalysis(data.projectId, provider, model || providers[provider]?.defaultModel);
    } catch (err) {
      setError(err.message);
      setStep("input");
    }
  };

  const handleFileUpload = async (e) => {
    const files = e.target.files;
    if (!files?.length) return;
    if (!apiKey.trim()) return setError("Please enter your Anthropic API key");
    setError(null);
    setStep("loading");
    setProgress(["📦 Uploading files..."]);

    try {
      const formData = new FormData();
      const isZip = files.length === 1 && files[0].name.endsWith(".zip");

      if (isZip) {
        formData.append("file", files[0]);
        const res = await fetch(`${API}/upload/zip`, { method: "POST", body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setProjectInfo(data);
        addProgress(`✅ Extracted: ${data.totalFiles} files found`);
        await runAnalysis(data.projectId, provider, model || providers[provider]?.defaultModel);
      } else {
        Array.from(files).forEach(f => formData.append("files", f, f.webkitRelativePath || f.name));
        const res = await fetch(`${API}/upload/files`, { method: "POST", body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setProjectInfo(data);
        addProgress(`✅ Uploaded: ${data.totalFiles} files found`);
        await runAnalysis(data.projectId, provider, model || providers[provider]?.defaultModel);
      }
    } catch (err) {
      setError(err.message);
      setStep("input");
    }
  };

  const runAnalysis = async (projectId, selectedProvider, selectedModel) => {
    addProgress("🤖 Starting AI analysis...");

    return new Promise((resolve, reject) => {
      fetch(`${API}/analyze/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, apiKey, provider: selectedProvider, model: selectedModel }),
      }).then(async (res) => {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop();

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;
            try {
              const evt = JSON.parse(line.slice(6));
              if (evt.type === "progress") {
                addProgress(`📊 ${evt.message}`);
                if (evt.total) setProgressBar(Math.round((evt.current / evt.total) * 100));
              } else if (evt.type === "generating") {
                addProgress("📝 Generating final report...");
              } else if (evt.type === "complete") {
                setReport(evt.report);
                setStep("result");
                resolve();
              } else if (evt.type === "error") {
                throw new Error(evt.message);
              }
            } catch (parseErr) {
              if (parseErr.message !== "Unexpected end of JSON input") {
                setError(parseErr.message);
                setStep("input");
                reject(parseErr);
              }
            }
          }
        }
      }).catch(reject);
    });
  };

  const handleExport = async (format) => {
    try {
      const res = await fetch(`${API}/analyze/export`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ report, format }),
      });
      const blob = await res.blob();
      const cd = res.headers.get("Content-Disposition") || "";
      const filename = cd.match(/filename="?([^"]+)"?/)?.[1] || `report.${format}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = filename; a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("Export failed: " + err.message);
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  const s = {
    app: { minHeight: "100vh", background: "#0a0a0f", color: "#e0e0e0", fontFamily: "'JetBrains Mono', 'Fira Code', monospace" },
    header: { background: "linear-gradient(135deg,#0d0d1a,#13131f)", borderBottom: "1px solid #00d4ff22", padding: "20px 32px", display: "flex", alignItems: "center", justifyContent: "space-between" },
    input: { width: "100%", background: "#13131f", border: "1px solid #ffffff15", borderRadius: 8, padding: "12px 16px", color: "#e0e0e0", fontSize: 13, outline: "none", fontFamily: "inherit" },
    btn: (color = "#00d4ff") => ({
      padding: "12px 28px", borderRadius: 8, border: "none", cursor: "pointer",
      background: color + "22", color, border: `1px solid ${color}44`,
      fontWeight: 700, fontSize: 13, letterSpacing: 0.5, fontFamily: "inherit",
    }),
  };

  return (
    <div style={s.app}>
      <div style={s.header}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 900, color: "#00d4ff", letterSpacing: -0.5 }}>
            🔍 CodeGate
          </div>
          <div style={{ fontSize: 11, color: "#555", letterSpacing: 1 }}>PRE-PRODUCTION ANALYSIS TOOL</div>
        </div>
        {step === "result" && (
          <div style={{ display: "flex", gap: 8 }}>
            {["html", "json", "excel"].map(fmt => (
              <button key={fmt} onClick={() => handleExport(fmt)} style={{ ...s.btn("#00d4ff"), padding: "8px 16px", fontSize: 11 }}>
                ⬇ {fmt.toUpperCase()}
              </button>
            ))}
            <button onClick={() => { setStep("input"); setReport(null); setProgress([]); setProjectInfo(null); }}
              style={{ ...s.btn("#ff8c00"), padding: "8px 16px", fontSize: 11 }}>
              ↩ New Analysis
            </button>
          </div>
        )}
      </div>

      {/* INPUT SCREEN */}
      {step === "input" && (
        <div style={{ maxWidth: 700, margin: "60px auto", padding: "0 24px" }}>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: "#fff", marginBottom: 8, textAlign: "center" }}>
            Pre-Production Checkpoint
          </h1>
          <p style={{ color: "#666", textAlign: "center", marginBottom: 40, fontSize: 14, lineHeight: 1.7 }}>
            Scan your codebase for errors, generate QA test cases, and assess risks<br />before pushing to production.
          </p>

          {/* Provider Selector */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ color: "#888", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 8 }}>
              AI Provider
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {Object.entries(providers).map(([key, p]) => {
                const icons = { anthropic: "🤖", openai: "🟢", google: "🔵", groq: "⚡" };
                return (
                  <button key={key} onClick={() => { setProvider(key); setModel(""); }} style={{
                    padding: "12px 16px", borderRadius: 10, border: "none", cursor: "pointer",
                    background: provider === key ? "#00d4ff15" : "#13131f",
                    color: provider === key ? "#00d4ff" : "#666",
                    border: `1px solid ${provider === key ? "#00d4ff44" : "#ffffff0f"}`,
                    fontWeight: 700, fontSize: 13, fontFamily: "inherit", textAlign: "left",
                  }}>
                    <span style={{ marginRight: 8 }}>{icons[key]}</span>{p.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Model Selector */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ color: "#888", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 6 }}>
              Model
            </label>
            <select value={model || providers[provider]?.defaultModel} onChange={e => setModel(e.target.value)}
              style={{ ...s.input, cursor: "pointer" }}>
              {providers[provider]?.models.map(m => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>

          {/* API Key */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ color: "#888", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, display: "block", marginBottom: 6 }}>
              {providers[provider]?.name} API Key
            </label>
            <input type="password"
              placeholder={
                provider === "anthropic" ? "sk-ant-..." :
                provider === "openai"    ? "sk-..." :
                provider === "google"    ? "AIza..." :
                "gsk_..."
              }
              value={apiKey} onChange={e => setApiKey(e.target.value)} style={s.input} />
          </div>

          {/* Mode Toggle */}
          <div style={{ display: "flex", gap: 8, marginBottom: 24, background: "#13131f", borderRadius: 10, padding: 4 }}>
            {["git", "upload"].map(mode => (
              <button key={mode} onClick={() => setInputMode(mode)} style={{
                flex: 1, padding: "10px", borderRadius: 8, border: "none", cursor: "pointer",
                background: inputMode === mode ? "#00d4ff22" : "transparent",
                color: inputMode === mode ? "#00d4ff" : "#666",
                fontWeight: 700, fontSize: 13, fontFamily: "inherit",
                borderBottom: inputMode === mode ? "2px solid #00d4ff" : "2px solid transparent",
              }}>
                {mode === "git" ? "🔗 Git Repository" : "📁 Upload Files"}
              </button>
            ))}
          </div>

          {inputMode === "git" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <input placeholder="https://github.com/username/repo" value={gitUrl}
                onChange={e => setGitUrl(e.target.value)} style={s.input} />
              <div style={{ display: "flex", gap: 12 }}>
                <input placeholder="Branch (default: main)" value={branch}
                  onChange={e => setBranch(e.target.value)} style={{ ...s.input, flex: 1 }} />
                <input type="password" placeholder="Access token (private repos)" value={gitToken}
                  onChange={e => setGitToken(e.target.value)} style={{ ...s.input, flex: 1 }} />
              </div>
              <button onClick={handleGitClone} style={{ ...s.btn("#00d4ff"), marginTop: 8, width: "100%", fontSize: 15 }}>
                🚀 Clone & Analyze
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div onClick={() => fileInputRef.current?.click()} style={{
                border: "2px dashed #ffffff15", borderRadius: 12, padding: 40, textAlign: "center",
                cursor: "pointer", color: "#555", transition: "all 0.2s",
              }}
                onMouseEnter={e => e.currentTarget.style.borderColor = "#00d4ff44"}
                onMouseLeave={e => e.currentTarget.style.borderColor = "#ffffff15"}
              >
                <div style={{ fontSize: 32, marginBottom: 8 }}>📦</div>
                <div style={{ color: "#aaa", fontSize: 14 }}>Drop ZIP file or click to upload</div>
                <div style={{ color: "#555", fontSize: 12, marginTop: 4 }}>Or select a folder</div>
              </div>
              <input ref={fileInputRef} type="file" accept=".zip" style={{ display: "none" }} onChange={handleFileUpload} />
              <div style={{ textAlign: "center", color: "#555", fontSize: 12 }}>— or upload folder —</div>
              <input type="file" multiple webkitdirectory="" style={{ ...s.input, cursor: "pointer" }}
                onChange={handleFileUpload} />
            </div>
          )}

          {error && (
            <div style={{ background: "#1f0a0a", border: "1px solid #ff444433", borderRadius: 8, padding: 12, marginTop: 16, color: "#ff9999", fontSize: 13 }}>
              ❌ {error}
            </div>
          )}
        </div>
      )}

      {/* LOADING SCREEN */}
      {step === "loading" && (
        <div style={{ maxWidth: 600, margin: "80px auto", padding: "0 24px", textAlign: "center" }}>
          <div style={{ fontSize: 48, marginBottom: 16, animation: "spin 2s linear infinite", display: "inline-block" }}>🔍</div>
          <style>{`@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }`}</style>
          <h2 style={{ color: "#00d4ff", marginBottom: 8 }}>Analyzing your project...</h2>
          <p style={{ color: "#666", marginBottom: 32, fontSize: 13 }}>This may take 1–3 minutes for large projects</p>
          <div style={{ background: "#13131f", borderRadius: 8, height: 6, overflow: "hidden", marginBottom: 24 }}>
            <div style={{ height: "100%", width: `${progressBar}%`, background: "linear-gradient(90deg,#00d4ff,#4ecdc4)", transition: "width 0.5s" }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 300, overflowY: "auto" }}>
            {progress.map((p, i) => (
              <div key={i} style={{ color: i === progress.length - 1 ? "#00d4ff" : "#555", fontSize: 12, textAlign: "left" }}>
                {i === progress.length - 1 ? "→ " : "✓ "}{p}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* RESULT SCREEN */}
      {step === "result" && report && (
        <div style={{ display: "flex", height: "calc(100vh - 65px)", overflow: "hidden" }}>
          {/* Sidebar - File Tree */}
          <div style={{ width: 260, background: "#0d0d1a", borderRight: "1px solid #ffffff08", overflow: "auto", padding: 16, flexShrink: 0 }}>
            <div style={{ color: "#666", fontSize: 11, textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 }}>
              Project Files ({report.meta.totalFiles})
            </div>
            {projectInfo?.tree && <FileTree node={projectInfo.tree} />}
          </div>

          {/* Main Content */}
          <div style={{ flex: 1, overflow: "auto", display: "flex", flexDirection: "column" }}>
            {/* Tabs */}
            <div style={{ display: "flex", background: "#0d0d1a", borderBottom: "1px solid #ffffff08", overflowX: "auto", flexShrink: 0 }}>
              {TABS.map(tab => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
                  padding: "14px 20px", border: "none", background: "transparent", cursor: "pointer",
                  color: activeTab === tab.id ? "#00d4ff" : "#555", fontSize: 13, fontWeight: 600,
                  borderBottom: activeTab === tab.id ? "2px solid #00d4ff" : "2px solid transparent",
                  fontFamily: "inherit", whiteSpace: "nowrap",
                }}>
                  {tab.label}
                  {tab.id === "errors" && <span style={{ marginLeft: 6, background: "#ff444433", color: "#ff4444", borderRadius: 99, padding: "1px 7px", fontSize: 10 }}>{report.errors?.length}</span>}
                  {tab.id === "tests" && <span style={{ marginLeft: 6, background: "#4ecdc433", color: "#4ecdc4", borderRadius: 99, padding: "1px 7px", fontSize: 10 }}>{report.testCases?.length}</span>}
                  {tab.id === "risks" && <span style={{ marginLeft: 6, background: "#ffd70033", color: "#ffd700", borderRadius: 99, padding: "1px 7px", fontSize: 10 }}>{report.risks?.length}</span>}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            <div style={{ flex: 1, overflow: "auto", padding: 24 }}>
              {activeTab === "overview" && <OverviewTab report={report} />}
              {activeTab === "errors" && <ErrorsTab errors={report.errors || []} />}
              {activeTab === "tests" && <TestCasesTab testCases={report.testCases || []} />}
              {activeTab === "risks" && <RisksTab risks={report.risks || []} />}
              {activeTab === "improvements" && <ImprovementsTab improvements={report.improvements || []} />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
