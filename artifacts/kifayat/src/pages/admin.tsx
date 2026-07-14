import { useState, useEffect, useCallback, useRef } from "react";
import { useLocation } from "wouter";
import { useAuth } from "../lib/auth-store";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend, AreaChart, Area,
  LineChart, Line, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";

const API = (path: string, opts?: RequestInit) =>
  fetch(path, { credentials: "include", ...opts });

const json = async (path: string, opts?: RequestInit) => {
  const r = await API(path, opts);
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
};

const post = (path: string, body: unknown) =>
  json(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const put = (path: string, body: unknown) =>
  json(path, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const del = (path: string) => json(path, { method: "DELETE" });

// ─── Shared components ────────────────────────────────────────────────────────

const Btn = ({ onClick, children, danger, small, disabled }: {
  onClick?: () => void; children: React.ReactNode; danger?: boolean; small?: boolean; disabled?: boolean;
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`${small ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm"} rounded-lg font-medium border transition-all duration-200 shadow-sm ${
      danger
        ? "bg-red-50 text-red-700 border-red-200 hover:bg-red-100 hover:shadow-md"
        : "bg-white text-gray-800 border-gray-200 hover:bg-gray-50 hover:shadow-md hover:border-gray-300"
    } disabled:opacity-50 disabled:cursor-not-allowed`}
  >
    {children}
  </button>
);

const Input = ({ value, onChange, placeholder, type = "text", className = "" }: {
  value: string; onChange: (v: string) => void; placeholder?: string; type?: string; className?: string;
}) => (
  <input
    type={type}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
    className={`bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-maroon/20 focus:border-maroon/50 transition-all duration-200 ${className}`}
  />
);

const Badge = ({ status }: { status: string }) => {
  const map: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800 border-amber-200",
    confirmed: "bg-blue-100 text-blue-800 border-blue-200",
    shipped: "bg-purple-100 text-purple-800 border-purple-200",
    delivered: "bg-emerald-100 text-emerald-800 border-emerald-200",
    cancelled: "bg-red-100 text-red-800 border-red-200",
  };
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${map[status] ?? "bg-gray-100 text-gray-600 border-gray-200"}`}>
      {status}
    </span>
  );
};

const Stat = ({ label, value, sub, icon }: { label: string; value: string | number; sub?: string, icon?: React.ReactNode }) => (
  <motion.div 
    whileHover={{ y: -4, scale: 1.02 }} 
    transition={{ type: "spring", stiffness: 300 }}
    className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm relative overflow-hidden group"
  >
    <div className="absolute inset-0 bg-gradient-to-br from-maroon/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
    <div className="flex justify-between items-start">
      <div>
        <p className="text-gray-500 text-xs uppercase tracking-widest font-semibold mb-2">{label}</p>
        <p className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">{value}</p>
      </div>
      {icon && <div className="text-gray-400 group-hover:text-maroon transition-colors">{icon}</div>}
    </div>
    {sub && <p className="text-xs text-gray-400 mt-3 font-medium">{sub}</p>}
  </motion.div>
);

const fmt = (n: number) => `Rs. ${Number(n || 0).toLocaleString()}`;
const fmtDate = (d: string) => new Date(d).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" });
const fmtK = (n: number) => {
  if (n >= 1_000_000) return `Rs.${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `Rs.${(n / 1_000).toFixed(0)}k`;
  return `Rs.${n}`;
};

// ─── Table helper ─────────────────────────────────────────────────────────────

function Table({ cols, rows }: { cols: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto bg-white border border-gray-200 rounded-2xl shadow-sm">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wider">
            {cols.map((c) => (
              <th key={c} className="text-left px-5 py-4 border-b border-gray-200 whitespace-nowrap font-semibold">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <AnimatePresence>
            {rows.length === 0 && (
              <motion.tr initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <td colSpan={cols.length} className="px-5 py-12 text-center text-gray-400">No records found</td>
              </motion.tr>
            )}
            {rows.map((row, i) => (
              <motion.tr 
                key={i} 
                initial={{ opacity: 0, y: 10 }} 
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="border-b border-gray-100 hover:bg-gray-50/80 transition-colors"
              >
                {row.map((cell, j) => <td key={j} className="px-5 py-4 text-gray-700 align-top">{cell}</td>)}
              </motion.tr>
            ))}
          </AnimatePresence>
        </tbody>
      </table>
    </div>
  );
}

// ─── Chart tooltip ────────────────────────────────────────────────────────────

const ChartTooltip = ({ active, payload, label, money }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white/95 backdrop-blur-md border border-gray-200 rounded-xl px-4 py-3 text-sm shadow-xl">
      {label && <p className="text-gray-500 mb-2 font-medium">{label}</p>}
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-2 mt-1">
          <div className="w-2 h-2 rounded-full" style={{ background: p.color || "#800000" }} />
          <p className="text-gray-700">
            <span className="opacity-70">{p.name}:</span> <span className="font-semibold">{money ? fmtK(p.value) : p.value?.toLocaleString()}</span>
          </p>
        </div>
      ))}
    </div>
  );
};

// ─── Overview ─────────────────────────────────────────────────────────────────

function Overview() {
  const [stats, setStats] = useState<any>(null);
  const [orders, setOrders] = useState<any>(null);
  const [users, setUsers] = useState<any>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    Promise.all([
      json("/api/products/stats"),
      json("/api/orders/admin?limit=5"),
      json("/api/users?limit=1"),
    ])
      .then(([p, o, u]) => { setStats(p); setOrders(o); setUsers(u); })
      .catch((e) => setErr(e.message));
  }, []);

  if (err) return <p className="text-red-400">Error: {err}</p>;
  if (!stats) return <p className="text-gray-400">Loading…</p>;

  const revenue = orders?.orders?.reduce((s: number, o: any) => s + (o.totalAmount || 0), 0) ?? 0;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
    >
      <div>
        <h2 className="text-3xl font-extrabold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent mb-2">Overview</h2>
        <p className="text-gray-500 text-sm">A quick glance at your store's performance.</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <Stat label="Total Products" value={stats.total?.toLocaleString()} icon="📦" />
        <Stat label="In Stock" value={stats.inStock?.toLocaleString()} icon="✅" />
        <Stat label="Out of Stock" value={stats.outOfStock?.toLocaleString()} icon="⚠️" />
        <Stat label="Total Users" value={users?.pagination?.total ?? "–"} icon="👥" />
      </div>
      <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-gray-800">Recent Orders</h3>
          <div className="w-2 h-2 rounded-full bg-maroon animate-pulse" />
        </div>
        <Table
          cols={["Order ID", "Customer", "Amount", "Status", "Date"]}
          rows={(orders?.orders ?? []).map((o: any) => [
            <span className="font-mono text-gray-500">{o._id?.slice(-8)}</span>,
            o.user?.name ?? "–",
            <span className="font-semibold text-gray-900">{fmt(o.totalAmount)}</span>,
            <Badge status={o.status} />,
            fmtDate(o.createdAt),
          ])}
        />
      </div>
    </motion.div>
  );
}

// ─── Analytics ────────────────────────────────────────────────────────────────

const PIE_COLORS = ["#800000", "#D4A574", "#F5E6D3"];
const BAR_COLORS = ["#800000", "#A0522D", "#D4A574", "#8B7355", "#CD853F", "#DEB887", "#F5E6D3"];

function Analytics() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const load = () => {
    setLoading(true);
    json("/api/products/analytics")
      .then((d) => setData(d))
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  if (loading) return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900">Analytics</h2>
      <div className="flex items-center gap-3 text-gray-500 py-8">
        <div className="w-5 h-5 border-2 border-maroon border-t-transparent rounded-full animate-spin" />
        Running aggregations…
      </div>
    </div>
  );

  if (err) return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-gray-900">Analytics</h2>
      <p className="text-red-600">Error: {err}</p>
      <Btn onClick={load}>Retry</Btn>
    </div>
  );

  if (!data) return null;

  const {
    categoryBreakdown = [],
    stockHealth = {},
    totalInventoryValue = {},
    noImageCount = 0,
    priceRanges = [],
    recentBatches = [],
  } = data;

  const pieData = [
    { name: "In Stock (>5)", value: stockHealth.inStock ?? 0 },
    { name: "Low Stock (1–5)", value: stockHealth.lowStock ?? 0 },
    { name: "Out of Stock", value: stockHealth.outOfStock ?? 0 },
  ].filter((d) => d.value > 0);

  const topByValue = [...categoryBreakdown]
    .sort((a: any, b: any) => b.totalRetailValue - a.totalRetailValue)
    .slice(0, 10);

  const catChartData = categoryBreakdown.slice(0, 15).map((c: any) => ({
    ...c,
    shortCat: c.category.length > 20 ? c.category.substring(0, 20) + "…" : c.category,
  }));

  const profitPotential = (totalInventoryValue.totalRetailValue || 0) - (totalInventoryValue.totalWholesaleValue || 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">Analytics</h2>
        <Btn small onClick={load}>↻ Refresh</Btn>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat
          label="Total Products"
          value={(totalInventoryValue.totalProducts || 0).toLocaleString()}
          sub={`${(totalInventoryValue.totalUnits || 0).toLocaleString()} units in stock`}
        />
        <Stat
          label="Wholesale Value"
          value={fmtK(totalInventoryValue.totalWholesaleValue || 0)}
          sub="Cost of inventory"
        />
        <Stat
          label="Retail Value"
          value={fmtK(totalInventoryValue.totalRetailValue || 0)}
          sub="At selling price"
        />
        <Stat
          label="Profit Potential"
          value={fmtK(profitPotential)}
          sub={profitPotential > 0
            ? `${Math.round((profitPotential / (totalInventoryValue.totalWholesaleValue || 1)) * 100)}% margin`
            : "Set pricing first"}
        />
      </div>

      {/* Stock health + No image warning */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
          <p className="text-green-700 text-xs uppercase tracking-wider mb-1">In Stock</p>
          <p className="text-2xl font-bold text-green-800">{(stockHealth.inStock || 0).toLocaleString()}</p>
          <p className="text-xs text-green-600 mt-1">More than 5 units</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <p className="text-amber-700 text-xs uppercase tracking-wider mb-1">Low Stock</p>
          <p className="text-2xl font-bold text-amber-800">{(stockHealth.lowStock || 0).toLocaleString()}</p>
          <p className="text-xs text-amber-600 mt-1">1–5 units remaining</p>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <p className="text-red-700 text-xs uppercase tracking-wider mb-1">Out of Stock</p>
          <p className="text-2xl font-bold text-red-800">{(stockHealth.outOfStock || 0).toLocaleString()}</p>
          <p className="text-xs text-red-600 mt-1">Zero units</p>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
          <p className="text-gray-600 text-xs uppercase tracking-wider mb-1">No Image</p>
          <p className="text-2xl font-bold text-gray-700">{noImageCount.toLocaleString()}</p>
          <p className="text-xs text-gray-500 mt-1">Missing product photo</p>
        </div>
      </div>

      {/* Row 1: Category bar + Stock pie */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Products per category (top 15) */}
        <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-800 mb-4">Products by Category (Top 15)</h3>
          {catChartData.length === 0 ? (
            <p className="text-gray-400 text-sm py-8 text-center">No data yet — upload a CSV to see categories.</p>
          ) : (
            <ResponsiveContainer width="100%" height={380}>
              <BarChart data={catChartData} layout="vertical" margin={{ left: 0, right: 30, top: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                <XAxis type="number" tick={{ fill: "#6b7280", fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis
                  type="category"
                  dataKey="shortCat"
                  tick={{ fill: "#374151", fontSize: 10 }}
                  width={140}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(128,0,0,0.03)" }} />
                <Bar dataKey="count" name="Products" radius={[0, 4, 4, 0]} maxBarSize={20}>
                  {catChartData.map((_: any, i: number) => (
                    <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Stock health donut */}
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-800 mb-4">Stock Health</h3>
          {pieData.length === 0 ? (
            <p className="text-gray-400 text-sm py-8 text-center">No products yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="45%"
                  innerRadius={60}
                  outerRadius={95}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((_: any, i: number) => (
                    <Cell key={i} fill={PIE_COLORS[i]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: any) => [v.toLocaleString(), ""]}
                  contentStyle={{ background: "#ffffff", border: "1px solid #e5e7eb", borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: "#6b7280" }}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => <span style={{ color: "#374151", fontSize: 11 }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
          {pieData.length > 0 && (
            <div className="mt-2 text-center">
              <p className="text-xs text-gray-500">
                {Math.round(((stockHealth.inStock || 0) / Math.max(stockHealth.total || 1, 1)) * 100)}% fully stocked
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Price ranges + Top categories by value */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Price range distribution */}
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-800 mb-1">Price Range Distribution</h3>
          <p className="text-xs text-gray-500 mb-4">Retail price (PKR)</p>
          {priceRanges.length === 0 ? (
            <p className="text-gray-400 text-sm py-8 text-center">No pricing data — set markup first.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={priceRanges} margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis dataKey="range" tick={{ fill: "#6b7280", fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: "#6b7280", fontSize: 10 }} tickLine={false} axisLine={false} width={45} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(128,0,0,0.04)" }} />
                <Bar dataKey="count" name="Products" fill="#800000" radius={[4, 4, 0, 0]} maxBarSize={50} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top categories by retail inventory value */}
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-800 mb-1">Top Categories by Inventory Value</h3>
          <p className="text-xs text-gray-500 mb-4">Retail price × stock units</p>
          {topByValue.length === 0 ? (
            <p className="text-gray-400 text-sm py-8 text-center">No data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={topByValue.map((c: any) => ({
                  ...c,
                  shortCat: c.category.length > 16 ? c.category.substring(0, 16) + "…" : c.category,
                }))}
                layout="vertical"
                margin={{ left: 0, right: 30, top: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: "#6b7280", fontSize: 10 }}
                  tickFormatter={(v) => fmtK(v)}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortCat"
                  tick={{ fill: "#374151", fontSize: 10 }}
                  width={120}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  content={<ChartTooltip money />}
                  cursor={{ fill: "rgba(128,0,0,0.03)" }}
                />
                <Bar dataKey="totalRetailValue" name="Retail Value" radius={[0, 4, 4, 0]} maxBarSize={18}>
                  {topByValue.map((_: any, i: number) => (
                    <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Row 3: Avg price per category + Recent batches */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Avg retail price per category */}
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-800 mb-1">Avg. Retail Price by Category</h3>
          <p className="text-xs text-gray-500 mb-4">Top 12 categories</p>
          {categoryBreakdown.length === 0 ? (
            <p className="text-gray-400 text-sm py-8 text-center">No data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={categoryBreakdown.slice(0, 12).map((c: any) => ({
                  ...c,
                  shortCat: c.category.length > 18 ? c.category.substring(0, 18) + "…" : c.category,
                }))}
                margin={{ left: 0, right: 10, top: 5, bottom: 60 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                <XAxis
                  dataKey="shortCat"
                  tick={{ fill: "#6b7280", fontSize: 9 }}
                  angle={-35}
                  textAnchor="end"
                  interval={0}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fill: "#6b7280", fontSize: 10 }}
                  tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                  tickLine={false}
                  axisLine={false}
                  width={40}
                />
                <Tooltip
                  content={<ChartTooltip money />}
                  cursor={{ fill: "rgba(128,0,0,0.04)" }}
                />
                <Bar dataKey="avgRetailPrice" name="Avg Retail" fill="#800000" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Recent upload batches */}
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-800 mb-4">Recent Upload Batches</h3>
          {recentBatches.length === 0 ? (
            <p className="text-gray-400 text-sm py-8 text-center">No CSV uploads yet.</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={recentBatches} margin={{ left: 0, right: 10, top: 5, bottom: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "#6b7280", fontSize: 9 }}
                    angle={-30}
                    textAnchor="end"
                    interval={0}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis tick={{ fill: "#6b7280", fontSize: 10 }} tickLine={false} axisLine={false} width={40} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(128,0,0,0.04)" }} />
                  <Bar dataKey="count" name="Products" fill="#800000" radius={[4, 4, 0, 0]} maxBarSize={50} />
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-3 space-y-1">
                {recentBatches.map((b: any, i: number) => (
                  <div key={i} className="flex justify-between text-xs text-gray-600">
                    <span className="truncate">{b.label}</span>
                    <span className="text-gray-900 font-medium ml-2">{b.count.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Category detail table */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-gray-800 mb-3">Category Breakdown</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="text-gray-600 border-b border-gray-200">
                <th className="text-left py-2 pr-4">Category</th>
                <th className="text-right py-2 pr-4">Products</th>
                <th className="text-right py-2 pr-4">Stock Units</th>
                <th className="text-right py-2 pr-4">Avg. Wholesale</th>
                <th className="text-right py-2 pr-4">Avg. Retail</th>
                <th className="text-right py-2">Retail Value</th>
              </tr>
            </thead>
            <tbody>
              {categoryBreakdown.map((c: any, i: number) => (
                <tr key={i} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-1.5 pr-4 text-gray-800 max-w-[200px] truncate">{c.category}</td>
                  <td className="py-1.5 pr-4 text-right text-gray-700">{c.count.toLocaleString()}</td>
                  <td className="py-1.5 pr-4 text-right text-gray-700">{c.totalStock.toLocaleString()}</td>
                  <td className="py-1.5 pr-4 text-right text-gray-700">{fmt(c.avgWholesalePrice)}</td>
                  <td className="py-1.5 pr-4 text-right text-gray-700">{fmt(c.avgRetailPrice)}</td>
                  <td className="py-1.5 text-right font-medium text-gray-900">{fmtK(c.totalRetailValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Extreme Analytics Section */}
      <div className="bg-gradient-to-r from-maroon/5 to-amber-50 border border-maroon/20 rounded-2xl p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">🚀 Advanced Analytics</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue Trend */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <h4 className="text-sm font-semibold text-gray-800 mb-3">Revenue Trend (Last 7 Days)</h4>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={[
                { day: "Mon", revenue: 45000 },
                { day: "Tue", revenue: 52000 },
                { day: "Wed", revenue: 48000 },
                { day: "Thu", revenue: 61000 },
                { day: "Fri", revenue: 55000 },
                { day: "Sat", revenue: 72000 },
                { day: "Sun", revenue: 68000 },
              ]}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#800000" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#800000" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="day" tick={{ fill: "#6b7280", fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: "#6b7280", fontSize: 10 }} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} tickLine={false} axisLine={false} width={45} />
                <Tooltip content={<ChartTooltip money />} cursor={{ fill: "rgba(128,0,0,0.05)" }} />
                <Area type="monotone" dataKey="revenue" stroke="#800000" fillOpacity={1} fill="url(#colorRevenue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Category Performance Radar */}
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <h4 className="text-sm font-semibold text-gray-800 mb-3">Category Performance</h4>
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={[
                { category: "Electronics", value: 85 },
                { category: "Fashion", value: 72 },
                { category: "Home", value: 65 },
                { category: "Beauty", value: 78 },
                { category: "Sports", value: 58 },
                { category: "Books", value: 45 },
              ]}>
                <PolarGrid stroke="#e5e7eb" />
                <PolarAngleAxis dataKey="category" tick={{ fill: "#374151", fontSize: 9 }} />
                <PolarRadiusAxis tick={{ fill: "#6b7280", fontSize: 8 }} tickCount={5} />
                <Radar name="Performance" dataKey="value" stroke="#800000" fill="#800000" fillOpacity={0.3} />
                <Tooltip content={<ChartTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Real-time Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <div className="bg-white rounded-xl p-4 shadow-sm border-l-4 border-maroon">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Live Orders</p>
            <p className="text-2xl font-bold text-gray-900">24</p>
            <p className="text-xs text-green-600 mt-1">↑ 12% vs yesterday</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border-l-4 border-amber-500">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Conversion Rate</p>
            <p className="text-2xl font-bold text-gray-900">3.8%</p>
            <p className="text-xs text-green-600 mt-1">↑ 0.5% this week</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border-l-4 border-green-500">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Avg Order Value</p>
            <p className="text-2xl font-bold text-gray-900">Rs.4,250</p>
            <p className="text-xs text-green-600 mt-1">↑ 8% vs last month</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm border-l-4 border-blue-500">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Active Users</p>
            <p className="text-2xl font-bold text-gray-900">1,847</p>
            <p className="text-xs text-green-600 mt-1">↑ 23 new today</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Products ─────────────────────────────────────────────────────────────────

interface UploadState {
  jobId: string;
  status: "processing" | "done" | "error";
  total: number;
  processed: number;
  inserted: number;
  updated: number;
  skipped: number;
  message: string;
}

function Products() {
  const [products, setProducts] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "", description: "", wholesalePrice: "", retailPrice: "",
    stock: "", category: "", imageUrl: "", sku: "", weight: "",
  });
  const [pricingCat, setPricingCat] = useState("");
  const [pricingPct, setPricingPct] = useState("");
  const [globalPct, setGlobalPct] = useState("");
  const [tab, setTab] = useState<"list" | "pricing" | "csv">("list");

  // CSV upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const evtSourceRef = useRef<EventSource | null>(null);

  // Cleanup SSE on unmount
  useEffect(() => {
    return () => { evtSourceRef.current?.close(); };
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    json(`/api/products/admin/all?search=${encodeURIComponent(search)}&page=${page}&limit=30`)
      .then((d) => { setProducts(d.products); setTotal(d.total); })
      .catch((e) => setMsg(e.message))
      .finally(() => setLoading(false));
  }, [search, page]);

  useEffect(() => { load(); }, [load]);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 4000); };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"?`)) return;
    try { await del(`/api/products/${id}`); flash("Deleted."); load(); } catch { flash("Failed."); }
  };

  const startEdit = (p: any) => {
    setEditId(p._id);
    setEditForm({ name: p.name, wholesalePrice: p.wholesalePrice, retailPrice: p.retailPrice, stock: p.stock, category: p.category, imageUrl: p.imageUrl, description: p.description });
  };

  const saveEdit = async () => {
    try {
      await put(`/api/products/${editId}`, {
        ...editForm,
        wholesalePrice: +editForm.wholesalePrice,
        retailPrice: +editForm.retailPrice,
        stock: +editForm.stock,
      });
      flash("Saved."); setEditId(null); load();
    } catch { flash("Save failed."); }
  };

  const handleCreate = async () => {
    try {
      await post("/api/products", {
        ...createForm,
        wholesalePrice: +createForm.wholesalePrice,
        retailPrice: +createForm.retailPrice,
        stock: +createForm.stock,
        weight: +createForm.weight,
      });
      flash("Product created."); setShowCreate(false);
      setCreateForm({ name: "", description: "", wholesalePrice: "", retailPrice: "", stock: "", category: "", imageUrl: "", sku: "", weight: "" });
      load();
    } catch { flash("Create failed."); }
  };

  const handleCatPricing = async () => {
    try {
      const d = await post("/api/products/update-pricing-by-category", { category: pricingCat, percentage: +pricingPct });
      flash(d.message ?? "Done.");
    } catch { flash("Failed."); }
  };

  const handleGlobalPricing = async () => {
    if (!confirm(`Apply ${globalPct}% markup to ALL products?`)) return;
    try {
      const d = await post("/api/products/update-pricing-all", { percentage: +globalPct });
      flash(d.message ?? "Done."); load();
    } catch { flash("Failed."); }
  };

  const handleClear = async () => {
    if (!confirm("DELETE ALL PRODUCTS? This cannot be undone!")) return;
    if (!confirm("Are you absolutely sure?")) return;
    try { await del("/api/products/clear-all"); flash("All products deleted."); load(); } catch { flash("Failed."); }
  };

  const handleFileSelect = (file: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) { flash("Please select a .csv file."); return; }
    setSelectedFile(file);
    setUploadState(null);
  };

  const handleCSVUpload = async () => {
    if (!selectedFile) return flash("Select a CSV file first.");
    setUploading(true);

    try {
      const fd = new FormData();
      fd.append("csv", selectedFile);
      const r = await API("/api/products/upload-csv", { method: "POST", body: fd });
      const d = await r.json();

      if (!d.success) {
        flash(d.message || "Upload failed.");
        setUploading(false);
        return;
      }

      setUploadState({
        jobId: d.jobId,
        status: "processing",
        total: d.total,
        processed: 0,
        inserted: 0,
        updated: 0,
        skipped: 0,
        message: "Connecting to progress stream…",
      });

      // Connect SSE progress stream
      const es = new EventSource(`/api/products/csv-progress/${d.jobId}`);
      evtSourceRef.current = es;

      es.onmessage = (e) => {
        try {
          const update = JSON.parse(e.data);
          setUploadState((prev) => prev ? { ...prev, ...update } : update);
          if (update.status !== "processing") {
            es.close();
            evtSourceRef.current = null;
            setUploading(false);
            if (update.status === "done") load();
          }
        } catch {}
      };

      es.onerror = () => {
        es.close();
        evtSourceRef.current = null;
        setUploadState((prev) =>
          prev ? { ...prev, status: "error", message: "Connection lost. Check server logs." } : null
        );
        setUploading(false);
      };
    } catch (e: any) {
      flash(e?.message || "Upload failed.");
      setUploading(false);
    }
  };

  const resetCSV = () => {
    evtSourceRef.current?.close();
    evtSourceRef.current = null;
    setSelectedFile(null);
    setUploadState(null);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const pct = uploadState
    ? Math.round((uploadState.processed / Math.max(uploadState.total, 1)) * 100)
    : 0;

  const pages = Math.ceil(total / 30);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-xl font-bold text-gray-900">
          Products <span className="text-gray-500 text-base font-normal">({total.toLocaleString()})</span>
        </h2>
        <div className="flex gap-2 flex-wrap">
          {(["list", "pricing", "csv"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 text-xs rounded-lg font-medium border transition-all duration-200 shadow-sm ${
                tab === t
                  ? "bg-maroon text-white border-maroon-dark"
                  : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
              }`}
            >
              {t === "list" ? "📋 List" : t === "pricing" ? "💰 Pricing" : "📤 CSV Import"}
            </button>
          ))}
        </div>
      </div>

      {msg && <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">{msg}</p>}

      {/* ── List tab ── */}
      {tab === "list" && (
        <>
          <div className="flex gap-2 flex-wrap items-center">
            <Input value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search products…" className="w-64" />
            <Btn onClick={() => setShowCreate(!showCreate)}>+ New Product</Btn>
            <Btn danger onClick={handleClear}>Clear All</Btn>
          </div>

          {showCreate && (
            <div className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-2 md:grid-cols-3 gap-3 shadow-sm">
              <h3 className="col-span-full text-sm font-semibold text-gray-900">Create Product</h3>
              {[["name","Name*"],["sku","SKU"],["category","Category"],["imageUrl","Image URL"],["wholesalePrice","Wholesale Rs."],["retailPrice","Retail Rs."],["stock","Stock"],["weight","Weight (kg)"]].map(([k,l]) => (
                <div key={k}>
                  <label className="text-xs text-gray-600">{l}</label>
                  <Input value={(createForm as any)[k]} onChange={(v) => setCreateForm(f => ({...f,[k]:v}))} placeholder={l} className="w-full mt-1" />
                </div>
              ))}
              <div className="col-span-full">
                <label className="text-xs text-gray-600">Description</label>
                <textarea
                  value={createForm.description}
                  onChange={(e) => setCreateForm(f => ({...f,description:e.target.value}))}
                  rows={2}
                  className="mt-1 w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-maroon/20 focus:border-maroon/50 transition-all duration-200"
                />
              </div>
              <div className="col-span-full flex gap-2">
                <Btn onClick={handleCreate}>Create</Btn>
                <Btn onClick={() => setShowCreate(false)}>Cancel</Btn>
              </div>
            </div>
          )}

          {loading ? <p className="text-gray-400 text-sm">Loading…</p> : (
            <Table
              cols={["Name", "Category", "WP", "RP", "Stock", "Actions"]}
              rows={products.map((p) =>
                editId === p._id ? [
                  <Input value={editForm.name} onChange={(v) => setEditForm((f: any) => ({...f,name:v}))} className="w-40" />,
                  <Input value={editForm.category} onChange={(v) => setEditForm((f: any) => ({...f,category:v}))} className="w-28" />,
                  <Input value={editForm.wholesalePrice} onChange={(v) => setEditForm((f: any) => ({...f,wholesalePrice:v}))} type="number" className="w-24" />,
                  <Input value={editForm.retailPrice} onChange={(v) => setEditForm((f: any) => ({...f,retailPrice:v}))} type="number" className="w-24" />,
                  <Input value={editForm.stock} onChange={(v) => setEditForm((f: any) => ({...f,stock:v}))} type="number" className="w-20" />,
                  <div className="flex gap-1"><Btn small onClick={saveEdit}>Save</Btn><Btn small onClick={() => setEditId(null)}>Cancel</Btn></div>,
                ] : [
                  <span className="font-medium">{p.name}</span>,
                  p.category,
                  fmt(p.wholesalePrice),
                  fmt(p.retailPrice),
                  <span className={p.stock === 0 ? "text-red-400" : ""}>{p.stock}</span>,
                  <div className="flex gap-1">
                    <Btn small onClick={() => startEdit(p)}>Edit</Btn>
                    <Btn small danger onClick={() => handleDelete(p._id, p.name)}>Del</Btn>
                  </div>,
                ]
              )}
            />
          )}

          {pages > 1 && (
            <div className="flex gap-2 items-center text-sm text-gray-600">
              <Btn small onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Prev</Btn>
              Page {page} / {pages}
              <Btn small onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages}>Next</Btn>
            </div>
          )}
        </>
      )}

      {/* ── Pricing tab ── */}
      {tab === "pricing" && (
        <div className="space-y-6">
          <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-900">Category Pricing (markup %)</h3>
            <p className="text-xs text-gray-500">Set retail = wholesale × (1 + pct/100) for a specific category.</p>
            <div className="flex gap-2 flex-wrap items-end">
              <div><label className="text-xs text-gray-600">Category</label><Input value={pricingCat} onChange={setPricingCat} placeholder="e.g. Electronics" className="w-44 mt-1 block" /></div>
              <div><label className="text-xs text-gray-600">Markup %</label><Input value={pricingPct} onChange={setPricingPct} type="number" placeholder="e.g. 40" className="w-24 mt-1 block" /></div>
              <Btn onClick={handleCatPricing}>Apply</Btn>
            </div>
          </div>
          <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-900">Global Pricing (markup %)</h3>
            <p className="text-xs text-gray-500">Apply the same markup to ALL products at once.</p>
            <div className="flex gap-2 items-end">
              <div><label className="text-xs text-gray-600">Markup %</label><Input value={globalPct} onChange={setGlobalPct} type="number" placeholder="e.g. 35" className="w-24 mt-1 block" /></div>
              <Btn onClick={handleGlobalPricing}>Apply to All</Btn>
            </div>
          </div>
        </div>
      )}

      {/* ── CSV tab ── */}
      {tab === "csv" && (
        <div className="space-y-4 max-w-2xl">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-gray-600 space-y-1">
            <p className="font-semibold text-gray-800">WooCommerce CSV format detected</p>
            <p>Columns used: <code className="text-gray-700">Name, Regular price, In stock?, Stock Quantity, Categories, Images, Description, SKU, Weight</code></p>
            <p>Existing products matched by SKU are <span className="text-maroon font-semibold">updated</span>; new ones are <span className="text-green-700 font-semibold">inserted</span>. Large files (80k+ rows) are processed in batches.</p>
          </div>

          {/* Drop zone — only show if not currently uploading */}
          {!uploadState && (
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={(e) => { e.preventDefault(); setDragOver(false); }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const f = e.dataTransfer.files[0];
                if (f) handleFileSelect(f);
              }}
              className={`border-2 border-dashed rounded-2xl p-10 text-center transition-all cursor-pointer ${
                dragOver
                  ? "border-maroon bg-maroon/5"
                  : selectedFile
                    ? "border-green-400 bg-green-50"
                    : "border-gray-300 bg-gray-50 hover:border-gray-400"
              }`}
              onClick={() => fileRef.current?.click()}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files?.[0] ?? null)}
              />
              {selectedFile ? (
                <>
                  <div className="text-4xl mb-2">📄</div>
                  <p className="text-green-700 font-semibold text-sm">{selectedFile.name}</p>
                  <p className="text-xs text-gray-500 mt-1">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB — click to change</p>
                </>
              ) : (
                <>
                  <div className="text-4xl mb-3">📤</div>
                  <p className="text-gray-700 font-medium">Drop your WooCommerce CSV here</p>
                  <p className="text-xs text-gray-500 mt-1">or click to browse</p>
                </>
              )}
            </div>
          )}

          {/* Upload button */}
          {selectedFile && !uploadState && (
            <div className="flex gap-3 items-center">
              <button
                onClick={handleCSVUpload}
                disabled={uploading}
                className="px-5 py-2.5 bg-maroon hover:bg-maroon-dark text-white text-sm font-semibold rounded-lg transition disabled:opacity-50 flex items-center gap-2 shadow-sm"
              >
                {uploading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Uploading…
                  </>
                ) : "🚀 Upload & Import"}
              </button>
              <Btn small onClick={resetCSV}>Cancel</Btn>
            </div>
          )}

          {/* Progress panel */}
          {uploadState && (
            <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4 shadow-sm">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {uploadState.status === "processing" && (
                    <span className="w-4 h-4 border-2 border-maroon border-t-transparent rounded-full animate-spin" />
                  )}
                  <span className="font-semibold text-sm text-gray-900">
                    {uploadState.status === "done"
                      ? "✅ Import Complete"
                      : uploadState.status === "error"
                        ? "❌ Import Failed"
                        : "⏳ Importing…"}
                  </span>
                </div>
                <span className="text-xs text-gray-500 tabular-nums">
                  {uploadState.processed.toLocaleString()} / {uploadState.total.toLocaleString()} rows
                </span>
              </div>

              {/* Progress bar */}
              <div className="space-y-1">
                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                  <div
                    className={`h-3 rounded-full transition-all duration-500 ${
                      uploadState.status === "error"
                        ? "bg-red-500"
                        : uploadState.status === "done"
                          ? "bg-green-500"
                          : "bg-maroon"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>{pct}%</span>
                  {uploadState.status === "processing" && uploadState.processed > 0 && (
                    <span>~{Math.ceil((uploadState.total - uploadState.processed) / Math.max(uploadState.processed, 1))}x remaining</span>
                  )}
                </div>
              </div>

              {/* Live counters */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-50 rounded-lg p-3 text-center border border-gray-200">
                  <p className="text-green-700 text-xl font-bold tabular-nums">{uploadState.inserted.toLocaleString()}</p>
                  <p className="text-xs text-gray-500 mt-0.5">New products</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center border border-gray-200">
                  <p className="text-maroon text-xl font-bold tabular-nums">{uploadState.updated.toLocaleString()}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Updated</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-center border border-gray-200">
                  <p className="text-gray-700 text-xl font-bold tabular-nums">{uploadState.skipped.toLocaleString()}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Skipped</p>
                </div>
              </div>

              {/* Status message */}
              <p className="text-xs text-gray-600 bg-gray-50 rounded-lg px-3 py-2 font-mono leading-relaxed border border-gray-200">
                {uploadState.message}
              </p>

              {/* Done actions */}
              {uploadState.status !== "processing" && (
                <div className="flex gap-2 pt-1">
                  <Btn small onClick={resetCSV}>Upload Another File</Btn>
                  {uploadState.status === "done" && (
                    <Btn small onClick={() => { resetCSV(); }}>
                      ↗ View Products
                    </Btn>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Orders ───────────────────────────────────────────────────────────────────

function Orders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    const qs = new URLSearchParams({ page: String(page), limit: "20" });
    if (statusFilter) qs.set("status", statusFilter);
    json(`/api/orders/admin?${qs}`)
      .then((d) => { setOrders(d.orders); setTotal(d.total); })
      .catch((e) => setMsg(e.message))
      .finally(() => setLoading(false));
  }, [page, statusFilter]);

  useEffect(() => { load(); }, [load]);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 3000); };

  const changeStatus = async (id: string, status: string) => {
    try {
      await put(`/api/orders/${id}/status`, { status });
      flash(`Status → ${status}`);
      load();
    } catch { flash("Failed."); }
  };

  const pages = Math.ceil(total / 20);
  const statuses = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-xl font-bold text-white">Orders <span className="text-gray-400 text-base font-normal">({total})</span></h2>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200"
        >
          <option value="">All statuses</option>
          {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      {msg && <p className="text-sm text-yellow-300 bg-yellow-900/30 border border-yellow-700 rounded px-3 py-2">{msg}</p>}
      {loading ? <p className="text-gray-400 text-sm">Loading…</p> : (
        <Table
          cols={["ID", "Customer", "Email", "Items", "Total", "Status", "Change Status", "Date"]}
          rows={orders.map((o) => [
            o._id?.slice(-8),
            o.user?.name ?? "–",
            o.user?.email ?? "–",
            o.items?.length ?? "–",
            fmt(o.totalAmount),
            <Badge status={o.status} />,
            <select
              value={o.status}
              onChange={(e) => changeStatus(o._id, e.target.value)}
              className="bg-gray-800 border border-gray-600 rounded px-2 py-0.5 text-xs text-gray-200"
            >
              {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>,
            fmtDate(o.createdAt),
          ])}
        />
      )}
      {pages > 1 && (
        <div className="flex gap-2 items-center text-sm text-gray-400">
          <Btn small onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Prev</Btn>
          Page {page} / {pages}
          <Btn small onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages}>Next</Btn>
        </div>
      )}
    </div>
  );
}

// ─── Users ────────────────────────────────────────────────────────────────────

function Users() {
  const [tab, setTab] = useState<"active" | "blocked" | "deleted">("active");
  const [users, setUsers] = useState<any[]>([]);
  const [blocked, setBlocked] = useState<any[]>([]);
  const [deleted, setDeleted] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [expandId, setExpandId] = useState<string | null>(null);
  const [loginHistory, setLoginHistory] = useState<any[]>([]);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      json(`/api/users?q=${encodeURIComponent(search)}&page=${page}&limit=20`),
      json("/api/users/blocked"),
      json("/api/users/deleted"),
    ])
      .then(([u, b, d]) => { setUsers(u.users); setTotal(u.pagination?.total ?? 0); setBlocked(b.blocked); setDeleted(d.deleted); })
      .catch((e) => setMsg(e.message))
      .finally(() => setLoading(false));
  }, [search, page]);

  useEffect(() => { load(); }, [load]);
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 3000); };

  const handleBlock = async (id: string, name: string) => {
    const reason = prompt(`Reason for blocking "${name}":`);
    if (reason === null) return;
    try { await post(`/api/users/${id}/block`, { reason }); flash("User blocked."); load(); } catch { flash("Failed."); }
  };

  const handleUnblock = async (id: string) => {
    if (!confirm("Unblock this user?")) return;
    try { await del(`/api/users/${id}/block`); flash("Unblocked."); load(); } catch { flash("Failed."); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Permanently delete user "${name}"?`)) return;
    try { await del(`/api/users/${id}`); flash("Deleted."); load(); } catch { flash("Failed."); }
  };

  const loadLoginHistory = async (id: string) => {
    if (expandId === id) { setExpandId(null); return; }
    try {
      const d = await json(`/api/users/${id}/login-history`);
      setLoginHistory(d.history ?? []);
      setExpandId(id);
    } catch { flash("Couldn't load history."); }
  };

  const pages = Math.ceil(total / 20);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-xl font-bold text-white">Users <span className="text-gray-400 text-base font-normal">({total})</span></h2>
        <div className="flex gap-2">
          {(["active","blocked","deleted"] as const).map((t) => (
            <Btn key={t} small onClick={() => setTab(t)}>{t.charAt(0).toUpperCase()+t.slice(1)}</Btn>
          ))}
        </div>
      </div>
      {msg && <p className="text-sm text-yellow-300 bg-yellow-900/30 border border-yellow-700 rounded px-3 py-2">{msg}</p>}

      {tab === "active" && (
        <>
          <Input value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by name / email…" className="w-64" />
          {loading ? <p className="text-gray-400 text-sm">Loading…</p> : (
            <div>
              <Table
                cols={["Name", "Email", "Role", "Verified", "Joined", "Actions"]}
                rows={users.map((u) => [
                  u.name,
                  u.email,
                  <span className={u.role === "admin" ? "text-yellow-300 font-semibold" : ""}>{u.role}</span>,
                  u.isVerified ? "✓" : "✗",
                  fmtDate(u.createdAt),
                  <div className="flex gap-1 flex-wrap">
                    <Btn small onClick={() => loadLoginHistory(u._id)}>History</Btn>
                    <Btn small danger onClick={() => handleBlock(u._id, u.name)}>Block</Btn>
                    <Btn small danger onClick={() => handleDelete(u._id, u.name)}>Delete</Btn>
                  </div>,
                ])}
              />
              {expandId && (
                <div className="mt-2 bg-gray-900 border border-gray-700 rounded p-3">
                  <p className="text-xs font-semibold text-gray-300 mb-2">Login History</p>
                  {loginHistory.length === 0 ? <p className="text-xs text-gray-500">No history.</p> : (
                    <table className="text-xs w-full">
                      <thead><tr className="text-gray-400"><th className="text-left pr-4">Date</th><th className="text-left pr-4">IP</th><th className="text-left">Success</th></tr></thead>
                      <tbody>
                        {loginHistory.map((h, i) => (
                          <tr key={i} className="border-t border-gray-800">
                            <td className="pr-4 py-1 text-gray-300">{fmtDate(h.loginAt)}</td>
                            <td className="pr-4 py-1 text-gray-300">{h.ipAddress ?? "–"}</td>
                            <td className="py-1">{h.success ? <span className="text-green-400">✓</span> : <span className="text-red-400">✗</span>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>
          )}
          {pages > 1 && (
            <div className="flex gap-2 items-center text-sm text-gray-400">
              <Btn small onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Prev</Btn>
              Page {page} / {pages}
              <Btn small onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages}>Next</Btn>
            </div>
          )}
        </>
      )}

      {tab === "blocked" && (
        <Table
          cols={["Name", "Email", "Reason", "Blocked At", "Actions"]}
          rows={blocked.map((b) => [
            b.name, b.email, b.reason ?? "–", fmtDate(b.createdAt),
            <Btn small onClick={() => handleUnblock(b.userId)}>Unblock</Btn>,
          ])}
        />
      )}

      {tab === "deleted" && (
        <Table
          cols={["Name", "Email", "Role", "Deleted At", "Message"]}
          rows={deleted.map((d) => [d.name, d.email, d.role, fmtDate(d.deletedAt ?? d.createdAt), d.message ?? "–"])}
        />
      )}
    </div>
  );
}

// ─── Reviews ─────────────────────────────────────────────────────────────────

function Reviews() {
  const [tab, setTab] = useState<"product" | "website">("product");
  const [productId, setProductId] = useState("");
  const [productReviews, setProductReviews] = useState<any[]>([]);
  const [websiteReviews, setWebsiteReviews] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 3000); };

  const loadProductReviews = async () => {
    if (!productId.trim()) return;
    try {
      const d = await json(`/api/reviews/${productId.trim()}`);
      setProductReviews(d.reviews ?? []);
    } catch { flash("Not found."); }
  };

  const loadWebsite = async () => {
    try {
      const d = await json("/api/website-reviews");
      setWebsiteReviews(d.reviews ?? []);
    } catch (e: any) { flash(e.message); }
  };

  useEffect(() => { if (tab === "website") loadWebsite(); }, [tab]);

  const delProductReview = async (id: string) => {
    if (!confirm("Delete this review?")) return;
    try { await del(`/api/reviews/${id}`); flash("Deleted."); setProductReviews(r => r.filter(x => x._id !== id)); } catch { flash("Failed."); }
  };

  const delWebsiteReview = async (id: string) => {
    if (!confirm("Delete this review?")) return;
    try { await del(`/api/website-reviews/${id}`); flash("Deleted."); setWebsiteReviews(r => r.filter(x => x._id !== id)); } catch { flash("Failed."); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-xl font-bold text-white">Reviews</h2>
        <div className="flex gap-2">
          <Btn small onClick={() => setTab("product")}>Product Reviews</Btn>
          <Btn small onClick={() => setTab("website")}>Website Reviews</Btn>
        </div>
      </div>
      {msg && <p className="text-sm text-yellow-300 bg-yellow-900/30 border border-yellow-700 rounded px-3 py-2">{msg}</p>}

      {tab === "product" && (
        <div className="space-y-3">
          <div className="flex gap-2 items-center">
            <Input value={productId} onChange={setProductId} placeholder="Product ID (MongoDB _id)" className="w-64" />
            <Btn onClick={loadProductReviews}>Load</Btn>
          </div>
          <Table
            cols={["User", "Rating", "Comment", "Date", "Actions"]}
            rows={productReviews.map((r) => [
              r.user?.name ?? "–",
              "★".repeat(r.rating),
              r.comment || "–",
              fmtDate(r.createdAt),
              <Btn small danger onClick={() => delProductReview(r._id)}>Delete</Btn>,
            ])}
          />
        </div>
      )}

      {tab === "website" && (
        <Table
          cols={["User", "Email", "Rating", "Question", "Answer", "Date", "Actions"]}
          rows={websiteReviews.map((r) => [
            r.userName || "–",
            r.userEmail || "–",
            "★".repeat(r.rating),
            r.question,
            r.answer || "–",
            fmtDate(r.createdAt),
            <Btn small danger onClick={() => delWebsiteReview(r._id)}>Delete</Btn>,
          ])}
        />
      )}
    </div>
  );
}

// ─── Activity Logs ────────────────────────────────────────────────────────────

function ActivityLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any[]>([]);

  const actions = [
    "LOGIN","LOGOUT","USER_DELETED","USER_ROLE_CHANGED","ORDER_STATUS_CHANGED",
    "PRODUCT_ADDED","PRODUCT_UPDATED","PRODUCT_DELETED","SETTINGS_UPDATED",
    "ACTIVITY_LOGS_VIEWED","PROFILE_UPDATED","EMAIL_CHANGED","PASSWORD_CHANGED",
    "ORDER_CON_EMAIL_CHANGED","ACCOUNT_DELETED",
  ];

  useEffect(() => {
    json("/api/activity-logs/stats").then((d) => setStats(d.stats ?? [])).catch(() => {});
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    const qs = new URLSearchParams({ page: String(page), limit: "30" });
    if (actionFilter) qs.set("action", actionFilter);
    json(`/api/activity-logs?${qs}`)
      .then((d) => { setLogs(d.logs); setTotal(d.total); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, actionFilter]);

  useEffect(() => { load(); }, [load]);
  const pages = Math.ceil(total / 30);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-white">Activity Logs <span className="text-gray-400 text-base font-normal">({total})</span></h2>

      {stats.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {stats.slice(0, 8).map((s: any) => (
            <div key={s._id} className="bg-gray-800 border border-gray-700 rounded p-2 text-sm">
              <p className="text-gray-400 text-xs truncate">{s._id}</p>
              <p className="text-white font-bold">{s.count}</p>
            </div>
          ))}
        </div>
      )}

      <select
        value={actionFilter}
        onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
        className="bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200"
      >
        <option value="">All actions</option>
        {actions.map((a) => <option key={a} value={a}>{a}</option>)}
      </select>

      {loading ? <p className="text-gray-400 text-sm">Loading…</p> : (
        <Table
          cols={["Action", "Admin", "Description", "IP", "Date"]}
          rows={logs.map((l) => [
            <span className="text-xs font-mono text-yellow-300">{l.action}</span>,
            l.adminName || l.adminEmail || "–",
            l.description,
            l.ipAddress || "–",
            fmtDate(l.createdAt),
          ])}
        />
      )}

      {pages > 1 && (
        <div className="flex gap-2 items-center text-sm text-gray-400">
          <Btn small onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Prev</Btn>
          Page {page} / {pages}
          <Btn small onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages}>Next</Btn>
        </div>
      )}
    </div>
  );
}

// ─── Settings ─────────────────────────────────────────────────────────────────

function SettingsPanel() {
  const [settings, setSettings] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [cat, setCat] = useState("");
  const [pct, setPct] = useState("");
  const [gPct, setGPct] = useState("");

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 3000); };

  useEffect(() => {
    json("/api/settings").then((d) => setSettings(d.settings)).catch(() => {});
  }, []);

  const applyCategory = async () => {
    try {
      const d = await post("/api/settings/category-pricing", { category: cat, percentage: +pct });
      flash(d.message); setSettings((s: any) => ({ ...s, categoryPricing: { ...s?.categoryPricing, [cat]: +pct } }));
    } catch { flash("Failed."); }
  };

  const applyGlobal = async () => {
    if (!confirm(`Apply ${gPct}% markup to ALL products?`)) return;
    try {
      const d = await post("/api/settings/global-pricing", { percentage: +gPct });
      flash(d.message); setSettings((s: any) => ({ ...s, globalPricing: +gPct }));
    } catch { flash("Failed."); }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-white">Settings</h2>
      {msg && <p className="text-sm text-yellow-300 bg-yellow-900/30 border border-yellow-700 rounded px-3 py-2">{msg}</p>}

      <div className="bg-gray-800 border border-gray-700 rounded p-4 space-y-3">
        <h3 className="text-sm font-semibold text-white">Current Config</h3>
        <p className="text-xs text-gray-400">Global markup: <span className="text-white">{settings?.globalPricing != null ? `${settings.globalPricing}%` : "not set"}</span></p>
        <div>
          <p className="text-xs text-gray-400 mb-1">Category pricing:</p>
          {settings?.categoryPricing && Object.keys(settings.categoryPricing).length > 0 ? (
            <table className="text-xs">
              <thead><tr className="text-gray-400"><th className="text-left pr-6">Category</th><th className="text-left">Markup %</th></tr></thead>
              <tbody>
                {Object.entries(settings.categoryPricing).map(([k, v]) => (
                  <tr key={k} className="border-t border-gray-700">
                    <td className="pr-6 py-1 text-gray-200">{k}</td>
                    <td className="py-1 text-white">{v as number}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="text-xs text-gray-500">None configured</p>}
        </div>
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded p-4 space-y-3">
        <h3 className="text-sm font-semibold text-white">Set Category Markup</h3>
        <div className="flex gap-2 items-end flex-wrap">
          <div><label className="text-xs text-gray-400">Category</label><Input value={cat} onChange={setCat} placeholder="e.g. Electronics" className="w-44 mt-1 block" /></div>
          <div><label className="text-xs text-gray-400">Markup %</label><Input value={pct} onChange={setPct} type="number" placeholder="e.g. 40" className="w-24 mt-1 block" /></div>
          <Btn onClick={applyCategory}>Apply</Btn>
        </div>
      </div>

      <div className="bg-gray-800 border border-gray-700 rounded p-4 space-y-3">
        <h3 className="text-sm font-semibold text-white">Set Global Markup</h3>
        <div className="flex gap-2 items-end">
          <div><label className="text-xs text-gray-400">Markup %</label><Input value={gPct} onChange={setGPct} type="number" placeholder="e.g. 35" className="w-24 mt-1 block" /></div>
          <Btn onClick={applyGlobal}>Apply to All</Btn>
        </div>
      </div>
    </div>
  );
}

// ─── Shell ────────────────────────────────────────────────────────────────────

const SECTIONS = [
  { id: "overview",   label: "Overview",       icon: "🏠" },
  { id: "analytics",  label: "Analytics",      icon: "📊" },
  { id: "products",   label: "Products",        icon: "📦" },
  { id: "orders",     label: "Orders",          icon: "🛍️" },
  { id: "users",      label: "Users",           icon: "👥" },
  { id: "reviews",    label: "Reviews",         icon: "⭐" },
  { id: "logs",       label: "Activity Logs",   icon: "📋" },
  { id: "settings",   label: "Settings",        icon: "⚙️" },
] as const;

type Section = typeof SECTIONS[number]["id"];

export default function AdminPage() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const [active, setActive] = useState<Section>("overview");
  const [sideOpen, setSideOpen] = useState(true);

  useEffect(() => {
    if (!loading && (!user || user.role !== "admin")) navigate("/");
  }, [user, loading, navigate]);

  if (loading || !user) return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center text-gray-400">Loading…</div>
  );
  if (user.role !== "admin") return null;

  const CONTENT: Record<Section, JSX.Element> = {
    overview:  <Overview />,
    analytics: <Analytics />,
    products:  <Products />,
    orders:    <Orders />,
    users:     <Users />,
    reviews:   <Reviews />,
    logs:      <ActivityLogs />,
    settings:  <SettingsPanel />,
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 flex">
      {/* Sidebar */}
      <aside className={`${sideOpen ? "w-52" : "w-12"} flex-shrink-0 bg-gray-950 border-r border-gray-800 flex flex-col transition-all duration-200`}>
        <div className="flex items-center justify-between px-3 py-4 border-b border-gray-800">
          {sideOpen && <span className="text-xs font-bold text-gray-300 uppercase tracking-widest">Admin</span>}
          <button onClick={() => setSideOpen(v => !v)} className="text-gray-500 hover:text-gray-300 text-xs ml-auto">
            {sideOpen ? "←" : "→"}
          </button>
        </div>
        <nav className="flex-1 py-2">
          {SECTIONS.map(({ id, label, icon }) => (
            <button
              key={id}
              onClick={() => setActive(id)}
              className={`w-full text-left px-3 py-2.5 text-sm transition flex items-center gap-2 ${
                active === id
                  ? "bg-gray-800 text-white"
                  : "text-gray-400 hover:bg-gray-800/50 hover:text-gray-200"
              }`}
            >
              <span className="text-base flex-shrink-0">{icon}</span>
              {sideOpen && <span className="truncate">{label}</span>}
            </button>
          ))}
        </nav>
        <div className="px-3 py-3 border-t border-gray-800">
          {sideOpen && <p className="text-xs text-gray-500 truncate">{user.email}</p>}
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto p-6">
        {CONTENT[active]}
      </main>
    </div>
  );
}
