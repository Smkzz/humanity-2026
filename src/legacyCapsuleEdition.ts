// Exact letter inputs and card fields captured from public release 60dcffb.
// Historical links deliberately retain these bytes even where live evidence is corrected.
export type LetterSource = { id: string; institution: string; url: string };
export type LegacyMoment = {
  title: string; short: string; displayDate: string; dateBasis: string; text: string;
  sources: readonly LetterSource[];
};

export const legacyMoments: Readonly<Record<string, LegacyMoment>> = {
  "artemis-ii": {
    "title": "A journey around the Moon",
    "short": "Artemis II · crewed lunar flyby, not a landing",
    "displayDate": "2026-04-06",
    "dateBasis": "Lunar flyby",
    "text": "During its April 6 crewed lunar flyby, Artemis II reached 252,756 miles from Earth, a human spaceflight distance record. The crew returned on April 10. Seen from the far side of the Moon, home could fit in a single frame.",
    "sources": [
      {
        "id": "nasa-flyby",
        "institution": "NASA",
        "url": "https://www.nasa.gov/blogs/missions/2026/04/06/artemis-ii-flight-day-6-crew-wraps-historic-lunar-flyby/"
      },
      {
        "id": "nasa-return",
        "institution": "NASA",
        "url": "https://www.nasa.gov/news-release/nasa-welcomes-record-setting-artemis-ii-moonfarers-back-to-earth/"
      },
      {
        "id": "nasa-earthset",
        "institution": "NASA",
        "url": "https://www.nasa.gov/image-article/earthset/"
      }
    ]
  },
  "speech-bci": {
    "title": "An ordinary conversation",
    "short": "Investigational home speech BCI · one participant",
    "displayDate": "2026-06-15",
    "dateBasis": "Study published",
    "text": "A June study reported more than 3,800 hours of investigational home brain–computer interface use by one participant over earlier follow-up. The system decoded attempted speech and supported computer control. Care partners helped with setup; researchers did not need to be present during home use. A different way to say what you choose to say can matter more than a lab benchmark.",
    "sources": [
      {
        "id": "bci-paper",
        "institution": "Nature Neuroscience / PubMed Central",
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13375540/"
      }
    ]
  },
  "otof-therapy": {
    "title": "A new option for a specific hearing condition",
    "short": "Otarmeni · accelerated FDA approval for eligible OTOF-related hearing loss",
    "displayDate": "2026-04-23",
    "dateBasis": "FDA decision",
    "text": "The FDA granted Otarmeni accelerated approval for eligible people with profound, genetically confirmed OTOF-related hearing loss. Sixteen of 20 efficacy-evaluable patients improved; durability and other outcomes require follow-up. An option can be significant without being universal or defining anyone’s worth.",
    "sources": [
      {
        "id": "fda-otarmeni",
        "institution": "U.S. Food and Drug Administration",
        "url": "https://www.fda.gov/news-events/press-announcements/fda-approves-first-ever-gene-therapy-treatment-genetic-hearing-loss-under-national-priority-voucher"
      }
    ]
  },
  "riemann": {
    "title": "An inherited mathematical question",
    "short": "Riemann Hypothesis · formal proof certified; human understanding continues",
    "displayDate": "2026-11-20",
    "dateBasis": "Announced",
    "text": "Levent Alpöge announced a proof of the Riemann Hypothesis developed with Claude. The Lean and Mathlib communities certified the formal statement and proof. Clay emphasized that rigorous human understanding and its separate evaluation take more work. Checking a proof and learning why it works are different ways of knowing.",
    "sources": [
      {
        "id": "alpo-remark",
        "institution": "Levent Alpöge",
        "url": "https://alpo.ge/remark.pdf"
      },
      {
        "id": "mathlib-riemann",
        "institution": "Lean and Mathlib communities",
        "url": "https://leanprover-community.github.io/blog/posts/riemann-hypothesis/"
      },
      {
        "id": "clay-update",
        "institution": "Clay Mathematics Institute",
        "url": "https://www.claymath.org/news/millennium-prize-problems-update/"
      },
      {
        "id": "clay-manuscript",
        "institution": "Clay Mathematics Institute",
        "url": "https://www.claymath.org/collections/riemanns-1859-manuscript/"
      }
    ]
  },
  "erdos-distance": {
    "title": "When the expected answer changes",
    "short": "Erdős unit distance · counterexample with human-verified account",
    "displayDate": "2026-05-20",
    "dateBasis": "Announced",
    "text": "OpenAI announced a model-generated counterexample to the Erdős unit-distance conjecture. Mathematicians published a human-verified companion explanation. One construction can change what an entire field expects to be true.",
    "sources": [
      {
        "id": "openai-erdos",
        "institution": "OpenAI",
        "url": "https://openai.com/index/model-disproves-discrete-geometry-conjecture/"
      },
      {
        "id": "erdos-companion",
        "institution": "Noga Alon and coauthors",
        "url": "https://cdn.openai.com/pdf/74c24085-19b0-4534-9c90-465b8e29ad73/unit-distance-remarks.pdf"
      }
    ]
  },
  "gaia-dr4": {
    "title": "A larger map of our surroundings",
    "short": "Gaia DR4 · 2.8 billion celestial sources, not all stars",
    "displayDate": "2026-12-02",
    "dateBasis": "Catalogue released",
    "text": "ESA released Gaia Data Release 4 with information on 2.8 billion celestial sources, including position and motion information for about two billion stars. A catalogue makes more of the sky available to investigate, not just admire.",
    "sources": [
      {
        "id": "esa-gaia",
        "institution": "European Space Agency",
        "url": "https://www.esa.int/articles/about-us/directorates/science/gaia/gaia-unveils-two-billion-star-map-of-our-galaxy-and-beyond"
      },
      {
        "id": "esa-gaia-counts",
        "institution": "European Space Agency",
        "url": "https://www.esa.int/media/about-us/directorates/science/gaia/gaia-data-release-in-numbers"
      }
    ]
  },
  "sei-whale": {
    "title": "A recovery measured in generations",
    "short": "Sei whale · reassessed as Vulnerable, still threatened",
    "displayDate": "2026-12-03",
    "dateBasis": "Reassessed",
    "text": "IUCN moved the sei whale from Endangered to Vulnerable, citing signs of recovery after decades of protection. The species is still threatened. A better classification is the visible edge of decades of work, not a clean ending.",
    "sources": [
      {
        "id": "iucn-december",
        "institution": "International Union for Conservation of Nature",
        "url": "https://iucn.org/press-release/202612/sei-whale-and-arabian-oryx-recoveries-highlight-conservation-wins-iucn-red?language=en"
      }
    ]
  },
  "high-seas": {
    "title": "A framework for a shared ocean",
    "short": "High-seas biodiversity treaty · entered into force",
    "displayDate": "2026-01-17",
    "dateBasis": "Entered into force",
    "text": "The BBNJ Agreement entered into force on January 17. Adopted in 2023, it establishes a framework for conserving and sustainably using marine biodiversity beyond national jurisdiction. Some places are too widely shared for one country’s decisions to be enough.",
    "sources": [
      {
        "id": "un-bbnj",
        "institution": "United Nations Treaty Collection",
        "url": "https://treaties.un.org/pages/ViewDetails.aspx?chapter=21&clang=_en&mtdsg_no=XXI-10&src=TREATY"
      }
    ]
  },
  "lenacapavir-access": {
    "title": "When a discovery reaches people",
    "short": "Zambia · generic lenacapavir arrived for HIV prevention; not universal coverage",
    "displayDate": "2026-11-25",
    "dateBasis": "Shipments arrived",
    "text": "WHO and the Global Fund reported that the first shipments of generic lenacapavir reached Zambia on November 25. The twice-yearly injectable is for HIV prevention, not a cure or a vaccine. WHO’s recommendation came in 2025; arrival does not establish universal coverage. A scientific advance and the ability to choose it are two different milestones.",
    "sources": [
      {
        "id": "who-world-aids-day",
        "institution": "World Health Organization",
        "url": "https://www.who.int/micronesia/news/detail-global/30-11-2026-who-calls-for-equitable-access-to-hiv-services-and-innovations-to-end-aids"
      },
      {
        "id": "global-fund-zambia",
        "institution": "The Global Fund",
        "url": "https://www.theglobalfund.org/en/news/2026/2026-11-25-first-deliveries-generic-lenacapavir-hiv-prevention-arrive/"
      }
    ]
  },
  "trachoma-timor": {
    "title": "Protection from preventable blindness",
    "short": "Timor-Leste · trachoma eliminated as a public-health problem",
    "displayDate": "2026-09-03",
    "dateBasis": "Validation announced",
    "text": "WHO validated Timor-Leste’s elimination of trachoma as a public-health problem, completing that milestone in WHO’s South-East Asia Region. Public-health elimination does not mean eradication or zero cases. Public-health gains often come into view through patient, local work and surveillance.",
    "sources": [
      {
        "id": "who-timor",
        "institution": "World Health Organization",
        "url": "https://www.who.int/news/item/03-09-2026-who-validates-timor-leste-s-elimination-of-trachoma-as-a-public-health-problem"
      }
    ]
  },
  "trachoma-namibia": {
    "title": "Another public-health milestone",
    "short": "Namibia · trachoma eliminated as a public-health problem",
    "displayDate": "2026-12-02",
    "dateBasis": "Validation announced",
    "text": "WHO validated Namibia’s elimination of trachoma as a public-health problem. This is not eradication; health services continue to watch for cases. The work does not end at validation; a health system keeps looking.",
    "sources": [
      {
        "id": "who-namibia",
        "institution": "World Health Organization",
        "url": "https://www.who.int/news/item/02-12-2026-namibia-eliminates-trachoma-as-a-public-health-problem"
      }
    ]
  },
  "august-eclipse": {
    "title": "A reason to look up",
    "short": "August total solar eclipse · Greenland, Iceland and Spain",
    "displayDate": "2026-08-12",
    "dateBasis": "Eclipse observed",
    "text": "On August 12 a total solar eclipse crossed parts of Greenland, Iceland and Spain. NASA later published observations from along the eclipse path. A shadow moving across a map can give distant places a moment in common.",
    "sources": [
      {
        "id": "nasa-eclipse",
        "institution": "NASA Science",
        "url": "https://science.nasa.gov/science-research/heliophysics/nasa-shares-views-of-august-solar-eclipse-from-ground-air-space/"
      }
    ]
  },
  "solar-h1": {
    "title": "A larger share of electricity from sunlight",
    "short": "Solar · about 10% of global electricity, first half of 2026",
    "displayDate": "2026-08-12",
    "dateBasis": "Analysis published",
    "text": "Ember reported that solar generated about 10% of global electricity in the first half of 2026. That is an electricity share, not a share of all energy or an annual result. The timing of electricity generation is part of the transition, not only its volume.",
    "sources": [
      {
        "id": "ember-solar",
        "institution": "Ember",
        "url": "https://ember-energy.org/latest-insights/batteries-have-unlocked-the-era-of-anytime-solar/"
      }
    ]
  },
  "climate-update": {
    "title": "Progress still leaves work to do",
    "short": "WMO · provisional January–September climate assessment",
    "displayDate": "2026-11-09",
    "dateBasis": "Provisional assessment",
    "text": "WMO provisionally estimated that global surface temperatures in January–September averaged about 1.47°C above the 1850–1900 baseline. A partial-year figure is not the Paris Agreement’s long-term threshold. A hopeful conservation story can be true alongside a much harder climate picture.",
    "sources": [
      {
        "id": "wmo-cop31",
        "institution": "World Meteorological Organization",
        "url": "https://public.wmo.int/resources/publication-series/state-of-climate-update-cop/state-of-climate-update-cop31"
      }
    ]
  },
  "rubin-lsst": {
    "title": "Beginning a movie of the changing sky",
    "short": "Rubin Observatory · ten-year sky survey began, not completed",
    "displayDate": "2026-06-30",
    "dateBasis": "Announced",
    "text": "Rubin Observatory announced the start of its ten-year Legacy Survey of Space and Time. The operational start was June 29, 2026; the First Look images were released in 2025. Repeated looks make change visible where one remarkable photograph cannot.",
    "sources": [
      {
        "id": "rubin-start",
        "institution": "NSF–DOE Vera C. Rubin Observatory",
        "url": "https://rubinobservatory.org/news/action-rubin-lsst-begins"
      },
      {
        "id": "rubin-operations",
        "institution": "NSF–DOE Vera C. Rubin Observatory",
        "url": "https://rubinobservatory.org/for-scientists"
      }
    ]
  },
  "antimatter-transport": {
    "title": "A truck carrying 92 antiprotons",
    "short": "CERN · 92 antiprotons in an on-site transport demonstration",
    "displayDate": "2026-03-24",
    "dateBasis": "On-site demonstration",
    "text": "CERN’s BASE team transported a research trap containing 92 antiprotons by truck across its main site and continued operating the apparatus after transport. A seemingly ordinary journey can change where researchers are able to work.",
    "sources": [
      {
        "id": "cern-base",
        "institution": "CERN",
        "url": "https://home.cern/base-experiment-cern-succeeds-transporting-antimatter/"
      }
    ]
  },
  "arabian-oryx": {
    "title": "Life returning to a landscape",
    "short": "Arabian oryx · Near Threatened after decades of reintroduction",
    "displayDate": "2026-12-03",
    "dateBasis": "Reassessed",
    "text": "IUCN moved the Arabian oryx from Vulnerable to Near Threatened after decades of breeding and reintroduction. It was once extinct in the wild, not globally extinct, and threats remain. What comes back to a landscape can reflect decades of deliberate care.",
    "sources": [
      {
        "id": "iucn-december",
        "institution": "International Union for Conservation of Nature",
        "url": "https://iucn.org/press-release/202612/sei-whale-and-arabian-oryx-recoveries-highlight-conservation-wins-iucn-red?language=en"
      }
    ]
  },
  "interstellar-chemistry": {
    "title": "Reading a visitor from another system",
    "short": "3I/ATLAS · Webb isotope research suggests an ancient origin",
    "displayDate": "2026-06-22",
    "dateBasis": "Study published",
    "text": "Webb researchers reported unusual isotope ratios in 3I/ATLAS, based on observations from December 2025. The ratios suggest an ancient origin; they do not directly measure the comet’s age. The chemistry of a passing object offers clues to a place we cannot visit.",
    "sources": [
      {
        "id": "webb-comet-paper",
        "institution": "Cordiner et al. / Nature",
        "url": "https://www.nature.com/articles/s41586-026-10771-6"
      },
      {
        "id": "nasa-webb-comet",
        "institution": "NASA Science / Goddard",
        "url": "https://science.nasa.gov/missions/webb/nasas-webb-finds-clues-to-ancient-distant-origin-of-comet-3i-atlas/"
      }
    ]
  },
  "cryptography-disclosure": {
    "title": "Discovery brings responsibility",
    "short": "Cryptography · bounded disclosure by OpenAI and Anthropic",
    "displayDate": "2026-12-05",
    "dateBasis": "Public disclosure",
    "text": "OpenAI and Anthropic said they disclosed mathematical weaknesses in some deployed cryptography to the U.S. government. They reported no immediate public threat and said NIST’s post-quantum standards were unaffected. The methods remain withheld. Knowing when to share a discovery can matter as much as making it.",
    "sources": [
      {
        "id": "joint-disclosure",
        "institution": "OpenAI and Anthropic",
        "url": "https://openai.com/index/joint-statement-recent-advances-cryptography/"
      }
    ]
  },
  "brazil-winter-gold": {
    "title": "A first on the winter stage",
    "short": "Lucas Pinheiro Braathen · Brazil’s first Winter Olympic medal",
    "displayDate": "2026-02-14",
    "dateBasis": "Olympic result",
    "text": "Lucas Pinheiro Braathen won men’s giant slalom gold at Milano Cortina, Brazil’s first medal at the Olympic Winter Games. A race result can become part of how a country remembers a winter.",
    "sources": [
      {
        "id": "fis-giant-slalom",
        "institution": "International Ski and Snowboard Federation",
        "url": "https://www.fis-ski.com/alpine-skiing/news/2025-26/olympic-champion-pinheiro-braathen-makes-games-history-for-brazil"
      }
    ]
  },
  "brazil-winter-paralympics": {
    "title": "Another first on snow",
    "short": "Cristian Westemaier Ribera · Brazil’s first Winter Paralympic medal",
    "displayDate": "2026-03-10",
    "dateBasis": "Paralympic result",
    "text": "Cristian Westemaier Ribera won silver in the men’s sitting sprint in Para cross-country skiing, Brazil’s first Winter Paralympic medal. A precise, fast race put Ribera and Brazil in the winter record books.",
    "sources": [
      {
        "id": "ipc-ribera",
        "institution": "International Paralympic Committee",
        "url": "https://www.paralympic.org/feature/milano-cortina-2026-para-cross-country-skiing-moments"
      }
    ]
  },
  "dakar-youth-olympics": {
    "title": "A world stage in Africa",
    "short": "Dakar · first Olympic sporting event in Africa, the Youth Games",
    "displayDate": "2026-11-13",
    "dateBasis": "Games closed",
    "text": "Dakar’s Youth Olympic Games concluded on November 13. The IOC identifies them as the first Olympic sporting event held in Africa. Who gets to host is part of the story of who gets seen.",
    "sources": [
      {
        "id": "ioc-dakar",
        "institution": "International Olympic Committee",
        "url": "https://newsroom.olympics.com/record/3937"
      }
    ]
  },
  "world-cup": {
    "title": "A shared sporting memory",
    "short": "Spain 1–0 Argentina · first 48-team men’s World Cup final",
    "displayDate": "2026-07-19",
    "dateBasis": "World Cup final",
    "text": "Spain beat Argentina 1–0 in the final of the first 48-team men’s FIFA World Cup. People can share a sporting memory without all having watched or rooted for the same team.",
    "sources": [
      {
        "id": "fifa-final",
        "institution": "FIFA",
        "url": "https://legal.fifa.com/organisation/news/spain-crowned-world-cup-2026-champions-new-york-new-jersey"
      }
    ]
  },
  "heritage-recognition": {
    "title": "More histories receive recognition",
    "short": "UNESCO · first inscriptions for three countries, not new discoveries",
    "displayDate": "2026-07-28",
    "dateBasis": "Announced",
    "text": "UNESCO announced the first World Heritage inscriptions for Comoros, São Tomé and Príncipe, and South Sudan. The announcement recognizes places with existing histories; it is not the date of every individual inscription. A list can grow more representative without conferring history on places that already have it.",
    "sources": [
      {
        "id": "unesco-heritage",
        "institution": "UNESCO",
        "url": "https://www.unesco.org/en/articles/unesco-world-heritage-25-new-sites-inscribed"
      }
    ]
  }
};
