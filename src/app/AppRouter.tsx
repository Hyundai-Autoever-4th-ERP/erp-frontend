import { createBrowserRouter } from 'react-router'
import { HomeRedirect } from './guards/HomeRedirect'
import { RequireAuth } from './guards/RequireAuth'
import { RequireRole } from './guards/RequireRole'
import { AppLayout } from './layout/AppLayout'
import { RouterProvider } from 'react-router/dom'
import { LoginPage } from '@/pages/auth/LoginPage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { InventoryHistoryPage } from '@/pages/inventory/InventoryHistoryPage'
import { InventoryPage } from '@/pages/inventory/InventoryPage'
import { ItemDetailPage } from '@/pages/item/ItemDetailPage'
import { ItemListPage } from '@/pages/item/ItemListPage'
import { MyPage } from '@/pages/my/MyPage'
import { MyPasswordPage } from '@/pages/my/MyPasswordPage'
import { PurchaseOrderCreatePage } from '@/pages/purchase-order/PurchaseOrderCreatePage'
import { PurchaseOrderDetailPage } from '@/pages/purchase-order/PurchaseOrderDetailPage'
import { PurchaseOrderEditPage } from '@/pages/purchase-order/PurchaseOrderEditPage'
import { PurchaseOrderListPage } from '@/pages/purchase-order/PurchaseOrderListPage'
import { SalesOrderListRoute } from './routes/SalesOrderListRoute'
import { SalesOrderCreatePage } from '@/pages/sales-order/SalesOrderCreatePage'
import { SalesOrderDetailPage } from '@/pages/sales-order/SalesOrderDetailPage'
import { SalesOrderEditPage } from '@/pages/sales-order/SalesOrderEditPage'
import { SalesOrderReceivePage } from '@/pages/sales-order/SalesOrderReceivePage'
import { SalesOrderShipPage } from '@/pages/sales-order/SalesOrderShipPage'
import { SupplierListPage } from '@/pages/supplier/SupplierListPage'
import { ErrorPage } from '@/pages/system/ErrorPage'
import { NotFoundPage } from '@/pages/system/NotFoundPage'
import { UserDetailPage } from '@/pages/user/UserDetailPage'
import { UserListPage } from '@/pages/user/UserListPage'
import { WarehouseListPage } from '@/pages/warehouse/WarehouseListPage'

const devRoutes = import.meta.env.DEV
  ? [
      {
        path: '/dev/components',
        lazy: () =>
          import('@/pages/dev/ComponentsPage').then((module) => ({
            Component: module.ComponentsPage,
          })),
      },
    ]
  : []

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/', element: <HomeRedirect /> },
          {
            element: <RequireRole />,
            errorElement: <ErrorPage />,
            children: [
              { path: '/dashboard', element: <DashboardPage /> },
              { path: '/my', element: <MyPage /> },
              { path: '/my/password', element: <MyPasswordPage /> },
              { path: '/users', element: <UserListPage /> },
              { path: '/users/:id', element: <UserDetailPage /> },
              { path: '/items', element: <ItemListPage /> },
              { path: '/items/:id', element: <ItemDetailPage /> },
              { path: '/warehouses', element: <WarehouseListPage /> },
              { path: '/inventory', element: <InventoryPage /> },
              { path: '/inventory/history', element: <InventoryHistoryPage /> },
              { path: '/purchase-orders', element: <PurchaseOrderListPage /> },
              {
                path: '/purchase-orders/new',
                element: <PurchaseOrderCreatePage />,
              },
              {
                path: '/purchase-orders/:id',
                element: <PurchaseOrderDetailPage />,
              },
              {
                path: '/purchase-orders/:id/edit',
                element: <PurchaseOrderEditPage />,
              },
              { path: '/suppliers', element: <SupplierListPage /> },
              { path: '/sales-orders', element: <SalesOrderListRoute /> },
              { path: '/sales-orders/new', element: <SalesOrderCreatePage /> },
              { path: '/sales-orders/:id', element: <SalesOrderDetailPage /> },
              {
                path: '/sales-orders/:id/edit',
                element: <SalesOrderEditPage />,
              },
              {
                path: '/sales-orders/:id/ship',
                element: <SalesOrderShipPage />,
              },
              {
                path: '/sales-orders/:id/receive',
                element: <SalesOrderReceivePage />,
              },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
  ...devRoutes,
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
