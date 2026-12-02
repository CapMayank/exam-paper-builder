"use client";

import React, { useEffect, useState } from "react";
import { Pencil, Search, Sparkles, Trash2, Upload, X } from "lucide-react";
import { CLIPART_CATEGORIES, searchClipart } from "../clipartLibrary";
import type { ClipartItem } from "../types";
import { imageUrl, uploadImage } from "@/lib/client";
import { PictureArt } from "../activities/_shared";
import { rememberUpload } from "../recentUploads";
import { filterPictures } from "@/lib/pictureLibrary";
import {
  fetchSchoolPictures,
  fileBrowserRecentsOnce,
  fileSchoolPicture,
  markPictureUsed,
  removeSchoolPicture,
  renameSchoolPicture,
  type SchoolPicture,
} from "../pictureLibraryClient";

interface ClipartPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (item: ClipartItem | { customUrl: string; name: string }) => void;
  title?: string;
  /** The worksheet's subject, stored with a new upload so the library can be searched by it. */
  subject?: string;
}

export function ClipartPickerModal({
  isOpen,
  onClose,
  onSelect,
  title = "Select Clipart or Photo",
  subject = "",
}: ClipartPickerModalProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [library, setLibrary] = useState<SchoolPicture[] | null>(null);
  const [libCategory, setLibCategory] = useState("all");

  useEffect(() => {
    if (!isOpen) return;
    let live = true;
    const load = () => fetchSchoolPictures().then((l) => live && setLibrary(l)).catch(() => live && setLibrary([]));
    load();
    // pictures listed only in this browser (before the library) are filed once, then shown with the rest
    void fileBrowserRecentsOnce().then((sent) => sent && load());
    return () => {
      live = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const results = searchClipart(query, category);
  const pictures = library ?? [];
  const libCategories = [...new Set(pictures.map((p) => p.category))].sort();
  const shownPictures = filterPictures(pictures, query, libCategory);

  function pickSchoolPicture(p: SchoolPicture) {
    void markPictureUsed(p.id).catch(() => {});
    onSelect({ customUrl: p.url, name: p.name });
    onClose();
  }

  async function renamePicture(p: SchoolPicture) {
    const name = window.prompt("Picture name", p.name)?.trim();
    if (!name || name === p.name) return;
    try {
      const next = await renameSchoolPicture(p.id, name);
      setLibrary((l) => l?.map((x) => (x.id === p.id ? { ...x, name: next.name } : x)) ?? l);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Could not rename");
    }
  }

  async function removePicture(p: SchoolPicture) {
    if (!window.confirm(`Remove "${p.name}" from the school pictures? Worksheets already using it keep it.`)) return;
    try {
      await removeSchoolPicture(p.id);
      setLibrary((l) => l?.filter((x) => x.id !== p.id) ?? l);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Could not remove");
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      setUploadError(null);
      const fileName = await uploadImage(file);
      const upload = { url: imageUrl(fileName), name: file.name.replace(/\.[^/.]+$/, "") };
      rememberUpload(upload);
      // filed in the school library in the background: the AI names and sorts it there
      void fileSchoolPicture(upload.url, file.name, subject).catch(() => {});
      onSelect({ customUrl: upload.url, name: upload.name });
      onClose();
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : "Failed to upload image");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-100 text-indigo-700 rounded-xl">
              <Sparkles size={18} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">{title}</h3>
              <p className="text-xs text-slate-500">
                High-contrast outline clipart optimized for clean printing & coloring
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="p-4 border-b border-slate-100 space-y-3 bg-white">
          <div className="relative">
            <Search className="absolute left-3.5 top-2.5 text-slate-400" size={16} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search clipart and school pictures (e.g., balloon, cat, apple)..."
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              autoFocus
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {CLIPART_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  category === c.id
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Clipart Grid */}
        <div className="p-4 overflow-y-auto flex-1 bg-slate-50/30">
          {pictures.length > 0 && (
            <div className="mb-4" data-school-pictures>
              <p className="text-xs font-semibold text-slate-500 mb-2">School pictures ({pictures.length})</p>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 text-xs">
                {["all", ...libCategories].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setLibCategory(c)}
                    className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap ${libCategory === c ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                  >
                    {c === "all" ? "All" : `${c} (${pictures.filter((p) => p.category === c).length})`}
                  </button>
                ))}
              </div>
              {shownPictures.length === 0 ? (
                <p className="text-xs text-slate-400">No school pictures match.</p>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-64 overflow-y-auto">
                  {shownPictures.map((p) => (
                    <div key={p.id} className="group relative">
                      <button
                        type="button"
                        title={`${p.name}${p.uploadedByName ? ` · added by ${p.uploadedByName}` : ""}`}
                        onClick={() => pickSchoolPicture(p)}
                        className="flex w-full flex-col items-center p-1.5 bg-white border border-slate-200 rounded-xl hover:border-indigo-500 hover:shadow-md transition-all"
                      >
                        <PictureArt id={p.url} size={48} />
                        <span className="mt-1 w-full truncate text-[11px] font-semibold text-slate-700">{p.name}</span>
                      </button>
                      <span className="absolute top-0.5 right-0.5 hidden gap-0.5 group-hover:flex">
                        <button type="button" aria-label={`Rename ${p.name}`} onClick={() => renamePicture(p)} className="rounded bg-white/90 p-0.5 text-slate-500 shadow hover:text-indigo-600">
                          <Pencil size={11} />
                        </button>
                        <button type="button" aria-label={`Remove ${p.name}`} onClick={() => removePicture(p)} className="rounded bg-white/90 p-0.5 text-slate-500 shadow hover:text-rose-600">
                          <Trash2 size={11} />
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {results.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-sm font-medium text-slate-500">No clipart found matching &quot;{query}&quot;</p>
              <p className="text-xs text-slate-400 mt-1">Try another keyword or upload a custom image below.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {results.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="group flex flex-col items-center justify-center p-3 bg-white border border-slate-200 rounded-xl hover:border-indigo-500 hover:shadow-md hover:scale-105 transition-all text-center text-slate-800"
                >
                  <div className="w-16 h-16 flex items-center justify-center text-slate-900 group-hover:text-indigo-600 transition-colors">
                    {item.renderSvg(54)}
                  </div>
                  <span className="mt-2 text-xs font-semibold text-slate-700 truncate w-full">
                    {item.name}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer: Custom Upload Option */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <label className="btn btn-sm bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg">
            <Upload size={14} />
            <span>{uploading ? "Uploading..." : "Upload custom photo"}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={uploading}
              onChange={handleFileUpload}
            />
          </label>
          {uploadError && <span className="text-xs text-rose-600">{uploadError}</span>}
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
