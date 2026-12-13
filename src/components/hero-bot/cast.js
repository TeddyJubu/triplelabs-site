/* The cast: characters for the fluffy bot. Each `bot` lays its look, mood, reactions and lines over the classic bot
   in heroBot.js (see CLASSIC there for every field); `meet` is what it says when the troupe (troupe.js) brings two of them together; the rest is what the /v3/ page prints beside it. */
export const CAST = [
  {
    id: 'dot',
    meet: {
      greet: ['Hi hi!', 'Oh, hello!'],
      reply: ['Hello!', 'Nice to see you!'],
      move: ['Group hug?', 'You\u2019re my favourite!'],
      relieve: ['My turn!'],
      handover: ['All yours!'],
      woken: ['I\u2019m up! I\u2019m up!']
    },
    name: 'Dot',
    role: 'The original',
    tint: '#5d6a5f',
    blurb: 'The bot on the live homepage, unchanged, for comparison.',
    traits: ['friendly', 'eager', 'quiet'],
    tries: [['Poke', 'Squints and sheds a few stars.'], ['Click nearby', 'Hops and cheers.'], ['Left alone', 'Naps after nine seconds.']]
  },
  {
    id: 'ada',
    meet: {
      greet: ['Morning. You\u2019re four seconds late.', 'Ah. Hello.'],
      reply: ['Noted.', 'Hello. Logged.'],
      move: ['One colleague. Counted.', 'Hold on, I\u2019m measuring you.'],
      relieve: ['Shift change. I have the schedule.'],
      handover: ['Handing over. Sign here.'],
      woken: ['I was reviewing. With my eyes shut.']
    },
    name: 'Ada',
    role: 'The analyst',
    tint: '#2c4a9c',
    blurb: 'Precise and a little reserved. Watches everything and writes it down.',
    traits: ['exact', 'attentive', 'dry'],
    tries: [['Poke', 'Her glasses jump. She minds.'], ['Click nearby', 'Logs it in a shower of figures.'], ['Left alone', 'Pushes her glasses up and quotes a number.']],
    bot: {
      fur: [[0.17, 0.25, 0.47], [0.43, 0.56, 0.85], [0.86, 0.92, 1.0]],
      blush: [1.0, 0.80, 0.84],
      wear: { glasses: true },
      mood: { sleepAfter: 12, pull: 0.3, dash: 0.55, look: 13, bob: 0.6, tempo: 0.9 },
      react: { poke: [['poke', 0.5], ['focus', 0.6]], call: [['wow', 0.16], ['happy', 0.9]] },
      fx: { burst: [['+', 0x2c4a9c, 0.2], ['%', 0xb94628, 0.2], ['7', 0x2c4a9c, 0.2], ['=', 0x242723, 0.2], ['dot', 0x76966f, 0.2]], ring: 0x3f6fd9, dizzy: ['%', 0x2c4a9c] },
      quirk: 'tally',
      lines: {
        idle: ['That\u2019s 14 hours saved a week.', 'Row 212 doesn\u2019t add up.', 'Reconciled. Twice.', 'I do love a tidy spreadsheet.'],
        poke: ['Mind the glasses!', 'That\u2019s a data point.', 'Noted.'],
        call: ['On it. Logging that.', 'Adding it to the report.'],
        wake: ['I was only resting my eyes.'],
        sleep: ['Saving my work\u2026'],
        dizzy: ['Numbers\u2026 everywhere\u2026'],
        spin: ['A full 360 degrees.']
      }
    }
  },
  {
    id: 'newt',
    meet: {
      greet: ['Oh! A specimen!', 'Hello, test subject!'],
      reply: ['Fascinating. Hello!', 'Greetings, colleague!'],
      move: ['Hold still. For science.', 'How fluffy are you, exactly?'],
      relieve: ['My turn at the bench!'],
      handover: ['Don\u2019t touch my beakers.'],
      woken: ['Eureka! Oh. Hello.']
    },
    name: 'Newt',
    role: 'The scientist',
    tint: '#1f7a66',
    blurb: 'Curious about everything, you included. Treats every click as an experiment.',
    traits: ['curious', 'excitable', 'rarely naps'],
    tries: [['Poke', 'Delighted. Asks you to do it again.'], ['Click nearby', 'Runs the experiment, eyes sparkling.'], ['Left alone', 'Bubbles rise from its atom until an idea lands.']],
    bot: {
      fur: [[0.08, 0.34, 0.30], [0.30, 0.72, 0.62], [0.84, 0.98, 0.93]],
      blush: [1.0, 0.88, 0.72],
      tip: [[0.62, 0.74, 0.60], [0.40, 0.84, 0.34], [0.7, 1.0, 0.5]],
      halo: 0x58c26a,
      wear: { goggles: true, atom: true },
      mood: { sleepAfter: 15, pull: 0.6, dash: 0.9, look: 12, bob: 1.1, tempo: 1.25, hop: 1.1, track: 'wow' },
      react: { poke: [['wow', 0.3], ['sparkle', 0.8]], call: [['sparkle', 1.3]] },
      fx: { burst: [['bubble', 0x2f8f78, 0.5], ['star', 0xd89a1e, 0.25], ['dot', 0x58c26a, 0.25]], ring: 0x2f8f78, dizzy: ['bubble', 0x2f8f78] },
      quirk: 'lab',
      lines: {
        idle: ['Eureka!', 'Hypothesis: you\u2019ll click me.', 'What if we automate that?', 'Testing\u2026 testing\u2026'],
        poke: ['Fascinating!', 'Do that again. For science.', 'Ooh, a stimulus!'],
        call: ['Running the experiment!', 'Result: it works!'],
        wake: ['I wasn\u2019t asleep. I was incubating.'],
        sleep: ['Brewing overnight\u2026'],
        dizzy: ['Unexpected\u2026 result\u2026'],
        spin: ['Centrifuge mode!']
      }
    }
  },
  {
    id: 'socks',
    meet: {
      greet: ['Ah. A fellow traveller.', 'We meet. But why?'],
      reply: ['Mm. Indeed.', 'So it seems.'],
      move: ['Where are you going, truly?', 'Are we not all passing through?'],
      relieve: ['I shall sit here now.'],
      handover: ['Nothing is ever truly mine.'],
      woken: ['I was awake. In spirit.']
    },
    name: 'Socks',
    role: 'The philosopher',
    tint: '#6b4fa8',
    blurb: 'Slow, heavy and unbothered. Would rather ask why than hurry.',
    traits: ['serene', 'unhurried', 'dozes off'],
    tries: [['Poke', 'Barely moves. It takes seven to make him dizzy.'], ['Click nearby', 'A small nod, in his own time.'], ['Left alone', 'Strokes his beard and stares off, thinking.']],
    bot: {
      fur: [[0.22, 0.14, 0.36], [0.56, 0.44, 0.78], [0.92, 0.87, 1.0]],
      blush: [1.0, 0.84, 0.88],
      tip: [[0.75, 0.68, 0.5], [0.86, 0.64, 0.16], [1.0, 0.85, 0.4]],
      halo: 0xe0aa3a,
      wear: { beard: true },
      mood: { sleepAfter: 7, pull: 0.16, dash: 0.3, look: 2.6, bob: 0.55, tempo: 0.6, hop: 0.45, weight: 2.4, pokes: 7, spin: 1.7, rest: 'lidded', track: 'open' },
      react: { poke: [['lidded', 1.0]], call: [['happy', 1.3]], wake: [['lidded', 0.4], ['open', 0.7]] },
      fx: { burst: [['?', 0x6b4fa8, 0.45], ['star', 0xe0aa3a, 0.3], ['dot', 0x6b4fa8, 0.25]], ring: 0x6b4fa8, dizzy: ['?', 0x6b4fa8] },
      quirk: 'ponder',
      lines: {
        idle: ['If a task automates itself, was it ever work?', 'I think, therefore I batch.', 'What is an inbox, really?', 'Hmm. But why?'],
        poke: ['Is a poke not also a question?', 'And yet, I remain.', 'Patience.'],
        call: ['Mm. Go on.', 'A worthy question.'],
        wake: ['I was not sleeping. I was contemplating.'],
        sleep: ['Resting my premises\u2026'],
        dizzy: ['Which way is up, truly?'],
        spin: ['All things turn.']
      }
    }
  },
  {
    id: 'scout',
    meet: {
      greet: ['Ahoy!', 'Fellow adventurer!'],
      reply: ['Ahoy there!', 'Well met!'],
      move: ['Follow me! Adventure!', 'I found a shortcut!'],
      relieve: ['I\u2019ll hold the fort!'],
      handover: ['Onward to the next one!'],
      woken: ['Ambush! Oh, it\u2019s you.']
    },
    name: 'Scout',
    role: 'The explorer',
    tint: '#b3621f',
    blurb: 'Bold and restless. Paces, scans the horizon and charges at whatever you point to.',
    traits: ['bold', 'restless', 'never sits still'],
    tries: [['Poke', 'Jumps clean off the ground.'], ['Click nearby', 'Charges further than anyone else.'], ['Left alone', 'Paces and sweeps the horizon.']],
    bot: {
      fur: [[0.45, 0.22, 0.08], [0.90, 0.60, 0.30], [1.0, 0.91, 0.74]],
      blush: [1.0, 0.82, 0.72],
      tip: [[0.6, 0.7, 0.7], [0.16, 0.55, 0.60], [0.5, 0.9, 0.95]],
      halo: 0x2a9aa6,
      antenna: [0.14, 1.3, 0],
      wear: { hat: true },
      freckles: true,
      mood: { sleepAfter: 22, pull: 0.85, dash: 1.25, look: 13, bob: 1.15, tempo: 1.3, hop: 1.3, pokeHop: 5 },
      react: { poke: [['wow', 0.6]], call: [['wow', 0.12], ['happy', 1.2]] },
      fx: { burst: [['compass', 0xb94628, 0.5], ['dot', 0xc9a063, 0.3], ['star', 0x2a9aa6, 0.2]], ring: 0x2a9aa6, dizzy: ['compass', 0xb94628] },
      quirk: 'trek',
      lines: {
        idle: ['Uncharted inbox ahead!', 'I\u2019ll map your workflow.', 'What\u2019s over that ridge?', 'No trail? We\u2019ll make one.'],
        poke: ['Whoa!', 'Ambush!', 'Ha! Missed my hat.'],
        call: ['Onward!', 'There! I see it!'],
        wake: ['Camp\u2019s packed. Let\u2019s go!'],
        sleep: ['Making camp\u2026'],
        dizzy: ['Which way is north?'],
        spin: ['Checking all directions!']
      }
    }
  },
  {
    id: 'doodle',
    meet: {
      greet: ['Ooh, hello colour!', 'Hi! Love the fluff.'],
      reply: ['Hello, muse!', 'Hi hi!'],
      move: ['Hold still, just a dab.', 'You need more pink.'],
      relieve: ['My canvas now!'],
      handover: ['Don\u2019t smudge anything.'],
      woken: ['I was dreaming in pink.']
    },
    name: 'Doodle',
    role: 'The artist',
    tint: '#c24f86',
    blurb: 'Dreamy and playful. The antenna is a brush that keeps changing colour.',
    traits: ['dreamy', 'playful', 'messy'],
    tries: [['Poke', 'Giggles and spatters paint.'], ['Click nearby', 'Winks and throws colour at the spot.'], ['Left alone', 'Drips paint and flicks the brush.']],
    bot: {
      fur: [[0.52, 0.18, 0.32], [0.96, 0.58, 0.70], [1.0, 0.90, 0.93]],
      blush: [1.0, 0.95, 0.8],
      antenna: [0.34, 0.8, 0],
      wear: { beret: true },
      mood: { sleepAfter: 10, pull: 0.5, look: 6.5, bob: 1.5, tempo: 0.8, hop: 0.9, spin: 0.9, track: 'sparkle' },
      react: { poke: [['happy', 0.8]], call: [['wink', 1.3]] },
      fx: { burst: [['blob', 0xb94628, 0.2], ['blob', 0x3f6fd9, 0.2], ['blob', 0xe2b23a, 0.2], ['blob', 0x4c9a6a, 0.2], ['blob', 0xd9609a, 0.2]], ring: 0xd9609a, dizzy: ['blob', 0x3f6fd9] },
      quirk: 'paint',
      lines: {
        idle: ['Needs more terracotta.', 'Happy little automations.', 'Ooh, what if it were pink?', 'I call this one \u201cTuesday\u201d.'],
        poke: ['Hee! That tickles.', 'Careful, wet paint!'],
        call: ['A splash right there!', 'Perfect spot for colour.'],
        wake: ['I dreamt in gouache.'],
        sleep: ['Letting it dry\u2026'],
        dizzy: ['Ooh\u2026 abstract.'],
        spin: ['Ta-da!']
      }
    }
  }
];
