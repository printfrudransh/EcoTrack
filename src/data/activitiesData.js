import catRecyclingImg from '../assets/cat-recycling.jpg';
import catSaplingImg from '../assets/cat-sapling.jpg';
import catCyclistImg from '../assets/cat-cyclist.jpg';
import catEnergyImg from '../assets/cat-energy.jpg';
import catCommunityImg from '../assets/cat-community.jpg';

export const ACTIVITY_CATEGORIES = [
  {
    id: 'waste-recycling',
    title: 'Waste & Recycling',
    colorTheme: 'lime',
    bgClass: 'bg-[#EAF8EC]',
    borderClass: 'border-[#C6EED0]',
    cardBorderHover: 'hover:border-[#86EFAC]',
    arrowBg: 'bg-[#22C55E]',
    textColor: 'text-[#16A34A]',
    image: catRecyclingImg,
    badgeText: '5 activities',
    description: 'Promote circular waste management, segregated recycling, composting, and zero-landfill habits.',
    quantityLabel: 'Quantity recycled or segregated',
    defaultUnit: 'kg',
    unitOptions: ['kg', 'items', 'bags', 'collection bins'],
    hasPhotoEvidence: true,
    photoRequired: true,
    activities: [
      { id: 'wr-1', name: 'Recycled plastic, paper, glass, or metal', points: 40 },
      { id: 'wr-2', name: 'Segregated wet and dry waste', points: 30 },
      { id: 'wr-3', name: 'Composted food or garden waste', points: 50 },
      { id: 'wr-4', name: 'Participated in a litter cleanup', points: 60 },
      { id: 'wr-5', name: 'Disposed of e-waste through an authorized collection point', points: 70 },
    ],
  },
  {
    id: 'tree-planting',
    title: 'Tree Planting & Biodiversity',
    colorTheme: 'mint',
    bgClass: 'bg-[#EBF7EE]',
    borderClass: 'border-[#C8ECCF]',
    cardBorderHover: 'hover:border-[#4ADE80]',
    arrowBg: 'bg-[#16A34A]',
    textColor: 'text-[#15803D]',
    image: catSaplingImg,
    badgeText: '5 activities',
    description: 'Plant native flora, preserve campus biodiversity, water saplings, and support local pollinator habitats.',
    quantityLabel: 'Number of saplings',
    defaultUnit: 'saplings',
    unitOptions: ['saplings', 'trees', 'native shrubs', 'potted plants'],
    hasPhotoEvidence: true,
    photoRequired: true,
    activities: [
      { id: 'tp-1', name: 'Planted a sapling', points: 100 },
      { id: 'tp-2', name: 'Maintained or watered an existing sapling', points: 25 },
      { id: 'tp-3', name: 'Participated in a native-planting drive', points: 80 },
      { id: 'tp-4', name: 'Helped maintain a community garden', points: 45 },
      { id: 'tp-5', name: 'Participated in a habitat or biodiversity cleanup', points: 60 },
    ],
  },
  {
    id: 'sustainable-transport',
    title: 'Sustainable Transport',
    colorTheme: 'sky',
    bgClass: 'bg-[#E9F4FE]',
    borderClass: 'border-[#C3E1FA]',
    cardBorderHover: 'hover:border-[#7DD3FC]',
    arrowBg: 'bg-[#38BDF8]',
    textColor: 'text-[#0284C7]',
    image: catCyclistImg,
    badgeText: '5 activities',
    description: 'Cut carbon emissions through cycle commutes, public transit, walking, and smart carpooling.',
    quantityLabel: 'Distance travelled',
    defaultUnit: 'km',
    unitOptions: ['km', 'trips', 'miles'],
    hasPhotoEvidence: false, // Explicitly false per prompt requirement
    photoRequired: false,
    activities: [
      { id: 'st-1', name: 'Cycled instead of using a motor vehicle', points: 50 },
      { id: 'st-2', name: 'Walked instead of taking a motor vehicle', points: 30 },
      { id: 'st-3', name: 'Used public transport', points: 40 },
      { id: 'st-4', name: 'Carpooled with others', points: 35 },
      { id: 'st-5', name: 'Participated in a cycle-to-campus campaign', points: 60 },
    ],
  },
  {
    id: 'energy-water',
    title: 'Energy & Water Conservation',
    colorTheme: 'yellow',
    bgClass: 'bg-[#FEF7DC]',
    borderClass: 'border-[#FDE68A]',
    cardBorderHover: 'hover:border-[#FBBF24]',
    arrowBg: 'bg-[#F59E0B]',
    textColor: 'text-[#D97706]',
    image: catEnergyImg,
    badgeText: '5 activities',
    description: 'Conserve energy and water resources, report leaks, and switch off unused appliances across campus.',
    quantityLabel: 'Conservation count / measure',
    defaultUnit: 'appliances / instances',
    unitOptions: ['appliances / instances', 'hours conserved', 'litres (if known)', 'leaks reported'],
    hasPhotoEvidence: false, // Explicitly false per prompt requirement
    photoRequired: false,
    activities: [
      { id: 'ew-1', name: 'Switched off unused lights or equipment', points: 25 },
      { id: 'ew-2', name: 'Reported unnecessary lighting', points: 20 },
      { id: 'ew-3', name: 'Identified and reported a water leak', points: 50 },
      { id: 'ew-4', name: 'Participated in a water-saving initiative', points: 40 },
      { id: 'ew-5', name: 'Helped monitor an approved conservation project', points: 65 },
    ],
  },
  {
    id: 'community-awareness',
    title: 'Community & Awareness',
    colorTheme: 'purple',
    bgClass: 'bg-[#F2EDFC]',
    borderClass: 'border-[#DDD2F9]',
    cardBorderHover: 'hover:border-[#C084FC]',
    arrowBg: 'bg-[#A855F7]',
    textColor: 'text-[#7E22CE]',
    image: catCommunityImg,
    badgeText: '5 activities',
    description: 'Empower peers through environmental campaigns, cleanups, sustainability workshops, and education.',
    quantityLabel: 'Volunteer duration or attendance',
    defaultUnit: 'hours',
    unitOptions: ['hours', 'sessions', 'participants engaged'],
    hasPhotoEvidence: true,
    photoRequired: false,
    activities: [
      { id: 'ca-1', name: 'Joined an approved campus cleanup', points: 75 },
      { id: 'ca-2', name: 'Participated in an environmental workshop', points: 40 },
      { id: 'ca-3', name: 'Volunteered for a sustainability campaign', points: 60 },
      { id: 'ca-4', name: 'Helped organize an environmental event', points: 90 },
      { id: 'ca-5', name: 'Conducted an environmental awareness session', points: 80 },
    ],
  },
];

export const INITIAL_RECENT_ACTIVITIES = [
  {
    id: 'act-sample-1',
    activityName: 'Planted a Sapling',
    categoryName: 'Tree Planting & Biodiversity',
    categoryId: 'tree-planting',
    date: '20 Oct 2026',
    quantity: '2 saplings',
    status: 'Approved',
    points: '+100',
    location: 'College Campus - North Quad',
    statement: 'Planted two native neem saplings during the campus afforestation drive with the eco-club.',
    isSample: true,
  },
  {
    id: 'act-sample-2',
    activityName: 'Used Public Transport',
    categoryName: 'Sustainable Transport',
    categoryId: 'sustainable-transport',
    date: '18 Oct 2026',
    quantity: '12 km',
    status: 'Pending',
    points: '—',
    location: 'Metro Green Line to Campus',
    statement: 'Took the metro to college instead of individual two-wheeler commute.',
    isSample: true,
  },
  {
    id: 'act-sample-3',
    activityName: 'Segregated Waste',
    categoryName: 'Waste & Recycling',
    categoryId: 'waste-recycling',
    date: '15 Oct 2026',
    quantity: '3 kg',
    status: 'Approved',
    points: '+40',
    location: 'Hostel Block B Recycling Station',
    statement: 'Cleaned and separated plastic containers, cardboard packaging, and beverage cans.',
    isSample: true,
  },
  {
    id: 'act-sample-4',
    activityName: 'Switched off unused lights or equipment',
    categoryName: 'Energy & Water Conservation',
    categoryId: 'energy-water',
    date: '12 Oct 2026',
    quantity: '4 rooms',
    status: 'Approved',
    points: '+25',
    location: 'Academic Seminar Hall & Labs',
    statement: 'Turned off idling projectors, monitors, and corridor lights after afternoon lectures.',
    isSample: true,
  },
  {
    id: 'act-sample-5',
    activityName: 'Joined an approved campus cleanup',
    categoryName: 'Community & Awareness',
    categoryId: 'community-awareness',
    date: '10 Oct 2026',
    quantity: '3 hours',
    status: 'Approved',
    points: '+75',
    location: 'Campus Botanical Garden Trails',
    statement: 'Volunteered for litter collection and trail restoration drive with 25 other students.',
    isSample: true,
  },
];

const RECENT_ACTIVITIES_STORAGE_KEY = 'ecotrack_recent_activities_v1';

export function getStoredActivities() {
  try {
    const raw = localStorage.getItem(RECENT_ACTIVITIES_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(RECENT_ACTIVITIES_STORAGE_KEY, JSON.stringify(INITIAL_RECENT_ACTIVITIES));
      return INITIAL_RECENT_ACTIVITIES;
    }
    return JSON.parse(raw);
  } catch (e) {
    return INITIAL_RECENT_ACTIVITIES;
  }
}

export function saveNewActivity(activityData) {
  try {
    const current = getStoredActivities();
    const updated = [activityData, ...current];
    localStorage.setItem(RECENT_ACTIVITIES_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    return [activityData];
  }
}
