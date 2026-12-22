import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import ComingSoon from './pages/ComingSoon.tsx'
import Home from './pages/home/Home.tsx'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/book/:step" element={<ComingSoon title="Catering bookings" />} />
        <Route path="/drop/:step" element={<ComingSoon title="Weekly drop pre-orders" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
