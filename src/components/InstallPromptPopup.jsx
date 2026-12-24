import { useEffect, useState } from "react";
import { useInstallPrompt } from "../utils/installPrompt";
import { usePopupTurn } from "../hooks/usePopupTurn";
import { Button, Modal } from "./ui";
import { Roundel } from "./ui/Brand";
import InstallSteps from "./InstallSteps";

const STORAGE_KEY = "lumine_install_prompt";
const COOKIE_KEY = "lumine_cookie_consent";
const LOOK_AROUND_MS = 30 * 1000;

const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

// Offers to put Lumine on the home screen: asked once, after the cookie
// question, and only when someone has looked around for half a minute.
export default function InstallPromptPopup() {
  const [choice, setChoice] = useState(() => read(STORAGE_KEY));
  const [ready, setReady] = useState(false);
  const [cookiesDone, setCookiesDone] = useState(() => Boolean(read(COOKIE_KEY)));
  const [steps, setSteps] = useState(false);
  const { canInstall, isIOS, promptInstall } = useInstallPrompt();

  useEffect(() => {
    const t = setTimeout(() => setReady(true), LOOK_AROUND_MS);
    const done = () => setCookiesDone(true);
    window.addEventListener("lumine:cookie-consent-decided", done);
    return () => {
      clearTimeout(t);
      window.removeEventListener("lumine:cookie-consent-decided", done);
    };
  }, []);

  const show = usePopupTurn("install", 4, !choice && canInstall && ready && cookiesDone);
  if (!show) return null;

  const decide = (value) => {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // can't be remembered, so it may ask again next visit
    }
    setChoice(value);
  };
  const install = async () => {
    if (isIOS) {
      setSteps(true);
      return;
    }
    await promptInstall();
    decide("granted");
  };

  return (
    <Modal
      size="sm"
      title={steps ? "Three taps and it's done" : "Put Lumine on your phone"}
      onClose={() => decide("denied")}
      footer={
        steps ? (
          <Button full onClick={() => decide("granted")}>Got it</Button>
        ) : (
          <div className="flex gap-2.5">
            <Button variant="outline" className="flex-1" onClick={() => decide("denied")}>No thanks</Button>
            <Button className="flex-1" icon="download-simple" onClick={install}>{isIOS ? "Show me how" : "Install"}</Button>
          </div>
        )
      }
    >
      {steps ? (
        <InstallSteps />
      ) : (
        <div className="flex items-center gap-4">
          <Roundel size={64} />
          <p className="text-[15px] text-navy-900/80">Open it from your home screen like any other app. There's nothing to get from an app store.</p>
        </div>
      )}
    </Modal>
  );
}
