import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Megaphone,
  Users,
  Calendar,
  MapPin,
  Leaf,
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
  X,
  Target,
  AlertCircle
} from 'lucide-react';
import {
  OFFICIAL_CAMPAIGNS,
  getJoinedCampaigns,
  joinCampaign,
  cancelCampaignParticipation
} from '../data/campaignsData';
import {
  fetchPublicCampaignsApi,
  joinCampaignApi,
  cancelCampaignApi
} from '../services/campaigns';
import cleanupImg from '../assets/cat-community.jpg';
import treeImg from '../assets/cat-sapling.jpg';
import waterImg from '../assets/cat-energy.jpg';
import confetti from 'canvas-confetti';

function getCampaignImage(cat) {
  const c = (cat || '').toLowerCase();
  if (c.includes('tree') || c.includes('plant')) return treeImg;
  if (c.includes('water') || c.includes('energy') || c.includes('conserve')) return waterImg;
  return cleanupImg;
}

export default function CampaignsPage({ user, onToast, isDarkMode = false }) {
  const [activeFilter, setActiveFilter] = useState('Ongoing');
  const [selectedCampaignForModal, setSelectedCampaignForModal] = useState(null);
  const [campaignsList, setCampaignsList] = useState([]);
  const [joinedSet, setJoinedSet] = useState(new Set());
  const [loading, setLoading] = useState(true);

  const loadCampaigns = async () => {
    try {
      const res = await fetchPublicCampaignsApi();
      if (res.success && Array.isArray(res.campaigns) && res.campaigns.length > 0) {
        setCampaignsList(res.campaigns);
        const joined = new Set(res.campaigns.filter((c) => c.isJoined).map((c) => c.id || c.campaign_id));
        setJoinedSet(joined);
      } else {
        // Fallback to official campaigns with local state
        setCampaignsList(OFFICIAL_CAMPAIGNS);
        const localJoined = getJoinedCampaigns(user);
        setJoinedSet(new Set(localJoined.filter(j => j.participationStatus === 'Active').map(j => j.campaignId)));
      }
    } catch {
      setCampaignsList(OFFICIAL_CAMPAIGNS);
      const localJoined = getJoinedCampaigns(user);
      setJoinedSet(new Set(localJoined.filter(j => j.participationStatus === 'Active').map(j => j.campaignId)));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCampaigns();
  }, [user]);

  const isJoined = (campId) => {
    return joinedSet.has(campId);
  };

  const getCampaignRegState = (camp) => {
    const rawSt = (camp.dbStatus || camp.status || '').toLowerCase();
    const isCompleted = rawSt === 'completed' || camp.registrationState === 'completed';
    const isCancelled = rawSt === 'cancelled' || camp.registrationState === 'cancelled';
    const isNotOpen = camp.registrationState === 'not_open';
    const isClosed = camp.registrationState === 'closed';
    const isOpen = camp.isRegistrationOpen ?? (camp.registrationState === 'open' || (!isCompleted && !isCancelled && !isNotOpen && !isClosed));

    return {
      rawSt,
      isCompleted,
      isCancelled,
      isNotOpen,
      isClosed,
      isOpen,
    };
  };

  const handleJoin = async (camp) => {
    const campId = camp.id || camp.campaign_id;
    try {
      const res = await joinCampaignApi(campId);
      if (res.success) {
        setJoinedSet((prev) => new Set([...prev, campId]));
        setCampaignsList((prev) =>
          prev.map((c) =>
            (c.id === campId || c.campaign_id === campId)
              ? { ...c, currentParticipants: (c.currentParticipants || 0) + 1, isJoined: true }
              : c
          )
        );

        try {
          confetti({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.6 },
            colors: ['#22C55E', '#16A34A', '#86EFAC'],
          });
        } catch (e) {}

        onToast?.({
          type: 'success',
          title: 'Joined Campaign!',
          message: res.message || `You are registered for "${camp.title}". View in Settings → My Campaign History.`,
        });
      } else {
        // Surface the explicit validation message from the backend API
        onToast?.({
          type: 'error',
          title: 'Registration Rejected',
          message: res.error || 'Could not register for campaign.',
        });
        loadCampaigns();
      }
    } catch (err) {
      onToast?.({
        type: 'error',
        title: 'Registration Error',
        message: err.message || 'Could not register for campaign.',
      });
      loadCampaigns();
    }
  };

  const handleCancel = async (campId, title) => {
    try {
      const res = await cancelCampaignApi(campId);
      if (res.success) {
        setJoinedSet((prev) => {
          const next = new Set(prev);
          next.delete(campId);
          return next;
        });
        setCampaignsList((prev) =>
          prev.map((c) =>
            (c.id === campId || c.campaign_id === campId)
              ? { ...c, currentParticipants: Math.max(0, (c.currentParticipants || 1) - 1), isJoined: false }
              : c
          )
        );
        onToast?.({
          type: 'info',
          title: 'Registration Cancelled',
          message: `You have unregistered from "${title}".`,
        });
      } else {
        cancelCampaignParticipation(campId, user);
        setJoinedSet((prev) => {
          const next = new Set(prev);
          next.delete(campId);
          return next;
        });
      }
    } catch {
      cancelCampaignParticipation(campId, user);
      setJoinedSet((prev) => {
        const next = new Set(prev);
        next.delete(campId);
        return next;
      });
    }
  };

  const filteredCampaigns = campaignsList.filter((camp) => {
    const st = (camp.status || camp.dbStatus || '').toLowerCase();
    if (activeFilter === 'Completed') return st === 'completed';
    if (activeFilter === 'Upcoming') return st === 'upcoming';
    if (activeFilter === 'Cancelled') return st === 'cancelled';
    return st === 'ongoing' || st === 'active';
  });

  const availableTabs = [
    'Ongoing',
    'Upcoming',
    'Completed',
    ...(campaignsList.some(c => (c.status || c.dbStatus || '').toLowerCase() === 'cancelled') ? ['Cancelled'] : [])
  ];

  return (
    <div className="w-full font-['Plus_Jakarta_Sans',sans-serif]">

      {/* Page Header */}
      <div className="mb-7">
        <span className="text-[11px] font-bold text-[#16A34A] tracking-[0.25em] uppercase font-['Outfit'] block mb-1.5">
          ENVIRONMENTAL CAMPAIGNS
        </span>
        <div className="flex items-center gap-2 mb-2">
          <h1 className={`text-2xl sm:text-3xl lg:text-4xl font-extrabold font-['Outfit'] tracking-tight ${
            isDarkMode ? 'text-[#ECFDF5]' : 'text-[#0F392B]'
          }`}>
            Be Part of the Change
          </h1>
          <Leaf className="w-6 h-6 text-[#16A34A] fill-[#16A34A]/20 flex-shrink-0" />
        </div>
        <p className={`text-xs sm:text-sm max-w-2xl font-medium ${
          isDarkMode ? 'text-[#94A3B8]' : 'text-[#475569]'
        }`}>
          Explore campus sustainability drives, pledge your volunteer hours, and collaborate with student eco leaders.
        </p>
      </div>

      {/* Filter Tabs (Ongoing, Upcoming, Completed) */}
      <div className="flex items-center gap-2 mb-8 flex-wrap">
        {availableTabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveFilter(tab)}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              activeFilter === tab
                ? 'bg-[#16A34A] text-white shadow-xs'
                : isDarkMode
                  ? 'bg-[#0D231C] text-[#94A3B8] hover:text-white border border-[#1E4336]'
                  : 'bg-white text-gray-600 hover:text-gray-900 border border-gray-200 shadow-2xs'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Campaigns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCampaigns.map((camp) => {
          const campId = camp.id || camp.campaign_id;
          const registered = isJoined(campId);
          const currentCount = camp.currentParticipants !== undefined
            ? camp.currentParticipants
            : ((camp.baseParticipantsCount || 0) + (registered ? 1 : 0));
          const cardImg = camp.image || getCampaignImage(camp.category);
          const displayDate = camp.date || camp.startDate || 'Upcoming';
          const { isCompleted, isCancelled, isNotOpen, isClosed, isOpen, rawSt } = getCampaignRegState(camp);

          return (
            <motion.div
              key={campId}
              whileHover={{ y: -4 }}
              className={`rounded-3xl border overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between ${
                isDarkMode
                  ? 'bg-[#122E23] border-[#1B4335]'
                  : 'bg-white border-[#E5E9E5]'
              }`}
            >
              {/* Campaign Image */}
              <div className="relative h-44 w-full overflow-hidden bg-gray-100">
                <img
                  src={cardImg}
                  alt={camp.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3">
                  <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#16A34A] text-white shadow-xs">
                    {camp.category}
                  </span>
                </div>
                {registered && (
                  <div className="absolute top-3 right-3">
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#EAF8EC] text-[#16A34A] border border-[#C6EED0] shadow-xs flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Joined</span>
                    </span>
                  </div>
                )}
              </div>

              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className={`text-lg font-bold font-['Outfit'] mb-2 ${
                    isDarkMode ? 'text-white' : 'text-[#0F392B]'
                  }`}>
                    {camp.title}
                  </h3>

                  <div className="space-y-1.5 text-xs text-gray-400 mb-4">
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-[#16A34A]" />
                      <span>{currentCount} participants</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-[#16A34A]" />
                      <span>{displayDate}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 dark:border-[#1E4336] flex items-center justify-between">
                  <button
                    onClick={() => setSelectedCampaignForModal(camp)}
                    className="text-xs font-bold text-[#16A34A] hover:text-[#0F392B] dark:hover:text-[#4ADE80] transition-colors cursor-pointer"
                  >
                    View Details
                  </button>

                  {/* Card Action Controls: Strictly follow validation rules */}
                  {(() => {
                    // 1. Completed campaign -> Never allow joining, show Completed label
                    if (isCompleted) {
                      return (
                        <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-[#E0F2FE] text-[#0284C7] border border-[#BAE6FD] dark:bg-[#0369A1]/20 dark:text-[#38BDF8] dark:border-[#0369A1]/40 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Completed</span>
                        </span>
                      );
                    }

                    // 2. Cancelled campaign -> Never allow joining, show Cancelled label
                    if (isCancelled) {
                      return (
                        <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-rose-50 text-rose-500 border border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-900/50 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>Cancelled</span>
                        </span>
                      );
                    }

                    // 3. Already joined active campaign -> Allow student to Leave
                    if (registered) {
                      return (
                        <button
                          onClick={() => handleCancel(campId, camp.title)}
                          className="text-xs text-rose-500 hover:text-rose-600 font-semibold cursor-pointer"
                        >
                          Leave
                        </button>
                      );
                    }

                    // 4. Upcoming campaigns
                    if (rawSt === 'upcoming') {
                      if (isNotOpen) {
                        return (
                          <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50">
                            Registration Not Open
                          </span>
                        );
                      }
                      if (isClosed) {
                        return (
                          <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-500 border border-gray-200 dark:bg-[#0D231C] dark:text-gray-400 dark:border-[#1E4336]">
                            Registration Closed
                          </span>
                        );
                      }
                      return (
                        <button
                          onClick={() => handleJoin(camp)}
                          className="px-3.5 py-1.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                          Join Campaign
                        </button>
                      );
                    }

                    // 5. Active campaigns
                    if (isClosed) {
                      return (
                        <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-500 border border-gray-200 dark:bg-[#0D231C] dark:text-gray-400 dark:border-[#1E4336]">
                          Registration Closed
                        </span>
                      );
                    }

                    if (isOpen) {
                      return (
                        <button
                          onClick={() => handleJoin(camp)}
                          className="px-3.5 py-1.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                          Join Campaign
                        </button>
                      );
                    }

                    return (
                      <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-500 border border-gray-200 dark:bg-[#0D231C] dark:text-gray-400 dark:border-[#1E4336]">
                        Registration Closed
                      </span>
                    );
                  })()}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Campaign Details Modal */}
      <AnimatePresence>
        {selectedCampaignForModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`w-full max-w-lg rounded-3xl p-6 border shadow-2xl ${
                isDarkMode ? 'bg-[#122E23] border-[#1B4335] text-white' : 'bg-white border-[#E5E9E5] text-gray-800'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-[#1E4336] mb-4">
                <span className="text-xs font-bold text-[#16A34A] uppercase tracking-wider">
                  {selectedCampaignForModal.category}
                </span>
                <button
                  onClick={() => setSelectedCampaignForModal(null)}
                  className="w-8 h-8 rounded-full bg-gray-100 dark:bg-[#0D231C] text-gray-500 hover:text-gray-900 dark:hover:text-white flex items-center justify-center cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="h-40 rounded-2xl overflow-hidden mb-4">
                <img
                  src={selectedCampaignForModal.image || getCampaignImage(selectedCampaignForModal.category)}
                  alt={selectedCampaignForModal.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <h3 className="text-xl font-bold font-['Outfit'] mb-2">
                {selectedCampaignForModal.title}
              </h3>
              <p className="text-xs text-gray-400 mb-4 leading-relaxed">
                {selectedCampaignForModal.description}
              </p>

              <div className={`p-3.5 rounded-2xl mb-4 space-y-2 text-xs ${
                isDarkMode ? 'bg-[#0D231C]' : 'bg-gray-50'
              }`}>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#16A34A]" />
                  <span><strong>Date & Time:</strong> {selectedCampaignForModal.date || selectedCampaignForModal.startDate || 'Upcoming'} • {selectedCampaignForModal.time || 'All Day'}</span>
                </div>
                {selectedCampaignForModal.endDate && (
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#16A34A]" />
                    <span><strong>End Date:</strong> {selectedCampaignForModal.endDate}</span>
                  </div>
                )}
                {selectedCampaignForModal.registrationEndDate && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#16A34A]" />
                    <span><strong>Registration Closes:</strong> {selectedCampaignForModal.registrationEndDate}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#16A34A]" />
                  <span><strong>Meeting Location:</strong> {selectedCampaignForModal.location || 'Campus'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-[#16A34A]" />
                  <span><strong>Goal:</strong> {selectedCampaignForModal.impactGoal || 'Campus Sustainability'}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  onClick={() => setSelectedCampaignForModal(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-gray-100 dark:bg-[#0D231C] text-gray-600 dark:text-gray-300 cursor-pointer"
                >
                  Close
                </button>

                {(() => {
                  const modalCamp = selectedCampaignForModal;
                  const modalCampId = modalCamp.id || modalCamp.campaign_id;
                  const modalRegistered = isJoined(modalCampId);
                  const { isCompleted, isCancelled, isNotOpen, isClosed, isOpen, rawSt } = getCampaignRegState(modalCamp);

                  if (isCompleted) {
                    return (
                      <span className="px-4 py-2 rounded-xl text-xs font-bold bg-[#E0F2FE] text-[#0284C7] border border-[#BAE6FD] dark:bg-[#0369A1]/20 dark:text-[#38BDF8] dark:border-[#0369A1]/40 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Campaign Completed</span>
                      </span>
                    );
                  }

                  if (isCancelled) {
                    return (
                      <span className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-50 text-rose-500 border border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-900/50 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Campaign Cancelled</span>
                      </span>
                    );
                  }

                  if (modalRegistered) {
                    return (
                      <button
                        onClick={() => {
                          handleCancel(modalCampId, modalCamp.title);
                          setSelectedCampaignForModal(null);
                        }}
                        className="px-5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-bold cursor-pointer hover:bg-rose-100 transition-colors"
                      >
                        Cancel Registration
                      </button>
                    );
                  }

                  if (rawSt === 'upcoming' && isNotOpen) {
                    return (
                      <span className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50">
                        Registration Not Open
                      </span>
                    );
                  }

                  if (isClosed) {
                    return (
                      <span className="px-4 py-2 rounded-xl text-xs font-semibold bg-gray-100 text-gray-500 border border-gray-200 dark:bg-[#0D231C] dark:text-gray-400 dark:border-[#1E4336]">
                        Registration Closed
                      </span>
                    );
                  }

                  if (isOpen) {
                    return (
                      <button
                        onClick={() => {
                          handleJoin(modalCamp);
                          setSelectedCampaignForModal(null);
                        }}
                        className="px-5 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold shadow-md cursor-pointer transition-all"
                      >
                        Join Campaign
                      </button>
                    );
                  }

                  return (
                    <span className="px-4 py-2 rounded-xl text-xs font-semibold bg-gray-100 text-gray-500 border border-gray-200 dark:bg-[#0D231C] dark:text-gray-400 dark:border-[#1E4336]">
                      Registration Closed
                    </span>
                  );
                })()}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
