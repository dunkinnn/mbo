import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { useApi } from './lib/api.ts'
import { SiteContext, toSite, type SiteInfo } from './lib/site.ts'
import Book from './pages/book/Book.tsx'
import PayDeposit from './pages/book/PayDeposit.tsx'
import RequestSent from './pages/book/RequestSent.tsx'
import Drop from './pages/drop/Drop.tsx'
import PayOrder from './pages/drop/PayOrder.tsx'
import Home from './pages/home/Home.tsx'
import Privacy from './pages/legal/Privacy.tsx'
import Terms from './pages/legal/Terms.tsx'
import Status from './pages/status/Status.tsx'

// Customers never download the owner's pages.
const Admin = lazy(() => import('./pages/admin/Admin.tsx'))

function App() {
  const { data, reload } = useApi<SiteInfo>('/api/site')

  return (
    <SiteContext value={{ ...toSite(data), reload }}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/book/:step" element={<Book />} />
          <Route path="/book/sent" element={<RequestSent />} />
          <Route path="/book/pay/:ref" element={<PayDeposit />} />
          <Route path="/drop/:step" element={<Drop />} />
          <Route path="/drop/pay/:ref" element={<PayOrder />} />
          <Route path="/status" element={<Status />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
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
    </SiteContext>
  )
}

export default App
