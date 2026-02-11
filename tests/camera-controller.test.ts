import { describe, expect, it } from 'vitest';
import { CameraController } from '@/lib/tour/camera-controller';

describe('CameraController', () => {
  it('interpolates toward the target pose and supports interruption', () => {
    const controller = new CameraController({
      pos: [0, 1.6, 0],
      lookAt: [0, 1.6, -1],
      fov: 60,
    });

    controller.goToNode(
      {
        pos: [10, 1.6, 0],
        lookAt: [10, 1.6, -1],
        fov: 55,
      },
      0,
      { durationMs: 700 },
    );

    controller.update(350);

    const firstPose = controller.getPose();
    expect(firstPose.pos[0]).toBeGreaterThan(0);

    controller.goToNode(
      {
        pos: [2, 1.6, 0],
        lookAt: [2, 1.6, -1],
        fov: 65,
      },
      350,
      { durationMs: 700 },
    );

    controller.update(1200);
    const finalPose = controller.getPose();

    expect(finalPose.pos[0]).toBeCloseTo(2, 3);
    expect(finalPose.fov).toBeCloseTo(65, 3);
  });
});
