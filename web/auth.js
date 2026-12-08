
const SUPABASE_URL = "https://zaugzicxdtmpiosestki.supabase.co";
const SUPABASE_KEY = "sb_publishable_UYAn7JQMrFzEfqsXlncbOw_1ZC_0MRY";

document.addEventListener("DOMContentLoaded", async () => {
  const authRoot = document.createElement("div");
  authRoot.id = "chartpulse-auth";

  authRoot.innerHTML = `
    <div class="cp-auth-card">
      <h1>CHARTPULSE AI</h1>
      <p>Your AI Trading Intelligence</p>

      <h2 id="cp-auth-heading">Welcome Back</h2>

      <form id="cp-auth-form">
        <input
          id="cp-auth-email"
          type="email"
          placeholder="Email address"
          autocomplete="email"
          required
        >

        <input
          id="cp-auth-password"
          type="password"
          placeholder="Password"
          autocomplete="current-password"
          minlength="8"
          required
        >

        <button type="submit" id="cp-auth-submit">
          Sign In
        </button>
      </form>

      <p id="cp-auth-message"></p>

      <button type="button" id="cp-auth-toggle">
        Don't have an account? Sign Up
      </button>
    </div>
  `;

  document.body.appendChild(authRoot);

  const style = document.createElement("style");

  style.textContent = `
    body.cp-logged-out > :not(#chartpulse-auth):not(script):not(style) {
      display: none !important;
    }

    #chartpulse-auth {
      position: fixed;
      inset: 0;
      z-index: 999999;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: #080d18;
      color: #ffffff;
      font-family: Arial, sans-serif;
    }

    .cp-auth-card {
      width: 100%;
      max-width: 390px;
      padding: 28px;
      border: 1px solid #303b50;
      border-radius: 18px;
      background: #111827;
      text-align: center;
    }

    .cp-auth-card input {
      box-sizing: border-box;
      width: 100%;
      margin: 10px 0;
      padding: 14px;
      border: 1px solid #39465c;
      border-radius: 9px;
      background: #080d18;
      color: white;
    }

    .cp-auth-card button,
    #cp-auth-signout {
      padding: 13px 18px;
      border: 0;
      border-radius: 9px;
      background: #e63946;
      color: white;
      cursor: pointer;
    }

    .cp-auth-card button:disabled {
      opacity: 0.6;
    }

    #cp-auth-signout {
      position: fixed;
      top: 12px;
      right: 12px;
      z-index: 99999;
    }

    body.cp-logged-out #cp-auth-signout {
      display: none;
    }

    #cp-auth-message {
      overflow-wrap: anywhere;
    }
  `;

  document.head.appendChild(style);

  const heading = document.getElementById("cp-auth-heading");
  const form = document.getElementById("cp-auth-form");
  const submit = document.getElementById("cp-auth-submit");
  const toggle = document.getElementById("cp-auth-toggle");
  const message = document.getElementById("cp-auth-message");

  const signout = document.createElement("button");
  signout.id = "cp-auth-signout";
  signout.type = "button";
  signout.textContent = "Sign Out";
  document.body.appendChild(signout);

  let isSignUp = false;

  function showAuth() {
    document.body.classList.add("cp-logged-out");
    authRoot.style.display = "flex";
    signout.style.display = "none";
  }

  function hideAuth() {
    document.body.classList.remove("cp-logged-out");
    authRoot.style.display = "none";
    signout.style.display = "block";
  }

  function showError(error) {
    message.textContent =
      error?.message || "Authentication failed. Please try again.";
  }

  if (!window.supabase?.createClient) {
    showAuth();
    message.textContent =
      "Authentication service failed to load. Please refresh and try again.";
    form.style.display = "none";
    toggle.style.display = "none";
    return;
  }

  const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );
window.chartPulseSupabase = supabaseClient;
  toggle.addEventListener("click", () => {
    isSignUp = !isSignUp;

    heading.textContent = isSignUp
      ? "Create Account"
      : "Welcome Back";

    submit.textContent = isSignUp ? "Sign Up" : "Sign In";

    toggle.textContent = isSignUp
      ? "Already have an account? Sign In"
      : "Don't have an account? Sign Up";

    document.getElementById("cp-auth-password").autocomplete =
      isSignUp ? "new-password" : "current-password";

    message.textContent = "";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document
      .getElementById("cp-auth-email")
      .value.trim();

    const password = document
      .getElementById("cp-auth-password")
      .value;

    submit.disabled = true;
    message.textContent = "Please wait...";

    try {
      const result = isSignUp
        ? await supabaseClient.auth.signUp({ email, password })
        : await supabaseClient.auth.signInWithPassword({ email, password });

      if (result.error) throw result.error;

      if (isSignUp && !result.data.session) {
        message.textContent =
          "Account created! Check your email to confirm your account.";
      } else {
        message.textContent = "Signed in successfully!";
        hideAuth();
        window.location.reload();
      }
    } catch (error) {
      showError(error);
    } finally {
      submit.disabled = false;
    }
  });

  signout.addEventListener("click", async () => {
    signout.disabled = true;

    try {
      const { error } = await supabaseClient.auth.signOut();

      if (error) throw error;

      showAuth();
      message.textContent = "You have signed out.";
    } catch (error) {
      alert(error.message || "Could not sign out.");
    } finally {
      signout.disabled = false;
    }
  });

  // Keep the dashboard hidden while checking the session.
  showAuth();
  message.textContent = "Checking your account...";

  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    showError(error);
    return;
  }

  if (data.session) {
    hideAuth();
  } else {
    showAuth();
    message.textContent = "";
  }

  supabaseClient.auth.onAuthStateChange((event, session) => {
    if (session) {
      hideAuth();
    } else {
      showAuth();
    }
  });
});
