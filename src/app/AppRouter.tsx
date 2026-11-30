import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'

const router = createBrowserRouter([
  { path: '/', element: <h1 className="p-8 text-title-page text-ink">홈</h1> },
  {
    path: '/inventory',
    element: <h1 className="p-8 text-title-page text-ink">재고 조회</h1>,
  },
  { path: '*', element: <h1 className="p-8 text-title-page text-ink">404</h1> },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
