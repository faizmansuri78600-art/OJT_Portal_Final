
import { useMemo, useRef, useState } from "react";
import {
  Image as ImageIcon,
  UploadCloud,
  Eye,
  Trash2,
  Search,
  Grid2X2,
  List,
  Layers3,
  X,
} from "lucide-react";

import {
  Button,
  Card,
  PageHeader,
  Input,
  Modal,
  ConfirmDialog,
  DataState,
  Pagination,
} from "../../../components/common";

import useFetch from "../../../hooks/useFetch.js";
import usePagination from "../../../hooks/usePagination.js";

import {
  listMedia,
  uploadMedia,
  deleteMedia,
} from "../../../services/websiteService.js";

import { idOf, asItems } from "../../../utils/data.js";
import { getErrorMessage } from "../../../services/api.js";
import { useToast } from "../../../components/common/Toast.jsx";

const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Returns "" when the file is acceptable, else the message to show.
export function checkFile(file) {
  if (!file) return "Select an image first.";
  if (!/\.(jpe?g|png|webp)$/i.test(file.name) || (file.type && !ALLOWED_TYPES.includes(file.type))) return "Only JPG, PNG and WebP images are supported.";
  if (file.size > MAX_FILE_SIZE) return "Image size must not exceed 2 MB.";
  return "";
}

function formatFileSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileType(mimeType = "") {
  if (mimeType === "image/jpeg") return "JPG";
  if (mimeType === "image/png") return "PNG";
  if (mimeType === "image/webp") return "WebP";
  return mimeType.split("/")[1]?.toUpperCase() || "IMAGE";
}

export default function MediaLibrary() {
  const toast = useToast();
  const fileInputRef = useRef(null);

  const pagination = usePagination(8);

  const [search, setSearch] = useState("");
  const [view, setView] = useState("grid");

  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [altText, setAltText] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);

  const {
    data,
    loading,
    error,
    reload,
  } = useFetch(() => listMedia(), []); // the API returns the whole list, paging is done here

  const mediaItems = useMemo(() => {
    const items = asItems(data);
    const query = search.trim().toLowerCase();

    if (!query) return items;

    return items.filter((item) =>
      String(item.altText || "").toLowerCase().includes(query)
    );
  }, [data, search]);

  const total = mediaItems.length;
  const limit = pagination.limit;
  const page = Math.min(pagination.page, Math.max(1, Math.ceil(total / limit)));
  const pageItems = mediaItems.slice((page - 1) * limit, page * limit);

  const openUpload = () => {
    setSelectedFile(null);
    setAltText("");
    setUploadError("");
    setUploadOpen(true);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const problem = checkFile(file);
    if (problem) {
      setUploadError(problem);
      setSelectedFile(null);
      return;
    }

    setUploadError("");
    setSelectedFile(file);

    if (!altText.trim()) {
      setAltText(file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " "));
    }
  };

  const handleUpload = async (event) => {
    event.preventDefault();

    if (!selectedFile) {
      setUploadError("Please select an image.");
      return;
    }

    if (!altText.trim()) {
      setUploadError("Alt text is required.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("altText", altText.trim());

    setUploading(true);
    setUploadError("");

    try {
      await uploadMedia(formData);

      toast.success("Image uploaded successfully.");
      setUploadOpen(false);
      setSelectedFile(null);
      setAltText("");
      pagination.setPage(1);
      await reload();
    } catch (err) {
      const message = getErrorMessage(err);
      setUploadError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;

    try {
      await deleteMedia(idOf(deleteItem));

      toast.success("Image deleted successfully.");
      setDeleteItem(null);
      await reload();
    } catch (err) {
      const message = getErrorMessage(err);
      toast.error(message);
      setDeleteItem(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Media Library"
        subtitle="Upload, manage and reuse images for the public website."
        actions={
          <Button icon={UploadCloud} onClick={openUpload}>
            Upload Image
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface-alt px-4 py-3 text-sm text-body">
        <ImageIcon size={18} className="shrink-0 text-link" />
        <span>
          Supported formats: JPG, PNG, WebP
        </span>
        <span className="hidden sm:inline">|</span>
        <span>Maximum file size: 2 MB per image.</span>
      </div>

      <Card>
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search images by alt text..."
              aria-label="Search images by alt text"
              className="input pl-10"
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button
              size="sm"
              variant={view === "grid" ? "primary" : "secondary"}
              icon={Grid2X2}
              onClick={() => setView("grid")}
              aria-label="Grid view"
            >
              Grid
            </Button>

            <Button
              size="sm"
              variant={view === "list" ? "primary" : "secondary"}
              icon={List}
              onClick={() => setView("list")}
              aria-label="List view"
            >
              List
            </Button>
          </div>
        </div>

        <DataState
          loading={loading}
          error={error}
          onRetry={reload}
          empty={!mediaItems.length}
          emptyIcon={ImageIcon}
          emptyTitle={search ? "No matching images" : "No images uploaded"}
          emptyText={
            search
              ? "Try another alt text search."
              : "Upload an image to start building your media library."
          }
        >
          <div
            className={
              view === "grid"
                ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
                : "space-y-3"
            }
          >
            {pageItems.map((item) => {
              const itemId = idOf(item);
              const usedCount = Number(item.usedCount || 0);

              return (
                <article
                  key={itemId}
                  className={
                    view === "grid"
                      ? "overflow-hidden rounded-lg border border-line bg-surface shadow-card"
                      : "flex flex-col gap-3 rounded-lg border border-line bg-surface p-3 sm:flex-row sm:items-center"
                  }
                >
                  <div
                    className={
                      view === "grid"
                        ? "relative aspect-[4/3] overflow-hidden bg-surface-alt"
                        : "h-28 w-full shrink-0 overflow-hidden rounded-md bg-surface-alt sm:w-40"
                    }
                  >
                    <img
                      src={item.url}
                      alt={item.altText || ""}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />

                    <span className="absolute right-2 top-2 rounded-md bg-sidebar px-2 py-1 text-caption font-bold text-white">
                      {getFileType(item.mimeType)}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 p-3">
                    <p className="mb-1 text-xs font-semibold text-heading">
                      Alt Text
                    </p>

                    <p
                      className="truncate text-sm text-body"
                      title={item.altText}
                    >
                      {item.altText || "No alt text"}
                    </p>

                    <div className="mt-3 flex items-center gap-2 rounded-md bg-surface-alt px-3 py-2 text-xs font-semibold text-body">
                      <Layers3 size={15} className="shrink-0 text-link" />
                      Used in: {usedCount} items
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={Eye}
                        onClick={() => setPreviewItem(item)}
                      >
                        Preview
                      </Button>

                      <Button
                        size="sm"
                        variant="danger"
                        icon={Trash2}
                        disabled={usedCount > 0}
                        onClick={() => setDeleteItem(item)}
                        title={
                          usedCount > 0
                            ? "Cannot delete: used by a published item."
                            : "Delete image"
                        }
                      >
                        Delete
                      </Button>
                    </div>

                    <p className="mt-2 text-caption text-muted">
                      {formatFileSize(item.sizeBytes)}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>

          {!search && (
            <Pagination
              page={page}
              limit={limit}
              total={total}
              onChange={pagination.setPage}
            />
          )}
        </DataState>
      </Card>

      <Modal
        open={uploadOpen}
        title="Upload Image"
        onClose={() => !uploading && setUploadOpen(false)}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={uploading}
              onClick={() => setUploadOpen(false)}
            >
              Cancel
            </Button>
            <Button
              loading={uploading}
              disabled={!selectedFile || !altText.trim()}
              onClick={handleUpload}
            >
              Upload Image
            </Button>
          </>
        }
      >
        <form onSubmit={handleUpload} className="space-y-4">
          <Input
            label="Select image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            error={uploadError}
          />

          {selectedFile && (
            <div className="rounded-lg border border-line bg-surface-alt p-3">
              <p className="mb-1 text-sm font-semibold text-heading">
                Selected file
              </p>
              <p className="break-all text-sm text-body">
                {selectedFile.name}
              </p>
              <p className="text-caption text-muted">
                {formatFileSize(selectedFile.size)}
              </p>
            </div>
          )}

          <Input
            label="Alt Text"
            required
            value={altText}
            onChange={(event) => setAltText(event.target.value)}
            placeholder="Describe this image"
          />

          {uploadError && (
            <p className="text-sm text-danger-text" role="alert">
              {uploadError}
            </p>
          )}

          <button type="submit" className="hidden" disabled={uploading}>
            Upload
          </button>
        </form>
      </Modal>

      <Modal
        open={Boolean(previewItem)}
        title="Image Preview"
        onClose={() => setPreviewItem(null)}
        wide
      >
        {previewItem && (
          <div className="space-y-3">
            <img
              src={previewItem.url}
              alt={previewItem.altText || ""}
              className="max-h-[65vh] w-full rounded-lg bg-surface-alt object-contain"
            />
            <p className="mb-0 text-sm text-body">
              **Alt Text:** {previewItem.altText}
            </p>
            <p className="mb-0 text-caption text-muted">
              {getFileType(previewItem.mimeType)} ·{" "}
              {formatFileSize(previewItem.sizeBytes)}
            </p>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteItem)}
        title="Confirm Delete"
        message="Are you sure you want to delete this image? This action cannot be undone."
        confirmLabel="Delete"
        danger
        onClose={() => setDeleteItem(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
