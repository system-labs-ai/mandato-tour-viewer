import { Vec3Tuple } from '@/lib/tour/types';

export interface ProjectionResult {
  x: number;
  y: number;
  visible: boolean;
  depth: number;
}

function multiplyMat4Vec4(
  matrix: Float32Array,
  x: number,
  y: number,
  z: number,
  w: number,
): [number, number, number, number] {
  return [
    matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12] * w,
    matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13] * w,
    matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14] * w,
    matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15] * w,
  ];
}

export function projectWorldToScreen(
  anchorWorld: Vec3Tuple,
  viewMatrix: Float32Array,
  projectionMatrix: Float32Array,
  viewportWidth: number,
  viewportHeight: number,
): ProjectionResult {
  const [viewX, viewY, viewZ, viewW] = multiplyMat4Vec4(
    viewMatrix,
    anchorWorld[0],
    anchorWorld[1],
    anchorWorld[2],
    1,
  );

  if (viewZ > 0 || viewW <= 0) {
    return { x: 0, y: 0, visible: false, depth: Number.POSITIVE_INFINITY };
  }

  const [clipX, clipY, clipZ, clipW] = multiplyMat4Vec4(projectionMatrix, viewX, viewY, viewZ, 1);

  if (clipW <= 0) {
    return { x: 0, y: 0, visible: false, depth: Number.POSITIVE_INFINITY };
  }

  const ndcX = clipX / clipW;
  const ndcY = clipY / clipW;
  const ndcZ = clipZ / clipW;

  if (Math.abs(ndcX) > 1 || Math.abs(ndcY) > 1 || ndcZ < -1 || ndcZ > 1) {
    return { x: 0, y: 0, visible: false, depth: Number.POSITIVE_INFINITY };
  }

  const x = (ndcX * 0.5 + 0.5) * viewportWidth;
  const y = (1 - (ndcY * 0.5 + 0.5)) * viewportHeight;

  return {
    x,
    y,
    visible: true,
    depth: -viewZ,
  };
}
