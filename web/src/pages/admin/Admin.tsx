import { Navigate, Route, Routes } from 'react-router'
import Booking from './Booking.tsx'
import Bookings from './Bookings.tsx'
import DropMenu from './DropMenu.tsx'
import DropOrder from './DropOrder.tsx'
import DropOrders from './DropOrders.tsx'
import Login from './Login.tsx'
import Notifications from './Notifications.tsx'
import './admin.css'

function Admin() {
  return (
    <div className="admin">
      <title>MBO Kitchen</title>
      <meta name="robots" content="noindex" />
      <Routes>
        <Route path="login" element={<Login />} />
        <Route path="bookings" element={<Bookings />} />
        <Route path="bookings/:ref" element={<Booking />} />
        <Route path="drop" element={<DropOrders />} />
        <Route path="drop/menu" element={<DropMenu />} />
        <Route path="drop/:ref" element={<DropOrder />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="*" element={<Navigate to="/admin/bookings" replace />} />
      </Routes>
    </div>
  )
}

export default Admin
