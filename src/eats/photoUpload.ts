import type { Lang } from '../yoyo';
import { ImageResizeError, resizeDishImageToWebp } from './imageResize';

export class PhotoUploadError extends Error {
  userMessage: string;
  constructor(userMessage: string) {
    super(userMessage);
    this.name = 'PhotoUploadError';
    this.userMessage = userMessage;
  }
}

function getCloudinaryConfig(): { cloudName: string; uploadPreset: string } {
  const cloudName = String(import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
  const uploadPreset = String(import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();
  return { cloudName, uploadPreset };
}

function deriveFolderFromPath(storagePath: string): string {
  const parts = storagePath.split('/').filter(Boolean);
  // Drop the filename segment and sanitize folder characters
  const dirParts = parts.slice(0, -1).map((seg) => seg.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64));
  const cleanDir = dirParts.filter(Boolean).join('/');
  return cleanDir ? `yoyo-eats/${cleanDir}` : 'yoyo-eats';
}

function withFastDeliveryTransform(secureUrl: string): string {
  if (!secureUrl.includes('/image/upload/')) return secureUrl;
  if (secureUrl.includes('/image/upload/f_auto')) return secureUrl;
  const optimized = secureUrl.replace('/image/upload/', '/image/upload/f_auto,q_auto/');
  return optimized.length <= 500 ? optimized : secureUrl;
}

export function isPhotoUploadConfigured(): boolean {
  const { cloudName, uploadPreset } = getCloudinaryConfig();
  return Boolean(cloudName && uploadPreset);
}

/**
 * Resizes any image chosen on a user's phone (camera or gallery) to max 800px WebP
 * aiming under 100 KB, then uploads it directly to Cloudinary using a public unsigned
 * upload preset so every restaurant owner can upload without a paid Firebase Storage plan.
 */
export async function uploadResizedWebpPhoto(
  file: File,
  storagePath: string,
  lang: Lang
): Promise<string> {
  const isFr = lang === 'fr';
  const { cloudName, uploadPreset } = getCloudinaryConfig();

  if (!cloudName || !uploadPreset) {
    throw new PhotoUploadError(
      isFr
        ? 'L’envoi de photo n’est pas encore configuré (Cloudinary). Ajoutez vos paramètres Cloudinary ou collez un lien https:// ci-dessous.'
        : 'Photo upload is not configured yet (Cloudinary). Add your Cloudinary cloud name and unsigned upload preset, or paste an https:// link below.'
    );
  }

  let resized;
  try {
    resized = await resizeDishImageToWebp(file);
  } catch (err) {
    if (err instanceof ImageResizeError) {
      if (err.code === 'too_large') {
        throw new PhotoUploadError(
          isFr
            ? 'Fichier trop lourd (maximum 5 Mo).'
            : 'File is too large (maximum 5 MB).'
        );
      }
      throw new PhotoUploadError(
        isFr ? 'Choisissez une image valide.' : 'Please choose a valid image file.'
      );
    }
    throw new PhotoUploadError(
      isFr ? 'Impossible de préparer la photo.' : 'Could not prepare the photo.'
    );
  }

  const formData = new FormData();
  formData.append('file', resized.blob, 'photo.webp');
  formData.append('upload_preset', uploadPreset);
  formData.append('folder', deriveFolderFromPath(storagePath));

  let resp: Response;
  try {
    resp = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );
  } catch {
    throw new PhotoUploadError(
      isFr
        ? 'Connexion impossible. Vérifiez votre réseau et réessayez.'
        : 'Could not reach image server. Check your internet connection and try again.'
    );
  }

  const payload = (await resp.json().catch(() => ({}))) as {
    secure_url?: unknown;
    error?: { message?: unknown };
  };

  if (!resp.ok) {
    const rawMsg =
      typeof payload.error?.message === 'string' ? payload.error.message.toLowerCase() : '';
    if (rawMsg.includes('preset') || rawMsg.includes('unsigned')) {
      throw new PhotoUploadError(
        isFr
          ? 'Le preset Cloudinary doit être réglé sur « Unsigned ». Vérifiez vos paramètres Cloudinary.'
          : 'Your Cloudinary upload preset must be set to "Unsigned". Please check your Cloudinary settings.'
      );
    }
    throw new PhotoUploadError(
      isFr
        ? 'Impossible d’envoyer la photo. Réessayez ou collez un lien d’image https://.'
        : 'Could not upload photo. Try again or paste an https:// image link.'
    );
  }

  const rawUrl = typeof payload.secure_url === 'string' ? payload.secure_url.trim() : '';
  if (!rawUrl.startsWith('https://res.cloudinary.com/') || rawUrl.length > 500) {
    throw new PhotoUploadError(
      isFr
        ? 'Lien d’image invalide reçu. Réessayez.'
        : 'Received an invalid image URL. Please try again.'
    );
  }

  return withFastDeliveryTransform(rawUrl);
}
