import { useEffect, useRef, useState } from "react";
import { placeKey, rememberRows, rowsShown } from "../../utils/placeMemory";
import { Button } from "../ui";

// Shows a long list a part at a time, so a phone doesn't have to draw hundreds
// of rows at once. `resetOn` starts it again from the top when a filter changes.
export function useMore(list, step = 25, resetOn = "") {
  const key = useRef(placeKey());
  const [shown, setShown] = useState(() => rowsShown(key.current) || step);
  const last = useRef(resetOn);

  useEffect(() => {
    if (last.current === resetOn) return;
    last.current = resetOn;
    key.current = placeKey();
    setShown(step);
  }, [resetOn, step]);

  const showMore = () => {
    const n = shown + step;
    rememberRows(key.current, n);
    setShown(n);
  };

  return {
    visible: list.slice(0, shown),
    more: list.length > shown ? (
      <div className="flex justify-center py-4">
        <Button variant="outline" onClick={showMore}>Show {Math.min(step, list.length - shown)} more of {list.length}</Button>
      </div>
    ) : null,
  };
}
