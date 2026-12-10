import { useRef } from 'react'
import { Animator, Animated, Text, fade, transition } from '@arwes/react'
import HudFrame from '../components/hud/HudFrame.jsx'
import SectionLabel from '../components/SectionLabel.jsx'
import { useInView } from '../components/hud/HudCard.jsx'
import { colors, fonts } from '../theme.js'

const favourites = [
  { slug: 'crime-and-punishment', title: 'Crime and Punishment', author: 'Fyodor Dostoevsky', year: 1866 },
  { slug: 'the-idiot', title: 'The Idiot', author: 'Fyodor Dostoevsky', year: 1869 },
  { slug: 'demons', title: 'Demons', author: 'Fyodor Dostoevsky', year: 1872 },
  { slug: 'brothers-karamazov', title: 'The Brothers Karamazov', author: 'Fyodor Dostoevsky', year: 1880 },
]

const shelves = [
  {
    label: 'Fiction',
    books: [
      { slug: 'brave-new-world', title: 'Brave New World', author: 'Aldous Huxley', year: 1932 },
      { slug: 'east-of-eden', title: 'East of Eden', author: 'John Steinbeck', year: 1952 },
      { slug: 'lord-of-the-rings', title: 'The Lord of the Rings', author: 'J.R.R. Tolkien', year: 1954 },
      { slug: 'androids', title: 'Do Androids Dream of Electric Sheep?', author: 'Philip K. Dick', year: 1968 },
      { slug: 'neuromancer', title: 'Neuromancer', author: 'William Gibson', year: 1984 },
    ],
  },
  {
    label: 'Tech & Media',
    books: [
      { slug: 'amusing-ourselves', title: 'Amusing Ourselves to Death', author: 'Neil Postman', year: 1985 },
      { slug: 'code', title: 'Code: The Hidden Language of Computer Hardware and Software', author: 'Charles Petzold', year: 1999 },
      { slug: 'antisocial-media', title: 'Antisocial Media', author: 'Siva Vaidhyanathan', year: 2018 },
      { slug: 'what-tech-calls-thinking', title: 'What Tech Calls Thinking', author: 'Adrian Daub', year: 2020 },
      { slug: 'simulacra-and-simulation', title: 'Simulacra and Simulation', author: 'Jean Baudrillard', year: 1981 },
    ],
  },
  {
    label: 'Society & Economics',
    books: [
      { slug: 'obedience', title: 'Obedience to Authority', author: 'Stanley Milgram', year: 1974 },
      { slug: 'guns-germs-steel', title: 'Guns, Germs, and Steel', author: 'Jared Diamond', year: 1997 },
      { slug: 'talking-to-my-daughter', title: 'Talking to My Daughter About the Economy', author: 'Yanis Varoufakis', year: 2013 },
      { slug: 'bullshit-jobs', title: 'Bullshit Jobs', author: 'David Graeber', year: 2018 },
      { slug: 'narrow-corridor', title: 'The Narrow Corridor', author: 'Daron Acemoglu & James A. Robinson', year: 2019 },
    ],
  },
  {
    label: 'Mind & Self',
    books: [
      { slug: 'republic', title: 'The Republic', author: 'Plato', year: 'c. 375 BC' },
      { slug: 'self-reliance', title: 'Self-Reliance', author: 'Ralph Waldo Emerson', year: 1841 },
      { slug: 'doors-of-perception', title: 'The Doors of Perception', author: 'Aldous Huxley', year: 1954 },
      { slug: 'influence', title: 'Influence', author: 'Robert Cialdini', year: 1984 },
      { slug: 'mastery', title: 'Mastery', author: 'Robert Greene', year: 2012 },
    ],
  },
]

function Book({ slug, title, author, year, featured }) {
  return (
    <Animator duration={{ enter: 0.6, exit: 0.2 }}>
      <Animated as="li" animated={[fade(), transition('y', 14, 0)]} className={`book${featured ? ' book--featured' : ''}`}>
        <HudFrame squareSize={featured ? 18 : 12} className="book-cover">
          <img
            src={`/images/books/${slug}.webp`}
            alt={`Cover of ${title} by ${author}`}
            loading="lazy"
            width={320}
            height={480}
          />
        </HudFrame>
        <span className="book-year">{year}</span>
        <span className="book-title">{title}</span>
        <span className="book-author">{author}</span>
      </Animated>
    </Animator>
  )
}

function Shelf({ label, books, featured, note }) {
  const ref = useRef(null)
  const inView = useInView(ref)
  return (
    <section ref={ref} className="shelf">
      <SectionLabel>{label}</SectionLabel>
      {note && <p className="shelf-note">{note}</p>}
      <Animator root active={inView} manager="stagger" combine duration={{ stagger: 0.08 }}>
        <ul className={`shelf-grid${featured ? ' shelf-grid--featured' : ''}`} style={{ '--n': books.length }}>
          {books.map(b => <Book key={b.slug} featured={featured} {...b} />)}
        </ul>
      </Animator>
    </section>
  )
}

export default function Bookshelf() {
  return (
    <div style={{ padding: '2.5rem max(1.5rem, calc((100% - 1000px)/2)) 4rem' }}>
      <Animator>
        <Text
          as="h1"
          manager="decipher"
          style={{
            fontFamily: fonts.display,
            letterSpacing: '0.04em',
            fontSize: 'clamp(1.35rem, 3.4vw, 1.9rem)',
            fontWeight: 700,
            color: colors.primary,
            marginBottom: '0.5rem',
          }}
        >
          Bookshelf
        </Text>
      </Animator>
      <p style={{ fontSize: '14px', color: colors.textMuted, marginBottom: '3rem', fontFamily: fonts.mono }}>
        Books I keep coming back to.
      </p>

      {shelves.filter(s => s.label !== 'Fiction').map(s => <Shelf key={s.label} {...s} />)}
      <Shelf label="Favourite Fiction" books={favourites} featured note="Dostoevsky's four big novels." />
      {shelves.filter(s => s.label === 'Fiction').map(s => <Shelf key={s.label} {...s} />)}

      <style>{`
        .shelf { margin-bottom: 4.5rem; }
        .shelf-note {
          font-family: ${fonts.mono};
          font-size: 13px;
          color: ${colors.accent};
          margin: -1rem 0 1.75rem;
          letter-spacing: 0.04em;
        }
        .shelf-grid {
          list-style: none;
          display: grid;
          grid-template-columns: repeat(var(--n), minmax(0, 1fr));
          gap: 2.5rem 1.75rem;
          max-width: calc(var(--n) * 190px);
        }
        .shelf-grid--featured { max-width: none; gap: 2.5rem 2.25rem; }
        .book { display: flex; flex-direction: column; }
        .book-cover { margin-bottom: 0.9rem; transition: transform 0.3s, filter 0.3s; }
        .book-cover img {
          display: block;
          width: 100%;
          height: auto;
          aspect-ratio: 2 / 3;
          object-fit: cover;
          filter: brightness(0.92) contrast(1.05);
          transition: filter 0.3s;
        }
        .book:hover .book-cover { transform: translateY(-4px); filter: drop-shadow(0 0 12px hsl(165 100% 50% / 25%)); }
        .book:hover .book-cover img { filter: brightness(1.02) contrast(1.05); }
        .book-year {
          font-family: ${fonts.mono};
          font-size: 11.5px;
          letter-spacing: 0.14em;
          color: ${colors.primaryDim};
          margin-bottom: 0.3rem;
        }
        .book-title {
          font-family: ${fonts.body};
          font-size: 15.5px;
          font-weight: 700;
          line-height: 1.3;
          color: ${colors.text};
        }
        .book-author {
          font-family: ${fonts.body};
          font-size: 14px;
          color: ${colors.textMuted};
          margin-top: 0.2rem;
        }
        .book--featured .book-title { font-size: 18px; }
        .book--featured .book-cover { --arwes-frames-line-color: ${colors.accent}; }
        .book--featured .book-year { color: ${colors.accent}; opacity: 0.8; }
        @media (max-width: 700px) {
          .shelf-grid, .shelf-grid--featured { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2rem 1.25rem; }
          .book--featured .book-title { font-size: 16px; }
        }
      `}</style>
    </div>
  )
}
