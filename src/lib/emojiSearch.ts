// Find habit icons by word ("book", "run", "cube"…). Pure, so node --test can run it.

/** Emoji followed by the words it should match. */
const INDEX: [string, string][] = [
  ['✨', 'sparkles magic new shine star'], ['📚', 'books read reading study library learn'], ['📖', 'book open read reading novel bible quran gita'],
  ['📕', 'book red read'], ['📗', 'book green read'], ['📘', 'book blue read'], ['📙', 'book orange read'], ['📓', 'notebook journal diary'],
  ['📝', 'memo write writing journal notes diary'], ['✏️', 'pencil write draw sketch'], ['🖊️', 'pen write sign'], ['✍️', 'writing hand write journal'],
  ['🎓', 'graduation study exam school college degree'], ['🧠', 'brain think mind memory learn'], ['🔤', 'abc letters alphabet language'],
  ['🗣️', 'speak talk language speech practice'], ['🌍', 'world globe earth travel language'], ['💻', 'laptop computer code coding program work'],
  ['⌨️', 'keyboard typing code'], ['🧮', 'abacus math maths calculate'], ['🔬', 'microscope science lab research'], ['🎹', 'piano keyboard music'],
  ['🎸', 'guitar music play'], ['🎻', 'violin music'], ['🥁', 'drum drums music'], ['🎨', 'art paint painting draw palette'], ['📷', 'camera photo photography'],
  ['♟️', 'chess pawn game strategy'], ['🧩', 'puzzle jigsaw rubik rubiks cube solve brain game'], ['🎲', 'dice cube game rubik board'],
  ['🧊', 'ice cube cold rubik'], ['🟥', 'red square cube block rubik'], ['🔢', 'numbers math sudoku'], ['🧪', 'test tube chemistry science experiment'],
  ['💧', 'water drink hydrate drop'], ['🥤', 'drink cup water juice'], ['🍵', 'tea green tea drink'], ['☕', 'coffee tea caffeine'],
  ['🍎', 'apple fruit eat healthy'], ['🥑', 'avocado food healthy'], ['🥦', 'broccoli vegetable veggies healthy'], ['🥗', 'salad food healthy diet'],
  ['🍳', 'cook cooking breakfast egg'], ['🥛', 'milk drink protein'], ['💊', 'pill medicine vitamin tablet supplement'], ['🩺', 'doctor health checkup'],
  ['🦷', 'tooth teeth dentist floss'], ['🪥', 'toothbrush brush teeth'], ['🧴', 'lotion skincare skin cream sunscreen'], ['😴', 'sleep tired rest nap'],
  ['🛌', 'bed sleep rest'], ['🌙', 'moon night sleep evening'], ['☀️', 'sun morning sunlight day'], ['🚭', 'no smoking quit smoke cigarette'],
  ['🚫', 'no stop quit avoid'], ['🍺', 'beer alcohol drink quit'], ['🍬', 'candy sugar sweets quit'], ['⚖️', 'scale weight balance'],
  ['🏃', 'run running jog cardio'], ['🚶', 'walk walking steps'], ['🧘', 'yoga meditate meditation stretch calm'], ['🏋️', 'weights gym lift workout strength'],
  ['💪', 'muscle strong gym workout exercise pushup'], ['🚴', 'cycle cycling bike bicycle'], ['🏊', 'swim swimming pool'], ['🤸', 'stretch gymnastics flexibility'],
  ['🧗', 'climb climbing bouldering'], ['⛹️', 'basketball ball sport'], ['🏸', 'badminton sport'], ['🎾', 'tennis sport'], ['⚽', 'football soccer sport'],
  ['🏏', 'cricket sport'], ['🥾', 'hike hiking boots trek'], ['🛹', 'skate skateboard'], ['🥊', 'boxing box fight'], ['🤾', 'handball sport'],
  ['🏓', 'table tennis ping pong'], ['⛰️', 'mountain hike trek'], ['🪷', 'lotus meditate calm peace'], ['🙏', 'pray prayer gratitude thanks namaste'],
  ['🕯️', 'candle calm prayer'], ['🕉️', 'om prayer meditate'], ['📿', 'beads prayer mala japa chant'], ['☮️', 'peace calm'], ['💭', 'thought think reflect'],
  ['❤️', 'heart love kindness'], ['😊', 'smile happy mood'], ['🌈', 'rainbow hope'], ['🌸', 'flower blossom'], ['🍃', 'leaf nature breathe'],
  ['🌊', 'wave sea ocean breathe calm'], ['🔥', 'fire streak energy'], ['⭐', 'star goal'], ['🌟', 'star shine goal'], ['🎯', 'target goal focus aim'],
  ['🗓️', 'calendar plan schedule'], ['✅', 'check done task todo'], ['📥', 'inbox email zero'], ['📧', 'email mail'], ['💼', 'work job office briefcase'],
  ['📊', 'chart stats report'], ['📈', 'growth chart progress invest'], ['⏰', 'alarm clock wake early'], ['⏳', 'hourglass time timer'],
  ['🎧', 'headphones music podcast focus'], ['🧹', 'broom clean tidy cleaning'], ['🗂️', 'files organise organize'], ['📌', 'pin important'],
  ['🔁', 'repeat routine'], ['📵', 'no phone screen time digital detox'], ['💡', 'idea light learn'], ['🛠️', 'tools fix build repair'],
  ['📞', 'phone call family'], ['👨‍👩‍👧', 'family kids parents'], ['🫶', 'heart hands love kindness'], ['🐶', 'dog pet walk'], ['🐱', 'cat pet'],
  ['🪴', 'plant water garden'], ['🌻', 'sunflower garden flower'], ['🧺', 'laundry basket clothes'], ['🧽', 'sponge dishes clean'], ['🛒', 'shopping groceries cart'],
  ['💰', 'money save saving budget'], ['🏦', 'bank money save finance'], ['🚗', 'car drive'], ['🏠', 'home house chores'], ['🎁', 'gift kindness'],
  ['✈️', 'travel plane flight'], ['🎮', 'game gaming video games'], ['🎬', 'movie film watch'], ['🎵', 'music song listen sing'], ['🍽️', 'meal dinner eat food'],
  ['🎤', 'sing singing microphone podcast'], ['📰', 'news newspaper read'], ['🧑‍💻', 'coder coding programmer developer'], ['🪀', 'yoyo toy'],
  ['🃏', 'cards game'], ['🧶', 'knit knitting yarn craft'], ['🪡', 'sew sewing craft'], ['🧵', 'thread sew craft'], ['🌳', 'tree nature outside'],
  ['🚰', 'water tap drink'], ['🍌', 'banana fruit'], ['🥕', 'carrot vegetable'], ['🍉', 'watermelon fruit'], ['🥜', 'nuts protein snack'],
  ['🧃', 'juice drink'], ['🫖', 'teapot tea'], ['🩹', 'bandage heal'], ['🧖', 'spa relax sauna self care'], ['🛀', 'bath relax shower'], ['🚿', 'shower cold shower'],
  ['🌅', 'sunrise wake early morning'], ['🐦', 'bird birdwatching nature'], ['📸', 'photo camera picture'], ['🎙️', 'podcast microphone record'],
];

export const EMOJI_INDEX: { emoji: string; words: string[] }[] = INDEX.map(([emoji, w]) => ({ emoji, words: w.split(' ') }));

/** Emojis whose words start with every word typed, best matches first. */
export function searchEmoji(query: string, limit = 30): string[] {
  const terms = query.toLowerCase().replace(/[’'`]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
  if (terms.length === 0) return [];
  const scored: { emoji: string; score: number }[] = [];
  for (const { emoji, words } of EMOJI_INDEX) {
    let score = 0;
    let ok = false;
    for (const term of terms) {
      const exact = words.some((w) => w === term);
      const prefix = words.some((w) => w.startsWith(term) || (term.length >= 4 && term.startsWith(w) && w.length >= 4));
      if (exact) { score += 3; ok = true; } else if (prefix) { score += 1; ok = true; }
    }
    if (ok) scored.push({ emoji, score: score + (words[0].startsWith(terms[0]) ? 1 : 0) });
  }
  return [...new Set(scored.sort((a, b) => b.score - a.score).map((s) => s.emoji))].slice(0, limit);
}
