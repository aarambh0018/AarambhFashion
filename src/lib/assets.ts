import heroFestiveEthnic from '../assets/images/hero_festive_ethnic_1797072219841.jpg';
import womenChanderiKurta from '../assets/images/women_chanderi_kurta_1797072219801.jpg';
import banarasiOrganzaSaree from '../assets/images/banarasi_organza_saree_1797072220223.jpg';
import kundanChandbaliJewellery from '../assets/images/kundan_chandbali_jewellery_1797072220790.jpg';
import banarasiSilkDupatta from '../assets/images/banarasi_silk_dupatta_1797072221637.jpg';

export const ASSETS = {
  heroFestiveEthnic,
  womenChanderiKurta,
  banarasiOrganzaSaree,
  kundanChandbaliJewellery,
  banarasiSilkDupatta,
} as const;

const LEGACY_PATH_MAP: Record<string, string> = {
  '/src/assets/images/hero_festive_ethnic_1797072219841.jpg': heroFestiveEthnic,
  '/src/assets/images/women_chanderi_kurta_1797072219801.jpg': womenChanderiKurta,
  '/src/assets/images/banarasi_organza_saree_1797072220223.jpg': banarasiOrganzaSaree,
  '/src/assets/images/kundan_chandbali_jewellery_1797072220790.jpg': kundanChandbaliJewellery,
  '/src/assets/images/banarasi_silk_dupatta_1797072221637.jpg': banarasiSilkDupatta,
  '/images/hero_festive_ethnic.jpg': heroFestiveEthnic,
  '/images/women_chanderi_kurta.jpg': womenChanderiKurta,
  '/images/banarasi_organza_saree.jpg': banarasiOrganzaSaree,
  '/images/kundan_chandbali_jewellery.jpg': kundanChandbaliJewellery,
  '/images/banarasi_silk_dupatta.jpg': banarasiSilkDupatta,
  '/images/hero_festive_ethnic_1797072219841.jpg': heroFestiveEthnic,
  '/images/women_chanderi_kurta_1797072219801.jpg': womenChanderiKurta,
  '/images/banarasi_organza_saree_1797072220223.jpg': banarasiOrganzaSaree,
  '/images/kundan_chandbali_jewellery_1797072220790.jpg': kundanChandbaliJewellery,
  '/images/banarasi_silk_dupatta_1797072221637.jpg': banarasiSilkDupatta,
};

export function resolveImageUrl(url?: string | null, fallback: string = womenChanderiKurta): string {
  if (!url) return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  return LEGACY_PATH_MAP[trimmed] || trimmed;
}
