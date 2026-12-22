import { LoadingTree } from './LoadingTree';

/**
 * First-paint splash (server rendered, no JS needed to be visible).
 * It renders the static dotLottie poster on the server, then hydrates into the
 * live "Lighting the tree" player so the fairy lights actually light up while
 * the app boots, and fades out once the app has taken over.
 */
export function LaunchLoader({ leaving, onLive }: { leaving: boolean; onLive?: () => void }) {
  return (
    <div className={`launch ${leaving ? 'is-leaving' : ''}`} role="status" aria-live="polite" aria-hidden={leaving}>
      <div className="launch__inner">
        <p className="launch__word">BeeWishes</p>
        <span className="launch__rule" aria-hidden="true" />
        <LoadingTree className="launch__tree" active={!leaving} onLive={onLive} />
        <p className="launch__caption">Lighting the tree</p>
        <div className="launch__track" aria-hidden="true">
          <span className="launch__bar" />
        </div>
      </div>
    </div>
  );
}
