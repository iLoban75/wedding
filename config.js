// ====== Настройки приглашения — меняется только этот файл ======
window.WEDDING = {
  names: ["Аня", "Максим"],
  date: "2027-07-10",
  ceremonyTime: "15:30",                      // для обратного отсчёта
  utcOffset: "+05:00",                        // Челябинск
  venueName: "Площадка «Белый купол»",
  venueAddress: "п. Развязка, 4",
  mapUrl: "https://yandex.ru/maps/?text=" + encodeURIComponent("Площадка Белый купол, п. Развязка, 4"),
  venuePhoto: "",                             // путь к реальному фото места, напр. "assets/venue.jpg" (пусто = иллюстрация)
  program: [
    { time: "15:00", title: "Сбор гостей,<br>welcome", icon: "i-glasses" },
    { time: "15:30", title: "Церемония<br>регистрации", icon: "i-rings" },
    { time: "16:00", title: "Праздничный<br>банкет",    icon: "i-plate" },
    { time: "22:00", title: "Финал<br>вечера",           icon: "i-cake" }
  ],
  // Куда уходит анкета. Приоритет: endpoint → whatsapp → telegram
  rsvp: {
    endpoint: "",          // Formspree / Google Apps Script (POST JSON). Пусто = не используется
    whatsapp: "",          // номер в формате 79991234567
    telegram: ""           // логин без @, напр. "anna_k"
  }
};
