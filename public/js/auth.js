document.addEventListener('DOMContentLoaded', () => {
  // Redirect if already logged in
  if (localStorage.getItem('kec_token')) {
    const ref = new URLSearchParams(window.location.search).get('ref');
    window.location.href = ref || '/';
    return;
  }

  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const loginError = document.getElementById('login-error');
  const registerError = document.getElementById('register-error');
  const loginBtn = document.getElementById('login-btn');
  const registerBtn = document.getElementById('register-btn');

  // Tab switching
  tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    loginError.classList.remove('visible');
  });

  tabRegister.addEventListener('click', () => {
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
    registerForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
    registerError.classList.remove('visible');
  });

  function showError(el, msg) {
    el.textContent = msg;
    el.classList.add('visible');
  }

  function hideError(el) {
    el.classList.remove('visible');
  }

  function storeAndRedirect(data) {
    localStorage.setItem('kec_token', data.token);
    localStorage.setItem('kec_user', JSON.stringify(data.user));
    const ref = new URLSearchParams(window.location.search).get('ref');
    window.location.href = ref || '/';
  }

  // Login
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError(loginError);

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
      showError(loginError, 'Please enter your email and password.');
      return;
    }

    loginBtn.disabled = true;
    loginBtn.textContent = 'Signing in…';

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        storeAndRedirect(data);
      } else {
        showError(loginError, data.error || 'Login failed. Please try again.');
        loginBtn.disabled = false;
        loginBtn.textContent = 'Sign In';
      }
    } catch {
      showError(loginError, 'Network error. Please check your connection.');
      loginBtn.disabled = false;
      loginBtn.textContent = 'Sign In';
    }
  });

  // Register
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError(registerError);

    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;

    if (!name) return showError(registerError, 'Please enter your name.');
    if (!email) return showError(registerError, 'Please enter your email.');
    if (password.length < 8) return showError(registerError, 'Password must be at least 8 characters.');
    if (password !== confirm) return showError(registerError, 'Passwords do not match.');

    registerBtn.disabled = true;
    registerBtn.textContent = 'Creating account…';

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        storeAndRedirect(data);
      } else {
        showError(registerError, data.error || 'Registration failed. Please try again.');
        registerBtn.disabled = false;
        registerBtn.textContent = 'Create Account';
      }
    } catch {
      showError(registerError, 'Network error. Please check your connection.');
      registerBtn.disabled = false;
      registerBtn.textContent = 'Create Account';
    }
  });
});
