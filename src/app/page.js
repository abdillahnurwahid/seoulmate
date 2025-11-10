"use client";

import { useEffect, useState, useRef } from "react";

const Icon = ({ children, className = "" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    {children}
  </svg>
);
const SearchIcon = (props) => (
  <Icon {...props}><circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="1.6"/><path d="M21 21l-4.35-4.35" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></Icon>
);
const StarIcon = (props) => (<Icon {...props}><path d="M12 3.4l1.86 3.77 4.16.61-3.01 2.93.71 4.15L12 14.9l-3.72 1.96.71-4.15L5.98 7.78l4.16-.61L12 3.4z" fill="currentColor"/></Icon>);
const CalendarIcon = (props) => (<Icon {...props}><rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.6"/><path d="M16 3v4M8 3v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></Icon>);
const HeartIcon = (props) => (<Icon {...props}><path d="M12 20s-6.5-4.35-9-7.05C-1.2 9.43 3.2 4 8.5 6.4 10.1 7.2 12 8.8 12 8.8s1.9-1.6 3.5-2.4C20.8 4 24.2 9.43 21 12.95 18.5 15.65 12 20 12 20z" fill="currentColor"/></Icon>);
const HeartOutlineIcon = (props) => (<Icon {...props}><path d="M20.8 7.6c-1.9-2.4-5.1-2.8-7.6-1.2L12 8l-1.2-1.6C9 4.8 5.8 4.4 3.9 6.8c-2.5 3.2-.9 6.8 3.6 10.6L12 21l4.5-3.6c4.4-3.8 6-7.4 3.3-9.8z" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round"/></Icon>);
const XIcon = (props) => (<Icon {...props}><path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></Icon>);

const USER_WANT_TITLES = [
  "Queen of Tears",
  "My Demon",
  "Business Proposal",
  "Hometown Cha-Cha-Cha",
  "Descendants of the Sun",
  "Doctor Slump",
  "No Gain No Love",
  "Lovely Runner",
  "When the Phone Rings",
  "Extraordinary Attorney Woo",
  "Twenty-Five Twenty-One",
];

function normalizeFromTMDB(item) {
  return {
    id: `tmdb_${item.id}`,
    name: item.name || item.original_name,
    poster: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : null,
    year: item.first_air_date ? item.first_air_date.slice(0,4) : (item.first_air_date || ""),
    genres: item.genre_ids ? item.genre_ids.map(String) : (item.genres ? item.genres.map(g=>g.name) : []),
    rating: item.vote_average,
    summary: item.overview,
    source: "tmdb",
  };
}
function normalizeFromTVMaze(item) {
  return {
    id: `tvmaze_${item.id}`,
    name: item.name,
    poster: item.image ? (item.image.medium || item.image.original) : null,
    year: item.premiered ? item.premiered.slice(0,4) : "",
    genres: item.genres || [],
    rating: item.rating?.average ?? null,
    summary: item.summary ?? null,
    source: "tvmaze",
  };
}

export default function Page() {
  const TMDB_KEY = typeof window !== "undefined" ? window?.__NEXT_DATA__?.env?.NEXT_PUBLIC_TMDB_KEY : undefined;
  const PUBLIC_TMDB = (typeof process !== "undefined" && process.env?.NEXT_PUBLIC_TMDB_KEY) || (typeof window !== "undefined" && window.__NEXT_PUBLIC_TMDB_KEY) || null;

  const API_KEY = PUBLIC_TMDB || null;

  const [dramas, setDramas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [genres, setGenres] = useState(["All"]);
  const [activeGenre, setActiveGenre] = useState("All");
  const [favorites, setFavorites] = useState({});
  const [sortNewest, setSortNewest] = useState(true);
  const [activeTab, setActiveTab] = useState("newest"); 
  const [page, setPage] = useState(1);
  const abortRef = useRef(null);

  useEffect(() => {
    loadFavorites();
    initialLoad();
    return () => { if (abortRef.current) abortRef.current.abort(); }
  }, []);

  useEffect(() => {
    const setg = new Set();
    dramas.forEach(d => (d.genres || []).forEach(g => setg.add(g)));
    setGenres(["All", ...Array.from(setg)]);
  }, [dramas]);

  function loadFavorites() {
    try {
      const raw = localStorage.getItem("seoulmate_favs");
      if (raw) setFavorites(JSON.parse(raw));
    } catch (e) { console.error(e); }
  }
  function saveFavorites(obj) {
    try { localStorage.setItem("seoulmate_favs", JSON.stringify(obj)); } catch (e) { console.error(e); }
  }
  function toggleFavorite(show) {
    const id = show.id;
    const next = { ...favorites };
    if (next[id]) delete next[id];
    else next[id] = { id: show.id, name: show.name, poster: show.poster };
    setFavorites(next);
    saveFavorites(next);
  }

  async function initialLoad() {
    setLoading(true);
    setPage(1);
    try {
      if (API_KEY) {
        await fetchTMDBDiscover({ page: 1, perPage: 24 });
        setActiveTab("newest");
      } else {
        const res = await fetchManyFromTVMaze(USER_WANT_TITLES);
        setDramas(res);
        setActiveTab("fallback");
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }

  async function fetchTMDBDiscover({ page = 1, perPage = 24 } = {}) {
    if (!API_KEY) throw new Error("No TMDB API key");
    setLoading(true);
    try {
      const url = `https://api.themoviedb.org/3/discover/tv?api_key=${API_KEY}&with_original_language=ko&first_air_date.gte=2020-01-01&sort_by=first_air_date.desc&page=${page}`;
      const r = await fetch(url);
      const j = await r.json();
      const items = (j.results || []).map(normalizeFromTMDB);
      if (page > 1) setDramas(prev => [...prev, ...items]);
      else setDramas(items);
    } catch (e) {
      console.error("TMDB discover failed:", e);
      const res = await fetchManyFromTVMaze(USER_WANT_TITLES);
      setDramas(res);
    } finally {
      setLoading(false);
    }
  }

  async function fetchTMDBTrending() {
    if (!API_KEY) {
      const res = await fetch(`https://api.tvmaze.com/search/shows?q=korean`);
      const j = await res.json();
      setDramas(j.map(it => normalizeFromTVMaze(it.show)));
      setActiveTab("trending");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`https://api.themoviedb.org/3/trending/tv/week?api_key=${API_KEY}`);
      const j = await res.json();
      const items = (j.results || []).filter(item => (item.origin_country || []).includes("KR")).map(normalizeFromTMDB);
      setDramas(items);
      setActiveTab("trending");
    } catch (e) {
      console.error("TMDB trending failed:", e);
    }
    setLoading(false);
  }

  async function fetchManyFromTVMaze(titles = []) {
    const results = [];
    try {
      const promises = titles.map(async (t) => {
        const q = encodeURIComponent(t);
        try {
          const res = await fetch(`https://api.tvmaze.com/search/shows?q=${q}`);
          const j = await res.json();
          if (Array.isArray(j) && j.length > 0) {
            const show = j[0].show;
            return normalizeFromTVMaze(show);
          }
        } catch (e) {
          return null;
        }
        return null;
      });
      const arr = await Promise.all(promises);
      for (const a of arr) if (a) results.push(a);
    } catch (e) {
      console.error("fetchManyFromTVMaze", e);
    }
It all begins here
    if (results.length < 12) {
      try {
        const res2 = await fetch(`https://api.tvmaze.com/search/shows?q=korean`);
        const j2 = await res2.json();
        const more = j2.map(it => normalizeFromTVMaze(it.show)).filter(s => !results.find(r=>r.name===s.name)).slice(0, 24 - results.length);
        results.push(...more);
      } catch (e) {/*ignore*/}
    }
    return results;
  }

  async function doSearch(term) {
    const q = (term || "").trim();
    if (!q) return initialLoad();
    setLoading(true);
    try {
      if (API_KEY) {
        const res = await fetch(`https://api.themoviedb.org/3/search/tv?api_key=${API_KEY}&query=${encodeURIComponent(q)}&language=ko`);
        const j = await res.json();
        setDramas((j.results || []).map(normalizeFromTMDB));
        setActiveTab("search");
      } else {
        const res = await fetch(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(q)}`);
        const j = await res.json();
        setDramas((j || []).map(it => normalizeFromTVMaze(it.show)));
        setActiveTab("search");
      }
    } catch (e) {
      console.error("search failed", e);
      setDramas([]);
    }
    setLoading(false);
  }

  async function loadMore() {
    if (!API_KEY) return;
    const next = page + 1;
    setPage(next);
    await fetchTMDBDiscover({ page: next });
  }

  const visible = activeTab === "favorites"
    ? Object.values(favorites)
    : dramas
      .filter(s => (activeGenre === "All" ? true : (s.genres || []).includes(activeGenre)))
      .sort((a,b) => sortNewest ? (new Date((b.year||"0")) - new Date((a.year||"0"))) : ((b.rating||0) - (a.rating||0)));

  const stripHtml = (html) => {
    if (!html) return "";
    const d = document.createElement("div");
    d.innerHTML = html;
    return d.textContent || d.innerText || "";
  };

  return (
    <div className="min-h-screen">

      <header className="sticky top-0 z-50 bg-gradient-to-r from-slate-900/80 to-slate-900/60 border-b border-slate-800 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-gradient-to-br from-[#f492f0] to-[#5E429C] flex items-center justify-center text-white font-bold">SM</div>
            <div>
              <h1 className="text-lg font-extrabold text-white">SeoulMate</h1>
              <div className="text-xs text-slate-300">Find fresh K-Dramas — newest & trending</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={() => { setSortNewest(!sortNewest); }} className="px-3 py-1 rounded-md bg-slate-800 border border-slate-700 text-sm text-slate-200">
              {sortNewest ? "Newest first" : "Top rated"}
            </button>
            <button onClick={() => { fetchTMDBTrending(); }} className={`px-3 py-1 rounded-md ${activeTab === "trending" ? 'bg-gradient-to-r from-[#f492f0] to-[#5E429C] text-white' : 'bg-slate-800 border border-slate-700 text-slate-200' } text-sm`}>
              Trending
            </button>

            <button onClick={() => setActiveTab(activeTab === "favorites" ? "newest" : "favorites")} className={`px-3 py-1 rounded-md flex items-center gap-2 ${activeTab === "favorites" ? 'bg-gradient-to-r from-[#f492f0] to-[#5E429C] text-white' : 'bg-slate-800 border border-slate-700 text-slate-200' } text-sm`}>
              <div className="w-4 h-4">{Object.keys(favorites).length ? <HeartIcon className="w-4 h-4" /> : <HeartOutlineIcon className="w-4 h-4" />}</div>
              <div>{Object.keys(favorites).length} ✦</div>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <section className="bg-gradient-to-br from-slate-800/60 to-slate-900/60 rounded-2xl p-6 mb-6">
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            <div className="lg:w-2/3">
              <h2 className="text-3xl font-extrabold">Discover K-Dramas You’ll Love</h2>
              <p className="mt-2 text-slate-300">Halo, SeoulMate! Temukan drama Korea yang lagi hits dan sesuai seleramu. Simpan favoritmu dan tonton kapan saja.</p>
            </div>

            <div className="lg:w-1/3">
              <div className="relative">
                <input value={query} onChange={(e)=>setQuery(e.target.value)} onKeyDown={(e)=> e.key==="Enter" && doSearch(query)}
                  placeholder="Find your favorite K-Drama, actor, or title..."
                  className="w-full rounded-xl px-12 py-3 bg-slate-800 border border-slate-700 placeholder:text-slate-400" />
                <div className="absolute left-3 top-3 text-slate-400 w-5 h-5"><SearchIcon className="w-5 h-5" /></div>
                <button onClick={()=>doSearch(query)} className="absolute right-1 top-1 px-4 py-2 rounded-lg bg-gradient-to-r from-[#f492f0] to-[#5E429C] text-white">Cari</button>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <div className="text-xs text-slate-300 mr-2">Filter:</div>
                {genres.slice(0,8).map(g => (
                  <button key={g} onClick={()=>setActiveGenre(g)} className={`text-xs px-3 py-1 rounded-full ${activeGenre===g ? 'bg-gradient-to-r from-[#f492f0] to-[#5E429C] text-white' : 'bg-slate-800 text-slate-300 border border-slate-700'}`}>{g}</button>
                ))}
                <button onClick={()=>{ setActiveGenre("All"); setGenres(prev=>prev); }} className="text-xs px-3 py-1 rounded-full bg-slate-800 text-slate-300">All</button>
              </div>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">
            Results — {activeTab === "trending" ? "Trending" : activeTab === "fallback" ? "Selections" : activeTab === "favorites" ? "Favorites" : activeTab}
          </h3>
          <div className="text-sm text-slate-300">Sorted: {sortNewest ? "Newest" : "Top rated"}</div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {Array.from({length:8}).map((_,i)=>(
              <div key={i} className="bg-slate-800 rounded-2xl overflow-hidden">
                <div className="w-full h-48 skel" />
                <div className="p-3 space-y-2">
                  <div className="h-4 w-3/4 skel" />
                  <div className="h-3 w-1/2 skel" />
                </div>
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="text-center py-20 text-slate-400">Tidak ada hasil. Coba kata kunci lain.</div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
              {visible.map(show => (
                <article key={show.id} className="bg-slate-800 rounded-2xl overflow-hidden card-hover" >
                  <div className="relative">
                    <img src={show.poster || "https://via.placeholder.com/300x420?text=No+Image"} alt={show.name} className="w-full h-56 object-cover" loading="lazy" />
                    <button onClick={(e)=>{ e.stopPropagation(); toggleFavorite(show); }} title="Toggle favorite" className="absolute top-3 right-3 p-2 rounded-full bg-black/30">
                      <div className="w-5 h-5">{favorites[show.id] ? <HeartIcon className="w-5 h-5" style={{color:"#f492f0"}} /> : <HeartOutlineIcon className="w-5 h-5 text-slate-200" />}</div>
                    </button>
                  </div>

                  <div className="p-3" onClick={()=>setSelected(show)} style={{cursor:"pointer"}}>
                    <h4 className="font-semibold text-sm text-white line-clamp-2">{show.name}</h4>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-300">
                      <div className="flex items-center gap-2"><div className="w-4 h-4 text-yellow-400"><StarIcon className="w-4 h-4" /></div><span>{show.rating ?? "—"}</span></div>
                      <div className="flex items-center gap-2"><div className="w-4 h-4"><CalendarIcon className="w-4 h-4" /></div><span>{show.year || "—"}</span></div>
                    </div>
                    <div className="mt-3 flex gap-2 flex-wrap">{(show.genres||[]).slice(0,3).map(g=> <span key={g} className="text-xs px-2 py-1 rounded-full bg-slate-700 text-slate-200">{g}</span>)}</div>
                  </div>
                </article>
              ))}
            </div>

            {API_KEY && activeTab !== "favorites" && (
              <div className="mt-6 text-center">
                <button onClick={loadMore} className="px-5 py-2 rounded-lg bg-gradient-to-r from-[#f492f0] to-[#5E429C] text-white">Load more</button>
              </div>
            )}
          </>
        )}
      </main>

      {selected && (
        <div className="fixed inset-0 z-60 flex items-center justify-center modal-backdrop p-4">
          <div className="bg-slate-900 w-full max-w-3xl rounded-2xl overflow-hidden shadow-2xl fade-in">
            <div className="relative">
              <img src={selected.poster || "https://via.placeholder.com/800x450?text=No+Image"} alt={selected.name} className="w-full h-64 object-cover" />
              <button onClick={()=>setSelected(null)} className="absolute top-4 right-4 rounded-full bg-black/40 p-2"><div className="w-5 h-5"><XIcon className="w-5 h-5"/></div></button>
            </div>

            <div className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-extrabold">{selected.name}</h2>
                  <div className="mt-2 text-sm text-slate-300">{selected.year || "—"}</div>
                  <div className="mt-3 flex gap-2 flex-wrap">{(selected.genres||[]).map(g => <span key={g} className="text-xs px-2 py-1 rounded-full bg-gradient-to-r from-[#f492f0] to-[#5E429C] text-white">{g}</span>)}</div>
                </div>

                <div className="text-right">
                  <div className="text-sm text-slate-300">Rating</div>
                  <div className="text-lg font-bold mt-1">{selected.rating ?? "—"}</div>
                </div>
              </div>

              <div className="mt-4 text-slate-200 text-sm">
                {selected.summary ? <div dangerouslySetInnerHTML={{__html: selected.summary}} /> : <p>Tidak ada deskripsi.</p>}
              </div>

              <div className="mt-6 flex gap-3">
                <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(selected.name + " trailer")}`} target="_blank" rel="noreferrer" className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#f492f0] to-[#5E429C] text-white font-semibold">Watch Trailer</a>
                <button onClick={()=>{ toggleFavorite(selected); }} className="px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200">{favorites[selected.id] ? "Remove Favorite" : "Add to Favorites"}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
