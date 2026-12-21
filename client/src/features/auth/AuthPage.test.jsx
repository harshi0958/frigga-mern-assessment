import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AuthPage from "./AuthPage.jsx";
import { AuthProvider } from "./AuthContext.jsx";

vi.mock("../../lib/api.js", () => ({
  apiRequest: vi.fn(),
  tokenKey: "frigga.auth.token",
}));

import { apiRequest } from "../../lib/api.js";

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <AuthProvider>
        <AuthPage mode="login" />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("AuthPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates credentials before sending a request", async () => {
    renderLogin();
    await screen.findByRole("heading", { name: "Welcome back" });

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
    expect(apiRequest).not.toHaveBeenCalled();
  });

  it("reports authentication failures", async () => {
    apiRequest.mockRejectedValue(new Error("Email or password is incorrect"));
    renderLogin();
    await screen.findByRole("heading", { name: "Welcome back" });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "user@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect");
    expect(apiRequest).toHaveBeenCalledWith("/auth/login", {
      method: "POST",
      body: { email: "user@example.com", password: "password123" },
    });
  });

  it("stores the returned token on successful login", async () => {
    apiRequest.mockResolvedValue({
      token: "test-token",
      user: { id: "user-1", name: "Test User", email: "user@example.com", role: "member" },
    });
    renderLogin();
    await screen.findByRole("heading", { name: "Welcome back" });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "user@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(localStorage.getItem("frigga.auth.token")).toBe("test-token");
    });
  });
});
