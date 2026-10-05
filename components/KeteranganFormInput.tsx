"use client";

import React, { useState, useRef } from "react";
import {
  Camera,
  Plus,
  Trash2,
  Image as ImageIcon,
  Link as LinkIcon,
  Loader2,
  Eye,
  X,
} from "lucide-react";
import { parseKet, formatKet, compressImage } from "@/services/photoHelper";
import PhotoViewerModal from "./PhotoViewerModal";

interface KeteranganFormInputProps {
  label?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  rows?: number;
  itemId?: string;
}

export default function KeteranganFormInput({
  label = "Keterangan & Catatan",
  value = "",
  onChange,
  placeholder = "Masukkan catatan atau keterangan kondisi fisik aset...",
  rows = 2,
  itemId,
}: KeteranganFormInputProps) {
  const { text: cleanText, photos } = parseKet(value, itemId);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [showUrlInput, setShowUrlInput] = useState<boolean>(false);
  const [urlValue, setUrlValue] = useState<string>("");
  const [isViewerOpen, setIsViewerOpen] = useState<boolean>(false);
  const [viewerIndex, setViewerIndex] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleTextChange = (newText: string) => {
    const updated = formatKet(newText, photos, itemId);
    onChange(updated);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const newPhotos = [...photos];
      for (let i = 0; i < files.length; i++) {
        const compressed = await compressImage(files[i]);
        newPhotos.push(compressed);
      }
      const updated = formatKet(cleanText, newPhotos, itemId);
      onChange(updated);
    } catch (err) {
      console.error("Gagal mengupload gambar:", err);
      alert("Gagal memproses gambar. Pastikan format file benar.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAddUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlValue.trim()) return;
    const newPhotos = [...photos, urlValue.trim()];
    const updated = formatKet(cleanText, newPhotos, itemId);
    onChange(updated);
    setUrlValue("");
    setShowUrlInput(false);
  };

  const handleDeletePhoto = (indexToDelete: number) => {
    const newPhotos = photos.filter((_, idx) => idx !== indexToDelete);
    const updated = formatKet(cleanText, newPhotos, itemId);
    onChange(updated);
  };

  return (
    <div className="space-y-3">
      {/* HIDDEN FILE INPUT */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* TEXTAREA SECTION */}
      <div>
        <label className="block font-semibold text-slate-700 mb-1.5 text-xs">
          {label}
        </label>
        <textarea
          rows={rows}
          value={cleanText}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3 py-2 bg-white border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs resize-none"
        />
      </div>

      {/* FOTO ASET SECTION */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-1.5 font-semibold text-slate-700 text-xs">
            <Camera className="w-3.5 h-3.5 text-blue-600" />
            <span>Foto Fisik Aset</span>
            {photos.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold text-[10px]">
                {photos.length} Foto
              </span>
            )}
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowUrlInput((prev) => !prev)}
              className="text-[11px] font-medium text-slate-500 hover:text-blue-600 transition-colors cursor-pointer flex items-center gap-1"
            >
              <LinkIcon className="w-3 h-3" />
              <span>{showUrlInput ? "Tutup Link" : "Via Link"}</span>
            </button>
            <span className="text-slate-300 text-xs">•</span>
            <span className="text-[11px] text-slate-400">Opsional</span>
          </div>
        </div>

        {/* URL INPUT COLLAPSIBLE */}
        {showUrlInput && (
          <div className="flex items-center gap-1.5 p-2 bg-slate-50 border border-slate-200 rounded-xl animate-in fade-in zoom-in-95 duration-100">
            <input
              type="url"
              value={urlValue}
              onChange={(e) => setUrlValue(e.target.value)}
              placeholder="https://contoh.com/gambar.jpg"
              className="flex-1 h-8 px-2.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-800"
            />
            <button
              type="button"
              onClick={handleAddUrl}
              disabled={!urlValue.trim()}
              className="h-8 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold disabled:opacity-40 cursor-pointer transition-all"
            >
              Tambah
            </button>
            <button
              type="button"
              onClick={() => setShowUrlInput(false)}
              className="p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* THUMBNAIL LIST IF PHOTOS ATTACHED */}
        {photos.length > 0 ? (
          <div className="p-2.5 bg-slate-50/80 border border-slate-200 rounded-xl space-y-2">
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {photos.map((photo, idx) => (
                <div
                  key={idx}
                  className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 bg-white shadow-2xs"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo}
                    alt={`Foto Aset ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />

                  {/* OVERLAY ACTIONS */}
                  <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setViewerIndex(idx);
                        setIsViewerOpen(true);
                      }}
                      className="p-1.5 rounded-lg bg-white/90 hover:bg-white text-slate-800 transition-transform active:scale-95 cursor-pointer shadow-sm"
                      title="Lihat Foto"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePhoto(idx)}
                      className="p-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-transform active:scale-95 cursor-pointer shadow-sm"
                      title="Hapus Foto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {/* ADD MORE PHOTO BUTTON CARD */}
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="aspect-square rounded-xl border-2 border-dashed border-slate-200 hover:border-blue-400 bg-white hover:bg-blue-50/30 flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-blue-600 cursor-pointer transition-all disabled:opacity-50"
              >
                {isUploading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span className="text-[10px] font-bold">Tambah</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          /* EMPTY DROPZONE UPLOAD BANNER */
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-200 hover:border-blue-400 bg-slate-50/60 hover:bg-blue-50/30 rounded-xl p-3 flex items-center justify-between cursor-pointer transition-all group shadow-2xs"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs">
                {isUploading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-slate-700 group-hover:text-blue-700 transition-colors">
                  {isUploading ? "Memproses dan Mengompresi Foto..." : "Unggah Foto Fisik Aset"}
                </div>
                <div className="text-[11px] text-slate-400">
                  {isUploading ? "Mohon tunggu sebentar..." : "Klik untuk memilih gambar dari perangkat (JPG, PNG, WebP)"}
                </div>
              </div>
            </div>
            <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 shadow-2xs group-hover:border-blue-300 group-hover:text-blue-600 shrink-0">
              + Pilih Foto
            </span>
          </div>
        )}
      </div>

      {/* LIGHTBOX MODAL */}
      <PhotoViewerModal
        isOpen={isViewerOpen}
        onClose={() => setIsViewerOpen(false)}
        photos={photos}
        initialIndex={viewerIndex}
        title="Preview Foto Aset"
        onDeletePhoto={handleDeletePhoto}
      />
    </div>
  );
}
