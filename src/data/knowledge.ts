// ---------------------------------------------------------------------------
// The knowledge base the mentor retrieves from (spec §14, Component 2).
//
// PROVENANCE AND LIMITS. This content was written by a language model against
// the UPSC CSE syllabus and spot-checked by hand. It has NOT been reviewed by
// a subject expert. Every entry carries `sources`, which name the standard
// reference a student should verify against — the mentor shows them, and it
// never presents itself as the authority.
//
// Spec §15 requires that the product never fabricate constitutional articles,
// dates or examination questions. Where a fact is contested or version-
// dependent, the entry says so in `caution` rather than asserting a number.
// ---------------------------------------------------------------------------

export type Level = 'beginner' | 'standard' | 'advanced'

export interface KeyGroup {
  heading: string
  items: string[]
}

export interface Source {
  title: string
  kind: 'constitution' | 'textbook' | 'official' | 'report'
}

export interface Entry {
  topicId: string
  /** One line the mentor can lead with. */
  gist: string
  beginner: string
  standard: string
  advanced: string
  groups: KeyGroup[]
  sources: Source[]
  /** Topics students routinely confuse this with, and the distinction. */
  confusions: Array<{ withTopicId: string; note: string }>
  /** Socratic openers — asked instead of answering, when the student asks "why". */
  socratic: string[]
  caution?: string
}

export const ENTRIES: Entry[] = [
  // ------------------------------------------------------------- POLITY
  {
    topicId: 'POL001',
    gist: 'Six rights the Constitution guarantees against the State, enforceable directly in court.',
    beginner:
      'Think of Fundamental Rights as protections the Constitution gives you that the government itself cannot take away. If the State breaks one, you can go straight to the Supreme Court about it — you do not have to start at the bottom of the court system. There are six of them, and they are in Part III of the Constitution.',
    standard:
      'Fundamental Rights are contained in Part III, Articles 12 to 35. They are enforceable against the State, which Article 12 defines broadly enough to include local authorities. They are not absolute: each carries reasonable restrictions written into the Constitution itself. Article 32 gives the right to move the Supreme Court directly for their enforcement, which Ambedkar called the very soul of the Constitution. Some rights are available to citizens only — notably Articles 15, 16, 19 and 29 — while others, such as Articles 14 and 21, extend to all persons.',
    advanced:
      'The significant movement in this area has been judicial rather than legislative. Article 21 was read narrowly in A.K. Gopalan (1950) and expansively in Maneka Gandhi (1978), which imported a due-process requirement by reading Articles 14, 19 and 21 together. That reading is what allowed the Court subsequently to locate privacy, a clean environment and livelihood within Article 21. The relationship with Part IV was settled in Kesavananda Bharati (1973) and refined in Minerva Mills (1980), which held that the balance between Parts III and IV is itself part of the basic structure, so neither can be sacrificed wholesale to the other.',
    groups: [
      { heading: 'Right to Equality — Articles 14 to 18', items: ['Equality before law and equal protection of the laws', 'Prohibition of discrimination on grounds of religion, race, caste, sex or place of birth', 'Equality of opportunity in public employment', 'Abolition of untouchability', 'Abolition of titles'] },
      { heading: 'Right to Freedom — Articles 19 to 22', items: ['Six freedoms including speech and expression, assembly, association, movement, residence and profession', 'Protection in respect of conviction for offences', 'Protection of life and personal liberty', 'Protection against arrest and detention in certain cases'] },
      { heading: 'Right against Exploitation — Articles 23 and 24', items: ['Prohibition of traffic in human beings and forced labour', 'Prohibition of employment of children in hazardous work'] },
      { heading: 'Right to Freedom of Religion — Articles 25 to 28', items: ['Freedom of conscience and free profession, practice and propagation of religion', 'Freedom to manage religious affairs', 'Freedom from taxation for promotion of a religion', 'Freedom from religious instruction in certain educational institutions'] },
      { heading: 'Cultural and Educational Rights — Articles 29 and 30', items: ['Protection of the interests of minorities', 'Right of minorities to establish and administer educational institutions'] },
      { heading: 'Right to Constitutional Remedies — Article 32', items: ['The right to move the Supreme Court directly for enforcement of the rights in Part III', 'Five writs: habeas corpus, mandamus, prohibition, certiorari and quo warranto'] },
    ],
    sources: [
      { title: 'Constitution of India, Part III (Articles 12–35)', kind: 'constitution' },
      { title: 'M. Laxmikanth, Indian Polity', kind: 'textbook' },
      { title: 'D.D. Basu, Introduction to the Constitution of India', kind: 'textbook' },
    ],
    confusions: [
      { withTopicId: 'POL002', note: 'Fundamental Rights are enforceable in a court and restrain the State; Directive Principles are not enforceable and direct the State. The commonest error is treating them as opposed — Minerva Mills held the balance between them is part of the basic structure.' },
    ],
    socratic: [
      'If a right could not be enforced in a court, what would be left of it?',
      'Why do you think some rights apply to all persons while others apply only to citizens?',
    ],
  },
  {
    topicId: 'POL002',
    gist: 'Instructions to the State in Part IV, not enforceable by a court, aimed at social and economic justice.',
    beginner:
      'Directive Principles are goals the Constitution sets for the government — things like fair wages, free education for children, and protecting the environment. The difference from Fundamental Rights is that you cannot take the government to court for failing to meet them. They are instructions, not weapons.',
    standard:
      'The Directive Principles are in Part IV, Articles 36 to 51. Article 37 states plainly that they are not enforceable by any court, and in the same breath that they are nevertheless fundamental in the governance of the country and that it shall be the duty of the State to apply them in making laws. They are usually grouped as socialistic, Gandhian and liberal-intellectual. Several have been given effect by legislation — Article 39A by legal services authorities, Article 45 through the Right to Education, Article 40 through the 73rd Amendment.',
    advanced:
      'The jurisprudence is a story of changing relationship rather than fixed hierarchy. Champakam Dorairajan (1951) subordinated Part IV to Part III. Article 31C, inserted by the 25th Amendment, tried to invert that for laws giving effect to Articles 39(b) and (c). Kesavananda upheld the first part of Article 31C and struck the clause barring judicial review. Minerva Mills then struck down the 42nd Amendment\'s extension of that protection to all Directive Principles, holding that the Constitution is founded on the balance between the two Parts and that to give absolute primacy to one over the other is to disturb its harmony.',
    groups: [
      { heading: 'Socialistic principles', items: ['Article 38 — welfare of the people and minimising inequalities', 'Article 39 — adequate means of livelihood, equitable distribution of material resources, equal pay for equal work', 'Article 41 — right to work, education and public assistance', 'Article 43 — living wage for workers'] },
      { heading: 'Gandhian principles', items: ['Article 40 — organisation of village panchayats', 'Article 43 — promotion of cottage industries', 'Article 46 — promotion of the educational and economic interests of weaker sections', 'Article 47 — prohibition of intoxicating drinks and drugs', 'Article 48 — organisation of agriculture and animal husbandry'] },
      { heading: 'Liberal and intellectual principles', items: ['Article 44 — uniform civil code', 'Article 45 — early childhood care and education', 'Article 48A — protection and improvement of the environment', 'Article 50 — separation of judiciary from executive', 'Article 51 — promotion of international peace and security'] },
    ],
    sources: [
      { title: 'Constitution of India, Part IV (Articles 36–51)', kind: 'constitution' },
      { title: 'M. Laxmikanth, Indian Polity', kind: 'textbook' },
    ],
    confusions: [
      { withTopicId: 'POL001', note: 'Both constrain how the State behaves. Fundamental Rights do it by giving a citizen something to sue with; Directive Principles do it by setting an aim the State is told to pursue. Non-enforceable does not mean unimportant — Article 37 says so expressly.' },
    ],
    socratic: [
      'If the Principles cannot be enforced, what work do you think Article 37 is doing by calling them fundamental in governance?',
      'Can you think of a law passed in the last twenty years that gave a Directive Principle real force?',
    ],
  },
  {
    topicId: 'POL003',
    gist: 'A bicameral legislature in which the two Houses are deliberately unequal.',
    beginner:
      'Parliament has two Houses. The Lok Sabha is directly elected by voters and is the stronger of the two, because the government stays in office only while it holds the confidence of that House. The Rajya Sabha represents the States, is elected indirectly by State legislatures, and is never dissolved — a third of its members simply retire every two years. On money matters the Rajya Sabha can suggest changes but cannot force them, which is the clearest place the two Houses are deliberately unequal.',
    standard:
      'Parliament consists of the President and two Houses. The Lok Sabha is directly elected, has a five-year term, and the Council of Ministers is collectively responsible to it alone under Article 75(3). The Rajya Sabha is indirectly elected by State legislative assemblies, is a permanent House that is not subject to dissolution, and about one-third of its members retire every two years. On Money Bills the Rajya Sabha may only recommend and must return the Bill within fourteen days; the Speaker certifies what is a Money Bill under Article 110 and that certificate is final. The Rajya Sabha has two exclusive powers: Article 249, allowing Parliament to legislate on a State List entry in the national interest, and Article 312, creating an All-India Service — both needing a two-thirds majority of members present and voting.',
    advanced:
      'The interesting questions are about where the asymmetry has been stretched. The Money Bill route has been used to carry provisions whose connection to Article 110 is contested, and the finality of the Speaker\'s certificate under Article 110(3) limits how far that can be examined — Rojer Mathew (2019) referred aspects of the question to a larger bench. The anti-defection provisions in the Tenth Schedule shift power toward the party whip and away from the individual member, which changes what a deliberative chamber can actually deliberate. Kihoto Hollohan (1992) upheld the Schedule while holding the Presiding Officer\'s decision open to judicial review.',
    groups: [
      { heading: 'Lok Sabha', items: ['Directly elected from territorial constituencies', 'Five-year term, dissolvable', 'Council of Ministers is responsible to it (Article 75(3))', 'A no-confidence motion lies only here, needing 50 members to rise in support'] },
      { heading: 'Rajya Sabha', items: ['Elected by elected members of State legislative assemblies by proportional representation', 'Permanent House, not subject to dissolution; one-third retire every two years', 'May only recommend on a Money Bill, and must return it within fourteen days', 'Exclusive powers under Article 249 and Article 312'] },
      { heading: 'How a Money Bill differs', items: ['Introduced only in the Lok Sabha, on the President\'s recommendation', 'Defined by Article 110; the Speaker\'s certificate is final', 'Rajya Sabha cannot amend it, only recommend', 'Fourteen-day limit for return (Article 109)'] },
    ],
    sources: [
      { title: 'Constitution of India, Part V, Chapter II (Articles 79–122)', kind: 'constitution' },
      { title: 'M. Laxmikanth, Indian Polity', kind: 'textbook' },
      { title: 'Rules of Procedure and Conduct of Business in the Lok Sabha', kind: 'official' },
    ],
    confusions: [
      { withTopicId: 'POL004', note: 'The President is part of Parliament but is not a House. A Bill is not law until assented to, which is why the President appears in the legislative process without sitting in either chamber.' },
    ],
    socratic: [
      'Why would a federal constitution give one House to the people and the other to the States?',
      'If the Rajya Sabha cannot block a Money Bill, what stops the Lok Sabha from labelling everything a Money Bill?',
    ],
  },
  {
    topicId: 'POL004',
    gist: 'The constitutional head, who acts on ministerial advice except in a narrow set of situations.',
    beginner:
      'The President is the head of state but not the head of government. Almost everything the President does is on the advice of the Prime Minister and the Council of Ministers. The job matters most in the rare moments when that advice is unclear — for example when no party has a majority.',
    standard:
      'The President is elected indirectly by an electoral college of elected members of both Houses and of State legislative assemblies, voting by proportional representation with a single transferable vote. The weighting is designed so that the value of the States\' votes as a whole equals that of Parliament. Article 74(1) requires the President to act on the aid and advice of the Council of Ministers; the 42nd Amendment made the advice binding and the 44th allowed the President to require reconsideration once. Article 123 permits ordinances when Parliament is not in session, which must be laid before Parliament and cease to operate six weeks from reassembly.',
    advanced:
      'The discretion that remains is real but narrow: appointing a Prime Minister when no party commands a clear majority, dismissing a ministry that has lost confidence and refuses to resign, and dissolving the House in contested circumstances. On ordinances, D.C. Wadhwa (1987) condemned re-promulgation as a fraud on the Constitution, and Krishna Kumar Singh (2017) held that re-promulgation without placing an ordinance before the legislature is unconstitutional and that the satisfaction of the President is not immune from review. On the pocket veto, there is no constitutional time limit for assent to an ordinary Bill, which is where the President\'s practical leverage sits.',
    groups: [
      { heading: 'Election', items: ['Electoral college of elected MPs and elected MLAs', 'Proportional representation by single transferable vote', 'Value of an MLA\'s vote depends on the State\'s population; an MP\'s vote is uniform', 'Disputes are decided by the Supreme Court'] },
      { heading: 'Powers', items: ['Executive — appointments, including the Prime Minister and Governors', 'Legislative — summoning, dissolution, assent, ordinances under Article 123', 'Judicial — pardons and remissions under Article 72', 'Emergency — Articles 352, 356 and 360'] },
      { heading: 'The limits', items: ['Article 74(1) — bound by ministerial advice, may require reconsideration once', 'No discretion in the ordinary course of government', 'Removable only by impeachment under Article 61 for violation of the Constitution'] },
    ],
    sources: [
      { title: 'Constitution of India, Part V, Chapter I (Articles 52–78)', kind: 'constitution' },
      { title: 'M. Laxmikanth, Indian Polity', kind: 'textbook' },
    ],
    confusions: [
      { withTopicId: 'POL003', note: 'The President summons, prorogues and dissolves, and assents to Bills, but does not sit in a House and does not vote.' },
    ],
    socratic: [
      'If the President must follow advice, why elect the office at all rather than appoint it?',
      'What would stop a government from governing entirely by ordinance?',
    ],
  },
  {
    topicId: 'POL005',
    gist: 'An integrated judiciary with the power to test legislation against the Constitution.',
    beginner:
      'India has one connected court system, with the Supreme Court at the top. Its most important power is judicial review — it can strike down a law passed by Parliament if the law breaks the Constitution. That is what makes the Constitution more than a book of suggestions.',
    standard:
      'The judiciary is integrated rather than federal: the Supreme Court sits above the High Courts, which sit above the subordinate courts, and all of them apply both Union and State law. Judicial review flows from Articles 13, 32, 131 to 136 and 226. Article 32 lets a person move the Supreme Court directly for enforcement of Fundamental Rights; Article 226 gives High Courts a wider writ jurisdiction that is not confined to Fundamental Rights. Judges are appointed by the President under Articles 124 and 217, which say "after consultation with" the Chief Justice — read as concurrence by the Second and Third Judges Cases, which created the collegium.',
    advanced:
      'The basic structure doctrine, from Kesavananda Bharati (1973), holds that Parliament\'s amending power under Article 368 does not extend to altering the essential features of the Constitution. It has been applied to strike down the NJAC in 2015 and to protect free and fair elections, federalism and judicial review itself, while the Court has declined to produce an exhaustive list of what the basic structure contains. That indeterminacy is both the doctrine\'s strength and the heart of the criticism — it gives the Court the final word on the limits of its own power, with no textual anchor for the list.',
    groups: [
      { heading: 'Jurisdiction of the Supreme Court', items: ['Original — Article 131 for disputes between the Union and States', 'Writ — Article 32 for enforcement of Fundamental Rights', 'Appellate — Articles 132 to 134', 'Special leave — Article 136', 'Advisory — Article 143'] },
      { heading: 'The five writs', items: ['Habeas corpus — production of a detained person', 'Mandamus — command to perform a public duty', 'Prohibition — restraining an inferior court from exceeding jurisdiction', 'Certiorari — quashing an order of an inferior tribunal', 'Quo warranto — questioning a claim to a public office'] },
      { heading: 'Appointments', items: ['Articles 124 and 217 — appointment by the President after consultation with the Chief Justice', 'Second and Third Judges Cases read consultation as concurrence, creating the collegium', 'The 99th Amendment and the NJAC Act were struck down in 2015'] },
    ],
    sources: [
      { title: 'Constitution of India, Part V, Chapter IV and Part VI, Chapter V', kind: 'constitution' },
      { title: 'M. Laxmikanth, Indian Polity', kind: 'textbook' },
    ],
    confusions: [
      { withTopicId: 'POL001', note: 'Article 32 is itself a Fundamental Right; Article 226 is a High Court power and is wider, covering legal rights beyond Part III. Students routinely treat them as the same remedy in two places.' },
    ],
    socratic: [
      'If Parliament can amend the Constitution, what stops it from amending away the limits on its own power?',
      'Who should appoint the people who decide whether the government has acted lawfully?',
    ],
  },

  // ------------------------------------------------------------ HISTORY
  {
    topicId: 'HIS001',
    gist: 'A military mutiny that became a broad revolt, and the end of Company rule.',
    beginner:
      'In 1857 Indian soldiers in the Company\'s army rebelled, starting at Meerut. The rebellion spread to civilians across north India. It was put down within about a year, but it ended the East India Company — after it, India was ruled directly by the British Crown.',
    standard:
      'The immediate trigger was the greased cartridge of the new Enfield rifle, which soldiers believed was smeared with cow and pig fat. The structural causes ran deeper: the Doctrine of Lapse and other annexations had dispossessed rulers; the revenue settlements had pressed hard on peasants and dispossessed talukdars, especially in Awadh; and sepoy grievances over pay, promotion and service abroad had accumulated. The revolt began at Meerut in May 1857, spread to Delhi, Kanpur, Lucknow, Jhansi and Bihar, and was substantially suppressed by mid-1858. The Government of India Act, 1858 transferred governance from the Company to the Crown.',
    advanced:
      'The historiographical argument is about what the revolt was. The colonial reading as a sepoy mutiny understates the civilian participation, particularly in Awadh where the revolt had the character of a popular rising. The nationalist reading as a first war of independence projects a later unity backwards. Stokes and others have shown that participation varied with local agrarian structure rather than following a single national logic. The failure is more easily explained: no common programme beyond expelling the British, no coordinated leadership, large regions and important groups staying out, and a decisive technological and logistical asymmetry including the telegraph.',
    groups: [
      { heading: 'Causes', items: ['Political — Doctrine of Lapse, annexation of Awadh in 1856, loss of patronage', 'Economic — revenue pressure on peasants, decline of handicrafts, dispossession of talukdars', 'Military — grievances over pay, promotion and overseas service; the greased cartridge', 'Social and religious — anxiety over conversion and over social legislation'] },
      { heading: 'Centres and leaders', items: ['Delhi — Bahadur Shah Zafar, with Bakht Khan in command', 'Kanpur — Nana Saheb, with Tantia Tope', 'Lucknow — Begum Hazrat Mahal', 'Jhansi — Rani Lakshmibai', 'Bihar — Kunwar Singh'] },
      { heading: 'Consequences', items: ['Government of India Act, 1858 — Crown rule, Secretary of State for India', 'Reorganisation of the army, raising the proportion of British troops', 'Queen\'s Proclamation of 1858 — an end to annexation and a promise of religious non-interference', 'A shift in British policy toward conservative social groups'] },
    ],
    sources: [
      { title: 'Bipan Chandra, India\'s Struggle for Independence', kind: 'textbook' },
      { title: 'Government of India Act, 1858', kind: 'official' },
      { title: 'NCERT, Themes in Indian History Part III', kind: 'textbook' },
    ],
    confusions: [
      { withTopicId: 'HIS004', note: 'The revolt was not the start of the organised national movement. The Congress was founded in 1885 by a different social class with different methods, and its early leaders mostly distanced themselves from 1857.' },
    ],
    socratic: [
      'A revolt that spread across north India still failed. What does that tell you about what it was missing?',
      'Why would the British respond to a revolt by abolishing the Company that had been ruling?',
    ],
  },
  {
    topicId: 'HIS002',
    gist: 'India\'s first large centralised empire, known mainly through inscriptions and a treatise.',
    beginner:
      'Chandragupta Maurya founded the empire around 321 BCE after overthrowing the Nandas. His grandson Ashoka is the famous one — after a violent war in Kalinga he turned to a policy of Dhamma and had his edicts carved on rocks and pillars across the subcontinent.',
    standard:
      'Chandragupta Maurya founded the empire around 321 BCE with the help of Chanakya, displacing the Nandas of Magadha. The administration was centralised, with the empire divided into provinces under princes, a large bureaucracy and an extensive espionage system. Ashoka\'s reign is dated from about 268 BCE. After the Kalinga war, described in his own Thirteenth Rock Edict, he adopted Dhamma — a public ethic of non-violence, tolerance and welfare rather than a conversion of the state to Buddhism. Our evidence is unusually direct: the edicts, read since Prinsep deciphered Brahmi in 1837.',
    advanced:
      'The main interpretative problem is source weighting. The Arthashastra describes an ideal of statecraft and its dating is contested — Kangle argued for a Mauryan core, Trautmann\'s statistical work suggested composite authorship over centuries — so using it as a direct description of Mauryan administration is unsafe. Megasthenes survives only in fragments quoted by later writers. The edicts are contemporary and in Ashoka\'s own voice, which is why Thapar builds her account on them. On the decline, the older emphasis on Ashoka\'s pacifism weakening the army has given way to explanations centred on the fiscal cost of a vast bureaucracy and on the difficulty of holding a centralised structure after a strong ruler.',
    groups: [
      { heading: 'Administration', items: ['Centralised structure with the king at its head, advised by a mantriparishad', 'Provinces under royal princes, with Taxila, Ujjain, Tosali and Suvarnagiri as centres', 'Officials including the rajukas and the dhamma-mahamattas appointed by Ashoka', 'An espionage network, and a state role in mining, forests and some manufacture'] },
      { heading: 'Ashoka\'s Dhamma', items: ['Non-violence and restraint in conduct', 'Tolerance between sects, with respect for the teachings of others', 'Welfare measures — roads, wells, rest houses, medical care for people and animals', 'Officers appointed specifically to propagate and supervise it'] },
      { heading: 'Sources', items: ['Rock and pillar edicts — contemporary, in Ashoka\'s voice', 'Arthashastra — a treatise on statecraft, contested dating', 'Indica of Megasthenes — surviving only in fragments', 'Buddhist texts such as the Divyavadana and the Sri Lankan chronicles'] },
    ],
    sources: [
      { title: 'Romila Thapar, Asoka and the Decline of the Mauryas', kind: 'textbook' },
      { title: 'NCERT, Themes in Indian History Part I', kind: 'textbook' },
    ],
    confusions: [
      { withTopicId: 'HIS003', note: 'Both are centralised empires, but Mauryan administration was directly salaried and bureaucratic while the Mughal mansabdari system assigned revenue rights in return for service. The difference matters for questions on continuity.' },
    ],
    socratic: [
      'Why would a ruler carve his policy onto rocks across the subcontinent rather than simply issuing orders?',
      'If the Arthashastra describes an ideal state, how far should we use it as evidence of a real one?',
    ],
    caution:
      'Mauryan dates are approximate and vary between sources. Treat regnal years as about rather than exact.',
  },
  {
    topicId: 'HIS003',
    gist: 'An empire held together by assigning revenue rights in return for military service.',
    beginner:
      'The Mughals ran their empire through a ranking system called mansabdari. Every officer held a rank that fixed his status, pay and how many horsemen he had to supply. Most were paid not in cash but by being assigned the revenue of a piece of land.',
    standard:
      'The mansabdari system, organised under Akbar, gave every officer two numbers: zat, fixing personal status and pay, and sawar, fixing the contingent of cavalry he had to maintain. Mansabs were not hereditary and could be revised, which kept the nobility dependent on the emperor. Most mansabdars were paid through a jagir — an assignment of the revenue of a territory — rather than in cash, and jagirs were transferred frequently to prevent entrenchment. On revenue, Akbar\'s zabti or dahsala system, associated with Todar Mal, assessed on measured area and a ten-year average of prices and yields, with the demand fixed in cash.',
    advanced:
      'Irfan Habib\'s argument is that the system carried a structural contradiction. The number of mansabdars grew while the stock of revenue-yielding land did not, producing a jagirdari crisis in which assignments were worth less than their paper value, which pushed holders to extract harder from the peasantry in the short tenure they held. Athar Ali\'s prosopography of the nobility sharpens the picture of composition and faction. The revisionist position, associated with Muzaffar Alam and Chetan Singh, reads the eighteenth century less as collapse than as a redistribution of power toward regional polities that continued Mughal administrative forms. On continuity, the colonial revenue settlements inherited the Mughal practice of a cash demand on measured land, which is the strongest line of argument available for that question.',
    groups: [
      { heading: 'Mansabdari', items: ['Zat — personal rank, status and pay', 'Sawar — the cavalry contingent to be maintained', 'Non-hereditary and revisable, keeping the nobility dependent', 'Paid mostly through jagir assignments, frequently transferred'] },
      { heading: 'Land revenue', items: ['Zabti or dahsala — assessment on measured area using a ten-year average', 'Demand fixed in cash, which pushed cultivators toward the market', 'Alternative systems where measurement was impractical — ghalla-bakhshi, nasaq', 'Todar Mal associated with the systematisation under Akbar'] },
      { heading: 'Why it eventually strained', items: ['Growth in the number of mansabdars outpacing assignable revenue', 'Short jagir tenures encouraging extraction rather than investment', 'Prolonged Deccan campaigns raising military cost', 'Regional powers retaining the forms while taking the substance'] },
    ],
    sources: [
      { title: 'Irfan Habib, The Agrarian System of Mughal India', kind: 'textbook' },
      { title: 'Satish Chandra, Medieval India', kind: 'textbook' },
      { title: 'NCERT, Themes in Indian History Part II', kind: 'textbook' },
    ],
    confusions: [
      { withTopicId: 'HIS002', note: 'A jagir is an assignment of revenue, not ownership of land. Students often describe mansabdars as landlords, which misses that the assignment was conditional, transferable and tied to service.' },
    ],
    socratic: [
      'If you pay your officers by letting them collect revenue from a district, what incentive have you created?',
      'Why would an emperor move those assignments every few years?',
    ],
  },
  {
    topicId: 'HIS004',
    gist: 'Six decades in which a petitioning body became a mass movement and then a negotiating party.',
    beginner:
      'The Indian National Congress was founded in 1885 and at first only petitioned the British for reforms. From 1920 Gandhi turned it into a mass movement with Non-Cooperation, Civil Disobedience and finally Quit India. Independence came in 1947, with partition.',
    standard:
      'The movement is usually read in three phases. The Moderate phase to about 1905 worked by petition, and produced the economic critique of colonialism — Naoroji\'s drain theory and Ranade\'s work — which mattered more than the concessions won. The Extremist phase from 1905, triggered by the partition of Bengal, brought swadeshi and boycott and a willingness to use mass pressure. From 1920 Gandhi reshaped the movement around satyagraha and mass participation: Non-Cooperation in 1920 to 1922, withdrawn after Chauri Chaura; Civil Disobedience from 1930, beginning with the Dandi March; and Quit India in 1942. Alongside ran revolutionary activity, the growth of the Muslim League after 1906, and the constitutional negotiations that produced the Acts of 1919 and 1935.',
    advanced:
      'The main debates concern agency and social base. The Cambridge school reads the movement as elite competition for the spoils of a widening franchise; the Marxist account centres class and the national bourgeoisie; subaltern historiography argues that peasant and tribal participation followed its own logic rather than simply responding to a Congress call — Guha\'s work on peasant insurgency being the central statement. The widening of the base was real but uneven: women\'s participation rose sharply during Civil Disobedience, while Muslim participation was markedly lower than during Non-Cooperation, and the Depressed Classes question was settled under duress through the Poona Pact of 1932. The failure to resolve those two cleavages, communal and caste, is what the 1940s inherited.',
    groups: [
      { heading: 'Moderate phase, 1885 to 1905', items: ['Petitions, resolutions and work in the legislative councils', 'The economic critique — Naoroji\'s drain theory, Ranade, R.C. Dutt', 'Demands for Indianisation of services and for representation', 'Achievement was less in concessions than in building a national political vocabulary'] },
      { heading: 'Extremist phase and Swadeshi, 1905 to 1919', items: ['Partition of Bengal in 1905 as the trigger', 'Swadeshi, boycott, national education, passive resistance', 'Surat split in 1907; reunion at Lucknow in 1916', 'Lucknow Pact of 1916 — a joint Congress–League scheme, accepting separate electorates'] },
      { heading: 'Gandhian mass phase, 1920 to 1947', items: ['Non-Cooperation, 1920 to 1922, withdrawn after Chauri Chaura', 'Civil Disobedience from 1930 — Dandi March, Gandhi–Irwin Pact, Poona Pact of 1932', 'Quit India, 1942', 'Cabinet Mission, Mountbatten Plan, Indian Independence Act 1947'] },
    ],
    sources: [
      { title: 'Bipan Chandra, India\'s Struggle for Independence', kind: 'textbook' },
      { title: 'Sumit Sarkar, Modern India 1885–1947', kind: 'textbook' },
      { title: 'NCERT, Themes in Indian History Part III', kind: 'textbook' },
    ],
    confusions: [
      { withTopicId: 'HIS001', note: 'The 1857 revolt and the national movement had different social bases, methods and aims. Treating 1857 as the movement\'s first chapter is a nationalist reading, not a settled one.' },
    ],
    socratic: [
      'Why would a movement with a mass base still need constitutional negotiation to get to independence?',
      'Participation widened sharply after 1920. Which groups did it not reach, and why might that be?',
    ],
  },

  // ---------------------------------------------------------- GEOGRAPHY
  {
    topicId: 'GEO001',
    gist: 'A seasonal reversal of wind driven by far more than land heating faster than sea.',
    beginner:
      'In summer the Indian landmass heats up much more than the surrounding ocean. Air over the land rises, and moist air is drawn in from the sea to replace it. That incoming wet air is the south-west monsoon. In winter the pattern reverses and the wind blows from land to sea.',
    standard:
      'Differential heating sets up the pressure gradient, but three other things decide the timing and strength. The subtropical westerly jet stream sits south of the Himalaya in winter and must shift north of the plateau before the monsoon can burst; its withdrawal is the trigger. The Tibetan plateau acts as an elevated heat source, strengthening the upper-level anticyclone. The tropical easterly jet forms over peninsular India and aids the circulation. The Inter-Tropical Convergence Zone migrates north, and the south-east trades crossing the equator are deflected right by the Coriolis effect to become the south-west monsoon.',
    advanced:
      'Two modes dominate interannual variability. El Nino, the warm phase of the El Nino Southern Oscillation, is statistically associated with a weaker monsoon, although the relationship is not deterministic and has weakened in recent decades. The Indian Ocean Dipole can offset an El Nino when positive. On intraseasonal timescales, active and break spells are organised by the Madden Julian Oscillation. The more consequential question for policy is distribution rather than total: aggregate rainfall near the long-period average can still contain damaging dry spells at sowing, which is why seasonal totals are a poor guide to agricultural outcome.',
    groups: [
      { heading: 'The mechanism, in order', items: ['Differential heating of land and sea sets up the pressure gradient', 'The subtropical westerly jet shifts north of the Himalaya, removing the block', 'The Tibetan plateau acts as an elevated heat source', 'The ITCZ migrates north and the south-east trades cross the equator, deflected right by the Coriolis effect'] },
      { heading: 'Phases', items: ['Onset over Kerala around the first week of June, then advance', 'Active and break spells through the season', 'Withdrawal from north-west India from September', 'The retreating monsoon brings rain to Tamil Nadu from the north-east'] },
      { heading: 'What modulates it', items: ['El Nino Southern Oscillation — warm phase associated with a weaker monsoon', 'Indian Ocean Dipole — a positive phase can offset an El Nino', 'Madden Julian Oscillation — organises active and break spells', 'Snow cover over Eurasia, through its effect on heating'] },
    ],
    sources: [
      { title: 'NCERT, Fundamentals of Physical Geography', kind: 'textbook' },
      { title: 'Savindra Singh, Climatology', kind: 'textbook' },
      { title: 'India Meteorological Department, monsoon reports', kind: 'official' },
    ],
    confusions: [
      { withTopicId: 'GEO002', note: 'The Himalaya matter to the monsoon as a barrier and the Tibetan plateau as a heat source, which is a climatic role. Their origin in plate collision is a separate question and the two get merged in answers.' },
    ],
    socratic: [
      'If land heating alone explained the monsoon, why does it burst suddenly rather than building gradually?',
      'A year with normal total rainfall can still ruin a harvest. Why?',
    ],
    caution:
      'Onset and withdrawal dates are normals, not fixed dates, and the IMD revises them. Do not quote a specific date as if it were constitutional.',
  },
  {
    topicId: 'GEO002',
    gist: 'The lithosphere is broken into plates that move, and almost everything geological happens at their edges.',
    beginner:
      'The outer shell of the earth is cracked into large pieces that drift slowly on the hotter layer below. Where those pieces pull apart, new crust forms. Where they push together, mountains rise or one plate sinks beneath the other. Where they slide past, you get earthquakes.',
    standard:
      'The lithosphere is divided into major and minor plates moving over the asthenosphere, driven by mantle convection with slab pull and ridge push. Divergent boundaries produce sea-floor spreading and mid-ocean ridges, as at the Mid-Atlantic Ridge. Convergent boundaries produce subduction where ocean meets continent, island arcs where ocean meets ocean, and fold mountains where continent meets continent, as in the Himalaya. Transform boundaries, such as the San Andreas, produce shearing and shallow earthquakes. The evidence that settled the theory was palaeomagnetic striping on the ocean floor, matching fossils and rock sequences across now-separated continents, and the age gradient of the sea floor away from ridges.',
    advanced:
      'The Indian plate separated from Gondwana and moved north at an unusually high rate before colliding with Eurasia, and the collision continues, which is why the Himalaya are still rising and seismically active. The Deccan Traps are attributed to the Reunion hotspot during that northward passage. For Indian seismic zoning the practical point is that hazard follows this tectonic history: the Himalayan arc and the Kachchh region carry the highest zoning, and the seismic gaps along the Himalayan front are where large strain has accumulated without release. Intraplate seismicity, such as Latur in 1993, shows that plate interiors are not inert, which is the limitation of a purely boundary-focused account.',
    groups: [
      { heading: 'Boundary types', items: ['Divergent — sea-floor spreading, mid-ocean ridges, rift valleys', 'Convergent — subduction, island arcs, fold mountains, deep trenches', 'Transform — shearing, shallow earthquakes'] },
      { heading: 'Evidence', items: ['Palaeomagnetic striping, symmetric about mid-ocean ridges', 'Matching fossil and rock sequences across separated continents', 'Age of the ocean floor increasing away from ridges', 'Distribution of earthquakes and volcanoes along narrow belts'] },
      { heading: 'The Indian case', items: ['Northward drift of the Indian plate after separation from Gondwana', 'Continuing collision with Eurasia, raising the Himalaya', 'Deccan Traps attributed to the Reunion hotspot', 'Seismic zoning follows the tectonic setting'] },
    ],
    sources: [
      { title: 'NCERT, Fundamentals of Physical Geography', kind: 'textbook' },
      { title: 'Bureau of Indian Standards seismic zoning map', kind: 'official' },
    ],
    confusions: [
      { withTopicId: 'GEO001', note: 'Plate tectonics explains why the Himalaya exist; the monsoon question is about what the Himalaya and the Tibetan plateau then do to atmospheric circulation. Keep the two answers separate.' },
    ],
    socratic: [
      'If continents drift, what would you expect to find on the ocean floor between them?',
      'Why would a region in the middle of a plate, like Latur, have a damaging earthquake?',
    ],
  },
  {
    topicId: 'GEO003',
    gist: 'Two drainage systems with different origins, regimes and economic consequences.',
    beginner:
      'India has two kinds of rivers. Himalayan rivers like the Ganga and Brahmaputra are fed by snow as well as rain, so they flow all year. Peninsular rivers like the Godavari and Krishna depend on the monsoon, so they shrink in the dry season. Most peninsular rivers flow east because the land tilts that way.',
    standard:
      'Himalayan rivers are perennial, fed by snowmelt and monsoon rain, and are antecedent in parts — the Indus, Sutlej and Brahmaputra cut through the range, indicating they predate its present elevation. They carry heavy silt, meander across the plains and change course. Peninsular rivers are rain-fed and seasonal, flow in shallow and largely fixed valleys, and are graded close to base level. The Western Ghats form the main peninsular divide close to the west coast, so the Godavari, Krishna, Kaveri and Mahanadi flow east to the Bay of Bengal while the Narmada and Tapi flow west through rift valleys and form estuaries rather than deltas.',
    advanced:
      'The antecedent drainage argument is the standard explanation for Himalayan transverse gorges, but it is inference from gradient and gorge morphology rather than direct evidence, and alternative accounts invoke headward capture. The Narmada and Tapi flowing west in rift valleys is the clearest structural control in Indian drainage, and it explains why they form estuaries — a graded rift-confined course delivers less sediment spread than an aggrading deltaic one. For questions on interlinking, the relevant distinction is regime rather than volume: transferring water from a perennial snow-fed system to a seasonal rain-fed one is a different proposition from transferring between two monsoon-dependent basins, and the surplus in the donor basin is itself seasonal.',
    groups: [
      { heading: 'Himalayan rivers', items: ['Perennial, fed by snowmelt and monsoon', 'Antecedent in parts — Indus, Sutlej and Brahmaputra cut through the range', 'Large silt load, meandering, course changes, deltas', 'Indus, Ganga and Brahmaputra systems'] },
      { heading: 'Peninsular rivers', items: ['Seasonal and rain-fed, with sharply reduced non-monsoon flow', 'Shallow, largely fixed valleys close to base level', 'East-flowing — Mahanadi, Godavari, Krishna, Kaveri, with deltas', 'West-flowing — Narmada and Tapi in rift valleys, forming estuaries'] },
    ],
    sources: [
      { title: 'NCERT, India: Physical Environment', kind: 'textbook' },
      { title: 'Central Water Commission basin reports', kind: 'official' },
    ],
    confusions: [
      { withTopicId: 'GEO001', note: 'River regime follows the monsoon, so questions about seasonal flow are partly monsoon questions. The distinction to hold is that snowmelt gives Himalayan rivers a second, non-monsoon source.' },
    ],
    socratic: [
      'Why would a river cut straight through a mountain range instead of going around it?',
      'The Narmada flows west while almost every other large peninsular river flows east. What does that suggest about its valley?',
    ],
  },

  // ------------------------------------------------------------- ECONOMY
  {
    topicId: 'ECO001',
    gist: 'A sustained general rise in prices, which is not the same as any one price rising.',
    beginner:
      'Inflation means that on average things cost more than they used to, so the same money buys less. A rise in the price of one vegetable is not inflation. Inflation is when the general level of prices keeps rising over time.',
    standard:
      'Demand-pull inflation occurs when demand outruns the economy\'s capacity to supply; cost-push occurs when input costs rise, as with a crude oil shock feeding into transport and manufacturing. India measures it through the Consumer Price Index, which has a large food and fuel weight and covers services, and the Wholesale Price Index, which excludes services and tracks producer-level prices. Monetary policy targets headline CPI (Combined). Inflation redistributes from creditors to debtors and from those on fixed nominal incomes to those whose income adjusts, which is why it falls hardest on pensioners and on casual workers whose wages lag.',
    advanced:
      'Core inflation, excluding food and fuel, is watched because headline CPI in India is dominated by volatile components, so a food shock can move headline without indicating any change in underlying demand. That creates a genuine policy problem: a supply-side food shock is not obviously a case for raising the repo rate, yet persistent food inflation does feed wage expectations. The expectations channel is why the inflation-targeting framework is built around a credible announced target rather than a rule on money supply — the aim is to anchor what people expect, not to control an aggregate that has proved unstable in its relationship to prices.',
    groups: [
      { heading: 'Types by cause', items: ['Demand-pull — aggregate demand exceeding supply capacity', 'Cost-push — input costs rising, as with crude oil or wages', 'Built-in — wage and price expectations feeding on each other', 'Imported — a depreciating exchange rate raising the local cost of imports'] },
      { heading: 'How India measures it', items: ['Consumer Price Index (Combined) — includes services, large food and fuel weight; the policy target', 'Wholesale Price Index — producer level, excludes services', 'GDP deflator — a national accounts construct covering the whole economy', 'Core inflation — excluding food and fuel, watched but not targeted'] },
      { heading: 'Who it hurts', items: ['Creditors lose, debtors gain, since debts are repaid in cheaper money', 'Those on fixed nominal incomes lose, including pensioners', 'Wage earners lose where wages adjust with a lag', 'Holders of real assets are relatively protected'] },
    ],
    sources: [
      { title: 'Reserve Bank of India, Monetary Policy Reports', kind: 'official' },
      { title: 'Ministry of Statistics and Programme Implementation, CPI releases', kind: 'official' },
      { title: 'Economic Survey, chapters on prices', kind: 'report' },
    ],
    confusions: [
      { withTopicId: 'ECO002', note: 'Inflation is the phenomenon; monetary policy is one response to it. Answers often describe repo rate changes when the question asked what inflation is and whom it affects.' },
    ],
    socratic: [
      'If the price of onions doubles, has there been inflation?',
      'Inflation makes debts easier to repay. Who exactly is paying for that?',
    ],
  },
  {
    topicId: 'ECO002',
    gist: 'A committee setting one interest rate against an announced inflation target.',
    beginner:
      'Monetary policy is how the central bank manages the cost of borrowing. The RBI\'s main tool is the repo rate — the rate at which it lends short-term to banks. Raise it and borrowing becomes dearer, which slows spending and should ease inflation. Lower it and the reverse happens.',
    standard:
      'The Monetary Policy Committee is a statutory body under the Reserve Bank of India Act, 1934, following amendments made by the Finance Act, 2016. It has six members: the Governor as chair, a Deputy Governor in charge of monetary policy, one officer nominated by the Central Board, and three members appointed by the Central Government. Each has one vote and the Governor has a casting vote in case of a tie. The committee sets the repo rate against a flexible inflation target expressed in headline CPI (Combined), at 4 per cent with a tolerance band of plus or minus 2 percentage points. Other instruments include the reverse repo, the cash reserve ratio, the statutory liquidity ratio and open market operations.',
    advanced:
      'Transmission is the weak link. A repo change reaches lending rates through bank funding costs, and in India that has been slow and incomplete — which is why pricing was moved first to the MCLR and then to external benchmarks, forcing a mechanical pass-through on new floating-rate retail and small-business loans. Transmission to deposit rates remains slower than to lending rates. The deeper constraint is that a large share of credit sits outside the channel the policy rate acts on, and that fiscal dominance — heavy government borrowing — affects the term structure independently of the policy rate. A failure to hold average inflation within the band for three consecutive quarters requires the RBI to report to the Central Government on why, which is the accountability mechanism in the framework.',
    groups: [
      { heading: 'The committee', items: ['Statutory under the RBI Act, 1934, as amended', 'Six members — Governor as chair, a Deputy Governor, one Central Board nominee, three Government appointees', 'One vote each, with the Governor holding a casting vote', 'Meets at least four times a year and publishes the vote and the minutes'] },
      { heading: 'Instruments', items: ['Repo rate — the policy rate, lending to banks against government securities', 'Reverse repo — absorbing liquidity from banks', 'Cash reserve ratio and statutory liquidity ratio', 'Open market operations and the marginal standing facility'] },
      { heading: 'The framework', items: ['Flexible inflation targeting on headline CPI (Combined)', 'Target 4 per cent, tolerance band plus or minus 2 percentage points', 'Failure is defined as missing the band for three consecutive quarters', 'On failure the RBI reports to the Government on causes and remedial action'] },
    ],
    sources: [
      { title: 'Reserve Bank of India Act, 1934, as amended', kind: 'official' },
      { title: 'RBI, Monetary Policy Report', kind: 'official' },
    ],
    confusions: [
      { withTopicId: 'ECO003', note: 'Monetary policy is the central bank acting on interest rates and liquidity; fiscal policy is the government acting through taxation and spending. The Union Budget is fiscal, not monetary — a very common slip.' },
    ],
    socratic: [
      'If the committee raises the repo rate, through what chain does that reach a borrower in a small town?',
      'Food prices spike because of a bad monsoon. Should the policy rate rise?',
    ],
    caution:
      'The target and band are set for a stated period and are periodically reviewed. Check the current notification before quoting them as permanent.',
  },
  {
    topicId: 'ECO003',
    gist: 'Taxation and spending, and the three deficit measures that are routinely confused.',
    beginner:
      'Fiscal policy is what the government does with taxes and spending. If it spends more than it earns, it borrows, and that gap is the fiscal deficit. Whether that borrowing is a problem depends partly on what the money is spent on.',
    standard:
      'Fiscal deficit is total expenditure less total receipts excluding borrowings, so it measures the government\'s total borrowing requirement. Revenue deficit is revenue expenditure less revenue receipts, and indicates borrowing used for consumption rather than asset creation. Primary deficit is fiscal deficit less interest payments, and shows the current fiscal stance stripped of the cost of past borrowing. The distinction between capital and revenue expenditure matters because capital spending creates an asset while revenue spending does not, so the same deficit can mean different things. The FRBM framework sets targets and requires disclosure, with an escape clause for defined circumstances.',
    advanced:
      'Two things complicate the headline number. First, off-budget borrowing by public enterprises and the use of the National Small Savings Fund have at times moved liabilities outside the fiscal deficit without reducing them, which is why the move toward explicit recognition in recent budgets changed the number without changing the underlying position. Second, cesses and surcharges sit outside the divisible pool shared with the States, so the composition of Union revenue has federal consequences that the aggregate deficit figure hides. On sustainability, the operative condition is the relationship between the nominal growth rate and the effective interest rate on debt: when growth exceeds the interest rate, a primary deficit can be run while the debt ratio still falls.',
    groups: [
      { heading: 'The three deficits', items: ['Fiscal deficit — total expenditure less total receipts excluding borrowings', 'Revenue deficit — revenue expenditure less revenue receipts', 'Primary deficit — fiscal deficit less interest payments', 'Effective revenue deficit — revenue deficit less grants for capital asset creation'] },
      { heading: 'Why composition matters', items: ['Capital expenditure creates an asset; revenue expenditure does not', 'Borrowing for capital spending is easier to defend than borrowing for consumption', 'Cesses and surcharges fall outside the divisible pool shared with the States', 'Off-budget borrowing moves liabilities without removing them'] },
    ],
    sources: [
      { title: 'Fiscal Responsibility and Budget Management Act, 2003', kind: 'official' },
      { title: 'Union Budget documents, Receipt and Expenditure Budget', kind: 'official' },
      { title: 'Economic Survey, fiscal developments chapter', kind: 'report' },
    ],
    confusions: [
      { withTopicId: 'ECO002', note: 'The Budget is fiscal policy. The repo rate is monetary policy. A question asking how the government can control inflation is usually asking about both, and answers that cover only one lose half the marks.' },
    ],
    socratic: [
      'Two governments run the same fiscal deficit. One builds roads, the other pays salaries. Is their position the same?',
      'If a deficit is financed by borrowing, who repays it and when?',
    ],
  },
  {
    topicId: 'ECO004',
    gist: 'Two measures of output that differ by taxes and subsidies, and a distinction between nominal and real.',
    beginner:
      'GDP is the value of everything produced in the country in a year. GVA is the same thing measured before adding taxes and subtracting subsidies on products. Nominal figures are at current prices; real figures strip out inflation so you can compare years.',
    standard:
      'Gross Value Added measures output at basic prices. GDP at market prices equals GVA at basic prices plus product taxes less product subsidies. GVA is the better guide to what producers actually experienced, because a change in indirect taxes can move GDP without any change in production. Nominal GDP is at current prices; real GDP is at constant prices of a base year, and the ratio of the two is the GDP deflator, which is an economy-wide price measure unlike CPI\'s basket. Growth is reported in real terms, which is why a high nominal number can accompany weak real growth when inflation is high.',
    advanced:
      'The known limitations are substantive rather than technical quibbles. GDP omits unpaid work, which systematically understates economic contribution by women. It treats defensive expenditure — cleaning up pollution, treating illness caused by it — as additions to output. It says nothing about distribution, so growth concentrated at the top registers identically to growth that is broadly shared. And it does not deduct depletion of natural capital, which is what green accounting attempts to correct. For India specifically, measurement of the informal sector relies on extrapolation from formal-sector indicators, which is why the back-series and base-revision debates have been consequential rather than academic.',
    groups: [
      { heading: 'The relationship', items: ['GVA at basic prices measures output before product taxes', 'GDP at market prices = GVA + product taxes − product subsidies', 'Nominal is at current prices; real is at constant base-year prices', 'GDP deflator = nominal GDP divided by real GDP'] },
      { heading: 'What GDP omits', items: ['Unpaid domestic and care work', 'Distribution — who received the growth', 'Depletion of natural capital', 'Whether expenditure was defensive or productive'] },
    ],
    sources: [
      { title: 'MoSPI, National Accounts Statistics', kind: 'official' },
      { title: 'Economic Survey, national income chapter', kind: 'report' },
    ],
    confusions: [
      { withTopicId: 'ECO001', note: 'The GDP deflator and CPI both measure prices but over different coverage. The deflator covers everything produced domestically; CPI covers a fixed consumption basket including imports. They can move differently and often do.' },
    ],
    socratic: [
      'If the government raises GST, GDP at market prices rises. Has the country produced more?',
      'What is being measured by a number that counts the cost of cleaning an oil spill as output?',
    ],
  },

  // --------------------------------------------------------- ENVIRONMENT
  {
    topicId: 'ENV001',
    gist: 'Variety at three levels — genes, species and ecosystems — and the law built around protecting it.',
    beginner:
      'Biodiversity is the variety of life: different genes within a species, different species, and different kinds of ecosystem. It matters because ecosystems with more variety cope better with shocks, and because we depend on them for food, water and medicine.',
    standard:
      'Biodiversity is conventionally described at three levels: genetic diversity within a species, species diversity within a community, and ecosystem diversity across a landscape. Hotspots are regions with exceptional endemism that have lost most of their original habitat; India has four — the Himalaya, the Western Ghats and Sri Lanka, the Indo-Burma region, and Sundaland including the Nicobar Islands. Conservation is in-situ, through protected areas, biosphere reserves and community reserves, or ex-situ, through botanical gardens, zoos, seed banks and cryopreservation. The Convention on Biological Diversity governs conservation, sustainable use and access and benefit sharing, with the Nagoya Protocol on the last of these, and India\'s Biological Diversity Act, 2002 gives domestic effect to it.',
    advanced:
      'The policy difficulty is that the instruments protect different things and sometimes conflict. CITES regulates international trade in listed species but does nothing about habitat loss, which is the larger driver. Protected-area conservation can displace the communities whose practices maintained the landscape, which is the tension the Forest Rights Act, 2006 addresses by recognising individual and community rights and requiring gram sabha consent. The Western Ghats case is the sharpest illustration: the Gadgil committee proposed graded ecological sensitivity across a large area with strong local governance, the Kasturirangan committee reduced the protected extent substantially, and neither has been implemented in full, which is a governance failure rather than a scientific disagreement.',
    groups: [
      { heading: 'Three levels', items: ['Genetic — variation within a species, which underpins adaptation', 'Species — richness and evenness within a community', 'Ecosystem — variety of habitats and the processes within them'] },
      { heading: 'India\'s hotspots', items: ['The Himalaya', 'The Western Ghats and Sri Lanka', 'Indo-Burma', 'Sundaland, including the Nicobar Islands'] },
      { heading: 'The legal architecture', items: ['Wildlife (Protection) Act, 1972 — schedules, protected areas, the NTCA after the 2006 amendment', 'Biological Diversity Act, 2002 — NBA, State boards, biodiversity management committees', 'Convention on Biological Diversity and the Nagoya Protocol on benefit sharing', 'CITES — regulating international trade, with Appendix I covering species threatened with extinction'] },
    ],
    sources: [
      { title: 'Biological Diversity Act, 2002', kind: 'official' },
      { title: 'Wildlife (Protection) Act, 1972', kind: 'official' },
      { title: 'NCERT, Biology Class XII, ecology unit', kind: 'textbook' },
    ],
    confusions: [
      { withTopicId: 'ENV002', note: 'Biodiversity is about variety; ecosystem study is about the processes — energy flow, nutrient cycling — that the variety takes part in. Questions on why diversity confers stability sit across both.' },
    ],
    socratic: [
      'Why would a forest with fifty tree species recover from a drought better than one with five?',
      'If trade is regulated but habitat keeps shrinking, what has the regulation achieved?',
    ],
  },
  {
    topicId: 'ENV002',
    gist: 'Organisms and their physical surroundings, linked by energy flow and nutrient cycling.',
    beginner:
      'An ecosystem is a community of living things plus the non-living environment they interact with. Energy enters from the sun, plants capture it, animals eat the plants, and decomposers return nutrients to the soil. Energy flows through and is lost; nutrients cycle round.',
    standard:
      'An ecosystem has producers, consumers at several trophic levels, and decomposers, within an abiotic setting. Energy flow is unidirectional and lossy: roughly ten per cent transfers between successive trophic levels, which is why food chains are short and why top predators are few. Nutrients, by contrast, cycle — carbon, nitrogen and phosphorus each through their own pathway. A food web is the realistic form; a food chain is a simplification, since most organisms feed at more than one level. Ecological succession is the directional change in community composition over time, primary where no soil exists at the outset and secondary where a disturbed community recovers, ending in a climax community in equilibrium with the climate.',
    advanced:
      'The ten per cent figure is a usable teaching approximation rather than a constant; measured ecological efficiencies vary widely with the organisms involved, and ectotherms transfer considerably more than endotherms. The pyramid of numbers can invert — one tree supporting many insects — while the pyramid of energy cannot, which is the point the pyramid comparison is really testing. The climax concept has been substantially revised: Clements\'s deterministic single endpoint gave way to polyclimax and to disturbance-based views in which many systems never reach equilibrium, and conservation policy that assumes a fixed climax state can prescribe the wrong intervention.',
    groups: [
      { heading: 'Components', items: ['Abiotic — light, temperature, water, soil, nutrients', 'Producers — autotrophs fixing energy', 'Consumers — primary, secondary and tertiary', 'Decomposers — returning nutrients to the abiotic pool'] },
      { heading: 'Energy and nutrients', items: ['Energy flow is unidirectional, with roughly ten per cent transferred between trophic levels', 'Nutrients cycle rather than flow — carbon, nitrogen, phosphorus', 'Pyramids of number, biomass and energy; only the energy pyramid cannot invert', 'Food webs describe real feeding relationships; food chains simplify them'] },
      { heading: 'Succession', items: ['Primary — beginning where no soil exists, as on bare rock', 'Secondary — recovery after disturbance, where soil remains', 'Pioneer species, seral stages, climax community', 'The deterministic single-climax model has been largely revised'] },
    ],
    sources: [
      { title: 'NCERT, Biology Class XII, ecosystem chapter', kind: 'textbook' },
      { title: 'Odum, Fundamentals of Ecology', kind: 'textbook' },
    ],
    confusions: [
      { withTopicId: 'ENV001', note: 'Ecosystem questions ask about process; biodiversity questions ask about variety. The link — that diversity affects the stability of those processes — is the point a good answer makes explicit.' },
    ],
    socratic: [
      'Why are there so few tigers compared with deer, and so few deer compared with grass?',
      'A pyramid of numbers can be upside down but a pyramid of energy cannot. Why not?',
    ],
  },
  {
    topicId: 'ENV003',
    gist: 'Enhanced greenhouse warming, and a treaty architecture built on nationally chosen pledges.',
    beginner:
      'Some gases in the atmosphere trap heat, which is natural and keeps the planet habitable. Burning fossil fuels has added much more of those gases, so the planet is warming faster than it otherwise would. Countries have agreed to limit it, mostly through pledges each makes for itself.',
    standard:
      'The greenhouse effect is natural; the problem is its enhancement by additional carbon dioxide, methane, nitrous oxide and fluorinated gases. The architecture runs from the UNFCCC in 1992, with its principle of common but differentiated responsibilities, through the Kyoto Protocol, which set binding targets for developed countries only, to the Paris Agreement of 2015, which replaced top-down targets with Nationally Determined Contributions submitted by every party and a ratchet mechanism of five-yearly review. India announced a net-zero target of 2070 at COP26 alongside the Panchamrit commitments, which include 500 GW of non-fossil capacity and a 45 per cent reduction in the emissions intensity of GDP by 2030.',
    advanced:
      'The equity argument rests on stocks against flows. Current annual emissions place India among the largest emitters; cumulative historical emissions and per-capita emissions place it far down, and the atmospheric constraint is a function of the stock. That is what common but differentiated responsibilities encodes, and what the Paris move to nationally determined pledges partially dissolved by making every party\'s contribution self-set. The practical frictions now are financial and trade-related: the hundred-billion-dollar climate finance commitment was met late and substantially through loans rather than grants, and border carbon adjustment mechanisms shift the cost of adjustment onto exporters in countries that did not create the stock. The domestic constraint is that coal underwrites State revenues and district employment, so abatement is a political economy problem before it is an engineering one.',
    groups: [
      { heading: 'The mechanism', items: ['Natural greenhouse effect keeps the planet habitable', 'Enhanced effect from added CO2, methane, nitrous oxide and fluorinated gases', 'Feedbacks — ice-albedo, water vapour, permafrost carbon', 'Observable consequences — warming, sea-level rise, shifts in precipitation, ocean acidification'] },
      { heading: 'The treaty architecture', items: ['UNFCCC, 1992 — the framework and the CBDR principle', 'Kyoto Protocol, 1997 — binding targets for developed countries only', 'Paris Agreement, 2015 — Nationally Determined Contributions, five-yearly ratchet', 'Montreal Protocol and its Kigali Amendment — ozone-depleting substances, then HFCs'] },
      { heading: 'India\'s position', items: ['Net zero by 2070, announced at COP26', 'Panchamrit — including 500 GW non-fossil capacity and a 45 per cent cut in emissions intensity of GDP by 2030', 'Low per-capita and cumulative emissions against high current annual emissions', 'Instruments — Carbon Credit Trading Scheme, green hydrogen mission, PLI for solar manufacturing'] },
    ],
    sources: [
      { title: 'UNFCCC, Paris Agreement text', kind: 'official' },
      { title: 'India\'s Nationally Determined Contribution submissions', kind: 'official' },
      { title: 'IPCC Assessment Report summaries for policymakers', kind: 'report' },
    ],
    confusions: [
      { withTopicId: 'ENV001', note: 'The Montreal Protocol is an ozone treaty and the Kyoto Protocol is a climate one. The Kigali Amendment confuses students because it uses an ozone treaty to control gases that matter for climate rather than ozone.' },
    ],
    socratic: [
      'India is among the largest annual emitters and far down the per-capita list. Which number should determine its obligation?',
      'If every country sets its own target, what makes the Paris Agreement more than a list of intentions?',
    ],
  },

  // ---------------------------------------------------------- SCIENCE
  {
    topicId: 'SCI001',
    gist: 'Using living systems and their components to make products, and the rules India applies to it.',
    beginner:
      'Biotechnology means using living things, or parts of them, to make something useful. Insulin made by bacteria, crops modified to resist a pest, and several vaccines are all products of it. What makes the modern form different from brewing or cheese-making is precision: instead of selecting whole organisms over generations, a specific gene is identified, moved into a host, and the host then makes the product. India regulates these organisms through a dedicated approval committee, and only one genetically modified crop is approved for commercial cultivation.',
    standard:
      'Recombinant DNA technology isolates a gene, inserts it into a vector such as a plasmid, introduces the vector into a host cell, and selects the cells that took it up, which then express the product. Human insulin produced in bacteria is the standard example. CRISPR-Cas9 is a genome-editing system discovered as an adaptive immune mechanism in bacteria and archaea: a guide RNA directs the Cas9 nuclease to a matching sequence, which it cuts, and the cell\'s own repair machinery then produces the edit. In India, GM organisms are regulated under the Environment (Protection) Act, 1986, with the Genetic Engineering Appraisal Committee as the apex approval body. Bt cotton is the only GM crop approved for commercial cultivation.',
    advanced:
      'The policy argument around GM crops in India is not mainly about molecular safety. Bt cotton raised yields and reduced insecticide use against bollworm initially, and resistance subsequently developed, which is a predictable evolutionary outcome of deployment without adequate refuge compliance rather than a defect of the technology. The Bt brinjal moratorium in 2010 and the litigation over GM mustard turned on regulatory process, independence of testing, and seed-market concentration. CRISPR shifts the ground because edits that introduce no foreign DNA raise the question whether the product should be regulated as a transgenic at all, and India issued guidelines exempting certain genome-edited plants from some GEAC requirements — a regulatory choice with consequences that are not yet settled.',
    groups: [
      { heading: 'Recombinant DNA', items: ['Isolate the gene of interest', 'Insert into a vector, commonly a plasmid', 'Introduce into a host cell and select transformants', 'Express and recover the product — human insulin is the classic case'] },
      { heading: 'CRISPR-Cas9', items: ['Discovered as an adaptive immune system in bacteria and archaea', 'Guide RNA directs the Cas9 nuclease to a matching sequence', 'The cut is repaired by the cell, producing the edit', 'Applications in therapy, agriculture and diagnostics'] },
      { heading: 'Regulation in India', items: ['Environment (Protection) Act, 1986 as the parent statute', 'Genetic Engineering Appraisal Committee as the apex approval body', 'Bt cotton the only GM crop approved for commercial cultivation', 'Guidelines exempting certain genome-edited plants from some requirements'] },
    ],
    sources: [
      { title: 'NCERT, Biology Class XII, biotechnology unit', kind: 'textbook' },
      { title: 'Department of Biotechnology, regulatory guidelines', kind: 'official' },
      { title: 'Environment (Protection) Act, 1986', kind: 'official' },
    ],
    confusions: [
      { withTopicId: 'ENV001', note: 'Benefit sharing for genetic resources sits under the Biological Diversity Act and the Nagoya Protocol, not under the GM approval process. Questions on bioprospecting are about the former.' },
    ],
    socratic: [
      'Bt cotton reduced pesticide use and then resistance appeared. Was the technology at fault?',
      'If an edited plant contains no foreign DNA, should it be regulated the same way as a transgenic one?',
    ],
  },
]

export const ENTRY_BY_TOPIC: Record<string, Entry> = Object.fromEntries(ENTRIES.map((e) => [e.topicId, e]))
