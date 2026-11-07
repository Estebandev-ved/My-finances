import { BadgeChain } from '../components/BadgeChain'
import { SubPage } from '../components/SubPage'
import { useGame } from '../lib/game'

export function ChainBadgesPage() {
  const game = useGame()
  return <SubPage title="Insignias en cadena">{game && <BadgeChain game={game} />}</SubPage>
}
