import { useEffect, useRef, useState } from 'react';

interface GamepadActions {
  onTogglePlay: () => void;
  onReset: () => void;
  onPrevCue: () => void;
  onNextCue: () => void;
  onAdjustSpeed: (delta: number) => void;
  onScrub: (deltaPx: number) => void;
}

export function useGamepadControl(actions: GamepadActions) {
  const [connectedName, setConnectedName] = useState<string | null>(null);
  const actionsRef = useRef(actions);
  actionsRef.current = actions;

  useEffect(() => {
    const prevButtons = new Map<number, boolean[]>();
    let rafId = 0;

    const syncConnection = () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const active = Array.from(pads).find((p): p is Gamepad => Boolean(p && p.connected));
      setConnectedName(active ? active.id.slice(0, 36) : null);
    };

    const poll = () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const pad of pads) {
        if (!pad || !pad.connected) continue;

        const prev = prevButtons.get(pad.index) ?? [];
        const pressedNow = pad.buttons.map((b) => b.pressed);

        const justPressed = (idx: number) => pressedNow[idx] && !prev[idx];

        if (justPressed(0)) actionsRef.current.onTogglePlay(); // A / Cross
        if (justPressed(1)) actionsRef.current.onReset(); // B / Circle
        if (justPressed(4)) actionsRef.current.onPrevCue(); // LB
        if (justPressed(5)) actionsRef.current.onNextCue(); // RB
        if (justPressed(12)) actionsRef.current.onAdjustSpeed(3); // D-Pad Up
        if (justPressed(13)) actionsRef.current.onAdjustSpeed(-3); // D-Pad Down

        // Left stick vertical axis for smooth manual scrub
        const axisY = pad.axes[1] ?? 0;
        if (Math.abs(axisY) > 0.22) {
          actionsRef.current.onScrub(axisY * 9);
        }

        prevButtons.set(pad.index, pressedNow);
      }

      rafId = window.requestAnimationFrame(poll);
    };

    const handleConnected = () => syncConnection();
    const handleDisconnected = () => syncConnection();

    window.addEventListener('gamepadconnected', handleConnected);
    window.addEventListener('gamepaddisconnected', handleDisconnected);
    syncConnection();
    rafId = window.requestAnimationFrame(poll);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('gamepadconnected', handleConnected);
      window.removeEventListener('gamepaddisconnected', handleDisconnected);
    };
  }, []);

  return { connectedName };
}
