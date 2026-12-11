import { Composition, registerRoot } from 'remotion'
import { Promo, PROMO_DURATION } from './Promo'

function Root() {
  return <Composition id="Promo" component={Promo} durationInFrames={PROMO_DURATION} fps={30} width={1920} height={1080} />
}

registerRoot(Root)
