import type { QuizDifficulty } from '../types/quiz.ts';

export interface StarredMoviePair {
  actorId: string;
  actor: string;
  wikiSlug: string;
  movie: string;
  year: number;
  role: string;
  fallbackPalette: [string, string];
  initials: string;
}

export interface RawStarredQuestion {
  difficulty: QuizDifficulty;
  prompt: string;
  /** 4 unique actorId references into STARRED_MOVIE_PAIRS */
  pairIds: [string, string, string, string];
  fact: string;
}

/**
 * 40 unique Actor/Actress <-> Movie combinations.
 * Every actor name and every movie title is strictly unique across all 40 entries.
 */
export const STARRED_MOVIE_PAIRS: readonly StarredMoviePair[] = [
  // Set 1: Classic Hollywood Legends
  {
    actorId: 'tom-hanks',
    actor: 'Tom Hanks',
    wikiSlug: 'Tom_Hanks',
    movie: 'Forrest Gump',
    year: 1994,
    role: 'Forrest Gump',
    fallbackPalette: ['#2E3B55', '#171E2E'],
    initials: 'TH',
  },
  {
    actorId: 'sigourney-weaver',
    actor: 'Sigourney Weaver',
    wikiSlug: 'Sigourney_Weaver',
    movie: 'Alien',
    year: 1979,
    role: 'Ellen Ripley',
    fallbackPalette: ['#1E3A4C', '#0E1C26'],
    initials: 'SW',
  },
  {
    actorId: 'harrison-ford',
    actor: 'Harrison Ford',
    wikiSlug: 'Harrison_Ford',
    movie: 'Raiders of the Lost Ark',
    year: 1981,
    role: 'Indiana Jones',
    fallbackPalette: ['#4A3520', '#21170E'],
    initials: 'HF',
  },
  {
    actorId: 'julia-roberts',
    actor: 'Julia Roberts',
    wikiSlug: 'Julia_Roberts',
    movie: 'Pretty Woman',
    year: 1990,
    role: 'Vivian Ward',
    fallbackPalette: ['#542636', '#261018'],
    initials: 'JR',
  },

  // Set 2: 1990s Blockbuster Icons
  {
    actorId: 'leonardo-dicaprio',
    actor: 'Leonardo DiCaprio',
    wikiSlug: 'Leonardo_DiCaprio',
    movie: 'Titanic',
    year: 1997,
    role: 'Jack Dawson',
    fallbackPalette: ['#1E3952', '#0E1B28'],
    initials: 'LD',
  },
  {
    actorId: 'keanu-reeves',
    actor: 'Keanu Reeves',
    wikiSlug: 'Keanu_Reeves',
    movie: 'The Matrix',
    year: 1999,
    role: 'Neo',
    fallbackPalette: ['#1B3B2B', '#0C1A13'],
    initials: 'KR',
  },
  {
    actorId: 'jodie-foster',
    actor: 'Jodie Foster',
    wikiSlug: 'Jodie_Foster',
    movie: 'The Silence of the Lambs',
    year: 1991,
    role: 'Clarice Starling',
    fallbackPalette: ['#3A2C45', '#1A1320'],
    initials: 'JF',
  },
  {
    actorId: 'arnold-schwarzenegger',
    actor: 'Arnold Schwarzenegger',
    wikiSlug: 'Arnold_Schwarzenegger',
    movie: 'Terminator 2: Judgment Day',
    year: 1991,
    role: 'The T-800',
    fallbackPalette: ['#374151', '#151922'],
    initials: 'AS',
  },

  // Set 3: Modern Fantasy & Franchise Heroes
  {
    actorId: 'daniel-radcliffe',
    actor: 'Daniel Radcliffe',
    wikiSlug: 'Daniel_Radcliffe',
    movie: "Harry Potter and the Sorcerer's Stone",
    year: 2001,
    role: 'Harry Potter',
    fallbackPalette: ['#4C232A', '#210F13'],
    initials: 'DR',
  },
  {
    actorId: 'elijah-wood',
    actor: 'Elijah Wood',
    wikiSlug: 'Elijah_Wood',
    movie: 'The Lord of the Rings: The Fellowship of the Ring',
    year: 2001,
    role: 'Frodo Baggins',
    fallbackPalette: ['#2D422A', '#131D12'],
    initials: 'EW',
  },
  {
    actorId: 'jennifer-lawrence',
    actor: 'Jennifer Lawrence',
    wikiSlug: 'Jennifer_Lawrence',
    movie: 'The Hunger Games',
    year: 2012,
    role: 'Katniss Everdeen',
    fallbackPalette: ['#52321E', '#24150C'],
    initials: 'JL',
  },
  {
    actorId: 'robert-downey-jr',
    actor: 'Robert Downey Jr.',
    wikiSlug: 'Robert_Downey_Jr.',
    movie: 'Iron Man',
    year: 2008,
    role: 'Tony Stark',
    fallbackPalette: ['#5C2222', '#260E0E'],
    initials: 'RD',
  },

  // Set 4: Acclaimed Dramatic Powerhouses
  {
    actorId: 'meryl-streep',
    actor: 'Meryl Streep',
    wikiSlug: 'Meryl_Streep',
    movie: 'The Devil Wears Prada',
    year: 2006,
    role: 'Miranda Priestly',
    fallbackPalette: ['#4A243B', '#200F19'],
    initials: 'MS',
  },
  {
    actorId: 'denzel-washington',
    actor: 'Denzel Washington',
    wikiSlug: 'Denzel_Washington',
    movie: 'Training Day',
    year: 2001,
    role: 'Alonzo Harris',
    fallbackPalette: ['#3A3422', '#1A170E'],
    initials: 'DW',
  },
  {
    actorId: 'natalie-portman',
    actor: 'Natalie Portman',
    wikiSlug: 'Natalie_Portman',
    movie: 'Black Swan',
    year: 2010,
    role: 'Nina Sayers',
    fallbackPalette: ['#2E2B42', '#14121F'],
    initials: 'NP',
  },
  {
    actorId: 'russell-crowe',
    actor: 'Russell Crowe',
    wikiSlug: 'Russell_Crowe',
    movie: 'Gladiator',
    year: 2000,
    role: 'Maximus Decimus Meridius',
    fallbackPalette: ['#4E3721', '#22170D'],
    initials: 'RC',
  },

  // Set 5: High-Octane Action & Adventure Stars
  {
    actorId: 'tom-cruise',
    actor: 'Tom Cruise',
    wikiSlug: 'Tom_Cruise',
    movie: 'Top Gun',
    year: 1986,
    role: 'Pete "Maverick" Mitchell',
    fallbackPalette: ['#223854', '#0F1A28'],
    initials: 'TC',
  },
  {
    actorId: 'uma-thurman',
    actor: 'Uma Thurman',
    wikiSlug: 'Uma_Thurman',
    movie: 'Kill Bill: Vol. 1',
    year: 2003,
    role: 'Beatrix Kiddo',
    fallbackPalette: ['#5B4616', '#261D09'],
    initials: 'UT',
  },
  {
    actorId: 'johnny-depp',
    actor: 'Johnny Depp',
    wikiSlug: 'Johnny_Depp',
    movie: 'Pirates of the Caribbean: The Curse of the Black Pearl',
    year: 2003,
    role: 'Captain Jack Sparrow',
    fallbackPalette: ['#223F47', '#0F1D21'],
    initials: 'JD',
  },
  {
    actorId: 'charlize-theron',
    actor: 'Charlize Theron',
    wikiSlug: 'Charlize_Theron',
    movie: 'Mad Max: Fury Road',
    year: 2015,
    role: 'Imperator Furiosa',
    fallbackPalette: ['#5A2E1B', '#26130B'],
    initials: 'CT',
  },

  // Set 6: Modern Oscar & Box-Office Sensations
  {
    actorId: 'cillian-murphy',
    actor: 'Cillian Murphy',
    wikiSlug: 'Cillian_Murphy',
    movie: 'Oppenheimer',
    year: 2023,
    role: 'J. Robert Oppenheimer',
    fallbackPalette: ['#522A1B', '#21110B'],
    initials: 'CM',
  },
  {
    actorId: 'margot-robbie',
    actor: 'Margot Robbie',
    wikiSlug: 'Margot_Robbie',
    movie: 'Barbie',
    year: 2023,
    role: 'Barbie',
    fallbackPalette: ['#63244A', '#290E1E'],
    initials: 'MR',
  },
  {
    actorId: 'joaquin-phoenix',
    actor: 'Joaquin Phoenix',
    wikiSlug: 'Joaquin_Phoenix',
    movie: 'Joker',
    year: 2019,
    role: 'Arthur Fleck',
    fallbackPalette: ['#4E2326', '#210E10'],
    initials: 'JP',
  },
  {
    actorId: 'emma-stone',
    actor: 'Emma Stone',
    wikiSlug: 'Emma_Stone',
    movie: 'La La Land',
    year: 2016,
    role: 'Mia Dolan',
    fallbackPalette: ['#2C2F59', '#131429'],
    initials: 'ES',
  },

  // Set 7: Beloved Comedy & Feel-Good Classics
  {
    actorId: 'jim-carrey',
    actor: 'Jim Carrey',
    wikiSlug: 'Jim_Carrey',
    movie: 'The Truman Show',
    year: 1998,
    role: 'Truman Burbank',
    fallbackPalette: ['#1F4259', '#0E1F2B'],
    initials: 'JC',
  },
  {
    actorId: 'robin-williams',
    actor: 'Robin Williams',
    wikiSlug: 'Robin_Williams',
    movie: 'Dead Poets Society',
    year: 1989,
    role: 'John Keating',
    fallbackPalette: ['#423624', '#1C170F'],
    initials: 'RW',
  },
  {
    actorId: 'reese-witherspoon',
    actor: 'Reese Witherspoon',
    wikiSlug: 'Reese_Witherspoon',
    movie: 'Legally Blonde',
    year: 2001,
    role: 'Elle Woods',
    fallbackPalette: ['#5E2846', '#29111E'],
    initials: 'RW',
  },
  {
    actorId: 'bill-murray',
    actor: 'Bill Murray',
    wikiSlug: 'Bill_Murray',
    movie: 'Groundhog Day',
    year: 1993,
    role: 'Phil Connors',
    fallbackPalette: ['#334155', '#151B24'],
    initials: 'BM',
  },

  // Set 8: Crime, Prestige & Cult Favorites
  {
    actorId: 'al-pacino',
    actor: 'Al Pacino',
    wikiSlug: 'Al_Pacino',
    movie: 'Scarface',
    year: 1983,
    role: 'Tony Montana',
    fallbackPalette: ['#542126', '#240E10'],
    initials: 'AP',
  },
  {
    actorId: 'scarlett-johansson',
    actor: 'Scarlett Johansson',
    wikiSlug: 'Scarlett_Johansson',
    movie: 'Lost in Translation',
    year: 2003,
    role: 'Charlotte',
    fallbackPalette: ['#3E294D', '#1B1121'],
    initials: 'SJ',
  },
  {
    actorId: 'morgan-freeman',
    actor: 'Morgan Freeman',
    wikiSlug: 'Morgan_Freeman',
    movie: 'The Shawshank Redemption',
    year: 1994,
    role: 'Ellis "Red" Redding',
    fallbackPalette: ['#2E3B4A', '#131921'],
    initials: 'MF',
  },
  {
    actorId: 'kate-winslet',
    actor: 'Kate Winslet',
    wikiSlug: 'Kate_Winslet',
    movie: 'Eternal Sunshine of the Spotless Mind',
    year: 2004,
    role: 'Clementine Kruczynski',
    fallbackPalette: ['#1E454D', '#0D1E21'],
    initials: 'KW',
  },

  // Set 9: Contemporary Auteur Standouts
  {
    actorId: 'timothee-chalamet',
    actor: 'Timothée Chalamet',
    wikiSlug: 'Timoth%C3%A9e_Chalamet',
    movie: 'Dune',
    year: 2021,
    role: 'Paul Atreides',
    fallbackPalette: ['#593E22', '#261A0E'],
    initials: 'TC',
  },
  {
    actorId: 'michelle-yeoh',
    actor: 'Michelle Yeoh',
    wikiSlug: 'Michelle_Yeoh',
    movie: 'Everything Everywhere All at Once',
    year: 2022,
    role: 'Evelyn Quan Wang',
    fallbackPalette: ['#422652', '#1B0F24'],
    initials: 'MY',
  },
  {
    actorId: 'ryan-gosling',
    actor: 'Ryan Gosling',
    wikiSlug: 'Ryan_Gosling',
    movie: 'Drive',
    year: 2011,
    role: 'Driver',
    fallbackPalette: ['#4A2444', '#1F0E1C'],
    initials: 'RG',
  },
  {
    actorId: 'lupita-nyongo',
    actor: "Lupita Nyong'o",
    wikiSlug: 'Lupita_Nyong%27o',
    movie: 'Us',
    year: 2019,
    role: 'Adelaide Wilson / Red',
    fallbackPalette: ['#5C1F28', '#260C10'],
    initials: 'LN',
  },

  // Set 10: Screen Legends Across the Decades
  {
    actorId: 'anthony-hopkins',
    actor: 'Anthony Hopkins',
    wikiSlug: 'Anthony_Hopkins',
    movie: 'The Father',
    year: 2020,
    role: 'Anthony',
    fallbackPalette: ['#2E394A', '#131821'],
    initials: 'AH',
  },
  {
    actorId: 'audrey-hepburn',
    actor: 'Audrey Hepburn',
    wikiSlug: 'Audrey_Hepburn',
    movie: "Breakfast at Tiffany's",
    year: 1961,
    role: 'Holly Golightly',
    fallbackPalette: ['#1E4A4B', '#0D2121'],
    initials: 'AH',
  },
  {
    actorId: 'jack-nicholson',
    actor: 'Jack Nicholson',
    wikiSlug: 'Jack_Nicholson',
    movie: 'The Shining',
    year: 1980,
    role: 'Jack Torrance',
    fallbackPalette: ['#4F2A1E', '#21110C'],
    initials: 'JN',
  },
  {
    actorId: 'viola-davis',
    actor: 'Viola Davis',
    wikiSlug: 'Viola_Davis',
    movie: 'Fences',
    year: 2016,
    role: 'Rose Maxson',
    fallbackPalette: ['#453124', '#1C140E'],
    initials: 'VD',
  },
] as const;

export const STARRED_MOVIE_PAIR_BY_ID: ReadonlyMap<string, StarredMoviePair> = new Map(
  STARRED_MOVIE_PAIRS.map((pair) => [pair.actorId, pair])
);

/**
 * 10 distinct "Starred in this Movie" questions combining all 40 unique Actor/Actress <-> Movie pairs.
 * Every set of 4 has been verified to have zero duplicate actors and zero co-star overlap across the 4 movies.
 */
export const STARRED_IN_MOVIE_QUESTIONS: RawStarredQuestion[] = [
  {
    difficulty: 'Easy',
    prompt: 'Match each classic Hollywood icon to the film they starred in.',
    pairIds: ['tom-hanks', 'sigourney-weaver', 'harrison-ford', 'julia-roberts'],
    fact: 'Tom Hanks won Best Actor for Forrest Gump, Sigourney Weaver defined sci-fi heroism in Alien, Harrison Ford debuted Indiana Jones in Raiders of the Lost Ark, and Julia Roberts broke out globally in Pretty Woman.',
  },
  {
    difficulty: 'Easy',
    prompt: 'Match each 1990s box-office star to their defining blockbuster.',
    pairIds: ['leonardo-dicaprio', 'keanu-reeves', 'jodie-foster', 'arnold-schwarzenegger'],
    fact: 'Leonardo DiCaprio starred in Titanic (1997), Keanu Reeves led The Matrix (1999), Jodie Foster won Best Actress for The Silence of the Lambs (1991), and Arnold Schwarzenegger returned in Terminator 2 (1991).',
  },
  {
    difficulty: 'Easy',
    prompt: 'Match each franchise lead to the blockbuster world they anchored.',
    pairIds: ['daniel-radcliffe', 'elijah-wood', 'jennifer-lawrence', 'robert-downey-jr'],
    fact: 'Daniel Radcliffe launched Harry Potter, Elijah Wood carried the One Ring in The Fellowship of the Ring, Jennifer Lawrence led The Hunger Games, and Robert Downey Jr. kicked off the MCU in Iron Man.',
  },
  {
    difficulty: 'Medium',
    prompt: 'Match each Academy Award winner to their unforgettable dramatic role.',
    pairIds: ['meryl-streep', 'denzel-washington', 'natalie-portman', 'russell-crowe'],
    fact: 'Meryl Streep commanded Runway in The Devil Wears Prada, while Denzel Washington (Training Day), Natalie Portman (Black Swan), and Russell Crowe (Gladiator) all won Oscars for these performances.',
  },
  {
    difficulty: 'Easy',
    prompt: 'Match each action and adventure superstar to their signature movie.',
    pairIds: ['tom-cruise', 'uma-thurman', 'johnny-depp', 'charlize-theron'],
    fact: 'Tom Cruise soared as Maverick in Top Gun, Uma Thurman wielded a Hattori Hanzo sword in Kill Bill: Vol. 1, Johnny Depp debuted Jack Sparrow in Pirates of the Caribbean, and Charlize Theron drove Mad Max: Fury Road.',
  },
  {
    difficulty: 'Medium',
    prompt: 'Match each acclaimed 21st-century lead to their headline-making film.',
    pairIds: ['cillian-murphy', 'margot-robbie', 'joaquin-phoenix', 'emma-stone'],
    fact: 'Cillian Murphy (Oppenheimer), Joaquin Phoenix (Joker), and Emma Stone (La La Land) each won Best Actor or Actress Oscars, while Margot Robbie produced and starred in 2023’s global phenomenon Barbie.',
  },
  {
    difficulty: 'Medium',
    prompt: 'Match each beloved star to their classic comedy or dramedy.',
    pairIds: ['jim-carrey', 'robin-williams', 'reese-witherspoon', 'bill-murray'],
    fact: 'Jim Carrey starred in The Truman Show, Robin Williams inspired students in Dead Poets Society, Reese Witherspoon charmed audiences in Legally Blonde, and Bill Murray relived February 2nd in Groundhog Day.',
  },
  {
    difficulty: 'Medium',
    prompt: 'Match each acclaimed performer to their iconic drama or cult favorite.',
    pairIds: ['al-pacino', 'scarlett-johansson', 'morgan-freeman', 'kate-winslet'],
    fact: 'Al Pacino led Scarface, Scarlett Johansson starred in Sofia Coppola’s Lost in Translation, Morgan Freeman narrated and starred in The Shawshank Redemption, and Kate Winslet lit up Eternal Sunshine of the Spotless Mind.',
  },
  {
    difficulty: 'Hard',
    prompt: 'Match each modern cinema standout to their critically acclaimed role.',
    pairIds: ['timothee-chalamet', 'michelle-yeoh', 'ryan-gosling', 'lupita-nyongo'],
    fact: 'Timothée Chalamet portrayed Paul Atreides in Dune, Michelle Yeoh won Best Actress for Everything Everywhere All at Once, Ryan Gosling fronted Drive, and Lupita Nyong’o pulled double duty in Jordan Peele’s Us.',
  },
  {
    difficulty: 'Hard',
    prompt: 'Match each screen legend to their landmark movie performance.',
    pairIds: ['anthony-hopkins', 'audrey-hepburn', 'jack-nicholson', 'viola-davis'],
    fact: 'Anthony Hopkins won his second Oscar for The Father, Audrey Hepburn became a style icon in Breakfast at Tiffany’s, Jack Nicholson terrorized the Overlook Hotel in The Shining, and Viola Davis won an Oscar for Fences.',
  },
];
