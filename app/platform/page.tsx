"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabase";

// A single row on the board, whether it came from `loads` or `dispatcher_loads`
type Row = {
  key: string;
  source: "load" | "dispatcher";
  id: string;
  title: string;
  pickup: string;
  delivery: string;
  equipment: string;
  loadType: string;
  weight: string;
  rate: number;
  miles: number;
  pickupDate?: string;
  deliveryDate?: string;
  notes?: string;
  postedBy: string;
  posterId?: string; // dispatcher user id (for chat)
  mc?: string;
  verified?: boolean;
  createdAt?: string;
};

const EQ_STYLE: Record<string, { bg: string; color: string }> = {
  "Dry Van": { bg: "#EBF1FD", color: "#1A56DB" },
  "Reefer": { bg: "#E6F7EE", color: "#12A150" },
  "Flatbed": { bg: "#FEF3C7", color: "#D97706" },
  "FlatBed": { bg: "#FEF3C7", color: "#D97706" },
  "Box Truck": { bg: "#EDE9FE", color: "#7C3AED" },
  "Sprinter/Cargo Van": { bg: "#FFF7ED", color: "#C2410C" },
  "Tanker": { bg: "#FFF1F2", color: "#E11D48" },
  "HotShot": { bg: "#F0FDF4", color: "#166534" },
  "Power Only": { bg: "#EFF1F5", color: "#4A5568" },
};

const cap = (t?: string) =>
  t ? t.toLowerCase().split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ") : "";

const fmtDate = (d?: string) => {
  if (!d) return "TBD";
  const x = new Date(d);
  if (isNaN(x.getTime())) return d;
  return x.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const fmtMoney = (n: number) => (n ? `$${n.toLocaleString()}` : "—");
const fmtRpm = (rate: number, miles: number) => (rate && miles ? `$${(rate / miles).toFixed(2)}/mi` : "");

export default function PlatformPage() {
  const router = useRouter();

  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState("");

  const [search, setSearch] = useState("");
  const [equipment, setEquipment] = useState("All Equipment");
  const [distance, setDistance] = useState("Any Distance");
  const [tab, setTab] = useState<"all" | "load" | "dispatcher">("all");

  const [selected, setSelected] = useState<Row | null>(null);
  const [bookedIds, setBookedIds] = useState<string[]>([]);
  const [booking, setBooking] = useState(false);
  const [bookError, setBookError] = useState("");
  const [form, setForm] = useState({ carrier_name: "", mc_number: "", phone: "", message: "" });
  const [toast, setToast] = useState("");

  // ── Fetch loads + dispatcher loads and merge them ──
  const fetchAll = async () => {
    const [loadsRes, dLoadsRes] = await Promise.all([
      supabase.from("loads").select("*").eq("status", "available").order("created_at", { ascending: false }).limit(100),
      supabase.from("dispatcher_loads").select("*").order("created_at", { ascending: false }).limit(100),
    ]);

    const merged: Row[] = [];

    (loadsRes.data || []).forEach((l: any) => {
      merged.push({
        key: `load-${l.id}`,
        source: "load",
        id: l.id,
        title: `${cap(l.pickup_location)} → ${cap(l.delivery_location)}`,
        pickup: cap(l.pickup_location),
        delivery: cap(l.delivery_location),
        equipment: l.equipment || "",
        loadType: l.load_type || "",
        weight: l.weight || "",
        rate: Number(l.total_rate || 0),
        miles: Number(l.distance || 0),
        pickupDate: l.pickup_date,
        deliveryDate: l.delivery_date,
        notes: l.description,
        postedBy: cap(l.company_name) || "Direct Shipper",
        mc: l.mc_number,
        verified: !!l.broker_verified,
        createdAt: l.created_at,
      });
    });

    // Dispatcher names come from their profiles
    const dRows: any[] = dLoadsRes.data || [];
    const ids = Array.from(new Set(dRows.map(d => d.dispatcher_id).filter(Boolean)));
    const names: Record<string, string> = {};
    if (ids.length > 0) {
      const { data: profs } = await supabase
        .from("dispatcher_profiles")
        .select("user_id, full_name, company_name")
        .in("user_id", ids);
      (profs || []).forEach((p: any) => { names[p.user_id] = p.company_name || p.full_name || "Dispatcher"; });
    }

    dRows.forEach((d: any) => {
      merged.push({
        key: `dispatcher-${d.id}`,
        source: "dispatcher",
        id: d.id,
        title: d.title || `${d.pickup_location} → ${d.delivery_location}`,
        pickup: d.pickup_location,
        delivery: d.delivery_location,
        equipment: d.equipment || "",
        loadType: d.load_type || "",
        weight: d.weight || "",
        rate: Number(d.rate || 0),
        miles: Number(d.miles || 0),
        pickupDate: d.pickup_date,
        deliveryDate: d.delivery_date,
        notes: d.notes,
        postedBy: names[d.dispatcher_id] || "Dispatcher",
        posterId: d.dispatcher_id,
        createdAt: d.created_at,
      });
    });

    merged.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

    if (loadsRes.error && dLoadsRes.error) {
      setLoadError("We couldn't load the board right now. Please refresh in a moment.");
    } else {
      setLoadError("");
    }
    setRows(merged);
    setLoading(false);
    return merged;
  };

  useEffect(() => {
    let ch1: any, ch2: any;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) { setUserId(user.id); setUserEmail(user.email ?? ""); }

      const merged = await fetchAll();

      // Support ?load=<id> and ?booked=<id> links coming from the homepage
      const params = new URLSearchParams(window.location.search);
      const loadParam = params.get("load");
      const bookedParam = params.get("booked");
      if (loadParam) {
        const found = merged.find(r => r.id === loadParam);
        if (found) setSelected(found);
      }
      if (bookedParam) {
        setBookedIds(prev => [...prev, bookedParam]);
        setToast("Booking request sent");
      }
    })();

    ch1 = supabase.channel("platform-loads")
      .on("postgres_changes", { event: "*", schema: "public", table: "loads" }, () => { fetchAll(); })
      .subscribe();
    ch2 = supabase.channel("platform-dispatcher-loads")
      .on("postgres_changes", { event: "*", schema: "public", table: "dispatcher_loads" }, () => { fetchAll(); })
      .subscribe();

    return () => {
      if (ch1) supabase.removeChannel(ch1);
      if (ch2) supabase.removeChannel(ch2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const counts = useMemo(() => ({
    all: rows.length,
    load: rows.filter(r => r.source === "load").length,
    dispatcher: rows.filter(r => r.source === "dispatcher").length,
  }), [rows]);

  const filtered = rows.filter(r => {
    const q = search.toLowerCase();
    const matchesSearch = !q ||
      r.pickup.toLowerCase().includes(q) ||
      r.delivery.toLowerCase().includes(q) ||
      r.postedBy.toLowerCase().includes(q) ||
      r.title.toLowerCase().includes(q);
    const matchesEq = equipment === "All Equipment" || r.equipment === equipment;
    const matchesDist =
      distance === "Any Distance" ||
      (distance === "Under 500mi" && r.miles > 0 && r.miles < 500) ||
      (distance === "500–1000mi" && r.miles >= 500 && r.miles <= 1000) ||
      (distance === "1000mi+" && r.miles > 1000);
    const matchesTab = tab === "all" || r.source === tab;
    return matchesSearch && matchesEq && matchesDist && matchesTab;
  });

  const openRow = (r: Row) => {
    setSelected(r);
    setBookError("");
    setForm(f => ({ ...f, carrier_name: f.carrier_name || userEmail }));
  };

  const contactDispatcher = (r: Row) => {
    if (!userId) { router.push("/signup?role=carrier&redirect=loadboard"); return; }
    router.push(`/chat?receiver=${r.posterId}`);
  };

  const submitBooking = async (r: Row) => {
    if (booking) return;
    setBookError("");
    if (!userId) { router.push("/signup?role=carrier&redirect=loadboard"); return; }
    if (!form.carrier_name.trim() || !form.phone.trim()) {
      setBookError("Please add your name and phone number.");
      return;
    }
    setBooking(true);
    const { error } = await supabase.from("load_bookings").insert([{
      load_id: r.id,
      carrier_name: form.carrier_name.trim(),
      mc_number: form.mc_number.trim(),
      phone: form.phone.trim(),
      email: userEmail,
      truck_type: r.equipment,
      message: form.message.trim(),
      status: "pending",
    }]);
    setBooking(false);
    if (error) {
      setBookError("Couldn't send your request. Please try again.");
      return;
    }
    setBookedIds(prev => [...prev, r.id]);
    setSelected(null);
    setToast(`Booking request sent · ${r.pickup} → ${r.delivery}`);
  };

  const RowActions = ({ r }: { r: Row }) => {
    const booked = bookedIds.includes(r.id);
    if (r.source === "dispatcher") {
      if (r.posterId && r.posterId === userId) return <span className="pf-own">Your load</span>;
      return (
        <button className="pf-btn pf-btn-purple" onClick={(e) => { e.stopPropagation(); contactDispatcher(r); }}>
          Contact Dispatcher
        </button>
      );
    }
    return (
      <button
        className={`pf-btn ${booked ? "pf-btn-booked" : "pf-btn-blue"}`}
        disabled={booked}
        onClick={(e) => { e.stopPropagation(); openRow(r); }}
      >
        {booked ? "✓ Requested" : "Book Now"}
      </button>
    );
  };

  return (
    <main style={{ minHeight: "100vh", background: "#FFFFFF", color: "#0F1520", fontFamily: "'Plus Jakarta Sans', sans-serif", overflowX: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=Instrument+Serif:ital@0;1&display=swap');
        :root {
          --white:#FFFFFF; --bg:#F7F8FA; --bg2:#EFF1F5; --border:#E4E7ED; --border2:#D0D5E0;
          --txt:#0F1520; --txt2:#3D4A5C; --txt3:#4A5568; --txt4:#6B7A8D;
          --blue:#1A56DB; --blue-h:#1446C0; --blue-l:#EBF1FD; --blue-m:#C7D9FA;
          --green:#12A150; --green-l:#E6F7EE; --green-m:#A7F3C8;
          --amber:#D97706; --amber-l:#FEF3C7;
          --purple:#7C3AED; --purple-l:#EDE9FE; --purple-m:#C4B5FD;
          --red:#DC2626; --red-l:#FEF2F2;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes fadeUp { from { opacity:0; transform:translateY(14px);} to { opacity:1; transform:none;} }
        @keyframes pulse { 0%,100% { box-shadow:0 0 0 3px #E6F7EE;} 50% { box-shadow:0 0 0 6px #E6F7EE;} }
        @keyframes spin { to { transform: rotate(360deg);} }
        @keyframes toastIn { from { opacity:0; transform:translateY(16px) translateX(-50%);} to { opacity:1; transform:translateY(0) translateX(-50%);} }

        .pf-hero { padding: 64px 5% 44px; text-align: center; position: relative; overflow: hidden; background: var(--white); }
        .pf-hero::before { content:''; position:absolute; inset:0; pointer-events:none; background: radial-gradient(ellipse 90% 60% at 50% -5%, rgba(26,86,219,0.07) 0%, transparent 60%), radial-gradient(ellipse 40% 30% at 95% 80%, rgba(124,58,237,0.05) 0%, transparent 55%); }
        .pf-hero-inner { position: relative; z-index: 1; }
        .pf-badge { display:inline-flex; align-items:center; gap:7px; background:var(--blue-l); border:1px solid var(--blue-m); color:var(--blue); border-radius:20px; font-size:.7rem; font-weight:700; letter-spacing:.06em; padding:5px 14px; margin-bottom:22px; text-transform:uppercase; animation: fadeUp .5s ease both; }
        .pf-dot { width:7px; height:7px; border-radius:50%; background:var(--green); animation:pulse 2s infinite; display:inline-block; }
        .pf-hero h1 { font-size: clamp(2rem,5vw,3.2rem); font-weight:800; letter-spacing:-.045em; line-height:1.06; margin-bottom:16px; animation: fadeUp .5s .1s ease both; }
        .pf-hero h1 em { font-family:'Instrument Serif',serif; font-style:italic; font-weight:400; color:var(--blue); }
        .pf-sub { font-size:.95rem; color:var(--txt3); max-width:560px; margin:0 auto; line-height:1.7; animation: fadeUp .5s .2s ease both; }

        .pf-features { display:grid; grid-template-columns:repeat(3,1fr); gap:16px; padding: 0 5% 48px; max-width: 1200px; margin: 0 auto; }
        .pf-feature { background:var(--white); border:1px solid var(--border); border-radius:16px; padding:22px; }
        .pf-feature-icon { width:40px; height:40px; border-radius:10px; display:flex; align-items:center; justify-content:center; font-size:1.1rem; margin-bottom:12px; }
        .pf-feature-title { font-size:.9rem; font-weight:800; margin-bottom:6px; letter-spacing:-.02em; }
        .pf-feature-desc { font-size:.78rem; color:var(--txt3); line-height:1.6; }
        .pf-feature-link { margin-top:10px; background:none; border:none; padding:0; font-size:.76rem; font-weight:700; color:var(--blue); cursor:pointer; font-family:inherit; }

        .pf-board { padding: 56px 5% 80px; background: var(--bg); border-top: 1px solid var(--border); }
        .pf-board-inner { max-width: 1200px; margin: 0 auto; }
        .pf-eyebrow { display:flex; align-items:center; gap:8px; font-size:.7rem; font-weight:700; letter-spacing:.1em; text-transform:uppercase; color:var(--blue); margin-bottom:10px; }
        .pf-eyebrow::before { content:''; width:20px; height:2px; background:var(--blue); border-radius:1px; }
        .pf-title { font-size: clamp(1.4rem,3vw,2rem); font-weight:800; letter-spacing:-.04em; margin-bottom:6px; }
        .pf-title em { font-family:'Instrument Serif',serif; font-style:italic; font-weight:400; color:var(--blue); }
        .pf-title-sub { font-size:.84rem; color:var(--txt3); margin-bottom:22px; }

        .pf-tabs { display:flex; gap:4px; background:var(--white); border:1px solid var(--border); border-radius:12px; padding:4px; width:fit-content; margin-bottom:16px; max-width:100%; overflow-x:auto; }
        .pf-tab { padding:8px 16px; border-radius:9px; font-size:.78rem; font-weight:700; cursor:pointer; font-family:inherit; border:none; background:transparent; color:var(--txt3); display:flex; align-items:center; gap:6px; white-space:nowrap; }
        .pf-tab.active { background:var(--blue); color:#fff; }
        .pf-tab-n { font-size:.6rem; font-weight:800; padding:1px 6px; border-radius:8px; background:rgba(0,0,0,.08); }
        .pf-tab.active .pf-tab-n { background:rgba(255,255,255,.25); }

        .pf-toolbar { display:flex; gap:10px; flex-wrap:wrap; margin-bottom:14px; align-items:center; }
        .pf-search { flex:1; min-width:200px; background:var(--white); border:1px solid var(--border2); border-radius:9px; padding:10px 14px; font-size:.8rem; font-family:inherit; outline:none; color:var(--txt); }
        .pf-search:focus { border-color:var(--blue); box-shadow:0 0 0 3px var(--blue-l); }
        .pf-select { padding:9px 14px; border-radius:9px; background:var(--white); border:1px solid var(--border2); font-size:.78rem; font-weight:500; color:var(--txt2); font-family:inherit; cursor:pointer; }
        .pf-live { display:flex; align-items:center; gap:6px; font-size:.72rem; color:var(--txt3); margin-left:auto; }

        .pf-list { display:flex; flex-direction:column; gap:10px; }
        .pf-card { background:var(--white); border:1px solid var(--border); border-radius:14px; padding:16px 20px; display:grid; grid-template-columns: 2.2fr 1fr 1fr 1fr auto; gap:14px; align-items:center; cursor:pointer; transition: box-shadow .18s, border-color .18s; }
        .pf-card:hover { box-shadow:0 6px 24px rgba(0,0,0,.07); border-color:var(--border2); }
        .pf-card.dispatcher { border-left:3px solid var(--purple); }
        .pf-route { font-size:.88rem; font-weight:800; letter-spacing:-.02em; margin-bottom:3px; }
        .pf-route-sub { font-size:.7rem; color:var(--txt4); }
        .pf-poster { display:flex; align-items:center; gap:6px; font-size:.72rem; color:var(--txt3); margin-top:6px; flex-wrap:wrap; }
        .pf-tag { font-size:.58rem; font-weight:800; padding:2px 7px; border-radius:4px; text-transform:uppercase; letter-spacing:.05em; }
        .pf-tag.disp { background:var(--purple-l); color:var(--purple); }
        .pf-tag.ver { background:var(--green-l); color:var(--green); }
        .pf-lbl { font-size:.58rem; font-weight:700; color:var(--txt4); text-transform:uppercase; letter-spacing:.07em; margin-bottom:3px; }
        .pf-val { font-size:.78rem; font-weight:600; color:var(--txt2); }
        .pf-eq { display:inline-block; font-size:.63rem; font-weight:700; padding:2px 7px; border-radius:4px; text-transform:uppercase; letter-spacing:.04em; }
        .pf-rate { font-size:1rem; font-weight:800; letter-spacing:-.03em; }
        .pf-rpm { font-size:.65rem; color:var(--txt4); }
        .pf-btn { padding:9px 16px; border-radius:9px; font-size:.74rem; font-weight:700; border:none; cursor:pointer; font-family:inherit; white-space:nowrap; transition:all .15s; }
        .pf-btn-blue { background:var(--blue); color:#fff; }
        .pf-btn-blue:hover { background:var(--blue-h); }
        .pf-btn-purple { background:var(--purple); color:#fff; }
        .pf-btn-purple:hover { background:#6D28D9; }
        .pf-btn-booked { background:var(--green-l); color:var(--green); border:1.5px solid var(--green-m); cursor:default; }
        .pf-btn:disabled { opacity:.7; }
        .pf-own { font-size:.72rem; font-weight:700; color:var(--txt4); }

        .pf-empty { text-align:center; padding:56px 20px; background:var(--white); border:1px solid var(--border); border-radius:14px; color:var(--txt3); font-size:.85rem; }
        .pf-empty b { display:block; color:var(--txt); font-size:.95rem; margin-bottom:6px; }
        .pf-spinner { width:28px; height:28px; border:2.5px solid var(--border); border-top-color:var(--blue); border-radius:50%; animation:spin .75s linear infinite; margin:0 auto 12px; }
        .pf-error { background:var(--red-l); border:1px solid #FEE2E2; color:var(--red); border-radius:10px; padding:12px 16px; font-size:.8rem; font-weight:600; margin-bottom:14px; }

        .pf-overlay { position:fixed; inset:0; background:rgba(15,21,32,.5); z-index:200; display:flex; align-items:center; justify-content:center; padding:16px; }
        .pf-modal { background:var(--white); border-radius:18px; width:100%; max-width:560px; max-height:92vh; overflow-y:auto; box-shadow:0 24px 80px rgba(0,0,0,.25); }
        .pf-modal-head { padding:22px 24px 16px; border-bottom:1px solid var(--border); display:flex; justify-content:space-between; gap:12px; align-items:flex-start; }
        .pf-modal-title { font-size:1.05rem; font-weight:800; letter-spacing:-.02em; margin-bottom:4px; }
        .pf-close { background:var(--bg2); border:none; width:30px; height:30px; border-radius:8px; cursor:pointer; font-size:.9rem; color:var(--txt3); flex-shrink:0; }
        .pf-modal-body { padding:18px 24px 24px; }
        .pf-detail-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:14px; background:var(--bg); border:1px solid var(--border); border-radius:12px; padding:14px 16px; margin-bottom:16px; }
        .pf-notes { font-size:.8rem; color:var(--txt3); line-height:1.65; margin-bottom:16px; }
        .pf-field { margin-bottom:12px; }
        .pf-input { width:100%; padding:10px 13px; border-radius:9px; background:var(--bg); border:1.5px solid var(--border2); font-size:.82rem; font-family:inherit; outline:none; color:var(--txt); }
        .pf-input:focus { border-color:var(--blue); background:var(--white); box-shadow:0 0 0 3px var(--blue-l); }
        .pf-grid2 { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
        .pf-modal-error { background:var(--red-l); color:var(--red); border-radius:8px; padding:9px 12px; font-size:.76rem; font-weight:600; margin-bottom:12px; }

        .pf-toast { position:fixed; bottom:28px; left:50%; background:var(--txt); color:#fff; padding:12px 22px; border-radius:10px; font-size:.8rem; font-weight:600; box-shadow:0 8px 32px rgba(0,0,0,.25); z-index:9999; animation:toastIn .25s ease both; }

        @media (max-width: 900px) {
          .pf-features { grid-template-columns:1fr; }
          .pf-card { grid-template-columns: 1fr 1fr; }
          .pf-card > div:first-child { grid-column: 1 / -1; }
          .pf-card > div:last-child { grid-column: 1 / -1; }
          .pf-card .pf-btn { width:100%; }
        }
        @media (max-width: 600px) {
          .pf-detail-grid { grid-template-columns: 1fr 1fr; }
          .pf-grid2 { grid-template-columns: 1fr; }
        }
      `}</style>

      {toast && <div className="pf-toast">✅ {toast}</div>}

      {/* ── HERO ── */}
      <section className="pf-hero">
        <div className="pf-hero-inner">
          <div className="pf-badge"><span className="pf-dot" />Explore the Platform</div>
          <h1>Find loads. Find dispatchers.<br /><em>Move freight.</em></h1>
          <p className="pf-sub">
            Browse live loads posted on LoadOps AI, including load opportunities shared directly by dispatchers, and connect without the phone tag.
          </p>
        </div>
      </section>

      {/* ── THREE MAIN FEATURES ── */}
      <section className="pf-features">
        <div className="pf-feature">
          <div className="pf-feature-icon" style={{ background: "#EBF1FD" }}>📦</div>
          <div className="pf-feature-title">Live Load Board</div>
          <div className="pf-feature-desc">Browse open loads with route, equipment, weight and rate, including opportunities posted by dispatchers.</div>
          <button className="pf-feature-link" onClick={() => document.getElementById("board")?.scrollIntoView({ behavior: "smooth" })}>Browse loads ↓</button>
        </div>
        <div className="pf-feature">
          <div className="pf-feature-icon" style={{ background: "#EDE9FE" }}>🎯</div>
          <div className="pf-feature-title">Dispatcher Directory</div>
          <div className="pf-feature-desc">See dispatcher profiles with their experience, specialties and lanes, and choose who you want to work with.</div>
          <button className="pf-feature-link" onClick={() => router.push("/dispatchers")}>Find dispatchers →</button>
        </div>
        <div className="pf-feature">
          <div className="pf-feature-icon" style={{ background: "#E6F7EE" }}>🤖</div>
          <div className="pf-feature-title">AI Load Alerts &amp; Route Planner</div>
          <div className="pf-feature-desc">Get matching loads sent to your inbox, and plan routes with weather, fuel stops and tolls.</div>
          <button className="pf-feature-link" onClick={() => router.push("/ai-matching")}>Learn more →</button>
        </div>
      </section>

      {/* ── BOARD ── */}
      <section className="pf-board" id="board">
        <div className="pf-board-inner">
          <div className="pf-eyebrow">Live Load Board</div>
          <div className="pf-title">
            {counts.all > 0
              ? <>{counts.all.toLocaleString()} open {counts.all === 1 ? "load" : "loads"}. <em>Right now.</em></>
              : <>Find your next load, <em>live.</em></>}
          </div>
          <div className="pf-title-sub">Updated as loads are posted.</div>

          <div className="pf-tabs">
            <button className={`pf-tab${tab === "all" ? " active" : ""}`} onClick={() => setTab("all")}>All <span className="pf-tab-n">{counts.all}</span></button>
            <button className={`pf-tab${tab === "load" ? " active" : ""}`} onClick={() => setTab("load")}>Company Loads <span className="pf-tab-n">{counts.load}</span></button>
            <button className={`pf-tab${tab === "dispatcher" ? " active" : ""}`} onClick={() => setTab("dispatcher")}>Dispatcher Opportunities <span className="pf-tab-n">{counts.dispatcher}</span></button>
          </div>

          <div className="pf-toolbar">
            <input className="pf-search" placeholder="🔍  Search by origin, destination, or poster..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <select className="pf-select" value={equipment} onChange={(e) => setEquipment(e.target.value)}>
              <option>All Equipment</option>
              <option>Dry Van</option>
              <option>Reefer</option>
              <option>Flatbed</option>
              <option>Box Truck</option>
              <option>Sprinter/Cargo Van</option>
              <option>Step Deck</option>
              <option>RGN / Lowboy</option>
              <option>Tanker</option>
              <option>HotShot</option>
              <option>Power Only</option>
              <option>Other</option>
            </select>
            <select className="pf-select" value={distance} onChange={(e) => setDistance(e.target.value)}>
              <option>Any Distance</option>
              <option>Under 500mi</option>
              <option>500–1000mi</option>
              <option>1000mi+</option>
            </select>
            <div className="pf-live"><span className="pf-dot" /> Live</div>
          </div>

          {loadError && <div className="pf-error">{loadError}</div>}

          {loading ? (
            <div className="pf-empty"><div className="pf-spinner" />Loading live loads...</div>
          ) : filtered.length === 0 ? (
            <div className="pf-empty">
              <b>No loads to show right now</b>
              Try a different search or filter, or check back soon.
            </div>
          ) : (
            <div className="pf-list">
              {filtered.map((r) => {
                const eq = EQ_STYLE[r.equipment] || { bg: "#EFF1F5", color: "#6B7A8D" };
                return (
                  <div key={r.key} className={`pf-card${r.source === "dispatcher" ? " dispatcher" : ""}`} onClick={() => openRow(r)}>
                    <div>
                      <div className="pf-route">{r.source === "dispatcher" ? r.title : `${r.pickup} → ${r.delivery}`}</div>
                      <div className="pf-route-sub">
                        {r.source === "dispatcher" ? `${r.pickup} → ${r.delivery} · ` : ""}
                        {r.miles ? `${r.miles.toLocaleString()} mi` : ""}
                        {r.pickupDate ? ` · Pickup ${fmtDate(r.pickupDate)}` : ""}
                      </div>
                      <div className="pf-poster">
                        <span>Posted by {r.postedBy}</span>
                        {r.source === "dispatcher" && <span className="pf-tag disp">Dispatcher</span>}
                        {r.verified && <span className="pf-tag ver">Verified</span>}
                      </div>
                    </div>
                    <div>
                      <div className="pf-lbl">Equipment</div>
                      <div className="pf-val">{r.equipment ? <span className="pf-eq" style={{ background: eq.bg, color: eq.color }}>{r.equipment}</span> : "—"}</div>
                    </div>
                    <div>
                      <div className="pf-lbl">Weight</div>
                      <div className="pf-val">{r.weight ? `${Number(r.weight).toLocaleString()} lbs` : "—"}</div>
                    </div>
                    <div>
                      <div className="pf-lbl">Rate</div>
                      <div className="pf-rate">{fmtMoney(r.rate)}</div>
                      <div className="pf-rpm">{fmtRpm(r.rate, r.miles)}</div>
                    </div>
                    <div><RowActions r={r} /></div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ── DETAIL / BOOKING MODAL ── */}
      {selected && (
        <div className="pf-overlay" onClick={() => setSelected(null)}>
          <div className="pf-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pf-modal-head">
              <div>
                <div className="pf-modal-title">{selected.source === "dispatcher" ? selected.title : `${selected.pickup} → ${selected.delivery}`}</div>
                <div className="pf-poster" style={{ marginTop: 0 }}>
                  <span>Posted by {selected.postedBy}</span>
                  {selected.source === "dispatcher" && <span className="pf-tag disp">Dispatcher</span>}
                </div>
              </div>
              <button className="pf-close" onClick={() => setSelected(null)} aria-label="Close">✕</button>
            </div>
            <div className="pf-modal-body">
              <div className="pf-detail-grid">
                <div><div className="pf-lbl">Pickup</div><div className="pf-val">{selected.pickup || "—"}</div></div>
                <div><div className="pf-lbl">Delivery</div><div className="pf-val">{selected.delivery || "—"}</div></div>
                <div><div className="pf-lbl">Rate</div><div className="pf-val">{fmtMoney(selected.rate)} {fmtRpm(selected.rate, selected.miles) && <span style={{ color: "#6B7A8D", fontWeight: 400 }}>· {fmtRpm(selected.rate, selected.miles)}</span>}</div></div>
                <div><div className="pf-lbl">Equipment</div><div className="pf-val">{selected.equipment || "—"}</div></div>
                <div><div className="pf-lbl">Load type</div><div className="pf-val">{selected.loadType || "—"}</div></div>
                <div><div className="pf-lbl">Weight</div><div className="pf-val">{selected.weight ? `${Number(selected.weight).toLocaleString()} lbs` : "—"}</div></div>
                <div><div className="pf-lbl">Miles</div><div className="pf-val">{selected.miles ? selected.miles.toLocaleString() : "—"}</div></div>
                <div><div className="pf-lbl">Pickup date</div><div className="pf-val">{fmtDate(selected.pickupDate)}</div></div>
                <div><div className="pf-lbl">Delivery date</div><div className="pf-val">{fmtDate(selected.deliveryDate)}</div></div>
              </div>

              {selected.notes && <div className="pf-notes"><b>Notes: </b>{selected.notes}</div>}

              {selected.source === "dispatcher" ? (
                selected.posterId === userId ? (
                  <div className="pf-own">This is your load. You can manage it from your dashboard.</div>
                ) : (
                  <button className="pf-btn pf-btn-purple" style={{ width: "100%" }} onClick={() => contactDispatcher(selected)}>
                    Contact Dispatcher
                  </button>
                )
              ) : bookedIds.includes(selected.id) ? (
                <div className="pf-btn pf-btn-booked" style={{ display: "block", textAlign: "center" }}>✓ Booking request sent</div>
              ) : (
                <>
                  {bookError && <div className="pf-modal-error">{bookError}</div>}
                  <div className="pf-grid2">
                    <div className="pf-field">
                      <div className="pf-lbl">Your name *</div>
                      <input className="pf-input" value={form.carrier_name} onChange={(e) => setForm({ ...form, carrier_name: e.target.value })} placeholder="Name or company" />
                    </div>
                    <div className="pf-field">
                      <div className="pf-lbl">Phone *</div>
                      <input className="pf-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 234 567 890" />
                    </div>
                  </div>
                  <div className="pf-field">
                    <div className="pf-lbl">MC number</div>
                    <input className="pf-input" value={form.mc_number} onChange={(e) => setForm({ ...form, mc_number: e.target.value })} placeholder="MC-123456" />
                  </div>
                  <div className="pf-field">
                    <div className="pf-lbl">Message</div>
                    <textarea className="pf-input" style={{ minHeight: 70, resize: "vertical" }} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Anything the poster should know" />
                  </div>
                  <button className="pf-btn pf-btn-blue" style={{ width: "100%" }} disabled={booking} onClick={() => submitBooking(selected)}>
                    {booking ? "Sending..." : userId ? "Send Booking Request" : "Sign up to book"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}