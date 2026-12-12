import * as THREE from 'three';

/**
 * Converts geographic coordinates (lat in [-90, 90], lon in [-180, 180])
 * to a 3D point matching Three.js SphereGeometry UV layout exactly.
 */
export function latLonToVector3(
  latDeg: number,
  lonDeg: number,
  radius: number,
  target: THREE.Vector3 = new THREE.Vector3()
): THREE.Vector3 {
  const u = (lonDeg + 180) / 360;
  const phi = u * Math.PI * 2;
  const theta = ((90 - latDeg) / 180) * Math.PI;

  const sinTheta = Math.sin(theta);
  const x = -radius * Math.cos(phi) * sinTheta;
  const y = radius * Math.cos(theta);
  const z = radius * Math.sin(phi) * sinTheta;

  return target.set(x, y, z);
}

/**
 * Converts geographic coordinates to 2D equirectangular percentage coordinates [0..100].
 */
export function latLonToEquirectangularPercent(
  latDeg: number,
  lonDeg: number
): { xPct: number; yPct: number } {
  const xPct = ((lonDeg + 180) / 360) * 100;
  const yPct = ((90 - latDeg) / 180) * 100;
  return { xPct, yPct };
}

/**
 * Generates an elevated great-circle arc between two (lat, lon) points on a sphere.
 */
export function buildGreatCircleArcPoints(
  startLat: number,
  startLon: number,
  endLat: number,
  endLon: number,
  baseRadius: number,
  peakLift: number,
  segments = 40
): THREE.Vector3[] {
  const startDir = latLonToVector3(startLat, startLon, 1).normalize();
  const endDir = latLonToVector3(endLat, endLon, 1).normalize();

  const dot = THREE.MathUtils.clamp(startDir.dot(endDir), -1, 1);
  const omega = Math.acos(dot);

  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    let dir: THREE.Vector3;

    if (omega < 0.0001) {
      dir = startDir.clone();
    } else if (Math.abs(Math.PI - omega) < 0.001) {
      // Antipodal fallback: perturb slightly through north pole
      const mid = new THREE.Vector3(0, 1, 0);
      dir = startDir
        .clone()
        .lerp(mid, Math.sin(t * Math.PI))
        .lerp(endDir, t)
        .normalize();
    } else {
      const sinOmega = Math.sin(omega);
      const scaleA = Math.sin((1 - t) * omega) / sinOmega;
      const scaleB = Math.sin(t * omega) / sinOmega;
      dir = new THREE.Vector3()
        .addScaledVector(startDir, scaleA)
        .addScaledVector(endDir, scaleB)
        .normalize();
    }

    const lift = Math.sin(t * Math.PI) * peakLift;
    points.push(dir.multiplyScalar(baseRadius + 0.018 + lift));
  }
  return points;
}
