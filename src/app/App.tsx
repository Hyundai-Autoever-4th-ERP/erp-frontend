import { Toaster } from '@/shared/ui/toast/Toaster'
import { AppProviders } from './AppProviders'
import { AppRouter } from './AppRouter'

export default function App() {
  return (
    <AppProviders>
      <AppRouter />
      <Toaster />
    </AppProviders>
  )
}
