import type { ReactNode } from 'react'
import Icon from '../../components/Icon.tsx'
import type { Menu } from '../../lib/api.ts'
import { useSite } from '../../lib/site.ts'

type Contacts = ReturnType<typeof useSite>['contacts']

const questions = (
  [email, instagram, tiktok]: Contacts,
  menu?: Menu,
): { question: string; answer: ReactNode }[] => [
  { question: 'Is everything halal?', answer: 'Yes. Everything MBO makes is 100% halal.' },
  {
    question: 'Do you deliver?',
    answer: `Pickup is from Cranbourne. Delivery: ${menu?.delivery_info ?? 'South East Melbourne. MBO confirms any fee before you pay'}.`,
  },
  {
    question: 'How far ahead should I book?',
    answer: menu?.lead_time_days
      ? `Book at least ${menu.lead_time_days} day${menu.lead_time_days === 1 ? '' : 's'} before your event.`
      : 'As early as you can. MBO confirms your date before you pay.',
  },
  {
    question: 'Can you handle allergies?',
    answer: "Add them to your booking notes and MBO confirms what's possible before you pay.",
  },
  {
    question: 'How can I contact MBO?',
    answer: (
      <>
        Email <a href={email.href}>{email.text}</a>, message{' '}
        <a href={instagram.href}>{instagram.text}</a> on Instagram, or find us on TikTok at{' '}
        <a href={tiktok.href}>{tiktok.text}</a>.
      </>
    ),
  },
]

function Faq({ menu }: { menu?: Menu }) {
  const { contacts } = useSite()
  return (
    <section id="faq" className="container faq" aria-labelledby="faq-title">
      <div className="faq-intro">
        <h2 id="faq-title" className="display">
          Questions
        </h2>
        <p>Can't find your answer? Reach us here:</p>
        <ul aria-label="Contact MBO">
          {contacts.map((contact) => (
            <li key={contact.label}>
              <a href={contact.href} className="contact-link">
                <span className="icon-circle">
                  <Icon name={contact.icon} />
                </span>
                <span className="contact-text">
                  <small>{contact.label}</small>
                  <strong>{contact.text}</strong>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="faq-list">
        {questions(contacts, menu).map(({ question, answer }, index) => (
          <details key={question} name="faq" open={index === 0}>
            <summary>
              {question}
              <Icon name="plus" size={22} strokeWidth={2.5} />
            </summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

export default Faq
