import { useState } from "react";
import { submitTransfer } from "../api/orders";

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers / non-secure contexts: fall back to a hidden textarea.
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(String(value))) {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }
      }}
      className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded border border-navy-900/20 text-navy-800 hover:bg-navy-900/5"
    >
      {copied ? "Copied ✓" : "Copy"}
    </button>
  );
}

function Row({ label, value, copyValue, emphasis }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-navy-900/5 last:border-0">
      <div className="min-w-0">
        <p className="text-[11px] text-navy-900/60">{label}</p>
        <p className={`font-bold break-words ${emphasis ? "text-red-600 text-lg tracking-wide" : "text-navy-900"}`}>{value}</p>
      </div>
      <CopyButton value={copyValue ?? value} />
    </div>
  );
}

// Shown when a buyer taps Pay while manual bank-transfer mode is on: the
// company account, the buyer's own name/role, and the unique reference they
// must put in the transfer so the admin can match it. After transferring,
// the buyer comes back to this same spot and presses "I've paid".
export default function TransferDetails({ bank, transfer, onSubmitted, onChangeAmount }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const submitted = !!transfer.submittedAt;

  const handlePaid = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await submitTransfer(transfer.paymentId);
      await onSubmitted?.();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't send your payment notice. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-3 border-t border-navy-900/10">
      <p className="text-sm font-semibold text-navy-900 mb-1">Pay by bank transfer</p>
      <p className="text-xs text-navy-900/70 mb-2">
        Transfer exactly <b>₦{Number(transfer.amount).toLocaleString()}</b> to the account below.
      </p>

      <div className="rounded-md border border-navy-900/10 px-3">
        <Row label="Account number" value={bank.accountNumber} />
        <Row label="Account name" value={bank.accountName} />
        <Row label="Bank" value={bank.bankName} />
        <Row label="Amount" value={`₦${Number(transfer.amount).toLocaleString()}`} copyValue={String(transfer.amount)} />
        <Row label="Name" value={transfer.name} />
        <Row label="Role" value={transfer.role} />
        <Row label="Reference" value={transfer.reference} emphasis />
      </div>

      <p className="text-xs font-semibold text-red-600 mt-3">
        The reference <b>{transfer.reference}</b> must be written in the transfer description/narration before you
        make the transfer. It helps us confirm your payment.
      </p>

      {submitted ? (
        <div className="mt-3 bg-gold-500/15 text-gold-700 rounded-md px-4 py-3 text-sm font-semibold">
          Thank you — your payment will be reviewed and checked by the admin. You'll be notified once it's confirmed.
        </div>
      ) : (
        <>
          {error && <p className="text-status-danger text-xs mt-2">{error}</p>}
          <button
            type="button"
            onClick={handlePaid}
            disabled={submitting}
            className="w-full mt-3 bg-gold-500 text-navy-900 font-bold text-sm py-2.5 rounded-md hover:bg-gold-700 transition-colors disabled:opacity-50"
          >
            {submitting ? "Sending…" : "I've paid"}
          </button>
          <p className="text-[11px] text-navy-900/50 text-center mt-2">
            Press this only after you've made the transfer.{" "}
            <button type="button" onClick={onChangeAmount} className="underline">
              Change amount
            </button>
          </p>
        </>
      )}
    </div>
  );
}
