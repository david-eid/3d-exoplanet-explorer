import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function damp(current, target, smoothing, delta) {
  return THREE.MathUtils.damp(current, target, smoothing, delta);
}

export default function useElasticControls({
  targetRef,
  enabled = true,
  rotation = [0, 0],
  rotationBounds = {
    x: [-Math.PI * 0.26, Math.PI * 0.26],
    y: [-Math.PI * 0.38, Math.PI * 0.38],
  },
  rotationSensitivity = 0.0028,
  dragSensitivity = 0.0045,
  zoomSensitivity = 0.0017,
  defaultDistance,
  minDistance = 5.0,
  maxDistance = 11.5,
  elastic = 0.08,
  damping = 7.8,
  zoomDamping = 8.8,
  autoReturnStrength = 0.18,
} = {}) {
  const internalTargetRef = useRef(null);
  const activeTargetRef = targetRef ?? internalTargetRef;
  const { camera, gl } = useThree();

  const rotationMinX = rotationBounds.x?.[0] ?? -Math.PI * 0.26;
  const rotationMaxX = rotationBounds.x?.[1] ?? Math.PI * 0.26;
  const rotationMinY = rotationBounds.y?.[0] ?? -Math.PI * 0.38;
  const rotationMaxY = rotationBounds.y?.[1] ?? Math.PI * 0.38;
  const initialRotationX = rotation[0] ?? 0;
  const initialRotationY = rotation[1] ?? 0;

  const initialDistance = useMemo(
    () => defaultDistance ?? camera.position.length(),
    [camera, defaultDistance],
  );
  const distance = useRef(clamp(initialDistance, minDistance, maxDistance));
  const targetDistance = useRef(distance.current);
  const currentRotation = useRef({ x: initialRotationX, y: initialRotationY });
  const targetRotation = useRef({ x: initialRotationX, y: initialRotationY });
  const velocity = useRef({ x: 0, y: 0 });
  const pointer = useRef({ dragging: false, id: null, x: 0, y: 0 });
  const pinch = useRef({ active: false, distance: 0 });
  const cameraDirection = useRef(new THREE.Vector3());

  const setTargetRotation = useCallback(
    (x, y) => {
      targetRotation.current.x = clamp(x, rotationMinX, rotationMaxX);
      targetRotation.current.y = clamp(y, rotationMinY, rotationMaxY);
    },
    [rotationMaxX, rotationMaxY, rotationMinX, rotationMinY],
  );

  const reset = useCallback(() => {
    setTargetRotation(initialRotationX, initialRotationY);
    targetDistance.current = clamp(initialDistance, minDistance, maxDistance);
  }, [initialDistance, initialRotationX, initialRotationY, maxDistance, minDistance, setTargetRotation]);

  const zoomTo = useCallback(
    (nextDistance) => {
      targetDistance.current = clamp(nextDistance, minDistance, maxDistance);
    },
    [maxDistance, minDistance],
  );

  useEffect(() => {
    const element = gl.domElement;
    if (!element || !enabled) return undefined;

    const getTouchDistance = (event) => {
      const [firstTouch, secondTouch] = event.touches;
      if (!firstTouch || !secondTouch) return 0;
      return Math.hypot(firstTouch.clientX - secondTouch.clientX, firstTouch.clientY - secondTouch.clientY);
    };

    const updateFromPointerPosition = (clientX, clientY) => {
      const rect = element.getBoundingClientRect();
      const normalizedX = ((clientX - rect.left) / rect.width - 0.5) * 2;
      const normalizedY = ((clientY - rect.top) / rect.height - 0.5) * 2;

      setTargetRotation(
        initialRotationX + normalizedY * rotationSensitivity * 120,
        initialRotationY + normalizedX * rotationSensitivity * 120,
      );
    };

    const handlePointerDown = (event) => {
      pointer.current.dragging = true;
      pointer.current.id = event.pointerId;
      pointer.current.x = event.clientX;
      pointer.current.y = event.clientY;
      element.setPointerCapture?.(event.pointerId);
    };

    const handlePointerMove = (event) => {
      if (pointer.current.dragging && pointer.current.id === event.pointerId) {
        const dx = event.clientX - pointer.current.x;
        const dy = event.clientY - pointer.current.y;

        pointer.current.x = event.clientX;
        pointer.current.y = event.clientY;
        velocity.current.x = dy * dragSensitivity;
        velocity.current.y = dx * dragSensitivity;

        setTargetRotation(
          targetRotation.current.x + velocity.current.x,
          targetRotation.current.y + velocity.current.y,
        );
        return;
      }

      updateFromPointerPosition(event.clientX, event.clientY);
    };

    const handlePointerUp = (event) => {
      if (pointer.current.id === event.pointerId) {
        pointer.current.dragging = false;
        pointer.current.id = null;
        element.releasePointerCapture?.(event.pointerId);
      }
    };

    const handlePointerLeave = () => {
      pointer.current.dragging = false;
    };

    const handleWheel = (event) => {
      event.preventDefault();
      zoomTo(targetDistance.current + event.deltaY * zoomSensitivity * targetDistance.current);
    };

    const handleTouchStart = (event) => {
      if (event.touches.length === 2) {
        pinch.current.active = true;
        pinch.current.distance = getTouchDistance(event);
      }
    };

    const handleTouchMove = (event) => {
      if (!pinch.current.active || event.touches.length !== 2) return;
      event.preventDefault();

      const nextDistance = getTouchDistance(event);
      const delta = pinch.current.distance - nextDistance;
      pinch.current.distance = nextDistance;
      zoomTo(targetDistance.current + delta * zoomSensitivity * targetDistance.current * 0.72);
    };

    const handleTouchEnd = (event) => {
      if (event.touches.length < 2) {
        pinch.current.active = false;
      }
    };

    element.style.touchAction = "none";
    element.addEventListener("pointerdown", handlePointerDown);
    element.addEventListener("pointermove", handlePointerMove);
    element.addEventListener("pointerup", handlePointerUp);
    element.addEventListener("pointercancel", handlePointerUp);
    element.addEventListener("pointerleave", handlePointerLeave);
    element.addEventListener("wheel", handleWheel, { passive: false });
    element.addEventListener("touchstart", handleTouchStart, { passive: false });
    element.addEventListener("touchmove", handleTouchMove, { passive: false });
    element.addEventListener("touchend", handleTouchEnd);
    element.addEventListener("touchcancel", handleTouchEnd);

    return () => {
      element.style.touchAction = "";
      element.removeEventListener("pointerdown", handlePointerDown);
      element.removeEventListener("pointermove", handlePointerMove);
      element.removeEventListener("pointerup", handlePointerUp);
      element.removeEventListener("pointercancel", handlePointerUp);
      element.removeEventListener("pointerleave", handlePointerLeave);
      element.removeEventListener("wheel", handleWheel);
      element.removeEventListener("touchstart", handleTouchStart);
      element.removeEventListener("touchmove", handleTouchMove);
      element.removeEventListener("touchend", handleTouchEnd);
      element.removeEventListener("touchcancel", handleTouchEnd);
    };
  }, [
    dragSensitivity,
    enabled,
    gl,
    initialRotationX,
    initialRotationY,
    rotationSensitivity,
    setTargetRotation,
    zoomSensitivity,
    zoomTo,
  ]);

  useFrame((_, delta) => {
    if (!enabled) return;

    if (!pointer.current.dragging) {
      const returnPower = autoReturnStrength * delta;
      targetRotation.current.x = THREE.MathUtils.lerp(targetRotation.current.x, initialRotationX, returnPower);
      targetRotation.current.y = THREE.MathUtils.lerp(targetRotation.current.y, initialRotationY, returnPower);
    }

    const springX = targetRotation.current.x + velocity.current.x * elastic;
    const springY = targetRotation.current.y + velocity.current.y * elastic;

    currentRotation.current.x = damp(currentRotation.current.x, springX, damping, delta);
    currentRotation.current.y = damp(currentRotation.current.y, springY, damping, delta);
    distance.current = damp(distance.current, targetDistance.current, zoomDamping, delta);
    velocity.current.x = damp(velocity.current.x, 0, 10.5, delta);
    velocity.current.y = damp(velocity.current.y, 0, 10.5, delta);

    const target = activeTargetRef.current;
    if (target) {
      target.rotation.x = currentRotation.current.x;
      target.rotation.y = currentRotation.current.y;
    }

    cameraDirection.current.copy(camera.position).normalize();
    if (cameraDirection.current.lengthSq() === 0) {
      cameraDirection.current.set(0, 0, 1);
    }

    camera.position.copy(cameraDirection.current.multiplyScalar(distance.current));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  });

  return {
    ref: activeTargetRef,
    reset,
    zoomTo,
    rotation: currentRotation,
    targetRotation,
    distance,
    targetDistance,
  };
}
