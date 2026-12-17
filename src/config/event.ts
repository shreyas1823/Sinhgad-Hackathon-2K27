// Details transcribed from the existing registration page. Organizers must reconfirm before launch.
export const event = {
  name: 'National Level Sinhgad Hackathon 2K27',
  college: 'SKN Sinhgad College of Engineering',
  date: '26–27 February 2027',
  dateTime: '2027-02-26T10:00:00+05:30',
  dateConfirmed: true,
  time: '10:00 AM',
  venue: 'Pandharpur',
  fee: 'Free (Round 1) · ₹400 / person (Round 2)',
  teamSize: '4–6 members',
  registrationCloses: '17 January 2027',
  registrationUrl: '',
  websiteUrl: 'https://hackathon.sknscoe.ac.in/',
} as const

export const registration = {
  round1Url: 'https://events.happenium.com/events/32/register' as string,
  round1: {
    dates: '5 December 2026 – 17 January 2027',
    fee: 'Free',
    teamSize: '4–6 members',
    summary: 'Registration and PPT/PPTX submission happen through one form. Teams choose a problem statement from organizer-provided domains and submit their proposed solution, explanation, and thought process.',
  },
  results: {
    window: 'Expected during the first week of February 2027',
    detail: 'Qualified teams receive a separate Round 2 registration link, expected via email.',
  },
  round2: {
    dates: '26–27 February 2027',
    format: '24-hour physical campus hackathon',
    fee: '₹400 per person (paid during Round 2 registration)',
    summary: 'Only qualified teams participate, executing the same problem statement selected in Round 1. Certificates are awarded to qualified teams who physically attend Round 2.',
  },
} as const

export const navigation = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Tracks', href: '#tracks' },
  { label: 'Schedule', href: '#schedule' },
  { label: 'Prizes', href: '#prizes' },
  { label: 'Sponsors', href: '#sponsors' },
  { label: 'FAQ', href: '#faq' },
] as const

export type HackathonDomain = {
  id: string
  name: string
  image: string
  imagePosition: string
}

export const domains: readonly HackathonDomain[] = [
  {
    id: '01',
    name: 'AI & Intelligent Technologies',
    image: '/images/domain-card-assets-webp/01-ai-intelligent-technologies.webp',
    imagePosition: '50% 45%',
  },
  {
    id: '02',
    name: 'Digital Innovation & Security',
    image: '/images/domain-card-assets-webp/02-digital-innovation-security.webp',
    imagePosition: '50% 32%',
  },
  {
    id: '03',
    name: 'Smart Solutions & Applications',
    image: '/images/domain-card-assets-webp/03-smart-solutions-applications.webp',
    imagePosition: '50% 42%',
  },
  {
    id: '04',
    name: 'Sustainability & Green Technology',
    image: '/images/domain-card-assets-webp/04-sustainability-green-technology.webp',
    imagePosition: '50% 30%',
  },
  {
    id: '05',
    name: 'IoT, Robotics & Hardware Innovation',
    image: '/images/domain-card-assets-webp/05-iot-robotics-hardware.webp',
    imagePosition: '50% 36%',
  },
] as const

export type ProblemStatement = {
  id: string
  category: string
  title: string
  description: string
  tags?: string[]
  detailsUrl?: string
}

// Populate only with organizer-confirmed content. Each round can be published independently.
export const tracks: Record<'round1' | 'round2', ProblemStatement[]> = {
  round1: [],
  round2: [],
}
// Organizers publish Round 2 explicitly. The calendar never changes this flag.
export const schedule = {
  round2Published: true,
  round1: {
    title: 'Round 1 · Online round',
    date: '5 December 2026 – 17 January 2027',
    location: 'Online participation',
    steps: ['Problem statements and submissions', 'Evaluation of submissions'],
  },
  results: {
    title: 'Round 1 results showcase',
    window: 'Expected in the first week of February 2027',
  },
  round2: {
    title: 'Round 2 · On-site hackathon',
    date: event.date,
    location: event.venue,
    description: '24-hour physical campus hackathon for qualified teams. Detailed on-site programme information will be shared later by the organizers.',
  },
} as const
// Publish only after the organizers confirm every entry.
export const prizes: {
  headlinePool: string
  combinedTotalPool: string
  combinedTotalPoolAmount: number
  totalPool: string
  totalPoolAmount: number
  totalPoolConfirmed: boolean
  firstPrize: string
  firstPrizeAmount: number
  firstPrizeShare: number
  secondPrize: string
  secondPrizeAmount: number
  secondPrizeShare: number
  domainPrizePerTrack: string
  domainPrizePerTrackAmount: number
  domainPrizeCount: number
  domainTotalPool: string
  domainTotalPoolAmount: number
  domainPrizesNote: string
  published: boolean
  awards: { title: string; detail: string }[]
} = {
  headlinePool: '₹1.30 LAKH+',
  combinedTotalPool: '₹1,35,000',
  combinedTotalPoolAmount: 135000,
  totalPool: '₹1,10,000',
  totalPoolAmount: 110000,
  totalPoolConfirmed: true,
  firstPrize: '₹75,000',
  firstPrizeAmount: 75000,
  firstPrizeShare: 68.18,
  secondPrize: '₹35,000',
  secondPrizeAmount: 35000,
  secondPrizeShare: 31.82,
  domainPrizePerTrack: '₹5,000',
  domainPrizePerTrackAmount: 5000,
  domainPrizeCount: 5,
  domainTotalPool: '₹25,000',
  domainTotalPoolAmount: 25000,
  domainPrizesNote: '₹5,000 per domain across all 05 innovation domains — an additional ₹25,000 allocation outside the ₹1,10,000 main prize pool.',
  published: true,
  awards: [],
}
export const sponsors: { name: string; logo?: string; url?: string }[] = []

type Faq = { question: string; answer: string; link?: { href: string; label: string } }

export const faqs: Faq[] = [
  { question: 'When and where is the hackathon?', answer: `Round 1 (online) runs from ${registration.round1.dates}. Round 2 (24-hour physical campus hackathon) takes place on ${registration.round2.dates} in ${event.venue} for qualified teams.` },
  { question: 'Is there a registration fee?', answer: 'Round 1 registration is free. Qualified teams advancing to Round 2 pay ₹400 per person during Round 2 registration.' },
  { question: 'What is the team size?', answer: `Teams must have ${registration.round1.teamSize} (minimum 4, maximum 6 members).` },
  {
    question: 'How can I register?',
    answer: 'Round 1 registration and PPT/PPTX submission happen through one form, where teams select a problem statement from organizer-provided domains. Qualified teams receive a separate Round 2 registration link by email.',
    link: { href: registration.round1Url.trim() || '#register', label: registration.round1Url.trim() ? 'Open registration form' : 'View registration details' },
  },
  {
    question: 'What is the registration timeline?',
    answer: `Round 1 runs from ${registration.round1.dates}. Results are expected in the first week of February 2027.`,
    link: { href: registration.round1Url.trim() || '#register', label: registration.round1Url.trim() ? 'Open registration form' : 'View registration details' },
  },
  { question: 'Are problem statements available?', answer: domains.length ? 'Five hackathon domains are published in the Tracks section. Participants may choose any problem statement within their selected domain.' : 'Problem statements are not currently published. They will appear in the Tracks section when announced.', link: { href: '#tracks', label: 'View tracks' } },
  { question: 'Have prizes been announced?', answer: `The ${prizes.totalPool} main prize pool is confirmed, featuring a ${prizes.firstPrize} First Prize and a ${prizes.secondPrize} Second Prize. Additional domain-wise prizes exist separately, with details to be announced.`, link: { href: '#prizes', label: 'View prizes' } },
  { question: 'Are sponsors confirmed?', answer: sponsors.length ? 'Confirmed organizations are listed in the Sponsors section.' : 'Sponsor details are not currently published. Confirmed organizations will appear in the Sponsors section.', link: { href: '#sponsors', label: 'View sponsors' } },
]
