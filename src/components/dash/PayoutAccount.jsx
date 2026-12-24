import { useEffect, useState } from "react";
import { confirmPayoutAccount, getPayoutAccountStatus, listPayoutBanks, resolveBankAccount } from "../../api/distributor";
import useLoad from "../../hooks/useLoad";
import { apiErrorMessage } from "../../utils/apiError";
import { Button, Field, Icon, Notice, SectionTitle, useToast } from "../ui";
import Loaded from "./Loaded";

// Where payments from a distributor's customers and sales reps are sent. The
// name on the account is looked up first and has to be confirmed, and changing
// the bank or number starts that check again, so nobody saves a wrong account.
export default function PayoutAccount({ onChanged }) {
  const status = useLoad(getPayoutAccountStatus);
  return (
    <section className="max-w-2xl">
      <SectionTitle title="Payout account">
        Payments from customers and sales reps under you go straight to this bank account. Lumine never holds them.
      </SectionTitle>
      <Loaded from={status} rows={1} rowClass="h-72">
        {(s) => <AccountForm status={s} onSaved={() => { status.reload(); onChanged?.(); }} />}
      </Loaded>
    </section>
  );
}

function AccountForm({ status, onSaved }) {
  const toast = useToast();
  const [banks, setBanks] = useState(null);
  const [bankError, setBankError] = useState(null);
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [found, setFound] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const loadBanks = () => {
    setBankError(null);
    listPayoutBanks().then(setBanks).catch((err) => setBankError(apiErrorMessage(err, "Couldn't load the list of banks.")));
  };
  useEffect(loadBanks, []);

  const change = (setter) => (value) => {
    setter(value);
    setFound(null);
    setError(null);
  };
  const run = async (work, fallback) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (err) {
      setError(apiErrorMessage(err, fallback));
    }
    setBusy(false);
  };
  const check = (e) => {
    e.preventDefault();
    run(async () => setFound(await resolveBankAccount(bankCode, accountNumber)), "Couldn't check that account. Look at the bank and number, then try again.");
  };
  const save = () =>
    run(async () => {
      await confirmPayoutAccount(bankCode, accountNumber);
      setFound(null);
      setBankCode("");
      setAccountNumber("");
      toast("Payout account saved");
      onSaved();
    }, "Couldn't save this account. Please try again.");

  const bankName = (code) => banks?.find((b) => b.code === code)?.name || (banks ? code : "");

  return (
    <>
      {status.configured ? (
        <div className="panel p-5 flex gap-4 items-start mb-5">
          <Icon name="check-circle-fill" size={28} className="text-status-success" />
          <div>
            <p className="font-bold text-lg leading-snug">{status.accountName}</p>
            <p className="text-navy-900/80 tnum">{[bankName(status.settlementBank), status.accountNumber].filter(Boolean).join(", ")}</p>
          </div>
        </div>
      ) : (
        <Notice tone="warning" className="mb-5" title="No account yet">Your customers and sales reps can't pay online until you add one.</Notice>
      )}
      <form onSubmit={check} className="panel p-5 sm:p-6">
        <h3 className="text-lg">{status.configured ? "Use a different account" : "Add your bank account"}</h3>
        {bankError ? (
          <Notice tone="danger" className="mt-4" action={<Button size="sm" variant="outline" onClick={loadBanks}>Try again</Button>}>{bankError}</Notice>
        ) : (
          <div className="mt-4 grid sm:grid-cols-2 gap-x-4 gap-y-5">
            <Field label="Bank">
              {(p) => (
                <select {...p} required value={bankCode} disabled={!banks} onChange={(e) => change(setBankCode)(e.target.value)} className="input">
                  <option value="">{banks ? "Choose" : "Loading banks…"}</option>
                  {(banks || []).map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
                </select>
              )}
            </Field>
            <Field label="Account number">
              {(p) => <input {...p} required inputMode="numeric" placeholder="10 digits" value={accountNumber} onChange={(e) => change(setAccountNumber)(e.target.value.replace(/\D/g, "").slice(0, 10))} className="input tnum" />}
            </Field>
          </div>
        )}
        {error && <Notice tone="danger" className="mt-5">{error}</Notice>}
        {found ? (
          <Notice tone="gold" className="mt-5" title={found.accountName} action={<Button size="sm" loading={busy} onClick={save} className="!min-h-[44px]">Yes, save this account</Button>}>
            This is the name on that account. Is it yours?
          </Notice>
        ) : (
          <Button type="submit" variant="outline" className="mt-5" loading={busy} disabled={!bankCode || accountNumber.length !== 10}>Check the name</Button>
        )}
      </form>
    </>
  );
}
