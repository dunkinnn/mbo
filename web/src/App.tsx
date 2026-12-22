import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import ComingSoon from './pages/ComingSoon.tsx'
import Book from './pages/book/Book.tsx'
import PayDeposit from './pages/book/PayDeposit.tsx'
import RequestSent from './pages/book/RequestSent.tsx'
import Home from './pages/home/Home.tsx'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/book/:step" element={<Book />} />
        <Route path="/book/sent" element={<RequestSent />} />
        <Route path="/book/pay/:ref" element={<PayDeposit />} />
        <Route path="/drop/:step" element={<ComingSoon title="Weekly drop pre-orders" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
