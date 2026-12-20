export type Tone = "neutral" | "info" | "progress" | "ok" | "warn" | "danger";

export type StatusDomain =
  | "order"
  | "payment"
  | "account"
  | "gst"
  | "fulfillment"
  | "warehouse"
  | "ledger"
  | "user"
  | "upi"
  | "refund"
  | "lead"
  | "pr"
  | "po";

export type StatusIcon =
  | "clock"
  | "check"
  | "checkCheck"
  | "x"
  | "alert"
  | "truck"
  | "package"
  | "send"
  | "pause"
  | "ban"
  | "circle"
  | "dot"
  | "refresh";

export interface StatusMeta {
  tone: Tone;
  label: string;
  icon: StatusIcon;
  pulse?: boolean;
}

const FALLBACK: StatusMeta = { tone: "neutral", label: "Unknown", icon: "circle" };

function titleCase(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

const MAP: Record<StatusDomain, Record<string, StatusMeta>> = {
  order: {
    PENDING: { tone: "warn", label: "Pending", icon: "clock" },
    CONFIRMED: { tone: "info", label: "Confirmed", icon: "check" },
    PROCESSING: { tone: "progress", label: "Processing", icon: "refresh", pulse: true },
    PARTIALLY_SHIPPED: { tone: "progress", label: "Partially Shipped", icon: "truck", pulse: true },
    SHIPPED: { tone: "progress", label: "Shipped", icon: "truck", pulse: true },
    DELIVERED: { tone: "ok", label: "Delivered", icon: "checkCheck" },
    PARTIALLY_CANCELLED: { tone: "warn", label: "Partially Cancelled", icon: "alert" },
    CANCELLED: { tone: "danger", label: "Cancelled", icon: "x" },
    RETURNED: { tone: "danger", label: "Returned", icon: "refresh" },
  },
  payment: {
    UNPAID: { tone: "warn", label: "Unpaid", icon: "clock" },
    PENDING: { tone: "warn", label: "Pending", icon: "clock" },
    PARTIAL: { tone: "info", label: "20% Paid", icon: "circle" },
    PAID: { tone: "ok", label: "Paid", icon: "check" },
    REFUNDED: { tone: "neutral", label: "Refunded", icon: "refresh" },
    FAILED: { tone: "danger", label: "Failed", icon: "alert" },
  },
  account: {
    PENDING: { tone: "warn", label: "Pending Review", icon: "clock" },
    ACTIVE: { tone: "ok", label: "Active", icon: "check" },
    SUSPENDED: { tone: "warn", label: "Suspended", icon: "pause" },
    BLOCKED: { tone: "danger", label: "Blocked", icon: "ban" },
    REJECTED: { tone: "danger", label: "Rejected", icon: "x" },
  },
  gst: {
    UNVERIFIED: { tone: "neutral", label: "Unverified", icon: "circle" },
    PENDING: { tone: "warn", label: "GST Pending", icon: "clock" },
    VERIFIED: { tone: "ok", label: "GST Verified", icon: "checkCheck" },
    REJECTED: { tone: "danger", label: "GST Rejected", icon: "x" },
    INVALID: { tone: "danger", label: "GST Invalid", icon: "x" },
    INACTIVE: { tone: "warn", label: "GST Inactive", icon: "pause" },
  },
  fulfillment: {
    PENDING_PACKING: { tone: "warn", label: "Pending Packing", icon: "clock" },
    READY_TO_DISPATCH: { tone: "info", label: "Ready to Dispatch", icon: "package" },
    MANIFESTED: { tone: "info", label: "Manifested (AWB)", icon: "send" },
    PICKED_UP: { tone: "progress", label: "Picked Up", icon: "truck", pulse: true },
    IN_TRANSIT: { tone: "progress", label: "In Transit", icon: "truck", pulse: true },
    OUT_FOR_DELIVERY: { tone: "progress", label: "Out for Delivery", icon: "truck", pulse: true },
    DELIVERED: { tone: "ok", label: "Delivered", icon: "checkCheck" },
    FAILED_DELIVERY: { tone: "danger", label: "Failed Delivery", icon: "alert" },
    RTO_INITIATED: { tone: "danger", label: "RTO Initiated", icon: "alert" },
    RTO_DELIVERED: { tone: "danger", label: "RTO Delivered", icon: "refresh" },
    CANCELLED: { tone: "danger", label: "Cancelled", icon: "x" },
  },
  warehouse: {
    ACTIVE: { tone: "ok", label: "Active", icon: "check" },
    PENDING: { tone: "warn", label: "Pending", icon: "clock" },
    INACTIVE: { tone: "warn", label: "Inactive", icon: "pause" },
    FAILED: { tone: "danger", label: "Failed", icon: "alert" },
  },
  ledger: {
    CREDIT_DELIVERY: { tone: "ok", label: "Delivery Credit", icon: "check" },
    DEBIT_RTO: { tone: "danger", label: "RTO Debit", icon: "alert" },
    PAYOUT: { tone: "info", label: "Bank Payout", icon: "send" },
  },
  user: {
    BUYER: { tone: "info", label: "B2B Buyer", icon: "dot" },
    SUPPLIER: { tone: "progress", label: "Supplier", icon: "dot" },
    ADMIN: { tone: "danger", label: "Admin", icon: "dot" },
    SUPER_ADMIN: { tone: "danger", label: "Super Admin", icon: "dot" },
    STAFF: { tone: "neutral", label: "Staff", icon: "dot" },
  },
  upi: {
    SUBMITTED: { tone: "warn", label: "UTR Submitted", icon: "clock" },
    UNDER_REVIEW: { tone: "info", label: "Under Review", icon: "refresh" },
    VERIFIED: { tone: "ok", label: "Verified", icon: "checkCheck" },
    REJECTED: { tone: "danger", label: "Rejected", icon: "x" },
  },
  refund: {
    NONE: { tone: "neutral", label: "No Refund", icon: "circle" },
    NOT_APPLICABLE: { tone: "neutral", label: "N/A", icon: "circle" },
    INITIATED: { tone: "info", label: "Refund Initiated", icon: "refresh", pulse: true },
    PROCESSED: { tone: "ok", label: "Refunded", icon: "checkCheck" },
    FAILED: { tone: "danger", label: "Refund Failed", icon: "alert" },
  },
  lead: {
    NEW: { tone: "info", label: "New Lead", icon: "dot" },
    CONTACTED: { tone: "progress", label: "Contacted", icon: "send" },
    INTERESTED: { tone: "info", label: "Interested", icon: "check" },
    NEGOTIATION: { tone: "warn", label: "Negotiation", icon: "refresh" },
    CONVERTED: { tone: "ok", label: "Converted", icon: "checkCheck" },
    LOST: { tone: "danger", label: "Lost", icon: "x" },
    DORMANT: { tone: "neutral", label: "Dormant", icon: "pause" },
  },
  pr: {
    DRAFT: { tone: "neutral", label: "Draft", icon: "circle" },
    SUBMITTED: { tone: "warn", label: "Submitted", icon: "clock" },
    APPROVED: { tone: "ok", label: "Approved", icon: "check" },
    REJECTED: { tone: "danger", label: "Rejected", icon: "x" },
    CONVERTED: { tone: "info", label: "Converted to PO", icon: "checkCheck" },
  },
  po: {
    DRAFT: { tone: "neutral", label: "Draft", icon: "circle" },
    SENT: { tone: "info", label: "Sent to Supplier", icon: "send" },
    ACCEPTED: { tone: "ok", label: "Accepted", icon: "check" },
    PARTIALLY_RECEIVED: { tone: "warn", label: "Part Received", icon: "package" },
    FULLY_RECEIVED: { tone: "ok", label: "Fully Received", icon: "checkCheck" },
    CLOSED: { tone: "neutral", label: "Closed", icon: "checkCheck" },
    CANCELLED: { tone: "danger", label: "Cancelled", icon: "x" },
    REJECTED: { tone: "danger", label: "Rejected", icon: "x" },
  },
};

export function getStatusMeta(domain: StatusDomain, status: string | null | undefined): StatusMeta {
  if (!status) return FALLBACK;
  return MAP[domain]?.[status] ?? { tone: "neutral", label: titleCase(status), icon: "circle" };
}

export const statusMeta = getStatusMeta;
