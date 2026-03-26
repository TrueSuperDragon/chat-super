document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-particles]").forEach((button) => {
    button.addEventListener("click", (event) => {
      const rect = button.getBoundingClientRect();
      for (let index = 0; index < 8; index += 1) {
        const particle = document.createElement("span");
        particle.className = "particle";
        const size = 5 + Math.random() * 8;
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.left = `${event.clientX - rect.left}px`;
        particle.style.top = `${event.clientY - rect.top}px`;
        particle.style.background = index % 2 === 0 ? "rgba(255, 180, 140, 0.9)" : "rgba(255, 100, 140, 0.8)";
        particle.style.setProperty("--dx", `${(Math.random() - 0.5) * 76}px`);
        particle.style.setProperty("--dy", `${(Math.random() - 0.5) * 76}px`);
        button.appendChild(particle);
        setTimeout(() => particle.remove(), 720);
      }
    });
  });
});
