document.addEventListener('DOMContentLoaded', () => {
  // Auth state
  const token = localStorage.getItem('kec_token');
  const user = (() => {
    try { return JSON.parse(localStorage.getItem('kec_user')); } catch { return null; }
  })();

  const navAuth = document.getElementById('nav-auth');
  const contactGate = document.getElementById('contact-gate');
  const contactFormWrapper = document.getElementById('contact-form-wrapper');

  if (token && user) {
    navAuth.innerHTML = `
      <div class="nav-user">
        <span>Hi, ${escHtml(user.name.split(' ')[0])}</span>
        <button id="logout-btn">Logout</button>
      </div>
    `;
    document.getElementById('logout-btn').addEventListener('click', () => {
      localStorage.removeItem('kec_token');
      localStorage.removeItem('kec_user');
      window.location.reload();
    });
    if (contactGate) contactGate.style.display = 'none';
    if (contactFormWrapper) contactFormWrapper.style.display = 'block';
  }

  // Navbar scroll effect
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
  });

  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // Scroll-reveal
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
});

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
