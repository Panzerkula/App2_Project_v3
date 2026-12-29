const PIC_SIZE = 256;
const MAX_ZOOM = 5;
const KEY_STEP = 0.05;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image"));
    };
    img.src = url;
  });
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

// Lets the user position and zoom the image in a modal.
// Resolves to a small square JPEG data URL, or null if cancelled
export async function showCropModal(file) {
  const img = await loadImage(file);

  const modal = document.getElementById("crop-modal");
  const canvas = document.getElementById("crop-canvas");
  const slider = document.getElementById("crop-zoom");
  const confirmBtn = document.getElementById("crop-confirm-btn");
  const cancelBtn = document.getElementById("crop-cancel-btn");

  // The visible square, in image pixels: centre point and zoom level
  let x = img.width / 2;
  let y = img.height / 2;
  let zoom = 1;

  const side = () => Math.min(img.width, img.height) / zoom;

  function drawTo(target) {
    const ctx = target.getContext("2d");
    const s = side();
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, target.width, target.height);
    ctx.drawImage(img, x - s / 2, y - s / 2, s, s, 0, 0, target.width, target.height);
  }

  // Keeps the square inside the image, so there are never empty edges
  function update() {
    const half = side() / 2;
    x = clamp(x, half, img.width - half);
    y = clamp(y, half, img.height - half);
    slider.value = zoom;
    drawTo(canvas);
  }

  function setZoom(value) {
    zoom = clamp(value, 1, MAX_ZOOM);
    update();
  }

  // One pointer drags, two pointers pinch
  const pointers = new Map();

  function pinchDistance() {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function onPointerDown(e) {
    if (pointers.size === 2) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  function onPointerMove(e) {
    const last = pointers.get(e.pointerId);
    if (!last) return;

    const before = pointers.size === 2 ? pinchDistance() : 0;
    const imagePixels = side() / canvas.clientWidth / pointers.size;
    x -= (e.clientX - last.x) * imagePixels;
    y -= (e.clientY - last.y) * imagePixels;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (before) zoom = clamp(zoom * (pinchDistance() / before), 1, MAX_ZOOM);
    update();
  }

  function onPointerUp(e) {
    pointers.delete(e.pointerId);
  }

  function onWheel(e) {
    e.preventDefault();
    setZoom(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
  }

  function onKeyDown(e) {
    const step = side() * KEY_STEP;
    if (e.key === "ArrowLeft") x -= step;
    else if (e.key === "ArrowRight") x += step;
    else if (e.key === "ArrowUp") y -= step;
    else if (e.key === "ArrowDown") y += step;
    else return;
    e.preventDefault();
    update();
  }

  modal.classList.remove("hidden");
  slider.max = MAX_ZOOM;
  update();

  return new Promise(resolve => {
    const listeners = new AbortController();
    const on = (target, type, handler) =>
      target.addEventListener(type, handler, { signal: listeners.signal, passive: false });

    function close(result) {
      listeners.abort();
      modal.classList.add("hidden");
      resolve(result);
    }

    on(canvas, "pointerdown", onPointerDown);
    on(canvas, "pointermove", onPointerMove);
    on(canvas, "pointerup", onPointerUp);
    on(canvas, "pointercancel", onPointerUp);
    on(canvas, "wheel", onWheel);
    on(canvas, "keydown", onKeyDown);
    on(slider, "input", () => setZoom(Number(slider.value)));
    on(cancelBtn, "click", () => close(null));
    on(confirmBtn, "click", () => {
      const output = document.createElement("canvas");
      output.width = output.height = PIC_SIZE;
      drawTo(output);
      close(output.toDataURL("image/jpeg", 0.85));
    });
  });
}
