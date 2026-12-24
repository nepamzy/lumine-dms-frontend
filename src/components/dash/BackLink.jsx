import { useLocation, useNavigate } from "react-router-dom";
import { Icon } from "../ui";

// Goes back to the list somebody came from, in the same place. Links that open
// a person pass state {inside: true}; opened any other way, `to` is used.
export default function BackLink({ to, children }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  return (
    <button type="button" onClick={() => (state?.inside ? navigate(-1) : navigate(to, { replace: true }))} className="inline-flex items-center gap-1.5 font-bold text-[15px] text-navy-700 min-h-[44px] -ml-1 pr-2">
      <Icon name="caret-left" size={18} />
      {children}
    </button>
  );
}
