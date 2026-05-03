/* ─── auth.js — Login / Signup logic for landing page ─── */

// Show a modal dialog
function showModal(id) {
  document.getElementById(id).classList.remove('hidden');
}

// Hide a modal dialog
function hideModal(id) {
  document.getElementById(id).classList.add('hidden');
}

// Switch between login and signup modals
function switchModal(hideId, showId) {
  hideModal(hideId);
  showModal(showId);
}

// Display an error message inside a modal
function showError(elementId, message) {
  const el = document.getElementById(elementId);
  el.textContent = message;
  el.classList.remove('hidden');
}

function hideError(elementId) {
  document.getElementById(elementId).classList.add('hidden');
}

// ── SIGNUP ──
async function doSignup() {
  hideError('signupError');

  const name     = document.getElementById('signupName').value.trim();
  const email    = document.getElementById('signupEmail').value.trim();
  const password = document.getElementById('signupPassword').value;
  const age      = document.getElementById('signupAge').value;
  const gender   = document.getElementById('signupGender').value;

  // Client-side validation
  if (!name)              return showError('signupError', 'Please enter your name.');
  if (!email)             return showError('signupError', 'Please enter your email.');
  if (password.length < 6) return showError('signupError', 'Password must be at least 6 characters.');

  try {
    const res  = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, age: age || null, gender: gender || null })
    });
    const data = await res.json();

    if (!res.ok) return showError('signupError', data.error || 'Signup failed.');

    // Redirect to dashboard on success
    window.location.href = '/dashboard';
  } catch (e) {
    showError('signupError', 'Network error. Please try again.');
  }
}

// ── LOGIN ──
async function doLogin() {
  hideError('loginError');

  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!email || !password) return showError('loginError', 'Please enter email and password.');

  try {
    const res  = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();

    if (!res.ok) return showError('loginError', data.error || 'Login failed.');

    window.location.href = '/dashboard';
  } catch (e) {
    showError('loginError', 'Network error. Please try again.');
  }
}

// Allow pressing Enter key to submit forms
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    if (!document.getElementById('loginModal').classList.contains('hidden'))  doLogin();
    if (!document.getElementById('signupModal').classList.contains('hidden')) doSignup();
  }
});
