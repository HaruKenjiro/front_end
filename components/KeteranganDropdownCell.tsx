"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Camera,
  ChevronDown,
  Image as ImageIcon,
  Plus,
  Trash2,
  ExternalLink,
  Eye,
  Loader2,
  Link as LinkIcon,
  X,
  Pencil,
  Check,
} from "lucide-react";
import { parseKet, formatKet, compressImage } from "@/services/photoHelper";
import PhotoViewerModal from "./PhotoViewerModal";

interface KeteranganDropdownCellProps {
  itemId: string;
  itemTitle?: string;
  rawKet?: string;
  onSaveKet?: (newFormattedKet: string) => void | Promise<void>;
  readOnly?: boolean;
}

export default function KeteranganDropdownCell({
  itemId,
  itemTitle = "Aset",
  rawKet = "",
  onSaveKet,
  readOnly = false,
}: KeteranganDropdownCellProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isViewerOpen, setIsViewerOpen] = useState<boolean>(false);
  const [viewerInitialIndex, setViewerInitialIndex] = useState<number>(0);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [showUrlInput, setShowUrlInput] = useState<boolean>(false);
  const [imageUrl, setImageUrl] = useState<string>("");

  // Edit Note State
  const [isEditingNote, setIsEditingNote] = useState<boolean>(false);
  const [noteDraft, setNoteDraft] = useState<string>("");
  const [isSavingNote, setIsSavingNote] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Parse text and photos
  const { text: cleanText, photos } = parseKet(rawKet, itemId);

  useEffect(() => {
    setNoteDraft(cleanText);
  }, [cleanText]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setShowUrlInput(false);
        setIsEditingNote(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleOutsideClick);
    }
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isOpen]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const newPhotos: string[] = [...photos];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const compressedBase64 = await compressImage(file);
        newPhotos.push(compressedBase64);
      }

      const formatted = formatKet(cleanText, newPhotos, itemId);
      if (onSaveKet) {
        await onSaveKet(formatted);
      }
    } catch (err) {
      console.error("Gagal mengupload foto:", err);
      alert("Gagal memproses file foto. Pastikan format gambar valid.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAddUrlPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl.trim()) return;

    const newPhotos = [...photos, imageUrl.trim()];
    const formatted = formatKet(cleanText, newPhotos, itemId);
    if (onSaveKet) {
      await onSaveKet(formatted);
    }
    setImageUrl("");
    setShowUrlInput(false);
  };

  const handleDeletePhoto = async (indexToDelete: number) => {
    const newPhotos = photos.filter((_, idx) => idx !== indexToDelete);
    const formatted = formatKet(cleanText, newPhotos, itemId);
    if (onSaveKet) {
      await onSaveKet(formatted);
    }
  };

  const handleSaveNote = async () => {
    setIsSavingNote(true);
    try {
      const formatted = formatKet(noteDraft, photos, itemId);
      if (onSaveKet) {
        await onSaveKet(formatted);
      }
      setIsEditingNote(false);
    } catch (err) {
      console.error("Gagal menyimpan catatan:", err);
      alert("Gagal menyimpan catatan.");
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleCancelEditNote = () => {
    setNoteDraft(cleanText);
    setIsEditingNote(false);
  };

  const handleKeyDownNote = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleSaveNote();
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleCancelEditNote();
    }
  };

  const openViewerAt = (idx = 0) => {
    setViewerInitialIndex(idx);
    setIsViewerOpen(true);
  };

  return (
    <div ref={containerRef} className="relative inline-block w-full">
      {/* HIDDEN FILE INPUT */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* TABLE CELL DISPLAY: ONLY SHOWS CLEAN TEXT + DROPDOWN TRIGGER */}
      <div className="flex items-center justify-between gap-1.5 group">
        <span
          className="text-slate-600 text-xs truncate max-w-[150px] cursor-pointer hover:text-slate-900 transition-colors"
          onClick={() => setIsOpen((prev) => !prev)}
          title={cleanText || "Klik untuk melihat detail / foto"}
        >
          {cleanText || <span className="text-slate-400 italic">-</span>}
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen((prev) => !prev);
          }}
          className={`flex items-center gap-1 px-1.5 py-0.5 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer shrink-0 ${
            photos.length > 0
              ? "bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200 shadow-2xs"
              : "bg-slate-50 hover:bg-slate-100 text-slate-500 border-slate-200"
          }`}
          title="Opsi Keterangan & Foto"
        >
          {photos.length > 0 ? (
            <>
              <Camera className="w-3 h-3 text-blue-600" />
              <span>{photos.length}</span>
            </>
          ) : (
            <ChevronDown className={`w-3 h-3 transition-transform ${isOpen ? "rotate-180" : ""}`} />
          )}
        </button>
      </div>

      {/* DROPDOWN MENU */}
      {isOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute left-0 top-full mt-1.5 w-72 bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 p-3.5 space-y-3 animate-in fade-in zoom-in-95 duration-100"
        >
          {/* HEADER */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
              <span className="text-xs font-bold text-slate-800">Keterangan & Foto</span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          {/* CATATAN / KETERANGAN TEXT SECTION WITH EDITING */}
          <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-100">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Catatan / Keterangan
              </span>
              {!readOnly && !isEditingNote && (
                <button
                  type="button"
                  onClick={() => {
                    setNoteDraft(cleanText);
                    setIsEditingNote(true);
                  }}
                  className="flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer transition-colors"
                  title="Edit Catatan"
                >
                  <Pencil className="w-2.5 h-2.5" />
                  <span>{cleanText ? "Edit" : "+ Catatan"}</span>
                </button>
              )}
            </div>

            {isEditingNote ? (
              <div className="space-y-2 mt-1">
                <textarea
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  onKeyDown={handleKeyDownNote}
                  placeholder="Tulis catatan / keterangan aset..."
                  rows={3}
                  className="w-full text-xs text-slate-800 bg-white border border-blue-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none font-medium leading-relaxed"
                  autoFocus
                />
                <div className="flex items-center justify-between">
                  <span className="text-[9px] text-slate-400">Ctrl+Enter untuk simpan</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isSavingNote}
                      onClick={handleCancelEditNote}
                      className="px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200/70 rounded-md transition-colors cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={isSavingNote}
                      onClick={handleSaveNote}
                      className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors shadow-2xs cursor-pointer disabled:opacity-50"
                    >
                      {isSavingNote ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Menyimpan...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Simpan</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <p
                className={`text-xs text-slate-700 leading-relaxed max-h-24 overflow-y-auto whitespace-pre-wrap ${
                  !readOnly ? "cursor-pointer hover:text-slate-900" : ""
                }`}
                onClick={() => {
                  if (!readOnly) {
                    setNoteDraft(cleanText);
                    setIsEditingNote(true);
                  }
                }}
                title={!readOnly ? "Klik untuk mengedit catatan" : undefined}
              >
                {cleanText || (
                  <span className="italic text-slate-400">
                    {!readOnly ? "Klik untuk menambah catatan..." : "Tidak ada keterangan tertulis."}
                  </span>
                )}
              </p>
            )}
          </div>

          {/* PHOTOS GALLERY & PREVIEW */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                Lampiran Foto ({photos.length})
              </span>
              {photos.length > 0 && (
                <button
                  type="button"
                  onClick={() => openViewerAt(0)}
                  className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3 h-3" />
                  <span>Buka Galeri</span>
                </button>
              )}
            </div>

            {photos.length === 0 ? (
              <div className="p-3 bg-slate-50/70 border border-dashed border-slate-200 rounded-xl text-center">
                <Camera className="w-5 h-5 text-slate-300 mx-auto mb-1" />
                <p className="text-[11px] text-slate-400">Belum ada foto yang dilampirkan.</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {photos.map((photo, idx) => (
                  <div
                    key={idx}
                    className="relative group rounded-xl overflow-hidden aspect-square border border-slate-200 bg-slate-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo}
                      alt={`Foto ${idx + 1}`}
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />

                    {/* OVERLAY ACTIONS */}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openViewerAt(idx)}
                        className="p-1 rounded-md bg-white/90 text-slate-700 hover:bg-white transition-colors cursor-pointer"
                        title="Lihat Foto"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      {!readOnly && (
                        <button
                          type="button"
                          onClick={() => handleDeletePhoto(idx)}
                          className="p-1 rounded-md bg-rose-500 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                          title="Hapus Foto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ACTION BUTTONS (TAMBAH FOTO) */}
          {!readOnly && (
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Mengunggah...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Upload Foto</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowUrlInput((prev) => !prev)}
                  className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
                  title="Tambah via Link/URL Foto"
                >
                  <LinkIcon className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* URL INPUT COLLAPSIBLE */}
              {showUrlInput && (
                <form onSubmit={handleAddUrlPhoto} className="flex items-center gap-1.5 pt-1">
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="Tempel tautan gambar https://..."
                    className="flex-1 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={!imageUrl.trim()}
                    className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Tambah
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {/* PHOTO VIEWER / LIGHTBOX MODAL */}
      <PhotoViewerModal
        isOpen={isViewerOpen}
        onClose={() => setIsViewerOpen(false)}
        photos={photos}
        initialIndex={viewerInitialIndex}
        title={`${itemTitle} - Foto`}
        onDeletePhoto={!readOnly ? handleDeletePhoto : undefined}
      />
    </div>
  );
}
