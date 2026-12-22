import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import Book from './pages/book/Book.tsx'
import PayDeposit from './pages/book/PayDeposit.tsx'
import RequestSent from './pages/book/RequestSent.tsx'
import Drop from './pages/drop/Drop.tsx'
import PayOrder from './pages/drop/PayOrder.tsx'
import Home from './pages/home/Home.tsx'
import Status from './pages/status/Status.tsx'

// Customers never download the owner's pages.
const Admin = lazy(() => import('./pages/admin/Admin.tsx'))

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/book/:step" element={<Book />} />
        <Route path="/book/sent" element={<RequestSent />} />
        <Route path="/book/pay/:ref" element={<PayDeposit />} />
        <Route path="/drop/:step" element={<Drop />} />
        <Route path="/drop/pay/:ref" element={<PayOrder />} />
        <Route path="/status" element={<Status />} />
        <Route
          path="/admin/*"
          element={
            <Suspense>
              <Admin />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
