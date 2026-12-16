import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, ChevronLeft, ChevronRight, FolderOpen, Leaf, LockKeyhole, Menu, PanelsTopLeft, X } from 'lucide-react';
import { Brand } from './Brand.jsx';
import { Landscape } from './Landscape.jsx';

const samples = [
  ['Elena Brooks', 'Forest ecologist', 'I study how forests recover from wildfires and what makes mountain ecosystems resilient.'],
  ['Arun Patel', 'Climate scientist', 'I trace the history of mountain glaciers to understand the future of water supplies.'],
  ['Nora Lee', 'Conservation biologist', 'I research the migration routes that connect birds to their changing habitats.'],
];

function Examples() {
  const [index, setIndex] = useState(0);
  const [name, field, bio] = samples[index];
  return <section id="examples" className="examples" aria-label="Example portfolios">
    <div className={'browser sample-' + index} aria-live="polite">
      <div className="chrome"><i/><i/><i/><span><LockKeyhole size={12}/>{name.replace(' ', '').toLowerCase()}.edu</span></div>
      <div className="sample-nav"><strong><Leaf/> Dr. {name}</strong><span className="tracking-wide [word-spacing:1rem]">About Research Publications Contact</span></div>
      <div className="sample-body">
        <div><small>{field}</small><h2>Dr. {name}</h2><p>{bio}</p><b>My research <ArrowUpRight size={16}/></b></div>
        <Landscape/>
      </div>
    </div>
    <div className="controls">
      <button aria-label="Previous example" onClick={() => setIndex((index + samples.length - 1) % samples.length)}><ChevronLeft/></button>
      <span>Example {index + 1} of {samples.length}</span>
      <button aria-label="Next example" onClick={() => setIndex((index + 1) % samples.length)}><ChevronRight/></button>
    </div>
  </section>;
}

function Star({ className }) {
  return <svg className={'star ' + className} viewBox="0 0 80 80" aria-hidden="true">
    <path fill="currentColor" d="M40 0Q43 37 80 40Q43 43 40 80Q37 43 0 40Q37 37 40 0"/>
  </svg>;
}

export function Landing({ user }) {
  const [open, setOpen] = useState(false);
  const navigation = useRef(null);
  const toggle = useRef(null);
  useEffect(() => {
    if (open) navigation.current.querySelector('a').focus();
  }, [open]);
  const start = user ? '/dashboard' : '/register';
  return <div className="landing">
    <header className="wrap bar" onKeyDown={event => {
      if (open && event.key === 'Escape') {
        setOpen(false);
        toggle.current.focus();
      }
    }} onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <Brand/>
      <nav ref={navigation} id="navigation" className={open ? 'expanded' : ''} onClick={() => setOpen(false)}>
        <a href="#examples">Examples</a><a href="#features">Features</a><a href="#faq">FAQ</a>
      </nav>
      <div className="row">
        {!user && <a href="/login">Log in</a>}
        <a className="btn" href={start}>{user ? 'Dashboard' : 'Get started'} <ArrowRight/></a>
        <button ref={toggle} className="menu" aria-label="Toggle navigation" aria-controls="navigation"
          aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
      </div>
    </header>
    <main>
      <div className="wash">
        <section className="intro">
          <Star className="one"/><Star className="two"/><Star className="three"/>
          <h1>Your academic portfolio,<br/><em>beautifully simple.</em></h1>
          <p>Bring your research, publications, and experience together on one personal website. No coding required.</p>
          <div className="row justify-center">
            <a className="btn" href={start}>{user ? 'Open dashboard' : 'Create your portfolio'} <ArrowRight/></a>
            <a className="btn secondary" href="#examples">View examples</a>
          </div>
        </section>
        <Examples/>
      </div>
      <section className="wrap benefits" id="features">
        <h2>One home for your work</h2>
        <div className="grid gap-8 md:grid-cols-3">
          <article><PanelsTopLeft/><h3>Portfolio projects</h3><p>Keep separate portfolios for teaching, research, and applications in one workspace.</p></article>
          <article><BookOpen/><h3>Academic sections</h3><p>Explore examples that put your research interests and publications front and center.</p></article>
          <article><FolderOpen/><h3>Saved across devices</h3><p>Log in on another device to pick up your most recent project.</p></article>
        </div>
      </section>
      <section id="faq" className="faq">
        <h2>Frequently asked questions</h2>
        <details><summary>Who is CanvasX for?</summary><p>CanvasX is designed for researchers, professors, and academics who want a personal website.</p></details>
        <details><summary>Can I download my portfolio?</summary><p>Yes. Preview your portfolio at three screen sizes, then export one HTML file with your images, fonts, and styles. You can open it offline.</p></details>
        <details><summary>Are my projects public?</summary><p>No. Only you can access your saved projects when signed in.</p></details>
      </section>
    </main>
    <footer className="wrap bar"><Brand/><a href="#examples">View examples ↑</a></footer>
  </div>;
}
