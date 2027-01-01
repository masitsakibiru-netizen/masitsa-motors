
import { db } from "./firebase.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const projectCarsGrid = document.getElementById("projectCarsGrid");
const filterButtons = document.querySelectorAll(".project-filters button");

let allProjectCars = [];

// LOAD PROJECT VEHICLES
async function loadProjectCars() {
  try {
    projectCarsGrid.innerHTML = "<p>Loading project vehicles...</p>";

    const snapshot = await getDocs(collection(db, "projectCars"));

    allProjectCars = snapshot.docs.map(document => ({
      id: document.id,
      ...document.data()
    }));

    // Show all vehicles initially
    displayProjectCars(allProjectCars);

    // Set All Projects as active
    filterButtons.forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.category === "All"
      );
    });

  } catch (error) {
    console.error("Error loading project cars:", error);

    projectCarsGrid.innerHTML = `
      <p class="project-error">
        Unable to load project vehicles.
        Please try again later.
      </p>
    `;
  }
}

// DISPLAY PROJECT VEHICLES
function displayProjectCars(cars) {
  projectCarsGrid.innerHTML = "";

  if (cars.length === 0) {
    projectCarsGrid.innerHTML = `
      <p class="project-empty">
        No project vehicles are currently available in this category.
      </p>
    `;
    return;
  }

  cars.forEach(car => {
    const card = document.createElement("article");
    card.className = "project-car-card";

    const image = car.Image || car.Images?.[0] || "";

    const price = Number(car.Price || 0).toLocaleString("en-KE");

    const brand = car.Brand || "";
    const model = car.Model || "";

    card.innerHTML = `
      <img
        src="${image}"
        alt="${brand} ${model}"
        loading="lazy"
      >

      <div class="project-car-info">

        <span class="project-category">
          ${car.Category || "Project Vehicle"}
        </span>

        <h3>${brand} ${model}</h3>

        <div class="project-car-specs">

          <p>
            <strong>Year:</strong>
            ${car.Year || "Not specified"}
          </p>

          <p>
            <strong>Condition:</strong>
            ${car.Condition || "Not specified"}
          </p>

          <p>
            <strong>Location:</strong>
            ${car.Location || "Not specified"}
          </p>

        </div>

        <h3 class="project-car-price">
          KSh ${price}
        </h3>

        <a href="project-car.html?id=${encodeURIComponent(car.id)}">
          View Details
        </a>

      </div>
    `;

    projectCarsGrid.appendChild(card);
  });
}

// CATEGORY FILTERS
filterButtons.forEach(button => {

  button.addEventListener("click", () => {

    const category = button.dataset.category;

    // Update active filter
    filterButtons.forEach(btn => {
      btn.classList.remove("active");
    });

    button.classList.add("active");

    // Display selected category
    if (category === "All") {

      displayProjectCars(allProjectCars);

    } else {

      const filteredCars = allProjectCars.filter(
        car => car.Category === category
      );

      displayProjectCars(filteredCars);

    }

  });

});

// START
loadProjectCars();
