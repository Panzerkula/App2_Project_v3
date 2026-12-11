const PIC_SIZE = 256;
const DEFAULT_PIC = "/assets/no_pic.png";

// Center-crops to a square, scales down, returns a small JPEG data URL
function resizeImage(file, size = PIC_SIZE) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const side = Math.min(img.width, img.height);
      const sx = (img.width - side) / 2;
      const sy = (img.height - side) / 2;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image"));
    };
    img.src = url;
  });
}

export function renderAccountView(user) {
  document.getElementById("account-username").textContent = user.username;
  document.getElementById("account-email").textContent = user.mail;

  const img = document.getElementById("profile-pic");
  img.src = user.profilePic || DEFAULT_PIC;
}

export function wireEditAccount(showEdit) {
  const btn = document.getElementById("edit-user-btn");
  if (!btn) return;
  btn.addEventListener("click", showEdit);
}

export function wireDeleteAccount(api, onSuccess) {
  const btn = document.getElementById("delete-user-btn");
  if (!btn) return;

  btn.addEventListener("click", async () => {
    if (!confirm("Delete account?")) return;
    await api.deleteMe();
    onSuccess();
  });
}

export function wireEditForm(api, reloadUser, user) {
  const form = document.getElementById("edit-form");
  const output = document.getElementById("output");
  const preview = document.getElementById("edit-profile-pic");
  const fileInput = document.getElementById("profile-pic-input");
  const removeBtn = document.getElementById("remove-pic-btn");
  const chooseBtn = document.getElementById("choose-pic-btn");
  chooseBtn.addEventListener("click", () => fileInput.click());

  // undefined = unchanged, otherwise the new picture (data URL or default path)
  let newPic;

  preview.src = user?.profilePic || DEFAULT_PIC;

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      output.textContent = "Please choose an image file.";
      fileInput.value = "";
      return;
    }
    try {
      newPic = await resizeImage(file);
      preview.src = newPic;
      output.textContent = "";
    } catch (err) {
      output.textContent = err.message;
    }
  });

  removeBtn.addEventListener("click", () => {
    newPic = DEFAULT_PIC;
    fileInput.value = "";
    preview.src = DEFAULT_PIC;
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const payload = {
        username: form.username.value || undefined,
        password: form.password.value || undefined,
      };
      if (newPic !== undefined) payload.profilePic = newPic;
      await api.updateMe(payload);
      reloadUser();
    } catch (err) {
      output.textContent = err.message;
    }
  });
}

export function wireReturnFromEdit(showDashboard) {
  const btn = document.getElementById("return-to-loggedIn");
  if (!btn) return;
  btn.addEventListener("click", showDashboard);
}

export function wireBackToDashboard(showDashboard) {
  const btn = document.getElementById("back-to-dashboard-btn");
  if (!btn) return;
  btn.addEventListener("click", showDashboard);
}