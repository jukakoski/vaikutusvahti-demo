import { redirect } from 'next/navigation'
import { auth } from '../../auth'
import Login from './login'
export default async function Page() {
  if ((await auth())?.user) redirect('/')
  return <Login />
}
