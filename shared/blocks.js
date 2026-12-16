const links = [{ label: 'Email me', url: 'mailto:elena@example.org' }];
export const illustrations = ['Forest', 'Mountains', 'Orbit', 'None'];

export const definitions = {
  hero: {
    name: 'Hero', background: '#e1efe6',
    content: {
      name: 'Dr. Elena Brooks', title: 'Professor of Ecology',
      introduction: 'I study how mountain forests adapt to a changing climate.',
      illustration: 'Forest', buttons: links,
    },
  },
  about: {
    name: 'About',
    content: {
      heading: 'About me', biography: 'My lab combines field observations with satellite imagery to study forest recovery after wildfires.',
      education: 'PhD in Ecology', experience: 'Director, Forest Resilience Lab',
      researchInterests: 'Forest dynamics, biodiversity, remote sensing',
    },
  },
  publications: {
    name: 'Publications', background: '#f7f6ef',
    content: {
      heading: 'Selected publications',
      publications: [
        { title: 'Mapping forest recovery from space', authors: 'E. Brooks, A. Patel', year: '2025', venue: 'Landscape Science', url: '' },
        { title: 'A decade of alpine field observations', authors: 'E. Brooks', year: '2024', venue: 'Forest Ecology', url: '' },
      ],
    },
  },
  gallery: {
    name: 'Gallery',
    content: { heading: 'Field notes', images: [
      { illustration: 'Mountains', caption: 'Alpine transects' },
      { illustration: 'Forest', caption: 'Forest survey' },
      { illustration: 'Orbit', caption: 'Satellite mapping' },
    ] },
  },
  contact: {
    name: 'Contact', background: '#e1efe6',
    content: { heading: 'Get in touch', email: 'elena@example.org', links: [{ label: 'Lab website', url: 'https://example.org' }] },
  },
  footer: {
    name: 'Footer', background: '#183e38', color: '#ffffff',
    content: { organization: 'Forest Resilience Lab', copyright: '© Elena Brooks', links },
  },
};

export function createBlock(type) {
  const def = definitions[type];
  return {
    id: crypto.randomUUID(), type, content: structuredClone(def.content),
    style: { color: def.color || '#183e38', background: def.background || '#ffffff', align: 'left' },
    layout: { width: 12, offset: 0, padding: 32 },
  };
}

export function safeLink(url) {
  return typeof url === 'string' && /^(https?:\/\/|mailto:)[^\s]+$/i.test(url);
}

function validFields(data, defaults) {
  return data && typeof data === 'object' && !Array.isArray(data)
    && Object.keys(data).length === Object.keys(defaults).length
    && Object.entries(defaults).every(([field, sample]) => {
      const value = data[field];
      if (Array.isArray(sample)) return Array.isArray(value) && value.length <= 100
        && value.every(item => validFields(item, sample[0]));
      if (typeof value !== 'string' || value.length > 4000) return false;
      if (field === 'illustration') return illustrations.includes(value);
      if (field === 'url') return !value || safeLink(value);
      if (field === 'email') return !value || /^[^\s@?]+@[^\s@?]+\.[^\s@?]+$/.test(value);
      return true;
    });
}

export function validBlock({ type, content, style, layout }) {
  if (!Object.hasOwn(definitions, type)) return true; // Retain unregistered data as opaque JSON.
  const color = value => typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value);
  return validFields(content, definitions[type].content)
    && color(style.color) && color(style.background) && ['left', 'center', 'right'].includes(style.align)
    && Number.isInteger(layout.width) && layout.width >= 4 && layout.width <= 12
    && Number.isInteger(layout.offset) && layout.offset >= 0 && layout.offset + layout.width <= 12
    && Number.isInteger(layout.padding) && layout.padding >= 8 && layout.padding <= 80;
}
