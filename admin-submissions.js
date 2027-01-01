
import { db, auth } from "./firebase.js";

import {
  collection,
  getDocs,
  doc,
  runTransaction,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// YOUR ADMIN UID
const ADMIN_UID = "fBHlmdBBuXNQ7y1dbsuIK7hbCCu2";

// HTML ELEMENTS
const loginSection = document.getElementById("loginSection");
const adminSection = document.getElementById("adminSection");
const loginForm = document.getElementById("adminLoginForm");
const loginMessage = document.getElementById("loginMessage");
const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const submissions = document.getElementById("submissions");

// ESCAPE HTML
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// LOGIN
loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPassword").value;

  loginBtn.disabled = true;
  loginBtn.textContent = "Signing in...";
  loginMessage.textContent = "";

  try {
    const result = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    if (result.user.uid !== ADMIN_UID) {
      await signOut(auth);
      throw new Error("This account is not authorized as an administrator.");
    }

    loginMessage.textContent = "Login successful.";

  } catch (error) {
    loginMessage.textContent = error.message;
    loginBtn.disabled = false;
    loginBtn.textContent = "Sign In";
  }
});

// AUTHENTICATION CHECK
onAuthStateChanged(auth, async (user) => {
  if (user && user.uid === ADMIN_UID) {
    loginSection.style.display = "none";
    adminSection.style.display = "block";

    await loadSubmissions();

  } else {
    adminSection.style.display = "none";
    loginSection.style.display = "block";

    if (user) {
      await signOut(auth);
      loginMessage.textContent = "Access denied. Administrator account required.";
    }

    loginBtn.disabled = false;
    loginBtn.textContent = "Sign In";
  }
});

// LOGOUT
logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
  loginForm.reset();
  loginMessage.textContent = "You have signed out.";
});

// LOAD SELLER SUBMISSIONS
async function loadSubmissions() {
  try {
    const snapshot = await getDocs(collection(db, "sellerCars"));

    submissions.innerHTML = "";

    if (snapshot.empty) {
      submissions.textContent = "No seller submissions found.";
      return;
    }

    snapshot.forEach((submissionDoc) => {
      const car = submissionDoc.data();
      const id = submissionDoc.id;

      const image = car.Image || "";

      submissions.innerHTML += `
        <div class="car-card">

          ${image ? `
            <img src="${escapeHTML(image)}"
                 width="300"
                 alt="Submitted vehicle">
          ` : ""}

          <h3>${escapeHTML(car.Brand)} ${escapeHTML(car.Model)}</h3>

          <p>Year: ${escapeHTML(car.Year || "Not specified")}</p>
          <p>Price: Ksh ${Number(car.Price || 0).toLocaleString()}</p>
          <p>WhatsApp: ${escapeHTML(car.WhatsApp)}</p>
          <p>Email: ${escapeHTML(car.Email)}</p>
          <p>Reason: ${escapeHTML(car.Reason)}</p>
          <p>Status: ${escapeHTML(car.Status || "Pending")}</p>

          ${
            car.Status !== "Approved" && car.Status !== "Rejected"
              ? `
                <button class="approve-btn"
                        onclick="approveCar('${id}')">
                  Approve
                </button>

                <button class="reject-btn"
                        onclick="rejectCar('${id}')">
                  Reject
                </button>
              `
              : ""
          }

        </div>
      `;
    });

  } catch (error) {
    console.error("Error loading submissions:", error);
    submissions.textContent =
      "Could not load submissions: " + error.message;
  }
}

// APPROVE VEHICLE
window.approveCar = async function(id) {

  if (auth.currentUser?.uid !== ADMIN_UID) {
    alert("Unauthorized access.");
    return;
  }

  if (!confirm("Approve this vehicle and publish it to the marketplace?")) {
    return;
  }

  try {
    const sellerRef = doc(db, "sellerCars", id);
    const publicCarRef = doc(collection(db, "marketplaceCars"));

    await runTransaction(db, async (transaction) => {

      const sellerSnapshot = await transaction.get(sellerRef);

      if (!sellerSnapshot.exists()) {
        throw new Error("Seller submission not found.");
      }

      const sellerCar = sellerSnapshot.data();

      if (sellerCar.PublishedCarId) {
        throw new Error("This vehicle has already been published.");
      }

      if (sellerCar.Status === "Rejected") {
        throw new Error("This submission has already been rejected.");
      }

      // PUBLIC INFORMATION ONLY
      transaction.set(publicCarRef, {
        Brand: sellerCar.Brand || "",
        Model: sellerCar.Model || "",
        Year: sellerCar.Year || "",
        Price: Number(sellerCar.Price || 0),
        Fuel: sellerCar.Fuel || "Not specified",
        Transmission: sellerCar.Transmission || "Not specified",
        Mileage: sellerCar.Mileage || "Not specified",
        Image: sellerCar.Image || "",
        Images: Array.isArray(sellerCar.Images)
          ? sellerCar.Images
          : [],
        Reason: sellerCar.Reason || "",
        likes: 0,
        views: 0,
        CreatedAt: serverTimestamp()
      });

      // PRIVATE SELLER RECORD
      transaction.update(sellerRef, {
        Status: "Approved",
        PublishedCarId: publicCarRef.id,
        ApprovedBy: auth.currentUser.uid,
        ApprovedAt: serverTimestamp()
      });
    });

    alert("Vehicle approved and published successfully!");
    await loadSubmissions();

  } catch (error) {
    console.error("Approval failed:", error);
    alert("Could not approve vehicle: " + error.message);
  }
};

// REJECT VEHICLE
window.rejectCar = async function(id) {

  if (auth.currentUser?.uid !== ADMIN_UID) {
    alert("Unauthorized access.");
    return;
  }

  if (!confirm("Are you sure you want to reject this submission?")) {
    return;
  }

  try {
    const sellerRef = doc(db, "sellerCars", id);

    await runTransaction(db, async (transaction) => {

      const sellerSnapshot = await transaction.get(sellerRef);

      if (!sellerSnapshot.exists()) {
        throw new Error("Seller submission not found.");
      }

      const sellerCar = sellerSnapshot.data();

      if (sellerCar.PublishedCarId ||
          sellerCar.Status === "Approved") {
        throw new Error("This vehicle has already been published.");
      }

      if (sellerCar.Status === "Rejected") {
        throw new Error("This vehicle has already been rejected.");
      }

      transaction.update(sellerRef, {
        Status: "Rejected",
        RejectedBy: auth.currentUser.uid,
        RejectedAt: serverTimestamp()
      });
    });

    alert("Submission rejected.");
    await loadSubmissions();

  } catch (error) {
    console.error("Rejection failed:", error);
    alert("Could not reject submission: " + error.message);
  }
};
