import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { bookingRoutes } from './routes/bookings.ts'
import { publicRoutes } from './routes/public.ts'

const app = new Hono<{ Bindings: Env }>()

// The live site address gets added here at launch.
app.use('/api/*', cors({ origin: ['http://localhost:5173'] }))

app.route('/api', publicRoutes)
app.route('/api/bookings', bookingRoutes)

export default app
