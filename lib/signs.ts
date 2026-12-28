export type PracticeSign = {
  id: string;
  english: string;
  synonyms: string[];
  howTo: string;
  referenceUrl?: string;
  referenceLabel?: string;
  note?: string;
  custom?: boolean;
};

export type StarterSign = PracticeSign;

export const STARTER_SIGNS: PracticeSign[] = [
  {
    id: "hello",
    english: "Hello",
    synonyms: ["hi", "hey", "hello there"],
    howTo:
      "Open your dominant hand near your forehead, then move it outward like a short salute.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/h/hello.htm",
    referenceLabel: "Lifeprint: HELLO",
  },
  {
    id: "thank-you",
    english: "Thank you",
    synonyms: ["thanks", "thankyou", "thank u", "thank you very much"],
    howTo:
      "Touch your fingertips to your chin or lips, then move your flat hand forward toward the other person.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/t/thank-you.htm",
    referenceLabel: "Lifeprint: THANK YOU",
  },
  {
    id: "please",
    english: "Please",
    synonyms: ["please please"],
    howTo: "Place your flat hand on your chest and move it in a small circle.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/p/please.htm",
    referenceLabel: "Lifeprint: PLEASE",
  },
  {
    id: "sorry",
    english: "Sorry",
    synonyms: ["i am sorry", "im sorry", "i'm sorry", "apologize", "apology"],
    howTo: "Make a fist, place it on your chest, and move it in a small circle.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/s/sorry.htm",
    referenceLabel: "Lifeprint: SORRY",
  },
  {
    id: "i-love-you",
    english: "I love you",
    synonyms: ["love you", "ily", "i love u", "love"],
    howTo:
      "Hold up your thumb, index finger, and pinky together, with the middle fingers folded down.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/i/i-love-you.htm",
    referenceLabel: "Lifeprint: I LOVE YOU",
  },
  {
    id: "help",
    english: "Help",
    synonyms: ["help me", "assist", "i need help"],
    howTo: "Rest a closed fist on your open palm, then lift both hands together.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/h/help.htm",
    referenceLabel: "Lifeprint: HELP",
  },
  {
    id: "water",
    english: "Water",
    synonyms: ["drink water", "a glass of water"],
    howTo:
      "Make a W handshape with three fingers up and tap your index finger on your chin twice.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/w/water.htm",
    referenceLabel: "Lifeprint: WATER",
  },
  {
    id: "eat",
    english: "Eat",
    synonyms: ["food", "eating"],
    howTo:
      "Bring your flattened O hand to your mouth a couple of times, as if placing food there.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/e/eat.htm",
    referenceLabel: "Lifeprint: EAT",
  },
  {
    id: "good-morning",
    english: "Good morning",
    synonyms: ["morning", "goodmorning"],
    howTo:
      "Sign GOOD from chin to palm, then MORNING by raising your forearm like the sun coming up.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/g/good-morning.htm",
    referenceLabel: "Lifeprint: GOOD MORNING",
  },
  {
    id: "how-are-you",
    english: "How are you",
    synonyms: [
      "how are you doing",
      "how r you",
      "how are ya",
      "how's it going",
      "hows it going",
    ],
    howTo:
      "Bend both middle fingers, roll the hands forward, then point toward the other person.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/h/how-are-you.htm",
    referenceLabel: "Lifeprint: HOW ARE YOU",
  },
  {
    id: "milk",
    english: "Milk",
    synonyms: ["a glass of milk"],
    howTo: "Open a C hand, then close it into an S twice, as if milking.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/m/milk.htm",
    referenceLabel: "Lifeprint: MILK",
  },
  {
    id: "more",
    english: "More",
    synonyms: ["more please", "again"],
    howTo: "Tap the fingertips of both flattened O hands together a couple of times.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/m/more.htm",
    referenceLabel: "Lifeprint: MORE",
  },
  {
    id: "good-night",
    english: "Good night",
    synonyms: ["goodnight", "night"],
    howTo:
      "Sign GOOD from chin to palm, then NIGHT by bending your dominant hand over the other like the sun setting.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/g/good-night.htm",
    referenceLabel: "Lifeprint: GOOD NIGHT",
  },
  {
    id: "sleep",
    english: "Sleep",
    synonyms: ["sleeping", "go to sleep", "bedtime sleep"],
    howTo: "Draw an open hand down over your face and close it as your eyes close.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/s/sleep.htm",
    referenceLabel: "Lifeprint: SLEEP",
  },
  {
    id: "book",
    english: "Book",
    synonyms: ["a book", "story book"],
    howTo: "Place your palms together, then open them like a book while keeping the pinky sides touching.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/b/book.htm",
    referenceLabel: "Lifeprint: BOOK",
  },
  {
    id: "tired",
    english: "Tired",
    synonyms: ["sleepy", "i am tired", "im tired"],
    howTo: "Rest both bent hands on your chest, then drop them as the fingertips turn down.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/t/tired.htm",
    referenceLabel: "Lifeprint: TIRED",
  },
  {
    id: "hug",
    english: "Hug",
    synonyms: ["a hug", "hugs"],
    howTo: "Cross your arms over your chest, as if hugging yourself.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/h/hug.htm",
    referenceLabel: "Lifeprint: HUG",
  },
  {
    id: "tomorrow",
    english: "Tomorrow",
    synonyms: ["see you tomorrow"],
    howTo: "Touch your thumb to your cheek, then arc the hand forward.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/t/tomorrow.htm",
    referenceLabel: "Lifeprint: TOMORROW",
  },
  {
    id: "are-you-okay",
    english: "Are you okay?",
    synonyms: ["are you ok", "you okay", "you ok", "okay", "ok"],
    howTo: "Sign OK with the thumb and index finger, then point toward the other person with a questioning face.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/o/ok.htm",
    referenceLabel: "Lifeprint: OK",
  },
  {
    id: "happy",
    english: "Happy",
    synonyms: ["glad", "i am happy", "im happy"],
    howTo: "Brush both flat hands upward on your chest a couple of times.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/h/happy.htm",
    referenceLabel: "Lifeprint: HAPPY",
  },
  {
    id: "sad",
    english: "Sad",
    synonyms: ["unhappy", "i am sad", "im sad"],
    howTo: "Hold both open hands in front of your face and draw them downward.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/s/sad.htm",
    referenceLabel: "Lifeprint: SAD",
  },
  {
    id: "hungry",
    english: "Hungry",
    synonyms: ["i am hungry", "im hungry", "hunger"],
    howTo: "Make a C hand and draw it down the center of your chest.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/h/hungry.htm",
    referenceLabel: "Lifeprint: HUNGRY",
  },
];

export function getSignById(id: string): PracticeSign | undefined {
  return STARTER_SIGNS.find((sign) => sign.id === id);
}

export function isStarterSignId(id: string): boolean {
  return STARTER_SIGNS.some((sign) => sign.id === id);
}
