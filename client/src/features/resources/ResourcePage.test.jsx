import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithQuery } from "../../test/renderWithQuery.jsx";
import ResourcePage from "./ResourcePage.jsx";

vi.mock("../../lib/api.js", () => ({
  apiRequest: vi.fn(),
}));

import { apiRequest } from "../../lib/api.js";

const resource = {
  _id: "resource-1",
  name: "Production API",
  provider: "AWS",
  region: "us-east-1",
  type: "Compute",
  environment: "production",
  status: "active",
  tags: [],
  updatedAt: "2026-12-20T10:00:00.000Z",
};

describe("ResourcePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("searches resources and passes the selected filter to the API", async () => {
    apiRequest.mockResolvedValue({ data: [resource], pagination: { page: 1, limit: 10, total: 1, pages: 1 } });
    renderWithQuery(<ResourcePage />);

    expect(await screen.findByText("Production API")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Search resources" }), {
      target: { value: "api" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Filter by environment" }), {
      target: { value: "production" },
    });

    await waitFor(() => {
      expect(apiRequest).toHaveBeenLastCalledWith(expect.stringContaining("/resources?"));
    });
    const requestedUrl = apiRequest.mock.calls.at(-1)[0];
    expect(requestedUrl).toContain("q=api");
    expect(requestedUrl).toContain("environment=production");
  });

  it("creates a validated resource and displays mutation errors", async () => {
    apiRequest.mockImplementation((path, options) => {
      if (options?.method === "POST") return Promise.reject(new Error("Resource service unavailable"));
      return Promise.resolve({ data: [], pagination: { page: 1, limit: 10, total: 0, pages: 0 } });
    });
    renderWithQuery(<ResourcePage />);

    fireEvent.click(await screen.findByRole("button", { name: "+ Add resource" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Resource name"), { target: { value: "Test resource" } });
    fireEvent.change(within(dialog).getByLabelText("Region"), { target: { value: "us-west-2" } });
    fireEvent.change(within(dialog).getByLabelText("Resource type"), { target: { value: "Database" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Create resource" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Resource service unavailable");
    expect(apiRequest).toHaveBeenCalledWith("/resources", {
      method: "POST",
      body: expect.objectContaining({
        name: "Test resource",
        provider: "AWS",
        region: "us-west-2",
        type: "Database",
        tags: [],
      }),
    });
  });
});
