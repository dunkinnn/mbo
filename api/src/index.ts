import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { cancelUnpaidOrders } from './lib/unpaid-orders.ts'
import { bookingRoutes } from './routes/bookings.ts'
import { orderRoutes } from './routes/orders.ts'
import { publicRoutes } from './routes/public.ts'

const app = new Hono<{ Bindings: Env }>()

// The live site address gets added here at launch.
app.use('/api/*', cors({ origin: ['http://localhost:5173'] }))

app.route('/api', publicRoutes)
app.route('/api/bookings', bookingRoutes)
app.route('/api/orders', orderRoutes)

export default {
  fetch: app.fetch,
  async scheduled(controller, env) {
    await cancelUnpaidOrders(env.DB, new Date(controller.scheduledTime))
  },
} satisfies ExportedHandler<Env>
