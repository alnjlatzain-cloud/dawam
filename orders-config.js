// Firebase settings for the two order apps (staff and management).
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyBSapcIR99a-bE-7-tYm_4uUirDDLLYqYU",
  authDomain: "restaurant-ordures.firebaseapp.com",
  projectId: "restaurant-ordures",
  storageBucket: "restaurant-ordures.firebasestorage.app",
  messagingSenderId: "252440903933",
  appId: "1:252440903933:web:1fca0ec03a20cd47c3fe94"
};
// Claude for the AI features (translation, spelling, reading spoken lists).
// Put your Cloudflare Worker address here once it is set up, e.g. "https://mise-en-stock-ai.yourname.workers.dev".
// Leave null to keep using Gemini through Firebase AI Logic.
window.AI_PROXY_URL = null;
