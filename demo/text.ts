import type { CharacterGroup, Day, Locale, Mood, Position } from 'mascote';

const en = {
  language: 'Language',
  title: 'Eighty characters, one tag.',
  intro: 'Pick a character, set its colours, its mood, and whether it is 2D or 3D. The code keeps up.',
  look: 'Look',
  body: 'Body colour',
  anyBody: 'Any body',
  anyAccent: 'Accent',
  mood: 'Mood',
  copy: 'Copy',
  copied: 'Copied',
  team: 'Pick from the team',
  all: 'Everyone in the chosen colours',
  group: 'Group',
  groups: { animals: 'Animals', robots: 'Robots', plants: 'Plants', snacks: 'Snacks', tales: 'Tales' } satisfies Record<CharacterGroup, string>,
  moods: { idle: 'Calm', happy: 'Happy', wave: 'Waving', worried: 'Worried', surprised: 'Surprised', sleepy: 'Sleepy' } satisfies Record<Mood, string>,
  lines: {
    idle: 'I am here if you need me.', happy: 'That went really well!', wave: 'Hi! So glad you are here.',
    worried: 'Let us look at that once more.', surprised: 'Whoa, I did not see that coming!', sleepy: 'Just resting my eyes…',
  } satisfies Record<Mood, string>,
  colours: ['Sun', 'Orange', 'Pepper', 'Rose', 'Violet', 'Blue', 'Teal', 'Midnight'],
  form: {
    title: 'Pottery for beginners', intro: 'Book a seat at the Saturday workshop. Clay and aprons are on us.',
    name: 'Name', email: 'E-mail', phone: 'Phone', seats: 'How many seats?', submit: 'Book my seat',
    left: (count: number) => (count === 1 ? '1 field to fix.' : `${count} fields to fix.`), done: 'Booked. See you on Saturday!',
  },
  messages: {
    title: 'What to say, and when', intro: 'Start from the templates, rewrite them, or add as many texts of your own as you like.',
    templates: 'Templates', packs: { greetings: 'Greetings', cheers: 'Cheers', tips: 'Tips', waiting: 'Waiting' },
    fresh: 'New text', example: 'For example: coffee on the terrace at 3!', add: 'Add', yours: 'Your texts', text: 'Text', remove: 'Remove', days: 'Days', only: 'Only between', and: 'and',
    every: 'Every day', weekdays: 'Weekdays', weekend: 'Weekend',
    test: 'Try it', time: 'Time', day: 'Day', next: 'Say something else', nothing: 'Nothing to say now, so it stays away.',
    note: 'Texts bound to a time or a day win over the ones that fit any time.', lunch: 'Enjoy your lunch! We will pick up from here.',
  },
  peek: {
    title: 'Or it just drops by', intro: 'It peeks in at the bottom of the page, says a few words and leaves. As often as you like.',
    position: 'Position', positions: { left: 'Left', center: 'Centre', right: 'Right' } satisfies Record<Position, string>, now: 'Drop by now',
  },
  week: { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' } satisfies Record<Day, string>,
};

const hu: typeof en = {
  language: 'Nyelv',
  title: 'Nyolcvan figura, egy tag.',
  intro: 'Válassz figurát, állítsd be a színeit, a hangulatát, és hogy 2D vagy 3D legyen. A kód közben magától frissül.',
  look: 'Hatás',
  body: 'Testszín',
  anyBody: 'Egyedi test',
  anyAccent: 'Kiegészítő',
  mood: 'Hangulat',
  copy: 'Másolás',
  copied: 'Kimásolva',
  team: 'Válassz a csapatból',
  all: 'Mind a kiválasztott színekkel',
  group: 'Figuracsoport',
  groups: { animals: 'Állatok', robots: 'Robotok', plants: 'Növények', snacks: 'Falatok', tales: 'Mesevilág' },
  moods: { idle: 'Nyugodt', happy: 'Boldog', wave: 'Integet', worried: 'Aggódik', surprised: 'Meglepett', sleepy: 'Álmos' },
  lines: {
    idle: 'Itt vagyok, ha kellek.', happy: 'Ez szuper lett!', wave: 'Szia! Örülök, hogy itt vagy.',
    worried: 'Ezt nézzük meg még egyszer.', surprised: 'Hoppá, erre nem számítottam!', sleepy: 'Csak lehunyom a szemem…',
  },
  colours: ['Nap', 'Narancs', 'Paprika', 'Rózsa', 'Lila', 'Kék', 'Türkiz', 'Éjfél'],
  form: {
    title: 'Korongozás kezdőknek', intro: 'Foglalj helyet a szombati műhelyre. Az agyagot és a kötényt mi adjuk.',
    name: 'Név', email: 'E-mail-cím', phone: 'Telefonszám', seats: 'Hány helyet kérsz?', submit: 'Helyet foglalok',
    left: (count) => `Még ${count} mező vár javításra.`, done: 'Megvan a helyed. Szombaton találkozunk!',
  },
  messages: {
    title: 'Mit mondjon, és mikor?', intro: 'Indulj a sablonokból, írd át őket, vagy vegyél fel annyi saját szöveget, amennyit csak szeretnél.',
    templates: 'Sablonok', packs: { greetings: 'Köszönések', cheers: 'Szurkolás', tips: 'Tippek', waiting: 'Várakozás' },
    fresh: 'Új szöveg', example: 'Például: Ma 15 órakor közös kávé a teraszon!', add: 'Hozzáadom', yours: 'Szövegeid', text: 'Szöveg', remove: 'Törlés', days: 'Napok', only: 'Csak ekkor:', and: 'és',
    every: 'Minden nap', weekdays: 'Hétköznap', weekend: 'Hétvégén',
    test: 'Próbáld ki', time: 'Időpont', day: 'Nap', next: 'Mondj mást', nothing: 'Most nincs mondanivalója, ezért nem jelenik meg.',
    note: 'Az időponthoz vagy naphoz kötött szöveg elsőbbséget kap a bármikor mondhatóval szemben.', lunch: 'Jó étvágyat! Ebéd után innen folytatjuk.',
  },
  peek: {
    title: 'Vagy csak beköszön', intro: 'Felbukkan a lap alján, mond pár szót, aztán elmegy. Olyan gyakran, ahogy szeretnéd.',
    position: 'Hol', positions: { left: 'Balra', center: 'Középen', right: 'Jobbra' }, now: 'Köszönj be most',
  },
  week: { mon: 'Hétfő', tue: 'Kedd', wed: 'Szerda', thu: 'Csütörtök', fri: 'Péntek', sat: 'Szombat', sun: 'Vasárnap' },
};

export type Text = typeof en;
export const TEXT: Record<Locale, Text> = { en, hu };
