import { pool } from '../config/db.js';

/**
 * Parse a date string into a Date object at boundary (start of day or end of day)
 * using local server time so that dates without times are compared consistently.
 * Returns null if string cannot be parsed.
 */
export function parseDateBoundary(dateStr, isEndOfDay = false) {
  if (!dateStr) return null;
  const str = String(dateStr).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split('-').map(Number);
    if (isEndOfDay) {
      return new Date(y, m - 1, d, 23, 59, 59, 999);
    } else {
      return new Date(y, m - 1, d, 0, 0, 0, 0);
    }
  }
  const parsed = new Date(str);
  return isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Evaluates whether a campaign is currently open for registration based on
 * its status and configured dates (using server time).
 *
 * Rules:
 * 1. Completed -> Not allowed
 * 2. Cancelled -> Not allowed
 * 3. End date in past -> Not allowed (Completed)
 * 4. Registration opening date in future -> Not allowed (Not open yet)
 * 5. Registration closing date in past -> Not allowed (Closed)
 * 6. Upcoming / Active with open dates -> Allowed
 */
export function evaluateCampaignRegistration(campaign, now = new Date()) {
  const status = campaign.status;

  // 1. Status is Completed
  if (status === 'Completed') {
    return {
      allowed: false,
      reason: 'This campaign has already been completed. Registration is closed.',
      registrationState: 'completed',
    };
  }

  // 2. Status is Cancelled
  if (status === 'Cancelled') {
    return {
      allowed: false,
      reason: 'This campaign has been cancelled.',
      registrationState: 'cancelled',
    };
  }

  // 3. Campaign end date in past (even if status not yet updated to Completed)
  if (campaign.end_date) {
    const endBoundary = parseDateBoundary(campaign.end_date, true);
    if (endBoundary && endBoundary < now) {
      return {
        allowed: false,
        reason: 'This campaign has already been completed. Registration is closed.',
        registrationState: 'completed',
      };
    }
  }

  // 4. Registration opening date configured and in future
  if (campaign.registration_start_date) {
    const regOpenBoundary = parseDateBoundary(campaign.registration_start_date, false);
    if (regOpenBoundary && now < regOpenBoundary) {
      return {
        allowed: false,
        reason: 'Registration for this campaign has not opened yet.',
        registrationState: 'not_open',
      };
    }
  }

  // 5. Registration closing date configured and in past
  if (campaign.registration_end_date) {
    const regCloseBoundary = parseDateBoundary(campaign.registration_end_date, true);
    if (regCloseBoundary && now > regCloseBoundary) {
      return {
        allowed: false,
        reason: 'Registration for this campaign has closed.',
        registrationState: 'closed',
      };
    }
  }

  // 6. Registration is open
  return {
    allowed: true,
    reason: null,
    registrationState: 'open',
  };
}

/**
 * GET /api/campaigns
 * Get list of environmental campaigns with live participant counts,
 * user's joined status, and detailed registration states.
 */
export async function getPublicCampaigns(req, res) {
  try {
    const userId = req.session?.user?.userId || null;
    const now = new Date();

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

    const formatted = campaigns.map((camp) => {
      const regEval = evaluateCampaignRegistration(camp, now);
      const isUserJoined = joinedIds.has(camp.campaign_id);

      return {
        campaign_id: camp.campaign_id,
        id: camp.campaign_id,
        title: camp.title,
        category: camp.category,
        status: camp.status === 'Active' ? 'Ongoing' : camp.status, // Normalize Active <-> Ongoing for UI
        dbStatus: camp.status,
        startDate: camp.start_date,
        endDate: camp.end_date,
        registrationStartDate: camp.registration_start_date,
        registrationEndDate: camp.registration_end_date,
        time: camp.time,
        location: camp.location,
        organizer: camp.organizer,
        description: camp.description,
        targetParticipants: camp.target_participants,
        currentParticipants: Number(camp.current_participants || 0),
        impactGoal: camp.impact_goal,
        isJoined: isUserJoined,
        isRegistrationOpen: regEval.allowed,
        registrationState: regEval.registrationState, // 'open' | 'not_open' | 'closed' | 'completed' | 'cancelled'
        registrationMessage: regEval.reason,
        canJoin: regEval.allowed && !isUserJoined,
        createdAt: camp.created_at,
      };
    });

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
 * GET /api/campaigns/:id
 * Get single campaign record with live participant count and registration eligibility
 */
export async function getCampaignById(req, res) {
  try {
    const campaignId = req.params.id;
    const userId = req.session?.user?.userId || null;
    const now = new Date();

    const [campaigns] = await pool.query(
      `SELECT 
        c.*,
        COUNT(DISTINCT CASE WHEN cp.status = 'Active' THEN cp.user_id END) AS current_participants
       FROM campaigns c
       LEFT JOIN campaign_participants cp ON c.campaign_id = cp.campaign_id
       WHERE c.campaign_id = ?
       GROUP BY c.campaign_id`,
      [campaignId]
    );

    if (campaigns.length === 0) {
      return res.status(404).json({ success: false, error: 'Campaign not found.' });
    }

    const camp = campaigns[0];
    let isUserJoined = false;
    if (userId) {
      const [userJoined] = await pool.query(
        `SELECT participant_id FROM campaign_participants WHERE campaign_id = ? AND user_id = ? AND status = 'Active'`,
        [campaignId, userId]
      );
      isUserJoined = userJoined.length > 0;
    }

    const regEval = evaluateCampaignRegistration(camp, now);

    return res.status(200).json({
      success: true,
      campaign: {
        campaign_id: camp.campaign_id,
        id: camp.campaign_id,
        title: camp.title,
        category: camp.category,
        status: camp.status === 'Active' ? 'Ongoing' : camp.status,
        dbStatus: camp.status,
        startDate: camp.start_date,
        endDate: camp.end_date,
        registrationStartDate: camp.registration_start_date,
        registrationEndDate: camp.registration_end_date,
        time: camp.time,
        location: camp.location,
        organizer: camp.organizer,
        description: camp.description,
        targetParticipants: camp.target_participants,
        currentParticipants: Number(camp.current_participants || 0),
        impactGoal: camp.impact_goal,
        isJoined: isUserJoined,
        isRegistrationOpen: regEval.allowed,
        registrationState: regEval.registrationState,
        registrationMessage: regEval.reason,
        canJoin: regEval.allowed && !isUserJoined,
        createdAt: camp.created_at,
      },
    });
  } catch (err) {
    console.error('[Campaign Controller Error] getCampaignById:', err);
    return res.status(500).json({ success: false, error: 'Could not fetch campaign.' });
  }
}

/**
 * GET /api/campaigns/my
 * Get current authenticated student's joined campaigns (active, completed, cancelled)
 * Preserves historical records when campaigns are completed or cancelled.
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
      WHERE cp.user_id = ?
      ORDER BY cp.joined_at DESC
    `, [userId]);

    const formatted = rows.map((r) => {
      // If campaign itself is Completed and participant status was Active, mark display status as Completed
      const effectiveParticipationStatus = (r.status === 'Completed' && r.participation_status === 'Active')
        ? 'Completed'
        : r.participation_status;

      return {
        campaignId: r.campaign_id,
        id: r.campaign_id,
        title: r.title,
        campaignName: r.title,
        category: r.category,
        status: r.status === 'Active' ? 'Ongoing' : r.status,
        campaignStatus: r.status,
        participationStatus: effectiveParticipationStatus,
        rawParticipationStatus: r.participation_status,
        role: r.role,
        joinedAt: r.joined_at,
        startDate: r.start_date,
        endDate: r.end_date,
        eventDate: r.start_date,
        location: r.location,
        description: r.description,
        impactGoal: r.impact_goal,
      };
    });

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
 * Register authenticated student for a campaign.
 * Uses MySQL transactions and row-level locking for concurrency protection.
 * Enforces strict validation on campaign status, dates, and duplicate registrations.
 */
export async function joinCampaign(req, res) {
  const userId = req.session?.user?.userId;
  const campaignId = req.params.id;

  if (!userId) {
    return res.status(401).json({ success: false, error: 'Authentication required.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Fetch latest campaign record with row lock
    const [camps] = await connection.query(
      'SELECT * FROM campaigns WHERE campaign_id = ? FOR UPDATE',
      [campaignId]
    );

    if (camps.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, error: 'Campaign not found.' });
    }

    const campaign = camps[0];
    const now = new Date();

    // 2-5. Status & Date validations
    const regEval = evaluateCampaignRegistration(campaign, now);
    if (!regEval.allowed) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        error: regEval.reason,
      });
    }

    // 6. Check existing registration
    const [existing] = await connection.query(
      'SELECT * FROM campaign_participants WHERE campaign_id = ? AND user_id = ? FOR UPDATE',
      [campaignId, userId]
    );

    if (existing.length > 0 && existing[0].status === 'Active') {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        error: 'You have already joined this campaign.',
      });
    }

    // 7. Create or re-activate participation record
    if (existing.length > 0) {
      await connection.query(
        "UPDATE campaign_participants SET status = 'Active', joined_at = CURRENT_TIMESTAMP WHERE participant_id = ?",
        [existing[0].participant_id]
      );
    } else {
      await connection.query(
        "INSERT INTO campaign_participants (campaign_id, user_id, status, role) VALUES (?, ?, 'Active', 'Volunteer Participant')",
        [campaignId, userId]
      );
    }

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: `You have successfully joined "${campaign.title}".`,
      campaignId,
      campaignTitle: campaign.title,
    });
  } catch (err) {
    await connection.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({
        success: false,
        error: 'You have already joined this campaign.',
      });
    }
    console.error('[Campaign Controller Error] joinCampaign:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not register for campaign.',
    });
  } finally {
    connection.release();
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
