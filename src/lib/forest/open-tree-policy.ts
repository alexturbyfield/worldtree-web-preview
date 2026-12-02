export function isPineSavanna(region: number) {
  return region === 399 || region === 400;
}

/** Counts are art-direction ceilings at density 60, independent of catalogue size. */
export function openTreeLimit(biome: number, region: number) {
  if (biome === 8 && isPineSavanna(region)) return 30;
  return ({7: 16, 8: 8, 9: 10, 10: 6, 11: 3, 13: 5} as Partial<Record<number, number>>)[biome];
}

export function openTreeCount(density: number, biome: number, region: number) {
  const limit = openTreeLimit(biome, region);
  return limit === undefined ? density : Math.min(density, Math.ceil(density * limit / 60));
}

/** Habitat links complement WCVP native ranges. Neither source measures cover at a point. */
export const openTreeHabitats: Readonly<Partial<Record<number, {species: readonly string[]; source: string}>>> = {
  399: {
    species: ['Pinus palustris', 'Pinus taeda'],
    source: 'https://research.fs.usda.gov/silvics/longleaf-pine',
  },
  400: {
    species: ['Pinus palustris'],
    source: 'https://www.segrasslands.org/east-gulf-coastal-plain-grasslands-gallery',
  },
  57: {
    species: ['Vachellia tortilis', 'Senegalia senegal', 'Balanites aegyptiaca'],
    source: 'https://doi.org/10.1111/1365-2745.12517',
  },
  581: {
    species: ['Taxodium distichum'],
    source: 'https://www.nps.gov/ever/learn/nature/cypress.htm',
  },
  749: {
    species: ['Larix sibirica', 'Pinus sibirica'],
    source: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/golden-mountains-of-altai/',
  },
  208: {
    species: ['Eucalyptus camaldulensis'],
    source: 'https://uluru.gov.au/discover/nature/plants/river-red-gum/',
  },
  824: {
    species: ['Haloxylon ammodendron'],
    source: 'https://papers.acg.uwa.edu.au/d/2152_42_Batsuuri/42_Batsuuri.pdf',
  },
  103: {
    species: ['Vachellia erioloba'],
    source: 'https://botsoc.org.na/namibias-plants-gallery/',
  },
};
