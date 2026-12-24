import Button from "./ui/Button";
import { Logo } from "./ui/Brand";

// Shown instead of a blank white page if something in the app breaks.
export default function CrashScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center text-center px-6">
      <Logo size={56} />
      <h1 className="text-3xl mt-8">This page stopped working</h1>
      <p className="mt-3 max-w-sm text-navy-900/80">
        Nothing you ordered or paid is lost. Reload the page, and if it happens again call us on{" "}
        <a className="link tnum" href="tel:+2347031102978">+234 703 110 2978</a>.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button onClick={() => window.location.reload()} icon="arrows-clockwise">Reload the page</Button>
        <Button href="/" variant="outline">Go to the home page</Button>
      </div>
    </div>
  );
}
