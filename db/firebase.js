/* ============================================================
   firebase.js — Firebase Configuration & Initialization
   ============================================================
   Initializes Firebase App and Firestore Database instances.
   NOTE: Please ensure the firebaseConfig object is updated.
   ============================================================ */

// Replace these placeholders with your actual Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyDzQ0y0pZ4XP6zzuU9mPbBapeUwOt4M0fU",
  authDomain: "civictech-46150.firebaseapp.com",
  databaseURL: "https://civictech-46150-default-rtdb.firebaseio.com",
  projectId: "civictech-46150",
  storageBucket: "civictech-46150.firebasestorage.app",
  messagingSenderId: "165516201717",
  appId: "1:165516201717:web:86c8cb634bf8ae379effbc",
  measurementId: "G-DYDDJGSPVF"
};

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

const db = firebase.firestore();

// Optional: Enable offline persistence for better UX
db.enablePersistence().catch((err) => {
    if (err.code == 'failed-precondition') {
        console.warn('Persistence failed: Multiple tabs open');
    } else if (err.code == 'unimplemented') {
        console.warn('Persistence failed: Browser not supported');
    }
});

// Export instances (exposed to window for traditional scripts)
window.firebaseDB = db;
window.firebaseApp = firebase.app();
