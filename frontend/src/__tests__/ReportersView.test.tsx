import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ReportersView from "../components/ReportersView";
import * as apiModule from "../api";

vi.mock("../api", async (importOriginal) => {
  const actual = await importOriginal<typeof apiModule>();
  return {
    ...actual,
    api: {
      reporters: {
        list: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
    },
  };
});

const mockReporter = {
  id: 1,
  name: "Alice Santoso",
  location: "Jakarta",
  available: true,
  ratePerMinute: 2000,
  createdAt: new Date().toISOString(),
};

beforeEach(() => {
  vi.mocked(apiModule.api.reporters.list).mockResolvedValue([mockReporter]);
});

describe("ReportersView", () => {
  it("renders reporters list", async () => {
    render(<ReportersView />);
    expect(await screen.findByText("Alice Santoso")).toBeInTheDocument();
    expect(screen.getByText("Jakarta")).toBeInTheDocument();
    expect(screen.getByText("Available")).toBeInTheDocument();
  });

  it("shows empty state when no reporters", async () => {
    vi.mocked(apiModule.api.reporters.list).mockResolvedValue([]);
    render(<ReportersView />);
    expect(await screen.findByText(/No reporters/i)).toBeInTheDocument();
  });

  it("opens Add Reporter modal", async () => {
    render(<ReportersView />);
    await screen.findByText("Alice Santoso");
    await userEvent.click(screen.getByText("+ Add Reporter"));
    expect(screen.getByRole("heading", { name: "Add Reporter" })).toBeInTheDocument();
  });

  it("toggles availability via API when button clicked", async () => {
    vi.mocked(apiModule.api.reporters.update).mockResolvedValue({
      ...mockReporter,
      available: false,
    });
    render(<ReportersView />);
    await screen.findByText("Alice Santoso");

    await userEvent.click(screen.getByText("Mark Unavailable"));
    await waitFor(() =>
      expect(apiModule.api.reporters.update).toHaveBeenCalledWith(1, { available: false })
    );
  });

  it("creates a reporter on form submit", async () => {
    const newReporter = { ...mockReporter, id: 2, name: "Budi Prasetyo", location: "Surabaya" };
    vi.mocked(apiModule.api.reporters.create).mockResolvedValue(newReporter);

    render(<ReportersView />);
    await screen.findByText("Alice Santoso");
    await userEvent.click(screen.getByText("+ Add Reporter"));

    await userEvent.type(screen.getByPlaceholderText("Full name"), "Budi Prasetyo");
    await userEvent.type(screen.getByPlaceholderText("e.g. Jakarta"), "Surabaya");
    await userEvent.click(screen.getByRole("button", { name: "Add Reporter" }));

    await waitFor(() =>
      expect(apiModule.api.reporters.create).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Budi Prasetyo", location: "Surabaya" })
      )
    );
  });
});
