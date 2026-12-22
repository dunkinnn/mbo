import { Navigate, Route, Routes } from 'react-router'
import Booking from './Booking.tsx'
import Bookings from './Bookings.tsx'
import Calendar from './Calendar.tsx'
import Customers from './Customers.tsx'
import Dashboard from './Dashboard.tsx'
import DropMenu from './DropMenu.tsx'
import DropOrder from './DropOrder.tsx'
import DropOrders from './DropOrders.tsx'
import Login from './Login.tsx'
import MenuList from './MenuList.tsx'
import MenuPrices from './MenuPrices.tsx'
import ModalProvider from './ModalProvider.tsx'
import NewBooking from './NewBooking.tsx'
import Notifications from './Notifications.tsx'
import Settings from './Settings.tsx'
import './admin.css'

function Admin() {
  return (
    <div className="admin">
      <meta name="robots" content="noindex" />
      <ModalProvider>
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="login" element={<Login />} />
          <Route path="bookings" element={<Bookings />} />
          <Route path="bookings/new" element={<NewBooking />} />
          <Route path="bookings/:ref" element={<Booking />} />
          <Route path="drop" element={<DropOrders />} />
          <Route path="drop/menu" element={<DropMenu />} />
          <Route path="drop/:ref" element={<DropOrder />} />
          <Route path="calendar" element={<Calendar />} />
          <Route path="dishes" element={<MenuList />} />
          <Route path="menu" element={<MenuPrices />} />
          <Route path="customers" element={<Customers />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </ModalProvider>
    </div>
  )
}

export default Admin
