
import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Product } from "../data/products";
import { groupDetails } from "../lib/groupDetails";

export function ProductContents({ product }: { product: Product }) {
  const [contentsOpen, setContentsOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);

  const panelId = useId();
  const noteId = useId();

  // Use custom groups if available, otherwise group items automatically.
  const groups = product.detailGroups?.length
    ? product.detailGroups
    : groupDetails(product.details ?? []);

  const count = groups.reduce((n, g) => n + g.items.length, 0);
  const single = groups.length === 1;

  return (
    <div className="mb-7">

      {/* What is Inside */}
      {count > 0 && (
        <div className="border-b border-border">
          <button
            type="button"
            onClick={() => setContentsOpen((v) => !v)}
            aria-expanded={contentsOpen}
            aria-controls={panelId}
            className="flex w-full items-center justify-between py-4 text-left"
          >
            <span className="text-[15px] font-bold text-ink">
              What is Inside
              <span className="ml-2 text-xs text-muted">
                ({count})
              </span>
            </span>

            <ChevronDown
              size={17}
              strokeWidth={1.7}
              className={`shrink-0 text-ink transition-transform duration-300 ${
                contentsOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          <div
            id={panelId}
            aria-hidden={!contentsOpen}
            className={`grid transition-[grid-template-rows] duration-300 ease-out ${
              contentsOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
            }`}
          >
            <div className="overflow-hidden">
              <div className="space-y-5 pb-5 pt-1">

                {groups.map((g) => (
                  <div key={g.title}>
                    {!single && (
                      <h3 className="mb-2 text-sm font-semibold text-ink">
                        {g.title}
                      </h3>
                    )}

                    <ul className="list-disc space-y-2 pl-5 marker:text-accent">
                      {g.items.map((item, i) => (
                        <li
                          key={`${item}-${i}`}
                          className="text-sm leading-6 text-ink/80"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}

              </div>
            </div>
          </div>
        </div>
      )}

      {/* Important Note */}
      <div className="border-b border-border">
        <button
          type="button"
          onClick={() => setNoteOpen((v) => !v)}
          aria-expanded={noteOpen}
          aria-controls={noteId}
          className="flex w-full items-center justify-between py-4 text-left"
        >
          <span className="text-[15px] font-bold text-ink">
            Important Note
          </span>

          <ChevronDown
            size={17}
            strokeWidth={1.7}
            className={`shrink-0 text-ink transition-transform duration-300 ${
              noteOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        <div
          id={noteId}
          aria-hidden={!noteOpen}
          className={`grid transition-[grid-template-rows] duration-300 ease-out ${
            noteOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <div className="overflow-hidden">
            <ul className="list-disc space-y-2 pb-5 pl-5 marker:text-accent">
              <li className="text-sm leading-6 text-ink/80">
                Every gift has its own little details. Colours and designs may vary slightly.
              </li>

              <li className="text-sm leading-6 text-ink/80">
                Want to make a little change? You can customize according to your needs.
              </li>
            </ul>
          </div>
        </div>
      </div>

    </div>
  );
}
