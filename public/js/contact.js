document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const submitBtn = document.getElementById('contact-submit');
  const statusEl = document.getElementById('contact-status');

  function showStatus(msg, type) {
    statusEl.textContent = msg;
    statusEl.className = type; // 'success' or 'error'
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    statusEl.className = '';
    statusEl.textContent = '';

    const token = localStorage.getItem('kec_token');
    if (!token) {
      window.location.href = '/auth.html?ref=' + encodeURIComponent(window.location.pathname + '#contact');
      return;
    }

    const subject = form.subject.value.trim();
    const message = form.message.value.trim();

    if (!subject) return showStatus('Please enter a subject.', 'error');
    if (!message) return showStatus('Please enter a message.', 'error');

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ subject, message }),
      });

      if (res.status === 401) {
        localStorage.removeItem('kec_token');
        localStorage.removeItem('kec_user');
        window.location.href = '/auth.html?ref=' + encodeURIComponent(window.location.pathname + '#contact');
        return;
      }

      const data = await res.json();

      if (res.ok) {
        form.reset();
        showStatus(
          data.warning
            ? 'Message saved! (Note: email notification is temporarily unavailable.)'
            : 'Message sent! Keven will be in touch.',
          'success'
        );
      } else {
        showStatus(data.error || 'Something went wrong. Please try again.', 'error');
      }
    } catch {
      showStatus('Network error. Please check your connection.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send Message';
    }
  });
});
