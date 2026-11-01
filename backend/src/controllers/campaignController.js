import { pool } from '../config/db.js';

/**
 * GET /api/campaigns
 * Get list of environmental campaigns with live participant counts and user's joined status
 */
export async function getPublicCampaigns(req, res) {
  try {
    const userId = req.session?.user?.userId || null;

    const [campaigns] = await pool.query(`
      SELECT 
        c.*,
        COUNT(DISTINCT CASE WHEN cp.status = 'Active' THEN cp.user_id END) AS current_participants
      FROM campaigns c
      LEFT JOIN campaign_participants cp ON c.campaign_id = cp.campaign_id
      GROUP BY c.campaign_id
      ORDER BY 
        CASE 
          WHEN c.status = 'Active' THEN 1
          WHEN c.status = 'Upcoming' THEN 2
          WHEN c.status = 'Completed' THEN 3
          ELSE 4
        END,
        c.start_date ASC
    `);

    let joinedIds = new Set();
    if (userId) {
      const [userJoined] = await pool.query(
        `SELECT campaign_id FROM campaign_participants WHERE user_id = ? AND status = 'Active'`,
        [userId]
      );
      joinedIds = new Set(userJoined.map((r) => r.campaign_id));
    }

    const formatted = campaigns.map((camp) => ({
      campaign_id: camp.campaign_id,
      id: camp.campaign_id,
      title: camp.title,
      category: camp.category,
      status: camp.status === 'Active' ? 'Ongoing' : camp.status, // Normalize Active <-> Ongoing for UI
      dbStatus: camp.status,
      startDate: camp.start_date,
      endDate: camp.end_date,
      time: camp.time,
      location: camp.location,
      organizer: camp.organizer,
      description: camp.description,
      targetParticipants: camp.target_participants,
      currentParticipants: Number(camp.current_participants || 0),
      impactGoal: camp.impact_goal,
      isJoined: joinedIds.has(camp.campaign_id),
      createdAt: camp.created_at,
    }));

    return res.status(200).json({
      success: true,
      campaigns: formatted,
    });
  } catch (err) {
    console.error('[Campaign Controller Error] getPublicCampaigns:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not fetch campaigns from server.',
    });
  }
}

/**
 * GET /api/campaigns/my
 * Get current authenticated student's joined campaigns
 */
export async function getMyCampaigns(req, res) {
  try {
    const userId = req.session?.user?.userId;
    if (!userId) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const [rows] = await pool.query(`
      SELECT 
        cp.participant_id,
        cp.status AS participation_status,
        cp.role,
        cp.joined_at,
        c.*
      FROM campaign_participants cp
      JOIN campaigns c ON cp.campaign_id = c.campaign_id
      WHERE cp.user_id = ? AND cp.status = 'Active'
      ORDER BY cp.joined_at DESC
    `, [userId]);

    const formatted = rows.map((r) => ({
      campaignId: r.campaign_id,
      id: r.campaign_id,
      title: r.title,
      category: r.category,
      status: r.status === 'Active' ? 'Ongoing' : r.status,
      participationStatus: r.participation_status,
      role: r.role,
      joinedAt: r.joined_at,
      startDate: r.start_date,
      endDate: r.end_date,
      location: r.location,
      description: r.description,
      impactGoal: r.impact_goal,
    }));

    return res.status(200).json({
      success: true,
      campaigns: formatted,
    });
  } catch (err) {
    console.error('[Campaign Controller Error] getMyCampaigns:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not fetch your campaign history.',
    });
  }
}

/**
 * POST /api/campaigns/:id/join
 * Register authenticated student for a campaign
 */
export async function joinCampaign(req, res) {
  try {
    const userId = req.session?.user?.userId;
    const campaignId = req.params.id;

    if (!userId) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    // Verify campaign exists
    const [camps] = await pool.query('SELECT * FROM campaigns WHERE campaign_id = ?', [campaignId]);
    if (camps.length === 0) {
      return res.status(404).json({ success: false, error: 'Campaign not found.' });
    }

    const campaign = camps[0];
    if (campaign.status === 'Cancelled') {
      return res.status(400).json({ success: false, error: 'This campaign has been cancelled.' });
    }

    // Check existing participation
    const [existing] = await pool.query(
      'SELECT * FROM campaign_participants WHERE campaign_id = ? AND user_id = ?',
      [campaignId, userId]
    );

    if (existing.length > 0) {
      if (existing[0].status === 'Active') {
        return res.status(200).json({
          success: true,
          message: `You are already registered for "${campaign.title}".`,
          campaign,
        });
      }
      // Re-activate
      await pool.query(
        "UPDATE campaign_participants SET status = 'Active', joined_at = CURRENT_TIMESTAMP WHERE participant_id = ?",
        [existing[0].participant_id]
      );
    } else {
      await pool.query(
        "INSERT INTO campaign_participants (campaign_id, user_id, status, role) VALUES (?, ?, 'Active', 'Volunteer Participant')",
        [campaignId, userId]
      );
    }

    return res.status(200).json({
      success: true,
      message: `You have successfully joined "${campaign.title}".`,
      campaignId,
      campaignTitle: campaign.title,
    });
  } catch (err) {
    console.error('[Campaign Controller Error] joinCampaign:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not register for campaign.',
    });
  }
}

/**
 * POST /api/campaigns/:id/cancel
 * Cancel authenticated student's registration for a campaign
 */
export async function cancelCampaignParticipation(req, res) {
  try {
    const userId = req.session?.user?.userId;
    const campaignId = req.params.id;

    if (!userId) {
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    await pool.query(
      "UPDATE campaign_participants SET status = 'Cancelled' WHERE campaign_id = ? AND user_id = ?",
      [campaignId, userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Campaign registration cancelled.',
      campaignId,
    });
  } catch (err) {
    console.error('[Campaign Controller Error] cancelCampaignParticipation:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not cancel campaign registration.',
    });
  }
}
