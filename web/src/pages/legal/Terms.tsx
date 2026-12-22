import { Link } from 'react-router'
import { MAX_GUESTS } from '../../../../shared/booking.ts'
import { UNPAID_HOLD_HOURS } from '../../../../shared/drop.ts'
import { useSite } from '../../lib/site.ts'
import LegalPage, { type Section } from './LegalPage.tsx'

function Terms() {
  const { name, contacts } = useSite()
  const [email] = contacts

  const sections: Section[] = [
    {
      heading: 'Catering bookings',
      body: (
        <ul>
          <li>Sending a request is free and is not a confirmed booking yet.</li>
          <li>We check your date and menu, then email you the final price and the deposit.</li>
          <li>Your date is locked in once we confirm that your deposit arrived.</li>
          <li>The rest is due on the day of your event.</li>
          <li>Online bookings are for up to {MAX_GUESTS} guests.</li>
        </ul>
      ),
    },
    {
      heading: 'Weekly drop orders',
      body: (
        <ul>
          <li>
            We hold your food for {UNPAID_HOLD_HOURS} hours, or until pre-orders close if that is sooner. The payment page
            shows your exact time.
          </li>
          <li>If we do not get your payment details by then, the order is cancelled and the food goes back on sale.</li>
          <li>Your order is confirmed once we check your payment.</li>
          <li>Please pick it up on the day and in the time window you chose.</li>
        </ul>
      ),
    },
    {
      heading: 'Prices and payment',
      body: (
        <ul>
          <li>Prices are in Australian dollars. A catering price is an estimate until we confirm it by email.</li>
          <li>We confirm any delivery fee before you pay.</li>
          <li>Payment is by PayID only. Send the exact amount and put your booking or order number in the description.</li>
          <li>Check the PayID name in your banking app before you send. Enter only the receipt number of your own payment.</li>
        </ul>
      ),
    },
    {
      heading: 'Changes and cancellations',
      body: (
        <ul>
          <li>
            To change or cancel, email <a href={email.href}>{email.text}</a> with your booking or order number as early as
            you can.
          </li>
          <li>
            If you change your mind, what we can refund depends on how much notice you give and what we have already
            bought or made. We will explain the amount to you.
          </li>
          <li>If we have to cancel, we refund what you paid for that booking or order.</li>
        </ul>
      ),
    },
    {
      heading: 'Allergies and food safety',
      body: (
        <ul>
          <li>All our food is halal.</li>
          <li>
            Tell us about allergies before you pay. Weekly drop orders have no notes box, so email us first. We cannot
            promise that any dish is completely free of traces of an allergen.
          </li>
          <li>After pickup or delivery, keep the food at a safe temperature and eat it promptly.</li>
        </ul>
      ),
    },
    {
      heading: 'Your consumer rights',
      body: (
        <p>
          Our food and services come with guarantees that cannot be excluded under the Australian Consumer Law. Nothing on
          this page limits those rights. If something is wrong with your order, contact us as soon as you can so we can
          put it right.
        </p>
      ),
    },
    {
      heading: 'Using this site',
      body: (
        <p>
          Please give correct details and do not place fake orders or misuse the site. We can decline or cancel a booking
          or order that looks fake. Photos show our food, but each batch can look a little different.
        </p>
      ),
    },
    {
      heading: 'Changes to these terms',
      body: (
        <p>
          We may update this page. The terms on the day you booked or ordered apply to that booking or order. The laws of
          Victoria, Australia apply.
        </p>
      ),
    },
  ]

  return (
    <LegalPage
      title="Terms and conditions"
      intro={`These terms apply when you book catering or order a weekly drop from ${name} (MBO) in Cranbourne, Victoria.`}
      sections={sections}
    >
      See also our <Link to="/privacy">privacy policy</Link>.
    </LegalPage>
  )
}

export default Terms
