
import { useEffect, useState } from "react";
import {
  Activity, ArrowUpRight, Bot, BrainCircuit, CheckCircle2,
  Clock3, Copy, Download, FileText, History, LayoutDashboard,
  Menu, Play, Search, ShieldCheck, Sparkles, Trash2, Users,
  X, Zap, ChevronRight, LoaderCircle, Eye
} from "lucide-react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000";

const agents = [
  { id: "planner", name: "Planner", role: "Creates the research strategy", icon: BrainCircuit },
  { id: "research", name: "Researcher", role: "Gathers relevant information", icon: Search },
  { id: "analyst", name: "Analyst", role: "Evaluates findings and insights", icon: Activity },
  { id: "verifier", name: "Verifier", role: "Checks quality and consistency", icon: ShieldCheck },
  { id: "writer", name: "Writer", role: "Produces the final report", icon: FileText },
];

const templates = [
  {
    name: "Technology Research",
    category: "TECHNOLOGY",
    description: "Explore emerging technologies, trends and innovations.",
    prompt: "Research the latest developments in artificial intelligence, including major technologies, applications, challenges, and future trends.",
    icon: BrainCircuit,
  },
  {
    name: "Market Analysis",
    category: "BUSINESS",
    description: "Understand markets, competitors and opportunities.",
    prompt: "Analyze the current electric vehicle market, including market trends, major competitors, opportunities, challenges, and future outlook.",
    icon: Activity,
  },
  {
    name: "Academic Research",
    category: "EDUCATION",
    description: "Build a structured academic research report.",
    prompt: "Prepare an academic research report on the impact of artificial intelligence on higher education, including benefits, challenges, and future possibilities.",
    icon: FileText,
  },
  {
    name: "Business Strategy",
    category: "STRATEGY",
    description: "Develop practical business strategies and insights.",
    prompt: "Develop a business strategy for a technology startup, including target customers, market opportunities, competitive analysis, and recommendations.",
    icon: Zap,
  },
];

function duration(seconds) {
  if (seconds == null) return "—";
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  return `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;
}

function App() {
  const [task, setTask] = useState("");
  const [history, setHistory] = useState([]);
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState("all");
  const [activeNav, setActiveNav] = useState("Overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("agentops_history") || "[]");
      if (Array.isArray(saved)) setHistory(saved);
    } catch {
      setHistory([]);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("agentops_history", JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);

  const completed = history.filter((item) => item.result?.final_report).length;
  const failed = history.length - completed;
  const successRate = history.length
    ? `${Math.round((completed / history.length) * 100)}%`
    : "0%";

  const timedRuns = history.filter(
    (item) => item.result?.final_report && typeof item.durationSeconds === "number"
  );

  const average = timedRuns.length
    ? duration(timedRuns.reduce((sum, item) => sum + item.durationSeconds, 0) / timedRuns.length)
    : "—";

  const filteredHistory = history.filter((item) => {
    const matchesText = (item.task || "").toLowerCase().includes(searchTerm.toLowerCase());
    const isComplete = Boolean(item.result?.final_report);
    const matchesFilter =
      filter === "all" ||
      (filter === "completed" && isComplete) ||
      (filter === "incomplete" && !isComplete);
    return matchesText && matchesFilter;
  });

  async function runWorkflow() {
    if (!task.trim()) {
      setError("Enter a research objective to get started.");
      return;
    }

    setRunning(true);
    setError("");
    setResult(null);
    setElapsed(0);

    const started = Date.now();

    try {
      const response = await fetch(`${API_URL}/api/workflow`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: task.trim() }),
      });

      if (!response.ok) {
        const message = await response.text();
        throw new Error(message || `Request failed (${response.status})`);
      }

      const data = await response.json();
      const durationSeconds = (Date.now() - started) / 1000;

      setResult(data);
      setHistory((previous) => [
        {
          id: Date.now(),
          task: task.trim(),
          createdAt: new Date().toLocaleString(),
          durationSeconds,
          result: data,
        },
        ...previous,
      ]);
    } catch (err) {
      setError(err.message || "Unable to run workflow. Check your backend.");
    } finally {
      setRunning(false);
    }
  }

  function chooseTemplate(template) {
    setTask(template.prompt);
    setSelectedTemplate(template.name);
    setError("");
  }

  function openReport(item) {
    setTask(item.task || "");
    setResult(item.result || null);
    goTo("Reports", "reports");
  }

  function goTo(label, id) {
    setActiveNav(label);
    setMobileOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  }

  function deleteWorkflow(id) {
    if (!window.confirm("Delete this workflow from history?")) return;
    setHistory((items) => items.filter((item) => item.id !== id));
  }

  function clearHistory() {
    if (!window.confirm("Delete all workflow history?")) return;
    setHistory([]);
  }

  function exportCSV() {
    if (!history.length) {
      alert("There is no history to export.");
      return;
    }

    const headers = ["Workflow ID", "Research Objective", "Created At", "Duration", "Status"];
    const rows = history.map((item) => [
      item.id,
      item.task || "",
      item.createdAt || "",
      duration(item.durationSeconds),
      item.result?.final_report ? "Completed" : "Incomplete",
    ]);

    const escape = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csv = [headers, ...rows].map((row) => row.map(escape).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "AgentOps_Workflow_History.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function copyReport() {
    if (!result?.final_report) return;
    try {
      await navigator.clipboard.writeText(result.final_report);
      alert("Final report copied!");
    } catch {
      alert("Could not copy the report.");
    }
  }

  function exportPDF() {
    if (!result) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Allow pop-ups to export the report.");
      return;
    }

    const escapeHTML = (value) =>
      String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

    const sections = [
      ["Research Plan", result.plan],
      ["Research Findings", result.research],
      ["Analysis", result.analysis],
      ["Verification", result.verification],
      ["Final Report", result.final_report],
    ];

    printWindow.document.write(`
      <html><head><title>AgentOps AI Report</title>
      <style>
        body{font-family:Arial,sans-serif;padding:35px;color:#202033;line-height:1.65}
        h1{color:#6346d8}h2{border-bottom:1px solid #ddd;padding-bottom:8px}
        pre{white-space:pre-wrap;overflow-wrap:break-word;font:14px Arial}
        section{margin:28px 0}
      </style></head><body>
      <h1>AgentOps AI Research Report</h1>
      <p>Generated ${new Date().toLocaleString()}</p>
      ${sections.map(([title, content]) => `<section><h2>${title}</h2><pre>${escapeHTML(content || "No content available.")}</pre></section>`).join("")}
      </body></html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 400);
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><BrainCircuit size={23} /></div>
          <div className="brand-copy">
            <strong>AgentOps<span> AI</span></strong>
            <small>RESEARCH WORKSPACE</small>
          </div>
          <button className="mobile-close" onClick={() => setMobileOpen(false)}><X /></button>
        </div>

        <div className="nav-caption">WORKSPACE</div>
        <nav className="nav-list">
          <button className={activeNav === "Overview" ? "nav-link active" : "nav-link"} onClick={() => goTo("Overview", "overview")}>
            <LayoutDashboard size={18} /> Overview
          </button>
          <button className={activeNav === "Agents" ? "nav-link active" : "nav-link"} onClick={() => goTo("Agents", "agents")}>
            <Users size={18} /> Agent team
          </button>
          <button className={activeNav === "Reports" ? "nav-link active" : "nav-link"} onClick={() => goTo("Reports", result ? "reports" : "history")}>
            <FileText size={18} /> Reports
          </button>
          <button className={activeNav === "History" ? "nav-link active" : "nav-link"} onClick={() => goTo("History", "history")}>
            <History size={18} /> History
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="system-status"><span className="status-dot" /> All systems operational</div>
          <div className="version-label">AGENTOPS AI <span>V1.0</span></div>
        </div>
      </aside>

      {mobileOpen && <button className="mobile-overlay" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}

      <main className="main-area">
        <header className="topbar">
          <button className="menu-toggle" onClick={() => setMobileOpen(true)}><Menu /></button>
          <div className="topbar-path"><span>Workspace</span><ChevronRight size={14} /> Dashboard</div>
          <div className="topbar-right">
            <span className="connection-dot" />
            <span>Backend connected</span>
          </div>
        </header>

        <div className="content">
          <section className="welcome" id="overview">
            <div>
              <div className="eyebrow"><Sparkles size={14} /> AUTONOMOUS RESEARCH PLATFORM</div>
              <h1>Good to see you.</h1>
              <p>Turn complex questions into structured research with your AI agent team.</p>
            </div>
            <div className="welcome-date">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</div>
          </section>

          <section className="metrics-grid">
            <div className="metric-card">
              <div className="metric-top"><span>Total workflows</span><div className="metric-icon purple"><Activity size={18} /></div></div>
              <strong>{history.length}</strong>
              <small>All-time executions</small>
            </div>
            <div className="metric-card">
              <div className="metric-top"><span>Successful runs</span><div className="metric-icon green"><CheckCircle2 size={18} /></div></div>
              <strong>{completed}</strong>
              <small>Reports generated</small>
            </div>
            <div className="metric-card">
              <div className="metric-top"><span>Success rate</span><div className="metric-icon blue"><Zap size={18} /></div></div>
              <strong>{successRate}</strong>
              <small>Completed workflows</small>
            </div>
            <div className="metric-card">
              <div className="metric-top"><span>Average runtime</span><div className="metric-icon orange"><Clock3 size={18} /></div></div>
              <strong>{average}</strong>
              <small>{timedRuns.length ? "Successful timed runs" : "No runs recorded yet"}</small>
            </div>
          </section>

          <section className="workspace-section">
            <div className="section-heading">
              <div>
                <span className="section-kicker">GET STARTED</span>
                <h2>Create a research workflow</h2>
                <p>Describe what you want to investigate. Your agents will handle the rest.</p>
              </div>
              <span className="agent-pill"><Bot size={15} /> 5 AI AGENTS</span>
            </div>

            <div className="create-card">
              <label htmlFor="research-task">YOUR RESEARCH OBJECTIVE</label>
              <textarea
                id="research-task"
                value={task}
                onChange={(e) => { setTask(e.target.value); setSelectedTemplate(""); }}
                placeholder="e.g. Analyze how generative AI is transforming software development..."
                disabled={running}
              />
              <div className="create-footer">
                <span>{task.length} characters</span>
                <button className="run-button" onClick={runWorkflow} disabled={running}>
                  {running ? <><LoaderCircle className="spin" size={17} /> Running agents...</> : <><Play size={16} fill="currentColor" /> Run workflow <ArrowUpRight size={16} /></>}
                </button>
              </div>
              {error && <div className="error-message">{error}</div>}
              {running && (
                <div className="running-message">
                  <LoaderCircle className="spin" size={16} />
                  Agents are working on your objective. Elapsed time: {duration(elapsed)}
                </div>
              )}
            </div>
          </section>

          <section className="templates-section">
            <div className="section-heading compact-heading">
              <div>
                <h2>Start with a template</h2>
                <p>Choose a starting point, then customize your objective.</p>
              </div>
            </div>
            <div className="template-grid">
              {templates.map((template) => {
                const Icon = template.icon;
                return (
                  <button key={template.name} className={`template-card ${selectedTemplate === template.name ? "template-selected" : ""}`} onClick={() => chooseTemplate(template)} disabled={running}>
                    <div className="template-card-top">
                      <div className="template-icon"><Icon size={19} /></div>
                      <span>{template.category}</span>
                    </div>
                    <h3>{template.name}</h3>
                    <p>{template.description}</p>
                    <div className="template-link">Use template <ArrowUpRight size={15} /></div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="agents-section" id="agents">
            <div className="section-heading compact-heading">
              <div>
                <h2>Your agent team</h2>
                <p>Five specialized roles. One coordinated workflow.</p>
              </div>
              <span className="subtle-count">05 AGENTS</span>
            </div>
            <div className="agent-grid">
              {agents.map((agent, index) => {
                const Icon = agent.icon;
                return (
                  <button key={agent.id} className={`agent-card ${selectedAgent === agent.id ? "agent-selected" : ""}`} onClick={() => setSelectedAgent(selectedAgent === agent.id ? null : agent.id)}>
                    <div className="agent-card-head">
                      <div className="agent-icon"><Icon size={20} /></div>
                      <span className="agent-number">0{index + 1}</span>
                    </div>
                    <h3>{agent.name}</h3>
                    <p>{agent.role}</p>
                    {selectedAgent === agent.id && <div className="agent-detail">This agent is part of your coordinated five-stage research workflow.</div>}
                  </button>
                );
              })}
            </div>
            <p className="agent-note"><span className="status-dot" /> Agents execute sequentially through the backend workflow.</p>
          </section>

          {result && (
            <section className="report-section" id="reports">
              <div className="section-heading">
                <div>
                  <span className="section-kicker">WORKFLOW OUTPUT</span>
                  <h2>Research report</h2>
                  <p>Your latest completed multi-agent research.</p>
                </div>
                <div className="report-buttons">
                  <button className="outline-button" onClick={copyReport}><Copy size={15} /> Copy report</button>
                  <button className="outline-button" onClick={exportPDF}><Download size={15} /> Export PDF</button>
                </div>
              </div>

              <div className="report-objective">
                <span>RESEARCH OBJECTIVE</span>
                <p>{task}</p>
              </div>
              {[
                ["Research plan", result.plan, BrainCircuit],
                ["Research findings", result.research, Search],
                ["Analysis", result.analysis, Activity],
                ["Verification", result.verification, ShieldCheck],
                ["Final report", result.final_report, FileText],
              ].map(([title, content, Icon]) => (
                <article className="report-block" key={title}>
                  <h3><Icon size={17} /> {title}</h3>
                  <pre>{content || "No content available."}</pre>
                </article>
              ))}
            </section>
          )}

          <section className="history-section" id="history">
            <div className="section-heading">
              <div>
                <span className="section-kicker">YOUR ACTIVITY</span>
                <h2>Workflow history</h2>
                <p>Review previous runs and revisit generated reports.</p>
              </div>
              {history.length > 0 && (
                <div className="history-toolbar">
                  <button className="outline-button" onClick={exportCSV}><Download size={15} /> Export CSV</button>
                  <button className="outline-button delete-all" onClick={clearHistory}><Trash2 size={15} /> Clear</button>
                </div>
              )}
            </div>

            {history.length > 0 && (
              <div className="history-filters">
                <div className="history-search"><Search size={16} /><input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search workflows..." /></div>
                <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                  <option value="all">All statuses</option>
                  <option value="completed">Completed</option>
                  <option value="incomplete">Incomplete</option>
                </select>
              </div>
            )}

            {filteredHistory.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon"><History size={24} /></div>
                <h3>{history.length ? "No matching workflows" : "No workflows yet"}</h3>
                <p>{history.length ? "Try a different search or status filter." : "Your completed research workflows will appear here."}</p>
              </div>
            ) : (
              <div className="history-table">
                <div className="history-table-head">
                  <span>RESEARCH OBJECTIVE</span><span>DATE</span><span>DURATION</span><span>STATUS</span><span />
                </div>
                {filteredHistory.map((item) => (
                  <div className="history-row" key={item.id}>
                    <div className="history-task"><div className="history-file"><FileText size={17} /></div><span>{item.task}</span></div>
                    <span className="history-date">{item.createdAt}</span>
                    <span className="history-duration">{duration(item.durationSeconds)}</span>
                    <span><span className={`status-badge ${item.result?.final_report ? "success" : "incomplete"}`}>{item.result?.final_report ? "Completed" : "Incomplete"}</span></span>
                    <div className="row-actions">
                      <button title="View report" onClick={() => openReport(item)}><Eye size={16} /></button>
                      <button title="Delete workflow" onClick={() => deleteWorkflow(item.id)}><Trash2 size={16} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <footer className="page-footer">
            <span>AgentOps AI <span className="footer-dot">·</span> Multi-Agent Research Platform</span>
            <span>Built for intelligent research workflows</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
