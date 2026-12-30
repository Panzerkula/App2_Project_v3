export function initSignupView(state) {
  const form = document.getElementById("signup-form");
  if (!form) return;

  form.username.value = state.signup.username;
  form.password.value = state.signup.password;
  form.mail.value = state.signup.mail;
  form.acceptTos.checked = state.signup.accept_tos;

  form.username.addEventListener("input", event => {
    state.signup.username = event.target.value;
  });

  form.password.addEventListener("input", event => {
    state.signup.password = event.target.value;
  });

  form.mail.addEventListener("input", event => {
    state.signup.mail = event.target.value;
  });

  form.acceptTos.addEventListener("change", event => {
    state.signup.accept_tos = event.target.checked;
  });
}

export function initLoginView(state) {
  const username = document.getElementById("username");
  const password = document.getElementById("password");
  if (!username || !password) return;

  username.value = state.login.username;
  password.value = state.login.password;

  username.addEventListener("input", event => {
    state.login.username = event.target.value;
  });

  password.addEventListener("input", event => {
    state.login.password = event.target.value;
  });
}

export function wireSignup(api, onSuccess) {
  const form = document.getElementById("signup-form");
  const output = document.getElementById("output");

  form.addEventListener("submit", async event => {
    event.preventDefault();
    try {
      await api.signup({
        username: form.username.value,
        password: form.password.value,
        mail: form.mail.value,
        acceptTos: form.acceptTos.checked
      });
      onSuccess();
    } catch {
      output.textContent = "Username taken";
    }
  });
}

export function wireLogin(api, onSuccess) {
  const form = document.getElementById("login-form");
  const output = document.getElementById("output");

  form.addEventListener("submit", async event => {
    event.preventDefault();
    try {
      await api.login({
        username: form.username.value,
        password: form.password.value
      });
      onSuccess();
    } catch (error) {
      output.textContent = error.message;
    }
  });
}

export function wireCreateAccountLink(showSignUp) {
  const link = document.getElementById("create-account-link");
  if (!link) return;
  link.addEventListener("click", event => {
    event.preventDefault();
    showSignUp();
  });
}

export function wireBackToSignIn(showSignIn) {
  const link = document.getElementById("back-to-signin-link");
  if (!link) return;
  link.addEventListener("click", event => {
    event.preventDefault();
    showSignIn();
  });
}

export function wireTosLink(showTos) {
  const link = document.getElementById("tos-link");
  if (!link) return;
  link.addEventListener("click", event => {
    event.preventDefault();
    showTos();
  });
}

export function wireBackFromTos(showSignUp) {
  const button = document.getElementById("back-from-tos-btn");
  if (!button) return;
  button.addEventListener("click", showSignUp);
}