document.addEventListener("DOMContentLoaded", () => {
  const filterButtons = document.querySelectorAll(".filter-btn");
  const cards = document.querySelectorAll(".card");

  // Saludo periódico del personaje de la sección de desarrollador.
  const memberCard = document.querySelector(".member-card");
  if (memberCard) {
    const wave = () => {
      memberCard.classList.add("is-waving");
      setTimeout(() => memberCard.classList.remove("is-waving"), 2600);
    };
    setTimeout(wave, 800);
    setInterval(wave, 7000);
  }

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      // Quitar estado activo a todos los botones y dárselo al seleccionado
      filterButtons.forEach((btn) => btn.classList.remove("active"));
      button.classList.add("active");

      const filterValue = button.getAttribute("data-filter");

      cards.forEach((card) => {
        const cardCategory = card.getAttribute("data-category");

        if (filterValue === "all" || filterValue === cardCategory) {
          card.classList.remove("hidden");
        } else {
          card.classList.add("hidden");
        }
      });
    });
  });
});