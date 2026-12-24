import { useId, useState } from "react";
import { Icon } from "./ui";

// A password box with a show/hide button, so people can check what they typed.
export default function PasswordInput({ id, className = "input", value, onChange, ...props }) {
  const [visible, setVisible] = useState(false);
  const autoId = useId();
  return (
    <div className="relative">
      <input id={id || autoId} type={visible ? "text" : "password"} value={value} onChange={onChange} className={`${className} !pr-14`} {...props} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute right-1 top-1/2 -translate-y-1/2 w-12 h-11 inline-flex items-center justify-center rounded-ctl text-navy-900/70 hover:text-navy-900"
      >
        <Icon name={visible ? "eye-slash" : "eye"} size={22} />
      </button>
    </div>
  );
}
