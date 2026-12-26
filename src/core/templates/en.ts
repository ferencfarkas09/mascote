import type { Templates } from './types';

const say = (text: string) => ({ text });

export const en: Templates = {
  greetings: [
    { text: 'Good morning! Ready for a great day?', from: '06:00', to: '10:00' },
    { text: 'Hello! Halfway there, keep going.', from: '10:00', to: '13:00' },
    { text: 'Afternoon slump? A glass of water and a deep breath work wonders.', from: '13:00', to: '16:00' },
    { text: 'Good evening! The finish line is near.', from: '17:00', to: '21:00' },
    { text: "It's Friday! Just a few taps to the weekend.", days: ['fri'] },
  ],
  cheers: [
    say('Great work today. Seriously, nobody says it often enough.'),
    say("Time to stand up for a minute soon. I'll wait, I'm not going anywhere."),
    say("All good, I just came to wave. That's my specialty."),
    say("You're my favourite user today. I say that to everyone, but with you I mean it."),
    say('All those little ticks add up to a big result by the end of the day. Keep going!'),
    say("Has your coffee gone cold? Mine too, though I don't even have one."),
    say("Tip of the day: stretch your shoulders. Go on, I'll wait."),
    say("Don't mind me, I just checked whether everything is going well. It is."),
  ],
  tips: [
    say('A clear subject line gets a faster reply.'),
    say('Answer the short ones right away, schedule time for the long ones.'),
    say('Small, clear goals get reached more often than big vague ones.'),
    say('Keep a thread to one topic, it is easier to find later.'),
  ],
  waiting: [
    say('Looking, looking… What was I looking for?!'),
    say('Dusting off the numbers, back in a sec!'),
    say('Brewing coffee for the database, almost ready.'),
    say('Where did I leave that list? Oh, found it!'),
    say('Digging through the drawers…'),
    say('Counting, but only to ten, then again.'),
  ],
  form: {
    missing: [
      'Psst! “{field}” is still empty. Fill it in and off we go.',
      'Almost there! Only this is missing: “{field}”.',
      '“{field}” got left out. Happens to me too, mostly before lunch.',
    ],
    invalid: ["“{field}” isn't quite right yet. Mind taking another look?"],
    email: ['This e-mail address is limping a little. An @ or a dot must have rolled away.'],
    phone: ["Even I couldn't call this number. Mind taking another look?"],
    number: ["A number goes here. Sadly I can't add up letters."],
    date: ["This date doesn't add up. I don't have a time machine yet."],
    password: ["This password isn't quite there yet. Type it again, I won't look."],
    fixed: ["That's it! Everything is in place now.", "Great, that's what I was waiting for."],
  },
  labels: { close: 'Close', another: 'Say something else' },
};
