export function showModal({ title, message, input = false, confirm_text = "Confirm" }) {
  return new Promise(resolve => {
    const modal = document.getElementById("ui-modal");
    const title_element = document.getElementById("modal-title");
    const message_element = document.getElementById("modal-message");
    const input_element = document.getElementById("modal-input");
    const cancel_button = document.getElementById("modal-cancel-btn");
    const confirm_button = document.getElementById("modal-confirm-btn");

    title_element.textContent = title;
    message_element.textContent = message;
    confirm_button.textContent = confirm_text;

    input_element.hidden = !input;
    if (input) {
      input_element.value = "";
      input_element.focus();
    }

    modal.classList.remove("hidden");

    function closeModal(result) {
      modal.classList.add("hidden");
      confirm_button.removeEventListener("click", onConfirm);
      cancel_button.removeEventListener("click", onCancel);
      resolve(result);
    }

    function onConfirm() {
      closeModal(input ? input_element.value.trim() : true);
    }

    function onCancel() {
      closeModal(false);
    }

    confirm_button.addEventListener("click", onConfirm);
    cancel_button.addEventListener("click", onCancel);
  });
}