import { redirect } from 'next/navigation'
import { auth } from '../../auth'
import DemoHeader from '../../../components/demo-header'
import Login from './login'
export default async function Page() {
  if ((await auth())?.user) redirect('/')
  return (
    <div className="login-page">
      <DemoHeader />
      <Login />
    </div>
  )
}
