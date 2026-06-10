export interface PaymentInput {
  duration: number;
  reporter: { ratePerMinute: number } | null;
  editor: { flatFee: number } | null;
}

export interface PaymentResult {
  reporter_pay: number;
  editor_pay: number;
  total: number;
  currency: string;
}

export function calcPayment(job: PaymentInput): PaymentResult {
  const reporter_pay = job.reporter ? job.duration * job.reporter.ratePerMinute : 0;
  const editor_pay = job.editor ? job.editor.flatFee : 0;
  return { reporter_pay, editor_pay, total: reporter_pay + editor_pay, currency: "IDR" };
}
