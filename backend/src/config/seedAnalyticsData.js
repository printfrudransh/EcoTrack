import { pool } from './db.js';

/**
 * Seed comprehensive campus environmental activities and reports for analytics
 * ONLY runs if waste-recycling activities don't already exist.
 * Preserves all existing records!
 */
export async function seedCampusAnalyticsData() {
  const connection = await pool.getConnection();
  try {
    const [wasteCheck] = await connection.query(
      `SELECT COUNT(*) as count FROM activities WHERE category_id = 'waste-recycling'`
    );

    if (wasteCheck[0].count > 0) {
      console.log('[Seed] Campus analytics activities already present.');
      connection.release();
      return;
    }

    console.log('[Seed] Seeding comprehensive campus activities and reports across 2025/2026...');

    // Fetch existing users
    const [users] = await connection.query(`SELECT user_id, full_name, role FROM users WHERE role = 'student'`);
    if (users.length === 0) {
      connection.release();
      return;
    }

    const uIds = users.map(u => u.user_id);
    const getUid = (idx) => uIds[idx % uIds.length];

    // Array of realistic activities across months of 2025 and 2026
    const sampleActivities = [
      // 2025 Months (for yearly trends)
      { uid: getUid(0), catId: 'waste-recycling', catName: 'Waste & Recycling', name: 'Recycled plastic bottles and containers', stmt: 'Segregated and weighed PET bottles collected at student center', qty: '45', unit: 'kg', date: '2025-01-15', loc: 'Student Cafeteria', camp: 'camp-cleanup-2026', status: 'Approved', pts: 40, yr: 2025, mo: 1 },
      { uid: getUid(1), catId: 'tree-planting', catName: 'Tree Planting & Biodiversity', name: 'Planted Native Sapling', stmt: 'Planted 4 Neem saplings in campus boundary grove', qty: '4', unit: 'saplings', date: '2025-02-18', loc: 'Campus Botanical Zone', camp: 'camp-tree-plantation-2026', status: 'Approved', pts: 80, yr: 2025, mo: 2 },
      { uid: getUid(2), catId: 'energy-water', catName: 'Energy & Water Conservation', name: 'Identified and reported a water leak', stmt: 'Fixed leaking pipe in hostel bathroom saving water', qty: '650', unit: 'litres', date: '2025-03-12', loc: 'Hostel Block B', camp: 'camp-save-water-2027', status: 'Approved', pts: 50, yr: 2025, mo: 3 },
      { uid: getUid(3), catId: 'energy-water', catName: 'Energy & Water Conservation', name: 'Switched off unused lights or equipment', stmt: 'Reduced weekend lab lighting and vampire load', qty: '120', unit: 'kWh', date: '2025-04-20', loc: 'Science Block Labs', camp: 'camp-green-induction-2025', status: 'Approved', pts: 40, yr: 2025, mo: 4 },
      { uid: getUid(0), catId: 'waste-recycling', catName: 'Waste & Recycling', name: 'Recycled paper and cardboard', stmt: 'Collected exam scrap paper and course packs for recycling', qty: '80', unit: 'kg', date: '2025-05-14', loc: 'Central Library', camp: 'camp-cleanup-2026', status: 'Approved', pts: 40, yr: 2025, mo: 5 },
      { uid: getUid(1), catId: 'sustainable-transport', catName: 'Sustainable Transport', name: 'Cycled instead of using a motor vehicle', stmt: 'Commuted daily by bicycle during clean air month', qty: '45', unit: 'km', date: '2025-06-22', loc: 'Campus Perimeter', camp: null, status: 'Approved', pts: 50, yr: 2025, mo: 6 },
      { uid: getUid(2), catId: 'waste-recycling', catName: 'Waste & Recycling', name: 'Disposed of e-waste through an authorized collection point', stmt: 'Collected obsolete computer peripherals and cables', qty: '35', unit: 'kg', date: '2025-07-10', loc: 'IT Center', camp: 'camp-e-waste-drive-2026', status: 'Approved', pts: 70, yr: 2025, mo: 7 },
      { uid: getUid(3), catId: 'tree-planting', catName: 'Tree Planting & Biodiversity', name: 'Planted Native Sapling', stmt: 'Planted fruit-bearing trees along western pathway', qty: '6', unit: 'saplings', date: '2025-08-05', loc: 'West Campus Garden', camp: 'camp-tree-plantation-2026', status: 'Approved', pts: 100, yr: 2025, mo: 8 },
      { uid: getUid(4), catId: 'energy-water', catName: 'Energy & Water Conservation', name: 'Participated in a water-saving initiative', stmt: 'Assisted in installing tap aerators across library restrooms', qty: '1200', unit: 'litres', date: '2025-09-18', loc: 'Central Library', camp: 'camp-save-water-2027', status: 'Approved', pts: 40, yr: 2025, mo: 9 },
      { uid: getUid(0), catId: 'energy-water', catName: 'Energy & Water Conservation', name: 'Switched off unused lights or equipment', stmt: 'Implemented scheduled shutdown of computer lab screens', qty: '210', unit: 'kWh', date: '2025-10-15', loc: 'Computer Science Dept', camp: 'camp-green-induction-2025', status: 'Approved', pts: 40, yr: 2025, mo: 10 },
      { uid: getUid(1), catId: 'waste-recycling', catName: 'Waste & Recycling', name: 'Composted food or garden waste', stmt: 'Collected food cuttings from campus mess for composting', qty: '95', unit: 'kg', date: '2025-11-20', loc: 'Hostel Dining Hall', camp: 'camp-cleanup-2026', status: 'Approved', pts: 50, yr: 2025, mo: 11 },
      { uid: getUid(2), catId: 'community-awareness', catName: 'Community & Awareness', name: 'Conducted an environmental awareness session', stmt: 'Hosted interactive workshop on waste segregation for freshmen', qty: '3', unit: 'hours', date: '2025-12-08', loc: 'Seminar Hall 2', camp: 'camp-cleanup-2026', status: 'Approved', pts: 80, yr: 2025, mo: 12 },

      // 2026 Months
      { uid: getUid(0), catId: 'waste-recycling', catName: 'Waste & Recycling', name: 'Recycled plastic, paper, glass, or metal', stmt: 'Recycled 38 kg of glass bottles and broken laboratory glassware', qty: '38', unit: 'kg', date: '2026-01-20', loc: 'Chemistry Department', camp: 'camp-cleanup-2026', status: 'Approved', pts: 40, yr: 2026, mo: 1 },
      { uid: getUid(1), catId: 'energy-water', catName: 'Energy & Water Conservation', name: 'Switched off unused lights or equipment', stmt: 'Solar inverter efficiency monitoring and load trimming', qty: '185', unit: 'kWh', date: '2026-02-14', loc: 'Renewable Energy Lab', camp: 'camp-green-induction-2025', status: 'Approved', pts: 40, yr: 2026, mo: 2 },
      { uid: getUid(2), catId: 'tree-planting', catName: 'Tree Planting & Biodiversity', name: 'Planted a sapling', stmt: 'Planted 8 Ashoka saplings along avenue', qty: '8', unit: 'saplings', date: '2026-03-22', loc: 'Campus East Avenue', camp: 'camp-tree-plantation-2026', status: 'Approved', pts: 100, yr: 2026, mo: 3 },
      { uid: getUid(3), catId: 'waste-recycling', catName: 'Waste & Recycling', name: 'Recycled plastic, paper, glass, or metal', stmt: 'Recycled 42 kg of aluminium cans and soft drink tins', qty: '42', unit: 'kg', date: '2026-04-10', loc: 'Student Sports Complex', camp: 'camp-cleanup-2026', status: 'Approved', pts: 40, yr: 2026, mo: 4 },
      { uid: getUid(4), catId: 'energy-water', catName: 'Energy & Water Conservation', name: 'Participated in a water-saving initiative', stmt: 'Rainwater harvesting tank filter cleaning and inspection', qty: '1800', unit: 'litres', date: '2026-05-18', loc: 'Hostel Block C', camp: 'camp-save-water-2027', status: 'Approved', pts: 40, yr: 2026, mo: 5 },
      { uid: getUid(0), catId: 'waste-recycling', catName: 'Waste & Recycling', name: 'Disposed of e-waste through an authorized collection point', stmt: 'Collected and recycled 62 kg of discarded electronics', qty: '62', unit: 'kg', date: '2026-06-25', loc: 'ECE Department', camp: 'camp-e-waste-drive-2026', status: 'Approved', pts: 70, yr: 2026, mo: 6 },
      { uid: getUid(1), catId: 'tree-planting', catName: 'Tree Planting & Biodiversity', name: 'Participated in a native-planting drive', stmt: 'Planted 12 Peepal and Gulmohar saplings with team', qty: '12', unit: 'saplings', date: '2026-07-15', loc: 'Botanical Gardens', camp: 'camp-tree-plantation-2026', status: 'Approved', pts: 80, yr: 2026, mo: 7 },
      { uid: getUid(2), catId: 'sustainable-transport', catName: 'Sustainable Transport', name: 'Cycled instead of using a motor vehicle', stmt: 'Zero carbon cycle commute across 3 weeks', qty: '60', unit: 'km', date: '2026-08-11', loc: 'City to Campus Road', camp: null, status: 'Approved', pts: 50, yr: 2026, mo: 8 },
      { uid: getUid(3), catId: 'energy-water', catName: 'Energy & Water Conservation', name: 'Switched off unused lights or equipment', stmt: 'Optimized hostel floor corridor lighting and timer setup', qty: '240', unit: 'kWh', date: '2026-09-04', loc: 'Girls Hostel Complex', camp: null, status: 'Approved', pts: 40, yr: 2026, mo: 9 },
      { uid: getUid(4), catId: 'waste-recycling', catName: 'Waste & Recycling', name: 'Recycled plastic, paper, glass, or metal', stmt: 'Organized segregated collection for plastic wrappers and cartons', qty: '54', unit: 'kg', date: '2026-10-18', loc: 'Quadrangle', camp: 'camp-cleanup-2026', status: 'Approved', pts: 40, yr: 2026, mo: 10 },
      { uid: getUid(0), catId: 'energy-water', catName: 'Energy & Water Conservation', name: 'Participated in a water-saving initiative', stmt: 'Water audit across mechanical lab water coolers', qty: '920', unit: 'litres', date: '2026-10-28', loc: 'Mechanical Block', camp: 'camp-save-water-2027', status: 'Approved', pts: 40, yr: 2026, mo: 10 },

      // Pending and Rejected activities for realistic approval rates
      { uid: getUid(1), catId: 'waste-recycling', catName: 'Waste & Recycling', name: 'Segregated wet and dry waste', stmt: 'Segregated waste bins in floor kitchen', qty: '15', unit: 'kg', date: '2026-10-30', loc: 'Hostel Kitchen', camp: null, status: 'Pending', pts: 0, yr: 2026, mo: 10 },
      { uid: getUid(2), catId: 'waste-recycling', catName: 'Waste & Recycling', name: 'Composted food or garden waste', stmt: 'Garden leaves collected for leaf mould pit', qty: '20', unit: 'kg', date: '2026-10-31', loc: 'North Gardens', camp: null, status: 'Pending', pts: 0, yr: 2026, mo: 10 },
      { uid: getUid(3), catId: 'community-awareness', catName: 'Community & Awareness', name: 'Volunteered for a sustainability campaign', stmt: 'Assisted in putting up energy conservation posters', qty: '2', unit: 'hours', date: '2026-10-25', loc: 'Campus Corridors', camp: 'camp-green-induction-2025', status: 'Approved', pts: 60, yr: 2026, mo: 10 },
      { uid: getUid(4), catId: 'tree-planting', catName: 'Tree Planting & Biodiversity', name: 'Planted a sapling', stmt: 'Sapling planted in private balcony without verification photo', qty: '1', unit: 'saplings', date: '2026-10-12', loc: 'Off-campus Residence', camp: null, status: 'Rejected', pts: 0, yr: 2026, mo: 10 }
    ];

    for (const act of sampleActivities) {
      const createdDate = `${act.yr}-${String(act.mo).padStart(2, '0')}-15 10:30:00`;
      await connection.query(
        `INSERT INTO activities (
          user_id, category_id, category_name, activity_name, statement,
          quantity, unit, activity_date, location, campaign_id,
          status, points_awarded, reviewed_by, reviewed_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 2, ?, ?)`,
        [
          act.uid,
          act.catId,
          act.catName,
          act.name,
          act.stmt,
          act.qty,
          act.unit,
          act.date,
          act.loc,
          act.camp,
          act.status,
          act.pts,
          act.status === 'Approved' ? createdDate : null,
          createdDate,
        ]
      );
    }

    // Additional Environmental Issue Reports across categories
    const sampleReports = [
      { uid: getUid(1), ref: 'ECO-REP-2026-1101', title: 'Water leakage in Ground Floor Restroom', cat: 'Water leakage', desc: 'Continuous tap drippage leaking approximately 5 litres per hour.', loc: 'Main Administrative Block Ground Floor', status: 'Resolved', date: '2026-09-12', res: 'Replaced ceramic washer and stopcock.' },
      { uid: getUid(2), ref: 'ECO-REP-2026-1102', title: 'Open waste burning near rear perimeter wall', cat: 'Open waste burning', desc: 'Dry garden leaf waste being incinerated generating thick smoke.', loc: 'East Boundary Perimeter', status: 'In Progress', date: '2026-10-05', res: null },
      { uid: getUid(3), ref: 'ECO-REP-2026-1103', title: 'Damaged neem tree branches after thunderstorm', cat: 'Damaged trees or green spaces', desc: 'Heavy branch fallen across the student pedestrian pathway.', loc: 'Science Quad Pathway', status: 'Resolved', date: '2026-10-15', res: 'Branch safely cleared and mulched by arbor team.' },
      { uid: getUid(4), ref: 'ECO-REP-2026-1104', title: 'Chemical waste mismanagement near drainage', cat: 'Waste mismanagement', desc: 'Residual dye containers placed uncovered near stormwater drain.', loc: 'Textile Engineering Yard', status: 'Under Review', date: '2026-10-27', res: null },
      { uid: getUid(0), ref: 'ECO-REP-2026-1105', title: 'Lake shoreline plastic accumulation', cat: 'Water pollution', desc: 'Plastic bottles and snack packets floating near campus lake culvert.', loc: 'Campus Eco Lake South Bank', status: 'Pending', date: '2026-10-31', res: null }
    ];

    for (const rep of sampleReports) {
      await connection.query(
        `INSERT IGNORE INTO reports (
          reference_id, user_id, title, category, description,
          location, date_observed, status, resolution_note, reviewed_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 2, ?)`,
        [
          rep.ref,
          rep.uid,
          rep.title,
          rep.cat,
          rep.desc,
          rep.loc,
          rep.date,
          rep.status,
          rep.res,
          `${rep.date} 14:00:00`
        ]
      );
    }

    console.log('[Seed] Successfully seeded campus analytics data.');
    connection.release();
  } catch (err) {
    connection.release();
    console.error('[Seed Error] Could not seed campus analytics data:', err);
  }
}
