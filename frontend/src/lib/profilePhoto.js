const avatarOptions = [
  { id: "ocean", label: "Ocean", background: "#dbeafe", skin: "#a66b4f", hair: "#34251f", shirt: "#2563eb" },
  { id: "coral", label: "Coral", background: "#ffe4e6", skin: "#704331", hair: "#211b1a", shirt: "#e11d48" },
  { id: "sunrise", label: "Sunrise", background: "#ffedd5", skin: "#f0c5a1", hair: "#754c32", shirt: "#ea580c" },
  { id: "forest", label: "Forest", background: "#dcfce7", skin: "#8f5e43", hair: "#30231d", shirt: "#15803d" },
  { id: "violet", label: "Violet", background: "#ede9fe", skin: "#d79a72", hair: "#382b2a", shirt: "#7c3aed" },
  { id: "sky", label: "Sky", background: "#e0f2fe", skin: "#613c2c", hair: "#201a19", shirt: "#0284c7" },
  { id: "amber", label: "Amber", background: "#fef3c7", skin: "#c58662", hair: "#493126", shirt: "#d97706" },
  { id: "berry", label: "Berry", background: "#fce7f3", skin: "#986147", hair: "#30221f", shirt: "#c026d3" },
];

const avatarById = new Map(avatarOptions.map((avatar) => [avatar.id, avatar]));
const avatarSourceCache = new Map();
const avatarHair = [
  "M28 42c-3-18 7-30 20-30 16 0 23 12 20 29-7-8-14-12-23-12-5 6-10 10-17 13Z",
  "M27 42c-2-16 7-29 21-29 15 0 23 12 21 29l-5-3c1-10-4-16-9-17-1 7-10 12-24 15Z",
  "M27 43c0-18 8-29 21-29 15 0 23 11 21 29-5-6-9-13-10-20-6 10-17 15-32 20Z",
];

export const profileAvatars = avatarOptions.map(({ id, label }) => ({ id, label }));

function createAvatarSource(avatar) {
  const hair = avatarHair[avatarOptions.findIndex(({ id }) => id === avatar.id) % avatarHair.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><circle cx="48" cy="48" r="48" fill="${avatar.background}"/><path d="M12 96c2-21 15-34 36-34s34 13 36 34" fill="${avatar.shirt}"/><path d="M28 42c-3-12 3-24 14-27 13-4 26 5 28 20v16c-4-3-7-6-9-11-8 7-19 10-33 10Z" fill="${avatar.hair}"/><ellipse cx="48" cy="43" rx="19" ry="22" fill="${avatar.skin}"/><path d="${hair}" fill="${avatar.hair}"/><circle cx="41" cy="45" r="1.5" fill="#35251f"/><circle cx="55" cy="45" r="1.5" fill="#35251f"/><path d="M43 54c3 2 7 2 10 0" fill="none" stroke="#8f5143" stroke-linecap="round" stroke-width="2"/></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export function getProfilePhotoSource(profilePhoto) {
  if (typeof profilePhoto !== "string") return null;

  if (profilePhoto.startsWith("avatar:")) {
    const avatarId = profilePhoto.slice("avatar:".length);
    const avatar = avatarById.get(avatarId);
    if (!avatar) return null;

    if (!avatarSourceCache.has(avatarId)) {
      avatarSourceCache.set(avatarId, createAvatarSource(avatar));
    }
    return avatarSourceCache.get(avatarId);
  }

  return /^data:image\/(?:jpeg|png|webp);base64,/.test(profilePhoto)
    ? profilePhoto
    : null;
}

export async function encodeProfilePhoto(file) {
  const maxFileSize = 10 * 1024 * 1024;
  const maxPhotoLength = 1_680_000;

  if (!file?.type?.startsWith("image/")) {
    throw new Error("Choose an image file for your profile picture.");
  }
  if (file.size > maxFileSize) {
    throw new Error("Choose an image smaller than 10MB.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("Could not read this photo. Choose another image."));
      image.src = objectUrl;
    });

    const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Your browser could not prepare this photo. Try another image.");
    }

    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
    if (dataUrl.length > maxPhotoLength) {
      throw new Error("This photo could not be compressed enough. Choose another image.");
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
