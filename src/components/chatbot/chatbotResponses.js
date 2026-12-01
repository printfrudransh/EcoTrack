/**
 * EcoBot Predefined Responses & Intelligent Rule-Based Engine
 *
 * Frontend-only sustainability knowledge base for EcoTrack.
 * Features predefined Q&A matching the reference designs (Panels 1-6),
 * keyword extraction, step guides, action buttons, and fallback behavior.
 */

export const SUGGESTED_QUESTIONS = [
  { id: 'recycling-tips', text: 'Recycling tips', icon: '♻️' },
  { id: 'eco-actions', text: 'Eco-friendly actions', icon: '🌱' },
  { id: 'water-conservation', text: 'Water conservation', icon: '💧' },
  { id: 'energy-saving', text: 'Energy saving tips', icon: '⚡' },
  { id: 'report-issue', text: 'Report an issue', icon: '📢' },
  { id: 'campus-campaigns', text: 'Campus campaigns', icon: '📅' },
  { id: 'how-to-use', text: 'How to use EcoTrack', icon: '🪙' },
  { id: 'carbon-footprint', text: 'Carbon footprint', icon: '🌍' },
];

export const WELCOME_MESSAGE = {
  id: 'msg-welcome',
  sender: 'bot',
  text: "Hi! I'm EcoBot 🌱\n\nYour Sustainability Assistant.\n\nI can help you with recycling, energy saving, campaigns, reporting issues and more. How can I assist you today?",
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
};

/**
 * Topic Knowledge Base
 */
export const TOPIC_RESPONSES = {
  // Panel 1: Recycling Tips
  recycling: {
    icon: '♻️',
    title: 'Recycling & Waste Management',
    intro: 'Here are some tips for recycling and waste segregation on campus:',
    bullets: [
      'Separate wet (organic/food) and dry waste into respective green and blue bins',
      'Rinse plastic, glass, and metal containers to remove food residue before recycling',
      'Check resin identification codes (1 to 7) on plastic items before disposal',
      'Drop electronic waste (batteries, cables, broken devices) into designated campus e-waste bins',
      'Compost canteen scraps and dry garden leaves in campus composting pits',
    ],
    showRecyclingBins: true,
  },

  plasticRecycling: {
    icon: '♻️',
    title: 'Tips for recycling plastic',
    intro: 'Here are some tips for recycling plastic:',
    bullets: [
      'Rinse and clean containers',
      'Remove food residue',
      'Check the recycling symbol',
      'Put it in the correct bin on campus',
      'Avoid mixing with general waste',
    ],
    showRecyclingBins: true,
  },

  // Panel 2: Eco-friendly Actions
  ecoActions: {
    icon: '🌱',
    subIcon: '💡',
    intro: "Here's a simple action you can try today! 🌱",
    highlightCard: {
      headline: 'Switch off unused lights and electronics.',
      caption: 'This saves energy, reduces carbon emissions and helps create a greener campus.',
    },
    bullets: [
      'Carry a reusable stainless-steel water bottle and coffee tumbler',
      'Say no to single-use plastic straws, bags, and cutlery at the cafeteria',
      'Walk, skateboard, or bicycle for short campus commutes',
      'Switch off computer monitors, fans, and lecture hall lights when leaving',
      'Join upcoming weekend campus cleanup and tree-care drives',
    ],
  },

  // Panel 3: Water Conservation / Reporting water leakage
  waterConservation: {
    icon: '💧',
    title: 'Water Conservation Practices',
    intro: 'Water is our most precious shared resource. Here is how you can help save water:',
    bullets: [
      'Turn off taps while brushing teeth or soaping hands to save up to 6 liters per minute',
      'Report leaking taps, running flush tanks, or broken sprinklers promptly',
      'Learn campus rainwater harvesting basics — rooftop catchments recharge our aquifer',
      'Take mindful 4-5 minute showers and avoid running cafeteria water hoses unnecessarily',
      'Support campus tap aerator installations that cut flow rates by 35%',
    ],
    action: {
      label: 'Report Water Leakage →',
      target: 'report-issue',
    },
  },

  waterLeakageReport: {
    icon: '📢',
    intro: 'You can report a water leakage in a few simple steps:',
    steps: [
      'Go to Report an Issue',
      'Select the category "Water leakage"',
      'Add a title, description and location',
      'Upload a photo (optional)',
      'Click Submit Report',
    ],
    action: {
      label: 'Go to Report an Issue →',
      target: 'report-issue',
    },
  },

  // Energy Saving
  energySaving: {
    icon: '⚡',
    title: 'Energy Saving Tips',
    intro: 'Conserving energy on campus lowers greenhouse emissions and power grid stress:',
    bullets: [
      'Switch off unused classroom lights, fans, and lab projectors when leaving',
      'Utilize natural daylight near library and study hall windows where practical',
      'Unplug laptop chargers and electronics to prevent standby "vampire" power loss',
      'Set air conditioners to 24°C or use natural ventilation whenever weather allows',
      'Choose stairs instead of campus elevators for 1-2 floors for health and energy',
    ],
    highlightCard: {
      headline: 'Small Habit: 24°C Comfort Setting',
      caption: 'Every degree raised on air conditioning saves approximately 6% electricity consumption.',
    },
  },

  // Panel 3 & Section E: Report an Issue
  reportIssue: {
    icon: '📢',
    intro: 'You can report an environmental issue in a few simple steps:',
    steps: [
      'Go to Report an Issue',
      'Select the environmental category (e.g. Garbage, Water leakage, Damaged trees)',
      'Add a title, description and location on campus',
      'Upload photo evidence (optional)',
      'Click Submit Report',
    ],
    footer: 'Campus facility managers review all submitted reports to schedule maintenance and cleanup.',
    action: {
      label: 'Go to Report an Issue →',
      target: 'report-issue',
    },
  },

  // Panel 4: Campus Campaigns
  campusCampaigns: {
    icon: '📅',
    intro: 'You can explore ongoing environmental campaigns in the Campaigns section.',
    detailsHeading: 'Campaigns include:',
    bullets: [
      'Campus Cleanup Drive (Academic Quads & Student Cafeteria)',
      'Tree Plantation Week (Native Neem, Peepal & Gulmohar Saplings)',
      'Save Water Campaign (Campus Hostels & Lab Aerators)',
      'Awareness Events & Sustainability Workshops',
    ],
    footer: "Check the Campaigns page to see what's active and participate!",
    action: {
      label: 'Go to Campaigns →',
      target: 'campaigns',
    },
  },

  // Panel 5: How to Use EcoTrack / Points
  howToUseEcoTrack: {
    icon: '🍃',
    title: 'How to use EcoTrack',
    intro: 'You earn eco points by logging environmental activities such as:',
    bullets: [
      'Recycling and waste management (30 - 70 points)',
      'Tree planting & sapling maintenance (25 - 100 points)',
      'Energy and water conservation (20 - 60 points)',
      'Participating in campus campaigns (50 - 80 points)',
      'Community and awareness activities (40 - 60 points)',
    ],
    footer: 'Keep tracking your activities to increase your impact and climb the campus leaderboard!',
    action: {
      label: 'Track My Activities →',
      target: 'activities',
    },
  },

  pointsHelp: {
    icon: '🍃',
    intro: 'You earn eco points by logging environmental activities such as:',
    bullets: [
      'Recycling and waste management',
      'Tree planting',
      'Energy and water conservation',
      'Participating in campaigns',
      'Community and awareness activities',
    ],
    footer: 'Keep tracking your activities to increase your impact!',
    action: {
      label: 'Track My Activities →',
      target: 'activities',
    },
  },

  // Section H: Carbon Footprint
  carbonFootprint: {
    icon: '🌍',
    title: 'Understanding Carbon Footprint',
    intro: 'A carbon footprint is the estimated amount of greenhouse gases (mainly carbon dioxide and methane) emitted by our daily activities and consumption choices.',
    bullets: [
      'Primary contributors: Motorized transport, fossil fuel electricity, landfill waste, and high-emission food chains',
      'Commute sustainably: Walking, bicycling, or carpooling cuts personal transport emissions by over 60%',
      'Energy conservation: Turning off lights, fans, and computers lowers thermal power plant demand',
      'Responsible consumption: Reducing single-use plastics and composting food scraps keeps organic methane out of open landfills',
    ],
    footer: 'EcoTrack promotes practical, measurable daily habits rather than estimating theoretical industrial carbon offsets.',
    action: {
      label: 'Explore Eco Activities →',
      target: 'activities',
    },
  },

  // Greetings
  greeting: {
    icon: '🌱',
    intro: "Hello! I'm EcoBot, your campus sustainability assistant.",
    bullets: [
      'Ask me how to recycle plastic, paper, or e-waste ♻️',
      'Learn easy daily eco-friendly actions 🌱',
      'Find out how to report campus leaks or garbage dumps 📢',
      'Discover active student environmental campaigns 📅',
      'See how to earn points and use EcoTrack features 🪙',
    ],
    footer: 'What would you like to explore today?',
  },

  // Fallback
  fallback: {
    icon: '🌱',
    intro: "I'm still learning! 🌱 I can help with recycling, water conservation, energy saving, campaigns, carbon footprint and EcoTrack features.",
    bullets: [
      'Try clicking one of the suggested topics below',
      'Ask "How do I recycle plastic?" or "How do I report a water leakage?"',
      'Ask "What campaigns are available?" or "How do I earn points?"',
    ],
  },
};

/**
 * Intelligent Rule-Based Response Resolver
 * Takes raw user query string, cleans it, matches keywords, and returns structured response.
 */
export function getBotResponse(userQuery) {
  const q = (userQuery || '').toLowerCase().trim();

  // 1. Direct Suggested Question Matching
  if (q.includes('recycling tip') || q === 'recycling tips' || (q.includes('recycle') && !q.includes('plastic'))) {
    return { ...TOPIC_RESPONSES.recycling };
  }

  if (q.includes('plastic') || q.includes('how do i recycle plastic')) {
    return { ...TOPIC_RESPONSES.plasticRecycling };
  }

  if (q.includes('eco-friendly') || q.includes('eco friendly') || q.includes('suggest an eco-friendly') || q.includes('action suggestion')) {
    return { ...TOPIC_RESPONSES.ecoActions };
  }

  if (q.includes('leak') || q.includes('leakage') || (q.includes('report') && q.includes('water'))) {
    return { ...TOPIC_RESPONSES.waterLeakageReport };
  }

  if (q.includes('water') || q.includes('tap') || q.includes('rainwater')) {
    return { ...TOPIC_RESPONSES.waterConservation };
  }

  if (q.includes('energy') || q.includes('electricity') || q.includes('power') || q.includes('light') || q.includes('solar')) {
    return { ...TOPIC_RESPONSES.energySaving };
  }

  if (q.includes('report an issue') || q.includes('report issue') || q.includes('how to report') || q.includes('reporting help')) {
    return { ...TOPIC_RESPONSES.reportIssue };
  }

  if (q.includes('campaign') || q.includes('drive') || q.includes('cleanup drive') || q.includes('tree plantation') || q.includes('events')) {
    return { ...TOPIC_RESPONSES.campusCampaigns };
  }

  if (q.includes('earn points') || q.includes('how do i earn points') || q.includes('points') || q.includes('score')) {
    return { ...TOPIC_RESPONSES.pointsHelp };
  }

  if (q.includes('how to use ecotrack') || q.includes('how to use') || q.includes('ecotrack features') || q.includes('what is ecotrack')) {
    return { ...TOPIC_RESPONSES.howToUseEcoTrack };
  }

  if (q.includes('carbon') || q.includes('footprint') || q.includes('emissions') || q.includes('co2')) {
    return { ...TOPIC_RESPONSES.carbonFootprint };
  }

  if (q.includes('leaderboard') || q.includes('rank') || q.includes('ranking')) {
    return {
      icon: '🏆',
      title: 'Campus Leaderboard',
      intro: 'The EcoTrack Leaderboard showcases active green champions across departments and student hostels:',
      bullets: [
        'Earn points whenever you log eco activities with verified details',
        'Top participants receive recognition in campus environmental reports',
        'Check rankings in the Leaderboard tab to see how your campus block performs',
      ],
      action: {
        label: 'View Leaderboard →',
        target: 'leaderboard',
      },
    };
  }

  if (q.includes('impact') || q.includes('stats') || q.includes('metric')) {
    return {
      icon: '📊',
      title: 'Environmental Impact Dashboard',
      intro: 'The Impact dashboard aggregates real environmental benefits across our entire campus:',
      bullets: [
        'Total kilograms of recyclable waste diverted from landfills',
        'Verified native saplings planted and nurtured',
        'Kilowatt-hours of electricity conserved through student habits',
        'Gallons of water saved via campus aerators and prompt leak repairs',
      ],
      action: {
        label: 'View Impact Dashboard →',
        target: 'impact',
      },
    };
  }

  // Greetings
  if (
    q === 'hi' ||
    q === 'hello' ||
    q === 'hey' ||
    q.startsWith('hi ') ||
    q.startsWith('hello ') ||
    q.includes('good morning') ||
    q.includes('good afternoon') ||
    q.includes('who are you')
  ) {
    return { ...TOPIC_RESPONSES.greeting };
  }

  // Helpful Fallback
  return { ...TOPIC_RESPONSES.fallback };
}
