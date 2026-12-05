import { useEffect, useState } from "react";
import {
  getRevenueShare,
  listRevenueShareBanks,
  resolveRevenueShareAccount,
  saveRevenueShareAccount,
} from "../api/ownerShare";

const naira = (n) => `₦${Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Owner-only (users.is_owner) — shown on the Profile page. Verify an account
// with Paystack, save it as the revenue-share subaccount, and watch progress
// toward the lifetime cap, after which the share switches off automatically.
export default function OwnerRevenueSharePanel() {
  const [status, setStatus] = useState(null);
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [resolved, setResolved] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    Promise.all([getRevenueShare(), listRevenueShareBanks().catch(() => [])])
      .then(([s, b]) => { setStatus(s); setBanks(b); })
      .catch((err) => setLoadError(err.response?.data?.message || "Couldn't load revenue share settings."))
      .finally(() => setLoading(false));
  }, []);

  const verify = async (e) => {
    e.preventDefault();
    setError(null); setSuccess(null); setResolved(null); setVerifying(true);
    try {
      setResolved(await resolveRevenueShareAccount(bankCode, accountNumber));
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't verify that account.");
    } finally {
      setVerifying(false);
    }
  };

  const save = async () => {
    setError(null); setSaving(true);
    try {
      setStatus(await saveRevenueShareAccount(bankCode, accountNumber));
      setResolved(null);
      setSuccess("Account saved. Your share is now active.");
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't save this account.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-sm text-navy-900/70 mb-10">Loading revenue share…</p>;
  if (loadError) return <p className="text-status-danger text-sm mb-10">{loadError}</p>;

  const pct = status.capAmount > 0 ? Math.min(100, (status.collectedAmount / status.capAmount) * 100) : 0;
  const disabled = status.status === "disabled";
  const badge = disabled
    ? { text: "Disabled — cap reached", cls: "bg-red-500/10 text-status-danger" }
    : status.status === "active"
    ? { text: "Active", cls: "bg-green-500/10 text-green-700" }
    : { text: "Not set up", cls: "bg-gold-500/15 text-gold-700" };

  return (
    <section className="mb-10 border-t border-navy-900/10 pt-8">
      <h2 className="font-display font-bold text-navy-900 mb-1">Revenue share</h2>
      <p className="text-sm text-navy-900/70 mb-4">
        {status.sharePercent}% of eligible online payments goes to the account below, until{" "}
        {naira(status.capAmount)} has been paid out. Then it switches off automatically.
      </p>

      <div className="bg-white rounded-card shadow-card p-5 mb-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold text-navy-900">Progress to cap</span>
          <span className={`text-xs font-bold px-2 py-1 rounded ${badge.cls}`}>{badge.text}</span>
        </div>
        <div className="h-3 rounded-full bg-navy-900/10 overflow-hidden">
          <div className="h-full bg-gold-500" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex justify-between text-xs text-navy-900/70 mt-2">
          <span>{naira(status.collectedAmount)} received</span>
          <span>{naira(status.remainingAmount)} remaining</span>
        </div>
        {status.accountName && (
          <div className="mt-4 text-sm bg-navy-900/5 rounded-md px-4 py-3">
            <p className="font-semibold">{status.accountName}</p>
            <p>
              {banks.find((b) => b.code === status.settlementBank)?.name || status.settlementBank} · {status.accountNumber}
            </p>
            <p className="text-xs text-navy-900/50 mt-1">Subaccount {status.subaccountCode}</p>
          </div>
        )}
      </div>

      {!disabled && (
        <form onSubmit={verify} className="bg-white rounded-card shadow-card p-5 flex flex-col gap-3">
          <h3 className="font-display font-bold text-navy-900">
            {status.subaccountCode ? "Change account" : "Set up your account"}
          </h3>
          <select
            required
            value={bankCode}
            onChange={(e) => { setBankCode(e.target.value); setResolved(null); setSuccess(null); }}
            className="input"
          >
            <option value="">Select bank</option>
            {banks.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
          </select>
          <input
            required
            inputMode="numeric"
            maxLength={10}
            placeholder="10-digit account number"
            value={accountNumber}
            onChange={(e) => { setAccountNumber(e.target.value.replace(/\D/g, "")); setResolved(null); setSuccess(null); }}
            className="input"
          />
          {error && <p className="text-status-danger text-sm">{error}</p>}
          {success && <p className="text-green-700 text-sm">{success}</p>}
          {resolved ? (
            <>
              <div className="bg-gold-500/15 text-gold-700 rounded-md px-4 py-3 text-sm">
                <p className="font-semibold">{resolved.accountName}</p>
                <p className="text-xs">Paystack verified this account. Confirm it's yours to save.</p>
              </div>
              <button
                type="button"
                onClick={save}
                disabled={saving}
                className="bg-gold-500 text-navy-900 font-bold py-3 rounded-md hover:bg-gold-700 transition-colors disabled:opacity-50"
              >
                {saving ? "Saving…" : "Confirm & Save"}
              </button>
            </>
          ) : (
            <button
              type="submit"
              disabled={verifying || !bankCode || accountNumber.length !== 10}
              className="bg-white border border-gold-500 text-gold-700 font-bold py-3 rounded-md hover:bg-gold-500/10 transition-colors disabled:opacity-50"
            >
              {verifying ? "Verifying…" : "Verify with Paystack"}
            </button>
          )}
        </form>
      )}
    </section>
  );
}
