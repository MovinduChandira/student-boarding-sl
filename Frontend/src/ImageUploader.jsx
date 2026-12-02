import { useRef } from "react";

function shrink(file, maxSize = 800, quality = 0.7) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function readFile(file) {
  const url = await shrink(file);
  return { id: crypto.randomUUID(), name: file.name, url, file };
}

export default function ImageUploader({ images, onChange, max = 8 }) {
  const inputRef = useRef(null);

  async function addFiles(e) {
    const files = Array.from(e.target.files || [])
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, Math.max(0, max - images.length));
    e.target.value = "";
    if (files.length === 0) return;
    const added = await Promise.all(files.map(readFile));
    onChange([...images, ...added]);
  }

  function remove(id) {
    onChange(images.filter((img) => img.id !== id));
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={addFiles}
        className="hidden"
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={images.length >= max}
        className="glass-subtle w-full rounded-xl border-2 border-dashed border-[#A4C4EE] px-4 py-4 text-center text-xs font-bold text-[#4C75B5] transition hover:border-[#5B86C9] hover:bg-[#EAF3FC] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {images.length >= max ? `Maximum ${max} images` : "Click to upload images"}
      </button>

      {images.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-2.5">
          {images.map((img) => (
            <li key={img.id} className="group relative aspect-square overflow-hidden rounded-xl border border-[#DCE8F8] bg-[#EAF3FC]">
              <img src={img.url} alt={img.name || "Listing"} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => remove(img.id)}
                aria-label={`Remove ${img.name || "image"}`}
                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#1E3A5F]/80 text-xs font-bold leading-none text-white backdrop-blur-sm transition hover:bg-rose-600"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
