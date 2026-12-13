export type UserRole = 'citizen' | 'admin';

export interface DemoAccount {
  id: string;
  name: string;
  role: UserRole;
  ward?: string;
  department?: string;
  badgeLabel: string;
}

export type IssueCategory =
  | 'pothole'
  | 'waste'
  | 'drainage'
  | 'waterlogging'
  | 'streetlight'
  | 'road disruption';

export type IssueStatus =
  | 'Submitted'
  | 'Acknowledged'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected'
  | 'Needs More Information';

export type IssueSeverity = 'Low' | 'Medium' | 'High';

export interface IssueUpdate {
  id: string;
  updatedBy: string;
  oldStatus: IssueStatus | null;
  newStatus: IssueStatus;
  note: string;
  createdAt: string;
}

export interface PriorityBreakdown {
  score: number;
  severityNorm: number;
  nearbyNorm: number;
  confirmationsNorm: number;
  timePendingNorm: number;
  nearbyCount: number;
  formulaText: string;
  isAdvisory: boolean;
}

export interface DuplicateMatch {
  id: string;
  title: string;
  category: IssueCategory;
  status: IssueStatus;
  locationLabel: string;
  distanceMeters: number;
  similarityPercent: number;
  reason: string;
}

export interface CivicIssue {
  id: string;
  userId: string;
  reporterName: string;
  category: IssueCategory;
  department: string;
  title: string;
  description: string;
  severity: IssueSeverity;
  status: IssueStatus;
  lat: number;
  lng: number;
  locationLabel: string;
  confirmations: number;
  photoUrl: string | null;
  createdAt: string;
  updates: IssueUpdate[];
  priorityScore: number;
  priorityBreakdown: PriorityBreakdown;
  possibleDuplicates: DuplicateMatch[];
}

export interface HotspotCluster {
  id: string;
  title: string;
  categories: IssueCategory[];
  reportCount: number;
  openCount: number;
  center: { lat: number; lng: number };
  radiusMeters: number;
  issues: CivicIssue[];
  isAdvisory: boolean;
}

export interface MobilityAlert {
  id: string;
  title: string;
  description: string;
  alertType: string;
  status: string;
  lat: number;
  lng: number;
  corridor: string;
  timeWindow: string;
  isSampleData: boolean;
}

export interface EmergencyResource {
  id: string;
  name: string;
  resourceType: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  lastVerified: string;
  availability: string;
  isSampleData: boolean;
}

export type PageId =
  | 'home'
  | 'report'
  | 'map'
  | 'my-reports'
  | 'admin'
  | 'mobility'
  | 'environment'
  | 'emergency'
  | 'weather-solar';
