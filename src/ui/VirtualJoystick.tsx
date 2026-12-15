import { useEffect, useRef, useState } from "react";
import { stickVector } from "../scene/flight";
import { usePortfolioStore } from "../scene/store";

export default function VirtualJoystick() {
  const resetVersion = usePortfolioStore((s) => s.resetVersion);
  const liftPointer = useRef<number | null>(null);
  const virtualInput = usePortfolioStore((s) => s.virtualInput);
  const padRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprinting, setSprinting] = useState(false);

  useEffect(() => {
    function cancel() {
      pointerIdRef.current = liftPointer.current = null;
      setKnob({ x: 0, y: 0 });
      setSprinting(false);
      virtualInput.moveX = virtualInput.moveZ = 0;
      virtualInput.sprint = virtualInput.jumpQueued = virtualInput.liftHeld = false;
    }
    cancel();
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", cancel);
    return () => {
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", cancel);
      cancel();
    };
  }, [virtualInput, resetVersion]);

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const radius = rect.width * 0.32;
    const scale = radius / Math.max(radius, Math.hypot(dx, dy));
    setKnob({ x: dx * scale, y: dy * scale });
    const input = stickVector(dx, dy, radius);
    virtualInput.moveX = input.x;
    virtualInput.moveZ = input.z;
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    virtualInput.moveX = 0;
    virtualInput.moveZ = 0;
  };

  const toggleSprint = () => {
    virtualInput.sprint = !virtualInput.sprint;
    setSprinting(virtualInput.sprint);
  };

  const releaseLift = (event: React.PointerEvent) => {
    if (liftPointer.current !== event.pointerId) return;
    liftPointer.current = null;
    virtualInput.liftHeld = false;
  };

  return (
    <div
      className="virtual-controls"
      role="group"
      aria-label="Controles táctiles en tercera persona"
      data-virtual-controls="true"
    >
      <div
        ref={padRef}
        className="virtual-joystick"
        data-virtual-joystick="true"
        aria-label="Palanca de vuelo. Arriba y abajo para avanzar y retroceder. Izquierda y derecha para girar."
        onPointerDown={(event) => {
          event.stopPropagation();
          if (pointerIdRef.current !== null) return;
          pointerIdRef.current = event.pointerId;
          try {
            event.currentTarget.setPointerCapture(event.pointerId);
          } catch {
            // Ignore capture errors in synthetic test environments.
          }
          updateStick(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => {
          if (pointerIdRef.current !== event.pointerId) return;
          updateStick(event.clientX, event.clientY);
        }}
        onPointerUp={(event) => {
          if (pointerIdRef.current === event.pointerId) resetStick();
        }}
        onLostPointerCapture={(event) => {
          if (pointerIdRef.current === event.pointerId) resetStick();
        }}
        onPointerCancel={(event) => {
          if (pointerIdRef.current === event.pointerId) resetStick();
        }}
      >
        <span className="joystick-cross" aria-hidden="true" />
        <span
          className="joystick-knob"
          style={{
            transform: `translate3d(${knob.x.toFixed(1)}px, ${knob.y.toFixed(1)}px, 0)`,
          }}
        />
      </div>

      <div className="virtual-actions">
        <button
          type="button"
          className={`virtual-action-btn${sprinting ? " is-active" : ""}`}
          aria-pressed={sprinting}
          onClick={toggleSprint}
        >
          Acelerar
        </button>
        <button
          type="button"
          className="virtual-action-btn is-jump"
          onPointerDown={(event) => {
            event.stopPropagation();
            if (liftPointer.current !== null) return;
            liftPointer.current = event.pointerId;
            event.currentTarget.setPointerCapture(event.pointerId);
            virtualInput.liftHeld = virtualInput.jumpQueued = true;
          }}
          onPointerUp={releaseLift}
          onPointerCancel={releaseLift}
          onLostPointerCapture={releaseLift}
          onClick={(event) => {
            if (event.detail === 0) virtualInput.jumpQueued = true;
          }}
        >
          Elevar
        </button>
      </div>
    </div>
  );
}
