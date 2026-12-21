import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { apiRequest } from "../../lib/api.js";

function MetricCard({ label, value, note, tone }) {
  return (
    <article className={`metric-card ${tone ?? ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

export default function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => apiRequest("/resources/summary"),
  });

  if (isLoading) return <p className="state-message">Loading your dashboard...</p>;
  if (error) return <p className="state-message state-error" role="alert">{error.message}</p>;

  const { resources, incidents } = data;
  const openCount = incidents.byStatus.open ?? 0;
  const activeCount = resources.byStatus.active ?? 0;

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Cloud operations at a glance</h1>
          <p>Monitor your inventory and stay ahead of operational issues.</p>
        </div>
        <div className="heading-actions">
          <Link className="button button-outline" to="/incidents">View incidents</Link>
          <Link className="button button-primary" to="/resources">Manage resources</Link>
        </div>
      </div>

      <section className="metric-grid" aria-label="Workspace summary">
        <MetricCard label="Total resources" value={resources.total} note="Across all environments" />
        <MetricCard label="Active resources" value={activeCount} note="Currently in service" tone="metric-green" />
        <MetricCard label="Open incidents" value={openCount} note="Require attention" tone="metric-orange" />
        <MetricCard label="Total incidents" value={incidents.total} note="Tracked in your workspace" tone="metric-purple" />
      </section>

      <section className="dashboard-lower">
        <div className="content-card">
          <div className="card-heading">
            <div>
              <h2>Recent incidents</h2>
              <p>Latest activity across your resources</p>
            </div>
            <Link to="/incidents">See all</Link>
          </div>
          {incidents.recent.length === 0 ? (
            <div className="empty-state">No incidents to show. Your systems are quiet.</div>
          ) : (
            <ul className="recent-list">
              {incidents.recent.map((incident) => (
                <li key={incident._id}>
                  <span className={`severity-dot severity-${incident.severity}`} />
                  <div className="recent-main">
                    <strong>{incident.title}</strong>
                    <span>{incident.resource?.name ?? "Resource"} · {incident.status}</span>
                  </div>
                  <time>{new Date(incident.createdAt).toLocaleDateString()}</time>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="content-card environment-card">
          <div className="card-heading">
            <div>
              <h2>Resource status</h2>
              <p>Inventory health snapshot</p>
            </div>
          </div>
          <div className="status-row"><span><i className="status-dot dot-active" />Active</span><strong>{resources.byStatus.active ?? 0}</strong></div>
          <div className="status-row"><span><i className="status-dot dot-maintenance" />Maintenance</span><strong>{resources.byStatus.maintenance ?? 0}</strong></div>
          <div className="status-row"><span><i className="status-dot dot-inactive" />Inactive</span><strong>{resources.byStatus.inactive ?? 0}</strong></div>
        </div>
      </section>
    </div>
  );
}
