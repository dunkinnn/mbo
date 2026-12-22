import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { secureHeaders } from 'hono/secure-headers'
import { deleteExpired, webOrigins } from './lib/auth.ts'
import { addReminders } from './lib/reminders.ts'
import { cancelUnpaidOrders } from './lib/unpaid-orders.ts'
import { adminRoutes } from './routes/admin.ts'
import { bookingRoutes } from './routes/bookings.ts'
import { orderRoutes } from './routes/orders.ts'
import { publicRoutes } from './routes/public.ts'

const app = new Hono<{ Bindings: Env }>()

// The dev website runs on another port, so its photos need same-site.
app.use('/api/*', secureHeaders({ crossOriginResourcePolicy: 'same-site' }))
app.use('/api/*', cors({ origin: webOrigins, credentials: true }))

app.route('/api', publicRoutes)
app.route('/api/admin', adminRoutes)
app.route('/api/bookings', bookingRoutes)
app.route('/api/orders', orderRoutes)

export default {
  fetch: app.fetch,
  async scheduled(controller, env) {
    const now = new Date(controller.scheduledTime)
    await cancelUnpaidOrders(env.DB, now)
    await addReminders(env.DB, now)
    await deleteExpired(env.DB)
  },
} satisfies ExportedHandler<Env>
