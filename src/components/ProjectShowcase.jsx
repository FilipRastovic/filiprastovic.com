import { useRef } from 'react'
import {
  Animator, Animated, Text, FrameKranox, FrameCorners, FrameUnderline, GridLines, Dots, Illuminator,
  useFrameAssembler, styleFrameClipKranox, fade, transition,
} from '@arwes/react'
import SectionLabel from './SectionLabel.jsx'
import { useInView } from './hud/HudCard.jsx'
import { colors, fonts } from '../theme.js'

const projects = [
  {
    href: 'https://stargazerstudio.net/portfolio',
    cover: 'web-development',
    label: 'Web Development Portfolio',
    type: 'Client work',
    description: 'Shopify stores, headless builds and platform migrations delivered for clients through Stargazer Studio.',
  },
  {
    href: 'https://stargazerstudio.net/case-studies',
    cover: 'case-studies',
    label: 'Case Studies (CRO)',
    type: 'Conversion optimization',
    description: 'A/B tests and UX experiments with the results and the reasoning behind each one.',
  },
  {
    href: 'https://rezonanca.art/',
    cover: 'rezonanca',
    label: 'Rezonanca',
    type: 'Generative art',
    description: 'Art prints where every piece is written in JavaScript, then printed on demand and shipped worldwide.',
  },
  {
    href: 'https://www.newgrounds.com/portal/view/713592',
    cover: 'trial-and-terror',
    label: 'Trial And Terror',
    type: 'Video game',
    description: 'A Unity game built with a friend and published on Newgrounds.',
  },
  {
    href: 'https://pdfflipbook.app/',
    cover: 'pdf-flipbook',
    label: 'PDF Flipbook',
    type: 'Shopify app',
    description: 'Turns PDF catalogues and lookbooks into interactive flipbooks inside Shopify stores.',
  },
  {
    href: 'https://www.behance.net/rastovicfilip',
    cover: '3d-art',
    label: '3D Art Portfolio',
    type: '3D art',
    description: 'Cinema 4D renders, 3D artwork and interactive Three.js / WebGL scenes.',
  },
  {
    href: 'https://filiprastovic.itch.io/leap-of-faith',
    cover: 'leap-of-faith',
    label: 'Leap of Faith',
    type: 'Student game · 2016',
    description: 'A minimalist 2D memory puzzle game, self-published on itch.io.',
  },
]

const KRANOX = { squareSize: 18, strokeWidth: 1.5, smallLineLength: 18, largeLineLength: 90 }
const panelClip = styleFrameClipKranox(KRANOX)

const host = href => new URL(href).hostname.replace(/^www\./, '')

// The panel frame draws its own lines in (Arwes frame assembler) when the row scrolls into view.
function PanelFrame() {
  const ref = useRef(null)
  useFrameAssembler(ref)
  return <FrameKranox elementRef={ref} animated bgStrokeWidth={1} {...KRANOX} />
}

function ShotFrame() {
  const ref = useRef(null)
  useFrameAssembler(ref)
  return <FrameCorners elementRef={ref} animated strokeWidth={2} cornerLength={22} />
}

function ProjectRow({ index, href, label, type, description, cover }) {
  const ref = useRef(null)
  const inView = useInView(ref)
  const flip = index % 2 === 1
  const num = String(index + 1).padStart(2, '0')
  return (
    <li ref={ref} className={`project-row${flip ? ' project-row--flip' : ''}`}>
      <Animator root active={inView} manager="stagger" combine duration={{ stagger: 0.14 }}>
        <a href={href} target="_blank" rel="noopener noreferrer" className="project-link" aria-label={`${label}: ${description} (opens in new tab)`}>
          <Animator duration={{ enter: 0.9, exit: 0.3 }}>
            <PanelFrame />
          </Animator>
          <span className="project-bg" style={{ clipPath: panelClip }} aria-hidden="true">
            <Animator duration={{ enter: 0.8, interval: 8 }}>
              <GridLines lineColor="hsl(165 80% 40% / 9%)" distance={36} />
              <Dots color="hsl(165 80% 50% / 14%)" distance={36} size={1.5} />
            </Animator>
            <Illuminator color="hsl(165 100% 50% / 10%)" size={520} />
          </span>
          <span className="project-inner">
            <Animator duration={{ enter: 0.8, exit: 0.2 }}>
              <Animated as="span" className="project-media" animated={[fade(), transition('x', flip ? 30 : -30, 0)]}>
                <span className="project-shot">
                  <Animator duration={{ enter: 1 }}>
                    <ShotFrame />
                  </Animator>
                  <span className="project-screen">
                    <img
                      src={`/images/projects/${cover}-640.webp`}
                      srcSet={`/images/projects/${cover}-640.webp 640w, /images/projects/${cover}-1280.webp 1280w`}
                      sizes="(max-width: 900px) 100vw, 640px"
                      alt=""
                      loading="lazy"
                      width={1280}
                      height={720}
                    />
                    <span className="project-scan" aria-hidden="true" />
                  </span>
                </span>
              </Animated>
            </Animator>
            <Animator duration={{ enter: 0.6, exit: 0.2 }}>
              <Animated as="span" className="project-text" animated={[fade(), transition('y', 14, 0)]}>
                <span className="project-num" aria-hidden="true">{num}</span>
                <span className="project-meta">
                  <span className="project-tag">PRJ.{num}</span>
                  <span className="project-type">{type}</span>
                </span>
                <Animator>
                  <Text as="span" manager="decipher" className="project-title">{label}</Text>
                </Animator>
                <span className="project-desc">{description}</span>
                <span className="project-cta" aria-hidden="true">
                  <Animator>
                    <FrameUnderline animated strokeWidth={1.5} squareSize={10} />
                  </Animator>
                  <span className="project-cta-label">Open {host(href)}</span>
                  <span className="project-arrow">↗</span>
                </span>
              </Animated>
            </Animator>
          </span>
        </a>
      </Animator>
    </li>
  )
}

export default function ProjectShowcase() {
  return (
    <section id="projects" className="projects-wide">
      <SectionLabel>Projects</SectionLabel>
      <ul className="project-list">
        {projects.map((p, i) => <ProjectRow key={p.href} index={i} {...p} />)}
      </ul>
      <style>{`
        .projects-wide {
          --w: min(1180px, calc(100vw - 3rem));
          width: var(--w);
          margin: 0 0 6rem calc(50% - var(--w) / 2);
        }
        .project-list { list-style: none; display: flex; flex-direction: column; gap: 3.5rem; margin-top: 2.5rem; }
        .project-link {
          position: relative;
          display: block;
          color: inherit;
          text-decoration: none;
          --arwes-frames-bg-color: hsl(180 60% 5% / 70%);
          --arwes-frames-bg-stroke: hsl(165 80% 30% / 30%);
          --arwes-frames-line-color: hsl(165 80% 38%);
          --arwes-frames-deco-color: ${colors.primary};
          --arwes-frames-line-filter: drop-shadow(0 0 3px hsl(165 100% 50% / 45%));
        }
        a.project-link:hover { opacity: 1; }
        .project-link:hover, .project-link:focus-visible {
          --arwes-frames-line-color: ${colors.primary};
          --arwes-frames-bg-color: hsl(175 70% 7% / 80%);
          --arwes-frames-line-filter: drop-shadow(0 0 7px hsl(165 100% 50% / 75%));
        }
        .project-link:focus-visible { outline: 1px dashed ${colors.primary}; outline-offset: 6px; }
        .project-bg { position: absolute; inset: 0; overflow: hidden; pointer-events: none; }
        .project-inner {
          position: relative;
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
          align-items: center;
          column-gap: 3.5rem;
          padding: 2.75rem 3rem;
        }
        .project-row--flip .project-inner { grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr); }
        .project-row--flip .project-media { order: 2; }
        .project-media { display: block; }
        .project-shot {
          position: relative; display: block; padding: 10px;
          --arwes-frames-line-color: ${colors.primary};
          --arwes-frames-bg-color: transparent;
        }
        .project-screen { position: relative; display: block; overflow: hidden; background: #000; }
        .project-screen img {
          display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; object-fit: cover;
          filter: brightness(0.85) saturate(0.9);
          transition: filter 0.4s, transform 0.8s ease-out;
        }
        .project-screen::after {
          content: ''; position: absolute; inset: 0; pointer-events: none;
          background:
            repeating-linear-gradient(0deg, hsl(0 0% 0% / 18%) 0 1px, transparent 1px 3px),
            linear-gradient(180deg, hsl(165 100% 50% / 6%), transparent 40%);
          opacity: 0.5; transition: opacity 0.4s;
        }
        .project-scan {
          position: absolute; left: 0; right: 0; top: -25%; height: 25%; pointer-events: none;
          background: linear-gradient(180deg, transparent, hsl(165 100% 60% / 14%), transparent);
          animation: project-scan 4.5s linear infinite;
        }
        @keyframes project-scan { from { top: -25% } to { top: 100% } }
        .project-link:hover .project-screen img { filter: brightness(1.03) saturate(1.05); transform: scale(1.03); }
        .project-link:hover .project-screen::after { opacity: 0.15; }
        .project-text { position: relative; display: flex; flex-direction: column; }
        .project-num {
          position: absolute; top: -4.6rem; right: 0;
          font-family: ${fonts.display}; font-size: 76px; font-weight: 700; line-height: 1;
          color: transparent; -webkit-text-stroke: 1px hsl(165 80% 40% / 35%);
          pointer-events: none; transition: -webkit-text-stroke-color 0.3s;
        }
        .project-link:hover .project-num { -webkit-text-stroke-color: hsl(165 100% 50% / 60%); }
        .project-meta { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem; }
        .project-tag {
          font-family: ${fonts.mono}; font-size: 11px; letter-spacing: 0.12em;
          color: ${colors.bg}; background: ${colors.primary}; padding: 2px 7px;
          clip-path: polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%);
        }
        .project-type {
          font-family: ${fonts.mono}; font-size: 11.5px; letter-spacing: 0.16em;
          text-transform: uppercase; color: ${colors.textMuted};
        }
        .project-title {
          font-family: ${fonts.display};
          font-size: clamp(20px, 2vw, 27px);
          font-weight: 700; letter-spacing: 0.03em; line-height: 1.25;
          color: ${colors.text};
          transition: color 0.25s, text-shadow 0.25s;
        }
        .project-link:hover .project-title { color: ${colors.primary}; text-shadow: 0 0 12px hsl(165 100% 50% / 45%); }
        .project-desc {
          font-family: ${fonts.body}; font-size: 16px; line-height: 1.65;
          color: ${colors.textMuted}; margin-top: 1rem; max-width: 30rem;
        }
        .project-cta {
          position: relative; align-self: flex-start;
          display: inline-flex; align-items: center; gap: 0.6rem;
          margin-top: 1.75rem; padding: 0.55rem 0.9rem 0.6rem;
          font-family: ${fonts.mono}; font-size: 12.5px; letter-spacing: 0.1em; text-transform: uppercase;
          color: ${colors.primary};
          --arwes-frames-bg-color: hsl(165 100% 50% / 6%);
          --arwes-frames-line-color: ${colors.primary};
          transition: --arwes-frames-bg-color 0.3s;
        }
        .project-cta-label, .project-arrow { position: relative; }
        .project-arrow { display: inline-block; transition: transform 0.25s; }
        .project-link:hover .project-cta { --arwes-frames-bg-color: hsl(165 100% 50% / 16%); }
        .project-link:hover .project-arrow { transform: translate(3px, -3px); }
        @media (prefers-reduced-motion: reduce) {
          .project-scan { animation: none; display: none; }
        }
        @media (max-width: 900px) {
          .project-inner, .project-row--flip .project-inner { grid-template-columns: minmax(0, 1fr); row-gap: 1.75rem; padding: 2rem 1.75rem 2.25rem; }
          .project-row--flip .project-media { order: 0; }
          .project-num { display: none; }
        }
        @media (max-width: 600px) {
          .projects-wide { --w: 100%; margin-left: 0; margin-bottom: 4rem; }
          .project-list { gap: 2.25rem; margin-top: 2rem; }
          .project-inner, .project-row--flip .project-inner { padding: 1.5rem 1.1rem 1.75rem; }
          .project-shot { padding: 7px; }
          .project-title { font-size: 19px; }
          .project-desc { font-size: 15px; }
        }
      `}</style>
    </section>
  )
}
