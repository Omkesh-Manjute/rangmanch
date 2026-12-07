import type { OccasionTag } from './types';

export interface OccasionCollectionMeta {
  id: OccasionTag;
  slug: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  recommendedDays: number;
}

export const OCCASION_COLLECTIONS: OccasionCollectionMeta[] = [
  {
    id: 'Marriage and Reception',
    slug: 'marriage-reception',
    shortLabel: 'Marriage',
    title: 'Marriage and Reception',
    subtitle: 'Grand Zardozi Bridal Lehengas, Royal Velvet Sherwanis, and Heirloom Sarees',
    imageUrl: '/images/model_wedding_bridal.jpg',
    recommendedDays: 3,
  },
  {
    id: 'Wedding Guest',
    slug: 'wedding-guest',
    shortLabel: 'Wedding Guest',
    title: 'Wedding Guest',
    subtitle: 'Tailored Emerald Bandhgalas, Paithani Sarees, and Statement Guest Ensembles',
    imageUrl: '/images/model_wedding_guest_men.jpg',
    recommendedDays: 3,
  },
  {
    id: 'Haldi and Mehendi',
    slug: 'haldi-mehendi',
    shortLabel: 'Haldi Mehendi',
    title: 'Haldi and Mehendi',
    subtitle: 'Radiant Marigold Mirror-Work Shararas and Breezy Pre-Wedding Looks',
    imageUrl: '/images/model_haldi_festive.jpg',
    recommendedDays: 3,
  },
  {
    id: 'Sangeet and Cocktail',
    slug: 'sangeet-cocktail',
    shortLabel: 'Sangeet',
    title: 'Sangeet and Cocktail',
    subtitle: 'Wide-Flare Mirror Lehengas and Indo-Western Jodhpuri Sets Built for Dancing',
    imageUrl: '/images/model_ghoomar_garba.jpg',
    recommendedDays: 3,
  },
  {
    id: 'Festive Parties',
    slug: 'festive-parties',
    shortLabel: 'Festive Parties',
    title: 'Festive Parties',
    subtitle: 'Diwali Gatherings, Navratri Garba Nights, and Family Celebration Wear',
    imageUrl: '/images/model_lavani_saree.jpg',
    recommendedDays: 3,
  },
  {
    id: 'Destination Wedding',
    slug: 'destination-wedding',
    shortLabel: 'Marriage Vacations',
    title: 'Destination Wedding and Marriage Vacations',
    subtitle: 'Lightweight 5-Day and 7-Day Travel Packs for Outstation Wedding Getaways',
    imageUrl: '/images/model_adult_maharaja.jpg',
    recommendedDays: 5,
  },
  {
    id: 'School and Stage Plays',
    slug: 'school-stage',
    shortLabel: 'School Stage',
    title: 'School Annual Day and Stage Plays',
    subtitle: 'Bal Hanuman, Bal Krishna, Radha, Shivaji Maharaj, Peacock and Classical Sets',
    imageUrl: '/images/model_kids_hanuman.jpg',
    recommendedDays: 2,
  },
];
