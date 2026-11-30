import { MCQS } from './mcqs'
import type { Difficulty } from './curriculum'

// ---------------------------------------------------------------------------
// The unified practice bank.
//
// Two sources, one shape:
//   * the existing authored bank, remapped onto the curriculum topic ids
//   * the spec's §20 questions, expanded into four-option form
//
// PROVENANCE IS A FIELD, NOT A FOOTNOTE. Spec §15 requires that verified
// previous-year questions be kept separate from generated practice, and §20
// says in terms that its questions are illustrative and must not be presented
// as verified previous-year questions. `source` carries that, the interface
// shows it on every question, and nothing in this file is marked `pyq`
// because nothing in it has been verified against a real paper.
// ---------------------------------------------------------------------------

export type QuestionSource = 'authored' | 'pyq-verified'

export interface Question {
  id: string
  topicId: string
  difficulty: Difficulty
  stem: string
  options: [string, string, string, string]
  answer: 0 | 1 | 2 | 3
  explanation: string
  /** Why each wrong option attracts. Empty string for the correct one. */
  distractors: [string, string, string, string]
  source: QuestionSource
}

/** Old syllabus ids → curriculum topic ids. */
const REMAP: Record<string, string> = {
  'gs1.modern-history': 'HIS003',
  'gs1.freedom-struggle': 'HIS004',
  'gs1.physical-geo': 'GEO002',
  'gs1.indian-geo': 'GEO001',
  'gs2.constitution': 'POL001',
  'gs2.parliament': 'POL003',
  'gs2.judiciary': 'POL005',
  'gs2.federalism': 'POL003',
  'gs2.governance': 'POL005',
  'gs3.macro': 'ECO003',
  'gs3.monetary': 'ECO002',
  'gs3.agri': 'ECO003',
  'gs3.environment': 'ENV001',
  'gs3.scitech': 'SCI001',
}

const DIFF: Record<string, Difficulty> = { easy: 'Easy', moderate: 'Medium', hard: 'Hard' }

/** A handful of remapped questions sit better on a sibling topic. */
const OVERRIDE: Record<string, string> = {
  'q.his.001': 'HIS003',
  'q.his.002': 'HIS004',
  'q.his.003': 'HIS004',
  'q.his.004': 'HIS004',
  'q.geo.001': 'GEO001',
  'q.geo.002': 'GEO001',
  'q.geo.003': 'GEO003',
  'q.eco.003': 'ECO003',
  'q.eco.004': 'ECO003',
  'q.eco.006': 'ECO003',
  'q.env.001': 'ENV003',
  'q.env.002': 'ENV001',
  'q.env.003': 'ENV001',
  'q.env.004': 'ENV001',
  'q.sci.003': 'SCI001',
}

const REMAPPED: Question[] = MCQS
  // CSAT has no topic in the spec's curriculum, so those questions are not
  // carried over rather than being filed under something they are not.
  .filter((q) => q.paper !== 'CSAT')
  .map((q) => ({
    id: q.id,
    topicId: OVERRIDE[q.id] ?? REMAP[q.topicId] ?? 'POL001',
    difficulty: DIFF[q.difficulty] ?? 'Medium',
    stem: q.stem,
    options: q.options,
    answer: q.answer,
    explanation: q.explanation,
    distractors: q.distractors,
    source: 'authored' as const,
  }))

/** The spec's §20 questions, written out in full four-option form. */
const SPEC_BANK: Question[] = [
  {
    id: 'Q001', topicId: 'POL001', difficulty: 'Easy', source: 'authored',
    stem: 'Which Article of the Constitution guarantees equality before the law and equal protection of the laws?',
    options: ['Article 12', 'Article 14', 'Article 19', 'Article 21'],
    answer: 1,
    explanation: 'Article 14 guarantees equality before the law and the equal protection of the laws to all persons, not only citizens. "Equality before law" is the British negative conception; "equal protection of the laws" is the American positive one, permitting reasonable classification.',
    distractors: [
      'Article 12 defines "the State" for the purposes of Part III. It is the gateway Article, not a right.',
      '',
      'Article 19 carries the six freedoms and is available to citizens only.',
      'Article 21 protects life and personal liberty.',
    ],
  },
  {
    id: 'Q002', topicId: 'POL002', difficulty: 'Easy', source: 'authored',
    stem: 'The Directive Principles of State Policy are contained in which Part of the Constitution?',
    options: ['Part III', 'Part IV', 'Part IVA', 'Part V'],
    answer: 1,
    explanation: 'Part IV, Articles 36 to 51, contains the Directive Principles. Article 37 states that they are not enforceable by any court while remaining fundamental in the governance of the country.',
    distractors: [
      'Part III carries the Fundamental Rights. This is the single commonest confusion in Indian polity.',
      '',
      'Part IVA, inserted by the 42nd Amendment, carries the Fundamental Duties in Article 51A.',
      'Part V deals with the Union — the executive, Parliament and the judiciary.',
    ],
  },
  {
    id: 'Q003', topicId: 'POL003', difficulty: 'Easy', source: 'authored',
    stem: 'Which of the following statements about the Rajya Sabha is correct?',
    options: [
      'It can be dissolved by the President on the advice of the Council of Ministers',
      'It is a permanent House and is not subject to dissolution',
      'Its members are directly elected by the citizens of each State',
      'All its members serve a six-year term with no staggered retirement',
    ],
    answer: 1,
    explanation: 'The Rajya Sabha is a permanent House. It is not subject to dissolution, and approximately one-third of its members retire every two years, which is what makes it continuous.',
    distractors: [
      'Only the Lok Sabha can be dissolved. The permanence of the second chamber is deliberate — it keeps a legislative body in existence at all times.',
      '',
      'Members are elected by the elected members of State legislative assemblies by proportional representation with a single transferable vote, not directly by citizens.',
      'Members do serve six years, but retirement is staggered — which is precisely the mechanism that makes the House permanent.',
    ],
  },
  {
    id: 'Q004', topicId: 'POL001', difficulty: 'Medium', source: 'authored',
    stem: 'Which Article abolishes untouchability and forbids its practice in any form?',
    options: ['Article 15', 'Article 16', 'Article 17', 'Article 18'],
    answer: 2,
    explanation: 'Article 17 abolishes untouchability and forbids its practice in any form, making enforcement of any disability arising out of it an offence punishable by law. It is one of the few Fundamental Rights enforceable against private individuals as well as the State.',
    distractors: [
      'Article 15 prohibits discrimination on grounds of religion, race, caste, sex or place of birth.',
      'Article 16 guarantees equality of opportunity in matters of public employment.',
      '',
      'Article 18 abolishes titles, other than military and academic distinctions.',
    ],
  },
  {
    id: 'Q005', topicId: 'HIS001', difficulty: 'Easy', source: 'authored',
    stem: 'The Revolt of 1857 began with the mutiny of sepoys at which station?',
    options: ['Barrackpore', 'Meerut', 'Kanpur', 'Lucknow'],
    answer: 1,
    explanation: 'The general outbreak began at Meerut in May 1857, from where the sepoys marched on Delhi and proclaimed Bahadur Shah Zafar as emperor.',
    distractors: [
      'Barrackpore is where Mangal Pandey acted in March 1857 — an earlier, isolated incident rather than the outbreak of the revolt itself. This is the most attractive wrong answer.',
      '',
      'Kanpur became a major centre under Nana Saheb, but after the outbreak.',
      'Lucknow saw a prolonged siege under Begum Hazrat Mahal, again after the outbreak.',
    ],
  },
  {
    id: 'Q006', topicId: 'HIS002', difficulty: 'Easy', source: 'authored',
    stem: 'Who founded the Mauryan Empire?',
    options: ['Bindusara', 'Chandragupta Maurya', 'Ashoka', 'Chandragupta I'],
    answer: 1,
    explanation: 'Chandragupta Maurya founded the empire around 321 BCE, displacing the Nandas of Magadha with the assistance of Chanakya.',
    distractors: [
      'Bindusara was Chandragupta\'s son and Ashoka\'s father.',
      '',
      'Ashoka was Chandragupta\'s grandson and the empire\'s best-documented ruler.',
      'Chandragupta I founded the Gupta empire, several centuries later. The similarity of names is the trap.',
    ],
  },
  {
    id: 'Q007', topicId: 'GEO001', difficulty: 'Medium', source: 'authored',
    stem: 'The south-west monsoon winds reaching India originate as which winds crossing the equator?',
    options: ['North-east trade winds', 'South-east trade winds', 'Westerlies', 'Polar easterlies'],
    answer: 1,
    explanation: 'The south-east trade winds of the southern hemisphere cross the equator and are deflected to their right by the Coriolis effect, arriving over the Indian subcontinent as the south-west monsoon.',
    distractors: [
      'The north-east trades are associated with the winter or retreating monsoon, which brings rain to Tamil Nadu.',
      '',
      'The westerlies operate in mid-latitudes; the subtropical westerly jet matters to the monsoon through its seasonal shift, not as the source of the surface wind.',
      'Polar easterlies have no role in the Indian monsoon system.',
    ],
  },
  {
    id: 'Q008', topicId: 'GEO002', difficulty: 'Hard', source: 'authored',
    stem: 'The boundary separating the Earth\'s crust from the mantle is known as:',
    options: ['The Gutenberg discontinuity', 'The Mohorovicic discontinuity', 'The Lehmann discontinuity', 'The Conrad discontinuity'],
    answer: 1,
    explanation: 'The Mohorovicic discontinuity, usually shortened to the Moho, marks the boundary between the crust and the mantle. It was identified from an abrupt change in seismic wave velocity.',
    distractors: [
      'The Gutenberg discontinuity separates the mantle from the outer core.',
      '',
      'The Lehmann discontinuity is associated with the boundary between the outer and inner core.',
      'The Conrad discontinuity lies within the continental crust, between its upper and lower layers — the most plausible distractor for anyone who recalls that it is a crustal boundary.',
    ],
  },
  {
    id: 'Q009', topicId: 'ECO001', difficulty: 'Easy', source: 'authored',
    stem: 'Inflation is best described as:',
    options: [
      'An increase in the price of any individual commodity',
      'A sustained increase in the general level of prices',
      'An increase in the money supply',
      'A fall in the exchange rate of the rupee',
    ],
    answer: 1,
    explanation: 'Inflation is a sustained rise in the general price level, which reduces the purchasing power of money. A single price rising is a relative price change, not inflation.',
    distractors: [
      'A single commodity rising in price is a relative price change. Treating it as inflation is the commonest conceptual error in this topic.',
      '',
      'An increase in money supply may cause inflation but is not the same thing — the relationship depends on velocity and on output.',
      'A depreciating rupee can contribute to imported inflation but is a distinct phenomenon.',
    ],
  },
  {
    id: 'Q010', topicId: 'ECO002', difficulty: 'Medium', source: 'authored',
    stem: 'Which body determines the policy interest rate in India?',
    options: [
      'The Ministry of Finance',
      'The Monetary Policy Committee of the Reserve Bank of India',
      'The Central Board of Directors of the RBI acting alone',
      'The Financial Stability and Development Council',
    ],
    answer: 1,
    explanation: 'The Monetary Policy Committee, a statutory body under the RBI Act, 1934 following amendments made by the Finance Act, 2016, sets the repo rate. It has six members and the Governor holds a casting vote in the event of a tie.',
    distractors: [
      'The Ministry of Finance conducts fiscal policy. Conflating the Budget with the policy rate is the standard slip here.',
      '',
      'The Central Board governs the RBI as an institution; the rate decision was moved to a statutory committee precisely to separate the two.',
      'The FSDC coordinates across financial regulators and has no rate-setting power.',
    ],
  },
  {
    id: 'Q011', topicId: 'ENV001', difficulty: 'Easy', source: 'authored',
    stem: 'Biodiversity is conventionally described at which three levels?',
    options: [
      'Genetic, species and ecosystem',
      'Plant, animal and microbial',
      'Terrestrial, freshwater and marine',
      'Local, regional and global',
    ],
    answer: 0,
    explanation: 'The three conventional levels are genetic diversity within a species, species diversity within a community, and ecosystem diversity across a landscape.',
    distractors: [
      '',
      'This is a taxonomic grouping of organisms, not a description of levels of diversity.',
      'These are habitat categories. They describe where diversity occurs rather than the levels at which it is measured.',
      'These are spatial scales, which are a real way of describing diversity but not the conventional three levels.',
    ],
  },
  {
    id: 'Q012', topicId: 'ENV002', difficulty: 'Easy', source: 'authored',
    stem: 'Approximately what proportion of energy is transferred between successive trophic levels in an ecosystem?',
    options: ['One per cent', 'Ten per cent', 'Fifty per cent', 'Ninety per cent'],
    answer: 1,
    explanation: 'Roughly ten per cent of the energy at one trophic level transfers to the next, the rest being lost mainly as heat in respiration. This is why food chains are short and why top predators are comparatively few.',
    distractors: [
      'One per cent is closer to the efficiency with which producers capture incident solar radiation — a different quantity that is easily confused with trophic transfer.',
      '',
      'Fifty per cent would make long food chains energetically possible, which they are not.',
      'Ninety per cent inverts the relationship: around ninety per cent is lost, not transferred.',
    ],
  },
  {
    id: 'Q013', topicId: 'POL003', difficulty: 'Medium', source: 'authored',
    stem: 'With reference to a Money Bill, which one of the following is correct?',
    options: [
      'It may be introduced in either House of Parliament',
      'The Rajya Sabha may amend it but must return it within fourteen days',
      'The Speaker of the Lok Sabha certifies whether a Bill is a Money Bill, and that certificate is final',
      'It requires the prior recommendation of the Rajya Sabha',
    ],
    answer: 2,
    explanation: 'Under Article 110(3) the Speaker\'s certificate on whether a Bill is a Money Bill is final. A Money Bill may be introduced only in the Lok Sabha and only on the President\'s recommendation.',
    distractors: [
      'A Money Bill can be introduced only in the Lok Sabha.',
      'The Rajya Sabha may only recommend, not amend. The fourteen-day limit is correct, which is what makes this option attractive.',
      '',
      'The recommendation required is the President\'s, not the Rajya Sabha\'s.',
    ],
  },
  {
    id: 'Q014', topicId: 'ECO002', difficulty: 'Medium', source: 'authored',
    stem: 'Which of the following is an objective of monetary policy in India?',
    options: [
      'Preparing and presenting the Union Budget',
      'Maintaining price stability while keeping in mind the objective of growth',
      'Appointing Governors of States',
      'Conducting the decennial population census',
    ],
    answer: 1,
    explanation: 'The RBI Act, as amended, states the primary objective of monetary policy as maintaining price stability while keeping in mind the objective of growth. This is operationalised through a flexible inflation target on headline CPI.',
    distractors: [
      'The Budget is fiscal policy, prepared by the Ministry of Finance.',
      '',
      'Governors are appointed by the President. This belongs to constitutional practice, not monetary policy.',
      'The census is conducted by the Registrar General and Census Commissioner.',
    ],
  },
  {
    id: 'Q015', topicId: 'GEO001', difficulty: 'Medium', source: 'authored',
    stem: 'Which of the following influence the Indian summer monsoon?\n1. Differential heating of land and sea\n2. The shift of the subtropical westerly jet stream\n3. The Tibetan plateau acting as an elevated heat source\n4. The El Nino Southern Oscillation\nSelect the correct answer using the code given below:',
    options: ['1 and 2 only', '1, 2 and 3 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    answer: 3,
    explanation: 'All four influence the monsoon. Differential heating establishes the pressure gradient, the northward shift of the subtropical westerly jet removes the block on the burst, the Tibetan plateau strengthens the upper-level circulation as an elevated heat source, and ENSO modulates strength between years.',
    distractors: [
      'Omitting the plateau and ENSO reduces the monsoon to the schoolbook land-and-sea explanation.',
      'Omitting ENSO leaves out the main source of interannual variation.',
      'Omitting differential heating removes the mechanism that drives the system in the first place.',
      '',
    ],
  },
  {
    id: 'Q016', topicId: 'HIS001', difficulty: 'Medium', source: 'authored',
    stem: 'Who was the Governor-General of India at the time of the Revolt of 1857?',
    options: ['Lord Dalhousie', 'Lord Canning', 'Lord Curzon', 'Lord Ripon'],
    answer: 1,
    explanation: 'Lord Canning was Governor-General during the revolt and became the first Viceroy under Crown rule in 1858.',
    distractors: [
      'Lord Dalhousie, whose Doctrine of Lapse and annexation of Awadh were among the causes, had left office in 1856 — which is exactly why this option attracts.',
      '',
      'Lord Curzon was Viceroy from 1899 and is associated with the partition of Bengal in 1905.',
      'Lord Ripon was Viceroy from 1880 and is associated with the Ilbert Bill and local self-government.',
    ],
  },
  {
    id: 'Q017', topicId: 'ENV001', difficulty: 'Medium', source: 'authored',
    stem: 'An endemic species is best described as one that is:',
    options: [
      'Found across many continents',
      'Restricted naturally to a particular geographical region and found nowhere else',
      'Migratory between two defined regions each year',
      'Already extinct in the wild but surviving in captivity',
    ],
    answer: 1,
    explanation: 'An endemic species occurs naturally in one geographical area and nowhere else. High endemism combined with substantial habitat loss is the criterion that defines a biodiversity hotspot.',
    distractors: [
      'A species found across many continents is cosmopolitan, the opposite of endemic.',
      '',
      'Migratory species move seasonally and are often the opposite of restricted in range.',
      'Extinct in the wild is an IUCN conservation status, not a statement about geographical range.',
    ],
  },
]


/**
 * Coverage fill. Every topic needs at least three questions or it cannot be
 * practised, which `npm run test:data` enforces. These were written from the
 * same knowledge entries the mentor teaches from, so an explanation a student
 * reads and a question they then attempt do not contradict each other.
 */
const COVERAGE_BANK: Question[] = [
  // ---- POL002 Directive Principles
  {
    id: 'Q101', topicId: 'POL002', difficulty: 'Medium', source: 'authored',
    stem: 'Which Article states that the Directive Principles, though not enforceable by any court, are nevertheless fundamental in the governance of the country?',
    options: ['Article 36', 'Article 37', 'Article 38', 'Article 39'],
    answer: 1,
    explanation: 'Article 37 makes both statements in a single provision: the Principles shall not be enforceable by any court, and they are nevertheless fundamental in the governance of the country, with a duty on the State to apply them in making laws.',
    distractors: [
      'Article 36 simply defines "the State" for Part IV.',
      '',
      'Article 38 directs the State to secure a social order for the welfare of the people.',
      'Article 39 lists specific principles of policy, including equal pay for equal work.',
    ],
  },
  {
    id: 'Q102', topicId: 'POL002', difficulty: 'Hard', source: 'authored',
    stem: 'In which case did the Supreme Court hold that the Constitution is founded on the balance between Parts III and IV, and that giving absolute primacy to one over the other disturbs its harmony?',
    options: ['Champakam Dorairajan (1951)', 'Kesavananda Bharati (1973)', 'Minerva Mills (1980)', 'Maneka Gandhi (1978)'],
    answer: 2,
    explanation: 'Minerva Mills struck down the 42nd Amendment\'s extension of Article 31C protection to all Directive Principles, holding that the balance between Parts III and IV is itself part of the basic structure.',
    distractors: [
      'Champakam Dorairajan subordinated Part IV to Part III, which is the opposite proposition.',
      'Kesavananda established the basic structure doctrine and upheld part of Article 31C, but the harmony formulation came later.',
      '',
      'Maneka Gandhi concerned Article 21 and the due-process reading of Articles 14, 19 and 21 together.',
    ],
  },
  // ---- POL004 The President
  {
    id: 'Q103', topicId: 'POL004', difficulty: 'Medium', source: 'authored',
    stem: 'The President of India is elected by an electoral college consisting of:',
    options: [
      'All members of both Houses of Parliament and all members of State legislatures',
      'Elected members of both Houses of Parliament and elected members of the legislative assemblies of States',
      'Members of the Lok Sabha and the State legislative assemblies only',
      'All citizens, by direct election',
    ],
    answer: 1,
    explanation: 'The electoral college comprises the elected members of both Houses of Parliament and the elected members of the legislative assemblies of the States, including Delhi and Puducherry. Nominated members do not vote.',
    distractors: [
      'Nominated members of Parliament and members of legislative councils are excluded.',
      '',
      'Rajya Sabha members do participate, so confining it to the Lok Sabha is wrong.',
      'The election is indirect, which is why the President is a constitutional rather than a popular head.',
    ],
  },
  {
    id: 'Q104', topicId: 'POL004', difficulty: 'Medium', source: 'authored',
    stem: 'Under Article 123, an ordinance promulgated by the President ceases to operate at the expiry of how long from the reassembly of Parliament?',
    options: ['Two weeks', 'Six weeks', 'Three months', 'Six months'],
    answer: 1,
    explanation: 'An ordinance must be laid before both Houses and ceases to operate six weeks from the reassembly of Parliament, unless disapproved earlier by resolutions of both Houses.',
    distractors: [
      'Two weeks is not a period used in the ordinance provisions.',
      '',
      'Three months is not the constitutional period here, though it appears elsewhere in the Constitution.',
      'Six months is the maximum gap permitted between parliamentary sessions, which is a different rule and the reason this option attracts.',
    ],
  },
  {
    id: 'Q105', topicId: 'POL004', difficulty: 'Hard', source: 'authored',
    stem: 'Which of the following statements about Article 74(1) is correct?',
    options: [
      'The President may act entirely at discretion in all matters',
      'The President shall act on the aid and advice of the Council of Ministers, and may require it to reconsider once',
      'The advice of the Council of Ministers is binding and cannot be returned for reconsideration',
      'The President is required to consult the Supreme Court before acting on ministerial advice',
    ],
    answer: 1,
    explanation: 'The 42nd Amendment made ministerial advice binding on the President; the 44th Amendment added the power to require reconsideration once, after which the President must act on the advice tendered.',
    distractors: [
      'Discretion survives only in a narrow set of situations, such as appointing a Prime Minister when no party has a clear majority.',
      '',
      'The power to require reconsideration once was added by the 44th Amendment, so this understates the office.',
      'There is no such consultation requirement; Article 143 advisory opinions are sought on the government\'s advice.',
    ],
  },
  // ---- ECO004 GDP and GVA
  {
    id: 'Q106', topicId: 'ECO004', difficulty: 'Medium', source: 'authored',
    stem: 'The relationship between Gross Value Added at basic prices and Gross Domestic Product at market prices is best expressed as:',
    options: [
      'GDP = GVA + product taxes − product subsidies',
      'GDP = GVA − product taxes + product subsidies',
      'GDP = GVA + total government expenditure',
      'GDP and GVA are identical measures reported by different agencies',
    ],
    answer: 0,
    explanation: 'GVA measures output at basic prices, before product taxes and after subsidies. Adding product taxes and deducting product subsidies converts it to GDP at market prices.',
    distractors: [
      '',
      'This inverts the adjustment, which would make GDP fall when indirect taxes rise.',
      'Government expenditure is already captured within output; adding it would double-count.',
      'They differ precisely by the net product tax wedge, which is why a GST change can move GDP without changing production.',
    ],
  },
  {
    id: 'Q107', topicId: 'ECO004', difficulty: 'Medium', source: 'authored',
    stem: 'The GDP deflator is defined as:',
    options: [
      'Real GDP divided by nominal GDP',
      'Nominal GDP divided by real GDP',
      'The year-on-year change in the Consumer Price Index',
      'GDP at market prices divided by GDP at factor cost',
    ],
    answer: 1,
    explanation: 'The deflator is nominal GDP divided by real GDP, usually expressed as an index. Unlike CPI it covers everything produced domestically rather than a fixed consumption basket, which is why the two can diverge.',
    distractors: [
      'This inverts the ratio and would fall when prices rise.',
      '',
      'CPI tracks a fixed consumption basket including imports; the deflator covers domestic production.',
      'That ratio reflects net indirect taxes, not a general price measure.',
    ],
  },
  {
    id: 'Q108', topicId: 'ECO004', difficulty: 'Hard', source: 'authored',
    stem: 'Which of the following is a recognised limitation of GDP as a measure of welfare?\n1. It omits unpaid domestic and care work\n2. It is silent on how output is distributed\n3. It does not deduct depletion of natural capital\n4. It counts defensive expenditure as output\nSelect the correct answer using the code given below:',
    options: ['1 and 2 only', '1, 2 and 3 only', '2, 3 and 4 only', '1, 2, 3 and 4'],
    answer: 3,
    explanation: 'All four are standard limitations. GDP measures the value of recorded market output, which is why unpaid work is excluded, distribution is invisible, natural capital depletion is not deducted, and spending to repair damage registers as a positive contribution.',
    distractors: [
      'Omits the natural capital and defensive expenditure critiques, which are central to green accounting.',
      'Omits defensive expenditure, the point behind the observation that cleaning an oil spill raises GDP.',
      'Omits unpaid work, the critique with the clearest distributional consequence.',
      '',
    ],
  },
  // ---- HIS001 Revolt of 1857
  {
    id: 'Q109', topicId: 'HIS001', difficulty: 'Medium', source: 'authored',
    stem: 'Which legislation transferred the governance of India from the East India Company to the British Crown?',
    options: ['Charter Act, 1833', 'Government of India Act, 1858', 'Indian Councils Act, 1861', 'Government of India Act, 1919'],
    answer: 1,
    explanation: 'The Government of India Act, 1858 ended Company rule, vested governance in the Crown, created the office of Secretary of State for India assisted by a Council, and converted the Governor-General into the Viceroy.',
    distractors: [
      'The Charter Act of 1833 centralised administration and made the Governor-General of Bengal the Governor-General of India, but left the Company in place.',
      '',
      'The Indian Councils Act, 1861 began the association of Indians with legislation, after Crown rule had already begun.',
      'The 1919 Act introduced dyarchy in the provinces, six decades later.',
    ],
  },
  // ---- HIS002 Mauryan Empire
  {
    id: 'Q110', topicId: 'HIS002', difficulty: 'Medium', source: 'authored',
    stem: 'Ashoka\'s policy of Dhamma is best described as:',
    options: [
      'The establishment of Buddhism as the state religion',
      'A public ethic of non-violence, tolerance and welfare, promoted through officials and edicts',
      'A code of criminal law applied uniformly across the empire',
      'A system of land revenue assessment',
    ],
    answer: 1,
    explanation: 'Dhamma was a public ethic rather than a conversion of the state. It urged non-violence, restraint, respect between sects and welfare measures, and was propagated through the edicts and through dhamma-mahamattas appointed for the purpose.',
    distractors: [
      'Ashoka was personally a Buddhist, but the edicts urge respect between sects rather than establishing one. This is the commonest misreading.',
      '',
      'Dhamma was not a penal code; the Arthashastra tradition deals with law and punishment separately.',
      'Revenue assessment is a separate administrative subject entirely.',
    ],
  },
  {
    id: 'Q111', topicId: 'HIS002', difficulty: 'Hard', source: 'authored',
    stem: 'Why do historians treat the Arthashastra with caution as evidence for Mauryan administration?',
    options: [
      'It survives only in fragments quoted by later Greek writers',
      'Its dating is contested and it describes an ideal of statecraft rather than an observed administration',
      'It was written in a script that has not been deciphered',
      'It deals exclusively with military matters',
    ],
    answer: 1,
    explanation: 'The text is a treatise on statecraft, prescriptive rather than descriptive, and its dating is disputed — Kangle argued for a Mauryan core while later statistical work suggested composite authorship over centuries. That is why the edicts, which are contemporary and in Ashoka\'s own voice, carry more weight.',
    distractors: [
      'It is the Indica of Megasthenes that survives only in fragments quoted by later writers.',
      '',
      'Brahmi was deciphered by Prinsep in 1837, which is what made the edicts readable.',
      'The text covers administration, law, economy and diplomacy as well as war.',
    ],
  },
  // ---- HIS003 Mughal Administration
  {
    id: 'Q112', topicId: 'HIS003', difficulty: 'Medium', source: 'authored',
    stem: 'In the mansabdari system, the terms zat and sawar respectively denoted:',
    options: [
      'The revenue assignment and the territory it covered',
      'Personal rank and pay, and the cavalry contingent to be maintained',
      'The religious and the military duties of an officer',
      'Hereditary status and the right of succession',
    ],
    answer: 1,
    explanation: 'Zat fixed personal rank, status and pay; sawar fixed the number of cavalrymen the holder had to maintain. The two numbers together defined a mansabdar\'s obligation and entitlement.',
    distractors: [
      'A revenue assignment was a jagir, which is a separate concept from the rank itself.',
      '',
      'Mansabs were civil and military ranks, with no religious component.',
      'Mansabs were expressly not hereditary — that is what kept the nobility dependent on the emperor.',
    ],
  },
  {
    id: 'Q113', topicId: 'HIS003', difficulty: 'Hard', source: 'authored',
    stem: 'Akbar\'s zabti or dahsala system of land revenue assessment was based on:',
    options: [
      'A fixed share of the actual harvest, collected in kind each season',
      'Measured area combined with a ten-year average of produce prices, with the demand fixed in cash',
      'A lump sum negotiated annually with village headmen',
      'A permanent settlement with landholders, fixed in perpetuity',
    ],
    answer: 1,
    explanation: 'The dahsala system assessed on measured area using a ten-year average of yields and prices, and fixed the demand in cash. Fixing it in cash pushed cultivators toward the market, which is its wider significance.',
    distractors: [
      'Collection in kind as a share of the harvest describes ghalla-bakhshi or batai, an alternative used where measurement was impractical.',
      '',
      'Annual negotiation describes nasaq, another alternative method.',
      'Permanent Settlement was a colonial arrangement in Bengal under Cornwallis, two centuries later.',
    ],
  },
  // ---- GEO002 Plate Tectonics
  {
    id: 'Q114', topicId: 'GEO002', difficulty: 'Medium', source: 'authored',
    stem: 'Fold mountains such as the Himalaya are formed at which type of plate boundary?',
    options: [
      'Divergent, where plates move apart',
      'Convergent, where two continental plates collide',
      'Transform, where plates slide past each other',
      'Convergent, where an oceanic plate subducts beneath another oceanic plate',
    ],
    answer: 1,
    explanation: 'Continent-to-continent convergence produces fold mountains, because neither plate is dense enough to subduct and the crust is instead crumpled and thickened. The Himalaya continue to rise because that collision is ongoing.',
    distractors: [
      'Divergence produces mid-ocean ridges and rift valleys.',
      '',
      'Transform boundaries produce shearing and shallow earthquakes, as along the San Andreas.',
      'Ocean-to-ocean convergence produces island arcs and deep trenches rather than fold mountains.',
    ],
  },
  {
    id: 'Q115', topicId: 'GEO002', difficulty: 'Hard', source: 'authored',
    stem: 'Which observation provided the decisive evidence for sea-floor spreading?',
    options: [
      'The matching coastlines of South America and Africa',
      'Symmetric magnetic striping of the ocean floor about mid-ocean ridges',
      'The presence of marine fossils in the Himalaya',
      'The global distribution of deserts along the tropics',
    ],
    answer: 1,
    explanation: 'Palaeomagnetic striping, symmetric on either side of mid-ocean ridges and corresponding to reversals of the Earth\'s magnetic field, showed that new crust forms at ridges and moves outward. The age of the ocean floor increasing away from ridges corroborated it.',
    distractors: [
      'Matching coastlines prompted Wegener\'s continental drift hypothesis but could not demonstrate a mechanism, which is why it was rejected for decades.',
      '',
      'Marine fossils in the Himalaya evidence the former Tethys sea and the collision, not sea-floor spreading as such.',
      'Desert distribution follows atmospheric circulation and has no bearing on tectonics.',
    ],
  },
  // ---- GEO003 Indian Rivers
  {
    id: 'Q116', topicId: 'GEO003', difficulty: 'Medium', source: 'authored',
    stem: 'The Narmada and the Tapi differ from most other peninsular rivers in that they:',
    options: [
      'Are perennial, being fed by Himalayan snowmelt',
      'Flow westward through rift valleys and form estuaries rather than deltas',
      'Rise in the Western Ghats and flow east to the Bay of Bengal',
      'Are entirely groundwater-fed and do not depend on the monsoon',
    ],
    answer: 1,
    explanation: 'Both flow west through rift valleys — structurally controlled troughs — and discharge into the Arabian Sea as estuaries. A rift-confined graded course does not spread sediment in the way an aggrading deltaic one does.',
    distractors: [
      'They are peninsular and rain-fed; snowmelt feeds Himalayan rivers.',
      '',
      'That describes the east-flowing peninsular rivers such as the Godavari and Krishna.',
      'They are monsoon-dependent like other peninsular rivers.',
    ],
  },
  {
    id: 'Q117', topicId: 'GEO003', difficulty: 'Hard', source: 'authored',
    stem: 'The fact that the Indus, Sutlej and Brahmaputra cut transverse gorges through the Himalaya is usually explained by describing them as:',
    options: ['Consequent rivers', 'Antecedent rivers', 'Subsequent rivers', 'Obsequent rivers'],
    answer: 1,
    explanation: 'Antecedent drainage means the river predates the present elevation of the range and maintained its course by incising as the land rose. It is an inference from gorge morphology and gradient rather than direct evidence, and headward capture is an alternative account.',
    distractors: [
      'A consequent river follows the original slope of the land and would not cut through a rising barrier.',
      '',
      'A subsequent river develops along a line of structural weakness, usually joining a consequent stream.',
      'An obsequent river flows opposite to the direction of the original slope.',
    ],
  },
  // ---- ECO001 Inflation
  {
    id: 'Q118', topicId: 'ECO001', difficulty: 'Medium', source: 'authored',
    stem: 'A sharp rise in global crude oil prices feeding into transport and manufacturing costs in India is an example of:',
    options: ['Demand-pull inflation', 'Cost-push inflation', 'Deflation', 'Disinflation'],
    answer: 1,
    explanation: 'Cost-push inflation arises when input costs rise and producers pass them on, independently of demand. Crude oil is the textbook Indian case because it is imported and feeds into almost every supply chain.',
    distractors: [
      'Demand-pull arises when aggregate demand outruns supply capacity, which is not what an input cost shock describes.',
      '',
      'Deflation is a sustained fall in the general price level.',
      'Disinflation is a slowing in the rate of inflation, which is still a rise in prices — a distinction worth holding.',
    ],
  },
  {
    id: 'Q119', topicId: 'ECO001', difficulty: 'Medium', source: 'authored',
    stem: 'Which of the following groups generally gains from unanticipated inflation?',
    options: ['Pensioners on a fixed nominal income', 'Creditors who have lent at a fixed nominal rate', 'Debtors repaying a fixed nominal loan', 'Holders of cash savings'],
    answer: 2,
    explanation: 'Inflation redistributes from creditors to debtors, because a fixed nominal debt is repaid in money worth less than when it was borrowed. Those on fixed nominal incomes and holders of cash lose purchasing power.',
    distractors: [
      'A fixed pension buys less each year, so pensioners lose.',
      'Creditors are repaid in cheaper money, so they lose.',
      '',
      'Cash loses purchasing power, which is the most direct loss of all.',
    ],
  },
  // ---- ENV002 Ecosystems
  {
    id: 'Q120', topicId: 'ENV002', difficulty: 'Medium', source: 'authored',
    stem: 'Which of the following ecological pyramids can never be inverted?',
    options: ['Pyramid of numbers', 'Pyramid of biomass', 'Pyramid of energy', 'All three can be inverted'],
    answer: 2,
    explanation: 'The pyramid of energy is always upright, because energy is lost at each transfer and no trophic level can contain more energy than the one below it. Numbers can invert — one tree supporting many insects — and biomass can invert in aquatic systems with rapidly reproducing phytoplankton.',
    distractors: [
      'Numbers invert readily, as with a single tree and its insect population.',
      'Biomass inverts in open-water systems where producer turnover is very rapid.',
      '',
      'The energy pyramid cannot invert, so this is wrong.',
    ],
  },
  {
    id: 'Q121', topicId: 'ENV002', difficulty: 'Medium', source: 'authored',
    stem: 'Ecological succession beginning on a bare rock surface where no soil exists is termed:',
    options: ['Secondary succession', 'Primary succession', 'Retrogressive succession', 'Climax succession'],
    answer: 1,
    explanation: 'Primary succession begins where no soil is present, so pioneer species such as lichens must first create it. Secondary succession follows a disturbance on a site where soil remains, which is why it proceeds much faster.',
    distractors: [
      'Secondary succession follows disturbance where soil is already present.',
      '',
      'Retrogressive succession describes degradation of a community rather than its development.',
      'A climax community is the endpoint, not a kind of succession — and the single fixed endpoint model has itself been revised.',
    ],
  },
  // ---- ENV003 Climate Change
  {
    id: 'Q122', topicId: 'ENV003', difficulty: 'Medium', source: 'authored',
    stem: 'The Paris Agreement differs from the Kyoto Protocol principally in that it:',
    options: [
      'Sets legally binding emission reduction targets for all parties',
      'Relies on Nationally Determined Contributions set by each party, with a five-yearly review',
      'Applies only to developed countries listed in Annex I',
      'Replaced the UNFCCC as the governing framework convention',
    ],
    answer: 1,
    explanation: 'Kyoto imposed top-down binding targets on developed countries only. Paris moved to a bottom-up architecture in which every party submits a Nationally Determined Contribution, with a ratchet mechanism of five-yearly review intended to raise ambition over time.',
    distractors: [
      'The targets themselves are not legally binding; the procedural obligations to submit and report are.',
      '',
      'Annex I-only coverage describes Kyoto, which is exactly the difference being tested.',
      'Paris operates under the UNFCCC rather than replacing it.',
    ],
  },
  {
    id: 'Q123', topicId: 'ENV003', difficulty: 'Hard', source: 'authored',
    stem: 'The principle of common but differentiated responsibilities rests chiefly on the argument that:',
    options: [
      'Developing countries emit less in absolute terms today',
      'The atmospheric constraint is a function of cumulative historical emissions, which developed countries largely created',
      'Developing countries lack the technology to reduce emissions',
      'Climate change affects developed countries more severely',
    ],
    answer: 1,
    explanation: 'Warming responds to the accumulated stock of greenhouse gases, not to one year\'s flow. Countries that industrialised early contributed most of that stock, which is the basis for differentiating responsibility despite current annual emissions telling a different story.',
    distractors: [
      'Several developing countries are now among the largest annual emitters, so the absolute-flow argument is weak and increasingly contested.',
      '',
      'Technology and finance gaps are grounds for support, but the responsibility argument rests on historical emissions.',
      'Developing countries are generally more exposed and less able to adapt, so this inverts the position.',
    ],
  },
]

export const QUESTIONS: Question[] = [...SPEC_BANK, ...COVERAGE_BANK, ...REMAPPED]
export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]))

export function questionsForTopic(topicId: string): Question[] {
  return QUESTIONS.filter((q) => q.topicId === topicId)
}

export function questionCountByTopic(): Record<string, number> {
  const out: Record<string, number> = {}
  for (const q of QUESTIONS) out[q.topicId] = (out[q.topicId] ?? 0) + 1
  return out
}
