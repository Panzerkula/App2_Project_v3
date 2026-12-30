import { showCropModal } from "./crop.mjs";

const DEFAULT_PIC = "/assets/no_pic.png";

export function renderAccountView(user) {
  document.getElementById("account-username").textContent = user.username;
  document.getElementById("account-email").textContent = user.mail;

  const profile_pic = document.getElementById("profile-pic");
  profile_pic.src = user.profilePic || DEFAULT_PIC;
}

export function wireEditAccount(showEdit) {
  const button = document.getElementById("edit-user-btn");
  if (!button) return;
  button.addEventListener("click", showEdit);
}

export function wireDeleteAccount(api, onSuccess) {
  const button = document.getElementById("delete-user-btn");
  if (!button) return;

  button.addEventListener("click", async () => {
    if (!confirm("Delete account?")) return;
    await api.deleteMe();
    onSuccess();
  });
}

export function wireEditForm(api, reloadUser, user) {
  const form = document.getElementById("edit-form");
  const output = document.getElementById("output");
  const preview = document.getElementById("edit-profile-pic");
  const file_input = document.getElementById("profile-pic-input");
  const remove_button = document.getElementById("remove-pic-btn");
  const choose_button = document.getElementById("choose-pic-btn");
  choose_button.addEventListener("click", () => file_input.click());

  // undefined = unchanged, otherwise the new picture (data URL or default path)
  let new_profile_pic;

  preview.src = user?.profilePic || DEFAULT_PIC;

  file_input.addEventListener("change", async () => {
    const file = file_input.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      output.textContent = "Please choose an image file.";
      file_input.value = "";
      return;
    }
    try {
      const cropped = await showCropModal(file);
      output.textContent = "";
      if (!cropped) return;
      new_profile_pic = cropped;
      preview.src = new_profile_pic;
    } catch (error) {
      output.textContent = error.message;
    } finally {
      // Lets the same file be chosen again to redo the crop
      file_input.value = "";
    }
  });

  remove_button.addEventListener("click", () => {
    new_profile_pic = DEFAULT_PIC;
    file_input.value = "";
    preview.src = DEFAULT_PIC;
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      const payload = {
        username: form.username.value || undefined,
        password: form.password.value || undefined,
      };
      if (new_profile_pic !== undefined) payload.profilePic = new_profile_pic;
      await api.updateMe(payload);
      reloadUser();
    } catch (error) {
      output.textContent = error.message;
    }
  });
}

export function wireReturnFromEdit(showDashboard) {
  const button = document.getElementById("return-to-loggedIn");
  if (!button) return;
  button.addEventListener("click", showDashboard);
}

export function wireBackToDashboard(showDashboard) {
  const button = document.getElementById("back-to-dashboard-btn");
  if (!button) return;
  button.addEventListener("click", showDashboard);
}