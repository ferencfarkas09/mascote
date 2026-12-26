import type { Templates } from './types';

const say = (text: string) => ({ text });

export const hu: Templates = {
  greetings: [
    { text: 'Jó reggelt! Készen állsz egy remek napra?', from: '06:00', to: '10:00' },
    { text: 'Szép napot! Félúton vagy, csak így tovább.', from: '10:00', to: '13:00' },
    { text: 'Délutáni holtpont? Egy pohár víz és egy nagy levegő csodát tesz.', from: '13:00', to: '16:00' },
    { text: 'Jó estét! Közel a célegyenes.', from: '17:00', to: '21:00' },
    { text: 'Péntek van! Már csak pár koppintás a hétvégéig.', days: ['fri'] },
  ],
  cheers: [
    say('Szép munka a mai nap! Komolyan, ezt senki nem mondja elégszer.'),
    say('Lassan ideje felállni egy percre. Megvárlak, nem megyek sehová.'),
    say('Minden rendben, csak integetni jöttem. Az a szakterületem.'),
    say('Te vagy ma a kedvenc felhasználóm. Mindenkinek ezt mondom, de neked komolyan.'),
    say('A sok kis pipa a nap végére nagy eredmény lesz. Hajrá!'),
    say('A kávéd kihűlt? Az enyém is, bár nekem nincs is.'),
    say('A nap tippje: nyújtsd ki a vállad. Csak nyugodtan, megvárom.'),
    say('Nem akarok zavarni, csak megnéztem, minden rendben megy-e. Rendben megy.'),
  ],
  tips: [
    say('Egy világos tárgysor gyorsabb választ hoz.'),
    say('A rövidekre válaszolj azonnal, a hosszabbakra szánj időt.'),
    say('A kicsi, világos célokat gyakrabban érjük el, mint a nagy, homályosakat.'),
    say('Egy szál, egy téma – később könnyebb megtalálni.'),
  ],
  waiting: [
    say('Keresem, keresem… Mit is keresek?!'),
    say('Porolom a számokat, mindjárt jövök!'),
    say('Kávét főzök az adatbázisnak, mindjárt kész.'),
    say('Hol is hagytam azt a listát? Ja, megvan!'),
    say('Ásás a fiókokban…'),
    say('Számolgatok, de csak tízig, aztán újra.'),
  ],
  form: {
    missing: [
      'Pszt! „{field}” még üres. Töltsd ki, és már megyünk is.',
      'Majdnem kész! Már csak ez hiányzik: „{field}”.',
      '„{field}” kimaradt. Velem is előfordul, főleg ebéd előtt.',
    ],
    invalid: ['„{field}” még nem stimmel. Ránézel még egyszer?'],
    email: ['Ez az e-mail-cím egy kicsit sántít. Egy kukac vagy egy pont biztosan elgurult.'],
    phone: ['Ezt a számot még én sem tudnám felhívni. Ránézel még egyszer?'],
    number: ['Ide szám kellene. Betűkből sajnos nem tudok összeadni.'],
    date: ['Ez a dátum nem jön ki. Időgépem egyelőre nincs.'],
    password: ['Ez a jelszó még nem az igazi. Írd be újra, addig nem nézek oda.'],
    fixed: ['Ez az! Így már minden a helyén van.', 'Szuper, erre vártam.'],
  },
  labels: { close: 'Bezárás', another: 'Mondj mást' },
};
