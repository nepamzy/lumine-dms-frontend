import Icon from "./ui/Icon";

// iPhones don't let a website open the install box itself, so show the taps.
export default function InstallSteps() {
  const steps = [
    { icon: "share-network", text: "Tap the Share button at the bottom of Safari." },
    { icon: "plus", text: "Scroll down and tap “Add to Home Screen”." },
    { icon: "check", text: "Tap “Add” in the top corner. Lumine is now on your phone." },
  ];
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((s, i) => (
        <li key={s.icon} className="flex items-center gap-3 text-[15px]">
          <span className="w-10 h-10 rounded-ctl bg-frost-100 text-navy-700 inline-flex items-center justify-center shrink-0">
            <Icon name={s.icon} size={20} />
          </span>
          <span>
            <span className="sr-only">Step {i + 1}. </span>
            {s.text}
          </span>
        </li>
      ))}
    </ol>
  );
}
