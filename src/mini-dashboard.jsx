import { useState, useEffect, useMemo } from "react";
import {
  LayoutDashboard,
  Plus,
  Trash2,
  Search,
  Database,
  TrendingUp,
  Layers,
  Clock,
  Check,
  AlertTriangle,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

/* ------------------------------------------------------------------
   SAQLASH QATLAMI
   1) Claude artifact ichida  -> window.storage (doimiy, sessiyalar
      orasida ham saqlanadi)
   2) O'z proyektingizda      -> localStorage (avtomatik fallback)
------------------------------------------------------------------ */
const STORAGE_KEY = "mini-dashboard-yozuvlar";

async function loadRecords() {
  if (typeof window !== "undefined" && window.storage) {
    try {
      const res = await window.storage.get(STORAGE_KEY);
      return res && res.value ? JSON.parse(res.value) : [];
    } catch {
      return []; // kalit hali yaratilmagan
    }
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function saveRecords(records) {
  const json = JSON.stringify(records);
  if (typeof window !== "undefined" && window.storage) {
    try {
      await window.storage.set(STORAGE_KEY, json);
      return true;
    } catch {
      /* pastdagi fallbackka o'tamiz */
    }
  }
  try {
    localStorage.setItem(STORAGE_KEY, json);
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */

const KATEGORIYALAR = ["Ish", "O'qish", "Shaxsiy", "Moliya", "Boshqa"];

const RANGLAR = {
  Ish: "#E8531F",
  "O'qish": "#1D5C4D",
  Shaxsiy: "#C9A227",
  Moliya: "#3D5FC0",
  Boshqa: "#7B7265",
};

function formatSon(n) {
  return Number(n || 0).toLocaleString("ru-RU");
}

function formatSana(iso) {
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return dd + "." + mm + "." + d.getFullYear() + " · " + hh + ":" + mi;
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;700&display=swap');

:root{
  --bg:#F2EDE3;
  --paper:#FCFAF4;
  --ink:#191714;
  --muted:#8A8173;
  --accent:#E8531F;
  --green:#1D5C4D;
}
.app-root{
  min-height:100vh;
  background-color:var(--bg);
  color:var(--ink);
  font-family:'IBM Plex Sans',sans-serif;
  background-image:
    repeating-linear-gradient(0deg, rgba(25,23,20,.04) 0 1px, transparent 1px 26px),
    repeating-linear-gradient(90deg, rgba(25,23,20,.04) 0 1px, transparent 1px 26px);
}
.font-display{font-family:'Syne',sans-serif;}
.font-mono{font-family:'IBM Plex Mono',monospace;}

.brut{background:var(--paper);border:2px solid var(--ink);box-shadow:5px 5px 0 var(--ink);}
.brut-sm{border:2px solid var(--ink);box-shadow:3px 3px 0 var(--ink);}
.brut-xs{border:2px solid var(--ink);box-shadow:2px 2px 0 var(--ink);}

.lbl{display:block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;margin:14px 0 6px;color:var(--muted);}
.inp{width:100%;background:var(--paper);border:2px solid var(--ink);padding:10px 12px;font-size:14px;color:var(--ink);outline:none;transition:box-shadow .15s ease;}
.inp:focus{box-shadow:3px 3px 0 var(--accent);}
.inp::placeholder{color:#B8AF9F;}
.sel{appearance:none;-webkit-appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%23191714' stroke-width='2' fill='none'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;padding-right:32px;cursor:pointer;}

.btn-main{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;background:var(--ink);color:var(--paper);border:2px solid var(--ink);padding:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:13px;box-shadow:4px 4px 0 var(--accent);cursor:pointer;transition:transform .12s ease, box-shadow .12s ease;font-family:'IBM Plex Sans',sans-serif;}
.btn-main:hover{transform:translate(-1px,-1px);box-shadow:5px 5px 0 var(--accent);}
.btn-main:active{transform:translate(3px,3px);box-shadow:0 0 0 var(--accent);}

.btn-ghost{display:inline-flex;align-items:center;gap:6px;border:2px solid var(--ink);background:var(--paper);color:var(--ink);padding:6px 10px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;cursor:pointer;box-shadow:2px 2px 0 var(--ink);transition:all .12s ease;font-family:'IBM Plex Sans',sans-serif;}
.btn-ghost:hover{transform:translate(-1px,-1px);box-shadow:3px 3px 0 var(--ink);}
.btn-ghost:active{transform:translate(2px,2px);box-shadow:0 0 0 var(--ink);}
.btn-ghost.danger{background:var(--accent);color:var(--paper);}

.del{display:flex;align-items:center;justify-content:center;width:32px;height:32px;flex:none;border:2px solid transparent;background:transparent;color:var(--muted);cursor:pointer;transition:all .12s ease;}
.del:hover{color:var(--accent);border-color:var(--ink);background:var(--paper);box-shadow:2px 2px 0 var(--ink);}

.row{border-bottom:2px dashed rgba(25,23,20,.15);animation:rowIn .25s ease both;}
.row:last-child{border-bottom:none;}
.row:hover{background:rgba(25,23,20,.035);}
@keyframes rowIn{from{opacity:0;transform:translateY(-4px);}to{opacity:1;transform:none;}}

.anim{animation:up .55s cubic-bezier(.2,.7,.3,1) both;}
.d0{animation-delay:0ms}.d1{animation-delay:60ms}.d2{animation-delay:120ms}
.d3{animation-delay:180ms}.d4{animation-delay:240ms}.d5{animation-delay:300ms}
.d6{animation-delay:360ms}.d7{animation-delay:420ms}
@keyframes up{from{opacity:0;transform:translateY(14px);}to{opacity:1;transform:none;}}

.badge-saved{background:var(--green) !important;color:var(--paper) !important;}

.list-scroll{max-height:480px;overflow-y:auto;}
.list-scroll::-webkit-scrollbar{width:10px;}
.list-scroll::-webkit-scrollbar-track{background:transparent;}
.list-scroll::-webkit-scrollbar-thumb{background:var(--ink);border:3px solid var(--paper);}
`;

function ChartTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const p = payload[0].payload;
  return (
    <div
      className="brut-sm px-3 py-2 text-xs"
      style={{ background: "var(--paper)" }}
    >
      <div className="font-bold">{p.nom}</div>
      <div className="font-mono">
        {p.soni} ta yozuv · {formatSon(p.qiymat)} qiymat
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, bg, delay }) {
  return (
    <div className={"brut p-4 anim " + delay}>
      <div
        className="brut-xs mb-3 flex h-9 w-9 items-center justify-center"
        style={{ background: bg }}
      >
        <Icon size={18} color="#FCFAF4" strokeWidth={2.5} />
      </div>
      <div className="font-mono text-2xl font-bold leading-none">{value}</div>
      <div
        className="mt-2 text-xs font-semibold uppercase tracking-wide"
        style={{ color: "var(--muted)" }}
      >
        {label}
      </div>
    </div>
  );
}

export default function MiniDashboard() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savedFlash, setSavedFlash] = useState(false);
  const [search, setSearch] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [xato, setXato] = useState("");
  const [form, setForm] = useState({
    nomi: "",
    kategoriya: "Ish",
    qiymat: "",
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      const data = await loadRecords();
      if (mounted) {
        setRecords(Array.isArray(data) ? data : []);
        setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  function flashSaved() {
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1600);
  }

  async function qoshish() {
    if (!form.nomi.trim()) {
      setXato("Avval nomini yozing");
      return;
    }
    setXato("");
    const yangi = {
      id: Date.now(),
      nomi: form.nomi.trim(),
      kategoriya: form.kategoriya,
      qiymat: form.qiymat === "" ? 0 : Number(form.qiymat) || 0,
      sana: new Date().toISOString(),
    };
    const next = [yangi, ...records];
    setRecords(next);
    setForm({ nomi: "", kategoriya: form.kategoriya, qiymat: "" });
    if (await saveRecords(next)) flashSaved();
  }

  async function ochirish(id) {
    const next = records.filter((r) => r.id !== id);
    setRecords(next);
    setConfirmClear(false);
    if (await saveRecords(next)) flashSaved();
  }

  async function hammasiniOchirish() {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3000);
      return;
    }
    setRecords([]);
    setConfirmClear(false);
    if (await saveRecords([])) flashSaved();
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.nomi.toLowerCase().includes(q) ||
        r.kategoriya.toLowerCase().includes(q)
    );
  }, [records, search]);

  const stats = useMemo(() => {
    const jami = records.length;
    const summa = records.reduce((s, r) => s + (r.qiymat || 0), 0);
    const faolKategoriya = new Set(records.map((r) => r.kategoriya)).size;
    const oxirgi = records[0]
      ? formatSana(records[0].sana).split(" · ")[0]
      : "—";
    return { jami, summa, faolKategoriya, oxirgi };
  }, [records]);

  const chartData = useMemo(() => {
    return KATEGORIYALAR.map((k) => {
      const items = records.filter((r) => r.kategoriya === k);
      return {
        nom: k,
        soni: items.length,
        qiymat: items.reduce((s, r) => s + (r.qiymat || 0), 0),
      };
    }).filter((d) => d.soni > 0);
  }, [records]);

  return (
    <div className="app-root">
      <style>{css}</style>

      <div className="mx-auto max-w-6xl px-4 py-8 md:px-8">
        {/* ----------------------------- HEADER ----------------------------- */}
        <header className="anim d0 mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="brut-sm flex h-12 w-12 items-center justify-center"
              style={{ background: "var(--accent)" }}
            >
              <LayoutDashboard size={24} color="#FCFAF4" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="font-display text-2xl font-extrabold uppercase leading-none tracking-tight md:text-3xl">
                Mini Panel
              </h1>
              <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
                Ma'lumotlaringiz avtomatik saqlanadi
              </p>
            </div>
          </div>

          <div
            className={
              "brut-sm flex items-center gap-2 px-3 py-2 text-xs font-bold uppercase tracking-wide " +
              (savedFlash ? "badge-saved" : "")
            }
            style={{ background: "var(--paper)" }}
          >
            {savedFlash ? (
              <>
                <Check size={15} strokeWidth={3} /> Saqlandi
              </>
            ) : (
              <>
                <Database size={15} /> {records.length} ta yozuv
              </>
            )}
          </div>
        </header>

        {/* ------------------------------ STATS ----------------------------- */}
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            icon={Database}
            label="Jami yozuvlar"
            value={stats.jami}
            bg="#E8531F"
            delay="d1"
          />
          <StatCard
            icon={TrendingUp}
            label="Umumiy qiymat"
            value={formatSon(stats.summa)}
            bg="#1D5C4D"
            delay="d2"
          />
          <StatCard
            icon={Layers}
            label="Kategoriyalar"
            value={stats.faolKategoriya}
            bg="#3D5FC0"
            delay="d3"
          />
          <StatCard
            icon={Clock}
            label="Oxirgi yozuv"
            value={stats.oxirgi}
            bg="#C9A227"
            delay="d4"
          />
        </div>

        {/* ------------------------------ MAIN ------------------------------ */}
        <div className="grid gap-5 lg:grid-cols-5">
          {/* Chap ustun: forma + diagramma */}
          <div className="space-y-5 lg:col-span-2">
            <section className="brut anim d5 p-5">
              <h2 className="font-display text-lg font-bold uppercase tracking-tight">
                Yangi yozuv
              </h2>

              <label className="lbl">Nomi</label>
              <input
                className="inp"
                value={form.nomi}
                onChange={(e) => setForm({ ...form, nomi: e.target.value })}
                onKeyDown={(e) => e.key === "Enter" && qoshish()}
                placeholder="Masalan: Yangi o'quvchilar ro'yxati"
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="lbl">Kategoriya</label>
                  <select
                    className="inp sel"
                    value={form.kategoriya}
                    onChange={(e) =>
                      setForm({ ...form, kategoriya: e.target.value })
                    }
                  >
                    {KATEGORIYALAR.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="lbl">Qiymat (ixtiyoriy)</label>
                  <input
                    className="inp font-mono"
                    type="number"
                    value={form.qiymat}
                    onChange={(e) =>
                      setForm({ ...form, qiymat: e.target.value })
                    }
                    onKeyDown={(e) => e.key === "Enter" && qoshish()}
                    placeholder="0"
                  />
                </div>
              </div>

              {xato && (
                <div
                  className="mt-3 flex items-center gap-1 text-sm font-semibold"
                  style={{ color: "var(--accent)" }}
                >
                  <AlertTriangle size={14} /> {xato}
                </div>
              )}

              <button className="btn-main mt-5" onClick={qoshish}>
                <Plus size={18} strokeWidth={2.5} /> Qo'shish
              </button>
            </section>

            <section className="brut anim d6 p-5">
              <h2 className="font-display mb-4 text-lg font-bold uppercase tracking-tight">
                Kategoriya bo'yicha
              </h2>
              {chartData.length === 0 ? (
                <div
                  className="flex h-40 items-center justify-center border-2 border-dashed text-sm"
                  style={{
                    borderColor: "rgba(25,23,20,.25)",
                    color: "var(--muted)",
                  }}
                >
                  Yozuv qo'shsangiz, diagramma chiqadi
                </div>
              ) : (
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={chartData}
                      margin={{ top: 4, right: 4, left: -28, bottom: 0 }}
                    >
                      <XAxis
                        dataKey="nom"
                        tick={{
                          fontSize: 11,
                          fill: "#191714",
                          fontFamily: "IBM Plex Mono, monospace",
                        }}
                        axisLine={{ stroke: "#191714", strokeWidth: 2 }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: "#8A8173" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        content={<ChartTooltip />}
                        cursor={{ fill: "rgba(25,23,20,0.06)" }}
                      />
                      <Bar dataKey="soni">
                        {chartData.map((d) => (
                          <Cell
                            key={d.nom}
                            fill={RANGLAR[d.nom]}
                            stroke="#191714"
                            strokeWidth={2}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>

          {/* O'ng ustun: yozuvlar ro'yxati */}
          <section className="brut anim d7 flex flex-col lg:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-black p-5 pb-4">
              <h2 className="font-display text-lg font-bold uppercase tracking-tight">
                Yozuvlar
              </h2>
              {records.length > 0 && (
                <button
                  className={"btn-ghost " + (confirmClear ? "danger" : "")}
                  onClick={hammasiniOchirish}
                >
                  <Trash2 size={13} />
                  {confirmClear ? "Aniq o'chirilsinmi?" : "Tozalash"}
                </button>
              )}
            </div>

            <div className="px-5 pt-4">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2"
                  style={{ color: "var(--muted)" }}
                />
                <input
                  className="inp"
                  style={{ paddingLeft: "38px" }}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Qidirish..."
                />
              </div>
            </div>

            <div className="list-scroll mt-2 flex-1 px-1 pb-2">
              {loading ? (
                <div
                  className="px-5 py-10 text-center font-mono text-sm"
                  style={{ color: "var(--muted)" }}
                >
                  Yuklanmoqda...
                </div>
              ) : filtered.length === 0 ? (
                <div
                  className="px-5 py-10 text-center text-sm"
                  style={{ color: "var(--muted)" }}
                >
                  {records.length === 0
                    ? "Hozircha yozuv yo'q. Chapdagi formadan birinchisini qo'shing."
                    : "Hech narsa topilmadi."}
                </div>
              ) : (
                <ul>
                  {filtered.map((r) => (
                    <li
                      key={r.id}
                      className="row flex items-center gap-3 px-4 py-3"
                    >
                      <span
                        className="h-3 w-3 flex-none"
                        style={{
                          background: RANGLAR[r.kategoriya] || "#7B7265",
                          border: "2px solid var(--ink)",
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold">
                          {r.nomi}
                        </div>
                        <div
                          className="text-xs"
                          style={{ color: "var(--muted)" }}
                        >
                          {r.kategoriya} · {formatSana(r.sana)}
                        </div>
                      </div>
                      {r.qiymat ? (
                        <div className="font-mono text-sm font-bold">
                          {formatSon(r.qiymat)}
                        </div>
                      ) : null}
                      <button
                        className="del"
                        title="O'chirish"
                        onClick={() => ochirish(r.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        <footer
          className="anim d7 mt-8 text-center text-xs"
          style={{ color: "var(--muted)" }}
        >
          Ma'lumotlar avtomatik saqlanadi — sahifani yopib qaytsangiz ham
          joyida turadi.
        </footer>
      </div>
    </div>
  );
}
