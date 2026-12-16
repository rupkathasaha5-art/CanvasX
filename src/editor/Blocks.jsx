import { BookOpen, Contact, IdCard, Images, PanelBottom, UserRound } from 'lucide-react';
import { definitions, safeLink } from '../../shared/blocks.js';
import { useContext } from 'react';
import { Editing, Text } from './RichText.jsx';

function Art({ scene, photo }) {
  if (photo) return <img src={'/api/images/' + photo.id} alt={photo.alt} draggable={false}
    className="folio-photo" style={{ width: photo.width + '%',
      marginLeft: photo.align === 'left' ? 0 : 'auto', marginRight: photo.align === 'right' ? 0 : 'auto' }}/>;
  if (scene === 'None') return null;
  return <svg className="folio-art" viewBox="0 0 320 240" role="img" aria-label={scene}>
    {scene === 'Orbit' ? <>
      <path fill="#34335f" d="M0 0h320v240H0z"/>
      <circle fill="#f0b684" cx="158" cy="120" r="66"/>
      {[0, 1, 2].map(i => <ellipse key={i} transform="rotate(-28 160 120)" fill="none" stroke="#faf2cc" strokeWidth="3" cx="160" cy="120" rx={119 + i*10} ry={27+i*6}/>)}
      <circle fill="#eee2ff" cx="56" cy="58" r="14"/>
    </> : <>
      <path fill="#fedeb1" d="M0 0h320v240H0z"/>
      <circle fill="#ff9153" cx="199" cy="88" r="52"/>
      <path fill="#94b4a1" d="m0 142 83-88 71 82 47-35 22 10 53-43 44 44v128H0z"/>
      <path fill="#427f73" d="m0 99 69 32 44-13 74 49 133-59v132H0z"/>
      <path fill="#164643" d="M0 142Q95 221 320 139V240H0Z"/>
      {scene === 'Forest' && [10,42,97,224,280,310].map((x,i) =>
        <path key={x} transform={`translate(${x} 194) scale(${.65 + (i%3)*.25})`} fill="#103936" d="M0-124 -20-65 -10-70 -34-15 -4-18 -4 18 4 18 4-18 34-15 10-70 20-65Z"/>)}
      <path fill="#87c4b9" d="M81 240Q247 203 126 195L217 193Q186 198 222 204T228 240Z"/>
    </>}
  </svg>;
}

function PortfolioLink({ href, children }) {
  const editing = useContext(Editing);
  return <a href={href} tabIndex={editing ? -1 : undefined}>{children}</a>;
}

function Links({ items }) {
  return items.map(({ label, url }, index) => safeLink(url)
    ? <PortfolioLink key={index} href={url}>{label || url}</PortfolioLink> : <span key={index}>{label}</span>);
}

function Hero({ name, title, introduction, illustration, photo, buttons }) {
  return <div className="folio-hero"><div>
    <Text tag="small" field="title">{title}</Text><Text tag="h1" field="name">{name}</Text>
    <Text field="introduction">{introduction}</Text><Links items={buttons}/>
  </div><Art scene={illustration} photo={photo}/></div>;
}
function About({ heading, biography, education, experience, researchInterests }) {
  return <><Text tag="h2" field="heading">{heading}</Text><Text field="biography">{biography}</Text>
    {Object.entries({ education, experience, researchInterests })
      .map(([key, value]) => value && <div key={key} className="mt-4"><strong>
        {{ education: 'Education', experience: 'Experience', researchInterests: 'Research interests' }[key]}
      </strong><Text field={key}>{value}</Text></div>)}</>;
}
function Publications({ heading, publications }) {
  return <><Text tag="h2" field="heading">{heading}</Text>{publications.map((item, i) =>
    <article key={i}><strong>{safeLink(item.url) ? <PortfolioLink href={item.url}>{item.title}</PortfolioLink> : item.title}</strong>
      <p>{[item.authors, item.venue, item.year].filter(Boolean).join(' · ')}</p></article>)}</>;
}
function Gallery({ heading, images }) {
  return <><Text tag="h2" field="heading">{heading}</Text><div className="folio-images">{images.map((image, i) =>
    <figure key={i}><Art scene={image.illustration} photo={image.photo}/><figcaption>{image.caption}</figcaption></figure>)}</div></>;
}
function ContactInfo({ heading, email, links }) {
  return <><Text tag="h2" field="heading">{heading}</Text>{email && <PortfolioLink href={'mailto:' + email}>{email}</PortfolioLink>}<Links items={links}/></>;
}
function Footer({ organization, copyright, links }) {
  return <><Text field="organization">{organization}</Text><Text field="copyright">{copyright}</Text><Links items={links}/></>;
}

export const registry = Object.entries({ hero: [Hero, IdCard], about: [About, UserRound],
  publications: [Publications, BookOpen], gallery: [Gallery, Images],
  contact: [ContactInfo, Contact], footer: [Footer, PanelBottom] })
  .map(([type, [View, Icon]]) => ({ type, View, Icon, ...definitions[type] }));

export const lookup = type => registry.find(item => item.type === type);

export function Block({ block }) {
  const View = lookup(block.type)?.View;
  if (!View) return <p>Unsupported section: {block.type}</p>;
  const { color, background, align, font, leading } = block.style;
  return <div className="folio" data-font={font} style={{ color, backgroundColor: background, textAlign: align, lineHeight: leading,
    padding: `min(${block.layout.padding}px, 8cqi)` }}>
    <View {...block.content}/>
  </div>;
}
