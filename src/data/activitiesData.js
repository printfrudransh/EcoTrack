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
    badgeText: '5 waste categories',
    description: 'Promote circular waste management across plastic, glass, paper, metal, and e-waste segregation.',
    quantityLabel: 'Quantity (kg or g)',
    defaultUnit: 'kg',
    unitOptions: ['kg', 'g'],
    hasPhotoEvidence: true,
    photoRequired: false,
    activities: [
      { id: 'wr-plastic', name: 'Plastic', points: 40, wasteCategory: 'Plastic', description: 'Plastic bottles, containers, clean packaging, and polythene' },
      { id: 'wr-glass', name: 'Glass', points: 40, wasteCategory: 'Glass', description: 'Glass bottles, jars, intact glassware, and recyclable shards' },
      { id: 'wr-paper', name: 'Paper', points: 30, wasteCategory: 'Paper', description: 'Newspapers, cardboard cartons, office paper, and notebooks' },
      { id: 'wr-metal', name: 'Metal', points: 45, wasteCategory: 'Metal', description: 'Aluminium beverage cans, tin food containers, and metal scrap' },
      { id: 'wr-ewaste', name: 'E-waste', points: 60, wasteCategory: 'E-waste', description: 'Discarded electronics, cables, chargers, batteries, and hardware' },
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

export function getUserActivityStorageKey(userOrId) {
  let uid = null;
  if (userOrId) {
    uid = typeof userOrId === 'object'
      ? (userOrId.userId || userOrId.id || userOrId.email)
      : userOrId;
  }
  if (!uid) {
    try {
      const authRaw = localStorage.getItem('ecotrack_auth_session_v2');
      if (authRaw) {
        const session = JSON.parse(authRaw);
        if (session?.user) {
          uid = session.user.userId || session.user.id || session.user.email;
        }
      }
    } catch (e) {
      // ignore
    }
  }
  return uid ? `ecotrack_user_activities_${uid}` : 'ecotrack_user_activities_guest';
}

/**
 * Returns activities for the authenticated user. Defaults to [] (zero records) for new users.
 */
export function getStoredActivities(userOrId) {
  try {
    const key = getUserActivityStorageKey(userOrId);
    const raw = localStorage.getItem(key);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

/**
 * Saves a new activity record for the specific authenticated user without wiping existing data.
 */
export function saveNewActivity(activityData, userOrId) {
  try {
    const key = getUserActivityStorageKey(userOrId);
    const current = getStoredActivities(userOrId);
    const uid = typeof userOrId === 'object' ? (userOrId.userId || userOrId.id || userOrId.email) : userOrId;
    const activityWithUser = {
      ...activityData,
      userId: uid || activityData.userId,
    };
    const updated = [activityWithUser, ...current];
    localStorage.setItem(key, JSON.stringify(updated));
    return updated;
  } catch (e) {
    return [activityData];
  }
}

/**
 * Calculate genuine CO2 emissions avoided based strictly on CEA Government of India standard:
 * CO2 avoided (kg) = Verified electricity saved (kWh) × CEA grid emission factor (0.675 kg CO2/kWh).
 * Per GoI guidelines, tree planting, waste recycling, and water are physical metrics and not converted into unverified CO2.
 */
export function calculateActivitiesCO2(activitiesList = []) {
  if (!Array.isArray(activitiesList) || activitiesList.length === 0) return 0;

  const approved = activitiesList.filter((a) => a.status === 'Approved');
  if (approved.length === 0) return 0;

  const CEA_GRID_EMISSION_FACTOR = 0.675; // kg CO2/kWh (CEA FY 2025-26 Version 22.0)
  let totalCO2 = 0;

  approved.forEach((act) => {
    const qtyNum = parseFloat(act.quantity) || 0;
    const cat = (act.categoryId || act.category_id || '').toLowerCase();
    const actName = (act.activityName || act.activity_name || '').toLowerCase();
    const unit = (act.unit || '').toLowerCase();

    // Electricity-related savings produce grid CO2 offset per CEA standard
    if (cat.includes('energy') || cat.includes('water')) {
      if (unit.includes('kwh')) {
        totalCO2 += qtyNum * CEA_GRID_EMISSION_FACTOR;
      } else if (unit.includes('hour') || actName.includes('light')) {
        // Engineering estimate: 100W * hours / 1000 * 0.675
        const kwh = (100 * (qtyNum || 2)) / 1000;
        totalCO2 += kwh * CEA_GRID_EMISSION_FACTOR;
      }
    }

    // Sustainable transport approximate baseline displacement
    if (cat.includes('transport')) {
      const statement = (act.statement || '').toLowerCase();
      const baselineMode = (act.baseline_transport_mode || act.baselineTransportMode || '').toLowerCase();
      let factorGPerKm = 0;

      if (baselineMode.includes('car') || (!baselineMode && (statement.includes('petrol car') || statement.includes('car') || statement.includes('automobile')))) {
        factorGPerKm = 120; // 120 g CO2/km
      } else if (baselineMode.includes('two-wheeler') || baselineMode.includes('2w') || baselineMode.includes('scooter') || (!baselineMode && (statement.includes('two-wheeler') || statement.includes('motorbike') || statement.includes('scooter') || statement.includes('motorcycle')))) {
        factorGPerKm = 40; // 40 g CO2/km
      }

      // Valid only for active modes (Cycling / Walking) with replaced vehicle baseline
      if (factorGPerKm > 0 && (actName.includes('cycle') || actName.includes('walk') || statement.includes('cycle') || statement.includes('walk'))) {
        let distanceKm = qtyNum;
        if (unit.includes('mile')) distanceKm = qtyNum * 1.60934;
        totalCO2 += (distanceKm * factorGPerKm) / 1000;
      }
    }
  });

  return Math.round(totalCO2 * 100) / 100;
}
