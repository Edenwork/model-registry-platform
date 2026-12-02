const loginForm = document.getElementById('login-form');
const loginAccount = document.getElementById('login-account');
const loginPassword = document.getElementById('login-password');
const passwordToggle = document.getElementById('login-password-toggle');
const eye = document.getElementById('login-eye');
const eyeOff = document.getElementById('login-eye-off');
const loginFeedback = document.getElementById('login-feedback');

function showLoginPassword(visible) {
  loginPassword.type = visible ? 'text' : 'password';
  passwordToggle.setAttribute('aria-pressed', String(visible));
  eye.toggleAttribute('hidden', visible);
  eyeOff.toggleAttribute('hidden', !visible);
}

passwordToggle.addEventListener('click', () => showLoginPassword(loginPassword.type === 'password'));
document.getElementById('login-forgot').addEventListener('click', () => {
  loginFeedback.textContent = '請聯絡系統管理員重設密碼。';
});

loginAccount.addEventListener('input', () => loginAccount.setCustomValidity(''));
loginForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!loginAccount.value.trim()) {
    loginAccount.setCustomValidity('請輸入電子郵件或帳號。');
    loginAccount.reportValidity();
    return;
  }

  // The prototype navigates locally. Neither form field is submitted.
  loginForm.reset();
  showLoginPassword(false);
  location.assign(loginForm.action);
});
