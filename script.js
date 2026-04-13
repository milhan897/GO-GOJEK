// State & Data
let userProfile = {
    nama: "",
    noWa: "",
    avatar: "😎"
};

let promoActive = false, insuranceActive = false, priorityActive = false;
let currentService = "goride";
let lastOrder = null;
let notificationList = [];
const ADMIN_WA_NUMBER = "6282122528161"; // GANTI DENGAN NOMOR ADMIN ASLI

// DOM Elements
const headerUserName = document.getElementById('headerUserName');
const profileAvatarDiv = document.getElementById('profileAvatar');
const namaUserInput = document.getElementById('namaUser');
const noWaUserInput = document.getElementById('noWaUser');
const jarakInput = document.getElementById('jarak');
const waktuInput = document.getElementById('waktuTempuh');
const outputHargaDiv = document.getElementById('outputHarga');
const jarakDetailSpan = document.getElementById('jarakDetail');
const waktuDetailSpan = document.getElementById('waktuDetail');
const layananDetailSpan = document.getElementById('layananDetail');
const promoDetailSpan = document.getElementById('promoDetailText');
const jemputInput = document.getElementById('jemput');
const tujuanInput = document.getElementById('tujuan');

// Helper Functions
function updateProfileUI() {
    headerUserName.innerText = userProfile.nama;
    profileAvatarDiv.innerHTML = `<span style="font-size:1.8rem;">${userProfile.avatar}</span>`;
    namaUserInput.value = userProfile.nama;
    noWaUserInput.value = userProfile.noWa;
}

function showToast(msg, isError = false) {
    const toast = document.getElementById('toastMessage');
    toast.innerText = msg;
    toast.style.backgroundColor = isError ? "#d32f2f" : "#1f2a3e";
    toast.style.opacity = "1";
    setTimeout(() => toast.style.opacity = "0", 2800);
}

function addNotification(msg) {
    notificationList.unshift({ msg, time: new Date().toLocaleTimeString() });
    showToast(`🔔 ${msg}`);
    console.log("[NOTIF ADMIN]", msg);
}

// Tarif
function getBaseTarifPerKm(service) {
    const map = { goride: 2000, gocar: 4500, gosend: 3500, gofood: 2500 };
    return map[service] || 2000;
}

function getMinFare(service) {
    const map = { goride: 12000, gocar: 25000, gosend: 15000, gofood: 10000 };
    return map[service] || 10000;
}

function calculateTotal() {
    let jarak = parseFloat(jarakInput.value);
    if (isNaN(jarak) || jarak <= 0) return { final: 0 };
    let tarifKm = getBaseTarifPerKm(currentService);
    let raw = jarak * tarifKm;
    let subtotal = Math.max(raw, getMinFare(currentService));
    let extras = (insuranceActive ? 3000 : 0) + (priorityActive ? 5000 : 0);
    let afterExtras = subtotal + extras;
    let potongan = 0;
    if (promoActive) potongan = Math.min(afterExtras * 0.2, 10000);
    return { final: Math.round(afterExtras - potongan), potongan, subtotal, extras };
}

function refreshHarga() {
    let jarak = parseFloat(jarakInput.value);
    if (isNaN(jarak) || jarak <= 0) {
        outputHargaDiv.innerText = "Rp 0";
        jarakDetailSpan.innerText = "0 km";
        return;
    }
    let waktu = parseInt(waktuInput.value);
    if (isNaN(waktu) || waktu <= 0) {
        waktu = Math.max(5, Math.round(jarak * 3.5));
        waktuInput.value = waktu;
    }
    const result = calculateTotal();
    outputHargaDiv.innerText = "Rp " + result.final.toLocaleString("id-ID");
    jarakDetailSpan.innerText = jarak.toFixed(1) + " km";
    waktuDetailSpan.innerText = waktu + " menit";
    let nameMap = { goride: "GoRide", gocar: "GoCar", gosend: "GoSend", gofood: "GoFood" };
    layananDetailSpan.innerText = nameMap[currentService];
    if (promoActive && result.potongan > 0) promoDetailSpan.innerHTML = `<i class="fas fa-tag"></i> Hemat Rp ${result.potongan.toLocaleString("id-ID")}`;
    else if (promoActive) promoDetailSpan.innerHTML = `Promo aktif (minimal transaksi)`;
    else promoDetailSpan.innerHTML = "";
}

// WhatsApp & Order
function getOrderPayload() {
    let jarak = parseFloat(jarakInput.value);
    let result = calculateTotal();
    let serviceNice = { goride: "GoRide", gocar: "GoCar", gosend: "GoSend", gofood: "GoFood" }[currentService];
    let addons = [];
    if (insuranceActive) addons.push("Asuransi +3k");
    if (priorityActive) addons.push("Prioritas +5k");
    if (promoActive) addons.push("Promo 20%");
    let addonStr = addons.length ? `\n➕ Ekstra: ${addons.join(", ")}` : "";
    let potonganStr = result.potongan > 0 ? `\n💸 Potongan: Rp ${result.potongan.toLocaleString("id-ID")}` : "";
    let details = `🚖 *GO²JEK ON TIME - ORDER*\n\n👤 Nama: ${userProfile.nama}\n📱 WA: ${userProfile.noWa}\n🛵 Layanan: ${serviceNice}\n📍 Jemput: ${jemputInput.value.trim()}\n🎯 Tujuan: ${tujuanInput.value.trim()}\n📏 Jarak: ${jarak} km\n⏱️ ETA: ${waktuInput.value} menit\n💰 Total: Rp ${result.final.toLocaleString("id-ID")}${addonStr}${potonganStr}\n\n✅ Pesanan siap. Silakan lanjutkan pembayaran ke driver. Terima kasih!`;
    return { details, finalBiaya: result.final, serviceNice };
}

function validateOrder() {
    if (jemputInput.value.trim() === "" || tujuanInput.value.trim() === "") { showToast("Lokasi wajib diisi!", true); return false; }
    let jarak = parseFloat(jarakInput.value);
    if (isNaN(jarak) || jarak <= 0) { showToast("Jarak tidak valid!", true); return false; }
    if (userProfile.nama === "") { showToast("Nama profil kosong", true); return false; }
    if (userProfile.noWa === "" || userProfile.noWa.length < 9) { showToast("Nomor WA tidak valid", true); return false; }
    return true;
}

function pesanSekarang() {
    if (!validateOrder()) return;
    let result = calculateTotal();
    let serviceNice = { goride: "GoRide", gocar: "GoCar", gosend: "GoSend", gofood: "GoFood" }[currentService];
    lastOrder = {
        layanan: serviceNice, jemput: jemputInput.value.trim(), tujuan: tujuanInput.value.trim(),
        jarak: jarakInput.value, total: result.final, waktu: waktuInput.value,
        nama: userProfile.nama, noWa: userProfile.noWa, promo: promoActive
    };
    addNotification(`📦 Pesanan baru: ${serviceNice} - ${userProfile.nama} (Rp ${result.final.toLocaleString("id-ID")})`);
    alert(`✅ PESANAN BERHASIL!\n\nLayanan: ${serviceNice}\nNama: ${userProfile.nama}\nTotal: Rp ${result.final.toLocaleString("id-ID")}\n\nNotifikasi sudah dikirim ke admin. Gunakan tombol WhatsApp untuk konfirmasi ke pelanggan & admin.`);
}

function kirimKeWhatsApp() {
    if (!validateOrder()) return;
    const order = getOrderPayload();
    const userPhone = userProfile.noWa;
    const adminPhone = ADMIN_WA_NUMBER;
    const userMsg = `Halo ${userProfile.nama}!\n\n${order.details}\n\nSilakan selesaikan pembayaran ke driver. Terima kasih! 🚀`;
    const adminMsg = `🔔 *ADMIN NOTIF - PESANAN BARU*\n\n${order.details}\n\n🕒 Waktu: ${new Date().toLocaleString()}\nSegera proses driver.`;
    
    sendWa(userPhone, userMsg);
    sendWa(adminPhone, adminMsg);
    addNotification(`WhatsApp terkirim ke ${userProfile.nama} & Admin`);
    showToast("Pesan WhatsApp dikirim ke pelanggan & admin!");
}

function sendWa(phone, message) {
    if (!phone) return;
    let clean = phone.replace(/\D/g, '');
    if (clean.startsWith('0')) clean = '62' + clean.substring(1);
    if (!clean.startsWith('62')) clean = '62' + clean;
    window.open(`https://wa.me/${clean}?text=${encodeURIComponent(message)}`, '_blank');
}

// Event Listeners & Modal
const editBtn = document.getElementById('editProfileBtn');
const modal = document.getElementById('profileModal');
const saveProfileBtn = document.getElementById('saveProfileBtn');
const closeModalBtn = document.getElementById('closeModalBtn');
const editNama = document.getElementById('editNama');
const editNoWa = document.getElementById('editNoWa');
let selectedAvatar = userProfile.avatar;

function openModal() {
    editNama.value = userProfile.nama;
    editNoWa.value = userProfile.noWa;
    selectedAvatar = userProfile.avatar;
    renderAvatarOptions();
    modal.style.display = 'flex';
}

function renderAvatarOptions() {
    const container = document.getElementById('avatarOptions');
    const avatars = ['😎', '👨‍💻', '👩‍🦰', '🐱', '⭐', '🚖', '🍔'];
    container.innerHTML = '';
    avatars.forEach(av => {
        const div = document.createElement('div');
        div.className = 'avatar-opt' + (selectedAvatar === av ? ' selected' : '');
        div.innerText = av;
        div.setAttribute('data-avatar', av);
        div.onclick = () => {
            document.querySelectorAll('.avatar-opt').forEach(opt => opt.classList.remove('selected'));
            div.classList.add('selected');
            selectedAvatar = av;
        };
        container.appendChild(div);
    });
}

saveProfileBtn.onclick = () => {
    let newNama = editNama.value.trim();
    let newNoWa = editNoWa.value.trim();
    if (newNama === "") newNama = "Pelanggan";
    if (newNoWa === "") newNoWa = "6282122528161";
    userProfile = { nama: newNama, noWa: newNoWa, avatar: selectedAvatar };
    updateProfileUI();
    modal.style.display = 'none';
    showToast("Profil berhasil diperbarui!");
};

closeModalBtn.onclick = () => modal.style.display = 'none';
editBtn.onclick = openModal;
window.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };

// Service Tiles
document.querySelectorAll('.service-option').forEach(opt => {
    opt.addEventListener('click', () => {
        document.querySelectorAll('.service-option').forEach(o => o.classList.remove('active'));
        opt.classList.add('active');
        currentService = opt.getAttribute('data-service');
        document.getElementById('layanan').value = currentService;
        refreshHarga();
    });
});
document.querySelector('.service-option').classList.add('active');

// Chips
document.getElementById('promoChip').onclick = () => { promoActive = !promoActive; document.getElementById('promoChip').classList.toggle('active-promo'); refreshHarga(); showToast(promoActive ? "Promo 20% aktif" : "Promo nonaktif"); };
document.getElementById('insuranceChip').onclick = () => { insuranceActive = !insuranceActive; refreshHarga(); showToast(insuranceActive ? "Asuransi +3k" : "Asuransi dihapus"); };
document.getElementById('priorityChip').onclick = () => { priorityActive = !priorityActive; refreshHarga(); showToast(priorityActive ? "Prioritas +5k" : "Prioritas dihapus"); };

document.getElementById('hitungBtn').onclick = () => { refreshHarga(); showToast("Tarif dihitung ulang"); };
document.getElementById('pesanBtn').onclick = pesanSekarang;
document.getElementById('whatsappBtn').onclick = kirimKeWhatsApp;
document.getElementById('riwayatBtn').onclick = () => {
    if (lastOrder) {
        alert(`📋 Riwayat Pesanan:\n${lastOrder.layanan}\n${lastOrder.jemput} → ${lastOrder.tujuan}\nRp ${lastOrder.total.toLocaleString("id-ID")}\nNama: ${lastOrder.nama}\n\nTekan OK untuk memuat ulang.`);
        jemputInput.value = lastOrder.jemput;
        tujuanInput.value = lastOrder.tujuan;
        jarakInput.value = lastOrder.jarak;
        waktuInput.value = lastOrder.waktu;
        refreshHarga();
    } else showToast("Belum ada pesanan", true);
};
document.getElementById('copyPromoBtn').onclick = () => { navigator.clipboard.writeText("GOFOOD20"); showToast("Kode promo disalin!"); };

jarakInput.addEventListener('input', () => {
    refreshHarga();
    let j = parseFloat(jarakInput.value);
    if (!isNaN(j) && j > 0 && (!waktuInput.value || waktuInput.value <= 0)) waktuInput.value = Math.max(5, Math.round(j * 3.3));
    refreshHarga();
});
waktuInput.addEventListener('input', refreshHarga);
jemputInput.addEventListener('change', refreshHarga);
tujuanInput.addEventListener('change', refreshHarga);

// Inisialisasi
updateProfileUI();
refreshHarga();
showToast("✨ GO²JEK ON TIME | Profil & WhatsApp siap digunakan");