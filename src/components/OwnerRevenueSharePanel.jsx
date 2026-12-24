import { useEffect, useState } from "react";
import { getRevenueShare, listRevenueShareBanks, resolveRevenueShareAccount, saveRevenueShareAccount } from "../api/ownerShare";
import { apiErrorMessage } from "../utils/apiError";
import Money from "./Money";
import { Badge, Button, Field, Notice, ProgressBar, Skeleton, useToast } from "./ui";

// Only for the owner (users.is_owner), on the Account page. They check an
// account with Paystack, save it for their share, and watch it fill up to the
// lifetime cap, where the share switches itself off.
export default function OwnerRevenueSharePanel() {
  const toast = useToast();
  const [status, setStatus] = useState(null);
  const [banks, setBanks] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [resolved, setResolved] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([getRevenueShare(), listRevenueShareBanks().catch(() => [])])
      .then(([s, b]) => {
        setStatus(s);
        setBanks(b);
      })
      .catch((err) => setLoadError(apiErrorMessage(err, "Couldn't load your revenue share.")));
  }, []);

  const run = async (work) => {
    setError(null);
    setBusy(true);
    try {
      await work();
    } catch (err) {
      setError(apiErrorMessage(err, "That didn't work. Please try again."));
    } finally {
      setBusy(false);
    }
  };
  const check = (e) => {
    e.preventDefault();
    run(async () => setResolved(await resolveRevenueShareAccount(bankCode, accountNumber)));
  };
  const save = () =>
    run(async () => {
      setStatus(await saveRevenueShareAccount(bankCode, accountNumber));
      setResolved(null);
      setBankCode("");
      setAccountNumber("");
      toast("Account saved. Your share is on.");
    });

  if (loadError) return <Notice tone="danger">{loadError}</Notice>;
  if (!status) return <Skeleton className="h-64 !rounded-card" />;

  const percent = status.capAmount > 0 ? Math.min(100, (status.collectedAmount / status.capAmount) * 100) : 0;
  const finished = status.status === "disabled";

  return (
    <section className="panel p-5 sm:p-7">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl">Your revenue share</h2>
        {finished ? <Badge tone="danger">Off, limit reached</Badge> : status.status === "active" ? <Badge tone="success" icon="check">On</Badge> : <Badge tone="gold">Not set up</Badge>}
      </div>
      <p className="mt-2 text-navy-900/80">
        {status.sharePercent}% of eligible online payments goes to your account until <Money value={status.capAmount} /> has been paid out. Then it switches off by itself.
      </p>

      <ProgressBar percent={percent} tone="bg-gold-500" className="mt-5 !h-4" label="Share received so far" />
      <div className="mt-2 flex flex-wrap justify-between gap-x-6 text-[15px]">
        <span><strong><Money value={status.collectedAmount} /></strong> received</span>
        <span><strong><Money value={status.remainingAmount} /></strong> to go</span>
      </div>

      {status.accountName && (
        <div className="mt-5 rounded-ctl bg-frost-100 px-4 py-3 text-[15px]">
          <p className="font-bold">{status.accountName}</p>
          <p className="tnum">{banks.find((b) => b.code === status.settlementBank)?.name || status.settlementBank}, {status.accountNumber}</p>
          <p className="text-sm text-navy-900/70 mt-1">Paystack subaccount {status.subaccountCode}</p>
        </div>
      )}

      {!finished && (
        <form onSubmit={check} className="mt-6 pt-5 border-t border-frost-200">
          <h3 className="text-lg">{status.subaccountCode ? "Use a different account" : "Set up your account"}</h3>
          <div className="mt-4 grid sm:grid-cols-2 gap-x-4 gap-y-5">
            <Field label="Bank">
              {(p) => (
                <select {...p} required value={bankCode} onChange={(e) => { setBankCode(e.target.value); setResolved(null); }} className="input">
                  <option value="">Choose</option>
                  {banks.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
                </select>
              )}
            </Field>
            <Field label="Account number">
              {(p) => <input {...p} required inputMode="numeric" placeholder="10 digits" value={accountNumber} onChange={(e) => { setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10)); setResolved(null); }} className="input tnum" />}
            </Field>
          </div>
          {error && <Notice tone="danger" className="mt-5">{error}</Notice>}
          {resolved ? (
            <Notice tone="gold" className="mt-5" title={resolved.accountName} action={<Button size="sm" loading={busy} onClick={save}>Yes, save this account</Button>}>
              Paystack found this name for that number. Is it yours?
            </Notice>
          ) : (
            <Button type="submit" variant="outline" className="mt-5" loading={busy} disabled={!bankCode || accountNumber.length !== 10}>Check with Paystack</Button>
          )}
        </form>
      )}
    </section>
  );
}
