import { CameraPose, Vec3Tuple } from '@/lib/tour/types';

interface TransitionState {
  start: CameraPose;
  end: CameraPose;
  startTime: number;
  durationMs: number;
}

export interface GoToNodeOptions {
  durationMs?: number;
}

function clonePose(pose: CameraPose): CameraPose {
  return {
    pos: [...pose.pos] as Vec3Tuple,
    lookAt: [...pose.lookAt] as Vec3Tuple,
    fov: pose.fov,
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function subtract(a: Vec3Tuple, b: Vec3Tuple): Vec3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function normalize(vec: Vec3Tuple): Vec3Tuple {
  const len = Math.hypot(vec[0], vec[1], vec[2]) || 1;
  return [vec[0] / len, vec[1] / len, vec[2] / len];
}

function cross(a: Vec3Tuple, b: Vec3Tuple): Vec3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function addScaled(a: Vec3Tuple, b: Vec3Tuple, scalar: number): Vec3Tuple {
  return [a[0] + b[0] * scalar, a[1] + b[1] * scalar, a[2] + b[2] * scalar];
}

function directionFromAngles(yaw: number, pitch: number): Vec3Tuple {
  const cosPitch = Math.cos(pitch);
  return normalize([Math.sin(yaw) * cosPitch, Math.sin(pitch), Math.cos(yaw) * cosPitch]);
}

function yawPitchFromDirection(direction: Vec3Tuple): { yaw: number; pitch: number } {
  const dir = normalize(direction);
  return {
    yaw: Math.atan2(dir[0], dir[2]),
    pitch: Math.asin(clamp(dir[1], -1, 1)),
  };
}

export class CameraController {
  private pose: CameraPose;

  private transition: TransitionState | null = null;

  private yaw = 0;

  private pitch = 0;

  constructor(initialPose: CameraPose) {
    this.pose = clonePose(initialPose);
    this.syncAnglesFromPose();
  }

  setPose(pose: CameraPose): void {
    this.pose = clonePose(pose);
    this.transition = null;
    this.syncAnglesFromPose();
  }

  getPose(): CameraPose {
    return clonePose(this.pose);
  }

  isTransitioning(): boolean {
    return this.transition !== null;
  }

  goToNode(targetPose: CameraPose, nowMs: number, options?: GoToNodeOptions): void {
    const durationMs = clamp(options?.durationMs ?? 700, 500, 900);

    this.transition = {
      start: this.getPose(),
      end: clonePose(targetPose),
      startTime: nowMs,
      durationMs,
    };
  }

  look(deltaYaw: number, deltaPitch: number): void {
    this.transition = null;
    this.yaw -= deltaYaw;
    this.pitch = clamp(this.pitch - deltaPitch, -1.35, 1.35);
    this.applyAnglesToLookAt();
  }

  move(forward: number, right: number, up: number, amount: number): void {
    const forwardDir = normalize(subtract(this.pose.lookAt, this.pose.pos));
    const rightDir = normalize(cross(forwardDir, [0, 1, 0]));
    const upDir: Vec3Tuple = [0, 1, 0];

    const movement = addScaled(
      addScaled(addScaled([0, 0, 0], forwardDir, forward), rightDir, right),
      upDir,
      up,
    );

    this.pose.pos = addScaled(this.pose.pos, movement, amount);
    this.pose.lookAt = addScaled(this.pose.lookAt, movement, amount);
  }

  update(nowMs: number): number {
    if (!this.transition) {
      return 0;
    }

    const elapsed = nowMs - this.transition.startTime;
    const rawT = clamp(elapsed / this.transition.durationMs, 0, 1);
    const t = easeInOutCubic(rawT);

    this.pose = {
      pos: [
        lerp(this.transition.start.pos[0], this.transition.end.pos[0], t),
        lerp(this.transition.start.pos[1], this.transition.end.pos[1], t),
        lerp(this.transition.start.pos[2], this.transition.end.pos[2], t),
      ],
      lookAt: [
        lerp(this.transition.start.lookAt[0], this.transition.end.lookAt[0], t),
        lerp(this.transition.start.lookAt[1], this.transition.end.lookAt[1], t),
        lerp(this.transition.start.lookAt[2], this.transition.end.lookAt[2], t),
      ],
      fov: lerp(this.transition.start.fov, this.transition.end.fov, t),
    };

    if (rawT >= 1) {
      this.transition = null;
      this.syncAnglesFromPose();
    }

    return rawT;
  }

  private syncAnglesFromPose(): void {
    const direction = subtract(this.pose.lookAt, this.pose.pos);
    const { yaw, pitch } = yawPitchFromDirection(direction);
    this.yaw = yaw;
    this.pitch = pitch;
  }

  private applyAnglesToLookAt(): void {
    const dir = directionFromAngles(this.yaw, this.pitch);
    this.pose.lookAt = [this.pose.pos[0] + dir[0], this.pose.pos[1] + dir[1], this.pose.pos[2] + dir[2]];
  }
}
