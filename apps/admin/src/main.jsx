import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { CheckCircle, FileQuestion, ShieldAlert, Trash2, Users, XCircle } from "lucide-react";
import "./styles.css";

const API = "http://localhost:4000";

function App() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("admin@example.com");
  const [password, setPassword] = useState("admin123");
  const [tab, setTab] = useState("pending");
  const [videos, setVideos] = useState([]);
  const [selected, setSelected] = useState(null);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [requests, setRequests] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [error, setError] = useState("");

  async function call(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {})
      }
    });
    const data = response.status === 204 ? null : await response.json();
    if (!response.ok) throw new Error(data?.error || "Errore API");
    return data;
  }

  async function login(event) {
    event.preventDefault();
    try {
      setError("");
      const data = await call("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
      setToken(data.token);
    } catch (err) {
      setError(err.message);
    }
  }

  async function refresh() {
    if (!token) return;
    if (tab === "pending" || tab === "all") {
      const data = await call(`/admin/videos${tab === "pending" ? "?status=pending" : ""}`);
      setVideos(data.videos);
    }
    if (tab === "users") setUsers((await call("/admin/users")).users);
    if (tab === "reports") setReports((await call("/admin/reports")).reports);
    if (tab === "requests") setRequests((await call("/requests")).requests);
    if (tab === "transactions") setTransactions((await call("/admin/transactions")).transactions);
    if (tab === "payouts") setPayouts((await call("/admin/payouts")).payouts);
  }

  useEffect(() => {
    refresh().catch((err) => setError(err.message));
  }, [token, tab]);

  async function openVideo(video) {
    const data = await call(`/admin/videos/${video.id}`);
    setSelected(data);
  }

  async function moderate(id, action) {
    await call(`/admin/videos/${id}/${action}`, { method: "POST", body: JSON.stringify({ reason: "Non rispetta la regola: deve spiegare qualcosa." }) });
    setSelected(null);
    refresh();
  }

  async function removeVideo(id) {
    await call(`/admin/videos/${id}`, { method: "DELETE" });
    setSelected(null);
    refresh();
  }

  if (!token) {
    return (
      <main className="login">
        <section className="login-panel">
          <h1>Explain Admin</h1>
          <p>Moderazione, fonti e qualita prima di tutto.</p>
          <form onSubmit={login}>
            <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="email" />
            <input value={password} onChange={(event) => setPassword(event.target.value)} placeholder="password" type="password" />
            {error ? <strong className="error">{error}</strong> : null}
            <button type="submit">Entra</button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="app">
      <aside>
        <h1>Explain</h1>
        <button className={tab === "pending" ? "active" : ""} onClick={() => setTab("pending")}><ShieldAlert size={18} /> Pending</button>
        <button className={tab === "all" ? "active" : ""} onClick={() => setTab("all")}><FileQuestion size={18} /> Video</button>
        <button className={tab === "users" ? "active" : ""} onClick={() => setTab("users")}><Users size={18} /> Utenti</button>
        <button className={tab === "requests" ? "active" : ""} onClick={() => setTab("requests")}><FileQuestion size={18} /> Richieste</button>
        <button className={tab === "transactions" ? "active" : ""} onClick={() => setTab("transactions")}><FileQuestion size={18} /> Supporti</button>
        <button className={tab === "payouts" ? "active" : ""} onClick={() => setTab("payouts")}><FileQuestion size={18} /> Payout</button>
        <button className={tab === "reports" ? "active" : ""} onClick={() => setTab("reports")}><ShieldAlert size={18} /> Report</button>
      </aside>
      <section className="content">
        {error ? <div className="notice">{error}</div> : null}
        {(tab === "pending" || tab === "all") && (
          <div className="grid">
            <section className="panel">
              <h2>{tab === "pending" ? "Video in revisione" : "Tutti i video"}</h2>
              <table>
                <thead><tr><th>Titolo</th><th>Categoria</th><th>Stato</th><th>Autore</th></tr></thead>
                <tbody>
                  {videos.map((video) => (
                    <tr key={video.id} onClick={() => openVideo(video)}>
                      <td>{video.title}</td>
                      <td>{video.category}</td>
                      <td><span className={`status ${video.status}`}>{video.status}</span></td>
                      <td>@{video.username}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <VideoDetail selected={selected} onApprove={moderate} onReject={moderate} onDelete={removeVideo} />
          </div>
        )}
        {tab === "users" && <Rows title="Utenti" rows={users} columns={["username", "display_name", "role", "reputation_score"]} />}
        {tab === "requests" && <Rows title="Richieste Spiegatemi" rows={requests} columns={["title", "category", "vote_count", "status"]} />}
        {tab === "transactions" && <Rows title="Storico supporti e wallet" rows={transactions} columns={["type", "username", "video_title", "gross_amount", "platform_fee_amount", "creator_net_amount", "status"]} />}
        {tab === "payouts" && <Rows title="Payout creator mock" rows={payouts} columns={["username", "amount", "currency", "status", "provider"]} />}
        {tab === "reports" && <Rows title="Report qualita" rows={reports} columns={["type", "count", "status"]} />}
      </section>
    </main>
  );
}

function VideoDetail({ selected, onApprove, onReject, onDelete }) {
  if (!selected) {
    return <section className="panel detail"><h2>Dettaglio</h2><p>Seleziona un video per vedere controlli automatici, fonti e segnali.</p></section>;
  }
  const latest = selected.checks?.[0];
  const parsed = latest
    ? ["originality_json", "explanation_json", "safety_json", "advertising_json", "source_json"].map((key) => [key, JSON.parse(latest[key])])
    : [];
  return (
    <section className="panel detail">
      <h2>{selected.video.title}</h2>
      <p className="muted">@{selected.video.username} - {selected.video.category}</p>
      <p>{selected.video.description_internal}</p>
      <p><strong>Fonte:</strong> {selected.video.source_text}</p>
      <div className="actions">
        <button onClick={() => onApprove(selected.video.id, "approve")}><CheckCircle size={18} /> Approva</button>
        <button className="danger" onClick={() => onReject(selected.video.id, "reject")}><XCircle size={18} /> Rifiuta</button>
        <button className="ghost" onClick={() => onDelete(selected.video.id)}><Trash2 size={18} /> Elimina</button>
      </div>
      <div className="checks">
        {parsed.map(([key, value]) => (
          <article key={key}>
            <h3>{key.replace("_json", "")}</h3>
            <pre>{JSON.stringify(value, null, 2)}</pre>
          </article>
        ))}
      </div>
    </section>
  );
}

function Rows({ title, rows, columns }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      <table>
        <thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id || index}>{columns.map((column) => <td key={column}>{String(row[column] ?? "")}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

createRoot(document.getElementById("root")).render(<App />);
