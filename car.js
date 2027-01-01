
import { db } from "./firebase.js";
import {
  doc,
  getDoc,
  updateDoc,
  increment
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const params = new URLSearchParams(window.location.search);
const carId = params.get("id");
const carDetails = document.getElementById("carDetails");

async function loadCar() {
  if (!carId) {
    carDetails.innerHTML = `
      <div class="car-detail-card">
        <h2>No car selected.</h2>
        <a href="cars.html">← Back to Inventory</a>
      </div>`;
    return;
  }

  try {
    const carRef = doc(db, "car", carId);
    const carSnap = await getDoc(carRef);

    if (!carSnap.exists()) {
      carDetails.innerHTML = `
        <div class="car-detail-card">
          <h2>Car not found.</h2>
          <a href="cars.html">← Back to Inventory</a>
        </div>`;
      return;
    }

    const car = carSnap.data();

    // Increment view count
    await updateDoc(carRef, {
      views: increment(1)
    });

    const price = Number(car.Price || 0).toLocaleString();

    // Get all uploaded images, supporting older records too
    const images = [
      ...(Array.isArray(car.Images) ? car.Images : []),
      car.Image || car.image || ""
    ].filter((image, index, array) =>
      image && array.indexOf(image) === index
    );

    // Fallback image
    if (images.length === 0) {
      images.push("imgs/hero.jpg");
    }

    // WhatsApp message
    const waMsg = encodeURIComponent(
      `Hello Masitsa Motors! I am interested in the *${car.Brand || ""} ${car.Model || ""}* listed at *Ksh ${price}*.\n\nPlease send me more details, availability, and viewing arrangements.`
    );

    const waFloat = document.getElementById("waFloat");

    if (waFloat) {
      waFloat.href = `https://wa.me/254743485587?text=${waMsg}`;
    }

    document.title =
      `${car.Brand || ""} ${car.Model || ""} — Masitsa Motors`;

    carDetails.innerHTML = `
      <div class="car-detail-card">

        <a href="cars.html"
           style="display:inline-flex;align-items:center;gap:8px;color:var(--grey2);font-size:0.85rem;margin-bottom:24px;text-decoration:none;">
          <i class="fas fa-arrow-left"></i> Back to Inventory
        </a>

        <!-- Main image -->
        <div class="car-gallery">

          <img
            id="mainCarImage"
            class="main-car-image"
            src="${images[0]}"
            alt="${car.Brand || ""} ${car.Model || ""}"
            onerror="this.src='imgs/hero.jpg'"
          >

          <!-- Image navigation -->
          ${
            images.length > 1
              ? `
                <div class="gallery-navigation">
                  <button type="button" id="previousImage">❮</button>
                  <span id="imageCounter">1 / ${images.length}</span>
                  <button type="button" id="nextImage">❯</button>
                </div>
              `
              : ""
          }

          <!-- All uploaded image thumbnails -->
          ${
            images.length > 1
              ? `
                <div class="car-thumbnails">
                  ${images.map((image, index) => `
                    <img
                      src="${image}"
                      class="car-thumbnail ${index === 0 ? "active" : ""}"
                      data-index="${index}"
                      alt="Car photo ${index + 1}"
                      onerror="this.style.display='none'"
                    >
                  `).join("")}
                </div>
              `
              : ""
          }

        </div>

        <h2>${car.Brand || ""} ${car.Model || ""}</h2>

        <div class="car-detail-info">

          <div class="info-item">
            <span>Fuel Type</span>
            <strong>${car.Fuel || "Not specified"}</strong>
          </div>

          <div class="info-item">
            <span>Transmission</span>
            <strong>${car.Transmission || "Not specified"}</strong>
          </div>

          ${car.Year ? `
            <div class="info-item">
              <span>Year</span>
              <strong>${car.Year}</strong>
            </div>` : ""}

          ${car.Mileage ? `
            <div class="info-item">
              <span>Mileage</span>
              <strong>${Number(car.Mileage).toLocaleString()} km</strong>
            </div>` : ""}

          <div class="info-item">
            <span>Price</span>
            <strong style="color:var(--gold);font-size:1.2rem;">
              Ksh ${price}
            </strong>
          </div>

        </div>

        <div class="car-stats">
          <span>👀 ${(car.views || 0) + 1} Views</span>
          <span>❤️ ${car.likes || 0} Likes</span>
        </div>

        <a class="car-detail-wa"
           href="https://wa.me/254743485587?text=${waMsg}"
           target="_blank">
          <i class="fab fa-whatsapp" style="font-size:1.2rem;"></i>
          Enquire About This Car
        </a>

      </div>
    `;

    // Gallery functionality
    let currentImage = 0;

    const mainImage = document.getElementById("mainCarImage");
    const counter = document.getElementById("imageCounter");
    const thumbnails = document.querySelectorAll(".car-thumbnail");

    function showImage(index) {
      currentImage = (index + images.length) % images.length;

      mainImage.src = images[currentImage];

      if (counter) {
        counter.textContent =
          `${currentImage + 1} / ${images.length}`;
      }

      thumbnails.forEach((thumbnail, i) => {
        thumbnail.classList.toggle(
          "active",
          i === currentImage
        );
      });
    }

    document.getElementById("previousImage")?.addEventListener(
      "click",
      () => showImage(currentImage - 1)
    );

    document.getElementById("nextImage")?.addEventListener(
      "click",
      () => showImage(currentImage + 1)
    );

    thumbnails.forEach((thumbnail) => {
      thumbnail.addEventListener("click", () => {
        showImage(Number(thumbnail.dataset.index));
      });
    });

  } catch (err) {
    console.error("Car load error:", err);

    carDetails.innerHTML = `
      <div class="car-detail-card">
        <h2>Failed to load car details.</h2>
        <a href="cars.html">← Back to Inventory</a>
      </div>`;
  }
}

loadCar();
