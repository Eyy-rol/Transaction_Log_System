import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../utils/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import {
  Wrench, Package, Clock, CheckCircle2, Users, ShieldCheck,
  TrendingUp, TrendingDown, AlertTriangle, ChevronRight,
  Activity, RefreshCw, Filter,
} from 'lucide-react';

/* ═══════════════════════════════════════
   STATIC CONFIG
═══════════════════════════════════════ */
const STATUS_CFG = {
  Received: { ring: 'ring-indigo-200',  bg: 'bg-indigo-50',   text: 'text-indigo-700',  dot: 'bg-indigo-500',  hex: '#6366f1' },
  Repaired: { ring: 'ring-amber-200',   bg: 'bg-amber-50',    text: 'text-amber-700',   dot: 'bg-amber-500',   hex: '#f59e0b' },
  Released: { ring: 'ring-emerald-200', bg: 'bg-emerald-50',  text: 'text-emerald-700', dot: 'bg-emerald-500', hex: '#10b981' },
  Borrowed: { ring: 'ring-violet-200',  bg: 'bg-violet-50',   text: 'text-violet-700',  dot: 'bg-violet-500',  hex: '#8b5cf6' },
  Returned: { ring: 'ring-cyan-200',    bg: 'bg-cyan-50',     text: 'text-cyan-700',    dot: 'bg-cyan-500',    hex: '#06b6d4' },
};

const SEV_BAR  = { critical: 'bg-red-500', high: 'bg-orange-400', medium: 'bg-amber-400' };
const SEV_PILL = {
  critical: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  high:     'bg-orange-50 text-orange-700 ring-1 ring-orange-200',
  medium:   'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
};

const AUDIT_COLORS = {
  DELETE_REPAIR:  'text-red-500',
  DELETE_BORROW:  'text-red-500',
  RELEASE_REPAIR: 'text-emerald-500',
  RETURN_BORROW:  'text-cyan-500',
  UPDATE_REPAIR:  'text-amber-500',
  CREATE_REPAIR:  'text-indigo-500',
  CREATE_BORROW:  'text-violet-500',
};

/* ═══════════════════════════════════════
   SMALL ATOMS
═══════════════════════════════════════ */
function StatusBadge({ status }) {
  const c = STATUS_CFG[status] ?? { ring: 'ring-gray-200', bg: 'bg-gray-50', text: 'text-gray-600', dot: 'bg-gray-400' };
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ring-1 ${c.ring} ${c.bg} ${c.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.dot}`} />
      {status}
    </span>
  );
}

function TypeChip({ type }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-extrabold tracking-widest uppercase
      ${type === 'Repair' ? 'bg-indigo-100 text-indigo-700' : 'bg-purple-100 text-purple-700'}`}>
      {type}
    </span>
  );
}

function Counter({ target }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!target) return;
    let cur = 0;
    const step = Math.max(1, Math.ceil(target / 32));
    const id = setInterval(() => {
      cur = Math.min(cur + step, target);
      setN(cur);
      if (cur >= target) clearInterval(id);
    }, 28);
    return () => clearInterval(id);
  }, [target]);
  return <>{n}</>;
}

function BarTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-gray-900 border border-white/10 text-white text-xs rounded-xl px-3.5 py-2.5 shadow-2xl pointer-events-none">
      <p className="font-bold text-gray-400 mb-1.5">{label}</p>
      {payload.map(p => (
        <div key={p.name} className="flex items-center gap-2 mb-0.5">
          <span className="w-2 h-2 rounded-full" style={{ background: p.fill }} />
          <span className="capitalize text-gray-300">{p.name}</span>
          <span className="font-bold ml-auto pl-3">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

function PieTip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0];
  return (
    <div className="bg-gray-900 border border-white/10 text-white text-xs rounded-xl px-3 py-2 shadow-2xl pointer-events-none">
      <div className="flex items-center gap-2">
        <span className="w-2 h-2 rounded-full" style={{ background: d.payload.color }} />
        <span className="font-bold">{d.name}:</span>
        <span className="ml-1">{d.value}</span>
      </div>
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="w-7 h-7 border-3 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" style={{ borderWidth: 3 }} />
    </div>
  );
}

/* ═══════════════════════════════════════
   DATA PROCESSING HELPERS
═══════════════════════════════════════ */

// Build last-6-months bar chart data from flat array of transactions
function buildMonthlyData(repairs, borrows) {
  const months = {};
  const now = new Date();

  // Initialize last 6 months
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = d.toLocaleString('default', { month: 'short' });
    months[key] = { month: key, repairs: 0, borrows: 0 };
  }

  repairs.forEach(r => {
    const d = new Date(r.receive_date || r.created_at);
    const key = d.toLocaleString('default', { month: 'short' });
    if (months[key]) months[key].repairs++;
  });

  borrows.forEach(b => {
    const d = new Date(b.borrow_date || b.created_at);
    const key = d.toLocaleString('default', { month: 'short' });
    if (months[key]) months[key].borrows++;
  });

  return Object.values(months);
}

// Build pie data from repair + borrow status counts
function buildPieData(repairs, borrows) {
  const counts = { Received: 0, Repaired: 0, Released: 0, Borrowed: 0, Returned: 0 };
  repairs.forEach(r => { if (counts[r.status] !== undefined) counts[r.status]++; });
  borrows.forEach(b => { if (counts[b.status] !== undefined) counts[b.status]++; });
  return Object.entries(counts)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value, color: STATUS_CFG[name]?.hex ?? '#94a3b8' }));
}

// Determine urgency of a pending item
function getSeverity(item) {
  if (item._type === 'Borrow') {
    const days = Math.floor((Date.now() - new Date(item.borrow_date)) / 86400000);
    if (days >= 7) return 'critical';
    if (days >= 4) return 'high';
    return 'medium';
  }
  // Repair
  const days = Math.floor((Date.now() - new Date(item.receive_date || item.created_at)) / 86400000);
  if (days >= 5) return 'high';
  if (days >= 2) return 'medium';
  return 'medium';
}

function daysAgo(dateStr) {
  const d = Math.floor((Date.now() - new Date(dateStr)) / 86400000);
  if (d === 0) return 'today';
  if (d === 1) return '1d ago';
  return `${d}d ago`;
}

function timeAgo(dateStr) {
  const s = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

/* ═══════════════════════════════════════
   MAIN DASHBOARD
═══════════════════════════════════════ */
export default function Dashboard({ onTabChange, username }) {
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(null);

  // Raw data from API
  const [allRepairs, setAllRepairs]   = useState([]);
  const [allBorrows, setAllBorrows]   = useState([]);
  const [auditEvents, setAuditEvents] = useState([]);

  // Derived
  const [kpi, setKpi]           = useState({});
  const [monthlyData, setMonthly] = useState([]);
  const [pieData, setPie]         = useState([]);
  const [pending, setPending]     = useState([]);
  const [recent, setRecent]       = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rAll, bAll, auditRes] = await Promise.all([
        api.get('/repairs?limit=500'),
        api.get('/borrows?limit=500'),
        api.get('/audit-log?limit=8'),
      ]);

      const repairs = rAll.data  ?? [];
      const borrows = bAll.data  ?? [];
      const audit   = auditRes.data ?? [];

      setAllRepairs(repairs);
      setAllBorrows(borrows);
      setAuditEvents(audit);

      // KPIs
      const pendingRepairs = repairs.filter(r => r.status === 'Received' || r.status === 'Repaired');
      const activeBorrows  = borrows.filter(b => b.status === 'Borrowed');
      const releasedThisMonth = repairs.filter(r => {
        if (r.status !== 'Released') return false;
        const d = new Date(r.release_date || r.created_at);
        const now = new Date();
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      });

      const officeSet = new Set(repairs.map(r => r.office_name).filter(Boolean));

      setKpi({
        totalRepairs:    repairs.length,
        activeBorrows:   activeBorrows.length,
        pendingActions:  pendingRepairs.length + activeBorrows.length,
        releasedMonth:   releasedThisMonth.length,
        officesServed:   officeSet.size,
        auditTotal:      auditRes.pagination?.total ?? audit.length,
      });

      // Charts
      setMonthly(buildMonthlyData(repairs, borrows));
      setPie(buildPieData(repairs, borrows));

      // Pending (urgent tasks)
      const urgentItems = [
        ...pendingRepairs.map(r => ({ ...r, _type: 'Repair' })),
        ...activeBorrows.map(b => ({ ...b, _type: 'Borrow' })),
      ]
        .map(item => ({ ...item, _severity: getSeverity(item) }))
        .sort((a, b) => {
          const order = { critical: 0, high: 1, medium: 2 };
          return (order[a._severity] ?? 3) - (order[b._severity] ?? 3);
        })
        .slice(0, 5);
      setPending(urgentItems);

      // Recent transactions (latest 6, mixed)
      const combined = [
        ...repairs.map(r => ({ ...r, _type: 'Repair', _sortDate: r.created_at })),
        ...borrows.map(b => ({ ...b, _type: 'Borrow', _sortDate: b.created_at })),
      ]
        .sort((a, b) => new Date(b._sortDate) - new Date(a._sortDate))
        .slice(0, 6);
      setRecent(combined);

      setLastRefresh(new Date());
    } catch (e) {
      console.error('Dashboard load error', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  /* KPI card definitions — values filled from state */
  const KPI_CARDS = [
    { label: 'Total Repairs',       value: kpi.totalRepairs,   sub: 'All time',           up: true,  trend: '', icon: Wrench,       grad: 'from-indigo-500 to-indigo-700'   },
    { label: 'Active Borrows',      value: kpi.activeBorrows,  sub: 'Not yet returned',   up: kpi.activeBorrows === 0, trend: '', icon: Package,      grad: 'from-violet-500 to-violet-700'   },
    { label: 'Pending Actions',     value: kpi.pendingActions, sub: 'Need attention',     up: kpi.pendingActions === 0, trend: '', icon: Clock,        grad: 'from-amber-500 to-amber-600'     },
    { label: 'Released This Month', value: kpi.releasedMonth,  sub: 'Completed & closed', up: true,  trend: '', icon: CheckCircle2, grad: 'from-emerald-500 to-emerald-700'  },
    { label: 'Offices Served',      value: kpi.officesServed,  sub: 'Distinct departments',up: true, trend: '', icon: Users,        grad: 'from-sky-500 to-sky-600'          },
    { label: 'Audit Events',        value: kpi.auditTotal,     sub: 'Total logged actions',up: true, trend: '', icon: ShieldCheck,  grad: 'from-rose-500 to-rose-600'        },
  ];

  const totalTransactions = (kpi.totalRepairs ?? 0) + (allBorrows.length ?? 0);

  return (
    <div className="space-y-5">

      {/* ── Page Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            Welcome back, <span className="font-extrabold text-indigo-600">{username || 'admin'}</span>
            {lastRefresh && (
              <span className="ml-2 text-gray-300">· updated {timeAgo(lastRefresh)}</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-2 text-xs font-semibold text-gray-400
                           bg-white border border-gray-200 px-3 py-1.5 rounded-xl">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Live data
          </span>
          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 bg-white border border-gray-200
                       px-3 py-1.5 rounded-xl hover:bg-slate-50 hover:border-indigo-300 hover:text-indigo-600
                       transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {loading && !kpi.totalRepairs ? (
        <Spinner />
      ) : (
        <>
          {/* ── KPI CARDS ── */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
            {KPI_CARDS.map(({ label, value, sub, up, icon: Icon, grad }, i) => (
              <div key={label}
                className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100
                           hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 cursor-default">
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${grad} flex items-center justify-center shadow-sm shrink-0`}>
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <span className={`flex items-center gap-0.5 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full
                    ${up ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
                    {up ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                    {value ?? 0}
                  </span>
                </div>
                <p className="text-2xl font-black text-gray-900 tabular-nums leading-none mb-1">
                  <Counter target={value ?? 0} />
                </p>
                <p className="text-xs font-bold text-gray-700 leading-tight">{label}</p>
                <p className="text-[10px] text-gray-400 mt-0.5 leading-tight">{sub}</p>
              </div>
            ))}
          </div>

          {/* ── CHARTS ── */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-3.5">

            {/* Bar chart */}
            <div className="xl:col-span-2 bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-sm font-extrabold text-gray-900">Monthly Activity</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Repairs vs. Borrows — last 6 months</p>
                </div>
                <button
                  onClick={() => onTabChange?.('repair')}
                  className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 border border-gray-200
                             px-3 py-1.5 rounded-xl hover:bg-slate-50 hover:border-indigo-300 hover:text-indigo-600 transition-all">
                  <Filter className="w-3.5 h-3.5" /> View Logs
                </button>
              </div>
              {monthlyData.length > 0 ? (
                <ResponsiveContainer width="100%" height={210}>
                  <BarChart data={monthlyData} barSize={11} barCategoryGap="38%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="month"
                      tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 700, fontFamily: 'Nunito, sans-serif' }}
                      axisLine={false} tickLine={false} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#94a3b8', fontWeight: 700, fontFamily: 'Nunito, sans-serif' }}
                      axisLine={false} tickLine={false} width={26} allowDecimals={false} />
                    <Tooltip content={<BarTip />} cursor={{ fill: '#f8fafc', radius: 6 }} />
                    <Bar dataKey="repairs" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="borrows" fill="#c7d2fe" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-52 flex items-center justify-center text-sm text-gray-400">No data yet</div>
              )}
              <div className="flex items-center gap-5 mt-3">
                {[{ c: 'bg-indigo-500', l: 'Repairs' }, { c: 'bg-indigo-200', l: 'Borrows' }].map(x => (
                  <div key={x.l} className="flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-sm ${x.c}`} />
                    <span className="text-[11px] font-semibold text-gray-500">{x.l}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Pie chart */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
              <div className="mb-4">
                <h2 className="text-sm font-extrabold text-gray-900">Status Distribution</h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  {totalTransactions} total transactions
                </p>
              </div>
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%"
                         innerRadius={46} outerRadius={72}
                         paddingAngle={3} dataKey="value" stroke="none">
                      {pieData.map(d => <Cell key={d.name} fill={d.color} />)}
                    </Pie>
                    <Tooltip content={<PieTip />} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-40 flex items-center justify-center text-sm text-gray-400">No data yet</div>
              )}
              <div className="mt-3 space-y-2">
                {pieData.map(d => (
                  <div key={d.name} className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: d.color }} />
                    <span className="text-[11px] font-semibold text-gray-600 flex-1">{d.name}</span>
                    <div className="w-14 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full"
                           style={{ width: `${totalTransactions ? (d.value / totalTransactions) * 100 : 0}%`, background: d.color }} />
                    </div>
                    <span className="text-[11px] font-bold text-gray-500 w-5 text-right tabular-nums">{d.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── BOTTOM ROW ── */}
          <div className="grid grid-cols-1 xl:grid-cols-5 gap-3.5">

            {/* Recent Transactions */}
            <div className="xl:col-span-3 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <div>
                  <h2 className="text-sm font-extrabold text-gray-900">Recent Transactions</h2>
                  <p className="text-xs text-gray-400 mt-0.5">Latest 6 entries across all types</p>
                </div>
                <button
                  onClick={() => onTabChange?.('repair')}
                  className="text-xs font-extrabold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition-colors">
                  View all <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
              {recent.length === 0 ? (
                <div className="py-12 text-center text-sm text-gray-400">No transactions yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-50 border-b border-gray-100">
                        {['ID', 'Type', 'Item / Details', 'Person', 'Date', 'Status'].map(h => (
                          <th key={h} className="px-4 py-2.5 text-left text-[10px] font-extrabold text-gray-400 uppercase tracking-wider whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {recent.map(t => (
                        <tr key={`${t._type}-${t.id}`}
                            className="border-b border-gray-50 last:border-0 hover:bg-indigo-50/40 transition-colors cursor-pointer">
                          <td className="px-4 py-3 font-mono text-[11px] text-gray-400">#{t.id}</td>
                          <td className="px-4 py-3"><TypeChip type={t._type} /></td>
                          <td className="px-4 py-3 max-w-[130px]">
                            <p className="text-xs font-semibold text-gray-800 truncate">
                              {t._type === 'Repair' ? t.product_name : t.item_name}
                            </p>
                            <p className="text-[10px] text-gray-400 truncate">
                              {t._type === 'Repair' ? t.office_name : `Borrower: ${t.borrower_name}`}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">
                            {t._type === 'Repair' ? t.brought_by : t.released_by}
                          </td>
                          <td className="px-4 py-3 text-[11px] text-gray-400 whitespace-nowrap">
                            {(t._type === 'Repair' ? t.receive_date : t.borrow_date)?.split('T')[0]}
                          </td>
                          <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Right column */}
            <div className="xl:col-span-2 flex flex-col gap-3.5">

              {/* Urgent Tasks */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 bg-red-100 rounded-xl flex items-center justify-center">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                    </div>
                    <div>
                      <h2 className="text-sm font-extrabold text-gray-900 leading-tight">Urgent Tasks</h2>
                      <p className="text-[10px] text-gray-400">Require immediate attention</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-white bg-red-500 px-2 py-0.5 rounded-full">
                      {pending.length}
                    </span>
                    <button
                      onClick={() => onTabChange?.('pending')}
                      className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 transition-colors">
                      All <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                {pending.length === 0 ? (
                  <div className="py-8 text-center text-sm text-gray-400">🎉 No pending items!</div>
                ) : (
                  <div className="divide-y divide-gray-50">
                    {pending.map(item => (
                      <div key={`${item._type}-${item.id}`}
                           className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50/80 transition-colors cursor-pointer"
                           onClick={() => onTabChange?.('pending')}>
                        <div className={`w-0.5 self-stretch rounded-full shrink-0 ${SEV_BAR[item._severity] ?? 'bg-gray-300'}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-gray-700 leading-snug truncate">
                            {item._type === 'Repair'
                              ? `${item.product_name} — ${item.status === 'Received' ? 'awaiting repair' : 'awaiting release'}`
                              : `${item.item_name} — overdue return`}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <TypeChip type={item._type} />
                            <span className="text-[10px] text-gray-400">
                              #{item.id} · {daysAgo(item._type === 'Repair' ? item.receive_date : item.borrow_date)}
                            </span>
                          </div>
                        </div>
                        <span className={`shrink-0 text-[10px] font-extrabold px-2 py-0.5 rounded-full ${SEV_PILL[item._severity] ?? 'bg-gray-100 text-gray-500'}`}>
                          {item._severity?.charAt(0).toUpperCase() + item._severity?.slice(1)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Audit Activity */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 bg-indigo-100 rounded-xl flex items-center justify-center">
                      <Activity className="w-3.5 h-3.5 text-indigo-600" />
                    </div>
                    <div>
                      <h2 className="text-sm font-extrabold text-gray-900 leading-tight">Audit Activity</h2>
                      <p className="text-[10px] text-gray-400">Recent admin actions</p>
                    </div>
                  </div>
                  <button
                    onClick={() => onTabChange?.('audit')}
                    className="text-xs font-extrabold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition-colors">
                    Full log <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                {auditEvents.length === 0 ? (
                  <div className="py-8 text-center text-sm text-gray-400">No audit records yet.</div>
                ) : (
                  <div className="divide-y divide-gray-50">
                    {auditEvents.map((a, i) => (
                      <div key={a.id ?? i}
                           className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors cursor-pointer"
                           onClick={() => onTabChange?.('audit')}>
                        <div className="w-7 h-7 bg-gray-900 rounded-lg flex items-center justify-center shrink-0">
                          <ShieldCheck className="w-3.5 h-3.5 text-gray-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-[11px] font-extrabold tracking-wide ${AUDIT_COLORS[a.action] ?? 'text-gray-500'}`}>
                            {a.action.replace(/_/g, ' ')}
                          </p>
                          <p className="text-[10px] text-gray-400 truncate">
                            {a.target_type?.replace(/_/g, ' ')} #{a.target_id}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[10px] font-semibold text-gray-400 whitespace-nowrap">
                            {timeAgo(a.created_at)}
                          </p>
                          <p className="text-[10px] text-gray-300">{a.admin_username}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </div>
        </>
      )}
    </div>
  );
}
