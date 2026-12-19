/**
 * Anti-gaming "Trust-Driven Seva" scoring & recognition engine.
 * Every point is computed strictly from persisted pin events:
 *  - Peer-Verified Voice Report: +10 (only once confirmed by another volunteer)
 *  - Field Confirmation:         +15 (deduplicated per pin, excludes self-confirm)
 *  - Partial Delivery Logged:    +25 (+2 per item delivered, capped +15)
 *  - Spot Served Completion:     +35
 *  - Expired Ghost Claim:        -10 (also reduces Reliability %)
 */

export const SCORING_RULES = {
  verifiedReport: 10,
  confirmation: 15,
  partialDeliveryBase: 25,
  perItemBonus: 2,
  maxItemBonusPerDelivery: 15,
  servedCompletion: 35,
  expiredClaimPenalty: -10,
};

export function getTrustTier(sevaScore, reliabilityPct = 100) {
  if (sevaScore >= 120 && reliabilityPct >= 90) {
    return {
      id: "guardian",
      label: "Night Guardian",
      confirmWeight: 0.2,
      nextTierLabel: null,
      nextTierPoints: null,
      progressPct: 100,
    };
  }
  if (sevaScore >= 50) {
    return {
      id: "scout",
      label: "Verified Scout",
      confirmWeight: 0.2,
      nextTierLabel: "Night Guardian",
      nextTierPoints: 120,
      progressPct: Math.min(100, Math.round(((sevaScore - 50) / 70) * 100)),
    };
  }
  return {
    id: "new",
    label: "New Volunteer",
    confirmWeight: 0.15,
    nextTierLabel: "Verified Scout",
    nextTierPoints: 50,
    progressPct: Math.min(100, Math.round((Math.max(0, sevaScore) / 50) * 100)),
  };
}

function evaluateBadges(stats, profile) {
  return [
    {
      id: "dignity_pledged",
      label: "Dignity Pledged",
      criteria: "Accepted zero-photos & zero-names privacy pledge",
      earned: Boolean(profile?.pledgeAcceptedAt),
    },
    {
      id: "voice_pioneer",
      label: "Voice Pioneer",
      criteria: "1+ voice report verified by a peer",
      earned: stats.verifiedReports >= 1,
    },
    {
      id: "night_scout",
      label: "Night Scout",
      criteria: "2+ peer confirmations keeping the map fresh",
      earned: stats.confirmations >= 2,
    },
    {
      id: "warmth_runner",
      label: "Warmth Runner",
      criteria: "5+ blankets or meals delivered tonight",
      earned: stats.itemsDelivered >= 5,
    },
    {
      id: "zero_ghost",
      label: "Zero-Ghost Guardian",
      criteria: "Completed deliveries/served runs with 0 expired claims",
      earned: stats.servedCount + stats.partialDeliveries >= 1 && stats.expiredClaims === 0,
    },
  ];
}

function ensureEntry(map, volunteerId, fallbackName = "Volunteer", profile = null) {
  if (!volunteerId) return null;
  if (!map.has(volunteerId)) {
    map.set(volunteerId, {
      volunteerId,
      name: profile?.name || fallbackName,
      circle: profile?.circle || "Independent",
      zone: profile?.zone || "rajwada",
      transport: profile?.transport || "two_wheeler",
      pledgeAcceptedAt: profile?.pledgeAcceptedAt || null,
      sevaScore: 0,
      verifiedReports: 0,
      unverifiedReports: 0,
      confirmations: 0,
      partialDeliveries: 0,
      servedCount: 0,
      itemsDelivered: 0,
      expiredClaims: 0,
      activeClaims: 0,
    });
  } else if (profile) {
    const existing = map.get(volunteerId);
    existing.name = profile.name || existing.name;
    existing.circle = profile.circle || existing.circle;
    existing.zone = profile.zone || existing.zone;
    existing.transport = profile.transport || existing.transport;
    existing.pledgeAcceptedAt = profile.pledgeAcceptedAt || existing.pledgeAcceptedAt;
  }
  return map.get(volunteerId);
}

/**
 * Computes full volunteer scoreboard, trust-weight map, and Indore Circle standings.
 */
export function computeVolunteerScoreboard(volunteers = [], enrichedPins = []) {
  const byId = new Map();

  for (const v of volunteers) {
    ensureEntry(byId, v.volunteerId, v.name, v);
  }

  for (const pin of enrichedPins) {
    const reporterId = pin.reportedBy?.volunteerId;
    const confirmations = Array.isArray(pin.confirmations) ? pin.confirmations : [];

    // 1. Peer-Verified Voice Reports (anti-spam: requires >= 1 confirmation from a different volunteer)
    if (reporterId) {
      const entry = ensureEntry(byId, reporterId, pin.reportedBy?.name);
      const hasPeerConfirmation = confirmations.some(
        (c) => c?.volunteerId && c.volunteerId !== reporterId
      );
      if (hasPeerConfirmation) {
        entry.verifiedReports += 1;
        entry.sevaScore += SCORING_RULES.verifiedReport;
      } else {
        entry.unverifiedReports += 1;
      }
    }

    // 2. Field Confirmations (deduplicated per pin, excludes self-confirmation)
    const seenConfirmers = new Set();
    for (const c of confirmations) {
      const cid = c?.volunteerId;
      if (!cid || cid === reporterId || seenConfirmers.has(cid)) continue;
      seenConfirmers.add(cid);
      const entry = ensureEntry(byId, cid, c.name);
      entry.confirmations += 1;
      entry.sevaScore += SCORING_RULES.confirmation;
    }

    // 3. Partial / Logged Deliveries
    for (const d of pin.deliveries || []) {
      const did = d?.volunteerId;
      if (!did) continue;
      const entry = ensureEntry(byId, did, d.name);
      const items = (Number(d.blankets) || 0) + (Number(d.food) || 0) + (Number(d.warmClothes) || 0);
      entry.partialDeliveries += 1;
      entry.itemsDelivered += items;
      const itemBonus = Math.min(SCORING_RULES.maxItemBonusPerDelivery, items * SCORING_RULES.perItemBonus);
      entry.sevaScore += SCORING_RULES.partialDeliveryBase + itemBonus;
    }

    // 4. Served Completions
    if ((pin.effectiveStatus === "served" || pin.status === "served") && pin.servedBy?.volunteerId) {
      const entry = ensureEntry(byId, pin.servedBy.volunteerId, pin.servedBy.name);
      entry.servedCount += 1;
      entry.sevaScore += SCORING_RULES.servedCompletion;
    }

    // 5. Claim Reliability (penalizes expired ghost claims)
    if (pin.claimExpired && pin.claim?.volunteerId) {
      const entry = ensureEntry(byId, pin.claim.volunteerId, pin.claim.name);
      entry.expiredClaims += 1;
      entry.sevaScore = Math.max(0, entry.sevaScore + SCORING_RULES.expiredClaimPenalty);
    } else if (pin.activeClaim?.volunteerId) {
      const entry = ensureEntry(byId, pin.activeClaim.volunteerId, pin.activeClaim.name);
      entry.activeClaims += 1;
    }
  }

  const volunteerList = [...byId.values()]
    .map((entry) => {
      const completedActions = entry.servedCount + entry.partialDeliveries;
      const denom = completedActions + entry.expiredClaims;
      const reliabilityPct = denom === 0 ? 100 : Math.round((completedActions / denom) * 100);
      const tier = getTrustTier(entry.sevaScore, reliabilityPct);
      const badges = evaluateBadges(entry, entry);

      return {
        ...entry,
        reliabilityPct,
        tier,
        badges,
        earnedBadgeCount: badges.filter((b) => b.earned).length,
      };
    })
    .sort((a, b) => {
      if (b.sevaScore !== a.sevaScore) return b.sevaScore - a.sevaScore;
      return b.reliabilityPct - a.reliabilityPct;
    })
    .map((v, idx) => ({ ...v, rank: idx + 1 }));

  // Aggregate Indore Circle Standings
  const circleMap = new Map();
  for (const v of volunteerList) {
    const circleName = v.circle || "Independent";
    if (!circleMap.has(circleName)) {
      circleMap.set(circleName, {
        circle: circleName,
        sevaScore: 0,
        memberCount: 0,
        itemsDelivered: 0,
        spotsServed: 0,
        confirmations: 0,
        reliabilitySum: 0,
      });
    }
    const c = circleMap.get(circleName);
    c.sevaScore += v.sevaScore;
    c.memberCount += 1;
    c.itemsDelivered += v.itemsDelivered;
    c.spotsServed += v.servedCount;
    c.confirmations += v.confirmations;
    c.reliabilitySum += v.reliabilityPct;
  }

  const circles = [...circleMap.values()]
    .map((c) => ({
      circle: c.circle,
      sevaScore: c.sevaScore,
      memberCount: c.memberCount,
      itemsDelivered: c.itemsDelivered,
      spotsServed: c.spotsServed,
      confirmations: c.confirmations,
      avgReliabilityPct: c.memberCount ? Math.round(c.reliabilitySum / c.memberCount) : 100,
    }))
    .sort((a, b) => b.sevaScore - a.sevaScore)
    .map((c, idx) => ({ ...c, rank: idx + 1 }));

  // Build quick lookup map for trust-weighted confirmations in confidence.mjs
  const trustWeightByVolunteerId = Object.fromEntries(
    volunteerList.map((v) => [v.volunteerId, v.tier.confirmWeight])
  );

  return {
    volunteers: volunteerList,
    circles,
    trustWeightByVolunteerId,
    scoringRules: SCORING_RULES,
  };
}
