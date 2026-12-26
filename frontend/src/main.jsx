import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const PRICE = 150;
const when = (s) => new Date(s).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const rs = (n) => "₹" + n.toLocaleString("en-IN");
const uid = () => crypto.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2);

async function api(path, options) {
  const res = await fetch("/api" + path, { headers: { "Content-Type": "application/json" }, ...options });
  const data = await res.json().catch(() => ({ error: "Server is waking up. Try again in a minute." }));
  if (!res.ok || data.error) throw new Error(data.error);
  return data;
}

function useLoad(path) {
  const [state, set] = useState({});
  const load = () => api(path).then((data) => set({ data })).catch((e) => set({ error: e.message }));
  useEffect(() => { set({}); load(); }, [path]);
  return { ...state, load };
}
const Status = ({ error }) => <p className={error ? "error" : "muted"} role="status">{error || "Loading… the first visit can take a minute."}</p>;

function Movies() {
  const { data, error } = useLoad("/movies");
  if (!data) return <Status error={error} />;
  return <>
    <h1>Choose tonight’s story</h1>
    <p className="muted">₹150 a seat. Book four or more and save 15%.</p>
    <div className="films">{data.movies.map((m, i) =>
      <article key={m.id} className={m.started ? "film closed" : "film"}>
        <div className={"poster p" + (i % 5)}><span>{m.title}</span></div>
        <h2>{m.title}</h2>
        <p className="muted">{m.genre}<br />{m.duration} min<br />{when(m.show_time)}</p>
        {m.started ? <b>Show started</b> : <a className="btn" href={"#/movie/" + m.id}>{m.available ? `Pick seats (${m.available} left)` : "Sold out"}</a>}
      </article>)}
    </div>
  </>;
}

function Seats({ id }) {
  const { data, error, load } = useLoad(`/movies/${id}/seats`);
  const [picked, setPicked] = useState([]);
  const [who, setWho] = useState({ name: localStorage.name || "", email: localStorage.email || "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  if (!data) return <Status error={error} />;
  const { movie, seats } = data;
  const sub = picked.length * PRICE, off = picked.length >= 4 ? sub * 0.15 : 0;

  const toggle = (n) => {
    setMsg("");
    if (picked.includes(n)) setPicked(picked.filter((x) => x !== n));
    else if (picked.length === 6) setMsg("You can book up to six seats at a time.");
    else setPicked([...picked, n]);
  };
  async function book(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setMsg("");
    const body = { ...who, movie_id: movie.id, seats: [...picked].sort() };
    // Same selection reuses the same key, even after a refresh, so it books only once.
    const slot = "pending:" + JSON.stringify(body);
    const request_id = sessionStorage.getItem(slot) || uid();
    sessionStorage.setItem(slot, request_id);
    try {
      const r = await api("/bookings", { method: "POST", body: JSON.stringify({ ...body, request_id }) });
      sessionStorage.removeItem(slot);
      Object.assign(localStorage, who);
      location.hash = "#/booking/" + r.booking.booking_id;
    } catch (err) {
      setMsg(err.message); setPicked([]); load(); setBusy(false);
    }
  }
  return <>
    <h1>{movie.title}</h1>
    <p className="muted">{when(movie.show_time)}</p>
    <div className="hall">
      <section>
        <div className="screen">Screen</div>
        <div className="grid">{seats.map((s) => {
          const state = s.status === "BOOKED" ? "booked" : picked.includes(s.number) ? "selected" : "";
          return <button key={s.number} className={"seat " + state} disabled={state === "booked" || movie.started || busy}
            aria-pressed={state === "selected"} aria-label={`Seat ${s.number} ${state || "available"}`} onClick={() => toggle(s.number)}>{s.number}</button>;
        })}</div>
        <div className="legend"><i className="seat" />Available<i className="seat selected" />Selected<i className="seat booked" />Booked</div>
      </section>
      <form className="panel" onSubmit={book}>
        <h2>Your booking</h2>
        <p>{picked.length ? picked.join(", ") : "Tap a seat to begin."}</p>
        <dl><dt>Ticket price</dt><dd>{rs(sub)}</dd><dt>Discount (15%)</dt><dd>−{rs(off)}</dd><dt className="sum">To pay</dt><dd className="sum">{rs(sub - off)}</dd></dl>
        <input required minLength="2" maxLength="80" placeholder="Your name" aria-label="Your name" value={who.name} onChange={(e) => setWho({ ...who, name: e.target.value })} />
        <input required type="email" placeholder="Email" aria-label="Email" value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} />
        <button className="btn" disabled={!picked.length || busy || movie.started}>{busy ? "Reserving…" : "Reserve seats"}</button>
        {movie.started && <p className="error">This show has already started.</p>}
        {msg && <p className="error" role="alert">{msg}</p>}
      </form>
    </div>
  </>;
}

function Ticket({ b, children }) {
  const rows = [["User", b.user.name], ["Show time", when(b.show_time)], ["Seats", b.seats.join(", ")], ["Ticket price", rs(b.ticket_price)], ["Discount", rs(b.discount)], ["Final amount", rs(b.total)]];
  return <article className="ticket">
    <header><h2>{b.movie}</h2><span className={"badge " + b.status}>{b.status}</span></header>
    <dl>{rows.map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</dl>
    <footer><b>{b.booking_id}</b>{children}</footer>
  </article>;
}

function Confirmation({ id }) {
  const { data, error } = useLoad("/bookings/" + id);
  if (!data) return <Status error={error} />;
  return <>
    <h1>{data.booking.status === "CONFIRMED" ? "Booking confirmed" : "Booking cancelled"}</h1>
    <Ticket b={data.booking}><a href="#/history">View all bookings</a></Ticket>
  </>;
}

function History() {
  const [email, setEmail] = useState(localStorage.email || "");
  const [list, setList] = useState(null);
  const [msg, setMsg] = useState("");
  const load = () => api(`/users/${encodeURIComponent(email)}/bookings`).then((d) => { setList(d.bookings); setMsg(""); }).catch((e) => { setList(null); setMsg(e.message); });
  useEffect(() => { if (email) load(); }, []);
  const cancel = (id) => api("/bookings/" + id, { method: "DELETE" }).then(load).catch((e) => setMsg(e.message));
  return <>
    <h1>Booking history</h1>
    <form className="search" onSubmit={(e) => { e.preventDefault(); load(); }}>
      <input required type="email" placeholder="Email used to book" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button className="btn">Show bookings</button>
    </form>
    {msg && <p className="error" role="alert">{msg}</p>}
    {list?.length === 0 && <p>No bookings yet. <a href="#/">Pick a movie</a>.</p>}
    <div className="tickets">{list?.map((b) => <Ticket key={b.booking_id} b={b}>
      {b.status === "CONFIRMED" && <button className="link" onClick={() => cancel(b.booking_id)}>Cancel booking</button>}
    </Ticket>)}</div>
  </>;
}

function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => { const f = () => setHash(location.hash); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  const [, page, id] = hash.split("/");
  return <>
    <nav><a className="brand" href="#/">Velvet Row</a><a href="#/">Movies</a><a href="#/history">My bookings</a></nav>
    <main>{page === "movie" ? <Seats key={id} id={id} /> : page === "booking" ? <Confirmation id={id} /> : page === "history" ? <History /> : <Movies />}</main>
  </>;
}
createRoot(document.getElementById("root")).render(<App />);
