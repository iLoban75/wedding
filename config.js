// ====== Настройки приглашения — меняется только этот файл ======
window.WEDDING = {
  names: ["Максим", "Анна"],
  fontStyle: "hand",                         // "hand" — всё рукописным шрифтом, "classic" — обычный шрифт
  date: "2027-07-10",
  ceremonyTime: "15:30",                      // для обратного отсчёта
  utcOffset: "+05:00",                        // Челябинск
  venueName: "Площадка «Белый купол»",
  venueAddress: "п. Развязка, 4",
  mapUrl: "https://yandex.ru/maps/?text=" + encodeURIComponent("Площадка Белый купол, п. Развязка, 4"),
    program: [
    { time: "15:00", title: "Сбор<br>гостей", icon: "i-glasses" },
    { time: "15:30", title: "Церемония<br>регистрации", icon: "i-rings" },
    { time: "16:00", title: "Банкет",    icon: "i-plate" },
    { time: "22:00", title: "Финал<br>вечера",           icon: "i-cake" }
  ],
  // Звук: музыка по умолчанию играет встроенная мелодия. Свой трек: положить mp3 в assets/ и указать music: "assets/music.mp3"
  sound: { volume: 0.35, music: "" },
  // Куда уходит анкета. Приоритет: endpoint → whatsapp → telegram
  rsvp: {
    endpoint: "https://script.google.com/macros/s/AKfycby3SRPgrFMyBCJehQQpVSkSV73uwL43w1sA4NeSLqPGkdmKYpgaaLH57ulM5Q3TTO0h/exec",
    whatsapp: "",          // номер в формате 79991234567
    telegram: ""           // логин без @, напр. "anna_k"
  }
};
