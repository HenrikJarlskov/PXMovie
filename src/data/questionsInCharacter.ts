import type { QuizDifficulty } from '../types/quiz.ts';

export interface RawInCharacterOption {
  character: string;
  playedByActor: boolean;
  /** Shown on reveal: movie title + year if played, or who actually played the role if decoy */
  note: string;
}

export interface RawInCharacterQuestion {
  actorId: string;
  actorName: string;
  wikiSlug: string;
  fallbackPalette: [string, string];
  initials: string;
  difficulty: QuizDifficulty;
  prompt: string;
  items: [
    RawInCharacterOption,
    RawInCharacterOption,
    RawInCharacterOption,
    RawInCharacterOption,
  ];
  fact: string;
}

/**
 * 25 fact-checked "In Character" questions.
 * Each features a well-known actor/actress with their portrait and 4 character options,
 * where anywhere from 1 to 4 of the options are characters they actually played:
 * - 5 questions with 1 correct character
 * - 8 questions with 2 correct characters
 * - 7 questions with 3 correct characters
 * - 5 questions with all 4 correct characters
 */
export const IN_CHARACTER_QUESTIONS: RawInCharacterQuestion[] = [
  // 1. Tom Hanks (3 correct)
  {
    actorId: 'ic-tom-hanks',
    actorName: 'Tom Hanks',
    wikiSlug: 'Tom_Hanks',
    fallbackPalette: ['#2E3B55', '#171E2E'],
    initials: 'TH',
    difficulty: 'Easy',
    prompt: 'Check every character that Tom Hanks has played on screen:',
    items: [
      { character: 'Forrest Gump', playedByActor: true, note: 'Forrest Gump (1994)' },
      { character: 'Sheriff Woody', playedByActor: true, note: 'Toy Story (1995)' },
      { character: 'Chuck Noland', playedByActor: true, note: 'Cast Away (2000)' },
      { character: 'Buzz Lightyear', playedByActor: false, note: 'Voiced by Tim Allen in Toy Story' },
    ],
    fact: 'Tom Hanks won his second consecutive Best Actor Oscar for Forrest Gump (1994) and voiced Sheriff Woody across the Toy Story franchise—while Tim Allen voiced Buzz Lightyear.',
  },
  // 2. Meryl Streep (3 correct)
  {
    actorId: 'ic-meryl-streep',
    actorName: 'Meryl Streep',
    wikiSlug: 'Meryl_Streep',
    fallbackPalette: ['#4A2538', '#1F0F18'],
    initials: 'MS',
    difficulty: 'Easy',
    prompt: 'Check every character that Meryl Streep has portrayed in film:',
    items: [
      { character: 'Miranda Priestly', playedByActor: true, note: 'The Devil Wears Prada (2006)' },
      { character: 'Donna Sheridan', playedByActor: true, note: 'Mamma Mia! (2008)' },
      { character: 'Margaret Thatcher', playedByActor: true, note: 'The Iron Lady (2011)' },
      { character: 'Clarice Starling', playedByActor: false, note: 'Played by Jodie Foster in The Silence of the Lambs' },
    ],
    fact: 'Meryl Streep holds the all-time record for the most Academy Award acting nominations (21), winning her third Oscar for playing Margaret Thatcher in The Iron Lady (2011).',
  },
  // 3. Leonardo DiCaprio (ALL 4 correct)
  {
    actorId: 'ic-leonardo-dicaprio',
    actorName: 'Leonardo DiCaprio',
    wikiSlug: 'Leonardo_DiCaprio',
    fallbackPalette: ['#1E3952', '#0E1B28'],
    initials: 'LD',
    difficulty: 'Medium',
    prompt: 'Check every character that Leonardo DiCaprio has played:',
    items: [
      { character: 'Jack Dawson', playedByActor: true, note: 'Titanic (1997)' },
      { character: 'Dom Cobb', playedByActor: true, note: 'Inception (2010)' },
      { character: 'Jordan Belfort', playedByActor: true, note: 'The Wolf of Wall Street (2013)' },
      { character: 'Hugh Glass', playedByActor: true, note: 'The Revenant (2015)' },
    ],
    fact: 'All four! Leonardo DiCaprio played every single one of these roles, finally winning his Best Actor Academy Award for portraying frontiersman Hugh Glass in The Revenant (2015).',
  },
  // 4. Harrison Ford (3 correct)
  {
    actorId: 'ic-harrison-ford',
    actorName: 'Harrison Ford',
    wikiSlug: 'Harrison_Ford',
    fallbackPalette: ['#4A3520', '#21170E'],
    initials: 'HF',
    difficulty: 'Easy',
    prompt: 'Check every character that Harrison Ford has played in cinema:',
    items: [
      { character: 'Han Solo', playedByActor: true, note: 'Star Wars (1977)' },
      { character: 'Indiana Jones', playedByActor: true, note: 'Raiders of the Lost Ark (1981)' },
      { character: 'Rick Deckard', playedByActor: true, note: 'Blade Runner (1982)' },
      { character: 'Luke Skywalker', playedByActor: false, note: 'Played by Mark Hamill in Star Wars' },
    ],
    fact: 'Within a single five-year stretch (1977–1982), Harrison Ford originated three of cinema’s greatest icons: Han Solo, Indiana Jones, and Rick Deckard.',
  },
  // 5. Scarlett Johansson (2 correct)
  {
    actorId: 'ic-scarlett-johansson',
    actorName: 'Scarlett Johansson',
    wikiSlug: 'Scarlett_Johansson',
    fallbackPalette: ['#4F2330', '#200E14'],
    initials: 'SJ',
    difficulty: 'Easy',
    prompt: 'Check every character that Scarlett Johansson has portrayed:',
    items: [
      { character: 'Natasha Romanoff / Black Widow', playedByActor: true, note: 'Iron Man 2 (2010) & The Avengers' },
      { character: 'Charlotte', playedByActor: true, note: 'Lost in Translation (2003)' },
      { character: 'Wanda Maximoff / Scarlet Witch', playedByActor: false, note: 'Played by Elizabeth Olsen in the MCU' },
      { character: 'Katniss Everdeen', playedByActor: false, note: 'Played by Jennifer Lawrence in The Hunger Games' },
    ],
    fact: 'Scarlett Johansson won a BAFTA Award for playing Charlotte in Sofia Coppola’s Lost in Translation (2003) and portrayed Natasha Romanoff across nine Marvel Cinematic Universe films.',
  },
  // 6. Johnny Depp (ALL 4 correct)
  {
    actorId: 'ic-johnny-depp',
    actorName: 'Johnny Depp',
    wikiSlug: 'Johnny_Depp',
    fallbackPalette: ['#3A2844', '#18101D'],
    initials: 'JD',
    difficulty: 'Medium',
    prompt: 'Check every character that Johnny Depp has brought to life on screen:',
    items: [
      { character: 'Captain Jack Sparrow', playedByActor: true, note: 'Pirates of the Caribbean (2003)' },
      { character: 'Edward Scissorhands', playedByActor: true, note: 'Edward Scissorhands (1990)' },
      { character: 'Willy Wonka', playedByActor: true, note: 'Charlie and the Chocolate Factory (2005)' },
      { character: 'Sweeney Todd', playedByActor: true, note: 'Sweeney Todd (2007)' },
    ],
    fact: 'All four! Johnny Depp collaborated with director Tim Burton on Edward Scissorhands, Charlie and the Chocolate Factory, and Sweeney Todd, and earned Oscar nominations for Jack Sparrow and Sweeney Todd.',
  },
  // 7. Robert Downey Jr. (3 correct)
  {
    actorId: 'ic-robert-downey-jr',
    actorName: 'Robert Downey Jr.',
    wikiSlug: 'Robert_Downey_Jr.',
    fallbackPalette: ['#522320', '#220E0D'],
    initials: 'RD',
    difficulty: 'Easy',
    prompt: 'Check every character that Robert Downey Jr. has played:',
    items: [
      { character: 'Tony Stark / Iron Man', playedByActor: true, note: 'Iron Man (2008)' },
      { character: 'Sherlock Holmes', playedByActor: true, note: 'Sherlock Holmes (2009)' },
      { character: 'Lewis Strauss', playedByActor: true, note: 'Oppenheimer (2023)' },
      { character: 'Doctor Stephen Strange', playedByActor: false, note: 'Played by Benedict Cumberbatch in Doctor Strange' },
    ],
    fact: 'Robert Downey Jr. won the Academy Award for Best Supporting Actor for playing Lewis Strauss in Oppenheimer (2023) and a Golden Globe for playing Sherlock Holmes (2009).',
  },
  // 8. Sigourney Weaver (2 correct)
  {
    actorId: 'ic-sigourney-weaver',
    actorName: 'Sigourney Weaver',
    wikiSlug: 'Sigourney_Weaver',
    fallbackPalette: ['#1E3A4C', '#0E1C26'],
    initials: 'SW',
    difficulty: 'Easy',
    prompt: 'Check every character that Sigourney Weaver has played:',
    items: [
      { character: 'Ellen Ripley', playedByActor: true, note: 'Alien (1979)' },
      { character: 'Dana Barrett', playedByActor: true, note: 'Ghostbusters (1984)' },
      { character: 'Sarah Connor', playedByActor: false, note: 'Played by Linda Hamilton in The Terminator' },
      { character: 'Princess Leia Organa', playedByActor: false, note: 'Played by Carrie Fisher in Star Wars' },
    ],
    fact: 'Sigourney Weaver earned a landmark Best Actress Oscar nomination for playing Ellen Ripley in Aliens (1986) and starred as cellist Dana Barrett in Ghostbusters (1984).',
  },
  // 9. Keanu Reeves (3 correct)
  {
    actorId: 'ic-keanu-reeves',
    actorName: 'Keanu Reeves',
    wikiSlug: 'Keanu_Reeves',
    fallbackPalette: ['#1B3B2B', '#0C1A13'],
    initials: 'KR',
    difficulty: 'Easy',
    prompt: 'Check every character that Keanu Reeves has played in movies:',
    items: [
      { character: 'Neo / Thomas Anderson', playedByActor: true, note: 'The Matrix (1999)' },
      { character: 'John Wick', playedByActor: true, note: 'John Wick (2014)' },
      { character: 'Jack Traven', playedByActor: true, note: 'Speed (1994)' },
      { character: 'John McClane', playedByActor: false, note: 'Played by Bruce Willis in Die Hard' },
    ],
    fact: 'Keanu Reeves became an action-cinema legend across three different decades with LAPD officer Jack Traven in Speed (1994), Neo in The Matrix (1999), and John Wick (2014).',
  },
  // 10. Cate Blanchett (3 correct)
  {
    actorId: 'ic-cate-blanchett',
    actorName: 'Cate Blanchett',
    wikiSlug: 'Cate_Blanchett',
    fallbackPalette: ['#253D40', '#0F1B1D'],
    initials: 'CB',
    difficulty: 'Medium',
    prompt: 'Check every character that Cate Blanchett has played:',
    items: [
      { character: 'Galadriel', playedByActor: true, note: 'The Lord of the Rings (2001)' },
      { character: 'Hela', playedByActor: true, note: 'Thor: Ragnarok (2017)' },
      { character: 'Lydia Tár', playedByActor: true, note: 'Tár (2022)' },
      { character: 'Arwen', playedByActor: false, note: 'Played by Liv Tyler in The Lord of the Rings' },
    ],
    fact: 'Cate Blanchett portrayed Elven queen Galadriel in six Middle-earth films, Asgardian goddess Hela in Thor: Ragnarok (2017), and conductor Lydia Tár (winning the Volpi Cup at Venice).',
  },
  // 11. Morgan Freeman (2 correct)
  {
    actorId: 'ic-morgan-freeman',
    actorName: 'Morgan Freeman',
    wikiSlug: 'Morgan_Freeman',
    fallbackPalette: ['#3F3424', '#1B160F'],
    initials: 'MF',
    difficulty: 'Easy',
    prompt: 'Check every character that Morgan Freeman has played:',
    items: [
      { character: 'Ellis "Red" Redding', playedByActor: true, note: 'The Shawshank Redemption (1994)' },
      { character: 'Lucius Fox', playedByActor: true, note: 'The Dark Knight Trilogy (2005–2012)' },
      { character: 'Morpheus', playedByActor: false, note: 'Played by Laurence Fishburne in The Matrix' },
      { character: 'Nick Fury', playedByActor: false, note: 'Played by Samuel L. Jackson in the MCU' },
    ],
    fact: 'Morgan Freeman received a Best Actor Oscar nomination as Ellis "Red" Redding in The Shawshank Redemption (1994) and played Wayne Enterprises CEO Lucius Fox in all three Nolan Batman films.',
  },
  // 12. Natalie Portman (ALL 4 correct)
  {
    actorId: 'ic-natalie-portman',
    actorName: 'Natalie Portman',
    wikiSlug: 'Natalie_Portman',
    fallbackPalette: ['#422646', '#1B0F1D'],
    initials: 'NP',
    difficulty: 'Medium',
    prompt: 'Check every character that Natalie Portman has played on screen:',
    items: [
      { character: 'Padmé Amidala', playedByActor: true, note: 'Star Wars Prequel Trilogy (1999–2005)' },
      { character: 'Nina Sayers', playedByActor: true, note: 'Black Swan (2010)' },
      { character: 'Jane Foster', playedByActor: true, note: 'Thor (2011) & Thor: Love and Thunder' },
      { character: 'Evey Hammond', playedByActor: true, note: 'V for Vendetta (2005)' },
    ],
    fact: 'All four! Natalie Portman shaved her head on camera to play Evey Hammond in V for Vendetta (2005) and won the Best Actress Oscar for her tour-de-force turn as Nina Sayers in Black Swan (2010).',
  },
  // 13. Brad Pitt (2 correct)
  {
    actorId: 'ic-brad-pitt',
    actorName: 'Brad Pitt',
    wikiSlug: 'Brad_Pitt',
    fallbackPalette: ['#4B3221', '#1F140D'],
    initials: 'BP',
    difficulty: 'Easy',
    prompt: 'Check every character that Brad Pitt has portrayed:',
    items: [
      { character: 'Tyler Durden', playedByActor: true, note: 'Fight Club (1999)' },
      { character: 'Cliff Booth', playedByActor: true, note: 'Once Upon a Time in Hollywood (2019)' },
      { character: 'Patrick Bateman', playedByActor: false, note: 'Played by Christian Bale in American Psycho' },
      { character: 'Vincent Vega', playedByActor: false, note: 'Played by John Travolta in Pulp Fiction' },
    ],
    fact: 'Brad Pitt won his first acting Academy Award (Best Supporting Actor) for playing stuntman Cliff Booth in Quentin Tarantino’s Once Upon a Time in Hollywood (2019).',
  },
  // 14. Kate Winslet (2 correct)
  {
    actorId: 'ic-kate-winslet',
    actorName: 'Kate Winslet',
    wikiSlug: 'Kate_Winslet',
    fallbackPalette: ['#23394D', '#0E1821'],
    initials: 'KW',
    difficulty: 'Easy',
    prompt: 'Check every character that Kate Winslet has played:',
    items: [
      { character: 'Rose DeWitt Bukater', playedByActor: true, note: 'Titanic (1997)' },
      { character: 'Clementine Kruczynski', playedByActor: true, note: 'Eternal Sunshine of the Spotless Mind (2004)' },
      { character: 'Elizabeth Swann', playedByActor: false, note: 'Played by Keira Knightley in Pirates of the Caribbean' },
      { character: 'Bridget Jones', playedByActor: false, note: "Played by Renée Zellweger in Bridget Jones's Diary" },
    ],
    fact: 'Kate Winslet earned Best Actress Academy Award nominations for both Rose in Titanic (1997) and Clementine in Eternal Sunshine of the Spotless Mind (2004).',
  },
  // 15. Tom Cruise (ALL 4 correct)
  {
    actorId: 'ic-tom-cruise',
    actorName: 'Tom Cruise',
    wikiSlug: 'Tom_Cruise',
    fallbackPalette: ['#1E324B', '#0C1521'],
    initials: 'TC',
    difficulty: 'Medium',
    prompt: 'Check every character that Tom Cruise has played in film:',
    items: [
      { character: 'Ethan Hunt', playedByActor: true, note: 'Mission: Impossible (1996)' },
      { character: 'Pete "Maverick" Mitchell', playedByActor: true, note: 'Top Gun (1986)' },
      { character: 'Jerry Maguire', playedByActor: true, note: 'Jerry Maguire (1996)' },
      { character: 'Lt. Daniel Kaffee', playedByActor: true, note: 'A Few Good Men (1992)' },
    ],
    fact: 'All four! Tom Cruise played every one of these iconic roles, earning a Best Actor Oscar nomination for Jerry Maguire and anchoring the Mission: Impossible series for nearly three decades.',
  },
  // 16. Emma Stone (2 correct)
  {
    actorId: 'ic-emma-stone',
    actorName: 'Emma Stone',
    wikiSlug: 'Emma_Stone',
    fallbackPalette: ['#4A2940', '#1E101A'],
    initials: 'ES',
    difficulty: 'Easy',
    prompt: 'Check every character that Emma Stone has portrayed:',
    items: [
      { character: 'Mia Dolan', playedByActor: true, note: 'La La Land (2016)' },
      { character: 'Bella Baxter', playedByActor: true, note: 'Poor Things (2023)' },
      { character: 'Hermione Granger', playedByActor: false, note: 'Played by Emma Watson in Harry Potter' },
      { character: 'Barbie', playedByActor: false, note: 'Played by Margot Robbie in Barbie' },
    ],
    fact: 'Emma Stone won Best Actress Academy Awards for both of these roles—Mia Dolan in Damien Chazelle’s La La Land (2016) and Bella Baxter in Yorgos Lanthimos’s Poor Things (2023).',
  },
  // 17. Christian Bale (3 correct)
  {
    actorId: 'ic-christian-bale',
    actorName: 'Christian Bale',
    wikiSlug: 'Christian_Bale',
    fallbackPalette: ['#2C3344', '#12151D'],
    initials: 'CB',
    difficulty: 'Medium',
    prompt: 'Check every character that Christian Bale has played:',
    items: [
      { character: 'Bruce Wayne / Batman', playedByActor: true, note: 'The Dark Knight (2008)' },
      { character: 'Patrick Bateman', playedByActor: true, note: 'American Psycho (2000)' },
      { character: 'Ken Miles', playedByActor: true, note: 'Ford v Ferrari (2019)' },
      { character: 'Maximus Decimus Meridius', playedByActor: false, note: 'Played by Russell Crowe in Gladiator' },
    ],
    fact: 'Known for dramatic physical transformations, Christian Bale dropped roughly 70 pounds after Vice (2018) to play racing driver Ken Miles in Ford v Ferrari (2019).',
  },
  // 18. Anthony Hopkins (1 correct)
  {
    actorId: 'ic-anthony-hopkins',
    actorName: 'Anthony Hopkins',
    wikiSlug: 'Anthony_Hopkins',
    fallbackPalette: ['#3A2E2E', '#181313'],
    initials: 'AH',
    difficulty: 'Medium',
    prompt: 'Check every character that Anthony Hopkins has played:',
    items: [
      { character: 'Dr. Hannibal Lecter', playedByActor: true, note: 'The Silence of the Lambs (1991)' },
      { character: 'Gandalf', playedByActor: false, note: 'Played by Ian McKellen in The Lord of the Rings' },
      { character: 'Albus Dumbledore', playedByActor: false, note: 'Played by Richard Harris & Michael Gambon in Harry Potter' },
      { character: 'Vito Corleone', playedByActor: false, note: 'Played by Marlon Brando in The Godfather' },
    ],
    fact: 'Only one! Anthony Hopkins won the Best Actor Oscar for Dr. Hannibal Lecter in The Silence of the Lambs (1991) despite appearing on screen for only about 16 minutes.',
  },
  // 19. Jodie Foster (1 correct)
  {
    actorId: 'ic-jodie-foster',
    actorName: 'Jodie Foster',
    wikiSlug: 'Jodie_Foster',
    fallbackPalette: ['#3A2C45', '#1A1320'],
    initials: 'JF',
    difficulty: 'Medium',
    prompt: 'Check every character that Jodie Foster has played in film:',
    items: [
      { character: 'Clarice Starling', playedByActor: true, note: 'The Silence of the Lambs (1991)' },
      { character: 'Evelyn Salt', playedByActor: false, note: 'Played by Angelina Jolie in Salt' },
      { character: 'Beatrix Kiddo / The Bride', playedByActor: false, note: 'Played by Uma Thurman in Kill Bill' },
      { character: 'Trinity', playedByActor: false, note: 'Played by Carrie-Anne Moss in The Matrix' },
    ],
    fact: 'Only one! Jodie Foster won her second Best Actress Oscar for playing FBI trainee Clarice Starling in The Silence of the Lambs (1991).',
  },
  // 20. Samuel L. Jackson (ALL 4 correct)
  {
    actorId: 'ic-samuel-l-jackson',
    actorName: 'Samuel L. Jackson',
    wikiSlug: 'Samuel_L._Jackson',
    fallbackPalette: ['#3F254A', '#1A0F1F'],
    initials: 'SJ',
    difficulty: 'Medium',
    prompt: 'Check every character that Samuel L. Jackson has played:',
    items: [
      { character: 'Jules Winnfield', playedByActor: true, note: 'Pulp Fiction (1994)' },
      { character: 'Nick Fury', playedByActor: true, note: 'The Avengers (2012)' },
      { character: 'Mace Windu', playedByActor: true, note: 'Star Wars: Episode I (1999)' },
      { character: 'Lucius Best / Frozone', playedByActor: true, note: 'The Incredibles (2004)' },
    ],
    fact: 'All four! Samuel L. Jackson famously asked George Lucas for a purple lightsaber for Mace Windu so he could spot himself in the giant Geonosis battle scene.',
  },
  // 21. Hugh Jackman (2 correct)
  {
    actorId: 'ic-hugh-jackman',
    actorName: 'Hugh Jackman',
    wikiSlug: 'Hugh_Jackman',
    fallbackPalette: ['#42341F', '#1B150C'],
    initials: 'HJ',
    difficulty: 'Easy',
    prompt: 'Check every character that Hugh Jackman has portrayed:',
    items: [
      { character: 'Logan / Wolverine', playedByActor: true, note: 'X-Men (2000)' },
      { character: 'Jean Valjean', playedByActor: true, note: 'Les Misérables (2012)' },
      { character: 'Deadpool / Wade Wilson', playedByActor: false, note: 'Played by Ryan Reynolds in Deadpool' },
      { character: 'James Bond', playedByActor: false, note: 'Hugh Jackman has never played James Bond' },
    ],
    fact: 'Hugh Jackman earned his first Academy Award nomination for singing live on set as Jean Valjean in Les Misérables (2012) and has played Wolverine for over 24 years.',
  },
  // 22. Margot Robbie (2 correct)
  {
    actorId: 'ic-margot-robbie',
    actorName: 'Margot Robbie',
    wikiSlug: 'Margot_Robbie',
    fallbackPalette: ['#52243B', '#210E18'],
    initials: 'MR',
    difficulty: 'Easy',
    prompt: 'Check every character that Margot Robbie has played:',
    items: [
      { character: 'Harley Quinn', playedByActor: true, note: 'Suicide Squad (2016) & Birds of Prey' },
      { character: 'Tonya Harding', playedByActor: true, note: 'I, Tonya (2017)' },
      { character: 'Imperator Furiosa', playedByActor: false, note: 'Played by Charlize Theron & Anya Taylor-Joy in Mad Max' },
      { character: 'Gwen Stacy', playedByActor: false, note: 'Played by Emma Stone in The Amazing Spider-Man' },
    ],
    fact: 'Margot Robbie trained for months on the ice to portray Olympic figure skater Tonya Harding in I, Tonya (2017), earning her first Best Actress Academy Award nomination.',
  },
  // 23. Al Pacino (1 correct)
  {
    actorId: 'ic-al-pacino',
    actorName: 'Al Pacino',
    wikiSlug: 'Al_Pacino',
    fallbackPalette: ['#462520', '#1D0F0D'],
    initials: 'AP',
    difficulty: 'Hard',
    prompt: 'Check every character that Al Pacino has played on screen:',
    items: [
      { character: 'Michael Corleone', playedByActor: true, note: 'The Godfather (1972)' },
      { character: 'Travis Bickle', playedByActor: false, note: 'Played by Robert De Niro in Taxi Driver' },
      { character: 'Henry Hill', playedByActor: false, note: 'Played by Ray Liotta in Goodfellas' },
      { character: 'Jake LaMotta', playedByActor: false, note: 'Played by Robert De Niro in Raging Bull' },
    ],
    fact: 'Only one! While Al Pacino immortalized Michael Corleone across The Godfather trilogy, the other three iconic roles were all directed by Martin Scorsese and starred Robert De Niro or Ray Liotta.',
  },
  // 24. Julie Andrews (1 correct)
  {
    actorId: 'ic-julie-andrews',
    actorName: 'Julie Andrews',
    wikiSlug: 'Julie_Andrews',
    fallbackPalette: ['#23404B', '#0E1B20'],
    initials: 'JA',
    difficulty: 'Medium',
    prompt: 'Check every character that Julie Andrews has portrayed in movies:',
    items: [
      { character: 'Maria von Trapp', playedByActor: true, note: 'The Sound of Music (1965)' },
      { character: 'Dorothy Gale', playedByActor: false, note: 'Played by Judy Garland in The Wizard of Oz' },
      { character: 'Holly Golightly', playedByActor: false, note: "Played by Audrey Hepburn in Breakfast at Tiffany's" },
      { character: "Scarlett O'Hara", playedByActor: false, note: 'Played by Vivien Leigh in Gone with the Wind' },
    ],
    fact: 'Only one! Right after winning Best Actress for Mary Poppins (1964), Julie Andrews starred as Maria von Trapp in The Sound of Music (1965) and earned another Oscar nomination.',
  },
  // 25. Cillian Murphy (1 correct)
  {
    actorId: 'ic-cillian-murphy',
    actorName: 'Cillian Murphy',
    wikiSlug: 'Cillian_Murphy',
    fallbackPalette: ['#273647', '#10171F'],
    initials: 'CM',
    difficulty: 'Medium',
    prompt: 'Check every character that Cillian Murphy has played:',
    items: [
      { character: 'J. Robert Oppenheimer', playedByActor: true, note: 'Oppenheimer (2023)' },
      { character: 'Arthur Fleck / Joker', playedByActor: false, note: 'Played by Joaquin Phoenix in Joker' },
      { character: 'Paul Atreides', playedByActor: false, note: 'Played by Timothée Chalamet in Dune' },
      { character: 'Sherlock Holmes', playedByActor: false, note: 'Played by Robert Downey Jr. & Benedict Cumberbatch' },
    ],
    fact: 'Only one! After five previous collaborations with Christopher Nolan, Cillian Murphy headlined Oppenheimer (2023) and won the Academy Award for Best Actor.',
  },
];

export const IN_CHARACTER_ACTOR_BY_ID: ReadonlyMap<
  string,
  { actorId: string; actorName: string; wikiSlug: string }
> = new Map(
  IN_CHARACTER_QUESTIONS.map((q) => [
    q.actorId,
    { actorId: q.actorId, actorName: q.actorName, wikiSlug: q.wikiSlug },
  ])
);
