import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQuery } from "../../test/renderWithQuery.jsx";
import DashboardPage from "./DashboardPage.jsx";

vi.mock("../../lib/api.js", () => ({
  apiRequest: vi.fn(),
}));

import { apiRequest } from "../../lib/api.js";

describe("DashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows resource and incident summaries and recent incidents", async () => {
    apiRequest.mockResolvedValue({
      resources: { total: 4, byStatus: { active: 3, maintenance: 1 } },
      incidents: {
        total: 2,
        byStatus: { open: 1 },
        bySeverity: { high: 1 },
        recent: [{
          _id: "incident-1",
          title: "Elevated latency",
          severity: "high",
          status: "open",
          resource: { name: "Production API" },
          createdAt: "2026-12-20T10:00:00.000Z",
        }],
      },
    });

    renderWithQuery(<DashboardPage />);

    expect(await screen.findByText("Elevated latency")).toBeInTheDocument();
    expect(screen.getByText("Production API · open")).toBeInTheDocument();
    expect(screen.getByText("Total resources").nextElementSibling).toHaveTextContent("4");
    expect(screen.getByText("Active resources").nextElementSibling).toHaveTextContent("3");
    expect(screen.getByText("Open incidents").nextElementSibling).toHaveTextContent("1");
    expect(apiRequest).toHaveBeenCalledWith("/resources/summary");
  });

  it("shows dashboard API errors", async () => {
    apiRequest.mockRejectedValue(new Error("Service unavailable"));
    renderWithQuery(<DashboardPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Service unavailable");
  });
});
