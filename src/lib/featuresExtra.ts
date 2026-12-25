import type { FeatureDict } from './features';

/** Generated translations for the feature copy (occasions, thank-you notes, share labels). */
export const FEATURE_LOCALES: Record<string, FeatureDict> = {
  ja: {
    occasions: {
      label: "シーン",
      hint: "ツリーが開くタイミングを設定します。",
      opts: {
        navidad: {
          label: "クリスマス",
          blurb: "12月25日オープン",
        },
        cumple: {
          label: "誕生日",
          blurb: "明日開きます",
        },
        anonuevo: {
          label: "新年",
          blurb: "1月1日オープン",
        },
        aniversario: {
          label: "記念日",
          blurb: "1週間後にオープン",
        },
        porque: {
          label: "なんとなく",
          blurb: "明日開きます",
        },
      },
      opensLabel: (date) => `${date}に開きます`,
      openNow: "今すぐ開けます",
    },
    story: {
      openAll: (n) => `${n}のギフトをすべて開封する`,
      finaleTitle: "あなたはすべての贈り物を開けました。",
      finaleLede: (n) => `${n}人が今年あなたのツリーに何かを残しました。`,
      finaleNames: "差出人",
      finish: "完了",
      back: "ツリーに戻る",
    },
    thanks: {
      title: "お礼を伝える",
      placeholder: "短いお礼のメッセージを書く…",
      send: "お礼を伝える",
      sending: "送信中・・・",
      sent: "お礼のメッセージを保存しました",
      download: "カードをダウンロード",
      noteTitle: "お礼のメッセージ",
      noteFrom: (name) => `${name}さんがお礼を言っています：`,
      error: "メモを保存できませんでした。もう一度お試しください。",
    },
    letterType: {
      label: "レターの種類",
      serif: "セリフ体",
      type: "タイプライター",
      hand: "手書き",
    },
    share: {
      poster: "ポスターを保存",
      calendar: "カレンダーに追加",
      icsTitle: (name) => `BeeWishes：${name}のツリーが開く`,
      icsDesc: "ツリーを開いて手紙を読んでください。",
    },
  },
  zh: {
    occasions: {
      label: "主题",
      hint: "设置树何时打开。",
      opts: {
        navidad: {
          label: "圣诞",
          blurb: "12 月 25 日开放",
        },
        cumple: {
          label: "生日",
          blurb: "明天打开",
        },
        anonuevo: {
          label: "新年",
          blurb: "1月1日打开",
        },
        aniversario: {
          label: "纪念日",
          blurb: "一周后打开",
        },
        porque: {
          label: "只是心意",
          blurb: "明天打开",
        },
      },
      opensLabel: (date) => `${date} 打开`,
      openNow: "现在可以打开",
    },
    story: {
      openAll: (n) => `拆开所有${n}礼物`,
      finaleTitle: "你打开了每一份礼物。",
      finaleLede: (n) => `今年有 ${n} 个人在你的树上留下了礼物。`,
      finaleNames: "来自",
      finish: "完成",
      back: "回到树旁",
    },
    thanks: {
      title: "表达谢意",
      placeholder: "写一段简短的感谢语……",
      send: "致谢",
      sending: "发送中…",
      sent: "感谢信已保存",
      download: "下载卡片",
      noteTitle: "感谢留言",
      noteFrom: (name) => `${name}表示感谢：`,
      error: "无法保存您的备注。请重试。",
    },
    letterType: {
      label: "信件类型",
      serif: "衬线体",
      type: "打字机",
      hand: "手写体",
    },
    share: {
      poster: "保存海报",
      calendar: "添加到日历",
      icsTitle: (name) => `BeeWishes：${name} 的树打开`,
      icsDesc: "打开圣诞树，阅读信件。",
    },
  },
  ko: {
    occasions: {
      label: "종류",
      hint: "트리가 열리는 시점을 설정합니다.",
      opts: {
        navidad: {
          label: "크리스마스",
          blurb: "12월 25일 오픈",
        },
        cumple: {
          label: "생일",
          blurb: "내일 열립니다",
        },
        anonuevo: {
          label: "새해",
          blurb: "1월 1일 열립니다",
        },
        aniversario: {
          label: "기념일",
          blurb: "일주일 후 열립니다",
        },
        porque: {
          label: "그냥",
          blurb: "내일 열립니다",
        },
      },
      opensLabel: (date) => `${date}에 열립니다`,
      openNow: "지금 열 수 있어요",
    },
    story: {
      openAll: (n) => `모든 ${n} 선물을 포장 풀기`,
      finaleTitle: "모든 선물을 열어보셨습니다.",
      finaleLede: (n) => `올해 ${n}명이 여러분의 트리에 무언가를 남겼습니다.`,
      finaleNames: "보낸 사람",
      finish: "완료",
      back: "트리로 돌아가기",
    },
    thanks: {
      title: "감사 인사하기",
      placeholder: "간단한 감사 메시지를 작성하세요…",
      send: "감사 인사 보내기",
      sending: "전송 중…",
      sent: "감사 메시지 저장됨",
      download: "카드 다운로드",
      noteTitle: "감사 메시지",
      noteFrom: (name) => `${name} 님이 감사의 인사를 전합니다.`,
      error: "메모를 저장할 수 없습니다. 다시 시도하세요.",
    },
    letterType: {
      label: "편지 유형",
      serif: "세리프체",
      type: "타자기",
      hand: "손글씨",
    },
    share: {
      poster: "포스터 저장",
      calendar: "내 달력에 추가",
      icsTitle: (name) => `BeeWishes: ${name}의 트리가 열립니다.`,
      icsDesc: "트리를 열고 편지를 읽어보세요.",
    },
  },
  hi: {
    occasions: {
      label: "अवसर",
      hint: "सेट करता है कि ट्री कब खुलेगा।",
      opts: {
        navidad: {
          label: "क्रिसमस",
          blurb: "25 दिसंबर को खुलेगा",
        },
        cumple: {
          label: "जन्मदिन",
          blurb: "कल खुलेगा",
        },
        anonuevo: {
          label: "नया साल",
          blurb: "1 जनवरी से शुरू",
        },
        aniversario: {
          label: "वर्षगांठ",
          blurb: "एक हफ़्ते में खुल जाएगा",
        },
        porque: {
          label: "सिर्फ इसलिए.",
          blurb: "कल खुलेगा",
        },
      },
      opensLabel: (date) => `${date} को खुलता है`,
      openNow: "अभी खुला है",
    },
    story: {
      openAll: (n) => `सभी ${n} गिफ़्ट्स खोलें`,
      finaleTitle: "आपने हर उपहार खोला.",
      finaleLede: (n) => `${n} ${n === 1 ? "व्यक्ति" : "लोग"} ने इस साल आपके पेड़ पर कुछ छोड़ा है।`,
      finaleNames: "प्रेषक",
      finish: "पूरा करें",
      back: "वापस पेड़ पर",
    },
    thanks: {
      title: "शुक्रिया कहना",
      placeholder: "धन्यवाद कहने वाला एक छोटा-सा नोट लिखें…",
      send: "धन्यवाद भेजें",
      sending: "भेज रहा है...",
      sent: "धन्यवाद नोट सेव किया गया",
      download: "कार्ड डाउनलोड करें",
      noteTitle: "धन्यवाद का नोट",
      noteFrom: (name) => `${name} धन्यवाद कहता है:`,
      error: "आपका नोट सेव नहीं किया जा सका। फिर से कोशिश करें।",
    },
    letterType: {
      label: "पत्र का प्रकार",
      serif: "सेरिफ़",
      type: "टाइपराइटर",
      hand: "हस्तलिपि",
    },
    share: {
      poster: "पोस्टर सेव करें",
      calendar: "कैलेंडर में जोड़ें",
      icsTitle: (name) => `BeeWishes: ${name} का ट्री खुलता है`,
      icsDesc: "ट्री खोलें और पत्र पढ़ें।",
    },
  },
  ru: {
    occasions: {
      label: "Повод",
      hint: "Устанавливает время открытия дерева.",
      opts: {
        navidad: {
          label: "Рождество",
          blurb: "Откроется 25 декабря",
        },
        cumple: {
          label: "День рождения",
          blurb: "Откроется завтра",
        },
        anonuevo: {
          label: "Новый год",
          blurb: "Открытие 1 января",
        },
        aniversario: {
          label: "Годовщина",
          blurb: "Откроется через неделю",
        },
        porque: {
          label: "Просто так",
          blurb: "Откроется завтра",
        },
      },
      opensLabel: (date) => `Откроется ${date}`,
      openNow: "Уже открыто",
    },
    story: {
      openAll: (n) => `Распакуйте все подарки ${n}`,
      finaleTitle: "Ты открыл каждый подарок.",
      finaleLede: (n) => `${n} ${n === 1 ? "человек" : "человек"} оставил(-а) что-то на вашей елке в этом году.`,
      finaleNames: "От кого",
      finish: "Готово",
      back: "Вернуться к ёлке",
    },
    thanks: {
      title: "Сказать спасибо",
      placeholder: "Напишите короткую благодарственную записку…",
      send: "Отправить благодарность",
      sending: "Отправка...",
      sent: "Благодарственное письмо сохранено",
      download: "Скачать карточку",
      noteTitle: "Благодарность",
      noteFrom: (name) => `${name} благодарит вас:`,
      error: "Не удалось сохранить примечание. Повторите попытку.",
    },
    letterType: {
      label: "Тип письма",
      serif: "С засечками",
      type: "Печатная машинка",
      hand: "Рукописный",
    },
    share: {
      poster: "Сохранить плакат",
      calendar: "Добавить в календарь",
      icsTitle: (name) => `BeeWishes: Открывается дерево ${name}`,
      icsDesc: "Откройте дерево и прочитайте письма.",
    },
  },
  it: {
    occasions: {
      label: "Occasione",
      hint: "Imposta quando si apre l'albero.",
      opts: {
        navidad: {
          label: "Natale",
          blurb: "Apre il 25 dicembre",
        },
        cumple: {
          label: "Compleanno",
          blurb: "Apre domani",
        },
        anonuevo: {
          label: "Capodanno",
          blurb: "Apertura il 1° gennaio",
        },
        aniversario: {
          label: "Anniversario",
          blurb: "Apre tra una settimana",
        },
        porque: {
          label: "Così, tanto per",
          blurb: "Apre domani",
        },
      },
      opensLabel: (date) => `Apre ${date}`,
      openNow: "Si apre ora",
    },
    story: {
      openAll: (n) => `Apri tutti i regali ${n}`,
      finaleTitle: "Hai aperto ogni regalo.",
      finaleLede: (n) => `${n} ${n === 1 ? "persona" : "persone"} ha lasciato qualcosa sul tuo albero quest'anno.`,
      finaleNames: "Da",
      finish: "Fine",
      back: "Torna all’albero",
    },
    thanks: {
      title: "Di’ grazie",
      placeholder: "Scrivi un breve biglietto di ringraziamento...",
      send: "Invia un ringraziamento",
      sending: "Invio in corso…",
      sent: "Biglietto di ringraziamento salvato",
      download: "\"Scarica scheda\"",
      noteTitle: "Un biglietto di ringraziamento",
      noteFrom: (name) => `${name} ti ringrazia:`,
      error: "Impossibile salvare la tua nota. Riprova.",
    },
    letterType: {
      label: "Tipo di lettera",
      serif: "Serif",
      type: "Macchina da scrivere",
      hand: "Calligrafia",
    },
    share: {
      poster: "Salva poster",
      calendar: "Aggiungi al calendario",
      icsTitle: (name) => `BeeWishes: l'albero di ${name} si apre`,
      icsDesc: "Apri l'albero e leggi le lettere.",
    },
  },
  tr: {
    occasions: {
      label: "Özel gün",
      hint: "Ağacın ne zaman açılacağını ayarlar.",
      opts: {
        navidad: {
          label: "Noel",
          blurb: "25 Aralık'ta açılıyor",
        },
        cumple: {
          label: "Doğum günü",
          blurb: "Yarın açılıyor",
        },
        anonuevo: {
          label: "Yeni Yıl",
          blurb: "1 Ocak’ta açılıyor",
        },
        aniversario: {
          label: "Yıl dönümü",
          blurb: "Bir hafta içinde açılıyor",
        },
        porque: {
          label: "Sebebi yok",
          blurb: "Yarın açılıyor",
        },
      },
      opensLabel: (date) => `${date} tarihinde açılır`,
      openNow: "Şimdi açık",
    },
    story: {
      openAll: (n) => `Tüm ${n} hediyelerini aç`,
      finaleTitle: "Her hediyeyi açtın.",
      finaleLede: (n) => `${n} ${n === 1 ? "kişi" : "kişi"} bu yıl ağacınıza bir şey bıraktı.`,
      finaleNames: "Kimden",
      finish: "Bitir",
      back: "Ağaca geri dön",
    },
    thanks: {
      title: "Teşekkür et",
      placeholder: "Kısa bir teşekkür notu yazın…",
      send: "Teşekkür gönderin",
      sending: "Gönderiliyor...",
      sent: "Teşekkür notu kaydedildi",
      download: "Kartı indirin",
      noteTitle: "Teşekkür notu",
      noteFrom: (name) => `${name} teşekkür ediyor:`,
      error: "Notunuz kaydedilemedi. Tekrar deneyin.",
    },
    letterType: {
      label: "Harf Türü",
      serif: "Serif",
      type: "Daktilo",
      hand: "El yazısı",
    },
    share: {
      poster: "Posteri kaydet",
      calendar: "Takvime ekle",
      icsTitle: (name) => `BeeWishes: ${name}'nin ağacı açılıyor`,
      icsDesc: "Ağacı açın ve mektupları okuyun.",
    },
  },
  vi: {
    occasions: {
      label: "Dịp",
      hint: "Đặt thời điểm cây mở ra.",
      opts: {
        navidad: {
          label: "Giáng sinh",
          blurb: "Mở cửa ngày 25 tháng 12",
        },
        cumple: {
          label: "Sinh Nhật",
          blurb: "Mở cửa vào ngày mai",
        },
        anonuevo: {
          label: "Tết Dương lịch",
          blurb: "Mở cửa từ ngày 1 tháng 1",
        },
        aniversario: {
          label: "Kỷ niệm",
          blurb: "Mở cửa sau một tuần nữa",
        },
        porque: {
          label: "Chỉ vậy thôi",
          blurb: "Mở cửa vào ngày mai",
        },
      },
      opensLabel: (date) => `Mở ${date}`,
      openNow: "Đã mở",
    },
    story: {
      openAll: (n) => `Mở tất cả các món quà ${n}`,
      finaleTitle: "Bạn đã mở mọi món quà.",
      finaleLede: (n) => `${n} ${n === 1 ? "người" : "người"} đã để lại một món gì đó trên cây của bạn năm nay.`,
      finaleNames: "Từ",
      finish: "Hoàn tất",
      back: "Trở lại với cái cây",
    },
    thanks: {
      title: "Gửi lời cảm ơn",
      placeholder: "Viết một lời cảm ơn ngắn gọn…",
      send: "Gửi lời cảm ơn",
      sending: "Đang gửi...",
      sent: "Đã lưu lời cảm ơn",
      download: "Tải xuống thẻ",
      noteTitle: "Lời cảm ơn",
      noteFrom: (name) => `${name} nói lời cảm ơn:`,
      error: "Không thể lưu ghi chú của bạn. Vui lòng thử lại.",
    },
    letterType: {
      label: "Loại thư",
      serif: "Serif",
      type: "Máy đánh chữ",
      hand: "Chữ viết tay",
    },
    share: {
      poster: "Lưu poster",
      calendar: "Thêm vào lịch",
      icsTitle: (name) => `BeeWishes: Cây của ${name} mở ra`,
      icsDesc: "Mở cây và đọc các lá thư.",
    },
  },
  id: {
    occasions: {
      label: "Acara",
      hint: "Menetapkan kapan pohon terbuka.",
      opts: {
        navidad: {
          label: "Natal",
          blurb: "Buka 25 Desember",
        },
        cumple: {
          label: "Ulang Tahun",
          blurb: "Buka besok",
        },
        anonuevo: {
          label: "Tahun baru",
          blurb: "Dibuka 1 Januari",
        },
        aniversario: {
          label: "Hari jadi",
          blurb: "Buka dalam satu minggu",
        },
        porque: {
          label: "Tanpa alasan",
          blurb: "Buka besok",
        },
      },
      opensLabel: (date) => `Membuka ${date}`,
      openNow: "Sudah terbuka",
    },
    story: {
      openAll: (n) => `Buka semua hadiah ${n}`,
      finaleTitle: "Anda membuka setiap hadiah.",
      finaleLede: (n) => `${n} ${n === 1 ? "orang" : "orang"} meninggalkan sesuatu di pohon Anda tahun ini.`,
      finaleNames: "Dari",
      finish: "Selesai",
      back: "Kembali ke pohon",
    },
    thanks: {
      title: "Ucapkan terima kasih",
      placeholder: "Tulis pesan terima kasih singkat…",
      send: "Kirim terima kasih",
      sending: "Mengirim...",
      sent: "Pesan terima kasih disimpan",
      download: "Unduh kartu",
      noteTitle: "Ucapan terima kasih",
      noteFrom: (name) => `${name} mengucapkan terima kasih:`,
      error: "Tidak dapat menyimpan catatan Anda. Coba lagi.",
    },
    letterType: {
      label: "Jenis surat",
      serif: "Serif",
      type: "Mesin ketik",
      hand: "Tulisan tangan",
    },
    share: {
      poster: "Simpan poster",
      calendar: "Tambahkan ke kalender",
      icsTitle: (name) => `BeeWishes: Pohon ${name} terbuka`,
      icsDesc: "Buka pohonnya dan baca surat-suratnya.",
    },
  },
};
