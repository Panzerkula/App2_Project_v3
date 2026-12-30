const PIC_SIZE = 256;
const MAX_ZOOM = 5;
const KEY_STEP = 0.05;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image"));
    };
    image.src = url;
  });
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

// Lets the user position and zoom the image in a modal.
// Resolves to a small square JPEG data URL, or null if cancelled
export async function showCropModal(file) {
  const image = await loadImage(file);

  const modal = document.getElementById("crop-modal");
  const canvas = document.getElementById("crop-canvas");
  const slider = document.getElementById("crop-zoom");
  const confirm_button = document.getElementById("crop-confirm-btn");
  const cancel_button = document.getElementById("crop-cancel-btn");

  // The visible square, in image pixels: centre point and zoom level
  let center_x = image.width / 2;
  let center_y = image.height / 2;
  let zoom = 1;

  const getSideLength = () => Math.min(image.width, image.height) / zoom;

  function drawTo(target_canvas) {
    const context = target_canvas.getContext("2d");
    const side_length = getSideLength();
    context.imageSmoothingQuality = "high";
    context.fillStyle = "#fff";
    context.fillRect(0, 0, target_canvas.width, target_canvas.height);
    context.drawImage(
      image,
      center_x - side_length / 2, center_y - side_length / 2, side_length, side_length,
      0, 0, target_canvas.width, target_canvas.height
    );
  }

  // Keeps the square inside the image, so there are never empty edges
  function updatePreview() {
    const half_side = getSideLength() / 2;
    center_x = clamp(center_x, half_side, image.width - half_side);
    center_y = clamp(center_y, half_side, image.height - half_side);
    slider.value = zoom;
    drawTo(canvas);
  }

  function setZoom(value) {
    zoom = clamp(value, 1, MAX_ZOOM);
    updatePreview();
  }

  // One pointer drags, two pointers pinch
  const pointers = new Map();

  function getPinchDistance() {
    const [first, second] = [...pointers.values()];
    return Math.hypot(first.x - second.x, first.y - second.y);
  }

  function onPointerDown(event) {
    if (pointers.size === 2) return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  function onPointerMove(event) {
    const last_position = pointers.get(event.pointerId);
    if (!last_position) return;

    const previous_distance = pointers.size === 2 ? getPinchDistance() : 0;
    const image_pixels_per_screen_pixel = getSideLength() / canvas.clientWidth / pointers.size;
    center_x -= (event.clientX - last_position.x) * image_pixels_per_screen_pixel;
    center_y -= (event.clientY - last_position.y) * image_pixels_per_screen_pixel;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (previous_distance) zoom = clamp(zoom * (getPinchDistance() / previous_distance), 1, MAX_ZOOM);
    updatePreview();
  }

  function onPointerUp(event) {
    pointers.delete(event.pointerId);
  }

  function onWheel(event) {
    event.preventDefault();
    setZoom(zoom * (event.deltaY < 0 ? 1.1 : 1 / 1.1));
  }

  function onKeyDown(event) {
    const step = getSideLength() * KEY_STEP;
    if (event.key === "ArrowLeft") center_x -= step;
    else if (event.key === "ArrowRight") center_x += step;
    else if (event.key === "ArrowUp") center_y -= step;
    else if (event.key === "ArrowDown") center_y += step;
    else return;
    event.preventDefault();
    updatePreview();
  }

  modal.classList.remove("hidden");
  slider.max = MAX_ZOOM;
  updatePreview();

  return new Promise(resolve => {
    const listener_controller = new AbortController();
    const addListener = (target, type, handler) =>
      target.addEventListener(type, handler, { signal: listener_controller.signal, passive: false });

    function closeModal(result) {
      listener_controller.abort();
      modal.classList.add("hidden");
      resolve(result);
    }

    addListener(canvas, "pointerdown", onPointerDown);
    addListener(canvas, "pointermove", onPointerMove);
    addListener(canvas, "pointerup", onPointerUp);
    addListener(canvas, "pointercancel", onPointerUp);
    addListener(canvas, "wheel", onWheel);
    addListener(canvas, "keydown", onKeyDown);
    addListener(slider, "input", () => setZoom(Number(slider.value)));
    addListener(cancel_button, "click", () => closeModal(null));
    addListener(confirm_button, "click", () => {
      const output = document.createElement("canvas");
      output.width = output.height = PIC_SIZE;
      drawTo(output);
      closeModal(output.toDataURL("image/jpeg", 0.85));
    });
  });
}
