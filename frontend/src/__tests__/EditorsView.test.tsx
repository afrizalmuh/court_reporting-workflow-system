import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EditorsView from "../components/EditorsView";
import * as apiModule from "../api";

vi.mock("../api", async (importOriginal) => {
  const actual = await importOriginal<typeof apiModule>();
  return {
    ...actual,
    api: {
      editors: {
        list: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
      },
    },
  };
});

const mockEditor = {
  id: 1,
  name: "Eka Putri",
  flatFee: 150_000,
  available: true,
  createdAt: new Date().toISOString(),
};

beforeEach(() => {
  vi.mocked(apiModule.api.editors.list).mockResolvedValue([mockEditor]);
});

describe("EditorsView", () => {
  it("renders editors list", async () => {
    render(<EditorsView />);
    expect(await screen.findByText("Eka Putri")).toBeInTheDocument();
    expect(screen.getByText("Available")).toBeInTheDocument();
  });

  it("shows empty state when no editors", async () => {
    vi.mocked(apiModule.api.editors.list).mockResolvedValue([]);
    render(<EditorsView />);
    expect(await screen.findByText(/No editors/i)).toBeInTheDocument();
  });

  it("opens Add Editor modal", async () => {
    render(<EditorsView />);
    await screen.findByText("Eka Putri");
    await userEvent.click(screen.getByText("+ Add Editor"));
    expect(screen.getByRole("heading", { name: "Add Editor" })).toBeInTheDocument();
  });

  it("toggles availability via API", async () => {
    vi.mocked(apiModule.api.editors.update).mockResolvedValue({ ...mockEditor, available: false });
    render(<EditorsView />);
    await screen.findByText("Eka Putri");

    await userEvent.click(screen.getByText("Mark Unavailable"));
    await waitFor(() =>
      expect(apiModule.api.editors.update).toHaveBeenCalledWith(1, { available: false })
    );
  });

  it("creates an editor on form submit", async () => {
    const newEditor = { ...mockEditor, id: 2, name: "Fajar Wibowo", flatFee: 175_000 };
    vi.mocked(apiModule.api.editors.create).mockResolvedValue(newEditor);

    render(<EditorsView />);
    await screen.findByText("Eka Putri");
    await userEvent.click(screen.getByText("+ Add Editor"));

    await userEvent.type(screen.getByPlaceholderText("Full name"), "Fajar Wibowo");
    await userEvent.click(screen.getByRole("button", { name: "Add Editor" }));

    await waitFor(() =>
      expect(apiModule.api.editors.create).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Fajar Wibowo" })
      )
    );
  });
});
