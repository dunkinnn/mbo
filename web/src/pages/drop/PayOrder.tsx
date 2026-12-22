import { useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router'
import type { OrderStatus } from '../../../../shared/status.ts'
import CheckoutHeader from '../../components/checkout/CheckoutHeader.tsx'
import FindByPhone from '../../components/checkout/FindByPhone.tsx'
import Outcome from '../../components/checkout/Outcome.tsx'
import PayPanel from '../../components/checkout/PayPanel.tsx'
import type { IconName } from '../../components/icon-paths.ts'
import { postApi } from '../../lib/api.ts'
import { contacts } from '../../lib/contact.ts'
import { formatCutoff, formatDays, formatMoney } from '../../lib/format.ts'
import { countItems, type Order } from '../../lib/order.ts'
import { emptyPayment, isPaymentReady, sendPayment } from '../../lib/payment.ts'
import DropLayout from './DropLayout.tsx'
import OrderCard from './OrderCard.tsx'

type PlacedOrder = Order & {
  status: OrderStatus
  pay_by: string
  receipt_no: string | null
  reject_reason: string | null
  payid: string
  payid_name: string
}

type Message = { icon: IconName; title: string; text: string; status: string }

const otherStatuses: Partial<Record<OrderStatus, Message>> = {
  paid: {
    icon: 'check',
    title: 'Order confirmed',
    text: 'MBO has your payment and your food is locked in.',
    status: 'Paid',
  },
  picked_up: {
    icon: 'check',
    title: 'All done',
    text: 'This order was picked up. Enjoy your food!',
    status: 'Picked up',
  },
  cancelled: {
    icon: 'close',
    title: 'Order cancelled',
    text: `This order was cancelled, so please do not send a payment for it. If you already paid, email ${contacts[0].text} with your order number.`,
    status: 'Cancelled',
  },
}

function PayOrder() {
  const orderRef = (useParams().ref ?? '').toUpperCase()
  const path = `/api/orders/${orderRef}`
  // The details step passes the number along, so nobody types it twice.
  const [phone, setPhone] = useState<string>(useLocation().state?.phone ?? '')
  const [order, setOrder] = useState<PlacedOrder>()
  const [payment, setPayment] = useState(emptyPayment)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!phone || order) return
    postApi<PlacedOrder>(`${path}/lookup`, { phone }).then(setOrder, () => setPhone(''))
  }, [path, phone, order])

  if (!order && phone)
    return (
      <div className="book">
        <CheckoutHeader title="Weekly drop" drop />
        <main className="outcome">
          <p role="status">Loading your order...</p>
        </main>
      </div>
    )

  if (!order)
    return (
      <FindByPhone<PlacedOrder>
        path={path}
        title={`Order ${orderRef}`}
        text="Enter the mobile number you ordered with to see your order."
        header="Weekly drop"
        drop
        onFound={(found, foundPhone) => {
          setOrder(found)
          setPhone(foundPhone)
        }}
      />
    )

  const day = formatDays([order.pickup_day])
  const total = formatMoney(order.total_cents)
  const items = countItems(order.lines)

  if (order.status === 'payment_submitted')
    return (
      <Outcome
        title="Payment sent"
        rows={[
          ['Order', orderRef],
          ['Your receipt no.', order.receipt_no ?? '-'],
        ]}
        status="Waiting for MBO to check"
        drop
      >
        Thanks! MBO will check your {total} payment and confirm your {items} for pickup on {day}.
        We'll call {phone} if there's a problem.
      </Outcome>
    )

  const other = otherStatuses[order.status]
  if (other)
    return (
      <Outcome
        icon={other.icon}
        title={other.title}
        rows={[
          ['Order', orderRef],
          ['Pickup', `${day} · ${items}`],
        ]}
        status={other.status}
        drop
      >
        {other.text}
      </Outcome>
    )

  const send = async () => {
    setBusy(true)
    setError('')
    try {
      await sendPayment(path, phone, payment)
      setOrder({ ...order, status: 'payment_submitted', receipt_no: payment.receipt.trim() })
      window.scrollTo({ top: 0, behavior: 'instant' })
    } catch (e) {
      // The order may have been cancelled while this page was open.
      const latest = await postApi<PlacedOrder>(`${path}/lookup`, { phone }).catch(() => order)
      setOrder(latest)
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <DropLayout
      step={3}
      order={order}
      cta="I've sent it"
      invalid={!isPaymentReady(payment)}
      error={error}
      busy={busy}
      onNext={send}
    >
      {(showErrors) => (
        <>
          {order.reject_reason && (
            <p className="book-note" role="alert">
              <strong>MBO could not match your last payment.</strong> {order.reject_reason} Check it in
              your bank app, then send the receipt number again.
            </p>
          )}
          <p className="book-note">
            <strong>Pay by {formatCutoff(order.pay_by)} to keep your order.</strong> After that it is
            cancelled and the food goes back on sale.
          </p>
          <div className="mobile-only">
            <OrderCard order={order} />
          </div>
          <PayPanel
            amount={total}
            reference={orderRef}
            payid={order.payid}
            payidName={order.payid_name}
            payment={payment}
            showErrors={showErrors}
            onChange={(value) => {
              setPayment(value)
              setError('')
            }}
          />
        </>
      )}
    </DropLayout>
  )
}

export default PayOrder
