import { showCropModal } from "./crop.mjs";

const DEFAULT_PIC = "/assets/no_pic.png";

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
      const cropped = await showCropModal(file);
      output.textContent = "";
      if (!cropped) return;
      newPic = cropped;
      preview.src = newPic;
    } catch (err) {
      output.textContent = err.message;
    } finally {
      // Lets the same file be chosen again to redo the crop
      fileInput.value = "";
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