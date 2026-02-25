import { getRoomByCode } from '@/app/actions'
import { GameRoom } from '@/components/game-room'
import Link from 'next/link'

export default async function RoomPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params

  const room = await getRoomByCode(code)

  if (!room) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="card flex flex-col items-center gap-md text-center animate-fade-in">
          <h2 className="font-display text-2xl font-bold text-error">Sala no encontrada</h2>
          <p className="text-text-secondary">
            {'El codigo "'}
            <span className="font-mono font-bold">{code.toUpperCase()}</span>
            {'" no existe o ya expiro.'}
          </p>
          <Link href="/" className="btn btn-primary px-6 py-2">
            Volver al inicio
          </Link>
        </div>
      </div>
    )
  }

  return <GameRoom roomId={room.id} code={room.code} />
}
