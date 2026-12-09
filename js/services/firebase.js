import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import { getStorage } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js";

import { getFunctions } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-functions.js";

// Configuração pública do projeto Firebase.
const firebaseConfig = {
    apiKey: "AIzaSyD25-8I88Z6UAbikqAtBTwpIfbwQAD0-WY",
    authDomain: "imovelpro-bdiniz.firebaseapp.com",
    projectId: "imovelpro-bdiniz",
    storageBucket: "imovelpro-bdiniz.firebasestorage.app",
    messagingSenderId: "39015053925",
    appId: "1:39015053925:web:4eb9345ea3e23d25b2248c",
    measurementId: "G-2RX2R4J2F8"
};

// Inicializa o aplicativo Firebase.
const app = initializeApp(firebaseConfig);

// Serviço de autenticação dos administradores.
export const auth = getAuth(app);

// Banco de dados dos imóveis e administradores.
export const db = getFirestore(app);

// Armazenamento das fotografias dos imóveis.
export const storage = getStorage(app);

// Cloud Functions utilizadas pelo painel administrativo.
export const functions = getFunctions(app, "southamerica-east1");