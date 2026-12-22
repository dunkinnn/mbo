import { Navigate, Route, Routes } from 'react-router'
import Booking from './Booking.tsx'
import Bookings from './Bookings.tsx'
import Login from './Login.tsx'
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
        <Route path="*" element={<Navigate to="/admin/bookings" replace />} />
      </Routes>
    </div>
  )
}

export default Admin
