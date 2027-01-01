
import { db } from "./firebase.js";

import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const detailsContainer = document.getElementById("projectCarDetails");

const params = new URLSearchParams(window.location.search);
const carId = params.get("id");

async function loadProjectCar() {
  if (!carId) {
    detailsContainer.innerHTML = "<p>Vehicle not found.</p>";
    return;
  }

  try {
    const carRef = doc(db, "projectCars", carId);
    const snapshot = await getDoc(carRef);

    if (!snapshot.exists()) {
      detailsContainer.innerHTML = "<p>This vehicle is no longer available.</p>";
      return;
    }

    const car = snapshot.data();

    const images = [...new Set(
      [car.Image, ...(Array.isArray(car.Images) ? car.Images : [])]
        .filter(Boolean)
    )];

    const price = Number(car.Price || 0).toLocaleString("en-KE");

    detailsContainer.innerHTML = `
      <section class="project-details-layout">

        <div class="project-gallery">
          <img
            id="mainProjectImage"
            src="${images[0] || ""}"
            alt="${car.Brand || ""} ${car.Model || ""}"
          >

          <div class="project-thumbnails">
            ${images.map((image, index) => `
              <img
                src="${image}"
                alt="Vehicle photo ${index + 1}"
                class="project-thumbnail"
                data-index="${index}"
              >
            `).join("")}
          </div>
        </div>

        <div class="project-details-info">

          <span class="project-category">${car.Category || "Project Vehicle"}</span>

          <h1>${car.Brand || ""} ${car.Model || ""}</h1>

          <h2>KSh ${price}</h2>

          <p><strong>Year:</strong> ${car.Year || "Not specified"}</p>

          <p><strong>Condition:</strong> ${car.Condition || "Not specified"}</p>

          <p><strong>Location:</strong> ${car.Location || "Not specified"}</p>

          <h3>Vehicle Description</h3>

          <p>${car.Description || "No description provided."}</p>

          <a
            class="project-whatsapp"
            href="https://wa.me/254743485587?text=${encodeURIComponent(
              `Hello Masitsa Motors, I am interested in the ${car.Brand || ""} ${car.Model || ""} listed under Project Cars.`
            )}"
            target="_blank"
            rel="noopener"
          >
            Enquire on WhatsApp
          </a>

        </div>

      </section>
    `;

    const mainImage = document.getElementById("mainProjectImage");

    document.querySelectorAll(".project-thumbnail").forEach(thumbnail => {
      thumbnail.addEventListener("click", () => {
        mainImage.src = images[Number(thumbnail.dataset.index)];
      });
    });

  } catch (error) {
    console.error("Error loading vehicle:", error);
    detailsContainer.innerHTML =
      "<p>Unable to load vehicle details. Please try again.</p>";
  }
}

loadProjectCar();
