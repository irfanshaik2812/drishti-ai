export async function compressImageFile(
  file: File,
  maxWidth = 1280,
  quality = 0.84
): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  const bitmap = await new Promise<HTMLImageElement>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not read the selected image.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not open the selected file.'));
    reader.readAsDataURL(file);
  });

  const scale = Math.min(1, maxWidth / Math.max(bitmap.naturalWidth, 1));
  const targetW = Math.max(1, Math.round(bitmap.naturalWidth * scale));
  const targetH = Math.max(1, Math.round(bitmap.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported in this browser.');
  }
  ctx.drawImage(bitmap, 0, 0, targetW, targetH);

  const mimeType = 'image/jpeg';
  const dataUrl = canvas.toDataURL(mimeType, quality);
  const base64 = dataUrl.split(',')[1] || '';
  return { dataUrl, base64, mimeType };
}

export function captureVideoFrame(
  video: HTMLVideoElement,
  maxWidth = 1280,
  quality = 0.86
): { dataUrl: string; base64: string; mimeType: string } {
  const vw = video.videoWidth || 1280;
  const vh = video.videoHeight || 720;
  const scale = Math.min(1, maxWidth / vw);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(vw * scale));
  canvas.height = Math.max(1, Math.round(vh * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to capture frame from camera.');
  }
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const mimeType = 'image/jpeg';
  const dataUrl = canvas.toDataURL(mimeType, quality);
  const base64 = dataUrl.split(',')[1] || '';
  return { dataUrl, base64, mimeType };
}

export async function urlToBase64Image(
  imageUrl: string
): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  const res = await fetch(imageUrl);
  if (!res.ok) {
    throw new Error('Unable to load the sample image.');
  }
  const blob = await res.blob();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to encode sample image.'));
    reader.readAsDataURL(blob);
  });
  const mimeType = blob.type || 'image/jpeg';
  const base64 = dataUrl.split(',')[1] || '';
  return { dataUrl, base64, mimeType };
}

export function dataUrlToRawBase64(dataUrl: string): string {
  const idx = dataUrl.indexOf(',');
  return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
}
