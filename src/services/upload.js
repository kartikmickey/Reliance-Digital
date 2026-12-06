// Image upload to Cloudinary (free tier) using an *unsigned* upload preset, so no secret is needed in the browser.
// Setup: cloudinary.com -> Settings -> Upload -> Add upload preset (Signing mode: Unsigned).
const CLOUD = process.env.REACT_APP_CLOUDINARY_CLOUD_NAME;
const PRESET = process.env.REACT_APP_CLOUDINARY_UPLOAD_PRESET;

export const uploadEnabled = Boolean(CLOUD && PRESET);
const MAX_MB = 5;

export async function uploadImage(file) {
  if (!uploadEnabled) throw new Error("Image upload isn't configured.");
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  if (file.size > MAX_MB * 1024 * 1024) throw new Error(`Image must be under ${MAX_MB} MB.`);
  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", PRESET);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: "POST", body });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error?.message || "Upload failed.");
  // f_auto,q_auto = serve a compressed, modern format
  return data.secure_url.replace("/upload/", "/upload/f_auto,q_auto/");
}
