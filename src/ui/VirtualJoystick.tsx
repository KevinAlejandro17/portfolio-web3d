import { useEffect, useRef, useState } from "react";
import { usePortfolioStore } from "../scene/store";

const MAX_RADIUS = 30;
const DEADZONE = 0.12;

export default function VirtualJoystick() {
  const virtualInput = usePortfolioStore((s) => s.virtualInput);
  const padRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprinting, setSprinting] = useState(false);

  useEffect(() => {
    return () => {
      virtualInput.moveX = 0;
      virtualInput.moveZ = 0;
      virtualInput.sprint = false;
      virtualInput.jumpQueued = false;
    };
  }, [virtualInput]);

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    const nx = dx / MAX_RADIUS;
    const ny = dy / MAX_RADIUS;
    const mag = Math.hypot(nx, ny);
    if (mag < DEADZONE) {
      virtualInput.moveX = 0;
      virtualInput.moveZ = 0;
    } else {
      virtualInput.moveX = nx;
      virtualInput.moveZ = ny;
    }
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    virtualInput.moveX = 0;
    virtualInput.moveZ = 0;
  };

  const toggleSprint = () => {
    setSprinting((prev) => {
      const next = !prev;
      virtualInput.sprint = next;
      return next;
    });
  };

  const triggerJump = () => {
    virtualInput.jumpQueued = true;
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
        aria-label="Palanca de desplazamiento"
        onPointerDown={(event) => {
          event.stopPropagation();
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
          Correr
        </button>
        <button
          type="button"
          className="virtual-action-btn is-jump"
          onPointerDown={(event) => {
            event.stopPropagation();
            triggerJump();
          }}
          onClick={(event) => {
            if (event.detail === 0) triggerJump();
          }}
        >
          Saltar
        </button>
      </div>
    </div>
  );
}
