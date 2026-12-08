export const cities = {
  singapore: "Singapore",
  "new-york": "New York City",
  chicago: "Chicago",
} as const;

export const eventTypeLabels = {
  "author-events": "Author events",
  "book-clubs": "Book clubs",
  readings: "Readings",
  "poetry-open-mic": "Poetry & open mic",
  "kids-storytime": "Kids & storytime",
  workshops: "Workshops",
  "community-fundraisers": "Community & fundraisers",
  other: "Other",
} as const;

export type City = keyof typeof cities;
export type EventType = keyof typeof eventTypeLabels;

export type SampleEvent = {
  id: string;
  city: City;
  store: string;
  neighborhood: string;
  title: string;
  types: EventType[];
  daysFromNow: number;
  time: string;
  emoji: string;
};

// Keep the same fictional events as the original static Events page.
export const sampleEvents: SampleEvent[] = [
  { id: "sg-reading", city: "singapore", store: "The Paper Garden (sample)", neighborhood: "Tiong Bahru", title: "Pages After Hours: a neighborhood reading", types: ["readings"], daysFromNow: 2, time: "6:30 PM", emoji: "📖" },
  { id: "sg-club", city: "singapore", store: "Moonlit Pages (sample)", neighborhood: "Kampong Glam", title: "The Plot Thickens: book club night", types: ["book-clubs"], daysFromNow: 8, time: "7:00 PM", emoji: "🗣️" },
  { id: "sg-storytime", city: "singapore", store: "Little Comet Books (sample)", neighborhood: "Bras Basah", title: "Little readers, big adventures", types: ["kids-storytime"], daysFromNow: 15, time: "11:00 AM", emoji: "🧸" },
  { id: "sg-fundraiser", city: "singapore", store: "Moonlit Pages (sample)", neighborhood: "Kampong Glam", title: "Books for all: neighborhood library fundraiser", types: ["community-fundraisers"], daysFromNow: 11, time: "5:00 PM", emoji: "🤝" },
  { id: "ny-signing", city: "new-york", store: "Paper Moon Books (sample)", neighborhood: "East Village", title: "Meet the author: stories from the city", types: ["author-events"], daysFromNow: 1, time: "6:00 PM", emoji: "✍️" },
  { id: "ny-zines", city: "new-york", store: "Orbit & Oak (sample)", neighborhood: "Brooklyn", title: "Tiny Press, Big Ideas: zine-making hangout", types: ["workshops"], daysFromNow: 6, time: "2:00 PM", emoji: "📰" },
  { id: "ny-club", city: "new-york", store: "The Story Nook (sample)", neighborhood: "Upper West Side", title: "A cozy Sunday story circle", types: ["book-clubs"], daysFromNow: 12, time: "4:00 PM", emoji: "☕" },
  { id: "chi-reading", city: "chicago", store: "North Star Books (sample)", neighborhood: "Andersonville", title: "Local voices: an open-mic reading", types: ["readings", "poetry-open-mic"], daysFromNow: 3, time: "7:00 PM", emoji: "🎤" },
  { id: "chi-club", city: "chicago", store: "Softcover Social (sample)", neighborhood: "Wicker Park", title: "Read it, loved it, pass it on", types: ["book-clubs"], daysFromNow: 9, time: "6:30 PM", emoji: "💬" },
  { id: "chi-signing", city: "chicago", store: "Sunbeam Storyshop (sample)", neighborhood: "Logan Square", title: "Picture books & doodles with a local illustrator", types: ["kids-storytime"], daysFromNow: 18, time: "10:30 AM", emoji: "🎨" },
  { id: "chi-film", city: "chicago", store: "North Star Books (sample)", neighborhood: "Andersonville", title: "From page to screen: neighborhood film night", types: ["other"], daysFromNow: 5, time: "6:00 PM", emoji: "🎬" },
];
