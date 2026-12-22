import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import birthdays from '../../assets/birthdays.jpg'
import dietary from '../../assets/dietary.jpg'
import heroChicken from '../../assets/hero-chicken.jpg'
import heroPastaBake from '../../assets/hero-pasta-bake.jpg'
import heroPlatter from '../../assets/hero-platter.jpg'
import parties from '../../assets/parties.jpg'
import workEvents from '../../assets/work-events.jpg'
import Icon from '../../components/Icon.tsx'
import SiteFooter from '../../components/SiteFooter.tsx'
import SiteHeader from '../../components/SiteHeader.tsx'
import { useApi, type Menu } from '../../lib/api.ts'
import { formatMoney } from '../../lib/format.ts'
import Faq from './Faq.tsx'
import QuoteCalculator from './QuoteCalculator.tsx'
import WeeklyDrop from './WeeklyDrop.tsx'
import './home.css'

const photo = (url: string) => ({ '--photo': `url(${url})` })

// Stays true until the site is refreshed, so the entrance plays once per visit.
let opened = false

function Home() {
  const { data, failed, reload } = useApi<Menu>('/api/menu')
  const [opening] = useState(() => !opened)
  useEffect(() => {
    opened = true
  }, [])
  const tiers = data?.tiers ?? []
  const first = tiers.at(0)
  const last = tiers.at(-1)
  const lowestPrice = last && formatMoney(last.price_per_head_cents)

  const steps = [
    {
      title: 'Choose your guests',
      text:
        first && lowestPrice
          ? `Your price per head drops as the event grows, from ${formatMoney(first.price_per_head_cents)} down to ${lowestPrice}.`
          : 'Your price per head drops as the event grows.',
    },
    {
      title: 'Tell us the details',
      text: 'Date, time, occasion, pickup or delivery, and any dietary needs.',
    },
    {
      title: 'We confirm by email',
      text: `Final menu and price, pay the ${data?.deposit_percent ? `${data.deposit_percent}% ` : ''}deposit, and you're booked.`,
    },
  ]

  return (
    <>
      <a className="skip" href="#quote">
        Skip to price and booking
      </a>
      <SiteHeader />

      <main>
        <section className={opening ? 'container hero hero-opening' : 'container hero'} aria-labelledby="hero-title">
          <div className="hero-text">
            <h1 id="hero-title" className="display">
              Catering that feeds <span>the whole</span> party
            </h1>
            <p>
              Halal catering for birthdays, work events and parties of 20 to 150 guests across South
              East Melbourne. See your price in seconds and book without a single DM.
            </p>
            <div className="hero-buttons">
              <a href="#quote" className="button button-ink">
                Get my price
              </a>
              <a href="#drop" className="button button-outline">
                This week's drop
              </a>
            </div>
          </div>
          <ul className="hero-facts">
            <li>
              <strong className="display">100%</strong>
              Halal, every dish
            </li>
            <li>
              <strong className="display">{lowestPrice ?? '-'}</strong>
              per head {last && `at ${last.min_guests}+ guests`}
            </li>
            <li>
              <strong className="display">{data?.reply_hours ? `${data.reply_hours}h` : 'Email'}</strong>
              {data?.reply_hours ? 'to confirm by email' : 'to confirm your booking'}
            </li>
          </ul>
          <div className="hero-photos">
            <img src={heroPlatter} alt="Tray of tacos, glazed wings and seasoned fries" />
            <img src={heroChicken} alt="Crispy chicken pieces in a sticky glaze" />
            <img src={heroPastaBake} alt="Two trays of cheesy bake in the oven" />
            <span className="halal-badge">
              <strong className="display">100%</strong>
              HALAL
            </span>
          </div>
        </section>

        <section id="quote" className="quote" aria-labelledby="quote-title">
          <div className="container quote-layout">
            <div className="quote-intro">
              <span className="tag">Instant quote</span>
              <h2 id="quote-title" className="display">
                The bigger the event, the more you save
              </h2>
              <p>
                Pick your guest count and your price per head updates straight away. Nothing is
                charged until MBO confirms your menu.
              </p>
            </div>
            {tiers.length > 0 ? (
              <QuoteCalculator tiers={tiers} />
            ) : (
              <div className="quote-status" role="status">
                <p>{failed || data ? 'We could not load prices.' : 'Loading prices...'}</p>
                {failed && (
                  <button type="button" className="button button-white" onClick={reload}>
                    Try again
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        <section className="container occasions" aria-labelledby="occasions-title">
          <h2 id="occasions-title" className="display">
            Made for your occasion
          </h2>
          <div className="occasion-grid">
            <Link to="/book/1" className="occasion occasion-main" style={photo(birthdays)}>
              <span className="occasion-top">
                <span className="occasion-tag">Most booked</span>
                <span className="icon-circle">
                  <Icon name="cake" size={22} />
                </span>
              </span>
              <strong className="display">Birthdays</strong>
              <span>From backyard parties to big milestone birthdays, for 20 guests or more.</span>
              <b>Plan a birthday →</b>
            </Link>
            <Link to="/book/1" className="occasion occasion-wide" style={photo(workEvents)}>
              <span className="icon-circle">
                <Icon name="briefcase" size={22} />
              </span>
              <strong className="display">Work events</strong>
              <span>Team lunches, launches and end-of-year parties.</span>
            </Link>
            <Link to="/book/1" className="occasion" style={photo(parties)}>
              <span className="icon-circle icon-circle-ink">
                <Icon name="party" size={22} />
              </span>
              <strong className="display">Parties</strong>
              <span>Any celebration.</span>
            </Link>
            <Link to="/book/1" className="occasion" style={photo(dietary)}>
              <span className="icon-circle">
                <Icon name="leaf" size={22} />
              </span>
              <strong className="display">Dietary needs</strong>
              <span>Tell us when you book; MBO confirms before you pay.</span>
            </Link>
          </div>
        </section>

        <section id="how" className="container how" aria-labelledby="how-title">
          <h2 id="how-title" className="display">
            How it works
          </h2>
          <ol>
            {steps.map((step, index) => (
              <li key={step.title}>
                <span className="how-number display">0{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <WeeklyDrop />
        <Faq menu={data} />

        <section className="container" aria-labelledby="cta-title">
          <div className="cta">
            <div>
              <h2 id="cta-title" className="display">
                Got an event coming up?
              </h2>
              <p>See your price and book in about two minutes.</p>
            </div>
            <Link to="/book/1" className="button button-blue">
              Plan my event
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />

      <div className="mobile-bar">
        <div>
          <small>Catering from</small>
          <strong>{lowestPrice ? `${lowestPrice} per head` : '-'}</strong>
        </div>
        <Link to="/book/1" className="button button-blue">
          Plan my event
        </Link>
      </div>
    </>
  )
}

export default Home
