import { Button, Notice, SkeletonRows } from "../ui";

// The three states every list has: loading, couldn't load, and loaded (maybe
// empty). `empty` is what to show when there is nothing in the list.
export default function Loaded({ from, rows = 3, rowClass = "h-[92px]", empty = null, isEmpty, children }) {
  if (from.data === null) {
    if (!from.error) return <SkeletonRows rows={rows} className={rowClass} />;
    return (
      <Notice tone="danger" icon="wifi-slash" title="Couldn't load this" action={<Button size="sm" variant="outline" icon="arrows-clockwise" onClick={from.reload}>Try again</Button>}>
        {from.error}
      </Notice>
    );
  }
  const nothing = isEmpty ? isEmpty(from.data) : Array.isArray(from.data) && from.data.length === 0;
  if (nothing && empty) return empty;
  return children(from.data);
}
