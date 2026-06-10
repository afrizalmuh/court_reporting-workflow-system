import { useState } from "react";
import JobsView from "./components/JobsView";
import ReportersView from "./components/ReportersView";
import EditorsView from "./components/EditorsView";

type Tab = "jobs" | "reporters" | "editors";

export default function App() {
  const [tab, setTab] = useState<Tab>("jobs");

  return (
    <>
      <header className="header">
        <span className="logo">Court Reporting Workflow</span>
        <nav>
          {(["jobs", "reporters", "editors"] as Tab[]).map((t) => (
            <button
              key={t}
              className={tab === t ? "active" : ""}
              onClick={() => setTab(t)}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </nav>
      </header>

      <main>
        {tab === "jobs" && <JobsView />}
        {tab === "reporters" && <ReportersView />}
        {tab === "editors" && <EditorsView />}
      </main>
    </>
  );
}
