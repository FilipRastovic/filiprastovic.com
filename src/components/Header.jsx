import { Animator, Animated, Text, fade, transition } from '@arwes/react'
import { Link } from 'react-router-dom'
import { colors, fonts } from '../theme.js'
import HudButton from './hud/HudButton.jsx'

const UPWORK_URL = 'https://www.upwork.com/freelancers/~017e91531bd8f328c4'

const CONTACT_EMAIL = 'filiporastovic@gmail.com'

const clientLogos = [
  ['google', 'Google'],
  ['johnson-johnson', 'Johnson & Johnson'],
  ['linjer', 'LINJER'],
  ['tipalti', 'Tipalti'],
  ['shoplc', 'Shop LC'],
  ['dns-filter', 'DNSFilter'],
  ['bending-spoons', 'Bending Spoons'],
  ['treedom', 'Treedom'],
  ['curex', 'Curex'],
  ['trade', 'Trade'],
  ['vision-pro', 'Visio Pro'],
  ['australian-museum', 'Australian Museum'],
  ['mr-draper', 'Mr Draper'],
  ['last-object', 'Last Object'],
  ['concept3d', 'Concept3D'],
  ['bubblegum-search', 'Bubblegum Search'],
  ['greater-leads', 'Greater Leads'],
  ['growth-steps', 'Growth Steps'],
  ['lunchbox-io', 'LunchBox.io'],
  ['comp-science', 'Comp Science'],
  ['velo', 'Velo'],
  ['partekk', 'Partekk'],
  ['bunkervfx', 'BunkerVFX'],
  ['longveity-box', 'Longevity Box'],
  ['reno-assistance', 'Reno Assistance'],
].map(([file, name]) => ({ name, src: `/images/clients/${file}.svg` }))

export default function Header() {
  return (
    <header className="header-root" style={{ marginBottom: '5rem' }}>
      <style>{`
        @media (max-width: 600px) {
          .header-root { margin-top: -90px; position: relative; z-index: 2; }
          .header-intro { background: rgba(2,10,10,0.88) !important; padding: 1rem !important; gap: 1.25rem !important; margin-bottom: 1rem !important; flex-wrap: nowrap !important; }
          .header-photo { width: 90px !important; height: 90px !important; box-shadow: 0 0 24px rgba(0,200,160,0.4) !important; }
          .header-name { font-size: clamp(1.1rem, 5.4vw, 1.5rem) !important; margin-bottom: 0.25rem !important; }
          .header-subtitle { font-size: 13px !important; }
        }
      `}</style>
      <div className="header-intro" style={{ display: 'flex', alignItems: 'center', gap: '3rem', marginBottom: '2.5rem', flexWrap: 'wrap' }}>
        <Animator>
          <Animated animated={[fade(), transition('scale', 0.9, 1)]}>
            <div className="header-photo" style={{
              width: '200px',
              height: '200px',
              borderRadius: '50%',
              border: `3px solid ${colors.primary}`,
              overflow: 'hidden',
              flexShrink: 0,
              boxShadow: `0 0 60px ${colors.primaryDim}`,
            }}>
              <picture>
                <source srcSet="/images/filip.webp" type="image/webp" />
                <img
                  src="/images/filip.png"
                  alt="Filip Rastovic"
                  width="200" height="200"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  fetchPriority="high"
                />
              </picture>
            </div>
          </Animated>
        </Animator>

        <div>
          <Animator>
            <Text
              as="h1"
              manager="decipher"
              className="header-name"
              style={{
                fontFamily: fonts.display,
                fontSize: 'clamp(2.2rem, 5.5vw, 3.6rem)',
                fontWeight: 700,
                color: colors.primary,
                letterSpacing: '0.02em',
                textShadow: '0 0 24px hsl(165 100% 50% / 30%)',
                lineHeight: 1.0,
                marginBottom: '0.75rem',
              }}
            >
              Filip Rastovic
            </Text>
          </Animator>
          <Animator>
            <Animated animated={[fade()]}>
              <span className="header-subtitle" style={{
                fontFamily: "'Share Tech Mono', monospace",
                fontSize: '17px',
                color: colors.textMuted,
                letterSpacing: '0.04em',
              }}>
                Software Engineer · Novi Sad, Serbia
              </span>
            </Animated>
          </Animator>
        </div>
      </div>

      <Animator>
        <Animated animated={[fade()]}>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '2.25rem' }}>
            {['Shopify Consultant', 'Full-Stack Web Developer', 'E-Commerce Solutions Architect'].map(role => (
              <span key={role} style={{
                fontFamily: "'Share Tech Mono', monospace",
                fontSize: '13px',
                fontWeight: 700,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: colors.secondary,
                border: `1px solid ${colors.primaryMuted}`,
                padding: '8px 18px',
                background: 'rgba(0,200,180,0.05)',
              }}>
                {role}
              </span>
            ))}
          </div>
        </Animated>
      </Animator>

      <Animator>
        <Animated animated={[fade()]}>
          <p style={{ fontSize: 'clamp(15px, 4vw, 19px)', lineHeight: 1.85, color: colors.text, maxWidth: '720px' }}>
            My name is Filip and this is my personal website where I share my work. It's mostly software, but
            there's some interesting photos, 3D graphics and interactive Three.js scenes you'll find if you browse as well. I'm a{' '}
            <strong style={{ color: colors.primary }}>software engineer</strong> from{' '}
            <strong style={{ color: colors.primary }}>Novi Sad, Serbia</strong> with{' '}
            <strong style={{ color: colors.primary }}>10+ years of professional web development experience</strong>.
            As a remote freelancer I have had the pleasure to collaborate with{' '}
            <strong style={{ color: colors.primary }}>over 100 clients</strong> from around the globe (see the{' '}
            <Link to="/testimonials" style={{ color: colors.primary }}>testimonials page</Link> and my{' '}
            <a href={UPWORK_URL} target="_blank" rel="noopener noreferrer" style={{ color: colors.primary }}>Upwork profile</a>). My biggest clients were <strong style={{ color: colors.primary }}>Google</strong> and{' '}
            <strong style={{ color: colors.primary }}>Johnson &amp; Johnson</strong>.
          </p>
        </Animated>
      </Animator>

      <Animator>
        <Animated animated={[fade()]}>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '2rem' }}>
            <HudButton href={`mailto:${CONTACT_EMAIL}`} variant="primary">Get In Touch →</HudButton>
            <HudButton href="#projects">View Projects</HudButton>
          </div>
        </Animated>
      </Animator>

      <Animator>
        <Animated animated={[fade()]}>
          <div style={{ marginTop: '2.75rem' }}>
            <div style={{
              fontFamily: fonts.mono,
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
              color: colors.textMuted,
              marginBottom: '1rem',
            }}>
              Trusted by <span style={{ color: colors.primary }}>90+ companies</span> worldwide over the last 10 years
            </div>
            <div className="logo-marquee" style={{
              overflow: 'hidden',
              maskImage: 'linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)',
              WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)',
            }}>
              <div className="logo-track">
                {[...clientLogos, ...clientLogos].map((c, i) => (
                  <img
                    key={i}
                    src={c.src}
                    alt={i < clientLogos.length ? c.name : ''}
                    aria-hidden={i >= clientLogos.length}
                    title={c.name}
                    style={{ height: '22px', width: 'auto', flexShrink: 0, filter: 'brightness(0) invert(1)', opacity: 0.6 }}
                  />
                ))}
              </div>
            </div>
            <div className="proof-links">
              <Link to="/testimonials" className="proof-link">Read client reviews <span aria-hidden="true">→</span></Link>
              <a href={UPWORK_URL} target="_blank" rel="noopener noreferrer" className="proof-link">Upwork profile <span aria-hidden="true">↗</span></a>
            </div>
            <style>{`
              .proof-links { display: flex; flex-wrap: wrap; gap: 0.6rem 1.75rem; margin-top: 1.1rem; }
              .proof-link {
                font-family: ${fonts.mono}; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase;
                color: ${colors.primaryDim}; text-decoration: none;
                border-bottom: 1px solid hsl(165 80% 30% / 50%); padding-bottom: 2px;
                transition: color 0.2s, border-color 0.2s;
              }
              .proof-link:hover { color: ${colors.primary}; border-color: ${colors.primary}; opacity: 1; }
              .logo-track { display: flex; align-items: center; gap: 3rem; width: max-content; padding-right: 3rem; animation: logo-scroll 60s linear infinite; }
              .logo-marquee:hover .logo-track { animation-play-state: paused; }
              .logo-track img { transition: opacity 0.2s; }
              .logo-track img:hover { opacity: 1 !important; }
              @media (max-width: 600px) { .logo-track { gap: 2rem; padding-right: 2rem; } .logo-track img { height: 17px !important; } }
              @keyframes logo-scroll { from { transform: translateX(0) } to { transform: translateX(-50%) } }
              @media (prefers-reduced-motion: reduce) { .logo-track { animation: none; flex-wrap: wrap; width: auto; } .logo-track img[aria-hidden="true"] { display: none; } }
            `}</style>
          </div>
        </Animated>
      </Animator>
    </header>
  )
}
