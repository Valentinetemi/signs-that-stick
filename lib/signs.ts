export type StarterSign = {
  id: string;
  english: string;
  synonyms: string[];
  howTo: string;
  referenceUrl: string;
  referenceLabel: string;
};

export const STARTER_SIGNS: StarterSign[] = [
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
    howTo:
      "Place your flat hand on your chest and move it in a small circle.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/p/please.htm",
    referenceLabel: "Lifeprint: PLEASE",
  },
  {
    id: "sorry",
    english: "Sorry",
    synonyms: ["i am sorry", "im sorry", "i'm sorry", "apologize", "apology"],
    howTo:
      "Make a fist, place it on your chest, and move it in a small circle.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/s/sorry.htm",
    referenceLabel: "Lifeprint: SORRY",
  },
  {
    id: "i-love-you",
    english: "I love you",
    synonyms: ["love you", "ily", "i love u", "love"],
    howTo:
      "Hold up your thumb, index finger, and pinky together, with the middle fingers folded down.",
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/i/iloveyou.htm",
    referenceLabel: "Lifeprint: I LOVE YOU",
  },
  {
    id: "help",
    english: "Help",
    synonyms: ["help me", "assist", "i need help"],
    howTo:
      "Rest a closed fist on your open palm, then lift both hands together.",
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
    synonyms: ["food", "eating", "hungry eat"],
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
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/g/goodmorning.htm",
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
    referenceUrl: "https://www.lifeprint.com/asl101/pages-signs/h/howareyou.htm",
    referenceLabel: "Lifeprint: HOW ARE YOU",
  },
];

export function getSignById(id: string): StarterSign | undefined {
  return STARTER_SIGNS.find((sign) => sign.id === id);
}

export function isStarterSignId(id: string): boolean {
  return STARTER_SIGNS.some((sign) => sign.id === id);
}
