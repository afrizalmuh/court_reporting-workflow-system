import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import JobsView from "../components/JobsView";
import * as apiModule from "../api";

vi.mock("../api", async (importOriginal) => {
  const actual = await importOriginal<typeof apiModule>();
  return {
    ...actual,
    api: {
      jobs: {
        list: vi.fn(),
        create: vi.fn(),
        updateStatus: vi.fn(),
        assignReporter: vi.fn(),
        assignEditor: vi.fn(),
      },
      reporters: { list: vi.fn() },
      editors: { list: vi.fn() },
    },
  };
});

const mockJob = {
  id: 1,
  caseName: "Smith v. Jones",
  duration: 90,
  location: "physical" as const,
  status: "NEW" as const,
  reporterId: null,
  editorId: null,
  reporter: null,
  editor: null,
  createdAt: new Date().toISOString(),
  payment: { reporter_pay: 0, editor_pay: 0, total: 0, currency: "IDR" },
};

beforeEach(() => {
  vi.mocked(apiModule.api.jobs.list).mockResolvedValue([mockJob]);
  vi.mocked(apiModule.api.reporters.list).mockResolvedValue([]);
  vi.mocked(apiModule.api.editors.list).mockResolvedValue([]);
});

describe("JobsView", () => {
  it("renders the jobs table after loading", async () => {
    render(<JobsView />);
    expect(await screen.findByText("Smith v. Jones")).toBeInTheDocument();
    expect(screen.getByText("90 min")).toBeInTheDocument();
    expect(screen.getByText("NEW")).toBeInTheDocument();
  });

  it("shows empty state when no jobs exist", async () => {
    vi.mocked(apiModule.api.jobs.list).mockResolvedValue([]);
    render(<JobsView />);
    expect(await screen.findByText(/No jobs yet/i)).toBeInTheDocument();
  });

  it("opens Create Job modal when button is clicked", async () => {
    render(<JobsView />);
    await screen.findByText("Smith v. Jones");
    await userEvent.click(screen.getByText("+ New Job"));
    expect(screen.getByText("Create New Job")).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Smith v\. Jones/i)).toBeInTheDocument();
  });

  it("closes modal on Cancel", async () => {
    render(<JobsView />);
    await screen.findByText("Smith v. Jones");
    await userEvent.click(screen.getByText("+ New Job"));
    await userEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByText("Create New Job")).not.toBeInTheDocument();
  });

  it("calls api.jobs.create with correct data on submit", async () => {
    const newJob = { ...mockJob, id: 2, caseName: "Doe v. Roe" };
    vi.mocked(apiModule.api.jobs.create).mockResolvedValue(newJob);
    render(<JobsView />);
    await screen.findByText("Smith v. Jones");

    await userEvent.click(screen.getByText("+ New Job"));
    await userEvent.type(screen.getByPlaceholderText(/Smith v\. Jones/i), "Doe v. Roe");
    await userEvent.type(screen.getByPlaceholderText(/90/i), "60");
    await userEvent.click(screen.getByText("Create Job"));

    await waitFor(() =>
      expect(apiModule.api.jobs.create).toHaveBeenCalledWith({
        case_name: "Doe v. Roe",
        duration: 60,
        location: "physical",
      })
    );
  });

  it("shows assign reporter button for NEW jobs without reporter", async () => {
    render(<JobsView />);
    await screen.findByText("Smith v. Jones");
    expect(screen.getByRole("button", { name: "Assign" })).toBeInTheDocument();
  });

  it("shows reporter name when already assigned", async () => {
    vi.mocked(apiModule.api.jobs.list).mockResolvedValue([
      {
        ...mockJob,
        status: "ASSIGNED",
        reporterId: 1,
        reporter: { id: 1, name: "Alice Santoso", location: "Jakarta", available: true, ratePerMinute: 2000, createdAt: "" },
        payment: { reporter_pay: 180_000, editor_pay: 0, total: 180_000, currency: "IDR" },
      },
    ]);
    render(<JobsView />);
    await screen.findByText("Alice Santoso");
    expect(screen.getByText("ASSIGNED")).toBeInTheDocument();
  });

  it("shows advance button disabled when reporter is required", async () => {
    render(<JobsView />);
    await screen.findByText("Smith v. Jones");
    const advanceBtn = screen.getByRole("button", { name: /→ ASSIGNED/i });
    expect(advanceBtn).toBeDisabled();
  });
});
