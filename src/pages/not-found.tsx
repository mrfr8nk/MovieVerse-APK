import { Link } from '@tanstack/react-router'
import { Empty } from '@/components/ui/loading'
import { Compass } from 'lucide-react'

export function NotFoundPage() {
  return (
    <div className="pt-16">
      <Empty icon={<Compass className="h-7 w-7" />} title="Lost in the verse" hint="That page doesn't exist." />
      <div className="flex justify-center"><Link to="/" className="press btn-brand rounded-full px-6 py-3 text-sm font-bold">Go home</Link></div>
    </div>
  )
}
