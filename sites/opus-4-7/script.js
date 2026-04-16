// Fill copyright year
document.getElementById("year").textContent = new Date().getFullYear();

// Reveal sections on scroll
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll(".section, .hero").forEach((el) => {
  el.classList.add("reveal");
  observer.observe(el);
});

// Add reveal styles programmatically so the CSS file stays focused on layout
const style = document.createElement("style");
style.textContent = `
  .reveal { opacity: 0; transform: translateY(16px); transition: opacity .7s ease, transform .7s ease; }
  .reveal.is-visible { opacity: 1; transform: none; }
  @media (prefers-reduced-motion: reduce) {
    .reveal { opacity: 1; transform: none; transition: none; }
  }
`;
document.head.appendChild(style);
