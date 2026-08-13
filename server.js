// server.js
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(express.static('public'));

// --- GERÇEK UPGRADER.COM BİLGİLERİN ---
const API_URL = 'https://api.upgrader.com/leaderboard/leaderboards'; 
const API_KEY = '1695769c-1a1e-4742-a858-f7ff0b71e01a'; 
// --------------------------------------

let cachedLeaderboard = [];

async function fetchUpgraderData() {
    try {
        // Doğru link ve senin API anahtarınla upgrader.com'a istek atıyoruz
        const response = await axios.get(API_URL, {
            headers: {
                'Authorization': `Bearer ${API_KEY}`,
                'x-api-key': API_KEY, // Güvenlik önlemi olarak her iki header da gitsin
                'Content-Type': 'application/json'
            }
        });

        // API'den dönen datayı kontrol ediyoruz
        // Gelen veri doğrudan liste olabilir veya data/players/users içinde olabilir
        const resData = response.data;
        const players = resData.players || resData.users || resData.data || (Array.isArray(resData) ? resData : []);

        if (players.length === 0) {
            console.log('⚠️ Bağlantı başarılı ama şu an listelenecek aktif oyuncu verisi dönmedi.');
        }

        // Oyuncuları eşleyip, wager miktarına göre büyükten küçüğe sıralıyoruz
        cachedLeaderboard = players
            .map(player => {
                let rawName = player.username || player.name || player.player_name || "User";
                // Sitedeki karşılığı wager, wager_amount veya total_wager olabilir, hepsini sağlama alıyoruz
                let wager = parseFloat(player.wager || player.wager_amount || player.total_wager || 0);
                let regDate = player.created_at || player.date || "Active";
                
                // Yayında gizlilik/KVKK koruması (Örn: W***y)
                let maskedName = rawName !== "User" ? rawName[0] + "***" + rawName[rawName.length - 1] : "Anonymous";

                return { username: maskedName, wager: wager, date: regDate };
            })
            .sort((a, b) => b.wager - a.wager);

        console.log('🚀 Upgrader.com verileri canlı olarak başarıyla çekildi!');
    } catch (error) {
        console.error('❌ Upgrader API Bağlantı Hatası:', error.message);
    }
}

// Sunucu başlar başlamaz çek ve her 2 dakikada bir otomatik tazele
fetchUpgraderData();
setInterval(fetchUpgraderData, 2 * 60 * 1000);

// index.html buraya bağlanacak
app.get('/api/leaderboard', (req, res) => {
    res.json(cachedLeaderboard);
});

app.listen(PORT, () => {
    console.log(`Leaderboard backend motoru ${PORT} portunda çalışıyor.`);
});