
const SUPABASE_URL = "https://zaugzicxdtmpiosestki.supabase.co";
const SUPABASE_KEY = "sb_publishable_UYAn7JQMrFzEfqsXlncbOw_1ZC_0MRY";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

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
          required
        >

        <input
          id="cp-auth-password"
          type="password"
          placeholder="Password"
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

  const form = document.getElementById("cp-auth-form");
  const heading = document.getElementById("cp-auth-heading");
  const submit = document.getElementById("cp-auth-submit");
  const toggle = document.getElementById("cp-auth-toggle");
  const message = document.getElementById("cp-auth-message");

  let isSignUp = false;

  function showAuth() {
    authRoot.style.display = "flex";
    document.body.classList.add("cp-logged-out");
  }

  function hideAuth() {
    authRoot.style.display = "none";
    document.body.classList.remove("cp-logged-out");
  }

  toggle.addEventListener("click", () => {
    isSignUp = !isSignUp;
    heading.textContent = isSignUp ? "Create Account" : "Welcome Back";
    submit.textContent = isSignUp ? "Sign Up" : "Sign In";
    toggle.textContent = isSignUp
      ? "Already have an account? Sign In"
      : "Don't have an account? Sign Up";
    message.textContent = "";
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("cp-auth-email").value.trim();
    const password = document.getElementById("cp-auth-password").value;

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
      message.textContent = error.message || "Authentication failed.";
    } finally {
      submit.disabled = false;
    }
  });

  const { data } = await supabaseClient.auth.getSession();

  if (data.session) {
    hideAuth();
  } else {
    showAuth();
  }

  supabaseClient.auth.onAuthStateChange((event, session) => {
    if (session) {
      hideAuth();
    } else {
      showAuth();
    }
  });
});
