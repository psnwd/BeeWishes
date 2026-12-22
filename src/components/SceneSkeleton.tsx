import { LoadingTree } from './LoadingTree';

export function SceneSkeleton({ ready, label }: { ready: boolean; label?: string }) {
  return (
    <div className={`scene-skeleton ${ready ? 'is-hidden' : ''}`} role="status" aria-live="polite">
      <div className="scene-skeleton__stage">
        <LoadingTree className="scene-skeleton__tree" active={!ready} />
        <p className="scene-skeleton__caption">{label ?? 'Lighting the tree'}</p>
        <div className="scene-skeleton__track" aria-hidden="true">
          <span className="scene-skeleton__bar" />
        </div>
      </div>
    </div>
  );
}
