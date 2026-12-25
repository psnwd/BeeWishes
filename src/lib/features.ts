import type { Occasion } from '../types';
import { FEATURE_LOCALES } from './featuresExtra';

export const OCCASIONS: Occasion[] = ['navidad', 'cumple', 'anonuevo', 'aniversario', 'porque'];

/** Unlock date for each occasion preset: Christmas keeps the classic December 25 rule. */
export function unlockAtForOccasion(occasion: Occasion, now = new Date()): string {
  if (occasion === 'navidad') {
    const d = new Date(now.getFullYear(), 11, 25, 0, 0, 0, 0);
    if (now.getTime() - d.getTime() > 24 * 60 * 60 * 1000) d.setFullYear(d.getFullYear() + 1);
    return d.toISOString();
  }
  if (occasion === 'anonuevo') {
    return new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0).toISOString();
  }
  const days = occasion === 'aniversario' ? 7 : 1;
  return new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
}

export interface FeatureDict {
  occasions: {
    label: string;
    hint: string;
    opts: Record<Occasion, { label: string; blurb: string }>;
    opensLabel: (date: string) => string;
    openNow: string;
  };
  story: {
    openAll: (n: number) => string;
    finaleTitle: string;
    finaleLede: (n: number) => string;
    finaleNames: string;
    finish: string;
    back: string;
  };
  thanks: {
    title: string;
    placeholder: string;
    send: string;
    sending: string;
    sent: string;
    download: string;
    noteTitle: string;
    noteFrom: (name: string) => string;
    error: string;
  };
  letterType: { label: string; serif: string; type: string; hand: string };
  share: {
    poster: string;
    calendar: string;
    icsTitle: (name: string) => string;
    icsDesc: string;
  };
}

const en: FeatureDict = {
  occasions: {
    label: 'Occasion',
    hint: 'Sets when the tree opens.',
    opts: {
      navidad: { label: 'Christmas', blurb: 'Opens December 25' },
      cumple: { label: 'Birthday', blurb: 'Opens tomorrow' },
      anonuevo: { label: 'New Year', blurb: 'Opens January 1' },
      aniversario: { label: 'Anniversary', blurb: 'Opens in one week' },
      porque: { label: 'Just because', blurb: 'Opens tomorrow' },
    },
    opensLabel: (date) => `Opens ${date}`,
    openNow: 'Open now',
  },
  story: {
    openAll: (n) => `Unwrap all ${n} gifts`,
    finaleTitle: 'You opened every gift.',
    finaleLede: (n) => `${n} ${n === 1 ? 'person' : 'people'} left something on your tree this year.`,
    finaleNames: 'From',
    finish: 'Finish',
    back: 'Back to the tree',
  },
  thanks: {
    title: 'Say thank you',
    placeholder: 'Write a short thank-you note…',
    send: 'Send thanks',
    sending: 'Sending…',
    sent: 'Thank-you note saved',
    download: 'Download card',
    noteTitle: 'A thank-you note',
    noteFrom: (name) => `${name} says thank you:`,
    error: 'Could not save your note. Try again.',
  },
  letterType: { label: 'Letter type', serif: 'Serif', type: 'Typewriter', hand: 'Handwriting' },
  share: {
    poster: 'Save poster',
    calendar: 'Add to calendar',
    icsTitle: (name) => `BeeWishes: ${name}'s tree opens`,
    icsDesc: 'Open the tree and read the letters.',
  },
};

const es: FeatureDict = {
  occasions: {
    label: 'Ocasión',
    hint: 'Decide cuándo se abre el árbol.',
    opts: {
      navidad: { label: 'Navidad', blurb: 'Se abre el 25 de diciembre' },
      cumple: { label: 'Cumpleaños', blurb: 'Se abre mañana' },
      anonuevo: { label: 'Año nuevo', blurb: 'Se abre el 1 de enero' },
      aniversario: { label: 'Aniversario', blurb: 'Se abre en una semana' },
      porque: { label: 'Porque sí', blurb: 'Se abre mañana' },
    },
    opensLabel: (date) => `Se abre el ${date}`,
    openNow: 'Ya se puede abrir',
  },
  story: {
    openAll: (n) => `Abrir los ${n} regalos`,
    finaleTitle: 'Abriste todos los regalos.',
    finaleLede: (n) => `${n} ${n === 1 ? 'persona dejó' : 'personas dejaron'} algo en tu árbol este año.`,
    finaleNames: 'De parte de',
    finish: 'Terminar',
    back: 'Volver al árbol',
  },
  thanks: {
    title: 'Dar las gracias',
    placeholder: 'Escribe una nota de agradecimiento…',
    send: 'Enviar gracias',
    sending: 'Enviando…',
    sent: 'Nota de agradecimiento guardada',
    download: 'Descargar tarjeta',
    noteTitle: 'Una nota de agradecimiento',
    noteFrom: (name) => `${name} te da las gracias:`,
    error: 'No se pudo guardar la nota. Inténtalo de nuevo.',
  },
  letterType: { label: 'Tipo de carta', serif: 'Serif', type: 'Máquina', hand: 'Mano' },
  share: {
    poster: 'Guardar póster',
    calendar: 'Añadir al calendario',
    icsTitle: (name) => `BeeWishes: se abre el árbol de ${name}`,
    icsDesc: 'Abre el árbol y lee las cartas.',
  },
};

const pt: FeatureDict = {
  occasions: {
    label: 'Ocasião',
    hint: 'Define quando a árvore abre.',
    opts: {
      navidad: { label: 'Natal', blurb: 'Abre em 25 de dezembro' },
      cumple: { label: 'Aniversário', blurb: 'Abre amanhã' },
      anonuevo: { label: 'Ano novo', blurb: 'Abre em 1 de janeiro' },
      aniversario: { label: 'Bodas', blurb: 'Abre em uma semana' },
      porque: { label: 'Sem motivo', blurb: 'Abre amanhã' },
    },
    opensLabel: (date) => `Abre em ${date}`,
    openNow: 'Já pode abrir',
  },
  story: {
    openAll: (n) => `Abrir os ${n} presentes`,
    finaleTitle: 'Você abriu todos os presentes.',
    finaleLede: (n) => `${n} ${n === 1 ? 'pessoa deixou' : 'pessoas deixaram'} algo na sua árvore este ano.`,
    finaleNames: 'De',
    finish: 'Concluir',
    back: 'Voltar à árvore',
  },
  thanks: {
    title: 'Agradecer',
    placeholder: 'Escreva um recado de agradecimento…',
    send: 'Enviar agradecimento',
    sending: 'Enviando…',
    sent: 'Recado salvo',
    download: 'Baixar cartão',
    noteTitle: 'Um recado de agradecimento',
    noteFrom: (name) => `${name} agradece:`,
    error: 'Não foi possível salvar. Tente de novo.',
  },
  letterType: { label: 'Tipo de carta', serif: 'Serifada', type: 'Máquina', hand: 'Manuscrita' },
  share: {
    poster: 'Salvar pôster',
    calendar: 'Adicionar ao calendário',
    icsTitle: (name) => `BeeWishes: a árvore de ${name} abre`,
    icsDesc: 'Abra a árvore e leia as cartas.',
  },
};

const fr: FeatureDict = {
  occasions: {
    label: 'Occasion',
    hint: 'Définit quand le sapin s’ouvre.',
    opts: {
      navidad: { label: 'Noël', blurb: 'Ouvre le 25 décembre' },
      cumple: { label: 'Anniversaire', blurb: 'Ouvre demain' },
      anonuevo: { label: 'Nouvel an', blurb: 'Ouvre le 1er janvier' },
      aniversario: { label: 'Anniversaire de couple', blurb: 'Ouvre dans une semaine' },
      porque: { label: 'Juste comme ça', blurb: 'Ouvre demain' },
    },
    opensLabel: (date) => `Ouvre le ${date}`,
    openNow: 'Ouvre maintenant',
  },
  story: {
    openAll: (n) => `Ouvrir les ${n} cadeaux`,
    finaleTitle: 'Tu as ouvert tous les cadeaux.',
    finaleLede: (n) => `${n} ${n === 1 ? 'personne a laissé' : 'personnes ont laissé'} quelque chose sur ton sapin cette année.`,
    finaleNames: 'De la part de',
    finish: 'Terminer',
    back: 'Retour au sapin',
  },
  thanks: {
    title: 'Dire merci',
    placeholder: 'Écris un petit mot de remerciement…',
    send: 'Envoyer un remerciement',
    sending: 'Envoi…',
    sent: 'Mot de remerciement enregistré',
    download: 'Télécharger la carte',
    noteTitle: 'Un mot de remerciement',
    noteFrom: (name) => `${name} te remercie :`,
    error: 'Impossible d’enregistrer ton mot. Réessaie.',
  },
  letterType: { label: 'Type de lettre', serif: 'Serif', type: 'Machine à écrire', hand: 'Manuscrite' },
  share: {
    poster: 'Enregistrer l’affiche',
    calendar: 'Ajouter au calendrier',
    icsTitle: (name) => `BeeWishes : le sapin de ${name} s’ouvre`,
    icsDesc: 'Ouvre le sapin et lis les lettres.',
  },
};

const de: FeatureDict = {
  occasions: {
    label: 'Anlass',
    hint: 'Legt fest, wann der Baum geöffnet wird.',
    opts: {
      navidad: { label: 'Weihnachten', blurb: 'Öffnet am 25. Dezember' },
      cumple: { label: 'Geburtstag', blurb: 'Öffnet morgen' },
      anonuevo: { label: 'Neujahr', blurb: 'Öffnet am 1. Januar' },
      aniversario: { label: 'Jahrestag', blurb: 'Öffnet in einer Woche' },
      porque: { label: 'Einfach so', blurb: 'Öffnet morgen' },
    },
    opensLabel: (date) => `Öffnet am ${date}`,
    openNow: 'Jetzt geöffnet',
  },
  story: {
    openAll: (n) => `Alle ${n} Geschenke öffnen`,
    finaleTitle: 'Du hast jedes Geschenk geöffnet.',
    finaleLede: (n) => `${n} ${n === 1 ? 'Person hat' : 'Personen haben'} dieses Jahr etwas an deinen Baum gelegt.`,
    finaleNames: 'Von',
    finish: 'Fertig',
    back: 'Zurück zum Baum',
  },
  thanks: {
    title: 'Danke sagen',
    placeholder: 'Schreib eine kurze Dankesnachricht…',
    send: 'Danke senden',
    sending: 'Wird gesendet…',
    sent: 'Dankesnachricht gespeichert',
    download: 'Karte herunterladen',
    noteTitle: 'Eine Dankesnachricht',
    noteFrom: (name) => `${name} sagt danke:`,
    error: 'Deine Nachricht konnte nicht gespeichert werden. Versuche es erneut.',
  },
  letterType: { label: 'Briefstil', serif: 'Serifen', type: 'Schreibmaschine', hand: 'Handschrift' },
  share: {
    poster: 'Poster speichern',
    calendar: 'Zum Kalender hinzufügen',
    icsTitle: (name) => `BeeWishes: ${name}s Baum öffnet`,
    icsDesc: 'Öffne den Baum und lies die Briefe.',
  },
};

const DICTS: Record<string, FeatureDict> = { en, es, pt, fr, de, ...FEATURE_LOCALES };

export function getFeatureCopy(locale: string): FeatureDict {
  return DICTS[locale] ?? en;
}
