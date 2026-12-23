
import { useMemo, useState } from "react";
import { Check, Image as ImageIcon, Search } from "lucide-react";

import {
  Button,
  Modal,
  DataState,
} from "../common";

import useFetch from "../../hooks/useFetch.js";
import { listMedia } from "../../services/websiteService.js";
import { idOf, asItems } from "../../utils/data.js";

export default function MediaPicker({
  label = "Select Image",
  value = "",
  onChange,
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const { data, loading, error, reload } = useFetch(
    () => listMedia({ page: 1, limit: 100 }),
    [open],
    { enabled: open }
  );

  const items = useMemo(() => {
    const query = search.trim().toLowerCase();

    return asItems(data).filter((item) =>
      String(item.altText || "").toLowerCase().includes(query)
    );
  }, [data, search]);

  const selected = asItems(data).find(
    (item) => idOf(item) === String(value)
  );

  const chooseImage = (item) => {
    onChange(idOf(item));
    setOpen(false);
  };

  return (
    <>
      <div className="space-y-2">
        <p className="text-sm font-semibold text-heading">{label}</p>

        {selected?.url ? (
          <div className="flex items-center gap-3 rounded-lg border border-line bg-surface p-3">
            <img
              src={selected.url}
              alt={selected.altText || ""}
              className="h-16 w-20 rounded-md object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-heading">
                {selected.altText}
              </p>
              <p className="text-caption text-muted">Selected media</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => onChange("")}
            >
              Remove
            </Button>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-line bg-surface-alt p-4">
            <p className="mb-3 text-sm text-muted">
              No image selected.
            </p>
            <Button
              size="sm"
              variant="secondary"
              icon={ImageIcon}
              onClick={() => setOpen(true)}
            >
              Choose from Media Library
            </Button>
          </div>
        )}

        <Button
          size="sm"
          variant="secondary"
          icon={ImageIcon}
          onClick={() => setOpen(true)}
        >
          {value ? "Change Image" : "Media Picker"}
        </Button>
      </div>

      <Modal
        open={open}
        title="Media Picker"
        onClose={() => setOpen(false)}
        wide
      >
        <div className="space-y-4">
          <p className="m-0 text-sm text-body">
            Select an image from the media library.
          </p>

          <div className="relative">
            <Search
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              className="input pl-10"
              placeholder="Search by alt text..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <DataState
            loading={loading}
            error={error}
            onRetry={reload}
            empty={!items.length}
            emptyIcon={ImageIcon}
            emptyTitle="No images found"
            emptyText="Upload images in the Media Library first."
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {items.map((item) => {
                const itemId = idOf(item);
                const isSelected = String(value) === itemId;

                return (
                  <button
                    key={itemId}
                    type="button"
                    onClick={() => chooseImage(item)}
                    className={`relative overflow-hidden rounded-lg border-2 text-left ${
                      isSelected
                        ? "border-primary"
                        : "border-line"
                    }`}
                  >
                    <img
                      src={item.url}
                      alt={item.altText || ""}
                      className="aspect-square w-full object-cover"
                    />

                    <span className="block truncate px-2 py-2 text-xs font-semibold text-heading">
                      {item.altText}
                    </span>

                    {isSelected && (
                      <span className="absolute right-2 top-2 rounded-full bg-primary p-1 text-primary-fg">
                        <Check size={15} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </DataState>
        </div>
      </Modal>
    </>
  );
}
