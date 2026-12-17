import popcornMonsterWebp from '../assets/images/avatars/01_popcorn_monster.webp';
import directorRobotWebp from '../assets/images/avatars/02_director_robot.webp';
import detectivePenguinWebp from '../assets/images/avatars/03_detective_penguin.webp';
import madScientistBadgerWebp from '../assets/images/avatars/04_mad_scientist_badger.webp';
import usherTrexWebp from '../assets/images/avatars/05_usher_trex.webp';
import pirateParrotWebp from '../assets/images/avatars/06_pirate_parrot.webp';
import detectiveSlothWebp from '../assets/images/avatars/07_detective_sloth.webp';
import oscarChameleonWebp from '../assets/images/avatars/08_oscar_chameleon.webp';
import alien3dWebp from '../assets/images/avatars/09_alien_3d.webp';
import wizardCatWebp from '../assets/images/avatars/10_wizard_cat.webp';
import actionHamsterWebp from '../assets/images/avatars/11_action_hamster.webp';
import astroMonkeyWebp from '../assets/images/avatars/12_astro_monkey.webp';
import filmOwlWebp from '../assets/images/avatars/13_film_owl.webp';
import zombie3dWebp from '../assets/images/avatars/14_zombie_3d.webp';
import criticBulldogWebp from '../assets/images/avatars/15_critic_bulldog.webp';
import mimeRaccoonWebp from '../assets/images/avatars/16_mime_raccoon.webp';
import superSquirrelWebp from '../assets/images/avatars/17_super_squirrel.webp';
import scubaSharkWebp from '../assets/images/avatars/18_scuba_shark.webp';
import knightFrogWebp from '../assets/images/avatars/19_knight_frog.webp';
import soundKoalaWebp from '../assets/images/avatars/20_sound_koala.webp';

export type MovieAvatarId =
  | 'popcorn-monster'
  | 'director-robot'
  | 'detective-penguin'
  | 'mad-scientist-badger'
  | 'usher-trex'
  | 'pirate-parrot'
  | 'detective-sloth'
  | 'oscar-chameleon'
  | 'alien-3d'
  | 'wizard-cat'
  | 'action-hamster'
  | 'astro-monkey'
  | 'film-owl'
  | 'zombie-3d'
  | 'critic-bulldog'
  | 'mime-raccoon'
  | 'super-squirrel'
  | 'scuba-shark'
  | 'knight-frog'
  | 'sound-koala';

export interface FunnyAvatar {
  id: MovieAvatarId;
  label: string;
  imageUrl: string;
  bgGradient: string;
}

export const FUNNY_AVATARS: FunnyAvatar[] = [
  {
    id: 'popcorn-monster',
    label: 'Popcorn Monster',
    imageUrl: popcornMonsterWebp,
    bgGradient: 'from-[#3D1B1E] to-[#160D10]',
  },
  {
    id: 'director-robot',
    label: 'Director Bot',
    imageUrl: directorRobotWebp,
    bgGradient: 'from-[#2A1F3D] to-[#11131C]',
  },
  {
    id: 'detective-penguin',
    label: 'Noir Penguin',
    imageUrl: detectivePenguinWebp,
    bgGradient: 'from-[#1D2430] to-[#0A0D12]',
  },
  {
    id: 'mad-scientist-badger',
    label: 'Mad Badger',
    imageUrl: madScientistBadgerWebp,
    bgGradient: 'from-[#1D322E] to-[#0B1214]',
  },
  {
    id: 'usher-trex',
    label: 'Usher T-Rex',
    imageUrl: usherTrexWebp,
    bgGradient: 'from-[#243622] to-[#0E150E]',
  },
  {
    id: 'pirate-parrot',
    label: 'Pirate Parrot',
    imageUrl: pirateParrotWebp,
    bgGradient: 'from-[#3A2418] to-[#140E0A]',
  },
  {
    id: 'detective-sloth',
    label: 'Sleuth Sloth',
    imageUrl: detectiveSlothWebp,
    bgGradient: 'from-[#2D2620] to-[#110E0C]',
  },
  {
    id: 'oscar-chameleon',
    label: 'Oscar Chameleon',
    imageUrl: oscarChameleonWebp,
    bgGradient: 'from-[#3A2D12] to-[#14110B]',
  },
  {
    id: 'alien-3d',
    label: '3D Alien',
    imageUrl: alien3dWebp,
    bgGradient: 'from-[#132944] to-[#08101C]',
  },
  {
    id: 'wizard-cat',
    label: 'Wizard Cat',
    imageUrl: wizardCatWebp,
    bgGradient: 'from-[#2C1B3D] to-[#0F0B18]',
  },
  {
    id: 'action-hamster',
    label: 'Action Hamster',
    imageUrl: actionHamsterWebp,
    bgGradient: 'from-[#3B2118] to-[#140D0B]',
  },
  {
    id: 'astro-monkey',
    label: 'Astro Monkey',
    imageUrl: astroMonkeyWebp,
    bgGradient: 'from-[#162842] to-[#09101C]',
  },
  {
    id: 'film-owl',
    label: 'Film Owl',
    imageUrl: filmOwlWebp,
    bgGradient: 'from-[#332618] to-[#120E0B]',
  },
  {
    id: 'zombie-3d',
    label: '3D Zombie',
    imageUrl: zombie3dWebp,
    bgGradient: 'from-[#1F3124] to-[#0C130E]',
  },
  {
    id: 'critic-bulldog',
    label: 'Critic Bulldog',
    imageUrl: criticBulldogWebp,
    bgGradient: 'from-[#362026] to-[#130C0F]',
  },
  {
    id: 'mime-raccoon',
    label: 'Mime Raccoon',
    imageUrl: mimeRaccoonWebp,
    bgGradient: 'from-[#262B38] to-[#0E1016]',
  },
  {
    id: 'super-squirrel',
    label: 'Super Squirrel',
    imageUrl: superSquirrelWebp,
    bgGradient: 'from-[#3A1E24] to-[#140C0F]',
  },
  {
    id: 'scuba-shark',
    label: 'Scuba Shark',
    imageUrl: scubaSharkWebp,
    bgGradient: 'from-[#143040] to-[#09141C]',
  },
  {
    id: 'knight-frog',
    label: 'Knight Frog',
    imageUrl: knightFrogWebp,
    bgGradient: 'from-[#1E3426] to-[#0C140F]',
  },
  {
    id: 'sound-koala',
    label: 'Sound Koala',
    imageUrl: soundKoalaWebp,
    bgGradient: 'from-[#232D3B] to-[#0D1117]',
  },
];

const AVATAR_BY_ID = new Map<string, FunnyAvatar>(
  FUNNY_AVATARS.map((avatar) => [avatar.id, avatar])
);

const LEGACY_AVATAR_MAP: Record<string, MovieAvatarId> = {
  'cinema-director': 'director-robot',
  'vintage-camera': 'film-owl',
  'action-slate': 'action-hamster',
  'noir-detective': 'detective-penguin',
  'silent-star': 'mime-raccoon',
  'space-explorer': 'astro-monkey',
  'retro-projector': 'sound-koala',
  'popcorn-buff': 'popcorn-monster',
  'stunt-legend': 'super-squirrel',
  'midnight-count': 'zombie-3d',
  'western-hero': 'pirate-parrot',
  'awards-champ': 'oscar-chameleon',
  'popcorn-cat': 'popcorn-monster',
  'director-pug': 'director-robot',
  'diva-llama': 'mime-raccoon',
  'stunt-frog': 'knight-frog',
  'critic-owl': 'film-owl',
  'alien-reel': 'alien-3d',
};

export function getAvatarById(id: string): FunnyAvatar {
  const mappedId = LEGACY_AVATAR_MAP[id] ?? id;
  return AVATAR_BY_ID.get(mappedId) ?? FUNNY_AVATARS[0];
}
