import { JobStatus } from "@prisma/client";

export const STATUS_ORDER: JobStatus[] = [
  "NEW",
  "ASSIGNED",
  "TRANSCRIBED",
  "REVIEWED",
  "COMPLETED",
];

export type TransitionError =
  | "INVALID_STATUS"
  | "NOT_SEQUENTIAL"
  | "NEEDS_REPORTER"
  | "NEEDS_EDITOR";

export interface TransitionContext {
  currentStatus: JobStatus;
  nextStatus: JobStatus;
  hasReporter: boolean;
  hasEditor: boolean;
}

export function validateTransition(ctx: TransitionContext): TransitionError | null {
  const currentIdx = STATUS_ORDER.indexOf(ctx.currentStatus);
  const nextIdx = STATUS_ORDER.indexOf(ctx.nextStatus);

  if (nextIdx === -1) return "INVALID_STATUS";
  if (nextIdx !== currentIdx + 1) return "NOT_SEQUENTIAL";
  if (ctx.nextStatus === "ASSIGNED" && !ctx.hasReporter) return "NEEDS_REPORTER";
  if (ctx.nextStatus === "REVIEWED" && !ctx.hasEditor) return "NEEDS_EDITOR";

  return null;
}
