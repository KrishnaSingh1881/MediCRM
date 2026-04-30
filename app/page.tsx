import { redirect } from 'next/navigation'

// Root route — middleware handles auth-aware redirects.
// This is a fallback for unauthenticated users who land on /.
export default function Home() {
  redirect('/login')
}
