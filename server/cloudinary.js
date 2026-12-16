import { v2 as cloudinary } from 'cloudinary';

// Provider messages can contain credentials, signatures or signed URLs.
// Only fixed categories may leave the adapter.
export function uploadFailure(error) {
  const status = error?.http_code ?? error?.error?.http_code;
  const message = error?.message ?? error?.error?.message ?? '';
  if (/invalid signature|invalid api.key|unknown api.key|invalid cloud.name/i.test(message) || status === 401) {
    return 'Cloudinary authentication failed. The site owner should check the upload credentials.';
  }
  if (status === 403) return 'Cloudinary denied permission to upload this image.';
  if (status === 420 || status === 429) return 'Cloudinary upload limit reached. Try again later.';
  if (status === 499 || status === 504) return 'Cloudinary upload timed out. Please retry.';
  if (status === 400) return 'Cloudinary rejected the upload. Check the image and upload settings.';
  if (error?.code === 'UNEXPECTED_IMAGE') return 'Cloudinary returned an unexpected image format or access type.';
  return 'Unable to complete the Cloudinary upload. Please try again.';
}

// Neither the credentials nor signed URLs are sent to the browser.
export function cloudinaryStorage(connection, sdk = cloudinary, download = fetch) {
  if (!connection) return null;
  const match = /^cloudinary:\/\/(\d+):([\w-]+)@([\w-]+)\/?$/.exec(connection.trim());
  if (!match) throw new Error('Invalid CLOUDINARY_URL. Check the Cloudinary API environment variable.');
  const [, api_key, api_secret, cloud_name] = match;
  const options = {
    cloud_name, api_key, api_secret, secure: true,
    type: 'authenticated', resource_type: 'image', timeout: 20000, signature_algorithm: 'sha256',
  };
  return {
    async upload(id, bytes) {
      const file = new File([bytes], 'image.webp', { type: 'image/webp' });
      const result = await sdk.uploader.upload(file, { ...options, public_id: id, overwrite: false });
      if (result.public_id !== id || result.type !== 'authenticated' || result.format !== 'webp') {
        throw Object.assign(new Error('Unexpected image upload response.'), { code: 'UNEXPECTED_IMAGE' });
      }
    },
    async read(id) {
      const url = sdk.url(id, { ...options, format: 'webp', sign_url: true });
      const response = await download(url, { redirect: 'error', signal: AbortSignal.timeout(20000) });
      if (!response.ok || response.headers.get('content-type') !== 'image/webp') {
        throw new Error('Image download failed.');
      }
      return Buffer.from(await response.arrayBuffer());
    },
    async remove(id) {
      const { result } = await sdk.uploader.destroy(id, { ...options, invalidate: true });
      if (!['ok', 'not found'].includes(result)) throw new Error('Image deletion failed.');
    },
  };
}
