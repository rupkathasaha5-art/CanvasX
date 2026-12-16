import { v2 as cloudinary } from 'cloudinary';

// Neither the credentials nor signed URLs are sent to the browser.
export function cloudinaryStorage(connection, sdk = cloudinary, download = fetch) {
  if (!connection) return null;
  const match = /^cloudinary:\/\/(\d+):([\w-]+)@([\w-]+)\/?$/.exec(connection.trim());
  if (!match) throw new Error('Invalid CLOUDINARY_URL. Check the Cloudinary API environment variable.');
  const [, api_key, api_secret, cloud_name] = match;
  const options = {
    cloud_name, api_key, api_secret, secure: true,
    type: 'authenticated', resource_type: 'image', timeout: 20000,
  };
  return {
    async upload(id, bytes) {
      const result = await sdk.uploader.upload(bytes, { ...options, public_id: id, overwrite: false });
      if (result.public_id !== id || result.type !== 'authenticated' || result.format !== 'webp') {
        throw new Error('Unexpected image upload response.');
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
