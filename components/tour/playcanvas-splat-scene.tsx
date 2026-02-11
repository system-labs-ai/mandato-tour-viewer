'use client';

import { MutableRefObject, RefObject, useEffect, useRef } from 'react';
import { Application, Entity } from '@playcanvas/react';
import { Camera, GSplat } from '@playcanvas/react/components';
import { useApp, useParent, useSplat } from '@playcanvas/react/hooks';
import type { CameraComponent, Entity as PcEntity } from 'playcanvas';
import { CameraController } from '@/lib/tour/camera-controller';
import { CameraFrameSnapshot, CameraPose } from '@/lib/tour/types';

const DEFAULT_POSE: CameraPose = {
  pos: [0, 0.3, 4.5],
  lookAt: [0, 0.3, 0],
  fov: 60,
};

interface NavigationRequest {
  nonce: number;
  pose: CameraPose;
  durationMs?: number;
}

interface SplatLoadState {
  pending: boolean;
  progress: number;
  error: string | null;
}

interface PlayCanvasSplatSceneProps {
  splatUrl: string;
  initialPose: CameraPose | null;
  navigationRequest: NavigationRequest | null;
  freeExplore: boolean;
  interactionRef: RefObject<HTMLDivElement>;
  cameraFrameRef: MutableRefObject<CameraFrameSnapshot>;
  onTransitionValue: (progress: number, active: boolean) => void;
  onSplatLoadState: (state: SplatLoadState) => void;
  onPoseUpdate?: (pose: CameraPose) => void;
}

interface CameraRigProps {
  initialPose: CameraPose | null;
  navigationRequest: NavigationRequest | null;
  freeExplore: boolean;
  interactionRef: RefObject<HTMLDivElement>;
  cameraFrameRef: MutableRefObject<CameraFrameSnapshot>;
  onTransitionValue: (progress: number, active: boolean) => void;
  onPoseUpdate?: (pose: CameraPose) => void;
}

function SplatAsset({ url, onLoadState }: { url: string; onLoadState: (state: SplatLoadState) => void }) {
  const { asset, loading, error, subscribe } = useSplat(url);

  useEffect(() => {
    onLoadState({
      pending: loading,
      progress: loading ? 0 : 1,
      error: error ?? null,
    });
  }, [error, loading, onLoadState]);

  useEffect(() => {
    if (!loading) {
      return;
    }

    return subscribe((meta) => {
      onLoadState({
        pending: true,
        progress: typeof meta.progress === 'number' ? Math.max(0, Math.min(1, meta.progress)) : 0,
        error: null,
      });
    });
  }, [loading, onLoadState, subscribe]);

  if (!asset || error) {
    return null;
  }

  return <GSplat asset={asset} />;
}

function CameraRig({
  initialPose,
  navigationRequest,
  freeExplore,
  interactionRef,
  cameraFrameRef,
  onTransitionValue,
  onPoseUpdate,
}: CameraRigProps) {
  const app = useApp();
  const cameraEntity = useParent() as unknown as PcEntity;
  const controllerRef = useRef<CameraController>(new CameraController(initialPose ?? DEFAULT_POSE));
  const initializedRef = useRef(false);
  const handledNonceRef = useRef<number>(0);
  const freeExploreRef = useRef(freeExplore);
  const keyStateRef = useRef<Record<string, boolean>>({});

  freeExploreRef.current = freeExplore;

  useEffect(() => {
    if (!freeExplore) {
      keyStateRef.current = {};
    }
  }, [freeExplore]);

  useEffect(() => {
    if (!initialPose || initializedRef.current) {
      return;
    }

    controllerRef.current.setPose(initialPose);
    initializedRef.current = true;
  }, [initialPose]);

  useEffect(() => {
    if (!navigationRequest || navigationRequest.nonce === handledNonceRef.current) {
      return;
    }

    controllerRef.current.goToNode(navigationRequest.pose, performance.now(), {
      durationMs: navigationRequest.durationMs,
    });
    handledNonceRef.current = navigationRequest.nonce;
  }, [navigationRequest]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!freeExploreRef.current) {
        return;
      }

      keyStateRef.current[event.code] = true;
    };

    const onKeyUp = (event: KeyboardEvent) => {
      keyStateRef.current[event.code] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const interactionElement = interactionRef.current;

    if (!interactionElement) {
      return;
    }

    let activePointerId: number | null = null;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) {
        return;
      }

      const target = event.target as HTMLElement | null;

      if (target?.closest('[data-ui-interactive="true"]')) {
        return;
      }

      activePointerId = event.pointerId;
      lastX = event.clientX;
      lastY = event.clientY;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (activePointerId !== event.pointerId) {
        return;
      }

      const deltaX = event.clientX - lastX;
      const deltaY = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;

      controllerRef.current.look(deltaX * 0.0026, deltaY * 0.0026);
    };

    const onPointerEnd = (event: PointerEvent) => {
      if (activePointerId === event.pointerId) {
        activePointerId = null;
      }
    };

    interactionElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);

    return () => {
      interactionElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
    };
  }, [interactionRef]);

  useEffect(() => {
    const onUpdate = (dt: number) => {
      const controller = controllerRef.current;
      const keyState = keyStateRef.current;

      if (freeExploreRef.current) {
        let forward = 0;
        let right = 0;
        let up = 0;

        if (keyState.KeyW || keyState.ArrowUp) {
          forward += 1;
        }
        if (keyState.KeyS || keyState.ArrowDown) {
          forward -= 1;
        }
        if (keyState.KeyD) {
          right += 1;
        }
        if (keyState.KeyA) {
          right -= 1;
        }
        if (keyState.KeyE) {
          up += 1;
        }
        if (keyState.KeyQ) {
          up -= 1;
        }

        const magnitude = Math.hypot(forward, right, up);

        if (magnitude > 0) {
          controller.move(forward / magnitude, right / magnitude, up / magnitude, dt * 2.4);
        }
      }

      const progress = controller.update(performance.now());
      const transitioning = controller.isTransitioning();
      onTransitionValue(progress, transitioning);

      const pose = controller.getPose();
      cameraEntity.setPosition(pose.pos[0], pose.pos[1], pose.pos[2]);
      cameraEntity.lookAt(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);
      onPoseUpdate?.(pose);

      const cameraComponent = cameraEntity.camera as CameraComponent | undefined;

      if (cameraComponent) {
        cameraComponent.fov = pose.fov;
      }

      const internalCamera = cameraComponent?.camera;

      if (internalCamera?.viewMatrix?.data && internalCamera?.projectionMatrix?.data) {
        cameraFrameRef.current.viewMatrix.set(internalCamera.viewMatrix.data);
        cameraFrameRef.current.projectionMatrix.set(internalCamera.projectionMatrix.data);
      }

      const worldPosition = cameraEntity.getPosition();
      cameraFrameRef.current.cameraPos[0] = worldPosition.x;
      cameraFrameRef.current.cameraPos[1] = worldPosition.y;
      cameraFrameRef.current.cameraPos[2] = worldPosition.z;
    };

    app.on('update', onUpdate);

    return () => {
      app.off('update', onUpdate);
    };
  }, [app, cameraEntity, cameraFrameRef, onPoseUpdate, onTransitionValue]);

  return null;
}

export function PlayCanvasSplatScene({
  splatUrl,
  initialPose,
  navigationRequest,
  freeExplore,
  interactionRef,
  cameraFrameRef,
  onTransitionValue,
  onSplatLoadState,
  onPoseUpdate,
}: PlayCanvasSplatSceneProps) {
  return (
    <Application>
      <Entity name="tour-camera" position={[0, 0.3, 4.5]}>
        <Camera fov={60} nearClip={0.01} farClip={1000} />
        <CameraRig
          initialPose={initialPose}
          navigationRequest={navigationRequest}
          freeExplore={freeExplore}
          interactionRef={interactionRef}
          cameraFrameRef={cameraFrameRef}
          onTransitionValue={onTransitionValue}
          onPoseUpdate={onPoseUpdate}
        />
      </Entity>

      <Entity name="tour-splat" position={[0, 0, 0]}>
        <SplatAsset url={splatUrl} onLoadState={onSplatLoadState} />
      </Entity>
    </Application>
  );
}
