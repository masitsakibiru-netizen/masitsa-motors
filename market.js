```javascript
import { db } from "./firebase.js";

import {
  collection,
  getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const marketplaceGrid = document.getElementById("marketplaceGrid");

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, function (char) {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[char];
  });
}

async function loadMarketplaceCars() {
  if (!marketplaceGrid) {
    console.error("Marketplace grid not found in market.html");
    return;
  }

  try {
    const carsRef = collection(db, "marketplaceCars");
    const snapshot = await getDocs(carsRef);

    marketplaceGrid.innerHTML = "";

    if (snapshot.empty) {
      marketplaceGrid.textContent = "No marketplace cars approved yet. Check back soon!";
      return;
    }

    snapshot.forEach(function (carDoc) {
      const car = carDoc.data();

      const brand = escapeHTML(car.Brand || "Unknown brand");
      const model = escapeHTML(car.Model || "Unknown model");
      const year = escapeHTML(car.Year || "");
      const reason = escapeHTML(car.Reason || "");
      const image = escapeHTML(car.Image || "imgs/hero.jpg");

      const price = Number(car.Price || 0).toLocaleString("en-KE");

      const message = encodeURIComponent(
        "Hello Masitsa Motors! I am interested in the " +
        (car.Brand || "") + " " +
        (car.Model || "") +
        " in the local marketplace at Ksh " + price +
        ". Please connect me with the seller."
      );

      const card = document.createElement("div");
      card.className = "car-card";

      const img = document.createElement("img");
      img.src = image;
      img.alt = brand + " " + model;
      img.onerror = function () {
        this.onerror = null;
        this.src = "imgs/hero.jpg";
      };

      const info = document.createElement("div");
      info.className = "car-info";

      const heading = document.createElement("h3");
      heading.textContent = brand + " " + model;

      const details = document.createElement("div");
      details.className = "car-details";

      if (year) {
        const yearText = document.createElement("p");
        yearText.textContent = "Year: " + year;
        details.appendChild(yearText);
      }

      const status = document.createElement("p");
      status.innerHTML = '<strong>Status:</strong> <span style="color:#22C55E">Verified</span>';

      const priceElement = document.createElement("p");
      priceElement.className = "price";
      priceElement.textContent = "Ksh " + price;

      info.appendChild(heading);
      info.appendChild(details);
      info.appendChild(status);
      info.appendChild(priceElement);

      if (reason) {
        const reasonElement = document.createElement("p");
        reasonElement.textContent = reason;
        info.appendChild(reasonElement);
      }

      const whatsapp = document.createElement("a");
      whatsapp.className = "btn-wa";
      whatsapp.href = "https://wa.me/254743485587?text=" + message;
      whatsapp.target = "_blank";
      whatsapp.rel = "noopener noreferrer";
      whatsapp.textContent = "Enquire via Masitsa Motors";

      info.appendChild(whatsapp);

      card.appendChild(img);
      card.appendChild(info);

      marketplaceGrid.appendChild(card);
    });

  } catch (error) {
    console.error("Marketplace load error:", error);
    marketplaceGrid.textContent =
      "Failed to load marketplace cars. Please refresh.";
  }
}

loadMarketplaceCars();
```