// Profile photo helpers.
// The photo is stored in this browser (localStorage), per signed-in user.
// There is no photo field in the backend yet, so nothing is sent to the server.
// When the backend has one, send the file with the profile update and keep
// these helpers as the fallback.

function currentUser() {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
}

function keyFor(user) {
  const u = user || currentUser();
  return `avatar:${u?.id || u?.email || "guest"}`;
}

export function getAvatar(user) {
  try {
    return localStorage.getItem(keyFor(user)) || "";
  } catch {
    return "";
  }
}

export function saveAvatar(dataUrl, user) {
  try {
    localStorage.setItem(keyFor(user), dataUrl);
  } catch {
    // storage full or blocked: the photo just won't persist
  }
}

export function removeAvatar(user) {
  try {
    localStorage.removeItem(keyFor(user));
  } catch {}
}

// Reads an image file and returns a small square JPEG (data URL).
export function fileToAvatarDataUrl(file, size = 256) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Please choose an image file (JPG or PNG)."));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error("Image is too large. Please choose one under 5MB."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read that image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Could not open that image."));
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        canvas.getContext("2d").drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}