import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore, doc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// --- KENDİ FIREBASE BİLGİLERİNİ BURAYA YAZ ---
const firebaseConfig = {
    apiKey: "AIzaSyCf6L-1REFvu9k7VPHA64fliX3UpyvKcuA",
    authDomain: "deneme123-3117a.firebaseapp.com",
    projectId: "deneme123-3117a",
    storageBucket: "deneme123-3117a.firebasestorage.app",
    messagingSenderId: "295437894170",
    appId: "1:295437894170:web:c3d2d7ac5cd892489007a3"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// KAYIT
const signupBtn = document.getElementById('signup-btn');
if (signupBtn) {
    signupBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value;
        const surname = document.getElementById('signup-surname').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;

        if (!name || !surname) return alert("Ad Soyad zorunlu!");

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            await setDoc(doc(db, "kullanicilar", userCredential.user.uid), {
                ad: name, soyad: surname, email: email, kayit_tarihi: new Date()
            });
            window.location.href = "panel.html"; // Direkt geçiş
        } catch (error) { alert(error.message); }
    });
}

// GİRİŞ
const loginBtn = document.getElementById('login-btn');
if (loginBtn) {
    loginBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        signInWithEmailAndPassword(auth, email, password)
            .then(() => { window.location.href = "panel.html"; })
            .catch((error) => { alert("Hata: " + error.message); });
    });
}