import { useState, useEffect, useCallback, useRef } from "react";
import { useLocation } from "wouter";
import { useAuth } from "../lib/auth-store";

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

// ─── shared ──────────────────────────────────────────────────────────────────

const Btn = ({ onClick, children, danger, small, disabled }: { onClick?: () => void; children: React.ReactNode; danger?: boolean; small?: boolean; disabled?: boolean }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`${small ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm"} rounded font-medium border ${
      danger
        ? "bg-red-600 text-white border-red-700 hover:bg-red-700"
        : "bg-gray-700 text-gray-100 border-gray-600 hover:bg-gray-600"
    } disabled:opacity-40 transition`}
  >
    {children}
  </button>
);

const Input = ({ value, onChange, placeholder, type = "text", className = "" }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string; className?: string }) => (
  <input
    type={type}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    placeholder={placeholder}
    className={`bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:border-gray-400 ${className}`}
  />
);

const Badge = ({ status }: { status: string }) => {
  const map: Record<string, string> = {
    pending: "bg-yellow-800 text-yellow-200",
    confirmed: "bg-blue-800 text-blue-200",
    shipped: "bg-purple-800 text-purple-200",
    delivered: "bg-green-800 text-green-200",
    cancelled: "bg-red-900 text-red-200",
  };
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-medium ${map[status] ?? "bg-gray-700 text-gray-300"}`}>
      {status}
    </span>
  );
};

const Stat = ({ label, value }: { label: string; value: string | number }) => (
  <div className="bg-gray-800 border border-gray-700 rounded p-4">
    <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">{label}</p>
    <p className="text-2xl font-bold text-white">{value}</p>
  </div>
);

const fmt = (n: number) => `Rs. ${Number(n || 0).toLocaleString()}`;
const fmtDate = (d: string) => new Date(d).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" });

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
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-white">Overview</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat label="Total Products" value={stats.total} />
        <Stat label="In Stock" value={stats.inStock} />
        <Stat label="Out of Stock" value={stats.outOfStock} />
        <Stat label="Total Users" value={users?.pagination?.total ?? "–"} />
      </div>
      <div>
        <h3 className="text-sm font-semibold text-gray-300 mb-3">Recent Orders</h3>
        <Table
          cols={["Order ID", "Customer", "Amount", "Status", "Date"]}
          rows={(orders?.orders ?? []).map((o: any) => [
            o._id?.slice(-8),
            o.user?.name ?? "–",
            fmt(o.totalAmount),
            <Badge status={o.status} />,
            fmtDate(o.createdAt),
          ])}
        />
      </div>
    </div>
  );
}

// ─── Table helper ─────────────────────────────────────────────────────────────

function Table({ cols, rows }: { cols: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="bg-gray-800 text-gray-400 text-xs uppercase">
            {cols.map((c) => <th key={c} className="text-left px-3 py-2 border-b border-gray-700 whitespace-nowrap">{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={cols.length} className="px-3 py-4 text-center text-gray-500">No records</td></tr>
          )}
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-gray-800 hover:bg-gray-800/40">
              {row.map((cell, j) => <td key={j} className="px-3 py-2 text-gray-200 align-top">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Products ─────────────────────────────────────────────────────────────────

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
  const [createForm, setCreateForm] = useState({ name: "", description: "", wholesalePrice: "", retailPrice: "", stock: "", category: "", imageUrl: "", sku: "", weight: "" });
  const [pricingCat, setPricingCat] = useState("");
  const [pricingPct, setPricingPct] = useState("");
  const [globalPct, setGlobalPct] = useState("");
  const [tab, setTab] = useState<"list" | "pricing" | "csv">("list");
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    setLoading(true);
    json(`/api/products/admin/all?search=${encodeURIComponent(search)}&page=${page}&limit=30`)
      .then((d) => { setProducts(d.products); setTotal(d.total); })
      .catch((e) => setMsg(e.message))
      .finally(() => setLoading(false));
  }, [search, page]);

  useEffect(() => { load(); }, [load]);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 3000); };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}"?`)) return;
    try { await del(`/api/products/${id}`); flash("Deleted."); load(); } catch { flash("Failed."); }
  };

  const startEdit = (p: any) => { setEditId(p._id); setEditForm({ name: p.name, wholesalePrice: p.wholesalePrice, retailPrice: p.retailPrice, stock: p.stock, category: p.category, imageUrl: p.imageUrl, description: p.description }); };

  const saveEdit = async () => {
    try {
      await put(`/api/products/${editId}`, { ...editForm, wholesalePrice: +editForm.wholesalePrice, retailPrice: +editForm.retailPrice, stock: +editForm.stock });
      flash("Saved."); setEditId(null); load();
    } catch { flash("Save failed."); }
  };

  const handleCreate = async () => {
    try {
      await post("/api/products", { ...createForm, wholesalePrice: +createForm.wholesalePrice, retailPrice: +createForm.retailPrice, stock: +createForm.stock, weight: +createForm.weight });
      flash("Product created."); setShowCreate(false); setCreateForm({ name: "", description: "", wholesalePrice: "", retailPrice: "", stock: "", category: "", imageUrl: "", sku: "", weight: "" }); load();
    } catch { flash("Create failed."); }
  };

  const handleCSV = async () => {
    const file = fileRef.current?.files?.[0];
    if (!file) return flash("Select a CSV file first.");
    const fd = new FormData(); fd.append("csv", file);
    try {
      const r = await API("/api/products/upload-csv", { method: "POST", body: fd });
      const d = await r.json();
      flash(d.message ?? "Done."); load();
    } catch { flash("Upload failed."); }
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

  const pages = Math.ceil(total / 30);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-xl font-bold text-white">Products <span className="text-gray-400 text-base font-normal">({total})</span></h2>
        <div className="flex gap-2 flex-wrap">
          {["list", "pricing", "csv"].map((t) => (
            <Btn key={t} small onClick={() => setTab(t as any)}>{t.charAt(0).toUpperCase() + t.slice(1)}</Btn>
          ))}
        </div>
      </div>
      {msg && <p className="text-sm text-yellow-300 bg-yellow-900/30 border border-yellow-700 rounded px-3 py-2">{msg}</p>}

      {tab === "list" && (
        <>
          <div className="flex gap-2 flex-wrap items-center">
            <Input value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search products…" className="w-64" />
            <Btn onClick={() => setShowCreate(!showCreate)}>+ New Product</Btn>
            <Btn danger onClick={handleClear}>Clear All</Btn>
          </div>

          {showCreate && (
            <div className="bg-gray-800 border border-gray-700 rounded p-4 grid grid-cols-2 md:grid-cols-3 gap-3">
              <h3 className="col-span-full text-sm font-semibold text-white">Create Product</h3>
              {[["name","Name*"],["sku","SKU"],["category","Category"],["imageUrl","Image URL"],["wholesalePrice","Wholesale Rs."],["retailPrice","Retail Rs."],["stock","Stock"],["weight","Weight (kg)"]].map(([k,l]) => (
                <div key={k}>
                  <label className="text-xs text-gray-400">{l}</label>
                  <Input value={(createForm as any)[k]} onChange={(v) => setCreateForm(f => ({...f,[k]:v}))} placeholder={l} className="w-full mt-1" />
                </div>
              ))}
              <div className="col-span-full">
                <label className="text-xs text-gray-400">Description</label>
                <textarea value={createForm.description} onChange={(e) => setCreateForm(f => ({...f,description:e.target.value}))} rows={2} className="mt-1 w-full bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-100 focus:outline-none focus:border-gray-400" />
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
            <div className="flex gap-2 items-center text-sm text-gray-400">
              <Btn small onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Prev</Btn>
              Page {page} / {pages}
              <Btn small onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page === pages}>Next</Btn>
            </div>
          )}
        </>
      )}

      {tab === "pricing" && (
        <div className="space-y-6">
          <div className="bg-gray-800 border border-gray-700 rounded p-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">Category Pricing (markup %)</h3>
            <p className="text-xs text-gray-400">Set retail = wholesale × (1 + pct/100) for a specific category.</p>
            <div className="flex gap-2 flex-wrap items-end">
              <div><label className="text-xs text-gray-400">Category</label><Input value={pricingCat} onChange={setPricingCat} placeholder="e.g. Electronics" className="w-44 mt-1 block" /></div>
              <div><label className="text-xs text-gray-400">Markup %</label><Input value={pricingPct} onChange={setPricingPct} type="number" placeholder="e.g. 40" className="w-24 mt-1 block" /></div>
              <Btn onClick={handleCatPricing}>Apply</Btn>
            </div>
          </div>
          <div className="bg-gray-800 border border-gray-700 rounded p-4 space-y-3">
            <h3 className="text-sm font-semibold text-white">Global Pricing (markup %)</h3>
            <p className="text-xs text-gray-400">Apply the same markup to ALL products at once.</p>
            <div className="flex gap-2 items-end">
              <div><label className="text-xs text-gray-400">Markup %</label><Input value={globalPct} onChange={setGlobalPct} type="number" placeholder="e.g. 35" className="w-24 mt-1 block" /></div>
              <Btn onClick={handleGlobalPricing}>Apply to All</Btn>
            </div>
          </div>
        </div>
      )}

      {tab === "csv" && (
        <div className="bg-gray-800 border border-gray-700 rounded p-4 space-y-4">
          <h3 className="text-sm font-semibold text-white">CSV Import</h3>
          <p className="text-xs text-gray-400">Accepts a CSV with columns: <code className="text-gray-300">Product Title, Category, Price, Stock, SKU, Images, Description</code>. Existing products matched by SKU are updated; new ones are inserted.</p>
          <div className="flex gap-2 items-center">
            <input ref={fileRef} type="file" accept=".csv" className="text-sm text-gray-300 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:bg-gray-700 file:text-gray-200" />
            <Btn onClick={handleCSV}>Upload CSV</Btn>
          </div>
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
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200">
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
    const message = prompt("Optional message for deletion record:") ?? "";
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

      <select value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setPage(1); }} className="bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200">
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
  { id: "overview", label: "Overview" },
  { id: "products", label: "Products" },
  { id: "orders", label: "Orders" },
  { id: "users", label: "Users" },
  { id: "reviews", label: "Reviews" },
  { id: "logs", label: "Activity Logs" },
  { id: "settings", label: "Settings" },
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

  if (loading || !user) return <div className="min-h-screen bg-gray-900 flex items-center justify-center text-gray-400">Loading…</div>;
  if (user.role !== "admin") return null;

  const CONTENT: Record<Section, JSX.Element> = {
    overview: <Overview />,
    products: <Products />,
    orders: <Orders />,
    users: <Users />,
    reviews: <Reviews />,
    logs: <ActivityLogs />,
    settings: <SettingsPanel />,
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 flex">
      {/* Sidebar */}
      <aside className={`${sideOpen ? "w-48" : "w-12"} flex-shrink-0 bg-gray-950 border-r border-gray-800 flex flex-col transition-all duration-200`}>
        <div className="flex items-center justify-between px-3 py-4 border-b border-gray-800">
          {sideOpen && <span className="text-xs font-bold text-gray-300 uppercase tracking-widest">Admin</span>}
          <button onClick={() => setSideOpen(v => !v)} className="text-gray-500 hover:text-gray-300 text-xs">{sideOpen ? "←" : "→"}</button>
        </div>
        <nav className="flex-1 py-2">
          {SECTIONS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setActive(id)}
              className={`w-full text-left px-3 py-2.5 text-sm transition ${active === id ? "bg-gray-800 text-white" : "text-gray-400 hover:bg-gray-800/50 hover:text-gray-200"}`}
            >
              {sideOpen ? label : label[0]}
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
