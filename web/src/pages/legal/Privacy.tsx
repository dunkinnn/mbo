import { Link } from 'react-router'
import { useSite } from '../../lib/site.ts'
import LegalPage, { type Section } from './LegalPage.tsx'

function Privacy() {
  const { name, contacts } = useSite()
  const [email] = contacts
  const emailLink = <a href={email.href}>{email.text}</a>

  const sections: Section[] = [
    {
      heading: 'What we collect',
      body: (
        <ul>
          <li>Catering bookings: your name, mobile number, email and event details.</li>
          <li>
            If you choose to add them: your Instagram name, suburb and dietary needs. We need an address only when you
            ask for delivery.
          </li>
          <li>Weekly drop orders: your name, mobile number, food and pickup day.</li>
          <li>Payments: the receipt number from your bank, and a screenshot if you add one.</li>
        </ul>
      ),
    },
    {
      heading: 'Payments',
      body: (
        <p>
          You pay from your own banking app by PayID. We never ask for your card number, bank login or password. Your
          bank shows us your name and the payment. If you add a screenshot, please hide your balance and account number
          first.
        </p>
      ),
    },
    {
      heading: 'Dietary needs',
      body: (
        <p>
          Allergies can be health information. Tell us only what we need to make your food safely. We use it for your
          booking and nothing else.
        </p>
      ),
    },
    {
      heading: 'How we use your details',
      body: (
        <ul>
          <li>To check, make and hand over your order.</li>
          <li>To call or email you about it.</li>
          <li>To match your payment and keep business records.</li>
          <li>To stop spam and misuse of the site.</li>
        </ul>
      ),
    },
    {
      heading: 'Who else handles them',
      body: (
        <>
          <p>We do not sell your details or use them for ads. These companies help us run the site:</p>
          <ul>
            <li>Cloudflare hosts the website, the database and uploaded pictures.</li>
            <li>Google provides our email and the fonts on this site, so it can see your internet (IP) address.</li>
          </ul>
          <p>They may store information outside Australia. We may also share details when the law requires it.</p>
        </>
      ),
    },
    {
      heading: 'Cookies and your browser',
      body: (
        <p>
          We do not use advertising or tracking cookies. An unfinished form is kept in your browser tab so you do not
          lose it, and it goes when you send the form or close the tab. To stop spam we count requests from each IP
          address for a short time, then delete the count.
        </p>
      ),
    },
    {
      heading: 'How long we keep them',
      body: (
        <p>
          We keep booking and payment records for as long as we need them for your order, questions about it and our tax
          records. You can ask us to delete the rest sooner.
        </p>
      ),
    },
    {
      heading: 'How we protect them',
      body: (
        <p>
          The site uses a secure connection. Only the owner can sign in to see bookings and receipt screenshots. To look
          up a booking, a person needs both its number and your mobile number, so keep your booking number to yourself.
        </p>
      ),
    },
    {
      heading: 'See, fix or delete your details',
      body: (
        <p>
          Email {emailLink} from the address you booked with, or include your booking number. If you are unhappy with how
          we handled your details, tell us first so we can fix it. You can also contact the{' '}
          <a href="https://www.oaic.gov.au/privacy/privacy-complaints">Office of the Australian Information Commissioner</a>.
        </p>
      ),
    },
  ]

  return (
    <LegalPage
      title="Privacy policy"
      intro={`This page explains what ${name} (MBO) does with the details you give us.`}
      sections={sections}
    >
      See also our <Link to="/terms">terms and conditions</Link>.
    </LegalPage>
  )
}

export default Privacy
