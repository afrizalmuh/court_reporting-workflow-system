import express from "express";
import cors from "cors";
import jobsRouter from "./routes/jobs";
import reportersRouter from "./routes/reporters";
import editorsRouter from "./routes/editors";

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(cors());
app.use(express.json());

app.use("/api/jobs", jobsRouter);
app.use("/api/reporters", reportersRouter);
app.use("/api/editors", editorsRouter);

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});
