import type { Templates } from './types';

const say = (text: string) => ({ text });

export const de: Templates = {
  greetings: [
    { text: 'Guten Morgen! Bereit für einen tollen Tag?', from: '06:00', to: '10:00' },
    { text: 'Hallo! Die Hälfte ist geschafft, weiter so.', from: '10:00', to: '13:00' },
    { text: 'Nachmittagstief? Ein Glas Wasser und einmal tief durchatmen wirken Wunder.', from: '13:00', to: '16:00' },
    { text: 'Guten Abend! Die Zielgerade ist schon in Sicht.', from: '17:00', to: '21:00' },
    { text: 'Es ist Freitag! Nur noch ein paar Klicks bis zum Wochenende.', days: ['fri'] },
  ],
  cheers: [
    say('Gute Arbeit heute! Im Ernst, das sagt viel zu selten jemand.'),
    say('Zeit, kurz aufzustehen. Ich warte hier, ich laufe nicht weg.'),
    say('Alles gut, ich wollte nur winken. Das kann ich am besten.'),
    say('Heute bist du mein Lieblingsmensch. Das sage ich allen, aber bei dir meine ich es ernst.'),
    say('Aus vielen kleinen Häkchen wird am Ende des Tages etwas Großes. Weiter so!'),
    say('Ist dein Kaffee kalt geworden? Meiner auch, dabei habe ich gar keinen.'),
    say('Tipp des Tages: Streck mal die Schultern. Nur zu, ich warte.'),
    say('Lass dich nicht stören, ich wollte nur sehen, ob alles gut läuft. Tut es.'),
  ],
  tips: [
    say('Ein klarer Betreff bringt schneller eine Antwort.'),
    say('Kurze Nachrichten gleich beantworten, für lange Zeit einplanen.'),
    say('Kleine, klare Ziele erreicht man öfter als große, vage.'),
    say('Ein Thema pro Unterhaltung – so findest du es später leichter wieder.'),
  ],
  waiting: [
    say('Ich suche, ich suche … Was suche ich eigentlich?!'),
    say('Ich puste nur den Staub von den Zahlen, gleich wieder da!'),
    say('Ich koche der Datenbank einen Kaffee, fast fertig.'),
    say('Wo habe ich die Liste hingelegt? Ah, gefunden!'),
    say('Ich wühle in den Schubladen …'),
    say('Ich zähle, aber nur bis zehn, dann wieder von vorn.'),
  ],
  form: {
    missing: [
      'Psst! „{field}“ ist noch leer. Füll es aus, und los geht’s.',
      'Fast geschafft! Nur das fehlt noch: „{field}“.',
      '„{field}“ ist leer geblieben. Passiert mir auch, meistens vor dem Mittagessen.',
    ],
    invalid: ['„{field}“ passt noch nicht ganz. Schaust du noch einmal nach?'],
    email: ['Diese E-Mail-Adresse hinkt ein bisschen. Da ist wohl ein @ oder ein Punkt weggerollt.'],
    phone: ['Diese Nummer könnte nicht einmal ich anrufen. Schaust du noch einmal nach?'],
    number: ['Hier gehört eine Zahl hin. Buchstaben kann ich leider nicht zusammenzählen.'],
    date: ['Dieses Datum geht nicht auf. Eine Zeitmaschine habe ich noch nicht.'],
    password: ['Das Passwort stimmt noch nicht ganz. Tipp es noch einmal ein, ich schaue weg.'],
    fixed: ['Genau so! Jetzt ist alles an seinem Platz.', 'Super, darauf habe ich gewartet.'],
  },
  labels: { close: 'Schließen', another: 'Sag etwas anderes' },
};
