import { useState } from 'react';
import { imageLimit, vercelImageLimit, imageTypes, illustrations } from '../../shared/blocks.js';
import { api } from '../api.js';

export function ImageInput({ values, change, projectId, setUploading }) {
  const [error, setError] = useState('');
  const { photo, ...original } = values;
  const adjust = (patch, group) => change({ ...values, photo: { ...photo, ...patch } }, group);

  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    const limit = import.meta.env.VITE_CANVASX_VERCEL === '1' ? vercelImageLimit : imageLimit;
    if (!imageTypes.includes(file.type) || !file.size || file.size > limit) {
      setError('Choose a JPEG, PNG or WebP up to ' + limit / 1048576 + ' MB.');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const { id } = await api('/projects/' + projectId + '/images', 'POST', file);
      change({ ...values, photo: { id, alt: '', width: photo?.width ?? 100, align: photo?.align ?? 'center' } });
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }
  return <div className="image-controls">
    {!photo && <label>Illustration<select value={values.illustration}
      onChange={e => change({ ...values, illustration: e.target.value })}>
      {illustrations.map(name => <option key={name}>{name}</option>)}
    </select></label>}
    <label>{photo ? 'Replace image' : 'Upload image'}
      <input type="file" accept={imageTypes.join(',')} onChange={upload}/>
    </label>
    {error && <p role="alert">{error}</p>}
    {photo && <>
      <label>Alternative text<input maxLength={500} value={photo.alt} onChange={e => adjust({ alt: e.target.value }, 'alt')}/></label>
      <label>Image width · {photo.width}%<input type="range" min="20" max="100" step="5"
        value={photo.width} onChange={e => adjust({ width: +e.target.value }, 'width')}/></label>
      <label>Image alignment<select value={photo.align} onChange={e => adjust({ align: e.target.value })}>
        {['left','center','right'].map(align => <option key={align}>{align}</option>)}
      </select></label>
      <button className="link" onClick={() => change(original)}>Remove upload</button>
    </>}
  </div>;
}
