import { useEffect, useRef, useState } from "react";
import { Icon, Modal } from "../ui";

function Count({ item, on }) {
  if (!item.count) return null;
  const cls = item.alert ? "bg-status-danger text-white" : on ? "bg-white/20 text-white" : "bg-frost-200 text-navy-900";
  return <span className={`min-w-[24px] h-6 px-1.5 rounded-full text-[13px] font-bold tnum inline-flex items-center justify-center ${cls}`}>{item.count}</span>;
}

// The frame around every dashboard. Big screens get the sections down the left.
// Phones get them as a row you can swipe, plus a button that lists them all,
// and the greeting only shows on the first section so the others start with
// what they're for.
//   groups: [{ label?, items: [{ key, label, icon, count?, alert?, hidden? }] }]
export default function DashShell({ title, intro, actions, groups, tab, onTab, children }) {
  const [listOpen, setListOpen] = useState(false);
  const row = useRef(null);
  const items = groups.flatMap((g) => g.items).filter((i) => !i.hidden);
  const many = items.length > 4;
  const inner = many && tab !== items[0].key;

  const go = (key) => {
    setListOpen(false);
    onTab(key);
    // A new section starts at its top, not wherever the last one was scrolled to.
    if (window.scrollY > 260) window.scrollTo({ top: 0 });
  };

  // Counts arrive after the page does and push the chips along.
  const counted = items.map((i) => i.count || 0).join();
  useEffect(() => {
    const strip = row.current;
    const chip = strip?.querySelector('[aria-current="page"]');
    if (chip) strip.scrollTo({ left: chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2, behavior: "smooth" });
  }, [tab, counted]);

  const chip = (i) => {
    const on = i.key === tab;
    return (
      <button key={i.key} type="button" onClick={() => go(i.key)} aria-current={on ? "page" : undefined}
        className={`shrink-0 inline-flex items-center gap-2 rounded-full px-4 min-h-[44px] text-[15px] font-semibold border transition-colors ${
          on ? "bg-navy-900 border-navy-900 text-white" : "bg-white border-frost-300 text-navy-900 hover:border-navy-700"
        }`}>
        {i.label}
        <Count item={i} on={on} />
      </button>
    );
  };

  return (
    <div className={`max-w-page mx-auto px-4 sm:px-6 lg:pt-9 pb-14 ${inner ? "" : "pt-6"}`}>
      <header className={`flex flex-wrap items-end justify-between gap-x-6 gap-y-4 ${inner ? "max-lg:sr-only" : ""}`}>
        <div className="min-w-0">
          <h1 className="text-[1.9rem] sm:text-4xl leading-[1.05]">{title}</h1>
          {intro && <p className="text-[15px] sm:text-base text-navy-900/75 mt-1.5">{intro}</p>}
        </div>
        {actions && <div className={`flex flex-wrap gap-2.5 ${inner ? "max-lg:hidden" : ""}`}>{actions}</div>}
      </header>

      <div className={many ? "lg:grid lg:grid-cols-[228px_minmax(0,1fr)] lg:gap-9 lg:mt-8 items-start" : ""}>
        <nav aria-label="Sections" className={many ? "lg:sticky lg:top-24" : ""}>
          <div className={`sticky z-20 -mx-4 sm:-mx-6 mb-5 ${inner ? "" : "mt-5"} flex items-center border-b border-frost-200 bg-frost-50 ${many ? "lg:hidden" : "lg:mx-0"}`}>
            {many && (
              <button type="button" onClick={() => setListOpen(true)} className="shrink-0 ml-4 sm:ml-6 w-11 h-11 rounded-full bg-gold-500 inline-flex items-center justify-center" aria-label="Show every section" aria-haspopup="dialog">
                <Icon name="squares-four" size={22} />
              </button>
            )}
            <div ref={row} className={`scroll-x flex gap-2 py-3 pr-4 sm:pr-6 ${many ? "scroll-fade pl-3" : "pl-4 sm:pl-6 lg:pl-0"}`}>{items.map(chip)}</div>
          </div>

          {many && (
            <div className="hidden lg:flex flex-col gap-5">
              {groups.map((g, n) => {
                const list = g.items.filter((i) => !i.hidden);
                if (!list.length) return null;
                return (
                  <div key={g.label || n}>
                    {g.label && <p className="px-3 mb-1 text-sm font-semibold text-navy-900/70">{g.label}</p>}
                    <ul>
                      {list.map((i) => {
                        const on = i.key === tab;
                        return (
                          <li key={i.key}>
                            <button type="button" onClick={() => go(i.key)} aria-current={on ? "page" : undefined}
                              className={`w-full flex items-center gap-3 rounded-ctl px-3 min-h-[44px] text-left text-base transition-colors ${on ? "bg-navy-900 text-white font-bold" : "font-semibold text-navy-900/85 hover:bg-frost-200/60"}`}>
                              <Icon name={i.icon} size={21} className={on ? "text-gold-500" : "text-navy-700"} />
                              <span className="flex-1">{i.label}</span>
                              <Count item={i} on={on} />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </nav>

        <div className={`min-w-0 ${many ? "" : "lg:mt-7"}`}>{children}</div>
      </div>

      {listOpen && (
        <Modal title="Go to" onClose={() => setListOpen(false)}>
          <div className="flex flex-col gap-5">
            {groups.map((g, n) => {
              const list = g.items.filter((i) => !i.hidden);
              if (!list.length) return null;
              return (
                <div key={g.label || n}>
                  {g.label && <p className="mb-2 text-[15px] font-semibold text-navy-900/70">{g.label}</p>}
                  <ul className="grid grid-cols-2 gap-2">
                    {list.map((i) => {
                      const on = i.key === tab;
                      return (
                        <li key={i.key}>
                          <button type="button" onClick={() => go(i.key)} aria-current={on ? "page" : undefined}
                            className={`relative w-full h-full min-h-[64px] rounded-ctl border px-3 py-2.5 flex items-center gap-2.5 text-left text-[15px] leading-tight font-semibold ${on ? "bg-navy-900 text-white border-navy-900" : "border-frost-300"}`}>
                            <Icon name={i.icon} size={22} className={on ? "text-gold-500" : "text-navy-700"} />
                            <span className="flex-1 min-w-0">{i.label}</span>
                            <Count item={i} on={on} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </Modal>
      )}
    </div>
  );
}
