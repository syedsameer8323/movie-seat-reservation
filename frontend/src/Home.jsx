import React, { useState } from "react";
import "./home.css";

// Original artwork per title. A real image at public/posters/<title-slug>.jpg replaces it.
const ART = {
  "Devara": ["#f29a4a", "#3b0d1c", "sea"], "The Last Lantern": ["#3fb8a0", "#06202b", "lantern"],
  "Monsoon Letters": ["#c97bb0", "#1c1440", "rain"], "Orbit Nine": ["#5b6ee1", "#05061a", "planet"],
  "Yesterday's Show": ["#777", "#151515", "clock"], "Iron Valley": ["#e0a052", "#2b1a12", "peaks"],
  "Laugh Track": ["#ffd166", "#8a2457", "spot"], "Midnight Metro": ["#3a86a8", "#0a0f1f", "city"],
  "Paper Kites": ["#9fd3f0", "#35508c", "kite"],
};
const SHAPES = {
  sea: <><circle cx="100" cy="105" r="52" fill="#ffd27a" />{[150, 175, 200].map((y) => <path key={y} d={`M0 ${y}q25-18 50 0t50 0 50 0 50 0V300H0Z`} fill="#12040a" opacity=".45" />)}</>,
  lantern: <><circle cx="100" cy="130" r="70" fill="#ffd27a" opacity=".2" /><path d="M100 20V85M78 90h44l10 55-10 35H78l-10-35Z" stroke="#ffe3a8" strokeWidth="4" fill="#f5a742" /></>,
  rain: <>{Array.from({ length: 30 }, (_, i) => <path key={i} d={`M${(i * 47) % 200} ${(i * 31) % 200}l-8 24`} stroke="#fff" opacity=".35" />)}<path d="M55 105h90v60H55Zl45 34 45-34" fill="#f5efe4" stroke="#8a2440" strokeWidth="3" /></>,
  planet: <><circle cx="100" cy="115" r="48" fill="#f2a27d" /><ellipse cx="100" cy="115" rx="85" ry="20" fill="none" stroke="#fff" strokeWidth="4" transform="rotate(-18 100 115)" /></>,
  clock: <><circle cx="100" cy="120" r="60" fill="none" stroke="#ddd" strokeWidth="6" /><path d="M100 80v40l28 18" stroke="#ddd" strokeWidth="6" fill="none" /></>,
  peaks: <><circle cx="140" cy="70" r="24" fill="#ffe0a3" /><path d="M0 220 70 90l40 70 30-40 60 100Z" fill="#160c08" /></>,
  spot: <><path d="M85 0h30l60 210H25Z" fill="#fff" opacity=".25" /><circle cx="100" cy="150" r="36" fill="#2a0c1d" /><path d="M82 155q18 24 36 0" stroke="#ffd166" strokeWidth="5" fill="none" /></>,
  city: <>{[0, 34, 68, 102, 136, 170].map((x, i) => <rect key={x} x={x} y={90 + (i % 3) * 30} width="30" height="200" fill="#04070f" />)}<circle cx="150" cy="50" r="22" fill="#f5efe4" /></>,
  kite: <><path d="m105 40 45 55-45 70-45-70Z" fill="#ef6f6c" /><path d="M105 40v125M60 95h90M105 165q-35 30 0 55" stroke="#fff" strokeWidth="3" fill="none" /></>,
};
export const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export function Poster({ title }) {
  const [failed, setFailed] = useState(false);
  const [top, bottom, shape] = ART[title] || ["#8d6ab8", "#1a1028", "planet"];
  return <div className="art">
    <svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ background: `linear-gradient(${top},${bottom} 80%)` }}>{SHAPES[shape]}</svg>
    <strong>{title}</strong>
    {!failed && <img src={`/posters/${slug(title)}.jpg`} alt={title + " poster"} onError={() => setFailed(true)} />}
  </div>;
}

const GENRES = ["Action", "Adventure", "Comedy", "Drama", "Fantasy", "Romance", "Science fiction", "Thriller"];
const day = (s) => new Date(s).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
const time = (s) => new Date(s).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
const has = (m, g) => m.genre.toLowerCase().includes(g.toLowerCase());

export default function Home({ movies }) {
  const [q, setQ] = useState("");
  const [genre, setGenre] = useState("");
  const [date, setDate] = useState("");
  const [sort, setSort] = useState("soon");
  const open = movies.filter((m) => !m.started);
  const star = open[0];
  const list = movies
    .filter((m) => (m.title + " " + m.genre).toLowerCase().includes(q.trim().toLowerCase()))
    .filter((m) => (!genre || has(m, genre)) && (!date || day(m.show_time) === date))
    .sort((a, b) => a.started - b.started || (sort === "name" ? a.title.localeCompare(b.title) : sort === "seats" ? b.available - a.available : new Date(a.show_time) - new Date(b.show_time)));
  const clear = () => { setQ(""); setGenre(""); setDate(""); };

  return <>
    {star && <section className="hero">
      <div>
        <h1>{star.title}</h1>
        <p>{star.genre}, {star.duration} min<br />{day(star.show_time)} at {time(star.show_time)}</p>
        <a className="btn" href={"#/movie/" + star.id}>Book tickets</a>
      </div>
      <Poster key={star.title} title={star.title} />
    </section>}
    <div className="tools">
      <input type="search" placeholder="Search movies or genres" aria-label="Search movies" value={q} onChange={(e) => setQ(e.target.value)} />
      <select aria-label="Show date" value={date} onChange={(e) => setDate(e.target.value)}>
        <option value="">All dates</option>{[...new Set(open.map((m) => day(m.show_time)))].map((d) => <option key={d}>{d}</option>)}
      </select>
      <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
        <option value="soon">Soonest first</option><option value="name">Title A to Z</option><option value="seats">Most seats left</option>
      </select>
    </div>
    <div className="chips">{["", ...GENRES.filter((g) => movies.some((m) => has(m, g)))].map((g) =>
      <button key={g} className={g === genre ? "on" : ""} aria-pressed={g === genre} onClick={() => setGenre(g)}>{g || "All"}</button>)}</div>
    {!list.length && <p>No movies match. <button className="btn" onClick={clear}>Clear filters</button></p>}
    <div className="films">{list.map((m) =>
      <article key={m.id} className={m.started ? "film closed" : "film"}>
        <a href={"#/movie/" + m.id} aria-label={m.title}><Poster title={m.title} /></a>
        <h2>{m.title}</h2>
        <p className="muted">{m.genre}<br />{m.duration} min<br />{day(m.show_time)}, {time(m.show_time)}</p>
        {m.started ? <b>Show started</b> : m.available ? <a className="btn" href={"#/movie/" + m.id}>Book ({m.available} seats left)</a> : <b>Sold out</b>}
      </article>)}
    </div>
    <footer className="foot">Velvet Row Cinemas. ₹150 a seat, 15% off four or more, up to six per booking.</footer>
  </>;
}
