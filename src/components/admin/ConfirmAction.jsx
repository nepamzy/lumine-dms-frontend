import useAction from "../../hooks/useAction";
import { ConfirmModal } from "../ui";

// "Are you sure?" that also does the thing: stays open and says why if it
// failed, closes itself when it worked.
export default function ConfirmAction({ onConfirm, onClose, ...rest }) {
  const { busy, error, run } = useAction();
  const go = async () => {
    if (await run(onConfirm)) onClose();
  };
  return <ConfirmModal {...rest} busy={busy} error={error} onConfirm={go} onClose={onClose} />;
}
