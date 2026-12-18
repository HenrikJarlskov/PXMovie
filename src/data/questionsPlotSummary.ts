import type { PlotSummaryData, QuizDifficulty } from '../types/quiz.ts';

export interface RawPlotSummaryQuestion {
  difficulty: QuizDifficulty;
  mode: 'SELECT_RIGHT';
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  fact: string;
  plotSummaryData: PlotSummaryData;
}

/**
 * 20 fact-checked "Plot Summary" questions featuring funny, accurate summaries of famous films.
 */
export const PLOT_SUMMARY_QUESTIONS: RawPlotSummaryQuestion[] = [
  {
    difficulty: 'Easy',
    mode: 'SELECT_RIGHT',
    prompt: 'Which epic fantasy adventure is playfully summarized below?',
    options: [
      'The Lord of the Rings: The Fellowship of the Ring',
      'The Hobbit: An Unexpected Journey',
      'The Chronicles of Narnia',
      'Willow',
    ],
    correctIndex: 0,
    fact: 'Frodo Baggins and eight companions truly spend nine hours of trilogy runtime walking to Mount Doom to return Sauron’s One Ring to the volcano where it was forged.',
    plotSummaryData: {
      toneLabel: 'Deadpan Fantasy Recap',
      year: 2001,
      summary:
        'A barefoot homebody inherits his uncle’s cursed jewelry and spends months hiking across a continent with eight coworkers just to throw it into an active volcano.',
    },
  },
  {
    difficulty: 'Easy',
    mode: 'SELECT_RIGHT',
    prompt: 'Which animated underwater classic fits this tongue-in-cheek plot summary?',
    options: ['Finding Nemo', 'The Little Mermaid', 'Shark Tale', 'Luca'],
    correctIndex: 0,
    fact: 'In Pixar’s Finding Nemo (2003), anxious clownfish Marlin teams up with forgetful regal blue tang Dory to cross the East Australian Current and rescue his son from a Sydney dentist’s tank.',
    plotSummaryData: {
      toneLabel: 'Oceanic Misadventure',
      year: 2003,
      summary:
        'An overprotective single dad crosses an entire ocean with a stranger who has severe short-term memory loss after his son touches a boat and gets kidnapped by a dentist.',
    },
  },
  {
    difficulty: 'Easy',
    mode: 'SELECT_RIGHT',
    prompt: 'Which beloved holiday comedy is described in this sarcastic synopsis?',
    options: ['Home Alone', 'Elf', 'Die Hard', 'The Santa Clause'],
    correctIndex: 0,
    fact: 'In Home Alone (1990), eight-year-old Kevin McCallister is accidentally left behind when his family flies to Paris and defends his suburban house against Harry and Marv.',
    plotSummaryData: {
      toneLabel: 'Suburban Security Manual',
      year: 1990,
      summary:
        'Negligent parents fly to France for Christmas, leaving an eight-year-old to defend the family house from two burglars using paint cans, micro-machines, and extreme DIY engineering.',
    },
  },
  {
    difficulty: 'Easy',
    mode: 'SELECT_RIGHT',
    prompt: 'Which 1993 sci-fi blockbuster is summed up in this cautionary tale?',
    options: ['Jurassic Park', 'King Kong', 'Godzilla', 'Jumanji'],
    correctIndex: 0,
    fact: 'In Jurassic Park (1993), billionaire John Hammond cuts corners on IT staffing—paying Dennis Nedry poorly—which disables the island’s fences during a tropical storm.',
    plotSummaryData: {
      toneLabel: 'Theme Park Safety Audit',
      year: 1993,
      summary:
        'An eccentric billionaire spares no expense building a prehistoric zoo, except on his lone IT guy, causing the main attractions to eat the lawyer and ruin a weekend preview tour.',
    },
  },
  {
    difficulty: 'Easy',
    mode: 'SELECT_RIGHT',
    prompt: 'Which classic 1939 musical fantasy matches this hilariously blunt recap?',
    options: ['The Wizard of Oz', 'Alice in Wonderland', 'Mary Poppins', 'Willy Wonka & the Chocolate Factory'],
    correctIndex: 0,
    fact: 'In The Wizard of Oz (1939), Dorothy’s tornado-tossed farmhouse lands on the Wicked Witch of the East, launching her journey down the Yellow Brick Road with the Scarecrow, Tin Man, and Cowardly Lion.',
    plotSummaryData: {
      toneLabel: 'Technicolor Detour',
      year: 1939,
      summary:
        'A Kansas teenager is transported to a surreal new land, immediately crushes the first local official she meets with a house, steals her shoes, and teams up with three strangers to splash her sister with water.',
    },
  },
  {
    difficulty: 'Easy',
    mode: 'SELECT_RIGHT',
    prompt: 'Which romantic disaster epic is summarized with zero romance below?',
    options: ['Titanic', 'The Poseidon Adventure', 'Pearl Harbor', 'Life of Pi'],
    correctIndex: 0,
    fact: 'James Cameron’s Titanic (1997) frames its story around treasure hunter Brock Lovett searching for the Heart of the Ocean diamond, which elderly Rose ultimately drops back into the Atlantic.',
    plotSummaryData: {
      toneLabel: 'Maritime Romance Recap',
      year: 1997,
      summary:
        'An elderly woman invites a salvage crew onto a research ship so she can tell them a three-hour story about a weekend cruise fling before casually dropping a priceless blue diamond into the ocean.',
    },
  },
  {
    difficulty: 'Easy',
    mode: 'SELECT_RIGHT',
    prompt: 'Which animated fairy-tale hit hides behind this grumpy real-estate summary?',
    options: ['Shrek', 'Tangled', 'Brave', 'Beauty and the Beast'],
    correctIndex: 0,
    fact: 'In Shrek (2001), the titular ogre only agrees to rescue Princess Fiona from the dragon’s keep so Lord Farquaad will evict the fairy-tale squatters from his swamp.',
    plotSummaryData: {
      toneLabel: 'Zoning Dispute Drama',
      year: 2001,
      summary:
        'A fiercely introverted homeowner takes on a perilous dragon-rescue gig with an overly chatty donkey solely to clear illegal fairy-tale squatters off his swamp property.',
    },
  },
  {
    difficulty: 'Normal',
    mode: 'SELECT_RIGHT',
    prompt: 'Which 1985 time-travel comedy is described in this awkward family recap?',
    options: ['Back to the Future', 'Bill & Ted’s Excellent Adventure', 'The Terminator', 'Looper'],
    correctIndex: 0,
    fact: 'In Back to the Future (1985), Marty McFly accidentally interrupts his parents’ 1955 meeting and has to play wingman at the Enchantment Under the Sea dance before fading out of existence.',
    plotSummaryData: {
      toneLabel: 'Chronological Disaster',
      year: 1985,
      summary:
        'A teenager borrows his eccentric scientist friend’s modified sports car, accidentally ruins his parents’ first date in 1955, and has to play matchmaker at prom so he doesn’t vanish from a family photo.',
    },
  },
  {
    difficulty: 'Normal',
    mode: 'SELECT_RIGHT',
    prompt: 'Which culinary Pixar favorite is captured in this health-inspector nightmare?',
    options: ['Ratatouille', 'Chef', 'Cloudy with a Chance of Meatballs', 'Julie & Julia'],
    correctIndex: 0,
    fact: 'In Ratatouille (2007), culinary prodigy Remy hides under Linguini’s toque at Gusteau’s in Paris, pulling his hair like marionette strings to cook for fearsome critic Anton Ego.',
    plotSummaryData: {
      toneLabel: 'Health Code Violation',
      year: 2007,
      summary:
        'A clumsy Parisian kitchen worker commits catastrophic health-code violations by letting a gourmet rodent hide under his chef hat and pilot him by his hair to impress a terrifying food critic.',
    },
  },
  {
    difficulty: 'Normal',
    mode: 'SELECT_RIGHT',
    prompt: 'Which mind-bending heist thriller fits this nap-heavy business summary?',
    options: ['Inception', 'The Matrix', 'Shutter Island', 'Tenet'],
    correctIndex: 0,
    fact: 'In Christopher Nolan’s Inception (2010), Dom Cobb’s extraction team drugs heir Robert Fischer on a 10-hour Sydney-to-Los Angeles flight to plant a business idea inside three nested dream layers.',
    plotSummaryData: {
      toneLabel: 'Corporate Sleep Study',
      year: 2010,
      summary:
        'A team of heavily armed corporate freelancers takes a long-haul international flight so they can take a nap inside a nap inside a nap and convince a billionaire’s son to break up his dad’s company.',
    },
  },
  {
    difficulty: 'Normal',
    mode: 'SELECT_RIGHT',
    prompt: 'Which 1993 Bill Murray comedy is distilled into this meteorological nightmare?',
    options: ['Groundhog Day', 'Palm Springs', 'Edge of Tomorrow', 'The Truman Show'],
    correctIndex: 0,
    fact: 'In Groundhog Day (1993), cynical Pittsburgh weatherman Phil Connors relives February 2 in Punxsutawney until he learns piano, ice sculpting, French, and genuine kindness.',
    plotSummaryData: {
      toneLabel: 'Forecast: Unchanged',
      year: 1993,
      summary:
        'A sarcastic local TV weatherman hates small-town Pennsylvania so much that the universe forces him to relive the same Tuesday until he masters jazz piano, ice sculpting, and basic empathy.',
    },
  },
  {
    difficulty: 'Normal',
    mode: 'SELECT_RIGHT',
    prompt: 'Which beloved 1988 action classic is summed up as an awkward office holiday party?',
    options: ['Die Hard', 'Lethal Weapon', 'Speed', 'True Lies'],
    correctIndex: 0,
    fact: 'In Die Hard (1988), NYPD cop John McClane arrives barefoot at Nakatomi Plaza’s Christmas party and foils Hans Gruber’s $640 million bearer-bond heist using air vents and a borrowed walkie-talkie.',
    plotSummaryData: {
      toneLabel: 'Office Holiday Recap',
      year: 1988,
      summary:
        'A jet-lagged New York cop crashes his estranged wife’s Los Angeles corporate Christmas party barefoot and ruins a meticulously planned European vault heist by crawling through the air conditioning.',
    },
  },
  {
    difficulty: 'Hard',
    mode: 'SELECT_RIGHT',
    prompt: 'Which 1998 satirical drama is described in this extreme reality-TV pitch?',
    options: ['The Truman Show', 'The Hunger Games', 'Edtv', 'Pleasantville'],
    correctIndex: 0,
    fact: 'In The Truman Show (1998), Truman Burbank discovers his entire seaside town of Seahaven is an enormous television soundstage watched by billions since his birth.',
    plotSummaryData: {
      toneLabel: 'Unconsented Broadcast',
      year: 1998,
      summary:
        'An insurance salesman notices his wife keeps randomly doing product placements in their kitchen and slowly realizes every person he has ever met is an actor inside a giant dome.',
    },
  },
  {
    difficulty: 'Normal',
    mode: 'SELECT_RIGHT',
    prompt: 'Which animated toy-box classic hides behind this dramatic roommate rivalry?',
    options: ['Toy Story', 'Monsters, Inc.', 'The Secret Life of Pets', 'Small Soldiers'],
    correctIndex: 0,
    fact: 'In Pixar’s Toy Story (1995), cowboy doll Woody’s jealousy over shiny new space ranger Buzz Lightyear accidentally lands them both at Pizza Planet and next-door neighbor Sid’s bedroom.',
    plotSummaryData: {
      toneLabel: 'Bedroom Turf War',
      year: 1995,
      summary:
        'A jealous cowboy shoves his delusional astronaut roommate out a bedroom window and must rescue him from a terrifying neighborhood kid who performs amateur plastic surgery.',
    },
  },
  {
    difficulty: 'Normal',
    mode: 'SELECT_RIGHT',
    prompt: 'Which neo-noir revenge thriller fits this canine-centered action recap?',
    options: ['John Wick', 'Taken', 'The Equalizer', 'Nobody'],
    correctIndex: 0,
    fact: 'In John Wick (2014), mobster’s son Iosef Tarasov steals John’s 1969 Mustang and kills Daisy, the beagle puppy left to him by his late wife—unleashing the retired "Baba Yaga."',
    plotSummaryData: {
      toneLabel: 'Very Bad Car Theft',
      year: 2014,
      summary:
        'A spoiled mobster’s son steals a vintage muscle car and makes the worst decision in cinema history regarding a beagle puppy, forcing a retired hitman to dismantle a criminal empire.',
    },
  },
  {
    difficulty: 'Hard',
    mode: 'SELECT_RIGHT',
    prompt: 'Which 1999 cult satire is summarized in this suspiciously vague support-group recap?',
    options: ['Fight Club', 'American Psycho', 'Office Space', 'Taxi Driver'],
    correctIndex: 0,
    fact: 'In Fight Club (1999), an unnamed insomniac narrator bonds with charismatic soap maker Tyler Durden—only to discover late in the film that Tyler is his own dissociated alter ego.',
    plotSummaryData: {
      toneLabel: 'Insomnia Side Effects',
      year: 1999,
      summary:
        'A severely sleep-deprived corporate recall coordinator starts an underground artisanal soap business and brawling league with a charismatic stranger who turns out to be himself.',
    },
  },
  {
    difficulty: 'Hard',
    mode: 'SELECT_RIGHT',
    prompt: 'Which 2015 sci-fi survival hit is described in this extreme agricultural guide?',
    options: ['The Martian', 'Interstellar', 'Gravity', 'Apollo 13'],
    correctIndex: 0,
    fact: 'In Ridley Scott’s The Martian (2015), botanist Mark Watney survives alone on Mars by farming potatoes inside the Hab while enduring Commander Lewis’s disco playlist.',
    plotSummaryData: {
      toneLabel: 'Off-World Gardening Log',
      year: 2015,
      summary:
        'An astronaut gets accidentally left behind on a business trip, listens to disco music against his will, and becomes the universe’s most stubborn potato farmer until his coworkers turn the ship around.',
    },
  },
  {
    difficulty: 'Hard',
    mode: 'SELECT_RIGHT',
    prompt: 'Which 2004 sci-fi romance is playfully captured in this messy breakup procedure?',
    options: [
      'Eternal Sunshine of the Spotless Mind',
      'Her',
      '500 Days of Summer',
      'About Time',
    ],
    correctIndex: 0,
    fact: 'In Eternal Sunshine of the Spotless Mind (2004), Joel Barish hires Lacuna, Inc. to erase his ex-girlfriend Clementine from his memory, only to panic halfway through the procedure and try to hide her inside childhood memories.',
    plotSummaryData: {
      toneLabel: 'Extreme Breakup Therapy',
      year: 2004,
      summary:
        'After a messy breakup, a man hires a sketchy strip-mall clinic to delete his ex from his brain overnight, then immediately changes his mind mid-nap and sprints through his own childhood memories trying to hide her.',
    },
  },
  {
    difficulty: 'Hard',
    mode: 'SELECT_RIGHT',
    prompt: 'Which Oscar-winning 2022 multiverse spectacle matches this tax-day chaos?',
    options: [
      'Everything Everywhere All at Once',
      'Doctor Strange in the Multiverse of Madness',
      'Spider-Man: Into the Spider-Verse',
      'Being John Malkovich',
    ],
    correctIndex: 0,
    fact: 'In Everything Everywhere All at Once (2022), laundromat owner Evelyn Quan Wang faces an IRS audit by Deirdre Beaubeirdre while leaping across universes featuring hot-dog fingers, Raccacoonie, and sentient rocks.',
    plotSummaryData: {
      toneLabel: 'IRS Audit Gone Sideways',
      year: 2022,
      summary:
        'A stressed laundromat owner goes to an IRS tax audit and ends up fighting across infinite dimensions with hot-dog fingers, googly eyes, and a giant existential bagel to reconnect with her daughter.',
    },
  },
  {
    difficulty: 'Hard',
    mode: 'SELECT_RIGHT',
    prompt: 'Which 1998 Coen Brothers cult comedy revolves around this modest interior-design grievance?',
    options: ['The Big Lebowski', 'Fargo', 'Burn After Reading', 'Inherent Vice'],
    correctIndex: 0,
    fact: 'In The Big Lebowski (1998), Jeff "The Dude" Lebowski’s entire noir odyssey of mistaken identity, ransom drops, and nihilists kicks off simply because thugs ruined the rug that "really tied the room together."',
    plotSummaryData: {
      toneLabel: 'Interior Design Grievance',
      year: 1998,
      summary:
        'An unemployed bowler gets tangled up with millionaires, ransom briefcases, and German nihilists—all because he just wanted compensation for a ruined living-room rug that really tied the room together.',
    },
  },
];
