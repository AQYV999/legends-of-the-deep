export type ReleaseChannelId =
  | 'internal_development'
  | 'closed_community_playtest'
  | 'public_beta'
  | 'production';

export type IssueSeverity = 'critical' | 'high' | 'medium' | 'low';

export type IssueStatus =
  | 'new'
  | 'under_review'
  | 'confirmed'
  | 'planned'
  | 'in_progress'
  | 'fixed'
  | 'verified'
  | 'declined'
  | 'closed';

export type ReportCategoryId =
  | 'gameplay'
  | 'visuals'
  | 'performance'
  | 'controls'
  | 'quests'
  | 'ships'
  | 'combat'
  | 'saves'
  | 'audio'
  | 'suggestion'
  // Backward-compatible V17 category keys
  | 'ui_ux'
  | 'visuals_audio'
  | 'quest_progression';

export interface LaunchGateCheck {
  id: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J';
  name: string;
  status: 'passed' | 'warning' | 'blocked';
  summary: string;
}

export interface OfficialAnnouncement {
  id: string;
  tag: 'RELEASE' | 'PLAYTEST' | 'SAFETY' | 'COMMUNITY';
  title: string;
  date: string;
  summary: string;
  details: string[];
}

export interface KnownIssuePublicEntry {
  id: string;
  title: string;
  category: string;
  severity: IssueSeverity;
  status: IssueStatus;
  summary: string;
  workaround?: string;
  affectedVersion: string;
  source: 'curated' | 'confirmed_report';
}

export interface PublicChangeExplanation {
  id: string;
  title: string;
  category: string;
  status: IssueStatus;
  explanation: string;
  updatedAt: string;
  affectedVersion: string;
}

export interface CommunityActivityEntry {
  id: string;
  title: string;
  cadence: string;
  mode: 'single_player' | 'shared_ocean_or_solo' | 'guild_coop';
  objective: string;
  howToParticipate: string;
  rewardSummary: string;
  verifiedFeatureRef: string;
}

export interface CommunityRuleItem {
  id: string;
  title: string;
  rule: string;
  enforcementNote: string;
}

export interface SupportGuideItem {
  id: string;
  section: 'controls' | 'gameplay' | 'account' | 'saves' | 'faq';
  question: string;
  answer: string;
}

export interface StructuredIssueRecord {
  issueId: string;
  bugReportId: string;
  title: string;
  category: ReportCategoryId;
  severity: IssueSeverity;
  description: string;
  reproductionSteps: string;
  expectedResult: string;
  actualResult: string;
  affectedVersion: string;
  location: string;
  region: string;
  controlMode: string;
  viewport: string;
  graphicsPreset: string;
  hasScreenshot: boolean;
  createdAt: string;
  updatedAt: string;
  status: IssueStatus;
  resolutionNotes: string;
  publicChangeNote?: string;
  publicVisible: boolean;
}

export interface ReleaseChannelConfigSummary {
  channel: ReleaseChannelId;
  channelLabel: string;
  releaseStageLabel: string;
  description: string;
  inviteGateActive: boolean;
  guestAllowed: boolean;
  registrationOpen: boolean;
  enforcedBy: 'server_env';
  nodeEnv: string;
  persistentSessionSecretConfigured: boolean;
  trustProxyEnabled: boolean;
  storageBackend: 'local_atomic_json';
}

export interface PublicReleaseStatusResponse {
  ok: true;
  version: string;
  milestone: string;
  codename: string;
  buildDate: string;
  channel: ReleaseChannelConfigSummary;
  recommendedStage: 'CLOSED COMMUNITY PLAYTEST' | 'PUBLIC BETA' | 'PRODUCTION';
  gates: LaunchGateCheck[];
  knownIssues: KnownIssuePublicEntry[];
  changeExplanations?: PublicChangeExplanation[];
  serverTime: number;
}

export interface AdminReleasePanelResponse {
  ok: true;
  adminMode: 'env_key' | 'local_operator_claim';
  channel: ReleaseChannelConfigSummary;
  gates: LaunchGateCheck[];
  counts: {
    feedbackCount: number;
    bugReportCount: number;
    openIssuesCount: number;
    confirmedIssuesCount: number;
    fixedIssuesCount: number;
    registeredAccounts: number;
    publicSessions: number;
    connectedOceanPlayers: number;
    connectedSocialPlayers: number;
  };
  issues: StructuredIssueRecord[];
  recentFeedback: Array<{
    id: string;
    receivedAt: string;
    category: ReportCategoryId;
    rating: number | null;
    message: string;
    version: string;
    location: string;
  }>;
  serverTime: number;
}
