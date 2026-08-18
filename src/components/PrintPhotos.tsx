import { X } from "lucide-react";

export function PrintPhotos({
  photos,
  onRemove,
  size = "md",
}: {
  photos: string[];
  onRemove?: (index: number) => void;
  size?: "sm" | "md";
}) {
  if (photos.length === 0) return null;

  const box = size === "sm" ? "h-12 w-12" : "h-16 w-16";

  return (
    <div className="flex flex-wrap gap-2">
      {photos.map((src, index) => (
        <div key={`${index}-${src.slice(-12)}`} className={`relative ${box} shrink-0`}>
          <img
            src={src}
            alt={`Print photo ${index + 1}`}
            className="h-full w-full rounded-lg object-cover"
          />
          <span className="absolute -top-1 -left-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-white">
            {index + 1}
          </span>
          {onRemove && (
            <button
              type="button"
              onClick={() => onRemove(index)}
              className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-white"
              aria-label={`Remove photo ${index + 1}`}
            >
              <X size={10} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
