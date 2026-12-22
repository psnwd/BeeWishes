import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Locale } from '../types';
import { detectLocale, storeLocale } from './storage';
import { HTML_LANG, localeFromPath, localizedPath, parseRoute } from './routes';
import enJson from './locales/en.json';

function initialLocale(): Locale {
  if (typeof window !== 'undefined') {
    const fromPath = localeFromPath(window.location.pathname);
    if (fromPath) return fromPath;
  }
  return detectLocale();
}

const RAW_LOCALE_LOADERS: Partial<Record<Locale, () => Promise<any>>> = {
  es: () => import('./locales/es.json').then((m) => m.default),
  pt: () => import('./locales/pt.json').then((m) => m.default),
  fr: () => import('./locales/fr.json').then((m) => m.default),
  de: () => import('./locales/de.json').then((m) => m.default),
  it: () => import('./locales/it.json').then((m) => m.default),
  ja: () => import('./locales/ja.json').then((m) => m.default),
  zh: () => import('./locales/zh.json').then((m) => m.default),
  ko: () => import('./locales/ko.json').then((m) => m.default),
  hi: () => import('./locales/hi.json').then((m) => m.default),
  ru: () => import('./locales/ru.json').then((m) => m.default),
  tr: () => import('./locales/tr.json').then((m) => m.default),
  vi: () => import('./locales/vi.json').then((m) => m.default),
  id: () => import('./locales/id.json').then((m) => m.default),
};

async function loadRawLocale(locale: Locale): Promise<any> {
  const loader = RAW_LOCALE_LOADERS[locale];
  return loader ? loader() : enJson;
}

export type Extra = typeof extraEn;

const extraEn = {
  common: {
    close: 'Close',
    cancel: 'Cancel',
    back: 'Back',
    copy: 'Copy',
    copied: 'Copied',
    done: 'Done',
    loading: 'Loading',
    save: 'Save',
    tryAgain: 'Try again',
  },
  topbar: {
    help: 'Help',
    soundOn: 'Turn sound on',
    soundOff: 'Mute',
    volume: 'Volume',
    language: 'Language',
    home: 'BeeWishes, home',
  },
  home: {
    eyebrow: 'A tree your friends fill',
    h1a: 'Your friends',
    h1b: 'fill the tree.',
    lede: "They leave gifts and letters here. On December 25, you open them one by one.",
    facts: [
      { value: '6', label: 'letters in a tree code' },
      { value: '8', label: 'characters in an access code' },
      { value: '25', label: 'December, when gifts open' },
    ],
    make: 'Make a tree',
    makeAnother: 'Make another tree',
    creating: 'Making',
    seeMine: 'See my tree',
    seeTreeNamed: (name: string) => `See ${name}'s tree`,
    mineGifts: (n: number) => (n === 1 ? '1 gift' : `${n} gifts`),
    anotherTree: (name: string) => `${name}'s tree`,
    haveTree: 'Already have a tree?',
    enterCode: 'Open it with your code',
    howItWorks: 'How BeeWishes works',
    fine: 'Free, no account needed',
    support: 'Enjoying BeeWishes?',
    supportCta: 'Support with a donation',
    supportHref: 'https://ko-fi.com/B1U228EJ3B',
    madeBy: 'Made with care by BlackCAT',
    wakeTitle: 'Tap the tree to wake it',
    wakeHint: 'Lights, snow and a song',
  },
  create: {
    eyebrow: 'Make yours',
    title: 'Make your tree',
    subtitle: 'Choose how it looks. Every change appears on the tree right away.',
    nameLabel: 'Your name',
    namePlaceholder: 'Lucy',
    needName: 'Type your name to put it on the tree.',
    namePopupTitle: 'Add your name',
    failed: "We couldn't make your tree. Check your connection and try again.",
    submit: 'Make my tree',
    creating: 'Making your tree',
    fine: 'Free, no account needed. You can change how it looks any time.',
    previewHint: 'Live preview',
  },
  giftSheet: {
    title: (name: string) => `A gift for ${name}`,
    subtitle: 'Choose the box, then write what you want to say.',
    boxStep: 'The box',
    messageStep: 'The message',
    step: (n: number) => `Step ${n} of 2`,
    shape: 'Shape',
    material: 'Material',
    color: 'Color',
    ribbon: 'Ribbon',
    next: 'Write the message',
    back: 'Change the box',
    from: 'Your name',
    fromPlaceholder: 'So they know who it is from',
    sign: 'Sign it with my name',
    message: 'Your message',
    messagePlaceholder: (name: string) => `Whatever you want to tell ${name}`,
    messageHint: (name: string) => `Only ${name} will read it, on December 25.`,
    leave: 'Leave it under the tree',
    leaving: 'Leaving your gift',
    needName: 'Sign your gift with your name.',
    needMessage: (name: string) => `Write a message: it's what ${name} opens on the 25th.`,
    offline: "You're offline. Your message is still here. Try again when you're back online.",
    failed: "We couldn't leave your gift. Try again.",
    full: 'This tree has no room for more gifts.',
    sentTitle: 'Your gift is under the tree',
    sentBody: (name: string) => `${name} will open it on December 25.`,
    leaveAnother: 'Leave another gift',
    backToTree: 'Back to the tree',
    preview: 'Live preview',
    signHidden: 'Delivered without a name',
    moderationNote: 'Messages are checked for harmful content.',
  },
  tree: {
    title: (name: string) => `${name}'s tree`,
    badgeOwner: 'Your tree',
    badgeGuest: 'Visiting',
    opensIn: 'Gifts open in',
    opensNow: 'The gifts are ready to open.',
    opensOn: (date: string) => `December 25, ${date}`,
    leaveGift: (name: string) => `Leave a gift for ${name}`,
    share: 'Share my tree',
    shareShort: 'Share',
    customize: 'Customize tree',
    myCode: 'My access code',
    myLetters: (n: number) => (n === 1 ? 'My letter (1)' : `My letters (${n})`),
    giftsCount: (n: number) => (n === 1 ? '1 gift' : `${n} gifts`),
    openedCount: (o: number, n: number) => `${o} of ${n} opened`,
    giftsUnder: 'Gifts under the tree',
    firstGift: 'Be the first to leave something.',
    firstGiftGuest: 'The tree is waiting for its first gift.',
    shareFirst: (name: string) => `Share ${name}'s link so friends can fill the tree.`,
    canOpen: 'You can open them now.',
    openedAll: 'You opened every gift.',
    openNext: 'Open the next one',
    lockedGift: 'Opens December 25',
    guestGift: 'A wrapped gift',
    giftFrom: (name: string) => `From ${name}`,
    anonymous: 'A friend',
    madeOn: (date: string) => `Made on ${date}`,
    newBanner: 'Your tree is ready. Share the link and let friends fill it.',
    giftLanded: (name: string) => `Your gift is under ${name}'s tree. They'll open it on the 25th.`,
    deleteMine: 'Delete my gift',
    deleteTitle: 'Delete your gift',
    deleteBody: (name: string) => `If you picked the wrong tree, you can take it back. ${name} won't see it anymore. You can do this up to 24 hours after leaving it.`,
    deleting: 'Deleting…',
    delete: 'Delete',
    deleted: 'You deleted your gift.',
    notYourGift: "That gift wasn't left from this phone.",
    undoExpired: "It can't be deleted anymore: 24 hours have passed.",
    shareText: "Leave me a gift on my tree, I'll open it on the 25th.",
    linkCopied: 'Link copied. Paste it anywhere.',
    noGiftsShare: 'Share your link. The first gift is the sweetest.',
    likeWhatYouSee: 'Make your own tree',
    countdownDays: (d: number, h: number) => `${d}d ${h}h`,
    countdownHours: (h: number, m: number) => `${h}h ${m}m`,
    countdownMinutes: (m: number) => `${m}m`,
    opensTomorrow: 'Opens tomorrow',
    waitNote: 'Who left a gift stays hidden until it opens.',
  },
  letter: {
    from: (name: string) => `From ${name}`,
    left: (date: string) => `Left on ${date}`,
    season: (year: string) => `Christmas ${year}`,
    progress: (i: number, n: number) => `${i} of ${n}`,
    next: 'Next gift',
    back: 'Back to the tree',
    withName: 'Show who sent it',
    anonymous: 'Someone who loves you',
    saved: 'Image saved.',
    file: 'beewishes-gift.jpg',
    share: 'Share',
    lockedTitle: 'This gift opens on the 25th',
    lockedBody: (date: string) => `Come back on ${date}, when the tree wakes up.`,
    noMessage: 'No message.',
    openedLabel: 'Opened',
  },
  letters: {
    title: 'My letters',
    subtitle: (n: number) => (n === 1 ? 'The letter you opened. Tap it to read it again.' : `The ${n} letters you opened. Tap one to read it again.`),
    search: 'Search by name',
    none: 'No letters from anyone with that name.',
    empty: 'No letters yet. Open a gift on the 25th and it will live here.',
    anonymous: 'No name',
  },
  share: {
    title: 'Share your tree',
    hint: 'Anyone with this link can leave you a gift. Only you open them.',
    copyLink: 'Copy link',
    copied: 'Copied',
    send: 'Share',
    storyTitle: 'For your status or story',
    storyHint: 'A portrait card with your tree, the date and a custom QR code for your link.',
    qrTitle: 'Scan to leave a gift',
    qrHint: 'A custom QR card with your tree, good for prints, tags, or another phone to scan.',
    qrAlt: 'Custom QR code for your tree',
    saveQr: 'Save QR card',
    qrSaved: 'QR card saved.',
    qrKicker: 'Scan to leave a gift',
    qrFootnote: 'Point your camera at the code.',
    download: 'Save story image',
    generating: 'Making the image',
    downloaded: 'Image saved. Your link is copied too. Paste it when you post.',
    failed: "Couldn't make the image. Try again.",
    previewAlt: 'Story card preview',
    copyText: 'Copy caption',
    textCopied: 'Caption copied',
  },
  code: {
    title: 'Your access code',
    private: 'Private',
    publicLabel: 'Public tree code',
    secretLabel: 'Secret access code',
    linkLabel: 'Your tree link',
    publicHint: 'This is the end of your link. Share it so people can leave you gifts.',
    secretHint: 'Keep this one to yourself. With it you open your gifts from any phone on the 25th.',
    warning: "Don't post this code or send it to anyone.",
    copyAccess: 'Copy access code',
    copyLink: 'Copy link',
    accessCopied: 'Access code copied',
    linkCopied: 'Link copied',
    savedImage: 'Card saved',
    saveImage: 'Save card as image',
    savedImageError: "Couldn't save the card. Try again.",
    backToTree: 'Back to the tree',
  },
  recover: {
    eyebrow: 'Code recovery',
    title: 'Your access code',
    subtitle: 'The trees made or opened in this browser. Open one with its code, or start fresh.',
    checking: 'Looking through this browser',
    found: (n: number) => (n === 1 ? 'We found 1 tree in this browser.' : `We found ${n} trees in this browser.`),
    treeOf: (name: string) => `${name}'s tree`,
    made: (date: string) => `Made on ${date}`,
    gifts: (n: number) => (n === 1 ? '1 gift' : `${n} gifts`),
    openTree: 'Go to my tree',
    copyCode: 'Copy access code',
    copyLink: 'Copy tree link',
    noSetsTitle: 'No trees live in this browser',
    noSetsBody: "If you made your tree on another phone or in another app, open that app and use your tree link there. We never send access codes by message, for safety.",
    elseWhere: 'Where else to look',
    elseWhereBody: 'Check your photos for a screenshot of your code, or search your own messages for the tree link you shared.',
    lookupTitle: 'Open a tree with its code',
    lookupBody: "Paste a tree link, or type the tree code and optional access code. If it's yours, we'll save it to this browser.",
    lostTitle: 'What is each code?',
    lostBody: 'The 6-character tree code is public and lives at the end of your link. The 8-character access code is secret and proves the tree is yours.',
    backHome: 'Back to home',
    makeNew: 'Make a new tree',
    remove: 'Forget',
    removed: 'Removed from this browser',
  },
  helpExtra: {
    aboutTitle: 'BeeWishes, made better',
    aboutLine: 'A little snow globe for your friendships. Built with care, no account and no ads.',
  },
  captcha: {
    loading: 'Loading verification…',
    verified: 'Verified',
    expired: 'Verification expired. Please complete it again.',
    error: "Verification couldn't load. Check your connection or disable your ad blocker and try again.",
    failed: "We couldn't verify you're human. Please complete the check again.",
    required: 'Complete the human verification first.',
    unavailable: 'Verification is temporarily unavailable. Please try again in a moment.',
  },
  loader: {
    label: 'Lighting the tree',
  },
  messages: {
    treeLength: (n: number) => `The tree code has 6 letters and numbers, and you typed ${n}. Check that it's complete.`,
    keyLength: (n: number) => `The access code has 8 letters and numbers (like ABCD-EFGH), and you typed ${n}. Check that it's complete.`,
    notFound: (id: string) => `There's no tree with the code ${id}. Check it letter by letter, or paste the link you shared with your friends.`,
    wrongKey: "That access code isn't for this tree. Check that both codes are from the same tree.",
  },
  scene: {
    title: 'Scene',
    light: 'Main light',
    lightOpts: { bright: 'Bright', soft: 'Soft', golden: 'Golden hour', dusk: 'Dusk', night: 'Night' },
    wall: 'Wall',
    wallOpts: { crema: 'Cream', salvia: 'Sage', arcilla: 'Clay' },
    garland: 'Garland',
    garlandOpts: { ninguna: 'None', perlas: 'Pearl', madera: 'Wood' },
    snow: 'Falling snow',
    blink: 'Blinking lights',
    spin: 'Spin the tree',
    spinSpeed: 'Rotation speed',
  },
  pattern: {
    shared: 'This look came from a link. Make it yours, or change anything you like.',
    shareTitle: 'Share this look',
    shareHint: 'Send the whole tree to someone \u2014 it stays theirs to make their own.',
    shareHintNamed: (name: string) => `It arrives as a little gift from ${name}.`,
    copy: 'Copy link',
    copied: 'Link copied',
    copyToast: 'Look link copied. Send it to someone you like.',
    sentEyebrow: 'A look shared with you',
    sentLines: (name: string) => [`${name} styled this`, 'for you.'],
    generalLines: ['A little tree', 'styled for you.'],
    sentLede: 'Every colour, light and ornament was picked with care. Keep it just as it is, or make it your own.',
    makeMine: 'Make it mine',
    blank: 'Start blank',
    styleLabel: 'The look:',
  },
  treeType: {
    label: 'Tree',
    opts: { clasico: 'Classic', grande: 'Grand', esbelto: 'Slim', gordo: 'Fat' },
  },
  pet: {
    label: 'Pet',
    opts: { ninguna: 'None', gato: 'Cat', perro: 'Dog', conejo: 'Rabbit', zorro: 'Fox' },
  },
  topperSize: {
    label: 'Topper size',
    opts: { small: 'Small', medium: 'Medium', large: 'Large' },
  },
  lightAnim: {
    label: 'Light animation',
    opts: { steady: 'Steady', twinkle: 'Twinkle', blink: 'Blink', chase: 'Chase' },
  },
  music: {
    label: 'Background music',
    choose: 'Choose songs',
    change: 'Change songs',
    none: 'No music',
    pickerTitle: 'Music for your tree',
    pickerHint: 'Pick up to 3 songs. They loop softly while friends visit your tree.',
    limit: 'Up to 3 songs',
    selected: (n: number, max: number) => `${n} of ${max} selected`,
    count: (n: number) => (n === 1 ? '1 song' : `${n} songs`),
    nowPlaying: 'Now playing',
    play: 'Play music',
    pause: 'Pause music',
    preview: 'Preview',
    next: 'Next song',
    done: 'Done',
    empty: 'No songs have been added yet.',
    loadFailed: 'Could not load the songs.',
    retry: 'Try again',
    searchLabel: 'Search songs',
    searchPlaceholder: 'Search songs by title',
    clearSearch: 'Clear search',
    noResults: 'No songs match your search.',
    results: (n: number) => (n === 1 ? '1 song' : `${n} songs`),
  },
};

const extraEs: Extra = {
  common: {
    close: 'Cerrar',
    cancel: 'Cancelar',
    back: 'Volver',
    copy: 'Copiar',
    copied: 'Copiado',
    done: 'Listo',
    loading: 'Cargando',
    save: 'Guardar',
    tryAgain: 'Intentar de nuevo',
  },
  topbar: { help: 'Ayuda', soundOn: 'Activar sonido', soundOff: 'Silenciar', volume: 'Volumen', language: 'Idioma', home: 'BeeWishes, inicio' },
  home: {
    eyebrow: 'Un árbol que llenan tus amigos',
    h1a: 'Tus amigos',
    h1b: 'llenan el árbol.',
    lede: "Te dejan regalos y cartas aquí. El 25 de diciembre los abres uno a uno.",
    facts: [
      { value: '6', label: 'letras tiene el código de árbol' },
      { value: '8', label: 'caracteres tiene el código de acceso' },
      { value: '25', label: 'diciembre, cuando se abren los regalos' },
    ],
    make: 'Crear un árbol',
    makeAnother: 'Crear otro árbol',
    creating: 'Creando',
    seeMine: 'Ver mi árbol',
    seeTreeNamed: (name: string) => `Ver el árbol de ${name}`,
    mineGifts: (n) => (n === 1 ? '1 regalo' : `${n} regalos`),
    anotherTree: (name) => `El árbol de ${name}`,
    haveTree: '¿Ya tienes un árbol?',
    enterCode: 'Ábrelo con tu código',
    howItWorks: 'Cómo funciona BeeWishes',
    fine: 'Gratis y sin cuenta',
    support: '¿Te gusta BeeWishes?',
    supportCta: 'Apóyame con una donación',
    supportHref: 'https://ko-fi.com/B1U228EJ3B',
    madeBy: 'Hecho con cariño por BlackCAT',
    wakeTitle: 'Toca el árbol para despertarlo',
    wakeHint: 'Luces, nieve y una canción',
  },
  create: {
    eyebrow: 'Crea el tuyo',
    title: 'Crea tu árbol',
    subtitle: 'Elige cómo se ve. Cada cambio aparece al instante en el árbol.',
    nameLabel: 'Tu nombre',
    namePlaceholder: 'Lucía',
    needName: 'Escribe tu nombre para ponerlo en el árbol.',
    namePopupTitle: 'Añade tu nombre',
    failed: 'No pudimos crear tu árbol. Revisa tu conexión e inténtalo de nuevo.',
    submit: 'Crear mi árbol',
    creating: 'Creando tu árbol',
    fine: 'Gratis y sin cuenta. Puedes cambiar su aspecto cuando quieras.',
    previewHint: 'Vista en vivo',
  },
  giftSheet: {
    title: (name) => `Un regalo para ${name}`,
    subtitle: 'Elige la caja y escribe lo que quieres decir.',
    boxStep: 'La caja',
    messageStep: 'El mensaje',
    step: (n) => `Paso ${n} de 2`,
    shape: 'Forma',
    material: 'Material',
    color: 'Color',
    ribbon: 'Lazo',
    next: 'Escribir el mensaje',
    back: 'Cambiar la caja',
    from: 'Tu nombre',
    fromPlaceholder: 'Para que sepa de quién es',
    sign: 'Firmar con mi nombre',
    message: 'Tu mensaje',
    messagePlaceholder: (name) => `Lo que quieras decirle a ${name}`,
    messageHint: (name) => `Solo ${name} lo leerá, el 25 de diciembre.`,
    leave: 'Dejarlo bajo el árbol',
    leaving: 'Dejando tu regalo',
    needName: 'Firma tu regalo con tu nombre.',
    needMessage: (name) => `Escribe un mensaje: es lo que ${name} abrirá el 25.`,
    offline: "Estás sin conexión. Tu mensaje sigue aquí. Inténtalo de nuevo cuando vuelvas.",
    failed: 'No pudimos dejar tu regalo. Inténtalo de nuevo.',
    full: 'Este árbol ya no tiene espacio para más regalos.',
    sentTitle: 'Tu regalo está bajo el árbol',
    sentBody: (name) => `${name} lo abrirá el 25 de diciembre.`,
    leaveAnother: 'Dejar otro regalo',
    backToTree: 'Volver al árbol',
    preview: 'Vista en vivo',
    signHidden: 'Se entregará sin tu nombre',
    moderationNote: 'Los mensajes se revisan para detectar contenido dañino.',
  },
  tree: {
    title: (name) => `El árbol de ${name}`,
    badgeOwner: 'Tu árbol',
    badgeGuest: 'De visita',
    opensIn: 'Los regalos se abren en',
    opensNow: 'Los regalos ya se pueden abrir.',
    opensOn: (date) => `25 de diciembre, ${date}`,
    leaveGift: (name) => `Dejar un regalo a ${name}`,
    share: 'Compartir mi árbol',
    shareShort: 'Compartir',
    customize: 'Personalizar árbol',
    myCode: 'Mi código de acceso',
    myLetters: (n) => (n === 1 ? 'Mi carta (1)' : `Mis cartas (${n})`),
    giftsCount: (n) => (n === 1 ? '1 regalo' : `${n} regalos`),
    openedCount: (o, n) => `${o} de ${n} abiertos`,
    giftsUnder: 'Regalos bajo el árbol',
    firstGift: 'Sé el primero en dejar algo.',
    firstGiftGuest: 'El árbol espera su primer regalo.',
    shareFirst: (name) => `Comparte el link de ${name} para que llenen su árbol.`,
    canOpen: 'Ya puedes abrirlos.',
    openedAll: 'Abriste todos los regalos.',
    openNext: 'Abrir el siguiente',
    lockedGift: 'Se abre el 25 de diciembre',
    guestGift: 'Un regalo envuelto',
    giftFrom: (name) => `De ${name}`,
    anonymous: 'Un amigo',
    madeOn: (date) => `Creado el ${date}`,
    newBanner: 'Tu árbol está listo. Comparte el link para que te dejen regalos.',
    giftLanded: (name) => `Tu regalo está bajo el árbol de ${name}. Lo abrirá el 25.`,
    deleteMine: 'Borrar mi regalo',
    deleteTitle: 'Borra tu regalo',
    deleteBody: (name) => `Si elegiste el árbol equivocado, puedes quitarlo. ${name} ya no lo verá. Puedes hacerlo hasta 24 horas después de dejarlo.`,
    deleting: 'Borrando…',
    delete: 'Borrar',
    deleted: 'Borraste tu regalo.',
    notYourGift: 'Ese regalo no se dejó desde este teléfono.',
    undoExpired: 'Ya no se puede borrar: pasaron 24 horas.',
    shareText: 'Déjame un regalo en mi árbol, lo abriré el 25.',
    linkCopied: 'Link copiado. Pégalo donde quieras.',
    noGiftsShare: 'Comparte tu link. El primer regalo es el más dulce.',
    likeWhatYouSee: 'Crea tu propio árbol',
    countdownDays: (d, h) => `${d}d ${h}h`,
    countdownHours: (h, m) => `${h}h ${m}m`,
    countdownMinutes: (m) => `${m}m`,
    opensTomorrow: 'Abre mañana',
    waitNote: 'Quién dejó cada regalo se revela cuando se abre.',
  },
  letter: {
    from: (name) => `De ${name}`,
    left: (date) => `Dejado el ${date}`,
    season: (year) => `Navidad ${year}`,
    progress: (i, n) => `${i} de ${n}`,
    next: 'Siguiente regalo',
    back: 'Volver al árbol',
    withName: 'Mostrar quién lo envió',
    anonymous: 'Alguien que te quiere',
    saved: 'Imagen guardada.',
    file: 'beewishes-regalo.jpg',
    share: 'Compartir',
    lockedTitle: 'Este regalo se abre el 25',
    lockedBody: (date) => `Vuelve el ${date}, cuando despierte el árbol.`,
    noMessage: 'Sin mensaje.',
    openedLabel: 'Abierto',
  },
  letters: {
    title: 'Mis cartas',
    subtitle: (n) => (n === 1 ? 'La carta que abriste. Tócala para volver a leerla.' : `Las ${n} cartas que abriste. Toca una para releerla.`),
    search: 'Buscar por nombre',
    none: 'No hay cartas de nadie con ese nombre.',
    empty: 'Aún no hay cartas. Abre un regalo el 25 y vivirá aquí.',
    anonymous: 'Sin nombre',
  },
  share: {
    title: 'Comparte tu árbol',
    hint: 'Cualquiera con este link puede dejarte un regalo. Solo tú los abres.',
    copyLink: 'Copiar link',
    copied: 'Copiado',
    send: 'Compartir',
    storyTitle: 'Para tu estado o historia',
    storyHint: 'Una tarjeta vertical con tu árbol, la fecha y un código QR personalizado de tu link.',
    qrTitle: 'Escanea para dejar un regalo',
    qrHint: 'Una tarjeta QR personalizada con tu árbol: ideal para imprimir, etiquetas o escanear desde otro móvil.',
    qrAlt: 'Código QR personalizado de tu árbol',
    saveQr: 'Guardar tarjeta QR',
    qrSaved: 'Tarjeta QR guardada.',
    qrKicker: 'Escanea para dejar un regalo',
    qrFootnote: 'Apunta la cámara al código.',
    download: 'Guardar imagen para historia',
    generating: 'Creando la imagen',
    downloaded: "Imagen guardada. También copiamos tu link. Pégalo cuando publiques la imagen.",
    failed: 'No pudimos crear la imagen. Inténtalo de nuevo.',
    previewAlt: 'Vista de la tarjeta',
    copyText: 'Copiar texto',
    textCopied: 'Texto copiado',
  },
  code: {
    title: 'Tu código de acceso',
    private: 'Privado',
    publicLabel: 'Código público del árbol',
    secretLabel: 'Código secreto de acceso',
    linkLabel: 'Link de tu árbol',
    publicHint: 'Van al final de tu link. Compártelo para que te dejen regalos.',
    secretHint: 'Guarda este para ti. Con él abres tus regalos desde cualquier teléfono el 25.',
    warning: 'No publiques este código ni se lo envíes a nadie.',
    copyAccess: 'Copiar código de acceso',
    copyLink: 'Copiar link',
    accessCopied: 'Código copiado',
    linkCopied: 'Link copiado',
    savedImage: 'Tarjeta guardada',
    saveImage: 'Guardar tarjeta como imagen',
    savedImageError: 'No pudimos guardar la tarjeta. Inténtalo de nuevo.',
    backToTree: 'Volver al árbol',
  },
  recover: {
    eyebrow: 'Recuperar código',
    title: 'Tu código de acceso',
    subtitle: 'Los árboles creados o abiertos en este navegador. Abre uno con su código o empieza de nuevo.',
    checking: 'Buscando en este navegador',
    found: (n) => (n === 1 ? 'Encontramos 1 árbol en este navegador.' : `Encontramos ${n} árboles en este navegador.`),
    treeOf: (name) => `El árbol de ${name}`,
    made: (date) => `Creado el ${date}`,
    gifts: (n) => (n === 1 ? '1 regalo' : `${n} regalos`),
    openTree: 'Ir a mi árbol',
    copyCode: 'Copiar código de acceso',
    copyLink: 'Copiar link del árbol',
    noSetsTitle: 'No hay árboles en este navegador',
    noSetsBody: 'Si creaste tu árbol en otro teléfono o en otra app, abre esa app y usa allí tu link. Nunca enviamos códigos de acceso por mensaje, por seguridad.',
    elseWhere: 'Dónde más buscar',
    elseWhereBody: 'Mira tus fotos por si guardaste una captura de tu código, o busca en tus mensajes el link del árbol que compartiste.',
    lookupTitle: 'Abre un árbol con su código',
    lookupBody: 'Pega el link del árbol o escribe el código del árbol y el código de acceso si es tuyo. Si es tuyo, lo guardaremos en este navegador.',
    lostTitle: '¿Qué es cada código?',
    lostBody: 'El código de árbol de 6 caracteres es público y va al final de tu link. El código de acceso de 8 caracteres es secreto y demuestra que el árbol es tuyo.',
    backHome: 'Volver al inicio',
    makeNew: 'Crear un árbol nuevo',
    remove: 'Olvidar',
    removed: 'Quitado de este navegador',
  },
  helpExtra: {
    aboutTitle: 'BeeWishes, versión renovada',
    aboutLine: 'Una pequeña bola de nieve para tus amistades. Hecha con cariño, sin cuenta y sin anuncios.',
  },
  captcha: {
    loading: 'Cargando verificación…',
    verified: 'Verificado',
    expired: 'La verificación caducó. Complétala de nuevo.',
    error: 'No se pudo cargar la verificación. Revisa tu conexión o desactiva tu bloqueador y prueba otra vez.',
    failed: 'No pudimos verificar que eres una persona. Completa la comprobación de nuevo.',
    required: 'Primero completa la verificación humana.',
    unavailable: 'La verificación no está disponible en este momento. Inténtalo en un momento.',
  },
  loader: {
    label: 'Iluminando el árbol',
  },
  messages: {
    treeLength: (n: number) => `El código del árbol tiene 6 letras y números, y escribiste ${n}. Revisa que esté completo.`,
    keyLength: (n: number) => `El código de acceso tiene 8 letras y números (como ABCD-EFGH), y escribiste ${n}. Revisa que esté completo.`,
    notFound: (id: string) => `No hay ningún árbol con el código ${id}. Revísalo letra por letra o pega el link que compartiste.`,
    wrongKey: 'Ese código de acceso no es de este árbol. Revisa que los dos códigos sean del mismo árbol.',
  },
  scene: {
    title: 'Escena',
    light: 'Luz principal',
    lightOpts: { bright: 'Brillante', soft: 'Suave', golden: 'Hora dorada', dusk: 'Atardecer', night: 'Noche' },
    wall: 'Pared',
    wallOpts: { crema: 'Crema', salvia: 'Salvia', arcilla: 'Arcilla' },
    garland: 'Guirnalda',
    garlandOpts: { ninguna: 'Ninguna', perlas: 'Perlas', madera: 'Madera' },
    snow: 'Nieve cayendo',
    blink: 'Luces intermitentes',
    spin: 'Girar el árbol',
    spinSpeed: 'Velocidad de giro',
  },
  pattern: {
    shared: 'Este estilo viene de un enlace. Hazlo tuyo o cambia lo que quieras.',
    shareTitle: 'Comparte este estilo',
    shareHint: 'Envía el árbol entero a alguien: podrá hacerlo suyo.',
    shareHintNamed: (name: string) => `Llega como un pequeño regalo de ${name}.`,
    copy: 'Copiar enlace',
    copied: 'Enlace copiado',
    copyToast: 'Enlace del estilo copiado. Envíaselo a alguien que aprecies.',
    sentEyebrow: 'Un estilo compartido contigo',
    sentLines: (name: string) => [`${name} vistió este`, 'árbol para ti.'],
    generalLines: ['Un arbolito', 'hecho para ti.'],
    sentLede: 'Cada color, luz y adorno se eligió con cariño. Déjalo tal cual o hazlo tuyo.',
    makeMine: 'Hacerlo mío',
    blank: 'Empezar en blanco',
    styleLabel: 'El estilo:',
  },
  treeType: {
    label: 'Árbol',
    opts: { clasico: 'Clásico', grande: 'Grande', esbelto: 'Esbelto', gordo: 'Gordo' },
  },
  pet: {
    label: 'Mascota',
    opts: { ninguna: 'Ninguna', gato: 'Gato', perro: 'Perro', conejo: 'Conejo', zorro: 'Zorro' },
  },
  topperSize: {
    label: 'Tamaño del adorno',
    opts: { small: 'Pequeño', medium: 'Mediano', large: 'Grande' },
  },
  lightAnim: {
    label: 'Animación de luces',
    opts: { steady: 'Fijas', twinkle: 'Centelleo', blink: 'Intermitente', chase: 'Onda' },
  },
  music: {
    label: 'Música de fondo',
    choose: 'Elegir canciones',
    change: 'Cambiar canciones',
    none: 'Sin música',
    pickerTitle: 'Música para tu árbol',
    pickerHint: 'Elige hasta 3 canciones. Suenan en bucle mientras tus amigos visitan tu árbol.',
    limit: 'Hasta 3 canciones',
    selected: (n: number, max: number) => `${n} de ${max} seleccionadas`,
    count: (n: number) => (n === 1 ? '1 canción' : `${n} canciones`),
    nowPlaying: 'Sonando ahora',
    play: 'Reproducir música',
    pause: 'Pausar música',
    preview: 'Escuchar',
    next: 'Siguiente canción',
    done: 'Listo',
    empty: 'Todavía no hay canciones.',
    loadFailed: 'No se pudieron cargar las canciones.',
    retry: 'Intentar de nuevo',
    searchLabel: 'Buscar canciones',
    searchPlaceholder: 'Buscar por título',
    clearSearch: 'Borrar búsqueda',
    noResults: 'No hay canciones que coincidan con tu búsqueda.',
    results: (n: number) => (n === 1 ? '1 canción' : `${n} canciones`),
  },
};

const extraPt: Extra = {
  common: {
    close: 'Fechar',
    cancel: 'Cancelar',
    back: 'Voltar',
    copy: 'Copiar',
    copied: 'Copiado',
    done: 'Pronto',
    loading: 'Carregando',
    save: 'Salvar',
    tryAgain: 'Tentar de novo',
  },
  topbar: { help: 'Ajuda', soundOn: 'Ativar som', soundOff: 'Silenciar', volume: 'Volume', language: 'Idioma', home: 'BeeWishes, início' },
  home: {
    eyebrow: 'Uma árvore que seus amigos enchem',
    h1a: 'Seus amigos',
    h1b: 'enchem a árvore.',
    lede: "Eles deixam presentes e cartas aqui. No dia 25 de dezembro, você abre um por um.",
    facts: [
      { value: '6', label: 'letras tem o código da árvore' },
      { value: '8', label: 'caracteres tem o código de acesso' },
      { value: '25', label: 'dezembro, quando os presentes abrem' },
    ],
    make: 'Criar uma árvore',
    makeAnother: 'Criar outra árvore',
    creating: 'Criando',
    seeMine: 'Ver minha árvore',
    seeTreeNamed: (name: string) => `Ver a árvore de ${name}`,
    mineGifts: (n) => (n === 1 ? '1 presente' : `${n} presentes`),
    anotherTree: (name) => `A árvore de ${name}`,
    haveTree: 'Já tem uma árvore?',
    enterCode: 'Abra com seu código',
    howItWorks: 'Como funciona o BeeWishes',
    fine: 'Grátis e sem conta',
    support: 'Curtindo o BeeWishes?',
    supportCta: 'Apoie com uma doação',
    supportHref: 'https://ko-fi.com/B1U228EJ3B',
    madeBy: 'Feito com carinho por BlackCAT',
    wakeTitle: 'Toque na árvore para acordá-la',
    wakeHint: 'Luzes, neve e uma canção',
  },
  create: {
    eyebrow: 'Crie a sua',
    title: 'Crie sua árvore',
    subtitle: 'Escolha como ela é. Cada mudança aparece na hora na árvore.',
    nameLabel: 'Seu nome',
    namePlaceholder: 'Luiza',
    needName: 'Digite seu nome para colocá-lo na árvore.',
    namePopupTitle: 'Adicione seu nome',
    failed: 'Não conseguimos criar sua árvore. Confira sua conexão e tente de novo.',
    submit: 'Criar minha árvore',
    creating: 'Criando sua árvore',
    fine: 'Grátis e sem conta. Você pode mudar o visual quando quiser.',
    previewHint: 'Prévia ao vivo',
  },
  giftSheet: {
    title: (name) => `Um presente para ${name}`,
    subtitle: 'Escolha a caixa e escreva o que quer dizer.',
    boxStep: 'A caixa',
    messageStep: 'A mensagem',
    step: (n) => `Passo ${n} de 2`,
    shape: 'Forma',
    material: 'Material',
    color: 'Cor',
    ribbon: 'Laço',
    next: 'Escrever a mensagem',
    back: 'Trocar a caixa',
    from: 'Seu nome',
    fromPlaceholder: 'Para saber de quem é',
    sign: 'Assinar com meu nome',
    message: 'Sua mensagem',
    messagePlaceholder: (name) => `O que você quiser dizer para ${name}`,
    messageHint: (name) => `Só ${name} vai ler, em 25 de dezembro.`,
    leave: 'Deixar embaixo da árvore',
    leaving: 'Deixando seu presente',
    needName: 'Assine seu presente com seu nome.',
    needMessage: (name) => `Escreva uma mensagem: é o que ${name} abre no dia 25.`,
    offline: "Você está offline. Sua mensagem continua aqui. Tente de novo quando voltar.",
    failed: 'Não conseguimos deixar seu presente. Tente de novo.',
    full: 'Esta árvore não tem mais espaço para presentes.',
    sentTitle: 'Seu presente está embaixo da árvore',
    sentBody: (name) => `${name} vai abrir em 25 de dezembro.`,
    leaveAnother: 'Deixar outro presente',
    backToTree: 'Voltar para a árvore',
    preview: 'Prévia ao vivo',
    signHidden: 'Entregue sem seu nome',
    moderationNote: 'As mensagens são verificadas para detectar conteúdo prejudicial.',
  },
  tree: {
    title: (name) => `A árvore de ${name}`,
    badgeOwner: 'Sua árvore',
    badgeGuest: 'Visitando',
    opensIn: 'Os presentes abrem em',
    opensNow: 'Os presentes já podem ser abertos.',
    opensOn: (date) => `25 de dezembro, ${date}`,
    leaveGift: (name) => `Deixar um presente para ${name}`,
    share: 'Compartilhar minha árvore',
    shareShort: 'Compartilhar',
    customize: 'Personalizar árvore',
    myCode: 'Meu código de acesso',
    myLetters: (n) => (n === 1 ? 'Minha carta (1)' : `Minhas cartas (${n})`),
    giftsCount: (n) => (n === 1 ? '1 presente' : `${n} presentes`),
    openedCount: (o, n) => `${o} de ${n} abertos`,
    giftsUnder: 'Presentes embaixo da árvore',
    firstGift: 'Seja o primeiro a deixar algo.',
    firstGiftGuest: 'A árvore espera o primeiro presente.',
    shareFirst: (name) => `Compartilhe o link de ${name} para encherem a árvore.`,
    canOpen: 'Você já pode abri-los.',
    openedAll: 'Você abriu todos os presentes.',
    openNext: 'Abrir o próximo',
    lockedGift: 'Abre em 25 de dezembro',
    guestGift: 'Um presente embrulhado',
    giftFrom: (name) => `De ${name}`,
    anonymous: 'Um amigo',
    madeOn: (date) => `Criada em ${date}`,
    newBanner: 'Sua árvore está pronta. Compartilhe o link para receber presentes.',
    giftLanded: (name) => `Seu presente está embaixo da árvore de ${name}. Vai abrir no dia 25.`,
    deleteMine: 'Apagar meu presente',
    deleteTitle: 'Apague seu presente',
    deleteBody: (name) => `Se escolheu a árvore errada, pode desfazer. ${name} não verá mais. Você pode fazer isso até 24 horas depois de deixar.`,
    deleting: 'Apagando…',
    delete: 'Apagar',
    deleted: 'Você apagou seu presente.',
    notYourGift: 'Esse presente não foi deixado deste celular.',
    undoExpired: 'Não dá mais para apagar: passaram 24 horas.',
    shareText: 'Deixe um presente na minha árvore, vou abrir no dia 25.',
    linkCopied: 'Link copiado. Cole onde quiser.',
    noGiftsShare: 'Compartilhe seu link. O primeiro presente é o mais doce.',
    likeWhatYouSee: 'Crie sua própria árvore',
    countdownDays: (d, h) => `${d}d ${h}h`,
    countdownHours: (h, m) => `${h}h ${m}m`,
    countdownMinutes: (m) => `${m}m`,
    opensTomorrow: 'Abre amanhã',
    waitNote: 'Quem deixou cada presente só aparece quando abrir.',
  },
  letter: {
    from: (name) => `De ${name}`,
    left: (date) => `Deixado em ${date}`,
    season: (year) => `Natal ${year}`,
    progress: (i, n) => `${i} de ${n}`,
    next: 'Próximo presente',
    back: 'Voltar para a árvore',
    withName: 'Mostrar quem enviou',
    anonymous: 'Alguém que te quer bem',
    saved: 'Imagem salva.',
    file: 'beewishes-presente.jpg',
    share: 'Compartilhar',
    lockedTitle: 'Este presente abre no dia 25',
    lockedBody: (date) => `Volte em ${date}, quando a árvore acordar.`,
    noMessage: 'Sem mensagem.',
    openedLabel: 'Aberto',
  },
  letters: {
    title: 'Minhas cartas',
    subtitle: (n) => (n === 1 ? 'A carta que você abriu. Toque para ler de novo.' : `As ${n} cartas que você abriu. Toque em uma para reler.`),
    search: 'Buscar por nome',
    none: 'Nenhuma carta de alguém com esse nome.',
    empty: 'Ainda não há cartas. Abra um presente no dia 25 e ele vai morar aqui.',
    anonymous: 'Sem nome',
  },
  share: {
    title: 'Compartilhe sua árvore',
    hint: 'Qualquer pessoa com este link pode deixar um presente. Só você abre.',
    copyLink: 'Copiar link',
    copied: 'Copiado',
    send: 'Compartilhar',
    storyTitle: 'Para seu status ou story',
    storyHint: 'Um cartão vertical com sua árvore, a data e um QR code personalizado do seu link.',
    qrTitle: 'Escaneie para deixar um presente',
    qrHint: 'Um cartão QR personalizado com a sua árvore, bom para imprimir, etiquetas ou escanear de outro celular.',
    qrAlt: 'Código QR personalizado da sua árvore',
    saveQr: 'Salvar cartão QR',
    qrSaved: 'Cartão QR salvo.',
    qrKicker: 'Escaneie para deixar um presente',
    qrFootnote: 'Aponte a câmera para o código.',
    download: 'Salvar imagem para story',
    generating: 'Criando a imagem',
    downloaded: 'Imagem salva. Seu link também foi copiado. Cole ao publicar.',
    failed: 'Não conseguimos criar a imagem. Tente de novo.',
    previewAlt: 'Prévia do cartão',
    copyText: 'Copiar legenda',
    textCopied: 'Legenda copiada',
  },
  code: {
    title: 'Seu código de acesso',
    private: 'Privado',
    publicLabel: 'Código público da árvore',
    secretLabel: 'Código secreto de acesso',
    linkLabel: 'Link da sua árvore',
    publicHint: 'É o final do seu link. Compartilhe para receber presentes.',
    secretHint: 'Guarde só para você. Com ele você abre seus presentes de qualquer celular no dia 25.',
    warning: 'Não publique este código nem envie para ninguém.',
    copyAccess: 'Copiar código de acesso',
    copyLink: 'Copiar link',
    accessCopied: 'Código copiado',
    linkCopied: 'Link copiado',
    savedImage: 'Cartão salvo',
    saveImage: 'Salvar cartão como imagem',
    savedImageError: 'Não conseguimos salvar o cartão. Tente de novo.',
    backToTree: 'Voltar para a árvore',
  },
  recover: {
    eyebrow: 'Recuperar código',
    title: 'Seu código de acesso',
    subtitle: 'As árvores criadas ou abertas neste navegador. Abra uma com o código ou comece de novo.',
    checking: 'Procurando neste navegador',
    found: (n) => (n === 1 ? 'Encontramos 1 árvore neste navegador.' : `Encontramos ${n} árvores neste navegador.`),
    treeOf: (name) => `A árvore de ${name}`,
    made: (date) => `Criada em ${date}`,
    gifts: (n) => (n === 1 ? '1 presente' : `${n} presentes`),
    openTree: 'Ir para minha árvore',
    copyCode: 'Copiar código de acesso',
    copyLink: 'Copiar link da árvore',
    noSetsTitle: 'Nenhuma árvore neste navegador',
    noSetsBody: 'Se você criou sua árvore em outro celular ou app, abra aquele app e use o link da árvore lá. Nunca enviamos códigos de acesso por mensagem, por segurança.',
    elseWhere: 'Onde mais procurar',
    elseWhereBody: 'Veja nas suas fotos se salvou uma captura do código, ou procure nas mensagens o link da árvore que compartilhou.',
    lookupTitle: 'Abrir uma árvore com o código',
    lookupBody: 'Cole o link da árvore ou digite o código dela e o código de acesso, se for sua. Se for sua, vamos salvá-la neste navegador.',
    lostTitle: 'O que é cada código?',
    lostBody: 'O código de árvore de 6 caracteres é público e fica no final do link. O código de acesso de 8 caracteres é secreto e prova que a árvore é sua.',
    backHome: 'Voltar ao início',
    makeNew: 'Criar uma nova árvore',
    remove: 'Esquecer',
    removed: 'Removido deste navegador',
  },
  helpExtra: {
    aboutTitle: 'BeeWishes, renovado',
    aboutLine: 'Uma pequena bola de neve para suas amizades. Feita com cuidado, sem conta e sem anúncios.',
  },
  captcha: {
    loading: 'Carregando verificação…',
    verified: 'Verificado',
    expired: 'A verificação expirou. Conclua-a novamente.',
    error: 'Não foi possível carregar a verificação. Verifique sua conexão ou desative o bloqueador e tente de novo.',
    failed: 'Não conseguimos verificar que você é humano. Conclua a verificação novamente.',
    required: 'Conclua primeiro a verificação humana.',
    unavailable: 'A verificação está indisponível no momento. Tente de novo em instantes.',
  },
  loader: {
    label: 'Iluminando a árvore',
  },
  messages: {
    treeLength: (n: number) => `O código da árvore tem 6 letras e números, e você digitou ${n}. Confira se está completo.`,
    keyLength: (n: number) => `O código de acesso tem 8 letras e números (como ABCD-EFGH), e você digitou ${n}. Confira se está completo.`,
    notFound: (id: string) => `Não existe árvore com o código ${id}. Confira letra por letra ou cole o link que você compartilhou.`,
    wrongKey: 'Esse código de acesso não é desta árvore. Confira se os dois códigos são da mesma árvore.',
  },
  scene: {
    title: 'Cena',
    light: 'Luz principal',
    lightOpts: { bright: 'Clara', soft: 'Suave', golden: 'Hora dourada', dusk: 'Crepúsculo', night: 'Noite' },
    wall: 'Parede',
    wallOpts: { crema: 'Creme', salvia: 'Sálvia', arcilla: 'Argila' },
    garland: 'Guirlanda',
    garlandOpts: { ninguna: 'Nenhuma', perlas: 'Pérolas', madera: 'Madeira' },
    snow: 'Neve caindo',
    blink: 'Luzes piscando',
    spin: 'Girar a árvore',
    spinSpeed: 'Velocidade de rotação',
  },
  pattern: {
    shared: 'Este visual veio de um link. Deixe do seu jeito ou mude o que quiser.',
    shareTitle: 'Compartilhe este visual',
    shareHint: 'Envie a árvore inteira para alguém, ela fica livre para deixar do jeito dela.',
    shareHintNamed: (name: string) => `Ela chega como um presentinho de ${name}.`,
    copy: 'Copiar link',
    copied: 'Link copiado',
    copyToast: 'Link do visual copiado. Envie para alguém especial.',
    sentEyebrow: 'Um visual compartilhado com você',
    sentLines: (name: string) => [`${name} montou esta`, 'árvore para você.'],
    generalLines: ['Uma arvorezinha', 'feita para você.'],
    sentLede: 'Cada cor, luz e enfeite foi escolhido com carinho. Deixe assim ou faça do seu jeito.',
    makeMine: 'Quero para mim',
    blank: 'Começar em branco',
    styleLabel: 'O visual:',
  },
  treeType: {
    label: 'Árvore',
    opts: { clasico: 'Clássico', grande: 'Grande', esbelto: 'Esbelto', gordo: 'Gordo' },
  },
  pet: {
    label: 'Mascote',
    opts: { ninguna: 'Nenhum', gato: 'Gato', perro: 'Cão', conejo: 'Coelho', zorro: 'Raposa' },
  },
  topperSize: {
    label: 'Tamanho do enfeite',
    opts: { small: 'Pequeno', medium: 'Médio', large: 'Grande' },
  },
  lightAnim: {
    label: 'Animação das luzes',
    opts: { steady: 'Fixa', twinkle: 'Cintilar', blink: 'Piscar', chase: 'Onda' },
  },
  music: {
    label: 'Música de fundo',
    choose: 'Escolher músicas',
    change: 'Trocar músicas',
    none: 'Sem música',
    pickerTitle: 'Música para sua árvore',
    pickerHint: 'Escolha até 3 músicas. Elas tocam em repetição enquanto seus amigos visitam sua árvore.',
    limit: 'Até 3 músicas',
    selected: (n: number, max: number) => `${n} de ${max} selecionadas`,
    count: (n: number) => (n === 1 ? '1 música' : `${n} músicas`),
    nowPlaying: 'Tocando agora',
    play: 'Tocar música',
    pause: 'Pausar música',
    preview: 'Ouvir',
    next: 'Próxima música',
    done: 'Pronto',
    empty: 'Nenhuma música foi adicionada ainda.',
    loadFailed: 'Não foi possível carregar as músicas.',
    retry: 'Tentar de novo',
    searchLabel: 'Buscar músicas',
    searchPlaceholder: 'Buscar pelo título',
    clearSearch: 'Limpar busca',
    noResults: 'Nenhuma música corresponde à sua busca.',
    results: (n: number) => (n === 1 ? '1 música' : `${n} músicas`),
  },
};

const extraAll: Record<'en' | 'es' | 'pt', Extra> = { en: extraEn, es: extraEs, pt: extraPt };

/** Locales whose UI copy is code-split and loaded on switch. */
const EXTRA_LOADERS: Partial<Record<Locale, () => Promise<{ default: Extra }>>> = {
  fr: () => import('./extraFr'),
  de: () => import('./extraDe'),
  it: () => import('./extraIt'),
  ja: () => import('./extraJa'),
  zh: () => import('./extraZh'),
  ko: () => import('./extraKo'),
  hi: () => import('./extraHi'),
  ru: () => import('./extraRu'),
  tr: () => import('./extraTr'),
  vi: () => import('./extraVi'),
  id: () => import('./extraId'),
};

const INTL_LOCALE: Record<Locale, string> = {
  en: 'en-US',
  es: 'es-ES',
  pt: 'pt-BR',
  fr: 'fr-FR',
  de: 'de-DE',
  it: 'it-IT',
  ja: 'ja-JP',
  zh: 'zh-CN',
  ko: 'ko-KR',
  hi: 'hi-IN',
  ru: 'ru-RU',
  tr: 'tr-TR',
  vi: 'vi-VN',
  id: 'id-ID',
};

export type Copy = Extra & Record<string, any>;

export function formatDate(iso: string, locale: Locale, withYear = true): string {
  const intl = INTL_LOCALE[locale] || 'en-US';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return d.toLocaleDateString(intl, {
      day: 'numeric',
      month: 'long',
      ...(withYear ? { year: 'numeric' } : {}),
    });
  } catch {
    return d.toLocaleDateString();
  }
}

export function formatShortDate(iso: string, locale: Locale): string {
  const intl = INTL_LOCALE[locale] || 'en-US';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return d.toLocaleDateString(intl, { day: 'numeric', month: 'short' });
  } catch {
    return d.toLocaleDateString();
  }
}

interface I18nValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Copy;
  /** Original statically typed locale bundle (useful for option labels and help). */
  raw: any;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => initialLocale());
  const [rawLocale, setRawLocale] = useState<any>(enJson);
  const [lazyExtra, setLazyExtra] = useState<{ locale: Locale; extra: Extra } | null>(null);

  const extra =
    (extraAll as Partial<Record<Locale, Extra>>)[locale] ??
    (lazyExtra?.locale === locale ? lazyExtra.extra : extraEn);

  useEffect(() => {
    const loader = EXTRA_LOADERS[locale];
    if (!loader) return;
    let alive = true;
    void loader().then((mod) => {
      if (alive) setLazyExtra({ locale, extra: mod.default });
    });
    return () => {
      alive = false;
    };
  }, [locale]);

  // Localized URLs (/es, /pt, /es/codigo, /es/como-funciona…) are the source of
  // truth when present; tree pages and unknown paths keep the stored locale.
  useEffect(() => {
    const sync = () => {
      const fromPath = localeFromPath(window.location.pathname);
      if (fromPath) setLocaleState(fromPath);
    };
    window.addEventListener('beewishes:location', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('beewishes:location', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);

  useEffect(() => {
    try {
      document.documentElement.lang = HTML_LANG[locale] || locale;
    } catch {
      /* ignore */
    }
  }, [locale]);

  useEffect(() => {
    if (locale === 'en') {
      setRawLocale(enJson);
      return;
    }
    let alive = true;
    void loadRawLocale(locale).then((raw) => {
      if (alive) setRawLocale(raw);
    });
    return () => {
      alive = false;
    };
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    storeLocale(next);
    try {
      document.documentElement.lang = HTML_LANG[next] || next;
    } catch {
      /* ignore */
    }
    if (typeof window === 'undefined') return;
    // Switching language on a localized content page moves to that locale's URL,
    // so the address bar, the content and the hreflang annotations stay aligned.
    const route = parseRoute(window.location.pathname);
    if (route.type === 'home' || route.type === 'code' || route.type === 'guide') {
      const target = localizedPath(next, route.type);
      const current =
        window.location.pathname.length > 1
          ? window.location.pathname.replace(/\/+$/, '')
          : window.location.pathname;
      if (target !== current) {
        window.history.pushState(null, '', `${target}${window.location.search}${window.location.hash}`);
        window.dispatchEvent(new Event('beewishes:location'));
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    }
  }, []);

  const value = useMemo<I18nValue>(() => {
    const base = enJson;
    const raw = locale === 'en' ? enJson : rawLocale ?? enJson;
    // Merge original static strings with our extra copy. Extras win on conflicts.
    // Deep-merge plain objects so partial locale files fall back to English per key.
    const merge = (source: any, override: any): any => {
      if (Array.isArray(override) || typeof override === 'function' || override === null || typeof override !== 'object') {
        return override === undefined ? source : override;
      }
      if (!source || typeof source !== 'object' || Array.isArray(source)) return override;
      const out: Record<string, any> = { ...source };
      for (const key of Object.keys(override)) out[key] = merge(source[key], override[key]);
      return out;
    };
    const merged: Record<string, any> = merge(base, raw);
    for (const key of Object.keys(extra) as (keyof Extra)[]) {
      merged[key] = merge(merged[key], extra[key]);
    }
    return { locale, setLocale, t: merged as Copy, raw };
  }, [locale, rawLocale, extra, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}

export function useT(): Copy {
  return useI18n().t;
}

export function useLocale(): Locale {
  return useI18n().locale;
}
