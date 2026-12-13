import { apiRequest } from './http.js';
import {
  CATEGORIES,
  DEMO_ACCOUNTS,
  DEPARTMENTS,
  INITIAL_EMERGENCY_RESOURCES,
  INITIAL_ISSUES,
  INITIAL_MOBILITY_ALERTS,
  PILOT_CITY,
  SEVERITIES,
  STATUSES,
} from '../data/seedData.js';

const STORAGE_KEY = 'citysphere_demo_state_v1';

// ---------------------------------------------------------------------------
// Local State Storage Helpers (swappable with Express REST API endpoints)
// Backend contract mapping:
//   fetchIssues()             -> GET /api/issues
//   fetchMyIssues()           -> GET /api/issues/mine
//   fetchIssueById(id)        -> GET /api/issues/:id
//   createIssue(payload)      -> POST /api/issues
//   updateIssueAdmin(id, ...) -> PATCH /api/admin/issues/:id
//   fetchAdminSummary()       -> GET /api/admin/summary
//   fetchMobilityAlerts()     -> GET /api/mobility-alerts
//   fetchEmergencyResources() -> GET /api/emergency-resources
// ---------------------------------------------------------------------------

function loadStore() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.issues)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial seed data if localStorage is unavailable or corrupt
  }
  const initial = {
    issues: structuredClone(INITIAL_ISSUES),
    mobilityAlerts: structuredClone(INITIAL_MOBILITY_ALERTS),
    emergencyResources: structuredClone(INITIAL_EMERGENCY_RESOURCES),
    nextNumericId: 111,
  };
  saveStore(initial);
  return initial;
}

function saveStore(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function resetDemoData() {
  const initial = {
    issues: structuredClone(INITIAL_ISSUES),
    mobilityAlerts: structuredClone(INITIAL_MOBILITY_ALERTS),
    emergencyResources: structuredClone(INITIAL_EMERGENCY_RESOURCES),
    nextNumericId: 111,
  };
  saveStore(initial);
  return initial;
}

// ---------------------------------------------------------------------------
// City Intelligence Layer (Playbook Section 4: Explainable Advisory Baseline)
// ---------------------------------------------------------------------------


const CATEGORY_KEYWORDS = {
  waste: [
    'garbage',
    'waste',
    'bin',
    'trash',
    'dump',
    'litter',
    'plastic waste',
    'rubbish',
    'sanitation',
    'waste collection',
    'garbage collection',
    'dustbin',
    'uncollected waste',
    'bad smell',
    'foul smell',
  ],

  pothole: [
    'pothole',
    'crater',
    'road damage',
    'road surface',
    'uneven road',
    'broken road',
    'road crack',
    'asphalt damage',
    'damaged pavement',
  ],

  drainage: [
    'drain',
    'drainage',
    'sewer',
    'manhole',
    'culvert',
    'gutter',
    'silt',
    'clogged drain',
    'blocked drain',
    'drain blockage',
    'drain overflow',
    'sewer overflow',
  ],

  waterlogging: [
    'waterlogging',
    'waterlogged',
    'flood',
    'flooded',
    'stagnant water',
    'standing water',
    'rainwater accumulation',
    'water accumulation',
    'water submerged',
    'knee-deep water',
  ],

  streetlight: [
    'streetlight',
    'street light',
    'lamp',
    'bulb',
    'unlit',
    'flickering light',
    'broken streetlight',
    'light not working',
    'no street lighting',
    'dark street',
  ],

  'road disruption': [
    'barricade',
    'road digging',
    'trench',
    'blocked lane',
    'road closure',
    'road blockage',
    'encroachment',
    'road diversion',
    'construction debris',
    'traffic obstruction',
  ],
};


/**
 * Advisory keyword-based category suggestion (Playbook §4A).
 * Returns suggestion for human review — never overrides user selection silently.
 */
export function suggestCategory(title = '', description = '') {
  const text = `${title} ${description}`.toLowerCase().trim();
  if (!text || text.length < 3) {
    return null;
  }

  let bestCategory = null;
  let bestMatches = [];

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    const matches = keywords.filter((kw) => text.includes(kw));
    if (matches.length > bestMatches.length) {
      bestCategory = category;
      bestMatches = matches;
    }
  }

  if (!bestCategory) {
    return null;
  }

  return {
    category: bestCategory,
    matchedKeywords: bestMatches.slice(0, 3),
    confidenceLabel: bestMatches.length >= 2 ? 'Strong keyword match' : 'Keyword hint',
    isAdvisory: true,
  };
}

/**
 * Haversine distance in meters between two WGS84 coordinates.
 */
export function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function areCategoriesRelated(catA, catB) {
  if (!catA || !catB) return false;
  if (catA === catB) return true;
  const waterPair = new Set(['drainage', 'waterlogging']);
  if (waterPair.has(catA) && waterPair.has(catB)) return true;
  const roadPair = new Set(['pothole', 'road disruption']);
  if (roadPair.has(catA) && roadPair.has(catB)) return true;
  return false;
}

function computeTextSimilarity(textA = '', textB = '') {
  const tokenize = (s) =>
    new Set(
      s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 3)
    );
  const setA = tokenize(textA);
  const setB = tokenize(textB);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const w of setA) {
    if (setB.has(w)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union > 0 ? intersection / union : 0;
}

/**
 * Advisory Possible Duplicate Detection (Playbook §4B).
 * Searches reports from the last 7 days, compares category + distance + text similarity.
 * Never silently merges or deletes reports.
 */

export function detectPossibleDuplicates(candidate, allIssues) {
  if (
    !candidate ||
    typeof candidate.lat !== 'number' ||
    typeof candidate.lng !== 'number'
  ) {
    return [];
  }

  const sevenDaysMs = 7 * 24 * 3600 * 1000;
  const now = Date.now();

  const candidateText = `${candidate.title || ''} ${candidate.description || ''}`;

  const matches = [];

  for (const existing of allIssues) {
    // Skip the same report
    if (candidate.id && existing.id === candidate.id) continue;

    // Skip rejected reports
    if (existing.status === 'Rejected') continue;

    // Check report age
    const ageMs = now - new Date(existing.createdAt).getTime();

    if (!Number.isFinite(ageMs) || ageMs < 0 || ageMs > sevenDaysMs) {
      continue;
    }

    // Calculate geographical distance
    const distanceMeters = haversineDistanceMeters(
      candidate.lat,
      candidate.lng,
      existing.lat,
      existing.lng
    );

    // Check category relationship
    const categoryMatch = areCategoriesRelated(
      candidate.category,
      existing.category
    );

    // Calculate text similarity
    const textSim = computeTextSimilarity(
      candidateText,
      `${existing.title || ''} ${existing.description || ''}`
    );

    // Determine whether the reports may be duplicates
    const qualifies =
      (distanceMeters <= 350 && categoryMatch) ||
      (distanceMeters <= 600 && categoryMatch && textSim >= 0.15);

    if (qualifies) {
      matches.push({
        id: existing.id,
        title: existing.title,
        category: existing.category,
        status: existing.status,
        locationLabel: existing.locationLabel,
        distanceMeters,

        similarityPercent: Math.min(
          98,
          Math.round(
            (categoryMatch ? 45 : 20) +
            Math.max(0, 1 - distanceMeters / 500) * 40 +
            textSim * 30
          )
        ),

        reason: categoryMatch
          ? `Related ${existing.category} report ${Math.round(distanceMeters)}m away`
          : `Nearby open report ${Math.round(distanceMeters)}m away`,
      });
    }
  }

  // Show nearest possible duplicates first
  return matches.sort(
    (a, b) => a.distanceMeters - b.distanceMeters
  );
}


/**
 * Advisory Priority Score (Playbook §4C):
 * Priority = 0.40 * Severity + 0.30 * Nearby Reports + 0.20 * Confirmations + 0.10 * Time Pending
 * Each factor normalized to 0-100.
 */
export function calculatePriorityBreakdown(issue, allIssues) {
  const severityMap = { High: 100, Medium: 60, Low: 25 };
  const severityNorm = severityMap[issue.severity] ?? 50;

  let nearbyCount = 0;
  for (const other of allIssues) {
    if (other.id === issue.id || other.status === 'Resolved' || other.status === 'Rejected') continue;
    const dist = haversineDistanceMeters(issue.lat, issue.lng, other.lat, other.lng);
    if (dist <= 450 && areCategoriesRelated(issue.category, other.category)) {
      nearbyCount += 1;
    }
  }
  const nearbyNorm = Math.min(100, nearbyCount * 35);
  const confirmationsNorm = Math.min(100, (issue.confirmations || 1) * 10);

  let timePendingNorm = 0;
  if (issue.status !== 'Resolved' && issue.status !== 'Rejected') {
    const hoursPending = Math.max(0, (Date.now() - new Date(issue.createdAt).getTime()) / (3600 * 1000));
    timePendingNorm = Math.min(100, Math.round(hoursPending * 1.5));
  }

  const score = Math.round(
    0.4 * severityNorm +
    0.3 * nearbyNorm +
    0.2 * confirmationsNorm +
    0.1 * timePendingNorm
  );

  return {
    score,
    severityNorm,
    nearbyNorm,
    confirmationsNorm,
    timePendingNorm,
    nearbyCount,
    formulaText: '0.40×Severity + 0.30×Nearby + 0.20×Confirmations + 0.10×TimePending',
    isAdvisory: true,
  };
}

/**
 * Hotspot Clustering (Playbook §4D):
 * Groups nearby related reports (<= 450m) into suggested hotspots for human review.
 * @param {any[]} issues
 * @param {string[] | null} [categoriesFilter]
 */
export function detectHotspots(issues, categoriesFilter = null) {
  const candidates = issues.filter((item) => {
    if (item.status === 'Rejected') return false;
    if (categoriesFilter && !categoriesFilter.includes(item.category)) return false;
    return true;
  });

  const visited = new Set();
  const hotspots = [];

  for (const seed of candidates) {
    if (visited.has(seed.id)) continue;

    const cluster = [seed];
    for (const other of candidates) {
      if (other.id === seed.id || visited.has(other.id)) continue;
      const dist = haversineDistanceMeters(seed.lat, seed.lng, other.lat, other.lng);
      if (dist <= 450 && areCategoriesRelated(seed.category, other.category)) {
        cluster.push(other);
      }
    }

    if (cluster.length >= 2) {
      cluster.forEach((c) => visited.add(c.id));
      const avgLat = cluster.reduce((sum, i) => sum + i.lat, 0) / cluster.length;
      const avgLng = cluster.reduce((sum, i) => sum + i.lng, 0) / cluster.length;
      const uniqueCats = [...new Set(cluster.map((i) => i.category))];
      const hasWater = uniqueCats.some((c) => c === 'drainage' || c === 'waterlogging');

      hotspots.push({
        id: `HS-${seed.id}`,
        title: hasWater
          ? `Suggested Drainage & Waterlogging Hotspot — ${seed.locationLabel.split(',')[0]}`
          : `Suggested ${uniqueCats.join(' / ')} Hotspot — ${seed.locationLabel.split(',')[0]}`,
        categories: uniqueCats,
        reportCount: cluster.length,
        openCount: cluster.filter((c) => c.status !== 'Resolved').length,
        center: { lat: Number(avgLat.toFixed(5)), lng: Number(avgLng.toFixed(5)) },
        radiusMeters: 320,
        issues: cluster,
        isAdvisory: true,
      });
    }
  }

  return hotspots.sort((a, b) => b.reportCount - a.reportCount);
}

// ---------------------------------------------------------------------------
// Public API Client Functions (Async Interface Ready for Express Swap)
// ---------------------------------------------------------------------------

function enrichIssue(issue, allIssues) {
  const priority = calculatePriorityBreakdown(issue, allIssues);
  const possibleDuplicates = detectPossibleDuplicates(issue, allIssues);
  return {
    ...issue,
    priorityScore: priority.score,
    priorityBreakdown: priority,
    possibleDuplicates,
  };
}


export async function fetchIssues(filters = {}) {
  // Get reports from PostgreSQL through the backend API
  const data = await apiRequest('/issues');

  // Convert backend data into the format used by the frontend
  const issues = data.issues.map((item) => ({
    ...item,
    id: item.publicId,
  }));

  // Apply CitySphere intelligence
  let list = issues.map((item) => enrichIssue(item, issues));

  // Apply filters
  if (filters.category && filters.category !== 'all') {
    list = list.filter((item) => item.category === filters.category);
  }

  if (filters.categories && Array.isArray(filters.categories)) {
    list = list.filter((item) => filters.categories.includes(item.category));
  }

  if (filters.status && filters.status !== 'all') {
    list = list.filter((item) => item.status === filters.status);
  }

  if (filters.department && filters.department !== 'all') {
    list = list.filter((item) => item.department === filters.department);
  }

  if (filters.search) {
    const q = filters.search.toLowerCase();

    list = list.filter(
      (item) =>
        (item.id || '').toLowerCase().includes(q) ||
        (item.title || '').toLowerCase().includes(q) ||
        (item.locationLabel || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
    );
  }

  return list.sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime()
  );
}


export async function fetchMyIssues(userId = DEMO_ACCOUNTS.citizen.id) {
  const all = await fetchIssues();
  return all.filter((item) => item.userId === userId);
}


export async function fetchIssueById(id) {
  // Fetch the selected report from PostgreSQL
  const data = await apiRequest(
    `/issues/${encodeURIComponent(id)}`
  );

  if (!data.issue) {
    throw new Error(`Report ${id} not found.`);
  }

  // Convert backend report into frontend format
  const found = {
    ...data.issue,
    id: data.issue.publicId || String(data.issue.id),
  };

  // Load all reports for CitySphere intelligence
  const allIssues = await fetchIssues();

  // Add priority and duplicate information
  return enrichIssue(found, allIssues);
}



export async function createIssue(payload, currentUser = DEMO_ACCOUNTS.citizen) {
  const title = (payload.title || '').trim();
  const description = (payload.description || '').trim();
  const category = payload.category;
  const severity = payload.severity || 'Medium';
  const lat = Number(payload.lat);
  const lng = Number(payload.lng);

  // Validation
  if (!category || !CATEGORIES.some((c) => c.id === category)) {
    throw new Error('Please select a valid civic issue category.');
  }

  if (title.length < 5) {
    throw new Error('Title must be at least 5 characters long.');
  }

  if (description.length < 12) {
    throw new Error('Description must be at least 12 characters long.');
  }

  if (!SEVERITIES.includes(severity)) {
    throw new Error('Please choose Low, Medium, or High severity.');
  }

  if (
    Number.isNaN(lat) ||
    Number.isNaN(lng) ||
    lat < -90 || lat > 90 ||
    lng < -180 || lng > 180
  ) {
    throw new Error('Please pick a valid map location.');
  }

  const categoryMeta = CATEGORIES.find((c) => c.id === category);

  // Send the complaint to PostgreSQL through Express
  const data = await apiRequest('/issues', {
    method: 'POST',
    body: JSON.stringify({
      title,
      description,
      category,
      severity,
      department: categoryMeta?.defaultDepartment || 'Roads & Public Works',
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
      locationLabel:
        (payload.locationLabel || '').trim() ||
        `${PILOT_CITY.name} (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      userId: currentUser.id,
      reporterName: currentUser.name,
      photoUrl: payload.photoUrl || null,
    }),
  });

  if (!data.issue) {
    throw new Error('The server did not return the saved issue.');
  }

  // Convert backend response to frontend format
  const savedIssue = {
    ...data.issue,
    id: data.issue.publicId,
  };

  // Preserve City Intelligence features
  const allIssues = await fetchIssues();

  return enrichIssue(
    savedIssue,
    allIssues
  );
}



export async function confirmIssue(id) {
  // Send confirmation to the backend
  const data = await apiRequest(
    `/issues/${encodeURIComponent(id)}/confirm`,
    {
      method: 'POST',
    }
  );

  if (!data.issue) {
    throw new Error(`Could not confirm report ${id}.`);
  }

  // Reload reports from PostgreSQL
  const allIssues = await fetchIssues();

  const updatedIssue = allIssues.find(
    (item) => item.id === id
  );

  if (!updatedIssue) {
    throw new Error('Report confirmed, but could not be reloaded.');
  }

  return updatedIssue;
}

export async function updateIssueAdmin(id, updates, actor) {
  // Only admin accounts can update reports
  if (!actor || actor.role !== 'admin') {
    throw new Error(
      'Unauthorized: Only an Administrator account can update reports.'
    );
  }

  const nextStatus = updates.status;
  const nextDepartment = updates.department;
  const note = (updates.note || '').trim();

  // Validate status
  if (!STATUSES.includes(nextStatus)) {
    throw new Error('Invalid status selected.');
  }

  // Validate department
  if (!DEPARTMENTS.some((d) => d.name === nextDepartment)) {
    throw new Error('Invalid municipal department selected.');
  }

  // Require a reason for rejection or more information
  if (
    (nextStatus === 'Rejected' ||
      nextStatus === 'Needs More Information') &&
    note.length < 5
  ) {
    throw new Error(
      `A brief reason note is required when marking a report as "${nextStatus}".`
    );
  }

  // Update the report in PostgreSQL through the backend
  const data = await apiRequest(`/issues/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      status: nextStatus,
      department: nextDepartment,
      note,
      actorName: actor.name,
    }),
  });

  if (!data.issue) {
    throw new Error('Backend did not return the updated report.');
  }

  // Reload reports and return the updated report
  const refreshedIssues = await fetchIssues();

  const updatedIssue = refreshedIssues.find(
    (item) => item.id === id
  );

  if (!updatedIssue) {
    throw new Error('Report was updated, but could not be reloaded.');
  }

  return updatedIssue;
}


export async function fetchAdminSummary() {
  const all = await fetchIssues();
  return {
    total: all.length,
    pendingReview: all.filter((i) => i.status === 'Submitted' || i.status === 'Needs More Information').length,
    inProgress: all.filter((i) => i.status === 'Acknowledged' || i.status === 'In Progress').length,
    highPriority: all.filter((i) => (i.priorityScore >= 60 || i.severity === 'High') && i.status !== 'Resolved' && i.status !== 'Rejected').length,
    resolved: all.filter((i) => i.status === 'Resolved').length,
  };
}

export async function fetchMobilityAlerts() {
  const store = loadStore();
  return store.mobilityAlerts;
}

export async function fetchEmergencyResources(search = '') {
  const store = loadStore();
  const q = search.trim().toLowerCase();
  if (!q) return store.emergencyResources;
  return store.emergencyResources.filter(
    (r) =>
      r.name.toLowerCase().includes(q) ||
      r.resourceType.toLowerCase().includes(q) ||
      r.address.toLowerCase().includes(q)
  );
}
