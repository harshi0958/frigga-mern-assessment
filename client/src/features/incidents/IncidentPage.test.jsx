import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQuery } from "../../test/renderWithQuery.jsx";
import IncidentPage from "./IncidentPage.jsx";

vi.mock("../../lib/api.js", () => ({
  apiRequest: vi.fn(),
}));

import { apiRequest } from "../../lib/api.js";

const resource = {
  _id: "resource-1",
  name: "Production API",
};

const incident = {
  _id: "incident-1",
  title: "Elevated latency",
  description: "API response times are high",
  severity: "high",
  status: "open",
  resource,
  createdAt: "2026-12-20T10:00:00.000Z",
};

describe("IncidentPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiRequest.mockImplementation((path, options) => {
      if (path.startsWith("/resources?")) {
        return Promise.resolve({ data: [resource], pagination: { page: 1, limit: 100, total: 1, pages: 1 } });
      }
      if (path.startsWith("/incidents?")) {
        return Promise.resolve({ data: [incident], pagination: { page: 1, limit: 10, total: 1, pages: 1 } });
      }
      if (path === "/incidents" && options?.method === "POST") {
        return Promise.resolve({ data: { ...incident, _id: "incident-2", title: options.body.title } });
      }
      if (path === "/incidents/incident-1" && options?.method === "PATCH") {
        return Promise.resolve({ data: { ...incident, ...options.body } });
      }
      return Promise.resolve({});
    });
  });

  it("creates an incident linked to the selected resource", async () => {
    renderWithQuery(<IncidentPage />);
    expect(await screen.findByText("Elevated latency")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "+ Report incident" }));

    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Title"), { target: { value: "Database unavailable" } });
    fireEvent.change(within(dialog).getByLabelText("Description"), { target: { value: "Connection errors from application" } });
    fireEvent.change(within(dialog).getByLabelText("Related resource"), { target: { value: resource._id } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create incident" }));

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith("/incidents", {
        method: "POST",
        body: {
          title: "Database unavailable",
          severity: "medium",
          description: "Connection errors from application",
          resource: resource._id,
        },
      });
    });
  });

  it("requires a resolution before resolving an incident", async () => {
    renderWithQuery(<IncidentPage />);
    expect(await screen.findByText("Elevated latency")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Resolve" }));

    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Resolve incident" }));
    expect(await within(dialog).findByText("Describe how the incident was resolved")).toBeInTheDocument();

    fireEvent.change(within(dialog).getByRole("textbox"), {
      target: { value: "Restarted the service" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Resolve incident" }));
    await screen.findByRole("button", { name: "Resolve" });

    expect(apiRequest).toHaveBeenCalledWith("/incidents/incident-1", {
      method: "PATCH",
      body: { resolution: "Restarted the service", status: "resolved" },
    });
  });
});
