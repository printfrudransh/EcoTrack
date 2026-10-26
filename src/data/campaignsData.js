/**
 * EcoTrack Environmental Campaigns Data Store
 *
 * Manages official campus campaigns and genuine user campaign participation history.
 */

import cleanupImg from '../assets/cat-community.jpg';
import treeImg from '../assets/cat-sapling.jpg';
import waterImg from '../assets/cat-energy.jpg';

export const OFFICIAL_CAMPAIGNS = [
  {
    id: 'camp-cleanup-2026',
    title: 'Campus Cleanup Drive',
    category: 'Cleanup',
    status: 'Ongoing',
    date: '15 Nov 2026',
    time: '09:00 AM - 12:30 PM',
    location: 'North Campus Quad & Quadrangle Lawns',
    organizer: 'EcoTrack Campus Green Team',
    image: cleanupImg,
    description: 'Join students and faculty for an organized plastic collection and recycling drive across the academic quads and student cafeteria zones.',
    targetParticipants: 150,
    baseParticipantsCount: 0,
    impactGoal: 'Collect and segregate 300+ kg of recyclable campus waste',
  },
  {
    id: 'camp-tree-plantation-2026',
    title: 'Tree Plantation Week',
    category: 'Plantation',
    status: 'Ongoing',
    date: '1 Dec 2026',
    time: '10:00 AM - 02:00 PM',
    location: 'Campus Botanical Zone & Sports Fields',
    organizer: 'Department of Environmental Engineering',
    image: treeImg,
    description: 'Help plant 100 native saplings including Neem, Peepal, and Gulmohar to enhance canopy shade and local bird biodiversity.',
    targetParticipants: 80,
    baseParticipantsCount: 0,
    impactGoal: 'Plant 100 native trees and install drip watering guides',
  },
  {
    id: 'camp-save-water-2027',
    title: 'Save Water Campaign',
    category: 'Conservation',
    status: 'Upcoming',
    date: '10 Jan 2027',
    time: 'All Day Initiative',
    location: 'Campus Hostels, Laboratories & Mess Facilities',
    organizer: 'Campus Sustainability Council',
    image: waterImg,
    description: 'Comprehensive water conservation audit and aerator nozzle installation across university washrooms and laboratory sinks.',
    targetParticipants: 60,
    baseParticipantsCount: 0,
    impactGoal: 'Reduce average daily tap discharge by 35% across campus blocks',
  },
];

const JOINED_CAMPAIGNS_STORAGE_KEY = 'ecotrack_joined_campaigns_v1';

export function getJoinedCampaigns() {
  try {
    const raw = localStorage.getItem(JOINED_CAMPAIGNS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

export function isUserJoinedCampaign(campaignId) {
  const list = getJoinedCampaigns();
  return list.some((item) => item.campaignId === campaignId && item.participationStatus === 'Active');
}

export function joinCampaign(campaignObj) {
  try {
    const current = getJoinedCampaigns();
    const existingIndex = current.findIndex((item) => item.campaignId === campaignObj.id);

    const record = {
      campaignId: campaignObj.id,
      campaignName: campaignObj.title,
      category: campaignObj.category,
      participationDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      eventDate: campaignObj.date,
      location: campaignObj.location,
      participationStatus: 'Active',
      joinedAt: new Date().toISOString(),
      role: 'Volunteer Participant',
    };

    let updated;
    if (existingIndex >= 0) {
      updated = [...current];
      updated[existingIndex] = record;
    } else {
      updated = [record, ...current];
    }

    localStorage.setItem(JOINED_CAMPAIGNS_STORAGE_KEY, JSON.stringify(updated));
    return record;
  } catch (e) {
    console.error('Error joining campaign:', e);
    return null;
  }
}

export function cancelCampaignParticipation(campaignId) {
  try {
    const current = getJoinedCampaigns();
    const updated = current.map((item) => {
      if (item.campaignId === campaignId) {
        return {
          ...item,
          participationStatus: 'Cancelled',
          cancelledAt: new Date().toISOString(),
        };
      }
      return item;
    });
    localStorage.setItem(JOINED_CAMPAIGNS_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    return getJoinedCampaigns();
  }
}
