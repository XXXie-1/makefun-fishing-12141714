// Keyboard and pointer input. The cast/strike key and the mouse are one action; during a fight
// the same key is held to reel and released to give line. One-shot presses are queued, so a tap
// between two frames is never lost or counted twice.

export function createInput(canvas) {
  let down = false;
  let pointer = { x: 0, y: 0 };
  let press = false;
  let release = false;
  let hotkey = '';
  let lastPointerDown = false;

  const POINTER_KEYS = new Set(['Space', 'Enter']);

  function setDown(value) {
    if (value && !down) press = true;
    if (!value && down) release = true;
    down = value;
  }

  window.addEventListener('keydown', (event) => {
    if (POINTER_KEYS.has(event.code)) {
      if (!event.repeat) setDown(true);
      event.preventDefault();
      return;
    }
    if (event.repeat) return;
    if (event.code === 'KeyT') hotkey = 'spots';
    else if (event.code === 'KeyL') hotkey = 'creel';
    else if (event.code === 'KeyE') hotkey = 'nextRod';
    else if (event.code === 'KeyQ') hotkey = 'nextLure';
    else if (event.code === 'KeyR') hotkey = 'recall';
    else if (event.code === 'Escape') hotkey = 'close';
    else return;
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    if (POINTER_KEYS.has(event.code)) {
      setDown(false);
      event.preventDefault();
    }
  });

  window.addEventListener('blur', () => setDown(false));

  function localPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const x = (event.clientX - rect.left - (rect.width - 1280 * scale) / 2) / scale;
    const y = (event.clientY - rect.top - (rect.height - 720 * scale) / 2) / scale;
    return { x, y };
  }

  canvas.addEventListener('pointermove', (event) => {
    pointer = localPoint(event);
  });

  canvas.addEventListener('pointerdown', (event) => {
    pointer = localPoint(event);
    lastPointerDown = true;
    setDown(true);
    canvas.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });

  canvas.addEventListener('pointerup', (event) => {
    setDown(false);
    canvas.releasePointerCapture?.(event.pointerId);
    event.preventDefault();
  });

  canvas.addEventListener('pointercancel', () => setDown(false));

  return {
    /** Space, Enter or the mouse is being held: the reel is winding. */
    held() {
      return down;
    },
    /** A new press happened since the last frame. */
    pressed() {
      const value = press;
      press = false;
      return value;
    },
    /** A release happened since the last frame. */
    released() {
      const value = release;
      release = false;
      return value;
    },
    /** The last click, in 1280x720 scene units, and whether it has been read. */
    takeClick() {
      if (!lastPointerDown) return null;
      lastPointerDown = false;
      return { ...pointer };
    },
    takeHotkey() {
      const value = hotkey;
      hotkey = '';
      return value;
    },
    pointer() {
      return pointer;
    },
  };
}
