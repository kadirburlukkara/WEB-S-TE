import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
    getFirestore, collection, addDoc, query, onSnapshot, orderBy,
    doc, updateDoc, arrayUnion, arrayRemove, getDoc, deleteDoc, setDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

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

let currentUserUid = null;

// 1. KULLANICI KONTROLÜ
onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUserUid = user.uid;
        document.getElementById("profile-email-text").innerText = user.email;
        try {
            const snap = await getDoc(doc(db, "kullanicilar", user.uid));
            if (snap.exists()) {
                document.getElementById("profile-name-input").value = snap.data().ad || "";
                document.getElementById("profile-surname-input").value = snap.data().soyad || "";
            }
        } catch (e) { }
        tumEtkinlikleriGetir();
    } else { window.location.href = "index.html"; }
});

// 2. PROFİL GÜNCELLEME
document.getElementById("update-profile-btn").addEventListener("click", async () => {
    const name = document.getElementById("profile-name-input").value;
    const surname = document.getElementById("profile-surname-input").value;
    if (!name || !surname) return;
    const btn = document.getElementById("update-profile-btn");
    const eski = btn.innerText; btn.innerText = "Kaydediliyor...";
    try {
        await setDoc(doc(db, "kullanicilar", currentUserUid), { ad: name, soyad: surname, email: auth.currentUser.email }, { merge: true });
        btn.innerText = "✅ Güncellendi"; setTimeout(() => { btn.innerText = eski; }, 2000);
    } catch (e) { btn.innerText = eski; }
});

// 3. UI YÖNETİMİ (SEKME & MODAL)
const home = document.getElementById("home-section");
const profile = document.getElementById("profile-section");
const nHome = document.getElementById("nav-home");
const nProfile = document.getElementById("nav-profile");

nHome.onclick = () => { home.style.display = "block"; profile.style.display = "none"; nHome.classList.add("active"); nProfile.classList.remove("active"); };
nProfile.onclick = () => { home.style.display = "none"; profile.style.display = "block"; nProfile.classList.add("active"); nHome.classList.remove("active"); };

const mCreate = document.getElementById("create-event-modal");
const mEdit = document.getElementById("edit-event-modal");
const mPart = document.getElementById("participants-modal");

document.getElementById("show-create-modal-btn").onclick = () => mCreate.style.display = "block";
document.getElementById("close-create-modal").onclick = () => mCreate.style.display = "none";
document.getElementById("close-edit-modal").onclick = () => mEdit.style.display = "none";
document.getElementById("close-participants-modal").onclick = () => mPart.style.display = "none";
window.onclick = (e) => { if (e.target == mCreate) mCreate.style.display = "none"; if (e.target == mEdit) mEdit.style.display = "none"; if (e.target == mPart) mPart.style.display = "none"; };
document.getElementById("logout-btn").onclick = () => { if (confirm("Çıkış?")) signOut(auth).then(() => window.location.href = "index.html"); };

// 4. LİSTELEME
function tumEtkinlikleriGetir() {
    const container = document.getElementById("events-container");
    const q = query(collection(db, "etkinlikler"), orderBy("tarih", "asc"));
    onSnapshot(q, (snap) => {
        container.innerHTML = "";
        snap.forEach((d) => {
            const data = d.data();
            const id = d.id;
            let expiry = data.son_tarih ? data.son_tarih.toDate().getTime() : 0;

            const katilim = data.katilimcilar || [];
            const joined = katilim.includes(currentUserUid);
            const limit = data.kota ? parseInt(data.kota) : 0;
            const full = limit > 0 && katilim.length >= limit;

            let btns = "";
            if (data.olusturan_id === currentUserUid) {
                btns = `<button class="edit-btn" data-id="${id}" data-title="${data.baslik}" data-date="${data.tarih}" data-desc="${data.aciklama}" data-limit="${limit}">✏️</button>
                        <button class="delete-btn" data-id="${id}">🗑️</button>`;
            }

            let cls = "join-btn", txt = "Katıl +", dis = "";
            if (joined) { cls += " joined"; txt = "Katıldın ✓"; }
            else if (full) { cls += " full"; txt = "Dolu"; dis = "disabled"; }

            let count = `👥 ${katilim.length}` + (limit > 0 ? ` / ${limit}` : "") + " Katılımcı";

            container.innerHTML += `
                <div class="event-card" data-expiry="${expiry}" data-id="${id}">
                    ${btns}
                    <div><span class="event-date">${data.tarih}</span><h3 class="event-title">${data.baslik}</h3><p class="event-desc">${data.aciklama}</p></div>
                    <div class="card-footer">
                        <span class="participant-count view-participants" data-list='${JSON.stringify(katilim)}'>${count}</span>
                        <button class="${cls}" data-id="${id}" data-joined="${joined}" data-limit="${limit}" data-current="${katilim.length}" ${dis}>${txt}</button>
                    </div>
                </div>`;
        });
        baglaButonlar();
        if (container.innerHTML === "") container.innerHTML = "<p>Etkinlik yok.</p>";
    });
}

// 5. ZAMAN ROBOTU
setInterval(() => {
    document.querySelectorAll('.event-card').forEach(c => {
        const exp = parseInt(c.getAttribute('data-expiry'));
        if (exp > 0 && new Date().getTime() > exp) {
            c.style.opacity = "0"; setTimeout(() => c.remove(), 500);
            deleteDoc(doc(db, "etkinlikler", c.getAttribute('data-id'))).catch(() => { });
        }
    });
}, 1000);

// 6. İŞLEMLER (OLUŞTUR, GÜNCELLE)
document.getElementById("save-event-btn").onclick = async () => {
    const title = document.getElementById("event-title").value;
    const date = document.getElementById("event-date").value;
    const desc = document.getElementById("event-desc").value;
    const limit = document.getElementById("event-limit").value;
    const dur = parseFloat(document.getElementById("event-duration").value);

    if (!title || !date) return alert("Başlık Tarih Zorunlu");
    try {
        await addDoc(collection(db, "etkinlikler"), {
            baslik: title, tarih: date, aciklama: desc, kota: limit ? parseInt(limit) : 0,
            olusturan_id: currentUserUid, olusturulma_zamani: new Date(),
            son_tarih: new Date(new Date().getTime() + dur * 60000), katilimcilar: []
        });
        mCreate.style.display = "none";
        document.getElementById("event-title").value = "";
        document.getElementById("event-desc").value = "";
    } catch (e) { alert(e.message); }
};

document.getElementById("update-event-btn").onclick = async () => {
    const id = document.getElementById("edit-event-id").value;
    try {
        await updateDoc(doc(db, "etkinlikler", id), {
            baslik: document.getElementById("edit-event-title").value,
            tarih: document.getElementById("edit-event-date").value,
            aciklama: document.getElementById("edit-event-desc").value,
            kota: parseInt(document.getElementById("edit-event-limit").value) || 0
        });
        mEdit.style.display = "none";
    } catch (e) { alert(e.message); }
};

// 7. BAĞLAYICILAR
function baglaButonlar() {
    document.querySelectorAll('.join-btn').forEach(b => b.onclick = async (e) => {
        const id = e.target.getAttribute('data-id');
        const joined = e.target.getAttribute('data-joined') === "true";
        const limit = parseInt(e.target.getAttribute('data-limit'));
        const curr = parseInt(e.target.getAttribute('data-current'));
        if (!joined && limit > 0 && curr >= limit) return;
        const ref = doc(db, "etkinlikler", id);
        try {
            if (joined) await updateDoc(ref, { katilimcilar: arrayRemove(currentUserUid) });
            else await updateDoc(ref, { katilimcilar: arrayUnion(currentUserUid) });
        } catch (e) { }
    });

    document.querySelectorAll('.delete-btn').forEach(b => b.onclick = async (e) => {
        if (confirm("Sil?")) deleteDoc(doc(db, "etkinlikler", e.target.getAttribute('data-id'))).catch(() => { });
    });

    document.querySelectorAll('.edit-btn').forEach(b => b.onclick = (e) => {
        document.getElementById("edit-event-id").value = e.target.getAttribute('data-id');
        document.getElementById("edit-event-title").value = e.target.getAttribute('data-title');
        document.getElementById("edit-event-date").value = e.target.getAttribute('data-date');
        document.getElementById("edit-event-desc").value = e.target.getAttribute('data-desc');
        document.getElementById("edit-event-limit").value = e.target.getAttribute('data-limit');
        mEdit.style.display = "block";
    });

    document.querySelectorAll('.view-participants').forEach(t => t.onclick = async (e) => {
        mPart.style.display = "block"; const div = document.getElementById("participants-list"); div.innerHTML = "Yükleniyor...";
        try {
            const list = JSON.parse(e.target.getAttribute('data-list'));
            if (!list.length) { div.innerHTML = "Kimse yok."; return; }
            let h = "";
            const snaps = await Promise.all(list.map(u => getDoc(doc(db, "kullanicilar", u))));
            snaps.forEach(s => h += `<div class="user-list-item"><span class="user-list-icon">👤</span><b>${s.exists() ? s.data().ad + " " + s.data().soyad : "Bilinmeyen"}</b></div>`);
            div.innerHTML = h;
        } catch (e) { div.innerHTML = "Hata"; }
    });
}