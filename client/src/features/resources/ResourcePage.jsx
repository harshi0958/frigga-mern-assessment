import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { apiRequest } from "../../lib/api.js";

const resourceSchema = z.object({
  name: z.string().trim().min(1, "Enter a resource name").max(120),
  provider: z.enum(["AWS", "Azure", "GCP", "Other"]),
  region: z.string().trim().min(1, "Enter a region").max(100),
  type: z.string().trim().min(1, "Enter a resource type").max(100),
  environment: z.enum(["development", "staging", "production"]),
  status: z.enum(["active", "inactive", "maintenance"]),
  tags: z.string(),
});

const initialValues = {
  name: "",
  provider: "AWS",
  region: "",
  type: "",
  environment: "development",
  status: "active",
  tags: "",
};

function ResourceDialog({ resource, onClose, onSave, isSaving, error }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(resourceSchema),
    defaultValues: resource
      ? { ...resource, tags: (resource.tags ?? []).join(", ") }
      : initialValues,
  });

  function submit(values) {
    onSave({
      ...values,
      tags: values.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
    });
  }

  return (
    <div className="dialog-backdrop">
      <section className="form-dialog" role="dialog" aria-modal="true" aria-labelledby="resource-dialog-title">
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">{resource ? "EDIT RESOURCE" : "NEW RESOURCE"}</p>
            <h2 id="resource-dialog-title">{resource ? "Update resource" : "Add a cloud resource"}</h2>
          </div>
          <button className="icon-button" onClick={onClose} type="button" aria-label="Close dialog">×</button>
        </div>
        <form className="dialog-form" onSubmit={handleSubmit(submit)} noValidate>
          <label>Resource name<input {...register("name")} />{errors.name && <span className="field-error">{errors.name.message}</span>}</label>
          <div className="form-grid">
            <label>Provider<select {...register("provider")}><option>AWS</option><option>Azure</option><option>GCP</option><option>Other</option></select></label>
            <label>Region<input {...register("region")} />{errors.region && <span className="field-error">{errors.region.message}</span>}</label>
            <label>Resource type<input {...register("type")} />{errors.type && <span className="field-error">{errors.type.message}</span>}</label>
            <label>Environment<select {...register("environment")}><option value="development">Development</option><option value="staging">Staging</option><option value="production">Production</option></select></label>
            <label>Status<select {...register("status")}><option value="active">Active</option><option value="maintenance">Maintenance</option><option value="inactive">Inactive</option></select></label>
            <label>Tags <span className="label-hint">(comma separated)</span><input {...register("tags")} /></label>
          </div>
          {error && <p className="request-error" role="alert">{error}</p>}
          <div className="dialog-actions">
            <button className="button button-outline" onClick={onClose} type="button">Cancel</button>
            <button className="button button-primary" disabled={isSaving} type="submit">{isSaving ? "Saving..." : resource ? "Save changes" : "Create resource"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

function StatusBadge({ children }) {
  return <span className={`badge badge-${children}`}>{children}</span>;
}

export default function ResourcePage() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({ q: "", provider: "", environment: "", status: "", page: 1 });
  const [dialogResource, setDialogResource] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const params = new URLSearchParams({ page: String(filters.page), limit: "10" });
  for (const [key, value] of Object.entries(filters)) {
    if (value && key !== "page") params.set(key, value);
  }
  const query = useQuery({
    queryKey: ["resources", filters],
    queryFn: () => apiRequest(`/resources?${params}`),
  });
  const mutation = useMutation({
    mutationFn: ({ id, values }) =>
      apiRequest(id ? `/resources/${id}` : "/resources", {
        method: id ? "PATCH" : "POST",
        body: values,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["resources"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
      setDialogOpen(false);
    },
  });
  const removeMutation = useMutation({
    mutationFn: (id) => apiRequest(`/resources/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["resources"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
    },
  });

  function startCreate() {
    mutation.reset();
    setDialogResource(null);
    setDialogOpen(true);
  }

  function startEdit(resource) {
    mutation.reset();
    setDialogResource(resource);
    setDialogOpen(true);
  }

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  }

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <p className="eyebrow">INVENTORY</p>
          <h1>Cloud resources</h1>
          <p>Keep your infrastructure inventory organized and searchable.</p>
        </div>
        <button className="button button-primary" onClick={startCreate} type="button">+ Add resource</button>
      </div>

      <section className="content-card">
        <div className="filter-toolbar">
          <label className="search-field">
            <span className="visually-hidden">Search resources</span>
            <span aria-hidden="true">⌕</span>
            <input
              aria-label="Search resources"
              onChange={(event) => updateFilter("q", event.target.value)}
              placeholder="Search resources..."
              value={filters.q}
            />
          </label>
          <select aria-label="Filter by provider" onChange={(event) => updateFilter("provider", event.target.value)} value={filters.provider}>
            <option value="">All providers</option><option>AWS</option><option>Azure</option><option>GCP</option><option>Other</option>
          </select>
          <select aria-label="Filter by environment" onChange={(event) => updateFilter("environment", event.target.value)} value={filters.environment}>
            <option value="">All environments</option><option value="development">Development</option><option value="staging">Staging</option><option value="production">Production</option>
          </select>
          <select aria-label="Filter by status" onChange={(event) => updateFilter("status", event.target.value)} value={filters.status}>
            <option value="">All statuses</option><option value="active">Active</option><option value="maintenance">Maintenance</option><option value="inactive">Inactive</option>
          </select>
        </div>
        {query.isLoading ? <p className="state-message">Loading resources...</p> : null}
        {query.error && <p className="state-message state-error" role="alert">{query.error.message}</p>}
        {!query.isLoading && !query.error && query.data?.data.length === 0 && (
          <div className="empty-state">
            <span className="empty-icon">◇</span>
            <strong>No resources found</strong>
            <span>Try changing the filters or add your first resource.</span>
          </div>
        )}
        {query.data?.data.length > 0 && (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead><tr><th>Resource</th><th>Provider</th><th>Region</th><th>Environment</th><th>Status</th><th>Updated</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
                <tbody>
                  {query.data.data.map((resource) => (
                    <tr key={resource._id}>
                      <td><strong>{resource.name}</strong><small>{resource.type}</small></td>
                      <td>{resource.provider}</td><td>{resource.region}</td>
                      <td><span className="environment-label">{resource.environment}</span></td>
                      <td><StatusBadge>{resource.status}</StatusBadge></td>
                      <td>{new Date(resource.updatedAt).toLocaleDateString()}</td>
                      <td className="row-actions">
                        <button className="text-button" onClick={() => startEdit(resource)} type="button">Edit</button>
                        <button
                          className="text-button text-danger"
                          disabled={removeMutation.isPending}
                          onClick={() => {
                            if (window.confirm(`Delete "${resource.name}"?`)) removeMutation.mutate(resource._id);
                          }}
                          type="button"
                        >Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {removeMutation.error && <p className="request-error page-error" role="alert">{removeMutation.error.message}</p>}
            <div className="pagination">
              <span>{query.data.pagination.total} resource{query.data.pagination.total === 1 ? "" : "s"}</span>
              <div>
                <button className="button button-outline" disabled={filters.page <= 1} onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))} type="button">Previous</button>
                <span>Page {filters.page} of {Math.max(query.data.pagination.pages, 1)}</span>
                <button className="button button-outline" disabled={filters.page >= query.data.pagination.pages} onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))} type="button">Next</button>
              </div>
            </div>
          </>
        )}
      </section>

      {dialogOpen && (
        <ResourceDialog
          key={dialogResource?._id ?? "new"}
          error={mutation.error?.message}
          isSaving={mutation.isPending}
          onClose={() => setDialogOpen(false)}
          onSave={(values) => mutation.mutate({ id: dialogResource?._id, values })}
          resource={dialogResource}
        />
      )}
    </div>
  );
}
