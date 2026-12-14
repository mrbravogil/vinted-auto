const clamp = (value, minimum, maximum) => Math.min(maximum, Math.max(minimum, value));

function normalizeRotation(value = 0) {
  const snapped = Math.round(Number(value) / 90) * 90;
  return ((snapped % 360) + 360) % 360;
}

function normalizeCrop(crop = {}) {
  const x = clamp(Number(crop.x ?? 0), 0, 1);
  const y = clamp(Number(crop.y ?? 0), 0, 1);
  const width = clamp(Number(crop.width ?? 1), 0.01, 1 - x || 0.01);
  const height = clamp(Number(crop.height ?? 1), 0.01, 1 - y || 0.01);
  return { x, y, width, height };
}

export function normalizeTransforms(transforms = {}) {
  return {
    rotation: normalizeRotation(transforms.rotation),
    exposure: clamp(Number(transforms.exposure ?? 0), -1, 1),
    contrast: clamp(Number(transforms.contrast ?? 0), -1, 1),
    crop: normalizeCrop(transforms.crop),
  };
}

export function computeCropPixels(width, height, crop) {
  const normalized = normalizeCrop(crop);
  return {
    x: Math.round(width * normalized.x),
    y: Math.round(height * normalized.y),
    width: Math.max(1, Math.round(width * normalized.width)),
    height: Math.max(1, Math.round(height * normalized.height)),
  };
}

function adjustChannel(channel, exposure, contrast) {
  const exposed = channel * 2 ** exposure;
  const contrastFactor = 1 + contrast;
  return clamp(Math.round((exposed - 128) * contrastFactor + 128), 0, 255);
}

export function applyToneToPixels(source, transforms = {}) {
  const { exposure, contrast } = normalizeTransforms(transforms);
  const result = new Uint8ClampedArray(source);
  for (let index = 0; index < result.length; index += 4) {
    result[index] = adjustChannel(result[index], exposure, contrast);
    result[index + 1] = adjustChannel(result[index + 1], exposure, contrast);
    result[index + 2] = adjustChannel(result[index + 2], exposure, contrast);
  }
  return result;
}

function luminance(data, offset) {
  return 0.2126 * data[offset] + 0.7152 * data[offset + 1] + 0.0722 * data[offset + 2];
}

function fingerprintPixels(data) {
  let hash = 2166136261;
  const stride = Math.max(4, Math.floor(data.length / 512 / 4) * 4);
  for (let offset = 0; offset < data.length; offset += stride) {
    hash ^= Math.round(luminance(data, offset));
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function analyzeImageData({ width, height, data }) {
  if (!width || !height || !data?.length) throw new Error('Image data is empty.');

  const pixelCount = width * height;
  let luminanceTotal = 0;
  let darkPixels = 0;
  let sharpnessTotal = 0;
  let sharpnessSamples = 0;

  for (let pixel = 0; pixel < pixelCount; pixel += 1) {
    const offset = pixel * 4;
    const value = luminance(data, offset);
    luminanceTotal += value;
    if (value < 48) darkPixels += 1;

    const x = pixel % width;
    const y = Math.floor(pixel / width);
    if (x + 1 < width) {
      sharpnessTotal += Math.abs(value - luminance(data, offset + 4));
      sharpnessSamples += 1;
    }
    if (y + 1 < height) {
      sharpnessTotal += Math.abs(value - luminance(data, offset + width * 4));
      sharpnessSamples += 1;
    }
  }

  const averageLuminance = luminanceTotal / pixelCount;
  const darkPixelRatio = darkPixels / pixelCount;
  const sharpness = sharpnessSamples ? sharpnessTotal / sharpnessSamples : 0;

  return {
    width,
    height,
    averageLuminance: Number(averageLuminance.toFixed(2)),
    darkPixelRatio: Number(darkPixelRatio.toFixed(4)),
    sharpness: Number(sharpness.toFixed(2)),
    fingerprint: fingerprintPixels(data),
    warnings: [
      ...(Math.min(width, height) < 600 ? ['low-resolution'] : []),
      ...(averageLuminance < 55 || darkPixelRatio > 0.65 ? ['too-dark'] : []),
      ...(sharpness < 6 ? ['possibly-blurry'] : []),
    ],
  };
}

export function createPhotoRecord({
  id,
  name,
  type,
  size,
  width,
  height,
  originalUrl,
  now = new Date().toISOString(),
}) {
  return {
    id,
    createdAt: now,
    original: {
      name,
      type,
      size,
      width,
      height,
      url: originalUrl,
    },
    variants: [],
    approvedVariantId: null,
  };
}

function createCanvas(width, height, canvasFactory) {
  if (canvasFactory) return canvasFactory(width, height);
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

async function canvasBlob(canvas, type, quality) {
  if (typeof canvas.convertToBlob === 'function') return canvas.convertToBlob({ type, quality });
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Could not encode image.')), type, quality);
  });
}

export async function processPhoto(file, transforms = {}, {
  decode = (input) => createImageBitmap(input),
  canvasFactory,
  outputType = 'image/jpeg',
  quality = 0.9,
} = {}) {
  const bitmap = await decode(file);
  const normalized = normalizeTransforms(transforms);
  const crop = computeCropPixels(bitmap.width, bitmap.height, normalized.crop);
  const rotated = normalized.rotation === 90 || normalized.rotation === 270;
  const outputWidth = rotated ? crop.height : crop.width;
  const outputHeight = rotated ? crop.width : crop.height;
  const canvas = createCanvas(outputWidth, outputHeight, canvasFactory);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('2D canvas is unavailable.');

  context.save();
  context.translate(outputWidth / 2, outputHeight / 2);
  context.rotate(normalized.rotation * Math.PI / 180);
  const drawWidth = rotated ? outputHeight : outputWidth;
  const drawHeight = rotated ? outputWidth : outputHeight;
  context.drawImage(
    bitmap,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    -drawWidth / 2,
    -drawHeight / 2,
    drawWidth,
    drawHeight,
  );
  context.restore();

  const imageData = context.getImageData(0, 0, outputWidth, outputHeight);
  imageData.data.set(applyToneToPixels(imageData.data, normalized));
  context.putImageData(imageData, 0, 0);
  bitmap.close?.();

  return {
    blob: await canvasBlob(canvas, outputType, quality),
    width: outputWidth,
    height: outputHeight,
    transforms: normalized,
    quality: analyzeImageData(imageData),
  };
}
