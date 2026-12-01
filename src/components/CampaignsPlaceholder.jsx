import React from 'react';
import { Megaphone, Calendar, Users, MapPin, Sparkles, Plus, Search } from 'lucide-react';
import cleanupImg from '../assets/cleanup-preview.jpg';

export default function CampaignsPlaceholder({ onToast }) {
  const campaigns = [
    {
      id: 1,
      title: 'Campus Cleanup Drive',
      badge: 'Active Now',
      badgeColor: 'bg-[#EAF8EC] text-[#16A34A] border-[#C6EED0]',
      date: 'Sat, 12 Apr 2026',
      location: 'Central Campus Quad',
      participants: '120+ Joined',
      goal: '500 kg plastic & litter collected',
      image: cleanupImg,
      description: 'Join fellow students and faculty for our monthly comprehensive campus litter eradication drive.',
    },
    {
      id: 2,
      title: 'Native Sapling Afforestation Week',
      badge: 'Upcoming',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      date: 'Mon, 28 Apr 2026',
      location: 'North Perimeter Garden',
      participants: '85 Registered',
      goal: '250 native saplings planted',
      image: null,
      description: 'Help restore the local biodiversity corridor by planting drought-resistant indigenous trees.',
    },
    {
      id: 3,
      title: 'E-Waste Recycling Drop-off Days',
      badge: 'Upcoming',
      badgeColor: 'bg-sky-50 text-sky-700 border-sky-200',
      date: '5 - 8 May 2026',
      location: 'Student Union Pavilion',
      participants: '40 Registered',
      goal: 'Safe disposal of old laptops, phones, cables',
      image: null,
      description: 'Authorized electronic waste collection in collaboration with certified state recycling partners.',
    },
  ];

  const handleJoin = (title) => {
    onToast?.({
      type: 'success',
      title: 'Joined Campaign!',
      message: `You are now registered for "${title}". (Demo mode)`,
    });
  };

  return (
    <div className="w-full font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Top Banner */}
      <div className="bg-white rounded-3xl border border-[#E5E9E5] p-6 sm:p-8 mb-8 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#EAF8EC] text-[#16A34A] border border-[#C6EED0] mb-2 uppercase tracking-wider">
              <Megaphone className="w-3.5 h-3.5" />
              <span>Community Environmental Drives</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F392B] font-['Outfit']">
              Campus Environmental Campaigns
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Participate in coordinated campus drives, tree planting initiatives, and sustainability challenges.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
              Demonstration Showcase
            </span>
          </div>
        </div>
      </div>

      {/* Campaigns Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {campaigns.map((camp) => (
          <div
            key={camp.id}
            className="bg-white rounded-3xl border border-[#E5E9E5] overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
          >
            {camp.image && (
              <div className="relative h-44 overflow-hidden">
                <img src={camp.image} alt={camp.title} className="w-full h-full object-cover" />
                <span className={`absolute top-3 right-3 text-xs font-bold px-2.5 py-1 rounded-full border ${camp.badgeColor} backdrop-blur-md`}>
                  {camp.badge}
                </span>
              </div>
            )}

            <div className="p-5 flex-1 flex flex-col justify-between">
              <div>
                {!camp.image && (
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${camp.badgeColor}`}>
                      {camp.badge}
                    </span>
                  </div>
                )}
                <h3 className="text-lg font-bold text-[#0F392B] font-['Outfit'] mb-2">
                  {camp.title}
                </h3>
                <p className="text-xs text-gray-600 mb-4 leading-relaxed">
                  {camp.description}
                </p>

                <div className="space-y-1.5 text-xs text-gray-500 mb-5">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-[#16A34A]" />
                    <span>{camp.date}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-[#16A34A]" />
                    <span>{camp.location}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-[#16A34A]" />
                    <span className="font-semibold text-gray-700">{camp.participants}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleJoin(camp.title)}
                className="w-full py-2.5 px-4 rounded-xl bg-[#EAF8EC] hover:bg-[#16A34A] text-[#16A34A] hover:text-white border border-[#C6EED0] font-semibold text-xs transition-colors cursor-pointer text-center"
              >
                Join Campaign →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
