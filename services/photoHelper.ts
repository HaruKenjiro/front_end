/**
 * Helper utility for managing photos embedded in the `ket` (Keterangan) field,
 * client-side image compression, and localized photo & pemegang caching.
 */

export interface KetData {
  text: string;
  photos: string[];
}

const PHOTO_STORAGE_PREFIX = "inventaris_photos_";
const PEMEGANG_STORAGE_PREFIX = "inventaris_pemegang_";

/**
 * Parses raw `ket` string into clean text description and array of photo URLs/base64 strings.
 */
export function parseKet(rawKet?: string | null, itemId?: string): KetData {
  if (!rawKet && !itemId) {
    return { text: "", photos: [] };
  }

  let text = (rawKet || "").trim();
  let photos: string[] = [];

  // Check for embedded photo marker: <!--PHOTOS:[...]-->
  const markerMatch = text.match(/<!--PHOTOS:(.*?)-->/);
  if (markerMatch && markerMatch[1]) {
    try {
      const parsed = JSON.parse(markerMatch[1]);
      if (Array.isArray(parsed)) {
        photos = parsed.filter((p) => typeof p === "string" && p.length > 0);
      }
    } catch {
      // ignore parse failure
    }
    text = text.replace(/<!--PHOTOS:(.*?)-->/, "").trim();
  }

  // Also check if entire ket is JSON
  if (text.startsWith("{") && text.endsWith("}")) {
    try {
      const parsedJson = JSON.parse(text);
      if (parsedJson && typeof parsedJson === "object") {
        if (typeof parsedJson.text === "string") text = parsedJson.text;
        if (Array.isArray(parsedJson.photos)) {
          photos = Array.from(new Set([...photos, ...parsedJson.photos]));
        }
      }
    } catch {
      // not json, continue
    }
  }

  // Merge with localStorage cached photos for this item ID if available in browser
  if (itemId && typeof window !== "undefined") {
    try {
      const localPhotos = localStorage.getItem(`${PHOTO_STORAGE_PREFIX}${itemId}`);
      if (localPhotos) {
        const parsedLocal = JSON.parse(localPhotos);
        if (Array.isArray(parsedLocal)) {
          // Merge unique photos
          photos = Array.from(new Set([...photos, ...parsedLocal]));
        }
      }
    } catch {
      // ignore local storage errors
    }
  }

  return { text, photos };
}

/**
 * Formats clean text and photo array into a serialized string for `ket` column
 * and caches photos in localStorage under the item ID.
 */
export function formatKet(text: string, photos: string[], itemId?: string): string {
  const cleanText = (text || "").trim();
  const validPhotos = (photos || []).filter((p) => typeof p === "string" && p.trim().length > 0);

  // Sync to localStorage for fast access and backup
  if (itemId && typeof window !== "undefined") {
    try {
      if (validPhotos.length > 0) {
        localStorage.setItem(`${PHOTO_STORAGE_PREFIX}${itemId}`, JSON.stringify(validPhotos));
      } else {
        localStorage.removeItem(`${PHOTO_STORAGE_PREFIX}${itemId}`);
      }
    } catch {
      // ignore quota errors
    }
  }

  if (validPhotos.length === 0) {
    return cleanText;
  }

  return `${cleanText} <!--PHOTOS:${JSON.stringify(validPhotos)}-->`.trim();
}

/**
 * Saves photos directly to local cache for an item.
 */
export function saveItemPhotos(itemId: string, photos: string[]): void {
  if (!itemId || typeof window === "undefined") return;
  try {
    const valid = (photos || []).filter((p) => typeof p === "string" && p.trim().length > 0);
    if (valid.length > 0) {
      localStorage.setItem(`${PHOTO_STORAGE_PREFIX}${itemId}`, JSON.stringify(valid));
    } else {
      localStorage.removeItem(`${PHOTO_STORAGE_PREFIX}${itemId}`);
    }
  } catch {
    // ignore
  }
}

/**
 * Gets cached pemegang / pemakai for an item.
 */
export function getItemPemegang(itemId: string, defaultPemegang = "-"): string {
  if (!itemId || typeof window === "undefined") return defaultPemegang;
  try {
    const saved = localStorage.getItem(`${PEMEGANG_STORAGE_PREFIX}${itemId}`);
    if (saved && saved.trim()) return saved.trim();
  } catch {
    // ignore
  }
  return defaultPemegang;
}

/**
 * Saves pemegang / pemakai directly to local cache for an item.
 */
export function saveItemPemegang(itemId: string, pemegang: string): void {
  if (!itemId || typeof window === "undefined") return;
  try {
    if (pemegang && pemegang.trim() && pemegang !== "-") {
      localStorage.setItem(`${PEMEGANG_STORAGE_PREFIX}${itemId}`, pemegang.trim());
    } else {
      localStorage.removeItem(`${PEMEGANG_STORAGE_PREFIX}${itemId}`);
    }
  } catch {
    // ignore
  }
}

/**
 * Compresses an uploaded image file using HTML Canvas to reduce file size to ~20-50KB
 * ensuring fast network transmission and smooth rendering.
 */
export async function compressImage(
  file: File,
  maxWidth = 1024,
  maxHeight = 1024,
  quality = 0.7
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Calculate aspect-ratio preserving dimensions
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(img.src);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Try exporting as webp, fallback to jpeg
        try {
          const webpData = canvas.toDataURL("image/webp", quality);
          if (webpData.startsWith("data:image/webp")) {
            resolve(webpData);
            return;
          }
        } catch {
          // fallback
        }

        const jpegData = canvas.toDataURL("image/jpeg", quality);
        resolve(jpegData);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}
