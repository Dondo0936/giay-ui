import { GrainGradient } from '@paper-design/shaders-react';

/** Trời rạng đông sau dãy phố, là shader Grain Gradient đứng yên. Đỉnh sóng nằm bên phải để chữ bên trái đứng trên nền trắng. */
export function Sky() {
  return (
    <GrainGradient
      className="troi"
      aria-hidden="true"
      speed={0}
      frame={3000}
      shape="wave"
      colorBack="#ffffff"
      colors={['#5aa9ff', '#bfe0ff', '#ffd9bd', '#ff86a8', '#ff9d5c']}
      softness={1}
      intensity={0.25}
      noise={0.08}
      scale={2.4}
      offsetX={0.25}
      offsetY={0.43}
    />
  );
}
