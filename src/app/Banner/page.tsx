"use client";

import { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { API_ENDPOINTS } from "@/lib/api";
import { uploadFilesToS3 } from "@/lib/s3Upload";

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-amber-400/70 focus:ring-2 focus:ring-amber-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

const emptyForm = {
  link: "",
  sort: "0",
  active: true,
};

const isValidLink = (link: string) => {
  if (!link) return true;
  if (link.startsWith("/") && !link.startsWith("//")) return true;
  try {
    const url = new URL(link);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

export default function BannerPage() {
  const [form, setForm] = useState(emptyForm);
  const [image, setImage] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const setField = (name: string, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;

    if (!image) {
      toast.error("Image is required");
      return;
    }

    const link = form.link.trim();
    if (!isValidLink(link)) {
      toast.error("Link must be a page path like /products or a full http(s) URL");
      return;
    }

    setSaving(true);
    try {
      const urls = await uploadFilesToS3([image], "banner");
      const imageUrl = urls[0] || "";
      if (!imageUrl) {
        toast.error("Image upload failed");
        return;
      }

      const response = await axios.post(
        API_ENDPOINTS.CREATE_BANNER,
        {
          placement: "home",
          image: imageUrl,
          link,
          sort: Number(form.sort) || 0,
          active: form.active,
        },
        { withCredentials: true },
      );

      if (!response.data.success) {
        toast.error(response.data.message || "Failed to add banner");
        return;
      }

      toast.success("Banner added");
      setForm(emptyForm);
      setImage(null);
    } catch (error) {
      console.error(error);
      toast.error("Failed to add banner");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">Add banner</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Upload an image. If you add a link, tapping the banner opens that page.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-700/70 dark:bg-slate-900/90"
      >
        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
            Image <span className="text-red-500">*</span>
          </label>
          <label className="flex min-h-[96px] w-full cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-sm text-gray-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-gray-400">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => setImage(e.target.files?.[0] ?? null)}
            />
            {image ? image.name : "Click to upload one image (JPEG, PNG, WebP)"}
          </label>
          {image && (
            <img
              src={URL.createObjectURL(image)}
              alt=""
              className="mt-3 h-40 w-full rounded-xl object-cover"
            />
          )}
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Link</label>
          <input
            value={form.link}
            onChange={(e) => setField("link", e.target.value)}
            placeholder="/products or https://example.com/sale"
            className={fieldClass}
          />
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Leave empty if the banner should not open anything. Use a shop path such as /products or /products?categoryId=...
          </p>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">Sort</label>
          <input
            type="number"
            value={form.sort}
            onChange={(e) => setField("sort", e.target.value)}
            className={fieldClass}
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) => setField("active", e.target.checked)}
          />
          Active on the app
        </label>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-lg bg-slate-900 px-6 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-slate-400 dark:bg-slate-100 dark:text-slate-900"
        >
          {saving ? "Saving..." : "Add banner"}
        </button>
      </form>
    </div>
  );
}
