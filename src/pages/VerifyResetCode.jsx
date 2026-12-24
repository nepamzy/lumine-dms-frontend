import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { forgotPassword, verifyResetOtp } from "../api/auth";
import { apiErrorMessage } from "../utils/apiError";
import AuthShell from "../components/AuthShell";
import OtpInput from "../components/OtpInput";
import Seo from "../components/Seo";
import { Button, Notice, useToast } from "../components/ui";

const WAIT_SECONDS = 120;
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function VerifyResetCode() {
  const navigate = useNavigate();
  const toast = useToast();
  const email = useLocation().state?.email;
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState(null);
  const [resetKey, setResetKey] = useState(0);
  const [resending, setResending] = useState(false);
  // A code went out just before this page opened, so the wait starts now.
  const [left, setLeft] = useState(WAIT_SECONDS);

  useEffect(() => {
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  if (!email) return <Navigate to="/forgot-password" replace />;

  const check = async (code) => {
    setError(null);
    setStatus("verifying");
    try {
      const resetToken = await verifyResetOtp(email, code);
      setStatus("success");
      setTimeout(() => navigate("/reset-password", { state: { resetToken }, replace: true }), 900);
    } catch (err) {
      setStatus("error");
      setError(apiErrorMessage(err, "That code isn't right. Try again."));
      setTimeout(() => {
        setStatus("idle");
        setResetKey((k) => k + 1);
      }, 900);
    }
  };

  const resend = async () => {
    setResending(true);
    setError(null);
    try {
      await forgotPassword(email);
      setResetKey((k) => k + 1);
      setLeft(WAIT_SECONDS);
      toast("New code sent");
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't send another code. Try again in a minute."));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell title="Enter your code">
      <Seo title="Verify Code" description="Enter the reset code sent to you." path="/verify-reset-code" />
      <p className="mt-3 mb-7 text-navy-900/80 break-words">
        If <strong>{email}</strong> has an account, a 6-digit code is on its way to the email and phone on it. It works for 10 minutes.
      </p>
      <OtpInput status={status} onComplete={check} resetKey={resetKey} />
      <p role="status" className="sr-only">{status === "verifying" ? "Checking the code" : status === "success" ? "Code accepted" : ""}</p>
      {error && <Notice tone="danger" className="mt-5">{error}</Notice>}
      <Button variant="outline" full className="mt-6" loading={resending} disabled={left > 0 || status === "verifying" || status === "success"} onClick={resend}>
        {left > 0 ? <>Send another code in <span className="tnum">{clock(left)}</span></> : "Send another code"}
      </Button>
      <p className="mt-5 text-[15px] text-navy-900/75">Nothing there? Look in your spam folder, or call <a href="tel:+2347031102978" className="link whitespace-nowrap">+234 703 110 2978</a>.</p>
    </AuthShell>
  );
}
