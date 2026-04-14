import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/utils";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [vendors, materials, products, purchases, sales, expenses] =
    await Promise.all([
      prisma.vendor.count(),
      prisma.rawMaterial.count(),
      prisma.finishedProduct.count(),
      prisma.purchase.aggregate({ _sum: { total: true }, _count: true }),
      prisma.sale.aggregate({ _sum: { total: true }, _count: true }),
      prisma.expense.aggregate({ _sum: { amount: true }, _count: true }),
    ]);

  const lowStock = await prisma.$queryRawUnsafe<
    { id: number; name: string; unit: string; currentStock: number; minStock: number }[]
  >(
    `SELECT id, name, unit, currentStock, minStock FROM RawMaterial WHERE currentStock <= minStock ORDER BY currentStock ASC LIMIT 10`
  );

  const totalPurchases = purchases._sum.total || 0;
  const totalSales = sales._sum.total || 0;
  const totalExpenses = expenses._sum.amount || 0;
  const netProfit = totalSales - totalPurchases - totalExpenses;

  const recentPurchases = await prisma.purchase.findMany({
    take: 5,
    orderBy: { date: "desc" },
    include: { vendor: true },
  });

  const recentSales = await prisma.sale.findMany({
    take: 5,
    orderBy: { date: "desc" },
    include: { vendor: true },
  });

  return (
    <div>
      <h1 className="page-title" style={{ marginBottom: "0.75rem" }}>
        Dashboard
      </h1>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Sales</div>
          <div className="stat-value text-success">{formatCurrency(totalSales)}</div>
          <div style={{ fontSize: "0.8125rem", color: "var(--text-muted)" }}>
            {sales._count} transactions
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Purchases</div>
          <div className="stat-value text-danger">{formatCurrency(totalPurchases)}</div>
          <div style={{ fontSize: "0.8125rem", color: "var(--text-muted)" }}>
            {purchases._count} transactions
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Expenses</div>
          <div className="stat-value text-warning">{formatCurrency(totalExpenses)}</div>
          <div style={{ fontSize: "0.8125rem", color: "var(--text-muted)" }}>
            {expenses._count} entries
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Net Profit</div>
          <div className={`stat-value ${netProfit >= 0 ? "text-success" : "text-danger"}`}>
            {formatCurrency(netProfit)}
          </div>
          <div style={{ fontSize: "0.8125rem", color: "var(--text-muted)" }}>
            Sales - Purchases - Expenses
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Vendors</div>
          <div className="stat-value text-primary">{vendors}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Raw Materials</div>
          <div className="stat-value text-primary">{materials}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Products</div>
          <div className="stat-value text-primary">{products}</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">⚠️ Low Stock Alerts</h2>
            <Link href="/raw-materials" className="btn btn-outline btn-sm">View All</Link>
          </div>
          {lowStock.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>All stock levels are good!</p>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Material</th>
                    <th>Current</th>
                    <th>Minimum</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStock.map((m) => (
                    <tr key={m.id}>
                      <td>{m.name}</td>
                      <td>
                        <span className="badge badge-danger">
                          {m.currentStock} {m.unit}
                        </span>
                      </td>
                      <td>{m.minStock} {m.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Activity</h2>
          </div>
          <div style={{ marginBottom: "1rem" }}>
            <h3 style={{ fontSize: "0.875rem", fontWeight: 600, marginBottom: "0.5rem" }}>Latest Sales</h3>
            {recentSales.length === 0 ? (
              <p style={{ color: "var(--text-muted)", fontSize: "0.8125rem" }}>No sales yet</p>
            ) : (
              recentSales.map((s) => (
                <div key={s.id} style={{ display: "flex", justifyContent: "space-between", padding: "0.375rem 0", borderBottom: "1px solid var(--border)", fontSize: "0.8125rem" }}>
                  <span>{s.vendor.name}</span>
                  <span style={{ color: "var(--success)", fontWeight: 500 }}>{formatCurrency(s.total)}</span>
                </div>
              ))
            )}
          </div>
          <div>
            <h3 style={{ fontSize: "0.875rem", fontWeight: 600, marginBottom: "0.5rem" }}>Latest Purchases</h3>
            {recentPurchases.length === 0 ? (
              <p style={{ color: "var(--text-muted)", fontSize: "0.8125rem" }}>No purchases yet</p>
            ) : (
              recentPurchases.map((p) => (
                <div key={p.id} style={{ display: "flex", justifyContent: "space-between", padding: "0.375rem 0", borderBottom: "1px solid var(--border)", fontSize: "0.8125rem" }}>
                  <span>{p.vendor.name}</span>
                  <span style={{ color: "var(--danger)", fontWeight: 500 }}>{formatCurrency(p.total)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
