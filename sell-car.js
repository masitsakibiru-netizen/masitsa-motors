
import { db } from "./firebase.js";

import {
  collection,
  addDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// CLOUDINARY CONFIGURATION
const CLOUD_NAME = "ddbladyps";
const UPLOAD_PRESET = "masitsa_upload";

const MAX_IMAGES = 8;
const MAX_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp"
];

let selectedImages = [];

const imageInput = document.getElementById("images");
const imagePreview = document.getElementById("imagePreview");
const imageStatus = document.getElementById("imageStatus");

// IMAGE SELECTION
imageInput.addEventListener("change", function () {
  const files = Array.from(this.files);

  if (files.length > MAX_IMAGES) {
    alert("You can select a maximum of 8 photos.");
    this.value = "";
    selectedImages = [];
    renderPreviews();
    return;
  }

  const invalid = files.find(file =>
    !ALLOWED_TYPES.includes(file.type) ||
    file.size > MAX_SIZE
  );

  if (invalid) {
    alert("Only JPG, PNG and WEBP images up to 10MB each are allowed.");
    this.value = "";
    selectedImages = [];
    renderPreviews();
    return;
  }

  selectedImages = files;
  renderPreviews();
});

// DISPLAY IMAGE PREVIEWS
function renderPreviews() {
  imagePreview.innerHTML = "";

  selectedImages.forEach((file, index) => {
    const wrapper = document.createElement("div");

    wrapper.style.cssText =
      "position:relative;width:110px;height:100px;";

    const img = document.createElement("img");
    img.src = URL.createObjectURL(file);
    img.style.cssText =
      "width:100%;height:100%;object-fit:cover;border-radius:8px;";

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";

    remove.style.cssText =
      "position:absolute;top:3px;right:3px;background:#dc2626;color:white;border:0;border-radius:50%;width:25px;height:25px;cursor:pointer;";

    remove.addEventListener("click", () => {
      selectedImages.splice(index, 1);
      renderPreviews();
    });

    wrapper.appendChild(img);
    wrapper.appendChild(remove);
    imagePreview.appendChild(wrapper);
  });

  imageStatus.textContent =
    `${selectedImages.length} photo(s) selected.`;
}

// UPLOAD IMAGES TO CLOUDINARY
async function uploadImages() {
  const uploadedUrls = [];

  for (let i = 0; i < selectedImages.length; i++) {
    imageStatus.textContent =
      `Uploading photo ${i + 1} of ${selectedImages.length}...`;

    const formData = new FormData();

    formData.append("file", selectedImages[i]);
    formData.append("upload_preset", UPLOAD_PRESET);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
      {
        method: "POST",
        body: formData
      }
    );

    const result = await response.json();

    if (!response.ok || !result.secure_url) {
      throw new Error(
        result.error?.message || "Cloudinary upload failed."
      );
    }

    uploadedUrls.push(result.secure_url);
  }

  return uploadedUrls;
}

// ESCAPE TEXT BEFORE DISPLAYING IT AS HTML
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// SUBMIT VEHICLE
window.submitCar = async function () {
  const brand = document.getElementById("brand").value.trim();
  const model = document.getElementById("model").value.trim();
  const year = document.getElementById("year").value.trim();
  const price = document.getElementById("price").value.trim();
  const whatsapp = document.getElementById("whatsapp").value.trim();
  const email = document.getElementById("email").value.trim();
  const reason = document.getElementById("reason").value.trim();

  const status = document.getElementById("status");
  const btn = document.getElementById("submitBtn");

  if (!brand || !model || !price || !whatsapp || !email) {
    status.textContent =
      "Please fill in all required fields marked with *.";
    return;
  }

  if (!Number.isFinite(Number(price)) || Number(price) <= 0) {
    status.textContent = "Please enter a valid asking price.";
    return;
  }

  if (selectedImages.length === 0) {
    status.textContent = "Please select at least one vehicle photo.";
    return;
  }

  btn.disabled = true;
  btn.textContent = "Uploading photos...";

  try {
    // FIRST: Upload photos to Cloudinary
    const imageUrls = await uploadImages();

    imageStatus.textContent =
      "Photos uploaded successfully. Saving your listing...";

    // SECOND: Save vehicle details and URLs in Firebase
    await addDoc(collection(db, "sellerCars"), {
      Brand: brand,
      Model: model,
      Year: year || "Not specified",
      Price: Number(price),
      WhatsApp: whatsapp,
      Email: email,
      Reason: reason || "Not specified",

      // Keep existing marketplace compatibility
      Image: imageUrls[0] || "",
      Images: imageUrls,

      Status: "Pending",
      CreatedAt: new Date()
    });

    document.getElementById("formSection").style.display = "none";

    status.innerHTML = `
      <div class="success-box">
        <div style="font-size:2.5rem;margin-bottom:16px;">✅</div>
        <h3>Listing Submitted Successfully!</h3>

        <p>Your <strong>${escapeHTML(brand)} ${escapeHTML(model)}</strong>
        has been received and is under review.</p>

        <p style="margin-top:12px;">
          Current Status:
          <span class="pending-badge">Pending Review</span>
        </p>

        <p style="margin-top:16px;">
          Our team will review your vehicle and contact you
          through WhatsApp or email.
        </p>

        <a href="index.html" style="
          display:inline-block;
          margin-top:24px;
          padding:12px 28px;
          background:var(--gold);
          color:var(--black);
          border-radius:8px;
          font-weight:700;
          text-decoration:none;
        ">← Back to Home</a>
      </div>
    `;

  } catch (error) {
    console.error("Submission error:", error);

    status.textContent =
      "Submission failed: " + error.message +
      ". Please try again or contact Masitsa Motors.";

    btn.disabled = false;
    btn.textContent = "Submit Listing for Review";
  }
};
