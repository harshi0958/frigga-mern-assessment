import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { apiRequest } from "../../lib/api.js";

const incidentSchema = z.object({
  title: z.string().trim().min(1, "Enter an incident title").max(160),
  severity: z.enum(["low", "medium", "high", "critical"]),
  description: z.string().trim().min(1, "Add a description").max(5000),
  resource: z.string().min(1, "Select a resource"),
});

function IncidentDialog({ resources, onClose, onSave, isSaving, error }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(incidentSchema),
    defaultValues: { title: "", severity: "medium", description: "", resource: "" },
  });

  return (
    <div className="dialog-backdrop">
      <section className="form-dialog" role="dialog" aria-modal="true" aria-labelledby="incident-dialog-title">
        <div className="dialog-heading">
          <div><p className="eyebrow">NEW INCIDENT</p><h2 id="incident-dialog-title">Report an incident</h2></div>
          <button className="icon-button" onClick={onClose} type="button" aria-label="Close dialog">×</button>
        </div>
        <form className="dialog-form" onSubmit={handleSubmit(onSave)} noValidate>
          <label>Title<input {...register("title")} />{errors.title && <span className="field-error">{errors.title.message}</span>}</label>
          <div className="form-grid">
            <label>Severity<select {...register("severity")}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label>
            <label>Related resource<select {...register("resource")}><option value="">Choose a resource</option>{resources.map((resource) => <option key={resource._id} value={resource._id}>{resource.name}</option>)}</select>{errors.resource && <span className="field-error">{errors.resource.message}</span>}</label>
          </div>
          <label>Description<textarea rows="4" {...register("description")} />{errors.description && <span className="field-error">{errors.description.message}</span>}</label>
          {error && <p className="request-error" role="alert">{error}</p>}
          <div className="dialog-actions">
            <button className="button button-outline" onClick={onClose} type="button">Cancel</button>
            <button className="button button-primary" disabled={isSaving} type="submit">{isSaving ? "Creating..." : "Create incident"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

function ResolveDialog({ incident, onClose, onSave, isSaving, error }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(z.object({ resolution: z.string().trim().min(1, "Describe how the incident was resolved").max(5000) })),
    defaultValues: { resolution: "" },
  });

  return (
    <div className="dialog-backdrop">
      <section className="form-dialog compact-dialog" role="dialog" aria-modal="true" aria-labelledby="resolve-dialog-title">
        <div className="dialog-heading">
          <div><p className="eyebrow">RESOLVE INCIDENT</p><h2 id="resolve-dialog-title">{incident.title}</h2></div>
          <button className="icon-button" onClick={onClose} type="button" aria-label="Close dialog">×</button>
        </div>
        <form className="dialog-form" onSubmit={handleSubmit(onSave)} noValidate>
          <label>Resolution<textarea rows="4" {...register("resolution")} />{errors.resolution && <span className="field-error">{errors.resolution.message}</span>}</label>
          {error && <p className="request-error" role="alert">{error}</p>}
          <div className="dialog-actions">
            <button className="button button-outline" onClick={onClose} type="button">Cancel</button>
            <button className="button button-primary" disabled={isSaving} type="submit">{isSaving ? "Saving..." : "Resolve incident"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function IncidentPage() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({ q: "", severity: "", status: "", page: 1 });
  const [createOpen, setCreateOpen] = useState(false);
  const [incidentToResolve, setIncidentToResolve] = useState(null);
  const params = new URLSearchParams({ page: String(filters.page), limit: "10" });
  for (const [key, value] of Object.entries(filters)) {
    if (value && key !== "page") params.set(key, value);
  }
  const incidents = useQuery({
    queryKey: ["incidents", filters],
    queryFn: () => apiRequest(`/incidents?${params}`),
  });
  const resources = useQuery({
    queryKey: ["resources", "for-incident-form"],
    queryFn: () => apiRequest("/resources?page=1&limit=100"),
  });
  const createMutation = useMutation({
    mutationFn: (values) => apiRequest("/incidents", { method: "POST", body: values }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["incidents"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
      setCreateOpen(false);
    },
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, values }) => apiRequest(`/incidents/${id}`, { method: "PATCH", body: values }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["incidents"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
      setIncidentToResolve(null);
    },
  });

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">OPERATIONS</p>
          <h1>Incidents</h1>
          <p>Report service issues, track progress, and record resolutions.</p>
        </div>
        <button
          className="button button-primary"
          disabled={!resources.data?.data.length}
          onClick={() => { createMutation.reset(); setCreateOpen(true); }}
          type="button"
        >+ Report incident</button>
      </div>

      <section className="content-card">
        <div className="filter-toolbar">
          <label className="search-field">
            <span className="visually-hidden">Search incidents</span><span aria-hidden="true">⌕</span>
            <input aria-label="Search incidents" onChange={(event) => updateFilter("q", event.target.value)} placeholder="Search incidents..." value={filters.q} />
          </label>
          <select aria-label="Filter by severity" onChange={(event) => updateFilter("severity", event.target.value)} value={filters.severity}>
            <option value="">All severities</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
          </select>
          <select aria-label="Filter by incident status" onChange={(event) => updateFilter("status", event.target.value)} value={filters.status}>
            <option value="">All statuses</option><option value="open">Open</option><option value="investigating">Investigating</option><option value="resolved">Resolved</option>
          </select>
        </div>
        {resources.isLoading && <p className="state-message">Loading resources...</p>}
        {resources.error && <p className="state-message state-error" role="alert">{resources.error.message}</p>}
        {!resources.isLoading && !resources.error && resources.data?.data.length === 0 && (
          <div className="notice-banner">Add a cloud resource before reporting an incident. <a href="/resources">Go to resources</a></div>
        )}
        {incidents.isLoading && <p className="state-message">Loading incidents...</p>}
        {incidents.error && <p className="state-message state-error" role="alert">{incidents.error.message}</p>}
        {!incidents.isLoading && !incidents.error && incidents.data?.data.length === 0 && (
          <div className="empty-state"><span className="empty-icon">⌁</span><strong>No incidents found</strong><span>Report an incident to start tracking its resolution.</span></div>
        )}
        {incidents.data?.data.length > 0 && (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead><tr><th>Incident</th><th>Resource</th><th>Severity</th><th>Status</th><th>Reported</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
                <tbody>{incidents.data.data.map((incident) => (
                  <tr key={incident._id}>
                    <td><strong>{incident.title}</strong><small>{incident.description}</small></td>
                    <td>{incident.resource?.name ?? "—"}</td>
                    <td><span className={`severity-label severity-text-${incident.severity}`}>{incident.severity}</span></td>
                    <td><span className={`badge badge-${incident.status}`}>{incident.status}</span></td>
                    <td>{new Date(incident.createdAt).toLocaleDateString()}</td>
                    <td className="row-actions">
                      {incident.status === "resolved" ? (
                        <button className="text-button" onClick={() => updateMutation.mutate({ id: incident._id, values: { status: "open" } })} type="button">Reopen</button>
                      ) : (
                        <>
                          {incident.status === "open" && <button className="text-button" onClick={() => updateMutation.mutate({ id: incident._id, values: { status: "investigating" } })} type="button">Investigate</button>}
                          <button className="text-button" onClick={() => { updateMutation.reset(); setIncidentToResolve(incident); }} type="button">Resolve</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            {updateMutation.error && <p className="request-error page-error" role="alert">{updateMutation.error.message}</p>}
            <div className="pagination">
              <span>{incidents.data.pagination.total} incident{incidents.data.pagination.total === 1 ? "" : "s"}</span>
              <div>
                <button className="button button-outline" disabled={filters.page <= 1} onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))} type="button">Previous</button>
                <span>Page {filters.page} of {Math.max(incidents.data.pagination.pages, 1)}</span>
                <button className="button button-outline" disabled={filters.page >= incidents.data.pagination.pages} onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))} type="button">Next</button>
              </div>
            </div>
          </>
        )}
      </section>

      {createOpen && resources.data && (
        <IncidentDialog
          error={createMutation.error?.message}
          isSaving={createMutation.isPending}
          onClose={() => setCreateOpen(false)}
          onSave={(values) => createMutation.mutate(values)}
          resources={resources.data.data}
        />
      )}
      {incidentToResolve && (
        <ResolveDialog
          error={updateMutation.error?.message}
          incident={incidentToResolve}
          isSaving={updateMutation.isPending}
          onClose={() => setIncidentToResolve(null)}
          onSave={(values) => updateMutation.mutate({ id: incidentToResolve._id, values: { ...values, status: "resolved" } })}
        />
      )}
    </div>
  );
}
