import { redirect } from 'next/navigation'
import { auth } from '../auth'
import Workspace from '../../components/workspace'
export default async function Page() {
  if (!(await auth())?.user) redirect('/kirjaudu')
  return <Workspace />
}
