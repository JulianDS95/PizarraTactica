import {
  SPORTS_CATALOG,
  SPORTS_ORDER,
  getSportMeta,
  getSportModes,
  getSportFormations,
  buildSportBlueFormation,
  buildSportRedFormation,
  buildSportStarterPlays,
  drawNonRugbyPitchBackground,
  drawSportBall
} from '../../js/sports-engine.js';
import { renderQrToCanvas } from '../../js/qr-encoder.js';
import { createExporters } from './exporters.js';
import { createRugbySquadManager } from './rugby-squad.js';
import { createSquadRosterModule } from './squad-roster-module.js';
import { createAssistantHelper } from './assistant.js';
import {
  createDefaultClubTemplate,
  normalizeClubTemplate,
  loadClubTemplateFromStorage,
  saveClubTemplateToStorage,
  clearClubTemplateStorage,
  renderPlaySheetWithTemplate
} from './club-template.js';
import { getLang } from './i18n.js';

const SPORT_UNIT_LABELS = {
  rugby: { es: 'Células', en: 'Pods' },
  football: { es: 'Bloques', en: 'Units' },
  futsal: { es: 'Bloques', en: 'Units' },
  basketball: { es: 'Sistemas', en: 'Sets' },
  volleyball: { es: 'Rotaciones', en: 'Rotations' },
  hockey: { es: 'Líneas', en: 'Lines' },
  handball: { es: 'Combinaciones', en: 'Patterns' }
};

function getSportUnitLabel(sportId) {
  const entry = SPORT_UNIT_LABELS[sportId] || SPORT_UNIT_LABELS.rugby;
  return getLang() === 'en' ? entry.en : entry.es;
}

export function initApp() {
'use strict';

const DEFAULT_TEAM_COLOR = '#1D4ED8';
const DEFAULT_RIVAL_COLOR = '#DC2626';

function sanitizeHexColor(raw, fallback) {
  const s = String(raw || '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(s)) return s;
  return fallback;
}


// Logical canvas geometry (1000 x 620)
const W = 1000;
const H = 620;

// Line-Out geometry
const TOUCH_X = 95;
const LINE_5M_X = 245;
const LINE_15M_X = 545;
const LINE_25M_X = 845;
const LINE_OF_TOUCH_Y = 250;
const BLUE_BASE_Y = 290;
const RED_BASE_Y = 210;
const LINEOUT_MIN_X = LINE_5M_X + 35;
const LINEOUT_MAX_X = LINE_15M_X - 35;

// Full-Team pitch geometry
const TEAM_LEFT_X = 65;
const TEAM_RIGHT_X = 935;
const TEAM_TRY_Y = 66;
const TEAM_22_Y = 246;
const TEAM_10M_Y = 436;
const TEAM_50M_Y = 564;

const TOKEN_RADIUS = 19;
const TEAM_TOKEN_RADIUS = 17;
const SNAP_THRESHOLD = 10;

const STORAGE_KEY = 'rugby_lineout_playbook_v3';
const STORAGE_INIT_KEY = 'rugby_lineout_playbook_v3_init';
const SPORT_SEED_KEY_PREFIX = 'tactika_sport_seed_v2_';
const SPORT_STORAGE_KEY = 'tactika_active_sport_v1';
const CLUB_STORAGE_KEY = 'rugby_lineout_club_v1';
const CLUB_LOGO_STORAGE_KEY = 'rugby_lineout_club_logo_v1';
const FOLDERS_STORAGE_KEY = 'tactika_playbook_folders_v1';

const LINEOUT_NUMBERS = {
  3: ['1', '4', '3'],
  4: ['1', '4', '5', '3'],
  5: ['1', '4', '5', '6', '3'],
  6: ['1', '4', '5', '6', '7', '3'],
  7: ['1', '4', '5', '6', '7', '8', '3']
};

const CELULA_COLORS = [
  { hex: '#2563EB', name: 'Azul' },
  { hex: '#10B981', name: 'Esmeralda' },
  { hex: '#F59E0B', name: 'Ámbar' },
  { hex: '#06B6D4', name: 'Cian' },
  { hex: '#8B5CF6', name: 'Violeta' },
  { hex: '#F43F5E', name: 'Coral' }
];

// Landing & SaaS View DOM references
const landingView = document.getElementById('landingView');
const appShell = document.getElementById('appShell');
const btnLandingLogin = document.getElementById('btnLandingLogin');
const btnLandingTryDemo = document.getElementById('btnLandingTryDemo');
const btnLandingStartTrial = document.getElementById('btnLandingStartTrial');
const btnHeroStartTrial = document.getElementById('btnHeroStartTrial');
const btnHeroOpenDemo = document.getElementById('btnHeroOpenDemo');
const btnLandingJoinCode = document.getElementById('btnLandingJoinCode');
const btnLandingAssistant = document.getElementById('btnLandingAssistant');
const btnTopbarCreateUsers = document.getElementById('btnTopbarCreateUsers');
const btnTopbarJoinCode = document.getElementById('btnTopbarJoinCode');
const btnOpenAssistant = document.getElementById('btnOpenAssistant');
const btnFloatingAssistant = document.getElementById('btnFloatingAssistant');
const landingSportTabs = document.getElementById('landingSportTabs');
const btnLandingPlayDemo = document.getElementById('btnLandingPlayDemo');
const landingPreviewCanvas = document.getElementById('landingPreviewCanvas');
const landingPreviewCtx = landingPreviewCanvas ? landingPreviewCanvas.getContext('2d') : null;
const landingDemoCaption = document.getElementById('landingDemoCaption');
const landingDemoStepText = document.getElementById('landingDemoStepText');
const landingDemoSteps = document.getElementById('landingDemoSteps');
const btnLandingOpenThisSport = document.getElementById('btnLandingOpenThisSport');
const landingSportsGrid = document.getElementById('landingSportsGrid');
const pricingCurrencyGroup = document.getElementById('pricingCurrencyGroup');
const pricingCadenceGroup = document.getElementById('pricingCadenceGroup');
const priceEssentialAmount = document.getElementById('priceEssentialAmount');
const priceEssentialCadence = document.getElementById('priceEssentialCadence');
const priceProAmount = document.getElementById('priceProAmount');
const priceProCadence = document.getElementById('priceProCadence');
const priceClubAmount = document.getElementById('priceClubAmount');
const priceClubCadence = document.getElementById('priceClubCadence');
const btnTogglePricingCompare = document.getElementById('btnTogglePricingCompare');
const pricingCompareTableWrap = document.getElementById('pricingCompareTableWrap');

// App Workspace DOM references
const btnBackToLanding = document.getElementById('btnBackToLanding');
const appBrandTitle = document.getElementById('appBrandTitle');
const sportSelect = document.getElementById('sportSelect');
const sportLockBadge = document.getElementById('sportLockBadge');
const btnUpgradeClubFromSport = document.getElementById('btnUpgradeClubFromSport');
const btnOpenBilling = document.getElementById('btnOpenBilling');
const btnBillingLabel = document.getElementById('btnBillingLabel');
const canvas = document.getElementById('pitchCanvas');
const ctx = canvas.getContext('2d');
const headerPlayName = document.getElementById('headerPlayName');
const headerModeMeta = document.getElementById('headerModeMeta');
const headerPhaseMeta = document.getElementById('headerPhaseMeta');
const headerRivalMeta = document.getElementById('headerRivalMeta');
const boardModeTabs = document.getElementById('boardModeTabs');
const lineoutToolbar = document.getElementById('lineoutToolbar');
const teamToolbar = document.getElementById('teamToolbar');
const multiSportToolbar = document.getElementById('multiSportToolbar');
const footballSizeGroup = document.getElementById('footballSizeGroup');
const formationSelect = document.getElementById('formationSelect');
const btnApplyFormation = document.getElementById('btnApplyFormation');
const multiSportHint = document.getElementById('multiSportHint');
const lineCountGroup = document.getElementById('lineCountGroup');
const btnDistributeEven = document.getElementById('btnDistributeEven');
const btnResetFormation = document.getElementById('btnResetFormation');
const btnTeamFilterMode = document.getElementById('btnTeamFilterMode');
const btnTeamResetXV = document.getElementById('btnTeamResetXV');
const btnToggleRival = document.getElementById('btnToggleRival');
const boardDrawToolGroup = document.getElementById('boardDrawToolGroup');
const boardDrawColorGroup = document.getElementById('boardDrawColorGroup');
const btnBoardUndoStroke = document.getElementById('btnBoardUndoStroke');
const btnBoardClearStrokes = document.getElementById('btnBoardClearStrokes');
const teamColorInput = document.getElementById('teamColorInput');
const rivalColorInput = document.getElementById('rivalColorInput');
const btnResetTeamColors = document.getElementById('btnResetTeamColors');
const playbackSpeedGroup = document.getElementById('playbackSpeedGroup');
const btnTogglePlaybackLoop = document.getElementById('btnTogglePlaybackLoop');
const liveSpeedGroup = document.getElementById('liveSpeedGroup');
const btnLiveToggleLoop = document.getElementById('btnLiveToggleLoop');
const tokenEditModal = document.getElementById('tokenEditModal');
const tokenEditForm = document.getElementById('tokenEditForm');
const tokenEditNumInput = document.getElementById('tokenEditNumInput');
const tokenEditRoleInput = document.getElementById('tokenEditRoleInput');
const btnCloseTokenEditModal = document.getElementById('btnCloseTokenEditModal');
const btnCancelTokenEdit = document.getElementById('btnCancelTokenEdit');
const carrierButtons = document.getElementById('carrierButtons');
const playAckBar = document.getElementById('playAckBar');
const playAckSummary = document.getElementById('playAckSummary');
const btnMarkPlaySeen = document.getElementById('btnMarkPlaySeen');
const playPhaseGroup = document.getElementById('playPhaseGroup');
const defenseZoneWrap = document.getElementById('defenseZoneWrap');
const defenseZoneGroup = document.getElementById('defenseZoneGroup');
const btnQuickNewPlay = document.getElementById('btnQuickNewPlay');
const playNameInput = document.getElementById('playNameInput');
const playFolderInput = document.getElementById('playFolderInput');
const folderSuggestionsList = document.getElementById('folderSuggestionsList');
const playTagsInput = document.getElementById('playTagsInput');
const playNotesInput = document.getElementById('playNotesInput');
const stepsList = document.getElementById('stepsList');
const stepsCountLabel = document.getElementById('stepsCountLabel');
const stepCounter = document.getElementById('stepCounter');
const btnPrevStep = document.getElementById('btnPrevStep');
const btnNextStep = document.getElementById('btnNextStep');
const btnPlaySequence = document.getElementById('btnPlaySequence');
const btnExportGif = document.getElementById('btnExportGif');
const btnExportVideo = document.getElementById('btnExportVideo');
const btnExportAudio = document.getElementById('btnExportAudio');
const newStepInput = document.getElementById('newStepInput');
const btnAddStep = document.getElementById('btnAddStep');
const btnInsertCarrierStep = document.getElementById('btnInsertCarrierStep');
const tabCelulasBtn = document.getElementById('tabCelulasBtn');
const tabSquadBtn = document.getElementById('tabSquadBtn');
const panelSquad = document.getElementById('panelSquad');
const celulasList = document.getElementById('celulasList');
const btnAddCelula = document.getElementById('btnAddCelula');
const btnShareLink = document.getElementById('btnShareLink');
const btnSavePlay = document.getElementById('btnSavePlay');
const btnSaveAsNew = document.getElementById('btnSaveAsNew');
const btnNewPlay = document.getElementById('btnNewPlay');
const btnExportPng = document.getElementById('btnExportPng');
const btnExportJson = document.getElementById('btnExportJson');
const btnImportJson = document.getElementById('btnImportJson');
const importJsonInput = document.getElementById('importJsonInput');
const importMediaInput = document.getElementById('importMediaInput');
const importCameraInput = document.getElementById('importCameraInput');
const importPlaysModal = document.getElementById('importPlaysModal');
const importPlaysModalCard = importPlaysModal ? importPlaysModal.querySelector('.import-plays-modal-card') : null;
const btnCloseImportPlaysModal = document.getElementById('btnCloseImportPlaysModal');
const btnImportFromMedia = document.getElementById('btnImportFromMedia');
const btnImportFromCamera = document.getElementById('btnImportFromCamera');
const btnImportFromFile = document.getElementById('btnImportFromFile');
const importMediaDropzone = document.getElementById('importMediaDropzone');
const importStageChoose = document.getElementById('importStageChoose');
const importStagePrepare = document.getElementById('importStagePrepare');
const importStageReview = document.getElementById('importStageReview');
const importPrepareFileName = document.getElementById('importPrepareFileName');
const importPrepareSizeInfo = document.getElementById('importPrepareSizeInfo');
const btnImportChangeFile = document.getElementById('btnImportChangeFile');
const importImageEditor = document.getElementById('importImageEditor');
const importPrepareCanvas = document.getElementById('importPrepareCanvas');
const btnImportRotateLeft = document.getElementById('btnImportRotateLeft');
const btnImportRotateRight = document.getElementById('btnImportRotateRight');
const btnImportCropReset = document.getElementById('btnImportCropReset');
const importCropX = document.getElementById('importCropX');
const importCropY = document.getElementById('importCropY');
const importCropXVal = document.getElementById('importCropXVal');
const importCropYVal = document.getElementById('importCropYVal');
const importPdfCard = document.getElementById('importPdfCard');
const btnImportBackToChoose = document.getElementById('btnImportBackToChoose');
const btnImportAnalyze = document.getElementById('btnImportAnalyze');
const importReviewSummary = document.getElementById('importReviewSummary');
const btnImportToggleCompare = document.getElementById('btnImportToggleCompare');
const importReviewWarnings = document.getElementById('importReviewWarnings');
const importPlaysList = document.getElementById('importPlaysList');
const importReviewGrid = document.getElementById('importReviewGrid');
const btnImportMirrorPlay = document.getElementById('btnImportMirrorPlay');
const importReviewCanvas = document.getElementById('importReviewCanvas');
const importReviewStepsBar = document.getElementById('importReviewStepsBar');
const importOriginalPane = document.getElementById('importOriginalPane');
const importOriginalImg = document.getElementById('importOriginalImg');
const importEditName = document.getElementById('importEditName');
const importEditSport = document.getElementById('importEditSport');
const importEditMode = document.getElementById('importEditMode');
const importEditPhase = document.getElementById('importEditPhase');
const importEditDefenseZoneWrap = document.getElementById('importEditDefenseZoneWrap');
const importEditDefenseZone = document.getElementById('importEditDefenseZone');
const btnImportTryAnother = document.getElementById('btnImportTryAnother');
const btnImportCommit = document.getElementById('btnImportCommit');
const importPlaysStatus = document.getElementById('importPlaysStatus');
const clubNameInput = document.getElementById('clubNameInput');
const clubLogoPreview = document.getElementById('clubLogoPreview');
const clubLogoStatus = document.getElementById('clubLogoStatus');
const btnUploadLogo = document.getElementById('btnUploadLogo');
const btnRemoveLogo = document.getElementById('btnRemoveLogo');
const clubLogoInput = document.getElementById('clubLogoInput');
const pdfScopeGroup = document.getElementById('pdfScopeGroup');
const exportPhaseGroup = document.getElementById('exportPhaseGroup');
const btnExportPdf = document.getElementById('btnExportPdf');
const btnExportPlaybookGif = document.getElementById('btnExportPlaybookGif');
const playbookSubtabs = document.getElementById('playbookSubtabs');
const subtabLineoutBtn = document.getElementById('subtabLineoutBtn');
const subtabTeamBtn = document.getElementById('subtabTeamBtn');
const playbookPhaseFilter = document.getElementById('playbookPhaseFilter');
const filterPhaseAllBtn = document.getElementById('filterPhaseAllBtn');
const filterPhaseAttackBtn = document.getElementById('filterPhaseAttackBtn');
const filterPhaseDefenseBtn = document.getElementById('filterPhaseDefenseBtn');
const playbookList = document.getElementById('playbookList');
const playbookMetaCount = document.getElementById('playbookMetaCount');
const playbookSearchInput = document.getElementById('playbookSearchInput');
const btnAddPlaybookFolder = document.getElementById('btnAddPlaybookFolder');
const playbookFoldersBar = document.getElementById('playbookFoldersBar');
const playbookFolderActionsRow = document.getElementById('playbookFolderActionsRow');
const activeFolderLabel = document.getElementById('activeFolderLabel');
const btnRenameActiveFolder = document.getElementById('btnRenameActiveFolder');
const btnDeleteActiveFolder = document.getElementById('btnDeleteActiveFolder');
const playbookTagsBar = document.getElementById('playbookTagsBar');
const trainingSessionCard = document.getElementById('trainingSessionCard');
const sessionSelectedCount = document.getElementById('sessionSelectedCount');
const sessionTitleInput = document.getElementById('sessionTitleInput');
const sessionFocusInput = document.getElementById('sessionFocusInput');
const sessionMinutesInput = document.getElementById('sessionMinutesInput');
const btnExportSessionPdf = document.getElementById('btnExportSessionPdf');
const btnClearSessionSelection = document.getElementById('btnClearSessionSelection');
const unsavedStatusBadge = document.getElementById('unsavedStatusBadge');
const btnTopbarMore = document.getElementById('btnTopbarMore');
const topbarMoreMenu = document.getElementById('topbarMoreMenu');
const btnTopbarExportVideo = document.getElementById('btnTopbarExportVideo');
const btnMirrorPlay = document.getElementById('btnMirrorPlay');
const btnToggleGhostOverlay = document.getElementById('btnToggleGhostOverlay');
const unsavedConfirmModal = document.getElementById('unsavedConfirmModal');
const unsavedConfirmText = document.getElementById('unsavedConfirmText');
const btnCloseUnsavedModal = document.getElementById('btnCloseUnsavedModal');
const btnUnsavedCancel = document.getElementById('btnUnsavedCancel');
const btnUnsavedDiscard = document.getElementById('btnUnsavedDiscard');
const btnUnsavedSaveContinue = document.getElementById('btnUnsavedSaveContinue');
const folderModal = document.getElementById('folderModal');
const folderModalTitle = document.getElementById('folderModalTitle');
const folderModalForm = document.getElementById('folderModalForm');
const folderModalInputWrap = document.getElementById('folderModalInputWrap');
const folderModalInput = document.getElementById('folderModalInput');
const folderModalMessage = document.getElementById('folderModalMessage');
const btnCloseFolderModal = document.getElementById('btnCloseFolderModal');
const btnCancelFolderModal = document.getElementById('btnCancelFolderModal');
const btnSubmitFolderModal = document.getElementById('btnSubmitFolderModal');
const legalModal = document.getElementById('legalModal');
const btnCloseLegalModal = document.getElementById('btnCloseLegalModal');
const legalModalTabs = document.getElementById('legalModalTabs');
const legalTabTerms = document.getElementById('legalTabTerms');
const legalTabPrivacy = document.getElementById('legalTabPrivacy');
const legalTabSupport = document.getElementById('legalTabSupport');
const btnOpenAssistantFromSupport = document.getElementById('btnOpenAssistantFromSupport');
const btnCloseLegalAck = document.getElementById('btnCloseLegalAck');
const tabPlaybookBtn = document.getElementById('tabPlaybookBtn');
const toastEl = document.getElementById('toast');
const btnUndo = document.getElementById('btnUndo');
const btnRedo = document.getElementById('btnRedo');
const btnLiveMode = document.getElementById('btnLiveMode');
const btnCloudSync = document.getElementById('btnCloudSync');
const cloudSyncIcon = document.getElementById('cloudSyncIcon');
const btnCloudSyncLabel = document.getElementById('btnCloudSyncLabel');
const btnShareClubSession = document.getElementById('btnShareClubSession');
const collabSessionBar = document.getElementById('collabSessionBar');
const collabStatusText = document.getElementById('collabStatusText');
const collabPresenceList = document.getElementById('collabPresenceList');
const collabCodePill = document.getElementById('collabCodePill');
const collabCodeText = document.getElementById('collabCodeText');
const btnCopyQuickCode = document.getElementById('btnCopyQuickCode');
const btnToggleCoEdit = document.getElementById('btnToggleCoEdit');
const btnToggleLiveCollab = document.getElementById('btnToggleLiveCollab');
const btnCopyLiveClubLink = document.getElementById('btnCopyLiveClubLink');
const cloudStatusBanner = document.getElementById('cloudStatusBanner');
const cloudBannerTitle = document.getElementById('cloudBannerTitle');
const cloudBannerSub = document.getElementById('cloudBannerSub');
const btnOpenCloudModal = document.getElementById('btnOpenCloudModal');
const btnQuickLiveFromCloudModal = document.getElementById('btnQuickLiveFromCloudModal');
const subUserWelcomeBanner = document.getElementById('subUserWelcomeBanner');
const subUserWelcomeTitle = document.getElementById('subUserWelcomeTitle');
const subUserWelcomeSub = document.getElementById('subUserWelcomeSub');
const btnDismissSubUserWelcome = document.getElementById('btnDismissSubUserWelcome');

// Zero-Login Quick Live Session Modal DOM
const quickLiveModal = document.getElementById('quickLiveModal');
const btnCloseQuickLiveModal = document.getElementById('btnCloseQuickLiveModal');
const quickLiveActiveBox = document.getElementById('quickLiveActiveBox');
const quickLiveRoleTag = document.getElementById('quickLiveRoleTag');
const quickLivePermHint = document.getElementById('quickLivePermHint');
const quickLiveQrCanvas = document.getElementById('quickLiveQrCanvas');
const quickLiveActiveCodeDisplay = document.getElementById('quickLiveActiveCodeDisplay');
const btnCopyQuickLiveCode = document.getElementById('btnCopyQuickLiveCode');
const btnCopyQuickLiveLink = document.getElementById('btnCopyQuickLiveLink');
const quickLiveModalParticipants = document.getElementById('quickLiveModalParticipants');
const btnOpenLiveBoardFromQuick = document.getElementById('btnOpenLiveBoardFromQuick');
const btnLeaveQuickLiveFromModal = document.getElementById('btnLeaveQuickLiveFromModal');
const quickLiveSetupWrap = document.getElementById('quickLiveSetupWrap');
const quickLiveModeTabs = document.getElementById('quickLiveModeTabs');
const quickLiveHostPane = document.getElementById('quickLiveHostPane');
const quickHostNameInput = document.getElementById('quickHostNameInput');
const quickHostPermGroup = document.getElementById('quickHostPermGroup');
const btnStartQuickLive = document.getElementById('btnStartQuickLive');
const quickLiveJoinPane = document.getElementById('quickLiveJoinPane');
const quickJoinCodeInput = document.getElementById('quickJoinCodeInput');
const quickJoinNameInput = document.getElementById('quickJoinNameInput');
const btnJoinQuickLive = document.getElementById('btnJoinQuickLive');
const btnSwitchQuickToCloud = document.getElementById('btnSwitchQuickToCloud');

// Cloud, Auth & Role Sharing Modal DOM
const cloudModal = document.getElementById('cloudModal');
const btnCloseCloudModal = document.getElementById('btnCloseCloudModal');
const cloudSignedOutBox = document.getElementById('cloudSignedOutBox');
const cloudPendingInviteBanner = document.getElementById('cloudPendingInviteBanner');
const authModeTabs = document.getElementById('authModeTabs');
const emailAuthForm = document.getElementById('emailAuthForm');
const authNameRow = document.getElementById('authNameRow');
const authDisplayNameInput = document.getElementById('authDisplayNameInput');
const authEmailInput = document.getElementById('authEmailInput');
const authPasswordRow = document.getElementById('authPasswordRow');
const authPasswordInput = document.getElementById('authPasswordInput');
const btnEmailAuthSubmit = document.getElementById('btnEmailAuthSubmit');
const cloudAuthErrorBox = document.getElementById('cloudAuthErrorBox');
const btnOpenNewTabForAuth = document.getElementById('btnOpenNewTabForAuth');
const cloudSignedInBox = document.getElementById('cloudSignedInBox');
const cloudVerifyEmailBanner = document.getElementById('cloudVerifyEmailBanner');
const btnResendVerifyEmail = document.getElementById('btnResendVerifyEmail');
const btnRefreshVerifyStatus = document.getElementById('btnRefreshVerifyStatus');
const btnGoogleSignIn = document.getElementById('btnGoogleSignIn');
const btnGoogleSignOut = document.getElementById('btnGoogleSignOut');
const btnOpenOnboardingEdit = document.getElementById('btnOpenOnboardingEdit');
const cloudUserName = document.getElementById('cloudUserName');
const cloudUserEmail = document.getElementById('cloudUserEmail');
const cloudBillingBox = document.getElementById('cloudBillingBox');
const cloudPlanTitle = document.getElementById('cloudPlanTitle');
const cloudPlanSub = document.getElementById('cloudPlanSub');
const btnManagePlanModal = document.getElementById('btnManagePlanModal');
const cloudWorkspaceList = document.getElementById('cloudWorkspaceList');
const btnPushLocalToCloud = document.getElementById('btnPushLocalToCloud');
const cloudNoClubShareGuide = document.getElementById('cloudNoClubShareGuide');
const newClubNameInput = document.getElementById('newClubNameInput');
const btnCreateClub = document.getElementById('btnCreateClub');
const joinClubCodeInput = document.getElementById('joinClubCodeInput');
const btnJoinClub = document.getElementById('btnJoinClub');
const cloudActiveClubAdminBox = document.getElementById('cloudActiveClubAdminBox');
const cloudActiveClubTitle = document.getElementById('cloudActiveClubTitle');
const cloudActiveClubRole = document.getElementById('cloudActiveClubRole');
const cloudShareByRoleWrap = document.getElementById('cloudShareByRoleWrap');
const shareRoleSelectorGroup = document.getElementById('shareRoleSelectorGroup');
const shareClubQrCanvas = document.getElementById('shareClubQrCanvas');
const shareActiveRoleHint = document.getElementById('shareActiveRoleHint');
const shareActiveCodeDisplay = document.getElementById('shareActiveCodeDisplay');
const btnCopyUnifiedCode = document.getElementById('btnCopyUnifiedCode');
const btnCopyUnifiedLink = document.getElementById('btnCopyUnifiedLink');
const btnGenerateStaffCode = document.getElementById('btnGenerateStaffCode');
const cloudMembersList = document.getElementById('cloudMembersList');
const cloudModalTabs = document.getElementById('cloudModalTabs');
const cloudTabAccount = document.getElementById('cloudTabAccount');
const cloudTabClub = document.getElementById('cloudTabClub');
const cloudTabShare = document.getElementById('cloudTabShare');
const cloudSportAccessBox = document.getElementById('cloudSportAccessBox');
const cloudSportAccessTitle = document.getElementById('cloudSportAccessTitle');
const cloudSportAccessSub = document.getElementById('cloudSportAccessSub');
const btnUpgradeSportAccess = document.getElementById('btnUpgradeSportAccess');
const cloudAdminPanel = document.getElementById('cloudAdminPanel');
const adminLinkForm = document.getElementById('adminLinkForm');
const adminLinkEmailInput = document.getElementById('adminLinkEmailInput');
const cloudLinkedAdminsList = document.getElementById('cloudLinkedAdminsList');
const cloudSubUsersSection = document.getElementById('cloudSubUsersSection');
const subUsersPrivilegeTag = document.getElementById('subUsersPrivilegeTag');
const subUserClubNotice = document.getElementById('subUserClubNotice');
const btnUpgradeFromSubUsers = document.getElementById('btnUpgradeFromSubUsers');
const subUserCreateForm = document.getElementById('subUserCreateForm');
const subUserNameInput = document.getElementById('subUserNameInput');
const subUserEmailInput = document.getElementById('subUserEmailInput');
const subUserSportSelect = document.getElementById('subUserSportSelect');
const subUserRoleSelect = document.getElementById('subUserRoleSelect');
const subUserPasswordInput = document.getElementById('subUserPasswordInput');
const btnCreateSubUser = document.getElementById('btnCreateSubUser');
const cloudSubUsersList = document.getElementById('cloudSubUsersList');

// Onboarding & Billing Modals DOM
const onboardingModal = document.getElementById('onboardingModal');
const btnCloseOnboardingModal = document.getElementById('btnCloseOnboardingModal');
const onboardingSportLockNote = document.getElementById('onboardingSportLockNote');
const onboardingSportGrid = document.getElementById('onboardingSportGrid');
const onbDisplayNameInput = document.getElementById('onbDisplayNameInput');
const onbCategoryInput = document.getElementById('onbCategoryInput');
const onbClubNameInput = document.getElementById('onbClubNameInput');
const onboardingPlanTitle = document.getElementById('onboardingPlanTitle');
const onboardingPlanDesc = document.getElementById('onboardingPlanDesc');
const btnSaveOnboardingTrial = document.getElementById('btnSaveOnboardingTrial');
const btnSaveOnboardingGoBilling = document.getElementById('btnSaveOnboardingGoBilling');

const billingModal = document.getElementById('billingModal');
const btnCloseBillingModal = document.getElementById('btnCloseBillingModal');
const billingCurrentStatusBox = document.getElementById('billingCurrentStatusBox');
const billingCurrentTitle = document.getElementById('billingCurrentTitle');
const billingCurrentSub = document.getElementById('billingCurrentSub');
const billingAdminBypassBox = document.getElementById('billingAdminBypassBox');
const billingPaidPlansWrap = document.getElementById('billingPaidPlansWrap');
const billingPlanChoiceGroup = document.getElementById('billingPlanChoiceGroup');
const billingProChoiceTitle = document.getElementById('billingProChoiceTitle');
const billingClubChoiceTitle = document.getElementById('billingClubChoiceTitle');
const billingProviderGroup = document.getElementById('billingProviderGroup');
const billingBackendNotice = document.getElementById('billingBackendNotice');
const btnStartSubscriptionCheckout = document.getElementById('btnStartSubscriptionCheckout');
const btnActivateTrialFromBilling = document.getElementById('btnActivateTrialFromBilling');

// Live Overlay & QR DOM
const liveBoardOverlay = document.getElementById('liveBoardOverlay');
const livePitchCanvas = document.getElementById('livePitchCanvas');
const livePitchCtx = livePitchCanvas.getContext('2d');
const liveDrawCanvas = document.getElementById('liveDrawCanvas');
const liveDrawCtx = liveDrawCanvas.getContext('2d');
const livePlayTitle = document.getElementById('livePlayTitle');
const liveStepCaption = document.getElementById('liveStepCaption');
const liveCollabBadge = document.getElementById('liveCollabBadge');
const btnLiveShowQr = document.getElementById('btnLiveShowQr');
const btnLivePrevStep = document.getElementById('btnLivePrevStep');
const btnLivePlaySeq = document.getElementById('btnLivePlaySeq');
const btnLiveNextStep = document.getElementById('btnLiveNextStep');
const btnCloseLiveMode = document.getElementById('btnCloseLiveMode');
const liveToolGroup = document.getElementById('liveToolGroup');
const liveColorGroup = document.getElementById('liveColorGroup');
const btnLiveUndoStroke = document.getElementById('btnLiveUndoStroke');
const btnLiveClearStrokes = document.getElementById('btnLiveClearStrokes');
const liveQrBackdrop = document.getElementById('liveQrBackdrop');
const liveQrCanvas = document.getElementById('liveQrCanvas');
const liveQrSubText = document.getElementById('liveQrSubText');
const liveQrCodeText = document.getElementById('liveQrCodeText');
const btnCopyLiveQrLink = document.getElementById('btnCopyLiveQrLink');
const btnCloseLiveQr = document.getElementById('btnCloseLiveQr');

function loadClubNameFromStorage() {
  try {
    return localStorage.getItem(CLUB_STORAGE_KEY) || '';
  } catch (err) {
    return '';
  }
}

function saveClubNameToStorage(clubName) {
  try {
    localStorage.setItem(CLUB_STORAGE_KEY, String(clubName || ''));
  } catch (err) {
    // ignore storage errors
  }
}

function loadClubLogoFromStorage() {
  try {
    return localStorage.getItem(CLUB_LOGO_STORAGE_KEY) || '';
  } catch (err) {
    return '';
  }
}

function saveClubLogoToStorage(dataUrl) {
  try {
    if (dataUrl) {
      localStorage.setItem(CLUB_LOGO_STORAGE_KEY, String(dataUrl));
    } else {
      localStorage.removeItem(CLUB_LOGO_STORAGE_KEY);
    }
  } catch (err) {
    showToast('El logo supera el espacio disponible en el navegador');
  }
}

function renderClubLogoPreview() {
  if (state.clubLogo) {
    clubLogoPreview.classList.add('has-logo');
    clubLogoPreview.innerHTML = '';
    const img = document.createElement('img');
    img.src = state.clubLogo;
    img.alt = 'Logo del equipo';
    clubLogoPreview.appendChild(img);
    clubLogoStatus.textContent = 'Logo cargado · Se incluye en el PDF';
    btnUploadLogo.textContent = 'Cambiar';
    btnRemoveLogo.classList.remove('is-hidden');
  } else {
    clubLogoPreview.classList.remove('has-logo');
    clubLogoPreview.innerHTML =
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>' +
      '</svg>';
    clubLogoStatus.textContent = 'Sin logo · Se incluye en el PDF';
    btnUploadLogo.textContent = 'Subir';
    btnRemoveLogo.classList.add('is-hidden');
  }
}

function loadImageElement(src) {
  return new Promise(function (resolve) {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = function () {
      resolve(img);
    };
    img.onerror = function () {
      resolve(null);
    };
    img.src = src;
  });
}

function processLogoFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (evt) {
    const rawUrl = String((evt.target && evt.target.result) || '');
    if (!rawUrl) return;
    const img = new Image();
    img.onload = function () {
      const maxSide = 160;
      const ratio = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
      const w = Math.max(1, Math.round((img.width || maxSide) * ratio));
      const h = Math.max(1, Math.round((img.height || maxSide) * ratio));
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const g = off.getContext('2d');
      g.clearRect(0, 0, w, h);
      g.drawImage(img, 0, 0, w, h);
      let dataUrl = off.toDataURL('image/png');
      if (dataUrl.length > 56000) {
        const bg = document.createElement('canvas');
        bg.width = w;
        bg.height = h;
        const bgCtx = bg.getContext('2d');
        bgCtx.fillStyle = '#FFFFFF';
        bgCtx.fillRect(0, 0, w, h);
        bgCtx.drawImage(off, 0, 0);
        dataUrl = bg.toDataURL('image/jpeg', 0.84);
      }
      state.clubLogo = dataUrl;
      saveClubLogoToStorage(dataUrl);
      renderClubLogoPreview();
      scheduleCloudClubSettingsSync();
      showToast('Logo del equipo guardado');
    };
    img.onerror = function () {
      showToast('No se pudo cargar la imagen seleccionada');
    };
    img.src = rawUrl;
  };
  reader.readAsDataURL(file);
}

function loadSportFromStorage() {
  try {
    const raw = localStorage.getItem(SPORT_STORAGE_KEY) || 'rugby';
    return SPORTS_CATALOG[raw] ? raw : 'rugby';
  } catch (err) {
    return 'rugby';
  }
}

function saveSportToStorage(sportId) {
  try {
    const valid = SPORTS_CATALOG[sportId] ? sportId : 'rugby';
    localStorage.setItem(SPORT_STORAGE_KEY, valid);
  } catch (err) {
    // ignore storage errors
  }
}

function getPlaySport(play) {
  const sp = play && play.sport ? String(play.sport) : 'rugby';
  return SPORTS_CATALOG[sp] ? sp : 'rugby';
}

function getDefaultSportMode(sportId) {
  return getSportMeta(sportId).defaultMode || 'full';
}

function getPlayMode(play) {
  const sp = getPlaySport(play);
  const allowed = getSportModes(sp).map(function (m) {
    return m.id;
  });
  if (play && play.mode && allowed.indexOf(play.mode) !== -1) {
    return play.mode;
  }
  return getDefaultSportMode(sp);
}

function getPlayPhase(play) {
  return play && play.phase === 'defense' ? 'defense' : 'attack';
}

function isGoalDefenseSport(sport) {
  return sport === 'football' || sport === 'futsal' || sport === 'hockey';
}

function getPlayDefenseZone(play) {
  return play && play.defenseZone === 'rival' ? 'rival' : 'own';
}

function getFootballDefenseOpts(sport, phase, defenseZone) {
  return {
    defenseZone: isGoalDefenseSport(sport) && phase === 'defense' && defenseZone === 'rival' ? 'rival' : 'own'
  };
}

function getDefaultFootballDefenseBall(mode, defenseZone) {
  if (mode === 'half') {
    return defenseZone === 'rival'
      ? { mode: 'free', playerId: null, x: 500, y: 145 }
      : { mode: 'free', playerId: null, x: 500, y: 215 };
  }
  return defenseZone === 'rival'
    ? { mode: 'free', playerId: null, x: 745, y: 310 }
    : { mode: 'free', playerId: null, x: 430, y: 310 };
}

const ADMIN_BOOTSTRAP_EMAIL = 'juliandossantos95@gmail.com';

// Cloud Sync Runtime State (populated by Firebase module bridge)
let cloudSession = {
  configChecked: false,
  available: false,
  authReady: false,
  authError: '',
  user: null,
  profile: null,
  billing: null,
  isAdmin: false,
  isBootstrapAdmin: false,
  adminRecord: null,
  linkedAdmins: [],
  activeClubId: '',
  activeClub: null,
  activeClubRole: '',
  joinedClubs: [],
  members: [],
  clubSubUsers: [],
  mySubUserAssignment: null,
  cloudPlays: null,
  rugbySquads: null,
  sportSquads: null,
  liveSession: null,
  presenceList: [],
  activePlayAcks: { playId: '', list: [] }
};

let collabState = {
  following: false,
  autoJoinLive: false,
  pendingClubCode: '',
  pendingAutoLive: false,
  lastAppliedRev: -1,
  lastLocalPushedRev: -1
};

let isApplyingRemoteCollab = false;
let clubSettingsSyncTimer = null;
let livePushTimer = null;
let presenceHeartbeatTimer = null;

const QUICK_NAME_STORAGE_KEY = 'tactika_quick_name_v1';
const QUICK_LIVE_TICKET_KEY = 'tactika_quick_live_ticket_v1';
const SUBUSER_WELCOME_DISMISSED_KEY = 'tactika_subuser_welcome_dismissed_v1';
const MAX_CLUB_COACHES = 8;
const TRIAL_CLOUD_PLAY_LIMIT = 5;

function loadQuickDisplayName() {
  try {
    return localStorage.getItem(QUICK_NAME_STORAGE_KEY) || '';
  } catch (err) {
    return '';
  }
}

function saveQuickDisplayName(name) {
  try {
    if (name) {
      localStorage.setItem(QUICK_NAME_STORAGE_KEY, String(name).trim().slice(0, 40));
    }
  } catch (err) {
    // ignore
  }
}

function saveQuickLiveTicket(ticket) {
  try {
    if (!ticket || !ticket.code) return;
    sessionStorage.setItem(QUICK_LIVE_TICKET_KEY, JSON.stringify(ticket));
  } catch (err) {
    // ignore
  }
}

function loadQuickLiveTicket() {
  try {
    const raw = sessionStorage.getItem(QUICK_LIVE_TICKET_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.code ? parsed : null;
  } catch (err) {
    return null;
  }
}

function clearQuickLiveTicket() {
  try {
    sessionStorage.removeItem(QUICK_LIVE_TICKET_KEY);
  } catch (err) {
    // ignore
  }
}

let quickLiveState = {
  active: false,
  code: '',
  participantId: '',
  hostSecret: '',
  isHost: false,
  allowCoEdit: false,
  displayName: loadQuickDisplayName(),
  hostName: '',
  participants: [],
  rev: 0,
  lastAppliedRev: -1,
  lastLocalPushedRev: -1,
  eventSource: null,
  pollTimer: null,
  reconnecting: false,
  modalTab: 'host',
  hostAllowCoEdit: false,
  busy: false
};

function isCloudSyncActive() {
  return Boolean(cloudSession.user && Array.isArray(cloudSession.cloudPlays));
}

function canEditActivePlaybook() {
  if (quickLiveState.active) {
    return Boolean(quickLiveState.isHost || quickLiveState.allowCoEdit);
  }
  if (!isCloudSyncActive()) return true;
  if (!cloudSession.activeClubId) return true;
  if (cloudSession.activeClub && cloudSession.activeClub.ownerId === cloudSession.user.uid) return true;
  return cloudSession.activeClubRole === 'coach';
}

function isLiveCollabParticipating() {
  if (quickLiveState.active) return true;
  return Boolean(
    cloudSession.user &&
      cloudSession.activeClubId &&
      collabState.following &&
      cloudSession.liveSession &&
      cloudSession.liveSession.active
  );
}

function canWriteLiveCollab() {
  if (quickLiveState.active) {
    return Boolean(quickLiveState.isHost || quickLiveState.allowCoEdit);
  }
  if (!isLiveCollabParticipating()) return false;
  if (!canEditActivePlaybook()) return false;
  const ls = cloudSession.liveSession;
  const uid = cloudSession.user && cloudSession.user.uid;
  if (ls.allowCoEdit) return true;
  if (ls.hostUid === uid) return true;
  return Boolean(cloudSession.activeClub && cloudSession.activeClub.ownerId === uid);
}

function serializeBoardForLiveSession() {
  syncActiveStepFromBoard();
  return {
    activePlayId: state.activePlayId || null,
    sport: state.sport || 'rugby',
    formationId: state.formationId || '',
    mode: state.mode || getDefaultSportMode(state.sport),
    phase: state.phase === 'defense' ? 'defense' : 'attack',
    defenseZone: getPlayDefenseZone(state),
    name: String(state.name || '').slice(0, 120),
    notes: String(state.notes || '').slice(0, 2000),
    lineCount: Math.round(Math.min(22, Math.max(1, Number(state.lineCount) || 5))),
    showRival: Boolean(state.showRival),
    onlyCelulas: Boolean(state.onlyCelulas),
    teamColor: sanitizeHexColor(state.teamColor, DEFAULT_TEAM_COLOR),
    rivalColor: sanitizeHexColor(state.rivalColor, DEFAULT_RIVAL_COLOR),
    celulas: state.sport === 'rugby' && state.mode === 'team' ? clone(state.celulas || []).slice(0, 20) : [],
    bluePlayers: clone(state.bluePlayers || []).slice(0, 24),
    redPlayers: clone(state.redPlayers || []).slice(0, 24),
    ball: clone(state.ball || { mode: 'free', playerId: null, x: 300, y: 250 }),
    steps: clone(state.steps || []).slice(0, 40),
    activeStepIndex: Math.max(
      0,
      Math.min(39, Math.min((state.steps ? state.steps.length : 1) - 1, Number(state.activeStepIndex) || 0))
    )
  };
}

function pushLiveSessionNow() {
  if (isApplyingRemoteCollab) return;
  if (quickLiveState.active) {
    if (!canWriteLiveCollab()) return;
    const nextRev = Math.max(quickLiveState.rev, quickLiveState.lastLocalPushedRev, quickLiveState.lastAppliedRev, 0) + 1;
    quickLiveState.lastLocalPushedRev = nextRev;
    quickLiveState.rev = nextRev;
    const payloadPlay = serializeBoardForLiveSession();
    const payloadStrokes = clone(liveState.strokes || []).slice(0, 120);
    fetch('/api/quick-sessions/' + encodeURIComponent(quickLiveState.code) + '/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        participantId: quickLiveState.participantId,
        hostSecret: quickLiveState.hostSecret || undefined,
        rev: nextRev,
        play: payloadPlay,
        strokes: payloadStrokes
      })
    }).catch(function () {
      // fallback handled by stream/poll
    });
    return;
  }
  if (!isLiveCollabParticipating() || !canWriteLiveCollab() || !window.PizarraCloud) return;
  const baseRev = Number(cloudSession.liveSession && cloudSession.liveSession.rev) || 0;
  const nextRev = Math.max(baseRev, collabState.lastLocalPushedRev, collabState.lastAppliedRev, 0) + 1;
  collabState.lastLocalPushedRev = nextRev;
  const payloadPlay = serializeBoardForLiveSession();
  const payloadStrokes = clone(liveState.strokes || []).slice(0, 120);
  window.PizarraCloud
    .pushLiveSessionState(cloudSession.activeClubId, payloadPlay, payloadStrokes, nextRev)
    .catch(function () {
      // handled by bridge
    });
}

function scheduleLiveSessionPush() {
  if (isApplyingRemoteCollab) return;
  if (!isLiveCollabParticipating() || !canWriteLiveCollab()) return;
  if (livePushTimer) clearTimeout(livePushTimer);
  livePushTimer = setTimeout(function () {
    livePushTimer = null;
    pushLiveSessionNow();
  }, 220);
}

function applyRemoteLiveSession(ls) {
  if (!ls || !ls.play) return;
  isApplyingRemoteCollab = true;
  try {
    stopPlayback(true);
    const p = ls.play;
    state.sport = getPlaySport(p);
    saveSportToStorage(state.sport);
    state.formationId = String(p.formationId || '');
    state.mode = getPlayMode(p);
    state.phase = p.phase === 'defense' ? 'defense' : 'attack';
    state.defenseZone = getPlayDefenseZone(p);
    state.playbookTab = state.mode;
    if (state.pdfScope !== 'both') {
      state.pdfScope = state.mode;
    }
    state.activePlayId = p.activePlayId || null;
    state.name = String(p.name || '');
    state.notes = String(p.notes || '');
    state.lineCount = Math.min(22, Math.max(1, Number(p.lineCount) || 5));
    state.showRival = p.showRival !== false;
    state.onlyCelulas = Boolean(p.onlyCelulas);
    state.teamColor = sanitizeHexColor(p.teamColor, DEFAULT_TEAM_COLOR);
    state.rivalColor = sanitizeHexColor(p.rivalColor, DEFAULT_RIVAL_COLOR);
    if (state.sport === 'rugby' && state.mode === 'team') {
      state.celulas = Array.isArray(p.celulas) && p.celulas.length > 0 ? clone(p.celulas) : buildDefaultCelulas();
    } else {
      state.celulas = [];
    }
    state.steps =
      Array.isArray(p.steps) && p.steps.length > 0
        ? clone(p.steps)
        : [createStepSnapshot('Formación inicial')];
    const idx = Math.max(0, Math.min(state.steps.length - 1, Number(p.activeStepIndex) || 0));
    state.activeStepIndex = idx;
    const activeStep = state.steps[idx];
    state.bluePlayers = Array.isArray(p.bluePlayers) && p.bluePlayers.length > 0
      ? clone(p.bluePlayers)
      : clone(activeStep.bluePlayers || []);
    state.redPlayers = Array.isArray(p.redPlayers) && p.redPlayers.length > 0
      ? clone(p.redPlayers)
      : clone(activeStep.redPlayers || []);
    state.ball = p.ball && typeof p.ball === 'object' ? clone(p.ball) : clone(activeStep.ball);
    liveState.strokes = Array.isArray(ls.strokes) ? clone(ls.strokes) : [];

    if (state.sport !== 'rugby' || state.mode !== 'team') {
      const activeDeckTab = document.querySelector('.deck-tab.active');
      if (activeDeckTab && activeDeckTab.dataset.tab === 'celulas') {
        activateDeckTab('play');
      }
    }
    updateUI();
    renderCanvas();
    if (liveBoardOverlay.classList.contains('open')) {
      renderLivePitchAndOverlay();
    }
  } finally {
    isApplyingRemoteCollab = false;
  }
}

function getActivePlaybookPlays() {
  if (isCloudSyncActive()) {
    return clone(cloudSession.cloudPlays);
  }
  return loadPlaybookFromStorage();
}

function scheduleCloudClubSettingsSync() {
  if (!isCloudSyncActive() || !window.PizarraCloud) return;
  if (cloudSession.activeClubId && !canEditActivePlaybook()) return;
  if (clubSettingsSyncTimer) clearTimeout(clubSettingsSyncTimer);
  clubSettingsSyncTimer = setTimeout(function () {
    window.PizarraCloud
      .updateClubSettings(state.clubName || '', state.clubLogo || '', state.sport || 'rugby')
      .catch(function () {
        // handled by bridge
      });
  }, 900);
}

function reorderPlaybookSubsetByIds(mode, movedId, targetId) {
  if (!movedId || !targetId || movedId === targetId) return false;
  if (!canEditActivePlaybook()) {
    showToast('Tenés acceso solo lectura como jugador en este club');
    return false;
  }
  const all = getActivePlaybookPlays();
  const subset = all.filter(function (p) {
    return getPlaySport(p) === state.sport && getPlayMode(p) === mode;
  });
  const fromIdx = subset.findIndex(function (p) {
    return p.id === movedId;
  });
  const toIdx = subset.findIndex(function (p) {
    return p.id === targetId;
  });
  if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) {
    return false;
  }
  const moved = subset.splice(fromIdx, 1)[0];
  subset.splice(toIdx, 0, moved);
  const others = all.filter(function (p) {
    return !(getPlaySport(p) === state.sport && getPlayMode(p) === mode);
  });
  const firstMode = getDefaultSportMode(state.sport);
  const merged = mode === firstMode ? subset.concat(others) : others.concat(subset);
  if (isCloudSyncActive() && window.PizarraCloud) {
    cloudSession.cloudPlays = merged.map(function (item, idx) {
      item.order = idx;
      return item;
    });
    window.PizarraCloud.savePlayOrders(cloudSession.cloudPlays).catch(function () {
      showToast('No se pudo sincronizar el orden en la nube');
    });
  } else {
    savePlaybookToStorage(merged);
  }
  return true;
}

const initialSport = loadSportFromStorage();
const initialMode = getDefaultSportMode(initialSport);

// Application state
let state = {
  sport: initialSport,
  formationId: '',
  clubName: loadClubNameFromStorage(),
  clubLogo: loadClubLogoFromStorage(),
  playbookTab: initialMode,
  playbookPhaseFilter: 'all', // 'all' | 'attack' | 'defense'
  playbookFolderFilter: '__all__', // '__all__' | '__none__' | <folderName>
  playbookTagFilter: '',
  playbookSearch: '',
  pdfScope: initialMode,
  exportPhaseFilter: 'all', // 'all' | 'attack' | 'defense'
  mode: initialMode,
  phase: 'attack', // 'attack' | 'defense'
  defenseZone: 'own', // 'own' | 'rival' (football defense)
  activePlayId: null,
  name: 'LO-01 · Salto 4 + Maul',
  folder: '',
  tags: [],
  notes: '',
  lineCount: 5,
  showRival: true,
  onlyCelulas: false,
  teamColor: DEFAULT_TEAM_COLOR,
  rivalColor: DEFAULT_RIVAL_COLOR,
  celulas: [],
  bluePlayers: [],
  redPlayers: [],
  ball: {
    mode: 'player',
    playerId: '2',
    x: 60,
    y: LINE_OF_TOUCH_Y
  },
  steps: [],
  activeStepIndex: 0
};

let interaction = {
  active: false,
  pointerId: null,
  isTouch: false,
  type: null,
  targetId: null,
  offsetX: 0,
  offsetY: 0,
  snapGuide: null,
  preDragSnap: null
};

let playback = {
  isPlaying: false,
  rafId: null,
  fromIndex: 0,
  toIndex: 0,
  startTime: 0,
  stepDurationMs: 1100,
  speed: 1,
  loop: false,
  renderPlayers: null,
  renderReds: null,
  renderBall: null
};

let boardDrawState = {
  tool: 'move',
  color: '#FACC15',
  activeStroke: null,
  pointerId: null
};

let tokenEditTarget = null;

let historyStack = {
  undo: [],
  redo: [],
  max: 40
};

let pendingDeleteId = null;
let toastTimer = null;
let showGhostPrevStep = false;
let savedPlaySignature = '';
let sessionSelectedIds = new Set();
let pendingUnsavedAction = null;
let folderModalState = { mode: 'create', targetFolder: '' };

function normalizeFolderName(raw) {
  return String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 60);
}

function parseTagsInput(raw) {
  const parts = String(raw || '').split(',');
  const out = [];
  for (let i = 0; i < parts.length && out.length < 10; i++) {
    const clean = parts[i].replace(/\s+/g, ' ').trim().slice(0, 28);
    if (clean && out.indexOf(clean) === -1) {
      out.push(clean);
    }
  }
  return out;
}

function formatTagsInput(tagsArr) {
  if (!Array.isArray(tagsArr)) return '';
  return tagsArr.filter(Boolean).join(', ');
}

function loadCustomFoldersMap() {
  try {
    const raw = localStorage.getItem(FOLDERS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function saveCustomFoldersMap(mapObj) {
  try {
    localStorage.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(mapObj || {}));
  } catch {
    // ignore storage quota errors
  }
}

function getSportCustomFolders(sport) {
  const map = loadCustomFoldersMap();
  const list = Array.isArray(map[sport]) ? map[sport] : [];
  return list.map(normalizeFolderName).filter(Boolean);
}

function setSportCustomFolders(sport, list) {
  const map = loadCustomFoldersMap();
  const unique = [];
  (Array.isArray(list) ? list : []).forEach(function (f) {
    const nf = normalizeFolderName(f);
    if (nf && unique.indexOf(nf) === -1) unique.push(nf);
  });
  map[sport] = unique;
  saveCustomFoldersMap(map);
}

function getAllAvailableFoldersForSport(sport, plays) {
  const set = new Set(getSportCustomFolders(sport));
  (Array.isArray(plays) ? plays : []).forEach(function (p) {
    const nf = normalizeFolderName(p && p.folder);
    if (nf) set.add(nf);
  });
  return Array.from(set).sort(function (a, b) {
    return a.localeCompare(b, 'es');
  });
}

function computePlayDirtySignature() {
  return JSON.stringify({
    sport: state.sport || 'rugby',
    formationId: state.formationId || '',
    mode: state.mode,
    phase: state.phase,
    defenseZone: getPlayDefenseZone(state),
    name: (state.name || '').trim(),
    folder: normalizeFolderName(state.folder),
    tags: Array.isArray(state.tags) ? state.tags : [],
    notes: state.notes || '',
    lineCount: state.lineCount,
    showRival: Boolean(state.showRival),
    onlyCelulas: Boolean(state.onlyCelulas),
    teamColor: state.teamColor,
    rivalColor: state.rivalColor,
    celulas: state.celulas || [],
    bluePlayers: state.bluePlayers || [],
    redPlayers: state.redPlayers || [],
    ball: state.ball || null,
    steps: (state.steps || []).map(function (s) {
      return {
        text: s.text || '',
        bluePlayers: s.bluePlayers || [],
        redPlayers: s.redPlayers || [],
        ball: s.ball || null,
        strokes: s.strokes || []
      };
    })
  });
}

function markPlayClean() {
  savedPlaySignature = computePlayDirtySignature();
  updateUnsavedIndicator();
}

function isPlayDirty() {
  if (!savedPlaySignature) return false;
  return computePlayDirtySignature() !== savedPlaySignature;
}

function updateUnsavedIndicator() {
  if (!unsavedStatusBadge) return;
  const dirty = isPlayDirty();
  unsavedStatusBadge.textContent = dirty ? 'Sin guardar' : 'Guardado';
  unsavedStatusBadge.classList.toggle('is-dirty', dirty);
}

function closeUnsavedModal() {
  pendingUnsavedAction = null;
  if (unsavedConfirmModal) unsavedConfirmModal.classList.remove('open');
}

function confirmIfDirty(actionDescription, onProceed) {
  if (!isPlayDirty()) {
    onProceed();
    return;
  }
  if (!unsavedConfirmModal) {
    onProceed();
    return;
  }
  pendingUnsavedAction = onProceed;
  if (unsavedConfirmText) {
    unsavedConfirmText.textContent =
      'Tenés cambios sin guardar en la jugada actual. ¿Querés guardarlos antes de ' +
      (actionDescription || 'continuar') +
      '?';
  }
  unsavedConfirmModal.classList.add('open');
}

function uid() {
  return 'id_' + Math.random().toString(36).slice(2, 9) + '_' + Date.now().toString(36);
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toastEl.classList.remove('visible');
  }, 2600);
}

function captureHistorySnapshot() {
  syncActiveStepFromBoard();
  return JSON.stringify({
    sport: state.sport,
    formationId: state.formationId || '',
    mode: state.mode,
    phase: state.phase,
    defenseZone: getPlayDefenseZone(state),
    lineCount: state.lineCount,
    showRival: state.showRival,
    onlyCelulas: state.onlyCelulas,
    teamColor: state.teamColor,
    rivalColor: state.rivalColor,
    celulas: state.celulas,
    bluePlayers: state.bluePlayers,
    redPlayers: state.redPlayers,
    ball: state.ball,
    steps: state.steps,
    activeStepIndex: state.activeStepIndex
  });
}

function updateHistoryButtons() {
  if (btnUndo) btnUndo.disabled = historyStack.undo.length === 0;
  if (btnRedo) btnRedo.disabled = historyStack.redo.length === 0;
  updateUnsavedIndicator();
}

function resetHistoryStack() {
  historyStack.undo = [];
  historyStack.redo = [];
  updateHistoryButtons();
}

function pushUndoSnapshot(prevSnap) {
  const snap = prevSnap || captureHistorySnapshot();
  if (historyStack.undo.length > 0 && historyStack.undo[historyStack.undo.length - 1] === snap) {
    return;
  }
  historyStack.undo.push(snap);
  if (historyStack.undo.length > historyStack.max) {
    historyStack.undo.shift();
  }
  historyStack.redo = [];
  updateHistoryButtons();
}

function applyHistorySnapshot(snapStr) {
  try {
    const snap = JSON.parse(snapStr);
    stopPlayback(true);
    state.sport = getPlaySport(snap);
    saveSportToStorage(state.sport);
    state.formationId = String(snap.formationId || '');
    state.mode = getPlayMode(snap);
    state.phase = snap.phase === 'defense' ? 'defense' : 'attack';
    state.defenseZone = getPlayDefenseZone(snap);
    state.playbookTab = state.mode;
    state.lineCount = Math.min(22, Math.max(1, Number(snap.lineCount) || 5));
    state.showRival = snap.showRival !== false;
    state.onlyCelulas = Boolean(snap.onlyCelulas);
    state.teamColor = sanitizeHexColor(snap.teamColor, DEFAULT_TEAM_COLOR);
    state.rivalColor = sanitizeHexColor(snap.rivalColor, DEFAULT_RIVAL_COLOR);
    state.celulas = Array.isArray(snap.celulas) ? snap.celulas : [];
    state.bluePlayers = Array.isArray(snap.bluePlayers) ? snap.bluePlayers : [];
    state.redPlayers = Array.isArray(snap.redPlayers) ? snap.redPlayers : [];
    state.ball = snap.ball || state.ball;
    state.steps = Array.isArray(snap.steps) ? snap.steps : [];
    state.activeStepIndex = Math.max(0, Math.min(state.steps.length - 1, Number(snap.activeStepIndex) || 0));
    updateUI();
    renderCanvas();
  } catch (err) {
    // ignore corrupted snapshot
  }
}

function undoAction() {
  if (historyStack.undo.length === 0) return;
  const current = captureHistorySnapshot();
  const prev = historyStack.undo.pop();
  historyStack.redo.push(current);
  applyHistorySnapshot(prev);
  updateHistoryButtons();
  scheduleLiveSessionPush();
  showToast('Cambio deshecho');
}

function redoAction() {
  if (historyStack.redo.length === 0) return;
  const current = captureHistorySnapshot();
  const next = historyStack.redo.pop();
  historyStack.undo.push(current);
  applyHistorySnapshot(next);
  updateHistoryButtons();
  scheduleLiveSessionPush();
  showToast('Cambio rehecho');
}

// Formation Builders
function buildBlueFormation(count, phase) {
  const isDef = phase === 'defense';
  const nums = LINEOUT_NUMBERS[count] || LINEOUT_NUMBERS[5];
  const stepX = nums.length > 1 ? (LINEOUT_MAX_X - LINEOUT_MIN_X) / (nums.length - 1) : 0;
  const players = [
    isDef
      ? { id: '2', num: '2', role: 'Marca 5m', x: 165, y: BLUE_BASE_Y }
      : { id: '2', num: '2', role: 'Lanzador', x: 60, y: LINE_OF_TOUCH_Y }
  ];

  for (let i = 0; i < nums.length; i++) {
    const x = nums.length > 1 ? Math.round(LINEOUT_MIN_X + i * stepX) : 395;
    players.push({ id: nums[i], num: nums[i], role: 'Hilera', x: x, y: BLUE_BASE_Y });
  }

  if (isDef) {
    players.push({ id: '9', num: '9', role: 'Cola / Medio', x: 590, y: 345 });
    players.push({ id: '10', num: '10', role: 'Canal 10', x: 685, y: 425 });
  } else {
    players.push({ id: '9', num: '9', role: 'Medio', x: 395, y: 395 });
    players.push({ id: '10', num: '10', role: 'Apertura', x: 660, y: 490 });
  }
  return players;
}

function buildRedFormation(count, phase) {
  const isDef = phase === 'defense';
  const nums = LINEOUT_NUMBERS[count] || LINEOUT_NUMBERS[5];
  const stepX = nums.length > 1 ? (LINEOUT_MAX_X - LINEOUT_MIN_X) / (nums.length - 1) : 0;
  const players = [
    isDef
      ? { id: 'r2', num: '2', role: 'Lanzador rival', x: 60, y: LINE_OF_TOUCH_Y }
      : { id: 'r2', num: '2', role: 'Marca 5m', x: 165, y: RED_BASE_Y }
  ];

  for (let i = 0; i < nums.length; i++) {
    const x = nums.length > 1 ? Math.round(LINEOUT_MIN_X + i * stepX) : 395;
    players.push({ id: 'r' + nums[i], num: nums[i], role: 'Rival', x: x, y: RED_BASE_Y });
  }

  players.push({ id: 'r9', num: '9', role: 'Medio rival', x: 395, y: 120 });
  return players;
}

function buildDefaultCelulas() {
  return [
    { id: 'cel_pod1', name: 'Pod Izquierdo', color: '#2563EB', visible: true, playerIds: ['1', '4', '6'] },
    { id: 'cel_pod2', name: 'Pod Centro', color: '#10B981', visible: true, playerIds: ['2', '5', '8'] },
    { id: 'cel_pod3', name: 'Pod Punta', color: '#F59E0B', visible: true, playerIds: ['3', '7'] },
    { id: 'cel_eje', name: 'Eje 9–10', color: '#06B6D4', visible: true, playerIds: ['9', '10'] },
    { id: 'cel_backs', name: 'Célula Backs', color: '#8B5CF6', visible: true, playerIds: ['12', '13', '11', '14', '15'] }
  ];
}

function buildTeamXVFormation(phase) {
  if (phase === 'defense') {
    return [
      { id: '11', num: '11', role: 'Wing Izq', x: 125, y: 345 },
      { id: '1', num: '1', role: 'Pilar', x: 190, y: 340 },
      { id: '4', num: '4', role: '2da Línea', x: 252, y: 340 },
      { id: '6', num: '6', role: 'Ala', x: 314, y: 340 },
      { id: '2', num: '2', role: 'Hooker', x: 376, y: 340 },
      { id: '5', num: '5', role: '2da Línea', x: 438, y: 340 },
      { id: '8', num: '8', role: 'Octavo', x: 500, y: 340 },
      { id: '3', num: '3', role: 'Pilar', x: 562, y: 340 },
      { id: '7', num: '7', role: 'Ala', x: 624, y: 340 },
      { id: '10', num: '10', role: 'Apertura', x: 686, y: 342 },
      { id: '12', num: '12', role: '1er Centro', x: 748, y: 342 },
      { id: '13', num: '13', role: '2do Centro', x: 810, y: 342 },
      { id: '14', num: '14', role: 'Wing Der', x: 875, y: 345 },
      { id: '9', num: '9', role: 'Medio / Sweep', x: 490, y: 395 },
      { id: '15', num: '15', role: 'Fullback', x: 500, y: 505 }
    ];
  }
  return [
    // Pod Izquierdo (between 15m and center-left)
    { id: '1', num: '1', role: 'Pilar', x: 245, y: 365 },
    { id: '4', num: '4', role: '2da Línea', x: 210, y: 395 },
    { id: '6', num: '6', role: 'Ala', x: 280, y: 395 },
    // Pod Centro
    { id: '2', num: '2', role: 'Hooker', x: 475, y: 355 },
    { id: '5', num: '5', role: '2da Línea', x: 440, y: 385 },
    { id: '8', num: '8', role: 'Octavo', x: 510, y: 385 },
    // Pod Punta
    { id: '3', num: '3', role: 'Pilar', x: 755, y: 375 },
    { id: '7', num: '7', role: 'Ala', x: 790, y: 405 },
    // Conducción 9-10
    { id: '9', num: '9', role: 'Medio', x: 380, y: 415 },
    { id: '10', num: '10', role: 'Apertura', x: 545, y: 445 },
    // Backs
    { id: '12', num: '12', role: '1er Centro', x: 635, y: 465 },
    { id: '13', num: '13', role: '2do Centro', x: 715, y: 485 },
    { id: '11', num: '11', role: 'Wing Izq', x: 140, y: 445 },
    { id: '14', num: '14', role: 'Wing Der', x: 865, y: 475 },
    { id: '15', num: '15', role: 'Fullback', x: 560, y: 535 }
  ];
}

function buildTeamRedDefense(phase) {
  if (phase === 'defense') {
    const xs = [165, 235, 305, 385, 455, 525, 600, 675, 750, 825];
    const players = xs.map(function (x, i) {
      return {
        id: 'rd' + (i + 1),
        num: String(i + 1),
        role: 'Ataque rival',
        x: x,
        y: 245 - (i > 4 ? (i - 4) * 14 : 0)
      };
    });
    players.push({ id: 'rd11', num: '15', role: 'Fondo rival', x: 500, y: 140 });
    return players;
  }
  const xs = [135, 200, 265, 330, 395, 460, 525, 590, 655, 720, 785, 850];
  const players = xs.map(function (x, i) {
    return {
      id: 'rd' + (i + 1),
      num: String(i + 1),
      role: 'Defensa',
      x: x,
      y: 270
    };
  });
  players.push({ id: 'rd13', num: '15', role: 'Fondo', x: 500, y: 155 });
  return players;
}

function getPlayerCelula(playerId, celulasList) {
  const list = celulasList || state.celulas;
  for (let i = 0; i < list.length; i++) {
    if (list[i].playerIds.indexOf(playerId) !== -1) {
      return list[i];
    }
  }
  return null;
}

function getVisibleBluePlayers(playerList, playContext) {
  const pctx = playContext || state;
  const list = playerList || pctx.bluePlayers;
  if (getPlaySport(pctx) !== 'rugby' || pctx.mode !== 'team') return list;
  return list.filter(function (p) {
    const cel = getPlayerCelula(p.id, pctx.celulas);
    if (!cel) return !pctx.onlyCelulas;
    return cel.visible !== false;
  });
}

function normalizePlayContext(play) {
  const sport = getPlaySport(play);
  const isRugby = sport === 'rugby';
  const mode = getPlayMode(play);
  const phase = getPlayPhase(play);
  const defaultFormations = getSportFormations(sport, mode);
  const formationId = (play && play.formationId) || (defaultFormations[0] ? defaultFormations[0].id : '');
  const lineCount = isRugby
    ? Math.min(7, Math.max(3, Number(play && play.lineCount) || 5))
    : Math.min(22, Math.max(1, Number(play && play.lineCount) || 11));
  const showRival = !play || play.showRival !== false;
  const onlyCelulas = isRugby ? Boolean(play && play.onlyCelulas) : false;
  const celulas =
    isRugby && mode === 'team'
      ? Array.isArray(play && play.celulas) && play.celulas.length > 0
        ? clone(play.celulas)
        : buildDefaultCelulas()
      : [];

  const defenseZone = getPlayDefenseZone(play);
  const defOpts = getFootballDefenseOpts(sport, phase, defenseZone);
  let defaultRedPlayers;
  let defaultBluePlayers;
  if (isRugby) {
    defaultRedPlayers = mode === 'team' ? buildTeamRedDefense(phase) : buildRedFormation(lineCount, phase);
    defaultBluePlayers = mode === 'team' ? buildTeamXVFormation(phase) : buildBlueFormation(lineCount, phase);
  } else {
    defaultRedPlayers = buildSportRedFormation(sport, mode, phase, formationId, defOpts);
    defaultBluePlayers = buildSportBlueFormation(sport, mode, phase, formationId, defOpts);
  }

  const fallbackRedPlayers =
    play && Array.isArray(play.redPlayers) && play.redPlayers.length > 0
      ? clone(play.redPlayers)
      : defaultRedPlayers;
  const fallbackPlayers =
    play && Array.isArray(play.bluePlayers) && play.bluePlayers.length > 0
      ? clone(play.bluePlayers)
      : defaultBluePlayers;

  let fallbackBall;
  if (play && play.ball && typeof play.ball === 'object') {
    fallbackBall = clone(play.ball);
  } else if (isRugby) {
    fallbackBall =
      mode === 'team'
        ? phase === 'defense'
          ? { mode: 'free', playerId: null, x: 385, y: 245 }
          : { mode: 'player', playerId: '9', x: 380, y: 415 }
        : phase === 'defense'
          ? { mode: 'free', playerId: null, x: 60, y: LINE_OF_TOUCH_Y }
          : { mode: 'player', playerId: '2', x: 60, y: LINE_OF_TOUCH_Y };
  } else {
    const carrier = fallbackPlayers[Math.max(0, Math.min(fallbackPlayers.length - 1, Math.floor(fallbackPlayers.length / 2)))];
    fallbackBall =
      phase === 'defense' || !carrier
        ? { mode: 'free', playerId: null, x: 500, y: 310 }
        : { mode: 'player', playerId: carrier.id, x: carrier.x, y: carrier.y };
  }

  const steps =
    play && Array.isArray(play.steps) && play.steps.length > 0
      ? play.steps.map(function (s, idx) {
          return {
            id: s.id || uid(),
            text: String(s.text || 'Paso ' + (idx + 1)),
            bluePlayers:
              Array.isArray(s.bluePlayers) && s.bluePlayers.length > 0
                ? clone(s.bluePlayers)
                : clone(fallbackPlayers),
            redPlayers:
              Array.isArray(s.redPlayers) && s.redPlayers.length > 0
                ? clone(s.redPlayers)
                : clone(fallbackRedPlayers),
            ball: s.ball && typeof s.ball === 'object' ? clone(s.ball) : clone(fallbackBall),
            strokes: Array.isArray(s.strokes) ? clone(s.strokes).slice(0, 60) : []
          };
        })
      : [
          {
            id: uid(),
            text: 'Formación inicial',
            bluePlayers: fallbackPlayers,
            redPlayers: fallbackRedPlayers,
            ball: fallbackBall,
            strokes: []
          }
        ];

  return {
    sport: sport,
    formationId: formationId,
    name: (play && play.name ? String(play.name) : '').trim() || 'Jugada de ' + getSportMeta(sport).name,
    notes: play && play.notes ? String(play.notes).trim() : '',
    mode: mode,
    phase: phase,
    defenseZone: defenseZone,
    lineCount: lineCount,
    showRival: showRival,
    onlyCelulas: onlyCelulas,
    teamColor: sanitizeHexColor(play && play.teamColor, DEFAULT_TEAM_COLOR),
    rivalColor: sanitizeHexColor(play && play.rivalColor, DEFAULT_RIVAL_COLOR),
    celulas: celulas,
    redPlayers: steps[0].redPlayers,
    steps: steps,
    bluePlayers: steps[0].bluePlayers,
    ball: steps[0].ball
  };
}

function createStepSnapshot(text, sourceStrokes) {
  return {
    id: uid(),
    text: text,
    bluePlayers: clone(state.bluePlayers),
    redPlayers: clone(state.redPlayers),
    ball: clone(state.ball),
    strokes: Array.isArray(sourceStrokes) ? clone(sourceStrokes).slice(0, 60) : []
  };
}

function syncActiveStepFromBoard() {
  const step = state.steps[state.activeStepIndex];
  if (!step) return;
  step.bluePlayers = clone(state.bluePlayers);
  step.redPlayers = clone(state.redPlayers);
  step.ball = clone(state.ball);
  if (!Array.isArray(step.strokes)) step.strokes = [];
}

function selectStep(index, silent) {
  stopPlayback(true);
  if (state.steps.length === 0) return;
  const clampedIdx = Math.max(0, Math.min(state.steps.length - 1, index));
  state.activeStepIndex = clampedIdx;
  const step = state.steps[clampedIdx];
  if (step && Array.isArray(step.bluePlayers) && step.bluePlayers.length > 0) {
    state.bluePlayers = clone(step.bluePlayers);
  }
  if (step && Array.isArray(step.redPlayers) && step.redPlayers.length > 0) {
    state.redPlayers = clone(step.redPlayers);
  }
  if (step && step.ball) {
    state.ball = clone(step.ball);
  }
  if (!silent) {
    updateUI();
    renderCanvas();
    scheduleLiveSessionPush();
  }
}

function applyFormation(count, resetSteps) {
  stopPlayback(true);
  state.lineCount = count;
  state.bluePlayers = buildBlueFormation(count, state.phase);
  state.redPlayers = buildRedFormation(count, state.phase);

  if (state.ball.mode === 'player') {
    const exists = state.bluePlayers.some(function (p) {
      return p.id === state.ball.playerId;
    });
    if (!exists) state.ball.playerId = '2';
  }

  if (resetSteps || state.steps.length === 0) {
    state.steps = [
      createStepSnapshot(
        state.phase === 'defense'
          ? 'Formación defensiva inicial'
          : 'Formación inicial: #2 listo para lanzar'
      )
    ];
    state.activeStepIndex = 0;
  } else {
    state.steps.forEach(function (step, idx) {
      if (idx === state.activeStepIndex) {
        step.bluePlayers = clone(state.bluePlayers);
        step.redPlayers = clone(state.redPlayers);
        step.ball = clone(state.ball);
      } else {
        const fresh = buildBlueFormation(count, state.phase);
        const prevMap = {};
        (step.bluePlayers || []).forEach(function (p) {
          prevMap[p.id] = p;
        });
        fresh.forEach(function (fp) {
          if (prevMap[fp.id]) {
            fp.x = prevMap[fp.id].x;
            fp.y = prevMap[fp.id].y;
          }
        });
        step.bluePlayers = fresh;

        const freshReds = buildRedFormation(count, state.phase);
        const prevRedMap = {};
        (step.redPlayers || []).forEach(function (rp) {
          prevRedMap[rp.id] = rp;
        });
        freshReds.forEach(function (fr) {
          if (prevRedMap[fr.id]) {
            fr.x = prevRedMap[fr.id].x;
            fr.y = prevRedMap[fr.id].y;
          }
        });
        step.redPlayers = freshReds;

        if (step.ball && step.ball.mode === 'player') {
          const hasCarrier = fresh.some(function (p) {
            return p.id === step.ball.playerId;
          });
          if (!hasCarrier) step.ball.playerId = '2';
        }
      }
    });
  }

  updateUI();
  renderCanvas();
}

function distributeLineOutEvenly() {
  stopPlayback(true);
  pushUndoSnapshot();
  const forwards = state.bluePlayers.filter(function (p) {
    return p.id !== '2' && p.id !== '9' && p.id !== '10';
  });
  if (forwards.length === 0) return;

  forwards.sort(function (a, b) {
    return a.x - b.x;
  });

  const stepX = forwards.length > 1 ? (LINEOUT_MAX_X - LINEOUT_MIN_X) / (forwards.length - 1) : 0;
  for (let i = 0; i < forwards.length; i++) {
    forwards[i].x = forwards.length > 1 ? Math.round(LINEOUT_MIN_X + i * stepX) : 395;
    forwards[i].y = BLUE_BASE_Y;
  }

  state.redPlayers = buildRedFormation(state.lineCount, state.phase);
  syncActiveStepFromBoard();
  renderSteps();
  renderCanvas();
  scheduleLiveSessionPush();
  showToast('Jugadores distribuidos parejo entre 5m y 15m');
}

function createBlankPlay(targetMode, targetPhase, targetFormationId) {
  stopPlayback(true);
  const sport = state.sport || 'rugby';
  const allowedModes = getSportModes(sport).map(function (m) {
    return m.id;
  });
  const nextMode =
    targetMode && allowedModes.indexOf(targetMode) !== -1 ? targetMode : getDefaultSportMode(sport);
  const nextPhase = targetPhase === 'defense' ? 'defense' : 'attack';

  state.mode = nextMode;
  state.phase = nextPhase;
  state.defenseZone = 'own';
  state.activePlayId = null;
  state.name = '';
  state.folder = state.playbookFolderFilter && state.playbookFolderFilter !== '__all__' && state.playbookFolderFilter !== '__none__'
    ? state.playbookFolderFilter
    : '';
  state.tags = [];
  state.notes = '';
  state.onlyCelulas = false;
  state.activeStepIndex = 0;

  if (sport === 'rugby') {
    state.formationId = nextMode === 'team' ? 'xv_1331' : 'lo_' + (state.lineCount || 5);
    if (nextMode === 'team') {
      state.celulas = buildDefaultCelulas();
      state.bluePlayers = buildTeamXVFormation(nextPhase);
      state.redPlayers = buildTeamRedDefense(nextPhase);
      state.ball =
        nextPhase === 'defense'
          ? { mode: 'free', playerId: null, x: 385, y: 245 }
          : { mode: 'player', playerId: '9', x: 380, y: 415 };
    } else {
      state.celulas = [];
      state.bluePlayers = buildBlueFormation(state.lineCount, nextPhase);
      state.redPlayers = buildRedFormation(state.lineCount, nextPhase);
      state.ball =
        nextPhase === 'defense'
          ? { mode: 'free', playerId: null, x: 60, y: LINE_OF_TOUCH_Y }
          : { mode: 'player', playerId: '2', x: 60, y: LINE_OF_TOUCH_Y };
    }
  } else {
    const availForms = getSportFormations(sport, nextMode);
    const chosenForm =
      targetFormationId && availForms.some(function (f) { return f.id === targetFormationId; })
        ? targetFormationId
        : availForms[0]
          ? availForms[0].id
          : '';
    state.formationId = chosenForm;
    state.celulas = [];
    state.bluePlayers = buildSportBlueFormation(sport, nextMode, nextPhase, chosenForm, getFootballDefenseOpts(sport, nextPhase, state.defenseZone));
    state.redPlayers = buildSportRedFormation(sport, nextMode, nextPhase, chosenForm, getFootballDefenseOpts(sport, nextPhase, state.defenseZone));
    state.lineCount = Math.max(1, state.bluePlayers.length);
    const carrier =
      state.bluePlayers[Math.max(0, Math.min(state.bluePlayers.length - 1, Math.floor(state.bluePlayers.length / 2)))];
    state.ball =
      isGoalDefenseSport(sport) && nextPhase === 'defense'
        ? getDefaultFootballDefenseBall(nextMode, state.defenseZone)
        : nextPhase === 'defense' || !carrier
          ? { mode: 'free', playerId: null, x: 500, y: 310 }
          : { mode: 'player', playerId: carrier.id, x: carrier.x, y: carrier.y };
  }

  state.steps = [
    createStepSnapshot(
      nextPhase === 'defense' ? 'Formación defensiva inicial' : 'Formación inicial'
    )
  ];

  const activeDeckTab = document.querySelector('.deck-tab.active');
  if ((sport !== 'rugby' || nextMode !== 'team') && activeDeckTab && activeDeckTab.dataset.tab === 'celulas') {
    activateDeckTab('play');
  }

  state.playbookTab = nextMode;
  if (state.pdfScope !== 'both') {
    state.pdfScope = nextMode;
  }

  resetHistoryStack();
  updateUI();
  renderCanvas();
  markPlayClean();
  scheduleLiveSessionPush();
}

function switchBoardMode(newMode, skipReset) {
  if (state.mode === newMode && !skipReset) return;
  if (!skipReset) {
    createBlankPlay(newMode, state.phase);
    return;
  }
  stopPlayback(true);
  state.mode = newMode;

  const activeDeckTab = document.querySelector('.deck-tab.active');
  if ((state.sport !== 'rugby' || newMode !== 'team') && activeDeckTab && activeDeckTab.dataset.tab === 'celulas') {
    activateDeckTab('play');
  }

  state.playbookTab = newMode;
  if (state.pdfScope !== 'both') {
    state.pdfScope = state.playbookTab;
  }

  updateUI();
  renderCanvas();
}

// Starter Playbook
function setPos(list, id, x, y) {
  const item = list.find(function (p) {
    return p.id === id;
  });
  if (item) {
    item.x = x;
    item.y = y;
  }
}

function getStarterPlays() {
  // 1. Line-Out Maul (Ataque)
  const p1s1 = buildBlueFormation(5, 'attack');
  const p1s2 = clone(p1s1);
  setPos(p1s2, '1', 310, 266);
  setPos(p1s2, '4', 338, 255);
  setPos(p1s2, '5', 366, 266);
  setPos(p1s2, '9', 365, 360);

  const p1s3 = clone(p1s2);
  setPos(p1s3, '1', 318, 198);
  setPos(p1s3, '4', 340, 184);
  setPos(p1s3, '5', 362, 198);
  setPos(p1s3, '6', 355, 224);
  setPos(p1s3, '3', 325, 224);
  setPos(p1s3, '9', 340, 254);

  // 2. Line-Out Corta 4 + Salida 9-10 (Ataque)
  const p2s1 = buildBlueFormation(4, 'attack');
  const p2s2 = clone(p2s1);
  setPos(p2s2, '1', 282, 256);
  setPos(p2s2, '4', 320, 272);
  setPos(p2s2, '9', 340, 358);

  const p2s3 = clone(p2s2);
  setPos(p2s3, '9', 375, 345);
  setPos(p2s3, '10', 610, 420);

  const p2s4 = clone(p2s3);
  setPos(p2s4, '10', 665, 315);

  // 3. Line-Out Defensa Presión al 4
  const pd1 = buildBlueFormation(5, 'defense');
  const pd2 = clone(pd1);
  setPos(pd2, '1', 310, 265);
  setPos(pd2, '4', 340, 250);
  setPos(pd2, '5', 370, 265);
  setPos(pd2, '9', 540, 310);

  // 4. Team Play by Células (Ataque)
  const t1s1 = buildTeamXVFormation('attack');
  const t1s2 = clone(t1s1);
  setPos(t1s2, '2', 455, 305);
  setPos(t1s2, '5', 425, 330);
  setPos(t1s2, '8', 485, 330);
  setPos(t1s2, '9', 440, 375);

  const t1s3 = clone(t1s2);
  setPos(t1s3, '10', 555, 365);
  setPos(t1s3, '12', 645, 385);
  setPos(t1s3, '13', 725, 400);
  setPos(t1s3, '14', 860, 350);

  // 5. Team Play Defensa (Subida ordenada)
  const td1 = buildTeamXVFormation('defense');
  const td2 = clone(td1);
  ['11', '1', '4', '6', '2', '5', '8', '3', '7', '10', '12', '13', '14'].forEach(function (id) {
    const p = td2.find(function (item) {
      return item.id === id;
    });
    if (p) p.y -= 52;
  });
  setPos(td2, '9', 475, 335);
  setPos(td2, '15', 500, 445);

  return [
    {
      id: 'starter_maul_5',
      mode: 'lineout',
      phase: 'attack',
      name: 'LO-01 · Salto 4 + Maul',
      notes: 'Lanzamiento tenso al 4 en zona media. #1 y #5 levantan y cierran rápido para empujar el maul.',
      lineCount: 5,
      showRival: true,
      steps: [
        {
          id: uid(),
          text: 'Inicio: #2 listo en el touch con pelota',
          bluePlayers: p1s1,
          ball: { mode: 'player', playerId: '2', x: 60, y: LINE_OF_TOUCH_Y }
        },
        {
          id: uid(),
          text: '#2 lanza al #4 arriba con lift de #1 y #5',
          bluePlayers: p1s2,
          ball: { mode: 'player', playerId: '4', x: 338, y: 255 }
        },
        {
          id: uid(),
          text: 'Cierre de maul y avance; #9 controla la base',
          bluePlayers: p1s3,
          ball: { mode: 'player', playerId: '4', x: 340, y: 184 }
        }
      ],
      updatedAt: new Date().toISOString()
    },
    {
      id: 'starter_corta_4',
      mode: 'lineout',
      phase: 'attack',
      name: 'LO-02 · Corta al 1 + Salida 9-10',
      notes: 'Hilera de 4 compacta. #1 salta adelante, descarga en el aire a #9 y salida rápida hacia #10.',
      lineCount: 4,
      showRival: true,
      steps: [
        {
          id: uid(),
          text: 'Inicio: hilera de 4 formada entre 5m y 15m',
          bluePlayers: p2s1,
          ball: { mode: 'player', playerId: '2', x: 60, y: LINE_OF_TOUCH_Y }
        },
        {
          id: uid(),
          text: '#2 lanza corto al #1 que salta adelante',
          bluePlayers: p2s2,
          ball: { mode: 'player', playerId: '1', x: 282, y: 256 }
        },
        {
          id: uid(),
          text: '#1 descarga limpio hacia #9 que recibe en carrera',
          bluePlayers: p2s3,
          ball: { mode: 'player', playerId: '9', x: 375, y: 345 }
        },
        {
          id: uid(),
          text: '#9 abre pase largo a #10 por fuera de 15m',
          bluePlayers: p2s4,
          ball: { mode: 'player', playerId: '10', x: 665, y: 315 }
        }
      ],
      updatedAt: new Date().toISOString()
    },
    {
      id: 'starter_def_lineout',
      mode: 'lineout',
      phase: 'defense',
      name: 'LO-D1 · Disputa al 4 y cierre de cola',
      notes: 'Defensa en espejo: #4 disputa arriba con lift de #1 y #5; #9 cierra la cola si bajan rápido.',
      lineCount: 5,
      showRival: true,
      steps: [
        {
          id: uid(),
          text: 'Marca defensiva en hilera de 5 y #2 en 5m',
          bluePlayers: pd1,
          ball: { mode: 'free', playerId: null, x: 60, y: LINE_OF_TOUCH_Y }
        },
        {
          id: uid(),
          text: 'Salto de #4 a disputar lanzamiento medio; #9 cierra cola',
          bluePlayers: pd2,
          ball: { mode: 'free', playerId: null, x: 340, y: 230 }
        }
      ],
      updatedAt: new Date().toISOString()
    },
    {
      id: 'starter_team_celulas',
      mode: 'team',
      phase: 'attack',
      name: 'XV-01 · Pod Centro + Ataque Backs',
      notes: 'Pod Centro fija la marca sobre 22m. #9 conecta rápido con #10 y los backs atacan el canal exterior.',
      lineCount: 5,
      showRival: true,
      onlyCelulas: false,
      celulas: buildDefaultCelulas(),
      steps: [
        {
          id: uid(),
          text: 'Inicio: estructura 1-3-3-1 con pelota en #9',
          bluePlayers: t1s1,
          ball: { mode: 'player', playerId: '9', x: 380, y: 415 }
        },
        {
          id: uid(),
          text: 'Pod Centro (2-5-8) ataca canal medio y fija defensa',
          bluePlayers: t1s2,
          ball: { mode: 'player', playerId: '2', x: 455, y: 305 }
        },
        {
          id: uid(),
          text: 'Limpieza rápida de #9 hacia #10 y salida por afuera',
          bluePlayers: t1s3,
          ball: { mode: 'player', playerId: '13', x: 725, y: 400 }
        }
      ],
      updatedAt: new Date().toISOString()
    },
    {
      id: 'starter_team_defense',
      mode: 'team',
      phase: 'defense',
      name: 'XV-D1 · Subida en línea y cobertura #15',
      notes: 'Línea defensiva conectada en bloque; #9 barre detrás del ruck y #15 cubre el fondo.',
      lineCount: 5,
      showRival: true,
      onlyCelulas: false,
      celulas: buildDefaultCelulas(),
      steps: [
        {
          id: uid(),
          text: 'Línea defensiva plantada y conectada antes del pase rival',
          bluePlayers: td1,
          ball: { mode: 'free', playerId: null, x: 385, y: 245 }
        },
        {
          id: uid(),
          text: 'Subida rápida en bloque cortando espacio exterior',
          bluePlayers: td2,
          ball: { mode: 'free', playerId: null, x: 525, y: 235 }
        }
      ],
      updatedAt: new Date().toISOString()
    }
  ];
}

function ensureSportSeeded(sportId) {
  const sp = SPORTS_CATALOG[sportId] ? sportId : 'rugby';
  if (sp === 'rugby') return;
  try {
    const flagKey = SPORT_SEED_KEY_PREFIX + sp;
    if (localStorage.getItem(flagKey)) return;
    const existing = loadPlaybookFromStorage();
    const existingIds = new Set(existing.map(function (p) { return p.id; }));
    const existingPrefixes = new Set(
      existing
        .map(function (p) {
          return String(p.id || '').replace(/_[a-z0-9]{6}$/i, '');
        })
        .filter(Boolean)
    );
    const starters = buildSportStarterPlays(sp) || [];
    let added = false;
    starters.forEach(function (st) {
      st.sport = sp;
      const prefix = String(st.id || '').replace(/_[a-z0-9]{6}$/i, '');
      if (!existingIds.has(st.id) && !existingPrefixes.has(prefix)) {
        existing.push(st);
        existingPrefixes.add(prefix);
        added = true;
      }
    });
    if (added) {
      savePlaybookToStorage(existing);
    }
    localStorage.setItem(flagKey, '1');
  } catch (err) {
    // ignore storage errors
  }
}

function loadPlaybookFromStorage() {
  try {
    if (!localStorage.getItem(STORAGE_INIT_KEY)) {
      const starters = getStarterPlays().map(function (p) {
        p.sport = 'rugby';
        return p;
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(starters));
      localStorage.setItem(STORAGE_INIT_KEY, '1');
      return starters;
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

function savePlaybookToStorage(plays) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plays));
    localStorage.setItem(STORAGE_INIT_KEY, '1');
  } catch (err) {
    showToast('No se pudo guardar en el navegador');
  }
}

// Canvas Sizing
function resizeCanvasForDPR() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const targetW = Math.round(W * dpr);
  const targetH = Math.round(H * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
}

function getBallCoords(players, ball) {
  if (ball.mode === 'player') {
    const p = players.find(function (pl) {
      return pl.id === ball.playerId;
    });
    if (p) return { x: p.x, y: p.y };
  }
  return { x: ball.x, y: ball.y };
}

function getTokenRadiusForContext(pctx) {
  const sp = getPlaySport(pctx);
  if (sp === 'rugby') {
    return pctx.mode === 'team' ? TEAM_TOKEN_RADIUS : TOKEN_RADIUS;
  }
  return getSportMeta(sp).tokenRadius || 18;
}

// Pitch Renderers
function drawPitchScene(targetCtx, options) {
  const pctx = (options && options.playContext) || state;
  const pSport = getPlaySport(pctx);
  const tokRad = getTokenRadiusForContext(pctx);
  const isExport = Boolean(options && options.exportMode);
  const offsetX = (options && options.offsetX) || 0;
  const offsetY = (options && options.offsetY) || 0;
  const scale = (options && options.scale) || 1;
  const activePlayers = (options && options.overridePlayers) ||
    (playback.isPlaying && playback.renderPlayers ? playback.renderPlayers : pctx.bluePlayers);
  const stepIndex =
    options && typeof options.overrideStepIndex === 'number'
      ? options.overrideStepIndex
      : playback.isPlaying
        ? playback.toIndex
        : pctx.activeStepIndex;
  const activeReds =
    (options && options.overrideReds) ||
    (playback.isPlaying && playback.renderReds
      ? playback.renderReds
      : isExport && pctx.steps && pctx.steps[stepIndex] && Array.isArray(pctx.steps[stepIndex].redPlayers)
        ? pctx.steps[stepIndex].redPlayers
        : pctx.redPlayers);
  const activeBall = (options && options.overrideBall) ||
    (playback.isPlaying && playback.renderBall ? playback.renderBall : pctx.ball);
  const stepFrac = options && typeof options.overrideFrac === 'number' ? options.overrideFrac : 1;

  targetCtx.save();
  targetCtx.beginPath();
  targetCtx.rect(offsetX, offsetY, W * scale, H * scale);
  targetCtx.clip();
  targetCtx.translate(offsetX, offsetY);
  targetCtx.scale(scale, scale);

  if (pSport !== 'rugby') {
    drawNonRugbyPitchBackground(
      targetCtx,
      pSport,
      pctx.mode,
      pctx.phase,
      getFootballDefenseOpts(pSport, pctx.phase, pctx.defenseZone)
    );
  } else if (pctx.mode === 'team') {
    drawTeamPitchBackground(targetCtx, pctx.phase);
  } else {
    drawLineOutPitchBackground(targetCtx, pctx.phase);
  }

  // 1. Cumulative Ball Path Arrows across ALL steps up to current step
  if (stepIndex > 0 && pctx.steps.length > 1) {
    for (let s = 1; s <= stepIndex; s++) {
      const prevS = pctx.steps[s - 1];
      const currS = pctx.steps[s];
      if (!prevS || !currS || !prevS.ball || !currS.ball) continue;

      const pStart = getBallCoords(prevS.bluePlayers || [], prevS.ball);
      const isCurrentTransition = s === stepIndex;
      const pEnd = isCurrentTransition
        ? getBallCoords(activePlayers, activeBall)
        : getBallCoords(currS.bluePlayers || [], currS.ball);

      const dist = Math.hypot(pEnd.x - pStart.x, pEnd.y - pStart.y);
      const targetBallObj = isCurrentTransition ? activeBall : currS.ball;
      const carrierChanged =
        prevS.ball.mode !== targetBallObj.mode ||
        prevS.ball.playerId !== targetBallObj.playerId;

      if (dist > 14 || carrierChanged) {
        const trim = isCurrentTransition && stepFrac < 0.85 ? 6 : targetBallObj.mode === 'player' ? tokRad + 6 : 12;
        drawStepArrow(
          targetCtx,
          pStart.x,
          pStart.y,
          pEnd.x,
          pEnd.y,
          isCurrentTransition ? '#38BDF8' : 'rgba(56, 189, 248, 0.52)',
          true,
          trim,
          isCurrentTransition ? 2.8 : 2.2
        );
      }
    }
  }

  // 2. Player movement arrows for the active step transition (Blue & Rival)
  if (stepIndex > 0 && pctx.steps[stepIndex - 1]) {
    const prevStep = pctx.steps[stepIndex - 1];
    const visibleSet = new Set(
      getVisibleBluePlayers(activePlayers, pctx).map(function (p) {
        return p.id;
      })
    );

    (prevStep.bluePlayers || []).forEach(function (prevP) {
      if (!visibleSet.has(prevP.id)) return;
      const currP = activePlayers.find(function (p) {
        return p.id === prevP.id;
      });
      if (!currP) return;
      const dist = Math.hypot(currP.x - prevP.x, currP.y - prevP.y);
      if (dist > 10) {
        if (!isExport) {
          targetCtx.save();
          targetCtx.beginPath();
          targetCtx.arc(prevP.x, prevP.y, tokRad - 3, 0, Math.PI * 2);
          targetCtx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
          targetCtx.lineWidth = 1.5;
          targetCtx.setLineDash([4, 4]);
          targetCtx.stroke();
          targetCtx.restore();
        }
        drawStepArrow(targetCtx, prevP.x, prevP.y, currP.x, currP.y, '#FACC15', false, tokRad + 4, 2.6);
      }
    });

    if (pctx.showRival) {
      const prevReds = Array.isArray(prevStep.redPlayers) && prevStep.redPlayers.length > 0 ? prevStep.redPlayers : pctx.redPlayers || [];
      prevReds.forEach(function (prevR) {
        const currR = (activeReds || []).find(function (r) {
          return r.id === prevR.id;
        });
        if (!currR) return;
        const dist = Math.hypot(currR.x - prevR.x, currR.y - prevR.y);
        if (dist > 10) {
          if (!isExport) {
            targetCtx.save();
            targetCtx.beginPath();
            targetCtx.arc(prevR.x, prevR.y, tokRad - 3, 0, Math.PI * 2);
            targetCtx.strokeStyle = 'rgba(251, 113, 133, 0.35)';
            targetCtx.lineWidth = 1.5;
            targetCtx.setLineDash([4, 4]);
            targetCtx.stroke();
            targetCtx.restore();
          }
          drawStepArrow(targetCtx, prevR.x, prevR.y, currR.x, currR.y, '#FB7185', false, tokRad + 4, 2.4);
        }
      });
    }
  }

  // 3. Snap Guide (interactive only)
  if (!isExport && interaction.snapGuide) {
    const g = interaction.snapGuide;
    targetCtx.save();
    targetCtx.strokeStyle = '#38BDF8';
    targetCtx.lineWidth = 1.75;
    targetCtx.setLineDash([6, 4]);
    targetCtx.beginPath();
    if (g.axis === 'x') {
      targetCtx.moveTo(g.x, g.y1);
      targetCtx.lineTo(g.x, g.y2);
    } else {
      targetCtx.moveTo(g.x1, g.y);
      targetCtx.lineTo(g.x2, g.y);
    }
    targetCtx.stroke();

    targetCtx.setLineDash([]);
    targetCtx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    const tw = targetCtx.measureText(g.label).width;
    const lx = g.axis === 'x' ? Math.min(Math.max(g.x + 14 + tw / 2, 100), W - 100) : Math.min(Math.max((g.x1 + g.x2) / 2, 140), W - 100);
    const ly = g.axis === 'x' ? Math.min(Math.max((g.y1 + g.y2) / 2, 40), H - 40) : Math.max(30, g.y - 26);
    targetCtx.fillStyle = 'rgba(12, 19, 32, 0.88)';
    roundRect(targetCtx, lx - tw / 2 - 8, ly - 10, tw + 16, 20, 5);
    targetCtx.fill();
    targetCtx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
    targetCtx.lineWidth = 1;
    targetCtx.stroke();
    targetCtx.fillStyle = '#BAE6FD';
    targetCtx.textAlign = 'center';
    targetCtx.textBaseline = 'middle';
    targetCtx.fillText(g.label, lx, ly);
    targetCtx.restore();
  }

  // 3b. Per-step saved tactical strokes
  const stepStrokes =
    (options && Array.isArray(options.overrideStrokes))
      ? options.overrideStrokes
      : (pctx.steps && pctx.steps[stepIndex] && Array.isArray(pctx.steps[stepIndex].strokes))
        ? pctx.steps[stepIndex].strokes
        : [];
  const activeStepStroke = !isExport && pctx === state ? boardDrawState.activeStroke : null;
  drawStepStrokes(targetCtx, stepStrokes, activeStepStroke);

  const customTeamColor = sanitizeHexColor(pctx.teamColor, DEFAULT_TEAM_COLOR);
  const customRivalColor = sanitizeHexColor(pctx.rivalColor, DEFAULT_RIVAL_COLOR);

  // 3c. Ghost previous-step reference overlay (interactive only, Step 2+)
  if (
    !isExport &&
    !playback.isPlaying &&
    showGhostPrevStep &&
    pctx === state &&
    stepIndex > 0 &&
    pctx.steps[stepIndex - 1]
  ) {
    const prevGhost = pctx.steps[stepIndex - 1];
    targetCtx.save();
    targetCtx.globalAlpha = 0.24;
    if (pctx.showRival && Array.isArray(prevGhost.redPlayers)) {
      prevGhost.redPlayers.forEach(function (gp) {
        drawPlayerToken(targetCtx, gp, customRivalColor, '#FEE2E2', false, tokRad - 1, null);
      });
    }
    const ghostBlues = getVisibleBluePlayers(prevGhost.bluePlayers || [], pctx);
    ghostBlues.forEach(function (gp) {
      drawPlayerToken(targetCtx, gp, customTeamColor, '#E0F2FE', false, tokRad - 1, null);
    });
    targetCtx.restore();
  }

  // 4. Red Rival Team
  if (pctx.showRival) {
    (activeReds || []).forEach(function (p) {
      drawPlayerToken(targetCtx, p, customRivalColor, '#FEE2E2', false, tokRad, null);
    });
  }

  // 5. Blue Team (or Células in Rugby Team mode)
  const visibleBlue = getVisibleBluePlayers(activePlayers, pctx);
  const showSquadDetails =
    typeof rugbySquadManager !== 'undefined' &&
    rugbySquadManager &&
    rugbySquadManager.isShowOnBoard();
  visibleBlue.forEach(function (p) {
    const hasBall = activeBall.mode === 'player' && activeBall.playerId === p.id;
    let fillColor = customTeamColor;
    let ringColor = '#EFF6FF';
    if (pSport === 'rugby' && pctx.mode === 'team') {
      const cel = getPlayerCelula(p.id, pctx.celulas);
      fillColor = cel ? cel.color : (customTeamColor !== DEFAULT_TEAM_COLOR ? customTeamColor : '#475569');
      ringColor = cel ? '#F8FAFC' : '#CBD5E1';
    }
    const squadInfo = showSquadDetails ? rugbySquadManager.getTokenSquadInfo(p.num, p.id) : null;
    drawPlayerToken(targetCtx, p, fillColor, ringColor, hasBall, tokRad, squadInfo);
  });

  // Touch drag halo for ergonomic visibility under finger
  if (!isExport && interaction.active && interaction.isTouch) {
    const haloRad = tokRad + 12;
    let hx = null;
    let hy = null;
    let haloIsRival = false;
    if (interaction.type === 'player') {
      const draggedP = activePlayers.find(function (p) {
        return p.id === interaction.targetId;
      });
      if (draggedP) {
        hx = draggedP.x;
        hy = draggedP.y;
      }
    } else if (interaction.type === 'redPlayer') {
      const draggedR = (activeReds || []).find(function (p) {
        return p.id === interaction.targetId;
      });
      if (draggedR) {
        hx = draggedR.x;
        hy = draggedR.y;
        haloIsRival = true;
      }
    } else if (interaction.type === 'ball' && activeBall.mode === 'free') {
      hx = activeBall.x;
      hy = activeBall.y;
    }
    if (hx !== null && hy !== null) {
      targetCtx.save();
      targetCtx.beginPath();
      targetCtx.arc(hx, hy, haloRad, 0, Math.PI * 2);
      targetCtx.fillStyle = haloIsRival ? 'rgba(244, 63, 94, 0.22)' : 'rgba(56, 189, 248, 0.18)';
      targetCtx.fill();
      targetCtx.strokeStyle = haloIsRival ? 'rgba(251, 113, 133, 0.8)' : 'rgba(56, 189, 248, 0.72)';
      targetCtx.lineWidth = 2;
      targetCtx.stroke();
      targetCtx.restore();
    }
  }

  // 6. Sport Ball
  if (activeBall.mode === 'free') {
    drawSportBall(targetCtx, pSport, activeBall.x, activeBall.y, 1.1);
  } else {
    const carrier = activePlayers.find(function (p) {
      return p.id === activeBall.playerId;
    });
    if (carrier) {
      const offset = tokRad <= 17 ? 14 : 16;
      drawSportBall(targetCtx, pSport, carrier.x + offset, carrier.y - 14, 0.86);
    }
  }

  targetCtx.restore();
}

function drawLineOutPitchBackground(targetCtx, phase) {
  targetCtx.fillStyle = '#246B38';
  targetCtx.fillRect(0, 0, W, H);

  for (let i = 0; i < 10; i++) {
    if (i % 2 === 1) {
      targetCtx.fillStyle = 'rgba(255, 255, 255, 0.035)';
      targetCtx.fillRect(TOUCH_X + i * 90, 0, 90, H);
    }
  }

  targetCtx.fillStyle = '#1B522B';
  targetCtx.fillRect(0, 0, TOUCH_X, H);

  targetCtx.fillStyle = 'rgba(255, 255, 255, 0.035)';
  targetCtx.fillRect(LINE_5M_X, 0, LINE_15M_X - LINE_5M_X, H);

  targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  targetCtx.lineWidth = 3.5;
  targetCtx.beginPath();
  targetCtx.moveTo(TOUCH_X, 0);
  targetCtx.lineTo(TOUCH_X, H);
  targetCtx.stroke();

  targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  targetCtx.lineWidth = 1.5;
  targetCtx.strokeRect(TOUCH_X, 18, W - TOUCH_X - 18, H - 36);

  targetCtx.save();
  targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  targetCtx.lineWidth = 2;
  targetCtx.setLineDash([10, 8]);
  targetCtx.beginPath();
  targetCtx.moveTo(LINE_5M_X, 18);
  targetCtx.lineTo(LINE_5M_X, H - 18);
  targetCtx.stroke();

  targetCtx.beginPath();
  targetCtx.moveTo(LINE_15M_X, 18);
  targetCtx.lineTo(LINE_15M_X, H - 18);
  targetCtx.stroke();

  targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.26)';
  targetCtx.setLineDash([6, 10]);
  targetCtx.beginPath();
  targetCtx.moveTo(LINE_25M_X, 18);
  targetCtx.lineTo(LINE_25M_X, H - 18);
  targetCtx.stroke();
  targetCtx.restore();

  targetCtx.save();
  targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  targetCtx.lineWidth = 1.5;
  targetCtx.setLineDash([5, 6]);
  targetCtx.beginPath();
  targetCtx.moveTo(TOUCH_X, LINE_OF_TOUCH_Y);
  targetCtx.lineTo(W - 22, LINE_OF_TOUCH_Y);
  targetCtx.stroke();

  targetCtx.strokeStyle = 'rgba(147, 197, 253, 0.24)';
  targetCtx.setLineDash([3, 6]);
  targetCtx.beginPath();
  targetCtx.moveTo(LINE_5M_X, BLUE_BASE_Y);
  targetCtx.lineTo(LINE_15M_X, BLUE_BASE_Y);
  targetCtx.stroke();
  targetCtx.restore();

  targetCtx.save();
  targetCtx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  targetCtx.font = '700 13px "JetBrains Mono", monospace';
  targetCtx.textAlign = 'center';
  targetCtx.textBaseline = 'middle';

  targetCtx.fillText('5m', LINE_5M_X, 34);
  targetCtx.fillText('5m', LINE_5M_X, H - 34);
  targetCtx.fillText('15m', LINE_15M_X, 34);
  targetCtx.fillText('15m', LINE_15M_X, H - 34);

  targetCtx.fillStyle = 'rgba(255, 255, 255, 0.48)';
  targetCtx.font = '600 11px "JetBrains Mono", monospace';
  targetCtx.fillText('25m', LINE_25M_X, 34);
  targetCtx.fillText('ZONA LINE-OUT (5m – 15m)', (LINE_5M_X + LINE_15M_X) / 2, 34);

  targetCtx.save();
  targetCtx.translate(28, H / 2);
  targetCtx.rotate(-Math.PI / 2);
  targetCtx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  targetCtx.font = '700 13px "Barlow Condensed", sans-serif';
  targetCtx.fillText('ZONA DE TOUCH', 0, 0);
  targetCtx.restore();

  drawAttackIndicator(targetCtx, W - 46, 128, phase);
  targetCtx.restore();
}

function drawTeamPitchBackground(targetCtx, phase) {
  targetCtx.fillStyle = '#246B38';
  targetCtx.fillRect(0, 0, W, H);

  // Horizontal turf bands
  for (let i = 0; i < 10; i++) {
    if (i % 2 === 1) {
      targetCtx.fillStyle = 'rgba(255, 255, 255, 0.035)';
      targetCtx.fillRect(0, i * 62, W, 62);
    }
  }

  // Out-of-bounds touch strips
  targetCtx.fillStyle = '#1B522B';
  targetCtx.fillRect(0, 0, TEAM_LEFT_X, H);
  targetCtx.fillRect(TEAM_RIGHT_X, 0, W - TEAM_RIGHT_X, H);

  // In-goal area at top
  targetCtx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  targetCtx.fillRect(TEAM_LEFT_X, 0, TEAM_RIGHT_X - TEAM_LEFT_X, TEAM_TRY_Y);

  // Touchlines & Try line
  targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  targetCtx.lineWidth = 3;
  targetCtx.beginPath();
  targetCtx.moveTo(TEAM_LEFT_X, 0);
  targetCtx.lineTo(TEAM_LEFT_X, H);
  targetCtx.moveTo(TEAM_RIGHT_X, 0);
  targetCtx.lineTo(TEAM_RIGHT_X, H);
  targetCtx.moveTo(TEAM_LEFT_X, TEAM_TRY_Y);
  targetCtx.lineTo(TEAM_RIGHT_X, TEAM_TRY_Y);
  targetCtx.stroke();

  // 22m & 50m solid lines
  targetCtx.lineWidth = 2;
  targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  targetCtx.beginPath();
  targetCtx.moveTo(TEAM_LEFT_X, TEAM_22_Y);
  targetCtx.lineTo(TEAM_RIGHT_X, TEAM_22_Y);
  targetCtx.moveTo(TEAM_LEFT_X, TEAM_50M_Y);
  targetCtx.lineTo(TEAM_RIGHT_X, TEAM_50M_Y);
  targetCtx.stroke();

  // 10m & 5m try-zone dashed lines + 5m/15m vertical channel guides
  targetCtx.save();
  targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  targetCtx.lineWidth = 1.6;
  targetCtx.setLineDash([10, 8]);
  targetCtx.beginPath();
  targetCtx.moveTo(TEAM_LEFT_X, TEAM_10M_Y);
  targetCtx.lineTo(TEAM_RIGHT_X, TEAM_10M_Y);
  targetCtx.moveTo(TEAM_LEFT_X, 110);
  targetCtx.lineTo(TEAM_RIGHT_X, 110);
  targetCtx.stroke();

  // Vertical 5m & 15m dashed lines inside width
  targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  targetCtx.setLineDash([6, 10]);
  const l5 = TEAM_LEFT_X + 62;
  const l15 = TEAM_LEFT_X + 185;
  const r5 = TEAM_RIGHT_X - 62;
  const r15 = TEAM_RIGHT_X - 185;
  [l5, l15, r15, r5].forEach(function (vx) {
    targetCtx.beginPath();
    targetCtx.moveTo(vx, TEAM_TRY_Y);
    targetCtx.lineTo(vx, H - 16);
    targetCtx.stroke();
  });
  targetCtx.restore();

  // Labels
  targetCtx.save();
  targetCtx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  targetCtx.font = '700 12px "JetBrains Mono", monospace';
  targetCtx.textAlign = 'center';
  targetCtx.textBaseline = 'middle';
  targetCtx.fillText('INGOAL / TRY', W / 2, 36);
  targetCtx.fillText('22m', TEAM_LEFT_X - 28, TEAM_22_Y);
  targetCtx.fillText('10m', TEAM_LEFT_X - 28, TEAM_10M_Y);
  targetCtx.fillText('50m', TEAM_LEFT_X - 28, TEAM_50M_Y);
  targetCtx.fillText('22m', TEAM_RIGHT_X + 28, TEAM_22_Y);
  targetCtx.fillText('10m', TEAM_RIGHT_X + 28, TEAM_10M_Y);
  targetCtx.fillText('50m', TEAM_RIGHT_X + 28, TEAM_50M_Y);

  targetCtx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  targetCtx.font = '600 11px "JetBrains Mono", monospace';
  targetCtx.fillText('5m', l5, H - 16);
  targetCtx.fillText('15m', l15, H - 16);
  targetCtx.fillText('15m', r15, H - 16);
  targetCtx.fillText('5m', r5, H - 16);

  drawAttackIndicator(targetCtx, TEAM_RIGHT_X - 36, 165, phase);
  targetCtx.restore();
}

function drawAttackIndicator(c, ax, bottomY, phase) {
  const isDef = phase === 'defense';
  const tint = isDef ? 'rgba(253, 164, 175, 0.78)' : 'rgba(255, 255, 255, 0.62)';
  c.fillStyle = tint;
  c.strokeStyle = tint;
  c.lineWidth = 2;
  c.beginPath();
  if (isDef) {
    c.moveTo(ax, bottomY - 62);
    c.lineTo(ax, bottomY - 6);
    c.stroke();
    c.beginPath();
    c.moveTo(ax, bottomY);
    c.lineTo(ax - 6, bottomY - 12);
    c.lineTo(ax + 6, bottomY - 12);
  } else {
    c.moveTo(ax, bottomY);
    c.lineTo(ax, bottomY - 58);
    c.stroke();
    c.beginPath();
    c.moveTo(ax, bottomY - 64);
    c.lineTo(ax - 6, bottomY - 52);
    c.lineTo(ax + 6, bottomY - 52);
  }
  c.closePath();
  c.fill();
  c.font = '700 11px "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'center';
  c.fillText(isDef ? 'DEFENSA' : 'ATAQUE', ax, bottomY + 14);
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function drawStepArrow(c, x1, y1, x2, y2, color, dashed, trimEnd, width) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 12) return;

  const angle = Math.atan2(dy, dx);
  const endDist = Math.max(8, len - (trimEnd || 0));
  const startTrim = Math.min(12, len * 0.2);
  const sx = x1 + Math.cos(angle) * startTrim;
  const sy = y1 + Math.sin(angle) * startTrim;
  const ex = x1 + Math.cos(angle) * endDist;
  const ey = y1 + Math.sin(angle) * endDist;

  c.save();
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = width || 2.6;
  c.lineCap = 'round';
  if (dashed) {
    c.setLineDash([7, 6]);
  }

  c.beginPath();
  c.moveTo(sx, sy);
  c.lineTo(ex, ey);
  c.stroke();

  const headLen = 11;
  c.setLineDash([]);
  c.beginPath();
  c.moveTo(ex, ey);
  c.lineTo(ex - headLen * Math.cos(angle - Math.PI / 6), ey - headLen * Math.sin(angle - Math.PI / 6));
  c.lineTo(ex - headLen * Math.cos(angle + Math.PI / 6), ey - headLen * Math.sin(angle + Math.PI / 6));
  c.closePath();
  c.fill();
  c.restore();
}

function drawStepStrokes(c, strokesList, activeStroke) {
  const combined = activeStroke ? (strokesList || []).concat([activeStroke]) : (strokesList || []);
  if (!combined || combined.length === 0) return;
  combined.forEach(function (st) {
    if (!st) return;
    c.save();
    c.strokeStyle = st.color || '#FACC15';
    c.fillStyle = st.color || '#FACC15';
    c.lineWidth = 3.6;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.shadowColor = 'rgba(0, 0, 0, 0.4)';
    c.shadowBlur = 3;

    if (st.type === 'arrow' && st.from && st.to) {
      const dx = st.to.x - st.from.x;
      const dy = st.to.y - st.from.y;
      const len = Math.hypot(dx, dy);
      if (len >= 6) {
        const angle = Math.atan2(dy, dx);
        c.beginPath();
        c.moveTo(st.from.x, st.from.y);
        c.lineTo(st.to.x, st.to.y);
        c.stroke();

        const headLen = 13;
        c.beginPath();
        c.moveTo(st.to.x, st.to.y);
        c.lineTo(
          st.to.x - headLen * Math.cos(angle - Math.PI / 6),
          st.to.y - headLen * Math.sin(angle - Math.PI / 6)
        );
        c.lineTo(
          st.to.x - headLen * Math.cos(angle + Math.PI / 6),
          st.to.y - headLen * Math.sin(angle + Math.PI / 6)
        );
        c.closePath();
        c.fill();
      }
    } else if (st.type === 'pen' && Array.isArray(st.points) && st.points.length > 0) {
      c.beginPath();
      c.moveTo(st.points[0].x, st.points[0].y);
      for (let i = 1; i < st.points.length; i++) {
        c.lineTo(st.points[i].x, st.points[i].y);
      }
      if (st.points.length === 1) {
        c.lineTo(st.points[0].x + 0.1, st.points[0].y + 0.1);
      }
      c.stroke();
    }
    c.restore();
  });
}

function drawPlayerToken(c, player, fillColor, strokeColor, hasBall, radius, squadInfo) {
  c.save();

  if (hasBall) {
    c.beginPath();
    c.arc(player.x, player.y, radius + 5, 0, Math.PI * 2);
    c.strokeStyle = 'rgba(251, 191, 36, 0.92)';
    c.lineWidth = 2.5;
    c.stroke();
  }

  c.shadowColor = 'rgba(0, 0, 0, 0.36)';
  c.shadowBlur = 7;
  c.shadowOffsetY = 3;

  c.beginPath();
  c.arc(player.x, player.y, radius, 0, Math.PI * 2);
  c.fillStyle = fillColor;
  c.fill();

  if (squadInfo && squadInfo.photoImg) {
    c.save();
    c.beginPath();
    c.arc(player.x, player.y, Math.max(4, radius - 1.2), 0, Math.PI * 2);
    c.clip();
    c.shadowColor = 'transparent';
    c.drawImage(squadInfo.photoImg, player.x - radius, player.y - radius, radius * 2, radius * 2);
    c.fillStyle = 'rgba(11, 13, 17, 0.72)';
    c.fillRect(player.x - radius, player.y + radius * 0.16, radius * 2, radius);
    c.restore();
  }

  c.shadowColor = 'transparent';
  c.lineWidth = 2.4;
  c.strokeStyle = strokeColor;
  c.stroke();

  c.fillStyle = '#FFFFFF';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (squadInfo && squadInfo.photoImg) {
    c.font = '700 ' + (radius < 18 ? '10.5' : '11.5') + 'px "JetBrains Mono", monospace';
    c.fillText(player.num, player.x, player.y + radius * 0.54);
  } else {
    c.font = '700 ' + (radius < 18 ? '13.5' : '15') + 'px "JetBrains Mono", monospace';
    c.fillText(player.num, player.x, player.y + 0.5);
  }

  const labelText = (squadInfo && squadInfo.name) ? squadInfo.name : '';
  if (labelText) {
    c.font = '600 10px "Plus Jakarta Sans", sans-serif';
    const tw = c.measureText(labelText).width;
    const pillW = Math.min(82, Math.ceil(tw + 10));
    const pillH = 14;
    const px = player.x - pillW / 2;
    const py = player.y + radius + 3;
    roundRect(c, px, py, pillW, pillH, 4);
    c.fillStyle = 'rgba(11, 13, 17, 0.88)';
    c.fill();
    c.fillStyle = '#F8FAFC';
    c.textBaseline = 'middle';
    c.fillText(labelText, player.x, py + pillH / 2 + 0.4, pillW - 6);
  }
  c.restore();
}

function drawRugbyBall(c, x, y, scaleFactor) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.48);
  c.scale(scaleFactor, scaleFactor);

  c.shadowColor = 'rgba(0, 0, 0, 0.42)';
  c.shadowBlur = 5;
  c.shadowOffsetY = 2;

  c.beginPath();
  c.ellipse(0, 0, 12.5, 7.6, 0, 0, Math.PI * 2);
  c.fillStyle = '#FEF3C7';
  c.fill();

  c.shadowColor = 'transparent';
  c.lineWidth = 1.8;
  c.strokeStyle = '#92400E';
  c.stroke();

  c.beginPath();
  c.moveTo(-7.5, 0);
  c.lineTo(7.5, 0);
  for (let lx = -4; lx <= 4; lx += 2.6) {
    c.moveTo(lx, -2.2);
    c.lineTo(lx, 2.2);
  }
  c.strokeStyle = '#B45309';
  c.lineWidth = 1.2;
  c.stroke();

  c.restore();
}

function renderCanvas() {
  resizeCanvasForDPR();
  const dpr = canvas.width / W;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  drawPitchScene(ctx, { exportMode: false });
  if (liveBoardOverlay && liveBoardOverlay.classList.contains('open')) {
    renderLivePitchAndOverlay();
  }
}

// Frame Interpolation Helper (shared by Playback & GIF Export)
function computeInterpolatedState(fromStep, toStep, rawT, fallbackReds) {
  const t = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
  const players = (toStep.bluePlayers || []).map(function (tp) {
    const fp = (fromStep.bluePlayers || []).find(function (p) {
      return p.id === tp.id;
    }) || tp;
    return {
      id: tp.id,
      num: tp.num,
      role: tp.role,
      x: fp.x + (tp.x - fp.x) * t,
      y: fp.y + (tp.y - fp.y) * t
    };
  });

  const toRedsSrc = Array.isArray(toStep.redPlayers) && toStep.redPlayers.length > 0 ? toStep.redPlayers : fallbackReds || [];
  const fromRedsSrc = Array.isArray(fromStep.redPlayers) && fromStep.redPlayers.length > 0 ? fromStep.redPlayers : fallbackReds || [];
  const redPlayers = toRedsSrc.map(function (tr) {
    const fr = fromRedsSrc.find(function (r) {
      return r.id === tr.id;
    }) || tr;
    return {
      id: tr.id,
      num: tr.num,
      role: tr.role,
      x: fr.x + (tr.x - fr.x) * t,
      y: fr.y + (tr.y - fr.y) * t
    };
  });

  const fromBallPos = getBallCoords(fromStep.bluePlayers || [], fromStep.ball || state.ball);
  const toBallPos = getBallCoords(toStep.bluePlayers || [], toStep.ball || state.ball);
  let ball;
  if (rawT >= 0.85 && toStep.ball && toStep.ball.mode === 'player') {
    ball = clone(toStep.ball);
  } else {
    ball = {
      mode: 'free',
      playerId: null,
      x: fromBallPos.x + (toBallPos.x - fromBallPos.x) * t,
      y: fromBallPos.y + (toBallPos.y - fromBallPos.y) * t
    };
  }
  return { players: players, redPlayers: redPlayers, ball: ball };
}

// Sequence Playback
function stopPlayback(silent) {
  if (playback.rafId) {
    cancelAnimationFrame(playback.rafId);
    playback.rafId = null;
  }
  const wasPlaying = playback.isPlaying;
  playback.isPlaying = false;
  playback.renderPlayers = null;
  playback.renderReds = null;
  playback.renderBall = null;
  if (wasPlaying && !silent) {
    updatePlaybackUI();
    renderCanvas();
  }
}

function startPlayback() {
  if (state.steps.length < 2) {
    showToast('Agregá al menos 2 pasos para reproducir la jugada');
    return;
  }
  if (playback.isPlaying) {
    stopPlayback(false);
    return;
  }

  playback.isPlaying = true;
  playback.fromIndex = 0;
  playback.toIndex = 1;
  playback.startTime = performance.now();
  state.activeStepIndex = 0;
  updatePlaybackUI();
  renderSteps();

  function tick(now) {
    if (!playback.isPlaying) return;
    const elapsed = now - playback.startTime;
    const effectiveDur = Math.max(280, Math.round(playback.stepDurationMs / (playback.speed || 1)));
    const rawT = Math.min(1, elapsed / effectiveDur);

    const fromStep = state.steps[playback.fromIndex];
    const toStep = state.steps[playback.toIndex];
    if (!fromStep || !toStep) {
      stopPlayback(false);
      return;
    }

    const interp = computeInterpolatedState(fromStep, toStep, rawT, state.redPlayers);
    playback.renderPlayers = interp.players;
    playback.renderReds = interp.redPlayers;
    playback.renderBall = interp.ball;
    renderCanvas();

    if (rawT >= 1) {
      state.activeStepIndex = playback.toIndex;
      renderSteps();
      updatePlaybackUI();

      if (playback.toIndex < state.steps.length - 1) {
        playback.fromIndex = playback.toIndex;
        playback.toIndex = playback.toIndex + 1;
        playback.startTime = now;
      } else if (playback.loop) {
        playback.fromIndex = 0;
        playback.toIndex = 1;
        playback.startTime = now;
        state.activeStepIndex = 0;
        renderSteps();
        updatePlaybackUI();
      } else {
        playback.isPlaying = false;
        playback.renderPlayers = null;
        playback.renderReds = null;
        playback.renderBall = null;
        selectStep(state.steps.length - 1, false);
        return;
      }
    }

    playback.rafId = requestAnimationFrame(tick);
  }

  playback.rafId = requestAnimationFrame(tick);
}


const {
  slugifyName,
  exportPlaySequenceAsPng,
  exportPlaySequenceAsGif,
  exportPlaybookAsGif,
  exportPlaybookAsPdf,
  exportPlayAsAudio,
  exportPlayAsVideo,
  exportTrainingSessionPdf
} = createExporters({
  W,
  H,
  getState: function () {
    return state;
  },
  stopPlayback,
  normalizePlayContext,
  drawPitchScene,
  roundRect,
  computeInterpolatedState,
  showToast,
  getSportMeta,
  getSportModes,
  getActivePlaybookPlays,
  getPlaySport,
  getPlayMode,
  getPlayPhase,
  serializeCurrentPlay,
  loadImageElement,
  getTokenDisplayLabel: function (player, sport) {
    if (!player) return '';
    if (
      typeof rugbySquadManager !== 'undefined' &&
      rugbySquadManager &&
      (!sport || sport === state.sport)
    ) {
      const info = rugbySquadManager.getTokenSquadInfo(player.num, player.id);
      if (info && info.name) return info.name;
    }
    return player.role && String(player.role).trim() ? String(player.role).trim() : '';
  },
  getClubTemplate: function () {
    return state.clubTemplate || null;
  }
});

const rugbySquadManager = createRugbySquadManager({
  canEditPlaybook: canEditActivePlaybook,
  isCloudVerified: function () {
    return Boolean(cloudSession.user && cloudSession.user.emailVerified);
  },
  getClubBrand: function () {
    return { clubName: state.clubName || '', clubLogo: state.clubLogo || '' };
  },
  getTeamColor: function () {
    return sanitizeHexColor(state.teamColor, DEFAULT_TEAM_COLOR);
  },
  applySquadFormationToBoard: function (divData, coordsMap, sportMeta) {
    if (!divData || !Array.isArray(divData.players) || !coordsMap) return;
    stopPlayback(true);
    pushUndoSnapshot();
    const targetSport = (sportMeta && sportMeta.sport) || state.sport || 'rugby';
    const targetMode =
      (sportMeta && sportMeta.mode) ||
      (targetSport === 'rugby' ? 'team' : getDefaultSportMode(targetSport));
    const targetForm = (sportMeta && sportMeta.formationId) || '';

    if (state.sport !== targetSport) {
      state.sport = targetSport;
      saveSportToStorage(targetSport);
    }
    if (state.mode !== targetMode) {
      switchBoardMode(targetMode, true);
    }
    if (targetForm) {
      state.formationId = targetForm;
    }

    const starters = divData.players.slice();
    const nextBlues = starters.map(function (sp) {
      const c = coordsMap[sp.slot] || { x: 0.5, y: 0.5 };
      let bx;
      let by;
      if (targetSport === 'rugby') {
        bx = Math.round(TEAM_LEFT_X + 55 + c.x * (TEAM_RIGHT_X - TEAM_LEFT_X - 110));
        by = Math.round(TEAM_TRY_Y + 34 + c.y * (H - TEAM_TRY_Y - 76));
      } else if (targetMode === 'half') {
        bx = Math.round(140 + c.x * 720);
        by = Math.round(95 + c.y * 475);
      } else {
        bx = Math.round(92 + (1 - c.y) * 635);
        by = Math.round(78 + c.x * 464);
      }
      return {
        id: String(sp.slot),
        num: String(sp.dorsal || sp.slot).slice(0, 4),
        role: sp.name && sp.name.trim() ? sp.name.trim().slice(0, 20) : sp.position,
        x: bx,
        y: by
      };
    });

    state.bluePlayers = nextBlues;
    if (targetSport === 'rugby') {
      state.redPlayers = buildTeamRedDefense(state.phase);
      state.celulas = buildDefaultCelulas();
    } else {
      state.redPlayers = buildSportRedFormation(
        targetSport,
        targetMode,
        state.phase,
        state.formationId,
        getFootballDefenseOpts(targetSport, state.phase, state.defenseZone)
      );
      state.celulas = [];
    }
    state.lineCount = Math.max(1, nextBlues.length);
    state.onlyCelulas = false;

    const preferredBall =
      nextBlues.find(function (p) {
        return targetSport === 'rugby' ? p.id === '10' : p.id === '9' || p.id === '10' || p.id === '4';
      }) || nextBlues[Math.max(0, Math.floor(nextBlues.length / 2))];
    if (preferredBall && state.phase !== 'defense') {
      state.ball = { mode: 'player', playerId: preferredBall.id, x: preferredBall.x, y: preferredBall.y };
    } else {
      state.ball = { mode: 'free', playerId: null, x: 500, y: 310 };
    }
    state.steps = [
      {
        id: uid(),
        text: 'Formación titular · ' + (divData.title || getSportMeta(targetSport).name),
        bluePlayers: clone(state.bluePlayers),
        redPlayers: clone(state.redPlayers),
        ball: clone(state.ball),
        strokes: []
      }
    ];
    state.activeStepIndex = 0;
    updateUI();
    renderCanvas();
    scheduleLiveSessionPush();
  },
  applySquadToBoard: function (divData) {
    if (!divData || !Array.isArray(divData.players)) return 0;
    pushUndoSnapshot();
    let count = 0;
    const bySlot = new Map();
    const byDorsal = new Map();
    divData.players.forEach(function (sp) {
      bySlot.set(String(sp.slot), sp);
      byDorsal.set(String(sp.dorsal || '').trim().toUpperCase(), sp);
    });
    const applyList = function (list) {
      if (!Array.isArray(list)) return;
      list.forEach(function (p) {
        const sp =
          bySlot.get(String(p.id)) ||
          byDorsal.get(String(p.num || '').trim().toUpperCase()) ||
          byDorsal.get(String(p.id || '').trim().toUpperCase());
        if (sp) {
          p.num = String(sp.dorsal || p.num).slice(0, 4);
          if (sp.name && sp.name.trim()) {
            p.role = sp.name.trim().slice(0, 20);
          }
          count++;
        }
      });
    };
    applyList(state.bluePlayers);
    state.steps.forEach(function (st) {
      applyList(st.bluePlayers);
    });
    syncActiveStepFromBoard();
    renderCarrierButtons();
    renderSteps();
    renderCanvas();
    scheduleLiveSessionPush();
    return count;
  },
  showToast,
  searchRosterPlayers: function (q, sportId, divId) {
    return typeof squadRosterModule !== 'undefined' && squadRosterModule
      ? squadRosterModule.searchPlayers(q, sportId, divId)
      : [];
  },
  findRosterPlayerByName: function (name, sportId) {
    return typeof squadRosterModule !== 'undefined' && squadRosterModule
      ? squadRosterModule.findPlayerByName(name, sportId)
      : null;
  },
  onOpenPlayerProfile: function (slotPlayer, sportId, divId) {
    if (typeof squadRosterModule === 'undefined' || !squadRosterModule) return;
    if (slotPlayer && slotPlayer.rosterId) {
      const existing = squadRosterModule.getPlayerById(slotPlayer.rosterId, sportId);
      if (existing) {
        squadRosterModule.openPlayerProfile(existing.id);
        return;
      }
    }
    squadRosterModule.openOrCreatePlayerByName(
      slotPlayer && slotPlayer.name ? slotPlayer.name : '',
      divId,
      slotPlayer && slotPlayer.dorsal ? slotPlayer.dorsal : '',
      slotPlayer && slotPlayer.position ? slotPlayer.position : '',
      slotPlayer && slotPlayer.photoData ? slotPlayer.photoData : ''
    );
  },
  onOpenMasterRoster: function (tab) {
    if (typeof squadRosterModule !== 'undefined' && squadRosterModule) {
      squadRosterModule.openRosterModal(tab || 'roster');
    }
  },
  onQuickExportCsv: function () {
    if (typeof squadRosterModule !== 'undefined' && squadRosterModule) {
      squadRosterModule.exportRosterCsv();
    }
  },
  onPhotoLoaded: function () {
    renderCanvas();
  },
  onSquadChanged: function () {
    renderCanvas();
    if (typeof squadRosterModule !== 'undefined' && squadRosterModule) {
      squadRosterModule.refreshIfOpen();
    }
  }
});

const squadRosterModule = createSquadRosterModule({
  getActiveSport: function () {
    return state.sport || 'rugby';
  },
  getActiveDivision: function () {
    return rugbySquadManager ? rugbySquadManager.getActiveDivision() : 'primera';
  },
  getDivisions: function (sportId) {
    return rugbySquadManager && typeof rugbySquadManager.getSportDivisions === 'function'
      ? rugbySquadManager.getSportDivisions(sportId)
      : [];
  },
  ensureDivision: function (sportId, label) {
    return rugbySquadManager && typeof rugbySquadManager.ensureDivision === 'function'
      ? rugbySquadManager.ensureDivision(sportId, label)
      : null;
  },
  getSportName: function (sportId) {
    return getSportMeta(sportId).name;
  },
  getClubBrand: function () {
    return { clubName: state.clubName || '', clubLogo: state.clubLogo || '' };
  },
  showToast,
  onRosterPlayerUpdated: function (player) {
    if (rugbySquadManager && typeof rugbySquadManager.syncPlayerFromRoster === 'function') {
      rugbySquadManager.syncPlayerFromRoster(player);
    }
  },
  onRosterChanged: function () {
    if (rugbySquadManager) rugbySquadManager.render();
    renderCanvas();
  }
});


// Pointer Coordinates & Dragging
function getPointerPos(e, targetCanvas) {
  const refCanvas = targetCanvas || canvas;
  const rect = refCanvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * W,
    y: ((e.clientY - rect.top) / rect.height) * H
  };
}

function clampPos(x, y) {
  return {
    x: Math.max(22, Math.min(W - 22, x)),
    y: Math.max(22, Math.min(H - 22, y))
  };
}

function getTouchHitRadius(baseRad, pointerType, targetCanvas) {
  if (pointerType !== 'touch') return baseRad + 6;
  const refCanvas = targetCanvas || canvas;
  const rect = refCanvas.getBoundingClientRect();
  const cssScale = Math.max(0.28, (rect && rect.width ? rect.width : W) / W);
  return Math.min(46, Math.max(baseRad + 11, 25 / cssScale));
}

function findBluePlayerAt(x, y, pointerType, targetCanvas) {
  const visible = getVisibleBluePlayers(state.bluePlayers);
  const baseRad = getTokenRadiusForContext(state);
  const rad = getTouchHitRadius(baseRad, pointerType, targetCanvas);
  let best = null;
  let bestDist = Infinity;
  for (let i = visible.length - 1; i >= 0; i--) {
    const p = visible[i];
    const dist = Math.hypot(x - p.x, y - p.y);
    if (dist <= rad && dist < bestDist) {
      best = p;
      bestDist = dist;
    }
  }
  return best;
}

function findRedPlayerAt(x, y, pointerType, targetCanvas) {
  if (!state.showRival) return null;
  const baseRad = getTokenRadiusForContext(state);
  const rad = getTouchHitRadius(baseRad, pointerType, targetCanvas);
  let best = null;
  let bestDist = Infinity;
  for (let i = state.redPlayers.length - 1; i >= 0; i--) {
    const p = state.redPlayers[i];
    const dist = Math.hypot(x - p.x, y - p.y);
    if (dist <= rad && dist < bestDist) {
      best = p;
      bestDist = dist;
    }
  }
  return best;
}

function isFreeBallAt(x, y, pointerType, targetCanvas) {
  if (state.ball.mode !== 'free') return false;
  const rad = getTouchHitRadius(16, pointerType, targetCanvas);
  return Math.hypot(x - state.ball.x, y - state.ball.y) <= rad;
}

function computeSnapPos(draggedPlayer, rawX, rawY, isRival) {
  const list = isRival ? state.redPlayers : getVisibleBluePlayers(state.bluePlayers);
  const isRugbyLineout = (state.sport || 'rugby') === 'rugby' && state.mode === 'lineout';
  const yCandidates = [];
  if (isRugbyLineout) {
    yCandidates.push({
      y: isRival ? RED_BASE_Y : BLUE_BASE_Y,
      x1: LINE_5M_X,
      x2: LINE_15M_X,
      label: isRival ? 'Alineado · Base rival' : 'Alineado · Línea base'
    });
  }

  list.forEach(function (other) {
    if (other.id !== draggedPlayer.id) {
      yCandidates.push({
        y: other.y,
        x1: Math.min(rawX, other.x),
        x2: Math.max(rawX, other.x),
        label: 'Alineado · Fila #' + other.num
      });
    }
  });

  let bestY = null;
  let minDiffY = SNAP_THRESHOLD + 1;
  for (let i = 0; i < yCandidates.length; i++) {
    const diff = Math.abs(rawY - yCandidates[i].y);
    if (diff < minDiffY) {
      minDiffY = diff;
      bestY = yCandidates[i];
    }
  }

  if (bestY && minDiffY <= SNAP_THRESHOLD) {
    return {
      x: rawX,
      y: bestY.y,
      guide: {
        axis: 'y',
        y: bestY.y,
        x1: Math.min(bestY.x1, rawX) - 18,
        x2: Math.max(bestY.x2, rawX) + 18,
        label: bestY.label
      }
    };
  }

  // Vertical snap in non-lineout modes
  if (!isRugbyLineout) {
    let bestX = null;
    let minDiffX = SNAP_THRESHOLD + 1;
    list.forEach(function (other) {
      if (other.id !== draggedPlayer.id) {
        const diff = Math.abs(rawX - other.x);
        if (diff < minDiffX) {
          minDiffX = diff;
          bestX = other;
        }
      }
    });
    if (bestX && minDiffX <= SNAP_THRESHOLD) {
      return {
        x: bestX.x,
        y: rawY,
        guide: {
          axis: 'x',
          x: bestX.x,
          y1: Math.min(bestX.y, rawY) - 18,
          y2: Math.max(bestX.y, rawY) + 18,
          label: 'Columna #' + bestX.num
        }
      };
    }
  }

  return { x: rawX, y: rawY, guide: null };
}

function beginPitchPointerDown(e, targetCanvas) {
  if (e.button !== 0 && e.pointerType === 'mouse') return false;
  if (isLiveCollabParticipating() && !canWriteLiveCollab()) {
    showToast('Modo espectador: solo lectura en esta sesión en vivo');
    return false;
  }
  stopPlayback(false);
  const pos = getPointerPos(e, targetCanvas);

  if (targetCanvas === canvas && boardDrawState.tool !== 'move') {
    e.preventDefault();
    interaction.preDragSnap = captureHistorySnapshot();
    boardDrawState.pointerId = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {
      // ignore
    }
    if (boardDrawState.tool === 'arrow') {
      boardDrawState.activeStroke = {
        type: 'arrow',
        color: boardDrawState.color,
        from: { x: pos.x, y: pos.y },
        to: { x: pos.x, y: pos.y }
      };
    } else {
      boardDrawState.activeStroke = {
        type: 'pen',
        color: boardDrawState.color,
        points: [{ x: pos.x, y: pos.y }]
      };
    }
    renderCanvas();
    return true;
  }
  const isTouch = e.pointerType === 'touch';

  if (isFreeBallAt(pos.x, pos.y, e.pointerType, targetCanvas)) {
    interaction.preDragSnap = captureHistorySnapshot();
    interaction.active = true;
    interaction.pointerId = e.pointerId;
    interaction.isTouch = isTouch;
    interaction.type = 'ball';
    interaction.offsetX = pos.x - state.ball.x;
    interaction.offsetY = pos.y - state.ball.y;
    try {
      targetCanvas.setPointerCapture(e.pointerId);
    } catch (err) {
      // ignore
    }
    if (targetCanvas === canvas) updateCursor(pos);
    if (isTouch) renderCanvas();
    return true;
  }

  const player = findBluePlayerAt(pos.x, pos.y, e.pointerType, targetCanvas);
  if (player) {
    interaction.preDragSnap = captureHistorySnapshot();
    interaction.active = true;
    interaction.pointerId = e.pointerId;
    interaction.isTouch = isTouch;
    interaction.type = 'player';
    interaction.targetId = player.id;
    interaction.offsetX = pos.x - player.x;
    interaction.offsetY = pos.y - player.y;
    try {
      targetCanvas.setPointerCapture(e.pointerId);
    } catch (err) {
      // ignore
    }
    if (targetCanvas === canvas) updateCursor(pos);
    if (isTouch) renderCanvas();
    return true;
  }

  const rival = findRedPlayerAt(pos.x, pos.y, e.pointerType, targetCanvas);
  if (rival) {
    interaction.preDragSnap = captureHistorySnapshot();
    interaction.active = true;
    interaction.pointerId = e.pointerId;
    interaction.isTouch = isTouch;
    interaction.type = 'redPlayer';
    interaction.targetId = rival.id;
    interaction.offsetX = pos.x - rival.x;
    interaction.offsetY = pos.y - rival.y;
    try {
      targetCanvas.setPointerCapture(e.pointerId);
    } catch (err) {
      // ignore
    }
    if (targetCanvas === canvas) updateCursor(pos);
    if (isTouch) renderCanvas();
    return true;
  }

  return false;
}

function movePitchPointer(e, targetCanvas) {
  const pos = getPointerPos(e, targetCanvas);
  if (targetCanvas === canvas && boardDrawState.activeStroke && e.pointerId === boardDrawState.pointerId) {
    if (boardDrawState.activeStroke.type === 'arrow') {
      boardDrawState.activeStroke.to = { x: pos.x, y: pos.y };
    } else {
      boardDrawState.activeStroke.points.push({ x: pos.x, y: pos.y });
    }
    renderCanvas();
    return;
  }
  if (!interaction.active) {
    if (targetCanvas === canvas) updateCursor(pos);
    return;
  }
  if (e.pointerId !== interaction.pointerId) return;

  if (interaction.type === 'player') {
    const player = state.bluePlayers.find(function (p) {
      return p.id === interaction.targetId;
    });
    if (!player) return;
    const clamped = clampPos(pos.x - interaction.offsetX, pos.y - interaction.offsetY);
    const snapped = computeSnapPos(player, clamped.x, clamped.y, false);
    player.x = snapped.x;
    player.y = snapped.y;
    interaction.snapGuide = snapped.guide;
    renderCanvas();
  } else if (interaction.type === 'redPlayer') {
    const rival = state.redPlayers.find(function (p) {
      return p.id === interaction.targetId;
    });
    if (!rival) return;
    const clamped = clampPos(pos.x - interaction.offsetX, pos.y - interaction.offsetY);
    const snapped = computeSnapPos(rival, clamped.x, clamped.y, true);
    rival.x = snapped.x;
    rival.y = snapped.y;
    interaction.snapGuide = snapped.guide;
    renderCanvas();
  } else if (interaction.type === 'ball') {
    const clamped = clampPos(pos.x - interaction.offsetX, pos.y - interaction.offsetY);
    state.ball.x = clamped.x;
    state.ball.y = clamped.y;
    renderCanvas();
  }
}

function finishPointer(e, targetCanvas) {
  const refCanvas = targetCanvas || canvas;
  if (refCanvas === canvas && boardDrawState.activeStroke && e.pointerId === boardDrawState.pointerId) {
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch (err) {
      // ignore
    }
    const completed = boardDrawState.activeStroke;
    boardDrawState.activeStroke = null;
    boardDrawState.pointerId = null;
    if (completed.type === 'pen' && Array.isArray(completed.points) && completed.points.length > 140) {
      const stride = Math.ceil(completed.points.length / 140);
      const thinned = [];
      for (let i = 0; i < completed.points.length; i += stride) {
        thinned.push(completed.points[i]);
      }
      const lastPt = completed.points[completed.points.length - 1];
      if (thinned[thinned.length - 1] !== lastPt) thinned.push(lastPt);
      completed.points = thinned;
    }
    const step = state.steps[state.activeStepIndex];
    if (step) {
      if (!Array.isArray(step.strokes)) step.strokes = [];
      step.strokes = step.strokes.concat([completed]).slice(-60);
    }
    const preSnap = interaction.preDragSnap;
    interaction.preDragSnap = null;
    const postSnap = captureHistorySnapshot();
    if (preSnap && preSnap !== postSnap) {
      pushUndoSnapshot(preSnap);
    }
    renderSteps();
    renderCanvas();
    scheduleLiveSessionPush();
    return;
  }
  if (!interaction.active || e.pointerId !== interaction.pointerId) return;
  try {
    refCanvas.releasePointerCapture(e.pointerId);
  } catch (err) {
    // ignore
  }
  const preSnap = interaction.preDragSnap;
  interaction.active = false;
  interaction.pointerId = null;
  interaction.isTouch = false;
  interaction.type = null;
  interaction.targetId = null;
  interaction.snapGuide = null;
  interaction.preDragSnap = null;

  syncActiveStepFromBoard();
  const postSnap = captureHistorySnapshot();
  if (preSnap && preSnap !== postSnap) {
    pushUndoSnapshot(preSnap);
  }
  renderSteps();
  if (refCanvas === canvas) updateCursor(getPointerPos(e, canvas));
  renderCanvas();
  if (preSnap && preSnap !== postSnap) {
    scheduleLiveSessionPush();
  }
}

canvas.addEventListener('pointerdown', function (e) {
  beginPitchPointerDown(e, canvas);
});

canvas.addEventListener('pointermove', function (e) {
  movePitchPointer(e, canvas);
});

canvas.addEventListener('pointerup', function (e) {
  finishPointer(e, canvas);
});
canvas.addEventListener('pointercancel', function (e) {
  finishPointer(e, canvas);
});

function updateCursor(pos) {
  if (boardDrawState.tool !== 'move') {
    canvas.style.cursor = 'crosshair';
    return;
  }
  if (interaction.active) {
    canvas.style.cursor = 'grabbing';
    return;
  }
  if (
    isFreeBallAt(pos.x, pos.y, 'mouse', canvas) ||
    findBluePlayerAt(pos.x, pos.y, 'mouse', canvas) ||
    findRedPlayerAt(pos.x, pos.y, 'mouse', canvas)
  ) {
    canvas.style.cursor = 'grab';
  } else {
    canvas.style.cursor = 'default';
  }
}

// UI Renderers
function activateDeckTab(target) {
  document.querySelectorAll('.deck-tab').forEach(function (t) {
    const active = t.dataset.tab === target;
    t.classList.toggle('active', active);
    t.setAttribute('aria-selected', String(active));
  });
  document.getElementById('panelPlay').classList.toggle('active', target === 'play');
  document.getElementById('panelCelulas').classList.toggle('active', target === 'celulas');
  if (panelSquad) panelSquad.classList.toggle('active', target === 'squad');
  document.getElementById('panelPlaybook').classList.toggle('active', target === 'playbook');
}

function getFootballTeamSize(formationId, fallbackLen) {
  const fId = String(formationId || '');
  if (fId.startsWith('f5_')) return 5;
  if (fId.startsWith('f7_')) return 7;
  if (fId.startsWith('f9_')) return 9;
  if (fId.startsWith('f11_') || fId.startsWith('f_')) return 11;
  const n = Number(fallbackLen);
  if (n === 5 || n === 7 || n === 9 || n === 11) return n;
  return 11;
}

function updateHeaderMeta() {
  const sportMeta = getSportMeta(state.sport);
  const cleanName = (state.name || '').trim() || 'Nueva jugada';
  headerPlayName.textContent = cleanName;
  const modes = getSportModes(state.sport);
  const activeModeObj = modes.find(function (m) {
    return m.id === state.mode;
  });
  if (state.sport === 'rugby') {
    headerModeMeta.textContent =
      state.mode === 'team' ? 'Rugby · Equipo XV' : 'Rugby · Line-Out (' + state.lineCount + ')';
  } else if (state.sport === 'football') {
    const fbSize = getFootballTeamSize(state.formationId, state.bluePlayers && state.bluePlayers.length);
    headerModeMeta.textContent =
      'Fútbol · ' + (activeModeObj ? activeModeObj.label : 'Pizarra') + ' (' + fbSize + 'v' + fbSize + ')';
  } else {
    headerModeMeta.textContent =
      sportMeta.name + ' · ' + (activeModeObj ? activeModeObj.label : 'Pizarra');
  }
  headerPhaseMeta.textContent =
    state.phase === 'defense'
      ? isGoalDefenseSport(state.sport)
        ? state.defenseZone === 'rival'
          ? 'Defensa · Campo rival'
          : 'Defensa · Arco propio'
        : 'Defensa'
      : 'Ataque';
  headerRivalMeta.textContent = state.showRival ? 'Rival visible' : 'Rival oculto';
  updateUnsavedIndicator();
}

function renderPhaseControl() {
  playPhaseGroup.querySelectorAll('.phase-btn').forEach(function (btn) {
    btn.classList.toggle('active', btn.dataset.phase === state.phase);
  });
  if (defenseZoneWrap && defenseZoneGroup) {
    const showZone = isGoalDefenseSport(state.sport) && state.phase === 'defense';
    defenseZoneWrap.classList.toggle('is-hidden', !showZone);
    const activeZone = getPlayDefenseZone(state);
    defenseZoneGroup.querySelectorAll('.phase-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.defZone === activeZone);
    });
  }
}

function renderModeAndToolbar() {
  const sp = state.sport || 'rugby';
  const isRugby = sp === 'rugby';
  const modes = getSportModes(sp);

  if (sportSelect) {
    const lockedSport = getAssignedSportForSession();
    const canAll = canSwitchAllSports();
    Array.from(sportSelect.options).forEach(function (opt) {
      const spMeta = SPORTS_CATALOG[opt.value];
      const baseLabel = spMeta ? spMeta.name : opt.textContent;
      if (lockedSport && !canAll) {
        const isAllowed = opt.value === lockedSport;
        opt.disabled = !isAllowed;
        opt.textContent = isAllowed ? baseLabel : baseLabel + ' (Plan Club)';
      } else {
        opt.disabled = false;
        opt.textContent = baseLabel;
      }
    });
    sportSelect.classList.toggle('is-locked', Boolean(lockedSport && !canAll));
    if (sportSelect.value !== sp) {
      sportSelect.value = sp;
    }
    if (sportLockBadge) {
      if (lockedSport && !canAll) {
        sportLockBadge.textContent = '1 deporte fijo';
        sportLockBadge.classList.remove('is-hidden');
      } else {
        sportLockBadge.classList.add('is-hidden');
      }
    }
    if (btnUpgradeClubFromSport) {
      btnUpgradeClubFromSport.classList.toggle('is-hidden', !(cloudSession.user && !canAll));
    }
  }
  if (appBrandTitle) {
    const clubTitle = (state.clubName || '').trim();
    appBrandTitle.textContent = clubTitle ? '· ' + (clubTitle.length > 18 ? clubTitle.slice(0, 16) + '…' : clubTitle) : '';
  }

  if (boardModeTabs) {
    boardModeTabs.innerHTML = '';
    modes.forEach(function (m) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const active = m.id === state.mode;
      btn.className = 'mode-tab' + (active ? ' active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(active));
      btn.dataset.mode = m.id;
      btn.textContent = m.label;
      boardModeTabs.appendChild(btn);
    });
  }

  const isTeam = isRugby && state.mode === 'team';
  lineoutToolbar.classList.toggle('is-hidden', !isRugby || isTeam);
  teamToolbar.classList.toggle('is-hidden', !isRugby || !isTeam);
  if (multiSportToolbar) {
    multiSportToolbar.classList.toggle('is-hidden', isRugby);
  }
  tabCelulasBtn.classList.toggle('is-hidden', !isTeam);
  tabCelulasBtn.textContent = getSportUnitLabel(sp);
  if (tabSquadBtn) {
    tabSquadBtn.classList.remove('is-hidden');
  }
  if (teamColorInput) {
    teamColorInput.value = sanitizeHexColor(state.teamColor, DEFAULT_TEAM_COLOR);
  }
  if (rivalColorInput) {
    rivalColorInput.value = sanitizeHexColor(state.rivalColor, DEFAULT_RIVAL_COLOR);
  }

  if (!isRugby && formationSelect) {
    const avail = getSportFormations(sp, state.mode);
    formationSelect.innerHTML = '';
    avail.forEach(function (f) {
      const opt = document.createElement('option');
      opt.value = f.id;
      opt.textContent = f.label;
      formationSelect.appendChild(opt);
    });
    const hasCur = avail.some(function (f) {
      return f.id === state.formationId;
    });
    if (hasCur) {
      formationSelect.value = state.formationId;
    } else if (avail[0]) {
      state.formationId = avail[0].id;
      formationSelect.value = avail[0].id;
    }
    if (footballSizeGroup) {
      const isFootball = sp === 'football';
      footballSizeGroup.classList.toggle('is-hidden', !isFootball);
      if (isFootball) {
        const curSize = getFootballTeamSize(state.formationId, state.bluePlayers && state.bluePlayers.length);
        footballSizeGroup.querySelectorAll('.seg-btn').forEach(function (btn) {
          btn.classList.toggle('active', Number(btn.dataset.fbSize) === curSize);
        });
      }
    }
    if (multiSportHint) {
      multiSportHint.textContent = getSportMeta(sp).headline;
    }
  } else if (footballSizeGroup) {
    footballSizeGroup.classList.add('is-hidden');
  }

  const countBtns = lineCountGroup.querySelectorAll('.seg-btn');
  countBtns.forEach(function (btn) {
    btn.classList.toggle('active', Number(btn.dataset.count) === state.lineCount);
  });

  btnToggleRival.textContent = state.showRival ? 'Ocultar rival' : 'Mostrar rival';
  btnToggleRival.setAttribute('aria-pressed', String(state.showRival));

  btnTeamFilterMode.textContent = state.onlyCelulas ? 'Solo en células' : 'Mostrar todos (15)';
  btnTeamFilterMode.setAttribute('aria-pressed', String(state.onlyCelulas));
}

function renderCarrierButtons() {
  carrierButtons.innerHTML = '';

  const freeBtn = document.createElement('button');
  freeBtn.type = 'button';
  freeBtn.className = 'carrier-btn label-sans' + (state.ball.mode === 'free' ? ' active' : '');
  freeBtn.textContent = 'Libre';
  freeBtn.addEventListener('click', function () {
    stopPlayback(false);
    pushUndoSnapshot();
    if (state.ball.mode === 'player') {
      const carrier = state.bluePlayers.find(function (p) {
        return p.id === state.ball.playerId;
      });
      if (carrier) {
        state.ball.x = Math.min(W - 30, carrier.x + 28);
        state.ball.y = Math.max(30, carrier.y - 24);
      }
    }
    state.ball.mode = 'free';
    state.ball.playerId = null;
    syncActiveStepFromBoard();
    renderCarrierButtons();
    renderSteps();
    renderCanvas();
    scheduleLiveSessionPush();
  });
  carrierButtons.appendChild(freeBtn);

  const list = getVisibleBluePlayers(state.bluePlayers);
  list.forEach(function (p) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isActive = state.ball.mode === 'player' && state.ball.playerId === p.id;
    btn.className = 'carrier-btn' + (isActive ? ' active' : '');
    btn.textContent = '#' + p.num;
    btn.title = 'Asignar pelota a #' + p.num;
    btn.addEventListener('click', function () {
      stopPlayback(false);
      pushUndoSnapshot();
      state.ball.mode = 'player';
      state.ball.playerId = p.id;
      syncActiveStepFromBoard();
      renderCarrierButtons();
      renderSteps();
      renderCanvas();
      scheduleLiveSessionPush();
    });
    carrierButtons.appendChild(btn);
  });
}

function updatePlaybackUI() {
  const total = state.steps.length;
  const current = total > 0 ? state.activeStepIndex + 1 : 0;
  stepCounter.textContent = 'Paso ' + current + ' / ' + total;
  btnPrevStep.disabled = playback.isPlaying || state.activeStepIndex <= 0;
  btnNextStep.disabled = playback.isPlaying || state.activeStepIndex >= total - 1;
  btnPlaySequence.disabled = total < 2;
  btnExportGif.disabled = total < 2;
  if (btnExportVideo && btnExportVideo.textContent !== 'Generando...') {
    btnExportVideo.disabled = total < 2;
  }
  if (btnTopbarExportVideo) {
    btnTopbarExportVideo.disabled = total < 2;
  }
  if (btnExportAudio && btnExportAudio.textContent !== 'Generando...') {
    btnExportAudio.disabled = total < 1;
  }
  btnPlaySequence.textContent = playback.isPlaying ? '■ Detener' : '▶ Reproducir';
  btnPlaySequence.classList.toggle('is-playing', playback.isPlaying);

  if (livePlayTitle) {
    livePlayTitle.textContent = (state.name || '').trim() || 'Pizarra en vivo';
  }
  if (liveStepCaption) {
    const activeSt = state.steps[state.activeStepIndex];
    const stepText = activeSt && activeSt.text ? ' · ' + activeSt.text : '';
    liveStepCaption.textContent = 'Paso ' + current + ' / ' + total + stepText;
  }
  if (btnLivePrevStep) btnLivePrevStep.disabled = playback.isPlaying || state.activeStepIndex <= 0;
  if (btnLiveNextStep) btnLiveNextStep.disabled = playback.isPlaying || state.activeStepIndex >= total - 1;
  if (btnLivePlaySeq) {
    btnLivePlaySeq.disabled = total < 2;
    btnLivePlaySeq.textContent = playback.isPlaying ? '■ Detener' : '▶ Reproducir';
    btnLivePlaySeq.classList.toggle('is-playing', playback.isPlaying);
  }
  [playbackSpeedGroup, liveSpeedGroup].forEach(function (grp) {
    if (!grp) return;
    grp.querySelectorAll('.speed-chip-btn').forEach(function (b) {
      b.classList.toggle('active', Number(b.dataset.playbackSpeed) === playback.speed);
    });
  });
  [btnTogglePlaybackLoop, btnLiveToggleLoop].forEach(function (btn) {
    if (!btn) return;
    btn.classList.toggle('active', Boolean(playback.loop));
    btn.setAttribute('aria-pressed', String(Boolean(playback.loop)));
    btn.textContent = playback.loop ? '↻ Bucle: Sí' : '↻ Bucle';
  });
  const activeStep = state.steps[state.activeStepIndex];
  const hasStepStrokes = Boolean(activeStep && Array.isArray(activeStep.strokes) && activeStep.strokes.length > 0);
  if (btnBoardUndoStroke) btnBoardUndoStroke.disabled = !hasStepStrokes;
  if (btnBoardClearStrokes) btnBoardClearStrokes.disabled = !hasStepStrokes;
}

function duplicateStep(idx) {
  const src = state.steps[idx];
  if (!src) return;
  stopPlayback(true);
  pushUndoSnapshot();
  syncActiveStepFromBoard();
  const refreshedSrc = state.steps[idx] || src;
  const dup = clone(refreshedSrc);
  dup.id = uid();
  dup.text = refreshedSrc.text ? refreshedSrc.text + ' (copia)' : 'Paso ' + (idx + 2);
  state.steps.splice(idx + 1, 0, dup);
  selectStep(idx + 1, false);
  showToast('Paso ' + (idx + 1) + ' duplicado');
}

function renderSteps() {
  stepsList.innerHTML = '';
  stepsCountLabel.textContent =
    state.steps.length === 1 ? '1 paso' : state.steps.length + ' pasos';
  updatePlaybackUI();

  if (state.steps.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'Tocá «+ Nuevo paso» para empezar la secuencia.';
    stepsList.appendChild(empty);
    return;
  }

  state.steps.forEach(function (step, idx) {
    const isActive = idx === state.activeStepIndex;
    const row = document.createElement('div');
    row.className = 'step-row' + (isActive ? ' is-active' : '');
    row.addEventListener('click', function (e) {
      if (e.target.closest('button') || e.target.closest('input')) return;
      selectStep(idx, false);
    });

    const numSpan = document.createElement('span');
    numSpan.className = 'step-index';
    numSpan.textContent = String(idx + 1);

    const body = document.createElement('div');
    body.className = 'step-body';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'step-input';
    input.value = step.text;
    input.setAttribute('aria-label', 'Paso ' + (idx + 1));
    input.addEventListener('focus', function () {
      if (state.activeStepIndex !== idx) {
        selectStep(idx, false);
      }
    });
    input.addEventListener('input', function () {
      step.text = input.value;
      scheduleLiveSessionPush();
    });

    const sub = document.createElement('span');
    sub.className = 'step-sub';
    const carrierText =
      step.ball && step.ball.mode === 'player' && step.ball.playerId
        ? 'Pelota en #' + step.ball.playerId
        : 'Pelota libre';
    sub.textContent = isActive ? 'Editando en cancha · ' + carrierText : carrierText;

    body.appendChild(input);
    body.appendChild(sub);

    const actions = document.createElement('div');
    actions.className = 'step-actions';

    const dupBtn = document.createElement('button');
    dupBtn.type = 'button';
    dupBtn.className = 'icon-btn';
    dupBtn.textContent = '⧉';
    dupBtn.title = 'Duplicar este paso';
    dupBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      duplicateStep(idx);
    });

    const upBtn = document.createElement('button');
    upBtn.type = 'button';
    upBtn.className = 'icon-btn';
    upBtn.textContent = '↑';
    upBtn.title = 'Subir paso';
    upBtn.disabled = idx === 0;
    upBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (idx === 0) return;
      pushUndoSnapshot();
      const tmp = state.steps[idx - 1];
      state.steps[idx - 1] = state.steps[idx];
      state.steps[idx] = tmp;
      if (state.activeStepIndex === idx) state.activeStepIndex = idx - 1;
      else if (state.activeStepIndex === idx - 1) state.activeStepIndex = idx;
      selectStep(state.activeStepIndex, false);
    });

    const downBtn = document.createElement('button');
    downBtn.type = 'button';
    downBtn.className = 'icon-btn';
    downBtn.textContent = '↓';
    downBtn.title = 'Bajar paso';
    downBtn.disabled = idx === state.steps.length - 1;
    downBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (idx === state.steps.length - 1) return;
      pushUndoSnapshot();
      const tmp = state.steps[idx + 1];
      state.steps[idx + 1] = state.steps[idx];
      state.steps[idx] = tmp;
      if (state.activeStepIndex === idx) state.activeStepIndex = idx + 1;
      else if (state.activeStepIndex === idx + 1) state.activeStepIndex = idx;
      selectStep(state.activeStepIndex, false);
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'icon-btn del';
    delBtn.textContent = '×';
    delBtn.title = 'Eliminar paso';
    delBtn.disabled = state.steps.length <= 1;
    delBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (state.steps.length <= 1) return;
      pushUndoSnapshot();
      state.steps.splice(idx, 1);
      const nextIdx = Math.min(state.activeStepIndex, state.steps.length - 1);
      selectStep(nextIdx, false);
    });

    actions.appendChild(dupBtn);
    actions.appendChild(upBtn);
    actions.appendChild(downBtn);
    actions.appendChild(delBtn);

    row.appendChild(numSpan);
    row.appendChild(body);
    row.appendChild(actions);
    stepsList.appendChild(row);
  });
}

function renderCelulas() {
  celulasList.innerHTML = '';
  if (state.celulas.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'No hay células configuradas. Creá una célula para agrupar jugadores.';
    celulasList.appendChild(empty);
    return;
  }

  state.celulas.forEach(function (cel, idx) {
    const card = document.createElement('div');
    card.className = 'celula-card';

    const header = document.createElement('div');
    header.className = 'celula-header';

    const swatch = document.createElement('span');
    swatch.className = 'celula-swatch';
    swatch.style.backgroundColor = cel.color;

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'celula-name-input';
    nameInput.value = cel.name;
    nameInput.setAttribute('aria-label', 'Nombre de célula');
    nameInput.addEventListener('input', function () {
      cel.name = nameInput.value;
      scheduleLiveSessionPush();
    });

    const visBtn = document.createElement('button');
    visBtn.type = 'button';
    visBtn.className = 'btn btn-ghost btn-sm';
    visBtn.textContent = cel.visible === false ? 'Mostrar' : 'Ocultar';
    visBtn.addEventListener('click', function () {
      pushUndoSnapshot();
      cel.visible = cel.visible === false ? true : false;
      renderCelulas();
      renderCarrierButtons();
      renderCanvas();
      scheduleLiveSessionPush();
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'icon-btn del';
    delBtn.textContent = '×';
    delBtn.title = 'Eliminar célula';
    delBtn.addEventListener('click', function () {
      pushUndoSnapshot();
      state.celulas.splice(idx, 1);
      renderCelulas();
      renderCarrierButtons();
      renderCanvas();
      scheduleLiveSessionPush();
    });

    header.appendChild(swatch);
    header.appendChild(nameInput);
    header.appendChild(visBtn);
    header.appendChild(delBtn);

    const controls = document.createElement('div');
    controls.className = 'celula-controls';

    const palette = document.createElement('div');
    palette.className = 'color-palette';
    CELULA_COLORS.forEach(function (c) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'color-dot' + (cel.color === c.hex ? ' active' : '');
      dot.style.backgroundColor = c.hex;
      dot.title = c.name;
      dot.addEventListener('click', function () {
        pushUndoSnapshot();
        cel.color = c.hex;
        renderCelulas();
        renderCanvas();
        scheduleLiveSessionPush();
      });
      palette.appendChild(dot);
    });

    const groupBtn = document.createElement('button');
    groupBtn.type = 'button';
    groupBtn.className = 'btn btn-secondary btn-sm';
    groupBtn.textContent = 'Agrupar pod';
    groupBtn.title = 'Acomodar a los integrantes de esta célula en forma de pod en la cancha';
    groupBtn.addEventListener('click', function () {
      groupCelulaOnPitch(cel);
    });

    controls.appendChild(palette);
    controls.appendChild(groupBtn);

    const grid = document.createElement('div');
    grid.className = 'jersey-grid';
    for (let n = 1; n <= 15; n++) {
      const idStr = String(n);
      const inHere = cel.playerIds.indexOf(idStr) !== -1;
      const owner = getPlayerCelula(idStr);
      const inOther = owner && owner.id !== cel.id;

      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className =
        'jersey-chip' +
        (inHere ? ' assigned-here' : '') +
        (inOther ? ' assigned-other' : '');
      chip.textContent = '#' + idStr;
      if (inHere) {
        chip.style.backgroundColor = cel.color;
      } else if (inOther) {
        chip.title = 'Actualmente en: ' + owner.name + ' (clic para mover aquí)';
      }

      chip.addEventListener('click', function () {
        pushUndoSnapshot();
        if (inHere) {
          cel.playerIds = cel.playerIds.filter(function (pid) {
            return pid !== idStr;
          });
        } else {
          state.celulas.forEach(function (otherCel) {
            otherCel.playerIds = otherCel.playerIds.filter(function (pid) {
              return pid !== idStr;
            });
          });
          cel.playerIds.push(idStr);
        }
        renderCelulas();
        renderCarrierButtons();
        renderCanvas();
        scheduleLiveSessionPush();
      });

      grid.appendChild(chip);
    }

    card.appendChild(header);
    card.appendChild(controls);
    card.appendChild(grid);
    celulasList.appendChild(card);
  });
}

function groupCelulaOnPitch(cel) {
  const members = state.bluePlayers.filter(function (p) {
    return cel.playerIds.indexOf(p.id) !== -1;
  });
  if (members.length === 0) {
    showToast('Asigná al menos 1 jugador a la célula primero');
    return;
  }
  pushUndoSnapshot();
  // Compute centroid and arrange cleanly in a compact rugby pod
  let cx = 0;
  let cy = 0;
  members.forEach(function (m) {
    cx += m.x;
    cy += m.y;
  });
  cx = Math.max(120, Math.min(W - 120, cx / members.length));
  cy = Math.max(110, Math.min(H - 90, cy / members.length));

  if (members.length === 1) {
    members[0].x = Math.round(cx);
    members[0].y = Math.round(cy);
  } else if (members.length <= 3) {
    // Triangle / pod shape (1 point + supports)
    members[0].x = Math.round(cx);
    members[0].y = Math.round(cy - 18);
    const span = (members.length - 1) * 56;
    for (let i = 1; i < members.length; i++) {
      members[i].x = Math.round(cx - span / 2 + (i - 1) * 56);
      members[i].y = Math.round(cy + 16);
    }
  } else {
    // Compact attacking line
    const spacing = Math.min(54, 240 / (members.length - 1));
    const startX = cx - ((members.length - 1) * spacing) / 2;
    members.forEach(function (m, i) {
      m.x = Math.round(Math.max(85, Math.min(W - 85, startX + i * spacing)));
      m.y = Math.round(cy + (i % 2 === 0 ? 0 : 18));
    });
  }

  syncActiveStepFromBoard();
  renderSteps();
  renderCanvas();
  scheduleLiveSessionPush();
  showToast('Célula «' + cel.name + '» agrupada en la cancha');
}

function startPlaybookDrag(e, fromIndex) {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  const cards = Array.from(playbookList.querySelectorAll('.play-item'));
  if (cards.length <= 1 || fromIndex < 0 || fromIndex >= cards.length) return;

  e.preventDefault();

  const rects = cards.map(function (c) {
    return c.getBoundingClientRect();
  });
  const heights = rects.map(function (r) {
    return r.height;
  });
  const centerYs = rects.map(function (r) {
    return r.top + r.height / 2;
  });
  const gap = rects.length > 1 ? Math.max(0, rects[1].top - (rects[0].top + rects[0].height)) : 8;
  const shiftStep = heights[fromIndex] + gap;
  const startClientY = e.clientY;
  const startScrollTop = playbookList.scrollTop;
  const pointerId = e.pointerId;
  const draggedCard = cards[fromIndex];

  let lastClientY = e.clientY;
  let targetIndex = fromIndex;
  let autoScrollRaf = 0;
  let finished = false;

  draggedCard.classList.add('is-dragging');
  playbookList.classList.add('is-reordering');

  function updatePositions(clientY) {
    lastClientY = clientY;
    const scrollDelta = playbookList.scrollTop - startScrollTop;
    const dy = clientY - startClientY + scrollDelta;
    draggedCard.style.transform = 'translate3d(0, ' + dy + 'px, 0)';

    const dragInitialMidY = centerYs[fromIndex] + dy;
    let nextTarget = fromIndex;
    for (let j = 0; j < cards.length; j++) {
      if (j === fromIndex) continue;
      if (j < fromIndex && dragInitialMidY < centerYs[j]) {
        nextTarget = Math.min(nextTarget, j);
      } else if (j > fromIndex && dragInitialMidY > centerYs[j]) {
        nextTarget = Math.max(nextTarget, j);
      }
    }
    targetIndex = nextTarget;

    for (let j = 0; j < cards.length; j++) {
      if (j === fromIndex) continue;
      let shiftY = 0;
      if (fromIndex < targetIndex && j > fromIndex && j <= targetIndex) {
        shiftY = -shiftStep;
      } else if (fromIndex > targetIndex && j >= targetIndex && j < fromIndex) {
        shiftY = shiftStep;
      }
      cards[j].style.transform = shiftY === 0 ? '' : 'translate3d(0, ' + shiftY + 'px, 0)';
    }
  }

  function tickAutoScroll() {
    autoScrollRaf = 0;
    if (finished) return;
    const listRect = playbookList.getBoundingClientRect();
    const edgeZone = 36;
    let scrollSpeed = 0;
    if (lastClientY < listRect.top + edgeZone && playbookList.scrollTop > 0) {
      scrollSpeed = -Math.max(2, Math.round((listRect.top + edgeZone - lastClientY) * 0.25));
    } else if (
      lastClientY > listRect.bottom - edgeZone &&
      playbookList.scrollTop < playbookList.scrollHeight - playbookList.clientHeight
    ) {
      scrollSpeed = Math.max(2, Math.round((lastClientY - (listRect.bottom - edgeZone)) * 0.25));
    }
    if (scrollSpeed !== 0) {
      playbookList.scrollTop += scrollSpeed;
      updatePositions(lastClientY);
      autoScrollRaf = requestAnimationFrame(tickAutoScroll);
    }
  }

  function onPointerMove(ev) {
    if (ev.pointerId !== pointerId || finished) return;
    ev.preventDefault();
    updatePositions(ev.clientY);
    if (!autoScrollRaf) {
      const listRect = playbookList.getBoundingClientRect();
      if (ev.clientY < listRect.top + 36 || ev.clientY > listRect.bottom - 36) {
        autoScrollRaf = requestAnimationFrame(tickAutoScroll);
      }
    }
  }

  function cleanup(ev) {
    if (ev && ev.pointerId !== undefined && ev.pointerId !== pointerId) return;
    if (finished) return;
    finished = true;
    if (autoScrollRaf) {
      cancelAnimationFrame(autoScrollRaf);
      autoScrollRaf = 0;
    }
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', cleanup);
    window.removeEventListener('pointercancel', cleanup);
    window.removeEventListener('blur', cleanup);

    draggedCard.classList.remove('is-dragging');
    playbookList.classList.remove('is-reordering');
    for (let j = 0; j < cards.length; j++) {
      cards[j].style.transform = '';
    }

    if (targetIndex !== fromIndex) {
      const movedCard = cards[fromIndex];
      const targetCard = cards[targetIndex];
      const movedId = movedCard ? movedCard.dataset.playId : '';
      const targetId = targetCard ? targetCard.dataset.playId : '';
      if (reorderPlaybookSubsetByIds(state.playbookTab, movedId, targetId)) {
        const prevScrollTop = playbookList.scrollTop;
        renderPlaybookList();
        playbookList.scrollTop = prevScrollTop;
        showToast('Orden del Playbook actualizado');
      }
    }
  }

  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', cleanup);
  window.addEventListener('pointercancel', cleanup);
  window.addEventListener('blur', cleanup);
}

function renderPlaybookList() {
  const sport = state.sport || 'rugby';
  const sportMeta = getSportMeta(sport);
  const modes = getSportModes(sport);
  const m0 = modes[0] || { id: 'lineout', label: 'Principal' };
  const m1 = modes[1] || { id: 'team', label: 'Secundario' };
  const m0Short = m0.label.split('·')[0].split('(')[0].trim();
  const m1Short = m1.label.split('·')[0].split('(')[0].trim();

  const allPlays = getActivePlaybookPlays().filter(function (p) {
    return getPlaySport(p) === sport;
  });
  const editable = canEditActivePlaybook();
  const m0Plays = allPlays.filter(function (p) {
    return getPlayMode(p) === m0.id;
  });
  const m1Plays = allPlays.filter(function (p) {
    return getPlayMode(p) === m1.id;
  });

  if (modes.every(function (m) { return m.id !== state.playbookTab; })) {
    state.playbookTab = m0.id;
  }
  if (state.pdfScope !== 'both' && modes.every(function (m) { return m.id !== state.pdfScope; })) {
    state.pdfScope = state.playbookTab;
  }

  tabPlaybookBtn.textContent = 'Playbook (' + allPlays.length + ')';
  subtabLineoutBtn.dataset.playbookTab = m0.id;
  subtabLineoutBtn.textContent = m0Short + ' (' + m0Plays.length + ')';
  subtabTeamBtn.dataset.playbookTab = m1.id;
  subtabTeamBtn.textContent = m1Short + ' (' + m1Plays.length + ')';

  playbookSubtabs.querySelectorAll('.playbook-subtab').forEach(function (btn) {
    const active = btn.dataset.playbookTab === state.playbookTab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  const scopeBtns = pdfScopeGroup.querySelectorAll('.pdf-scope-btn');
  if (scopeBtns[0]) {
    scopeBtns[0].dataset.scope = m0.id;
    scopeBtns[0].textContent = m0Short;
  }
  if (scopeBtns[1]) {
    scopeBtns[1].dataset.scope = m1.id;
    scopeBtns[1].textContent = m1Short;
  }
  if (scopeBtns[2]) {
    scopeBtns[2].dataset.scope = 'both';
    scopeBtns[2].textContent = 'Unificado';
  }
  scopeBtns.forEach(function (btn) {
    btn.classList.toggle('active', btn.dataset.scope === state.pdfScope);
  });

  exportPhaseGroup.querySelectorAll('.pdf-scope-btn').forEach(function (btn) {
    btn.classList.toggle('active', btn.dataset.exportPhase === state.exportPhaseFilter);
  });

  const activeModeMeta = modes.find(function (m) { return m.id === state.playbookTab; }) || m0;
  const activeModeShort = activeModeMeta.label.split('·')[0].split('(')[0].trim();
  const modePlays = state.playbookTab === m1.id ? m1Plays : m0Plays;
  const attackCount = modePlays.filter(function (p) {
    return getPlayPhase(p) === 'attack';
  }).length;
  const defenseCount = modePlays.filter(function (p) {
    return getPlayPhase(p) === 'defense';
  }).length;

  filterPhaseAllBtn.textContent = 'Todas (' + modePlays.length + ')';
  filterPhaseAttackBtn.textContent = 'Ataque (' + attackCount + ')';
  filterPhaseDefenseBtn.textContent = 'Defensa (' + defenseCount + ')';
  playbookPhaseFilter.querySelectorAll('.phase-filter-btn').forEach(function (btn) {
    btn.classList.toggle('active', btn.dataset.filterPhase === state.playbookPhaseFilter);
  });

  const availableFolders = getAllAvailableFoldersForSport(sport, allPlays);
  if (folderSuggestionsList) {
    folderSuggestionsList.innerHTML = '';
    availableFolders.forEach(function (fname) {
      const opt = document.createElement('option');
      opt.value = fname;
      folderSuggestionsList.appendChild(opt);
    });
  }

  if (
    state.playbookFolderFilter !== '__all__' &&
    state.playbookFolderFilter !== '__none__' &&
    availableFolders.indexOf(state.playbookFolderFilter) === -1
  ) {
    state.playbookFolderFilter = '__all__';
  }

  if (playbookFoldersBar) {
    playbookFoldersBar.innerHTML = '';
    const countAll = allPlays.length;
    const countNone = allPlays.filter(function (p) { return !normalizeFolderName(p && p.folder); }).length;

    const addFolderChip = function (key, label, count) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'folder-chip-btn' + (state.playbookFolderFilter === key ? ' active' : '');
      btn.textContent = label + ' (' + count + ')';
      btn.addEventListener('click', function () {
        state.playbookFolderFilter = key;
        renderPlaybookList();
      });
      playbookFoldersBar.appendChild(btn);
    };

    addFolderChip('__all__', 'Todas', countAll);
    if (countNone > 0 && availableFolders.length > 0) {
      addFolderChip('__none__', 'Sin carpeta', countNone);
    }
    availableFolders.forEach(function (fname) {
      const cnt = allPlays.filter(function (p) { return normalizeFolderName(p && p.folder) === fname; }).length;
      addFolderChip(fname, '📁 ' + fname, cnt);
    });
  }

  if (playbookFolderActionsRow) {
    const isCustomSelected =
      state.playbookFolderFilter !== '__all__' && state.playbookFolderFilter !== '__none__';
    playbookFolderActionsRow.classList.toggle('is-hidden', !isCustomSelected || !editable);
    if (isCustomSelected && activeFolderLabel) {
      activeFolderLabel.textContent = 'Carpeta: ' + state.playbookFolderFilter;
    }
  }

  const allTagsSet = new Set();
  allPlays.forEach(function (p) {
    if (Array.isArray(p && p.tags)) {
      p.tags.forEach(function (t) {
        const clean = String(t || '').trim();
        if (clean) allTagsSet.add(clean);
      });
    }
  });
  const allTags = Array.from(allTagsSet).sort(function (a, b) {
    return a.localeCompare(b, 'es');
  });
  if (state.playbookTagFilter && allTags.indexOf(state.playbookTagFilter) === -1) {
    state.playbookTagFilter = '';
  }
  if (playbookTagsBar) {
    playbookTagsBar.innerHTML = '';
    playbookTagsBar.classList.toggle('is-hidden', allTags.length === 0);
    allTags.slice(0, 14).forEach(function (tag) {
      const tbtn = document.createElement('button');
      tbtn.type = 'button';
      tbtn.className = 'tag-filter-btn' + (state.playbookTagFilter === tag ? ' active' : '');
      tbtn.textContent = '#' + tag;
      tbtn.addEventListener('click', function () {
        state.playbookTagFilter = state.playbookTagFilter === tag ? '' : tag;
        renderPlaybookList();
      });
      playbookTagsBar.appendChild(tbtn);
    });
  }

  // Cleanup stale session selections
  const validIdSet = new Set(allPlays.map(function (p) { return p.id; }));
  Array.from(sessionSelectedIds).forEach(function (sid) {
    if (!validIdSet.has(sid)) sessionSelectedIds.delete(sid);
  });
  if (trainingSessionCard) {
    trainingSessionCard.classList.toggle('is-hidden', sessionSelectedIds.size === 0);
  }
  if (sessionSelectedCount) {
    sessionSelectedCount.textContent =
      sessionSelectedIds.size + (sessionSelectedIds.size === 1 ? ' elegida' : ' elegidas');
  }

  const searchQuery = String(state.playbookSearch || '').trim().toLowerCase();
  const baseByMode = modePlays;
  const phaseFiltered =
    state.playbookPhaseFilter === 'all'
      ? baseByMode
      : baseByMode.filter(function (p) {
          return getPlayPhase(p) === state.playbookPhaseFilter;
        });

  const plays = phaseFiltered.filter(function (p) {
    const pFolder = normalizeFolderName(p && p.folder);
    if (state.playbookFolderFilter === '__none__' && pFolder) return false;
    if (
      state.playbookFolderFilter !== '__all__' &&
      state.playbookFolderFilter !== '__none__' &&
      pFolder !== state.playbookFolderFilter
    ) {
      return false;
    }
    if (state.playbookTagFilter) {
      const pTags = Array.isArray(p && p.tags) ? p.tags : [];
      if (pTags.indexOf(state.playbookTagFilter) === -1) return false;
    }
    if (searchQuery) {
      const hay = [
        p && p.name,
        p && p.notes,
        pFolder,
        Array.isArray(p && p.tags) ? p.tags.join(' ') : ''
      ]
        .join(' ')
        .toLowerCase();
      if (hay.indexOf(searchQuery) === -1) return false;
    }
    return true;
  });

  const phaseSuffix =
    state.playbookPhaseFilter === 'attack'
      ? ' · Ataque'
      : state.playbookPhaseFilter === 'defense'
        ? ' · Defensa'
        : '';
  const folderSuffix =
    state.playbookFolderFilter === '__none__'
      ? ' · Sin carpeta'
      : state.playbookFolderFilter !== '__all__'
        ? ' · ' + state.playbookFolderFilter
        : '';
  playbookMetaCount.textContent =
    (plays.length === 1 ? '1 jugada ' : plays.length + ' jugadas ') + 'en ' + activeModeShort + phaseSuffix + folderSuffix;

  playbookList.innerHTML = '';

  if (plays.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    if (searchQuery || state.playbookFolderFilter !== '__all__' || state.playbookTagFilter) {
      empty.textContent = 'No se encontraron jugadas con los filtros activos.';
    } else if (state.playbookPhaseFilter !== 'all' && modePlays.length > 0) {
      empty.textContent =
        'No hay jugadas de ' +
        (state.playbookPhaseFilter === 'defense' ? 'Defensa' : 'Ataque') +
        ' en ' +
        activeModeShort +
        '.';
    } else {
      empty.textContent =
        'No hay jugadas guardadas en ' +
        sportMeta.name +
        ' · ' +
        activeModeShort +
        '. Guardá la jugada actual o importá un archivo, imagen o PDF.';
    }
    playbookList.appendChild(empty);
    return;
  }

  plays.forEach(function (play, idx) {
    const playPhase = getPlayPhase(play);
    const card = document.createElement('div');
    card.className = 'play-item' + (state.activePlayId === play.id ? ' is-active' : '');
    card.dataset.playId = play.id;

    const topRow = document.createElement('div');
    topRow.className = 'play-item-top';

    const dragHandle = document.createElement('button');
    dragHandle.type = 'button';
    dragHandle.className = 'drag-handle';
    dragHandle.title =
      !editable
        ? 'Solo los entrenadores pueden reordenar jugadas del club'
        : plays.length > 1
          ? 'Arrastrá para mover esta jugada al lugar deseado'
          : 'Agregá más jugadas para reordenar';
    dragHandle.setAttribute('aria-label', 'Arrastrar jugada ' + (play.name || idx + 1));
    dragHandle.disabled = !editable || plays.length <= 1;
    dragHandle.innerHTML =
      '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">' +
      '<circle cx="5.5" cy="3.5" r="1.25"></circle>' +
      '<circle cx="10.5" cy="3.5" r="1.25"></circle>' +
      '<circle cx="5.5" cy="8" r="1.25"></circle>' +
      '<circle cx="10.5" cy="8" r="1.25"></circle>' +
      '<circle cx="5.5" cy="12.5" r="1.25"></circle>' +
      '<circle cx="10.5" cy="12.5" r="1.25"></circle>' +
      '</svg>';
    dragHandle.addEventListener('pointerdown', function (e) {
      if (!editable) return;
      startPlaybookDrag(e, idx);
    });

    const info = document.createElement('div');
    info.className = 'play-item-info';

    const titleRow = document.createElement('div');
    titleRow.className = 'play-item-title-row';

    const title = document.createElement('div');
    title.className = 'play-item-title';
    title.textContent = idx + 1 + '. ' + (play.name || 'Jugada sin título');

    const phaseBadge = document.createElement('span');
    phaseBadge.className = 'play-phase-tag ' + (playPhase === 'defense' ? 'is-defense' : 'is-attack');
    phaseBadge.textContent = playPhase === 'defense' ? 'Defensa' : 'Ataque';

    titleRow.appendChild(title);
    titleRow.appendChild(phaseBadge);

    const meta = document.createElement('div');
    meta.className = 'play-item-meta';
    const stepCount = Array.isArray(play.steps) ? play.steps.length : 0;
    const pModeObj = modes.find(function (m) {
      return m.id === getPlayMode(play);
    });
    const modeLabel =
      sport === 'rugby'
        ? play.mode === 'team'
          ? 'Equipo · Células'
          : 'Hilera ' + (play.lineCount || 5)
        : pModeObj
          ? pModeObj.label.split('·')[0].trim()
          : sportMeta.name;
    const dateStr = play.updatedAt
      ? new Date(play.updatedAt).toLocaleDateString('es-AR', {
          day: '2-digit',
          month: 'short'
        })
      : '';
    meta.textContent =
      modeLabel +
      ' · ' +
      stepCount +
      (stepCount === 1 ? ' paso' : ' pasos') +
      (dateStr ? ' · ' + dateStr : '');

    info.appendChild(titleRow);
    info.appendChild(meta);

    const pFolderName = normalizeFolderName(play && play.folder);
    const pTagsList = Array.isArray(play && play.tags) ? play.tags.filter(Boolean) : [];
    if (pFolderName || pTagsList.length > 0) {
      const folderLine = document.createElement('div');
      folderLine.className = 'play-item-folder-line';
      const chunks = [];
      if (pFolderName) chunks.push('📁 ' + pFolderName);
      if (pTagsList.length > 0) chunks.push(pTagsList.map(function (t) { return '#' + t; }).join(' '));
      folderLine.textContent = chunks.join(' · ');
      info.appendChild(folderLine);
    }

    const sessionCheck = document.createElement('input');
    sessionCheck.type = 'checkbox';
    sessionCheck.className = 'play-session-check';
    sessionCheck.checked = sessionSelectedIds.has(play.id);
    sessionCheck.title = 'Incluir en Hoja de entrenamiento PDF';
    sessionCheck.setAttribute('aria-label', 'Incluir ' + (play.name || 'jugada') + ' en hoja de entrenamiento');
    sessionCheck.addEventListener('change', function () {
      if (sessionCheck.checked) {
        sessionSelectedIds.add(play.id);
      } else {
        sessionSelectedIds.delete(play.id);
      }
      if (trainingSessionCard) {
        trainingSessionCard.classList.toggle('is-hidden', sessionSelectedIds.size === 0);
      }
      if (sessionSelectedCount) {
        sessionSelectedCount.textContent =
          sessionSelectedIds.size + (sessionSelectedIds.size === 1 ? ' elegida' : ' elegidas');
      }
    });

    const orderBox = document.createElement('div');
    orderBox.className = 'play-item-order';

    const upBtn = document.createElement('button');
    upBtn.type = 'button';
    upBtn.className = 'icon-btn';
    upBtn.textContent = '↑';
    upBtn.title = 'Subir jugada en el orden';
    upBtn.disabled = !editable || idx === 0;
    upBtn.addEventListener('click', function () {
      if (idx === 0 || !editable) return;
      if (reorderPlaybookSubsetByIds(state.playbookTab, play.id, plays[idx - 1].id)) {
        renderPlaybookList();
      }
    });

    const downBtn = document.createElement('button');
    downBtn.type = 'button';
    downBtn.className = 'icon-btn';
    downBtn.textContent = '↓';
    downBtn.title = 'Bajar jugada en el orden';
    downBtn.disabled = !editable || idx === plays.length - 1;
    downBtn.addEventListener('click', function () {
      if (idx >= plays.length - 1 || !editable) return;
      if (reorderPlaybookSubsetByIds(state.playbookTab, play.id, plays[idx + 1].id)) {
        renderPlaybookList();
      }
    });

    orderBox.appendChild(upBtn);
    orderBox.appendChild(downBtn);
    topRow.appendChild(sessionCheck);
    topRow.appendChild(dragHandle);
    topRow.appendChild(info);
    topRow.appendChild(orderBox);

    const actions = document.createElement('div');
    actions.className = 'play-item-actions';

    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'btn btn-secondary btn-sm';
    loadBtn.textContent = state.activePlayId === play.id ? 'Recargar' : 'Cargar';
    loadBtn.addEventListener('click', function () {
      pendingDeleteId = null;
      confirmIfDirty('cargar otra jugada', function () {
        loadPlayIntoBoard(play);
        showToast('Jugada cargada: ' + (play.name || 'Sin título'));
      });
    });

    const pngBtn = document.createElement('button');
    pngBtn.type = 'button';
    pngBtn.className = 'btn btn-ghost btn-sm';
    pngBtn.textContent = 'PNG';
    pngBtn.title = 'Descargar secuencia completa como imagen PNG';
    pngBtn.addEventListener('click', function () {
      exportPlaySequenceAsPng(play);
    });

    const gifBtn = document.createElement('button');
    gifBtn.type = 'button';
    gifBtn.className = 'btn btn-ghost btn-sm';
    gifBtn.textContent = 'GIF';
    gifBtn.title =
      stepCount < 2
        ? 'Necesita al menos 2 pasos para generar GIF'
        : hasPaidExportPrivilege()
          ? 'Descargar secuencia animada como GIF'
          : 'Disponible desde Entrenador Pro';
    if (stepCount < 2) {
      gifBtn.disabled = true;
    }
    gifBtn.addEventListener('click', function () {
      if (!enforcePaidExportOrPrompt('La exportación GIF')) return;
      exportPlaySequenceAsGif(play, gifBtn);
    });

    const videoBtn = document.createElement('button');
    videoBtn.type = 'button';
    videoBtn.className = 'btn btn-ghost btn-sm';
    videoBtn.textContent = 'Video';
    videoBtn.title = stepCount < 2 ? 'Necesita al menos 2 pasos para generar Video MP4' : 'Descargar video MP4 animado con narración';
    if (stepCount < 2) videoBtn.disabled = true;
    videoBtn.addEventListener('click', function () {
      exportPlayAsVideo(play, videoBtn);
    });

    const audioBtn = document.createElement('button');
    audioBtn.type = 'button';
    audioBtn.className = 'btn btn-ghost btn-sm';
    audioBtn.textContent = 'Audio';
    audioBtn.title = 'Descargar narración de esta jugada en audio (.mp4)';
    audioBtn.addEventListener('click', function () {
      exportPlayAsAudio(play, audioBtn);
    });

    const linkBtn = document.createElement('button');
    linkBtn.type = 'button';
    linkBtn.className = 'btn btn-ghost btn-sm';
    linkBtn.textContent = 'Link';
    linkBtn.title = 'Copiar enlace web para compartir esta jugada';
    linkBtn.addEventListener('click', function () {
      copyPlayShareLink(play);
    });

    actions.appendChild(loadBtn);
    actions.appendChild(pngBtn);
    actions.appendChild(gifBtn);
    actions.appendChild(videoBtn);
    actions.appendChild(audioBtn);
    actions.appendChild(linkBtn);

    if (editable) {
      const dupBtn = document.createElement('button');
      dupBtn.type = 'button';
      dupBtn.className = 'btn btn-ghost btn-sm';
      dupBtn.textContent = 'Duplicar';
      dupBtn.title = 'Crear una copia editable de esta jugada';
      dupBtn.addEventListener('click', function () {
        duplicatePlaybookItem(play);
      });
      actions.appendChild(dupBtn);
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      const isConfirming = pendingDeleteId === play.id;
      delBtn.className = isConfirming ? 'btn btn-danger-ghost btn-sm' : 'btn btn-ghost btn-sm';
      delBtn.textContent = isConfirming ? 'Confirmar borrado' : 'Borrar';
      delBtn.addEventListener('click', function () {
        if (pendingDeleteId !== play.id) {
          pendingDeleteId = play.id;
          renderPlaybookList();
          return;
        }
        pendingDeleteId = null;
        if (isCloudSyncActive() && window.PizarraCloud) {
          cloudSession.cloudPlays = (cloudSession.cloudPlays || []).filter(function (p) {
            return p.id !== play.id;
          });
          if (state.activePlayId === play.id) {
            state.activePlayId = null;
          }
          renderPlaybookList();
          syncPlayAckSubscription();
          window.PizarraCloud.deletePlay(play.id).then(
            function () {
              showToast('Jugada eliminada de la nube');
            },
            function () {
              showToast('No se pudo eliminar de la nube');
            }
          );
        } else {
          const updated = loadPlaybookFromStorage().filter(function (p) {
            return p.id !== play.id;
          });
          savePlaybookToStorage(updated);
          if (state.activePlayId === play.id) {
            state.activePlayId = null;
          }
          renderPlaybookList();
          showToast('Jugada eliminada del Playbook');
        }
      });
      actions.appendChild(delBtn);

      if (isConfirming) {
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'btn btn-ghost btn-sm';
        cancelBtn.textContent = 'Cancelar';
        cancelBtn.addEventListener('click', function () {
          pendingDeleteId = null;
          renderPlaybookList();
        });
        actions.appendChild(cancelBtn);
      }
    }

    card.appendChild(topRow);
    card.appendChild(actions);
    playbookList.appendChild(card);
  });
}

function updateUI() {
  clubNameInput.value = state.clubName || '';
  renderClubLogoPreview();
  playNameInput.value = state.name;
  if (playFolderInput) playFolderInput.value = normalizeFolderName(state.folder);
  if (playTagsInput) playTagsInput.value = formatTagsInput(state.tags);
  playNotesInput.value = state.notes;
  renderPhaseControl();
  updateHeaderMeta();
  renderModeAndToolbar();
  renderCarrierButtons();
  renderSteps();
  if (state.sport === 'rugby' && state.mode === 'team') {
    renderCelulas();
  }
  if (rugbySquadManager) {
    const fbVar =
      state.sport === 'football'
        ? getFootballTeamSize(state.formationId, state.bluePlayers && state.bluePlayers.length)
        : null;
    rugbySquadManager.setActiveSport(state.sport, fbVar);
    rugbySquadManager.render();
  }
  renderPlaybookList();
  updateHistoryButtons();
  updateCloudUI();
  updateBillingUI();
  updatePlayAckUI();
}

function switchSport(nextSportId, bypassLock) {
  const targetSport = SPORTS_CATALOG[nextSportId] ? nextSportId : 'rugby';
  if (!bypassLock && cloudSession.user && !canSwitchAllSports()) {
    const lockedSport = getAssignedSportForSession();
    if (lockedSport && targetSport !== lockedSport) {
      if (sportSelect) sportSelect.value = lockedSport;
      showToast('Tu cuenta usa solo ' + getSportMeta(lockedSport).name + '. El Plan Club habilita los 7 deportes.');
      return;
    }
  }
  if (state.sport === targetSport && state.steps.length > 0) return;
  stopPlayback(true);
  state.sport = targetSport;
  saveSportToStorage(targetSport);
  ensureSportSeeded(targetSport);
  pendingDeleteId = null;

  const sportPlays = getActivePlaybookPlays().filter(function (p) {
    return getPlaySport(p) === targetSport;
  });
  if (sportPlays.length > 0) {
    loadPlayIntoBoard(sportPlays[0]);
  } else {
    createBlankPlay(getDefaultSportMode(targetSport), 'attack');
  }
  if (!bypassLock) {
    showToast('Deporte activo: ' + getSportMeta(targetSport).name);
  }
}

function loadPlayIntoBoard(play) {
  stopPlayback(true);
  const sport = getPlaySport(play);
  const isRugby = sport === 'rugby';
  state.sport = sport;
  saveSportToStorage(sport);
  state.mode = getPlayMode(play);
  state.phase = getPlayPhase(play);
  state.defenseZone = getPlayDefenseZone(play);
  const availForms = getSportFormations(sport, state.mode);
  state.formationId = (play && play.formationId) || (availForms[0] ? availForms[0].id : '');
  state.playbookTab = state.mode;
  if (state.pdfScope !== 'both') {
    state.pdfScope = state.mode;
  }
  state.activePlayId = play.id || null;
  state.name = play.name || 'Jugada cargada';
  state.folder = normalizeFolderName(play.folder);
  state.tags = Array.isArray(play.tags) ? play.tags.map(function (t) { return String(t || '').trim(); }).filter(Boolean).slice(0, 10) : [];
  state.notes = play.notes || '';
  state.lineCount = isRugby
    ? Math.min(7, Math.max(3, Number(play.lineCount) || 5))
    : Math.min(22, Math.max(1, Number(play.lineCount) || 11));
  state.showRival = play.showRival !== false;
  state.onlyCelulas = isRugby ? Boolean(play.onlyCelulas) : false;
  state.teamColor = sanitizeHexColor(play.teamColor, DEFAULT_TEAM_COLOR);
  state.rivalColor = sanitizeHexColor(play.rivalColor, DEFAULT_RIVAL_COLOR);

  let defaultReds;
  let defaultBlues;
  if (isRugby) {
    defaultReds =
      state.mode === 'team'
        ? buildTeamRedDefense(state.phase)
        : buildRedFormation(state.lineCount, state.phase);
    defaultBlues =
      state.mode === 'team'
        ? buildTeamXVFormation(state.phase)
        : buildBlueFormation(state.lineCount, state.phase);
    if (state.mode === 'team') {
      state.celulas = Array.isArray(play.celulas) && play.celulas.length > 0 ? clone(play.celulas) : buildDefaultCelulas();
    } else {
      state.celulas = [];
    }
  } else {
    const defOpts = getFootballDefenseOpts(sport, state.phase, state.defenseZone);
    defaultReds = buildSportRedFormation(sport, state.mode, state.phase, state.formationId, defOpts);
    defaultBlues = buildSportBlueFormation(sport, state.mode, state.phase, state.formationId, defOpts);
    state.celulas = [];
  }

  const fallbackRedPlayers =
    Array.isArray(play.redPlayers) && play.redPlayers.length > 0
      ? clone(play.redPlayers)
      : defaultReds;

  const fallbackPlayers =
    Array.isArray(play.bluePlayers) && play.bluePlayers.length > 0
      ? clone(play.bluePlayers)
      : defaultBlues;

  let fallbackBall;
  if (play.ball && typeof play.ball === 'object') {
    fallbackBall = clone(play.ball);
  } else if (isRugby) {
    fallbackBall =
      state.mode === 'team'
        ? state.phase === 'defense'
          ? { mode: 'free', playerId: null, x: 385, y: 245 }
          : { mode: 'player', playerId: '9', x: 380, y: 415 }
        : state.phase === 'defense'
          ? { mode: 'free', playerId: null, x: 60, y: LINE_OF_TOUCH_Y }
          : { mode: 'player', playerId: '2', x: 60, y: LINE_OF_TOUCH_Y };
  } else {
    const c = fallbackPlayers[Math.max(0, Math.floor(fallbackPlayers.length / 2))];
    fallbackBall =
      state.phase === 'defense' || !c
        ? { mode: 'free', playerId: null, x: 500, y: 310 }
        : { mode: 'player', playerId: c.id, x: c.x, y: c.y };
  }

  if (Array.isArray(play.steps) && play.steps.length > 0) {
    state.steps = play.steps.map(function (s) {
      return {
        id: s.id || uid(),
        text: String(s.text || ''),
        bluePlayers:
          Array.isArray(s.bluePlayers) && s.bluePlayers.length > 0
            ? clone(s.bluePlayers)
            : clone(fallbackPlayers),
        redPlayers:
          Array.isArray(s.redPlayers) && s.redPlayers.length > 0
            ? clone(s.redPlayers)
            : clone(fallbackRedPlayers),
        ball: s.ball && typeof s.ball === 'object' ? clone(s.ball) : clone(fallbackBall),
        strokes: Array.isArray(s.strokes) ? clone(s.strokes).slice(0, 60) : []
      };
    });
  } else {
    state.steps = [
      {
        id: uid(),
        text: 'Formación inicial',
        bluePlayers: fallbackPlayers,
        redPlayers: fallbackRedPlayers,
        ball: fallbackBall,
        strokes: []
      }
    ];
  }

  state.activeStepIndex = 0;
  state.bluePlayers = clone(state.steps[0].bluePlayers);
  state.redPlayers = clone(state.steps[0].redPlayers);
  state.ball = clone(state.steps[0].ball);

  if (state.sport !== 'rugby' || state.mode !== 'team') {
    const activeDeckTab = document.querySelector('.deck-tab.active');
    if (activeDeckTab && activeDeckTab.dataset.tab === 'celulas') {
      activateDeckTab('play');
    }
  }

  resetHistoryStack();
  syncPlayAckSubscription();
  updateUI();
  renderCanvas();
  markPlayClean();
  scheduleLiveSessionPush();
}

function serializeCurrentPlay(forceNewId) {
  syncActiveStepFromBoard();
  const id = forceNewId || !state.activePlayId ? uid() : state.activePlayId;
  const phaseTag = state.phase === 'defense' ? 'Defensa' : 'Ataque';
  const sportName = getSportMeta(state.sport).name;
  const fallbackName =
    state.sport === 'rugby'
      ? state.mode === 'team'
        ? 'Jugada Equipo XV (' + phaseTag + ')'
        : 'Jugada Line-Out ' + state.lineCount + ' (' + phaseTag + ')'
      : 'Jugada ' + sportName + ' (' + phaseTag + ')';
  return {
    id: id,
    sport: state.sport || 'rugby',
    formationId: state.formationId || '',
    mode: state.mode,
    phase: state.phase,
    defenseZone: getPlayDefenseZone(state),
    name: (state.name || '').trim() || fallbackName,
    folder: normalizeFolderName(state.folder),
    tags: Array.isArray(state.tags) ? state.tags.slice(0, 10) : [],
    notes: state.notes || '',
    lineCount: state.lineCount,
    showRival: state.showRival,
    onlyCelulas: state.onlyCelulas,
    teamColor: sanitizeHexColor(state.teamColor, DEFAULT_TEAM_COLOR),
    rivalColor: sanitizeHexColor(state.rivalColor, DEFAULT_RIVAL_COLOR),
    celulas: state.sport === 'rugby' && state.mode === 'team' ? clone(state.celulas) : [],
    bluePlayers: clone(state.bluePlayers),
    redPlayers: clone(state.redPlayers),
    ball: clone(state.ball),
    steps: clone(state.steps),
    updatedAt: new Date().toISOString()
  };
}

function saveCurrentPlay(forceNew) {
  if (!canEditActivePlaybook()) {
    showToast('Tenés acceso solo lectura como jugador en este club');
    return;
  }
  if (cloudSession.user && !cloudSession.user.emailVerified) {
    openCloudModal();
    showToast('Verificá tu correo electrónico para guardar jugadas en la nube');
    return;
  }
  const plays = getActivePlaybookPlays();
  const entry = serializeCurrentPlay(forceNew);
  const idx = plays.findIndex(function (p) {
    return p.id === entry.id;
  });

  if (isCloudSyncActive() && window.PizarraCloud) {
    if (isTrialExpired() || isPlanPausedOrEnded()) {
      showToast('Tu período de prueba o plan venció. Elegí un plan para seguir guardando en la nube.');
      openBillingModal('pro');
      return;
    }
    const isCreatingNew = idx < 0 || Boolean(forceNew);
    const cloudLimit = getCloudPlayLimit();
    if (isCreatingNew && cloudLimit < Infinity && plays.length >= cloudLimit) {
      showToast('La prueba gratis permite hasta ' + cloudLimit + ' jugadas en la nube. Pasate a Entrenador Pro para guardar ilimitadas.');
      openBillingModal('pro');
      return;
    }
    let minOrder = 0;
    plays.forEach(function (p, i) {
      const ord = typeof p.order === 'number' ? p.order : i;
      if (ord < minOrder) minOrder = ord;
    });
    entry.order = idx >= 0 && !forceNew && typeof plays[idx].order === 'number' ? plays[idx].order : minOrder - 1;

    if (idx >= 0 && !forceNew) {
      plays[idx] = entry;
    } else {
      plays.unshift(entry);
    }
    cloudSession.cloudPlays = plays;
    state.activePlayId = entry.id;
    state.name = entry.name;
    state.playbookTab = state.mode;
    if (state.playbookPhaseFilter !== 'all' && state.playbookPhaseFilter !== state.phase) {
      state.playbookPhaseFilter = 'all';
    }
    if (state.pdfScope !== 'both') {
      state.pdfScope = state.mode;
    }
    syncPlayAckSubscription();
    updateUI();
    markPlayClean();
    window.PizarraCloud.savePlay(entry).then(
      function () {
        showToast(
          (forceNew ? 'Guardada como nueva en la nube (' : 'Sincronizada en ') +
            (cloudSession.activeClubId ? 'Club' : 'tu nube') +
            ' · ' +
            (state.phase === 'defense' ? 'Defensa' : 'Ataque') +
            (forceNew ? ')' : '')
        );
      },
      function () {
        showToast('No se pudo guardar la jugada en la nube');
      }
    );
    return;
  }

  if (idx >= 0 && !forceNew) {
    plays[idx] = entry;
  } else {
    plays.unshift(entry);
  }

  state.activePlayId = entry.id;
  state.name = entry.name;
  state.playbookTab = state.mode;
  if (state.playbookPhaseFilter !== 'all' && state.playbookPhaseFilter !== state.phase) {
    state.playbookPhaseFilter = 'all';
  }
  if (state.pdfScope !== 'both') {
    state.pdfScope = state.mode;
  }
  savePlaybookToStorage(plays);
  updateUI();
  markPlayClean();
  showToast(
    (forceNew ? 'Guardada como nueva en ' : 'Jugada guardada en ') +
      getSportMeta(state.sport).name +
      ' · ' +
      (state.phase === 'defense' ? 'Defensa' : 'Ataque')
  );
}

// Event Listeners
if (boardModeTabs) {
  boardModeTabs.addEventListener('click', function (e) {
    const tab = e.target.closest('.mode-tab');
    if (!tab || !tab.dataset.mode) return;
    switchBoardMode(tab.dataset.mode, false);
  });
}

if (sportSelect) {
  sportSelect.addEventListener('change', function () {
    const nextSp = sportSelect.value;
    if (nextSp === state.sport) return;
    confirmIfDirty('cambiar de deporte', function () {
      switchSport(nextSp);
    });
    if (isPlayDirty()) {
      sportSelect.value = state.sport;
    }
  });
}

if (footballSizeGroup) {
  footballSizeGroup.addEventListener('click', function (e) {
    const btn = e.target.closest('.seg-btn');
    if (!btn || !btn.dataset.fbSize || state.sport !== 'football') return;
    const targetSize = Number(btn.dataset.fbSize);
    const avail = getSportFormations('football', state.mode);
    const match =
      avail.find(function (f) {
        return Number(f.teamSize || getFootballTeamSize(f.id)) === targetSize;
      }) || avail[0];
    if (!match) return;
    stopPlayback(true);
    pushUndoSnapshot();
    state.formationId = match.id;
    const defOpts = getFootballDefenseOpts('football', state.phase, state.defenseZone);
    state.bluePlayers = buildSportBlueFormation('football', state.mode, state.phase, state.formationId, defOpts);
    state.redPlayers = buildSportRedFormation('football', state.mode, state.phase, state.formationId, defOpts);
    state.lineCount = Math.max(1, state.bluePlayers.length);
    const carrier = state.bluePlayers[Math.max(0, Math.floor(state.bluePlayers.length / 2))];
    state.ball =
      state.phase === 'defense'
        ? getDefaultFootballDefenseBall(state.mode, state.defenseZone)
        : !carrier
          ? { mode: 'free', playerId: null, x: 500, y: 310 }
          : { mode: 'player', playerId: carrier.id, x: carrier.x, y: carrier.y };
    syncActiveStepFromBoard();
    renderModeAndToolbar();
    updateHeaderMeta();
    renderSteps();
    renderCarrierButtons();
    renderCanvas();
    if (rugbySquadManager && typeof rugbySquadManager.setFootballVariant === 'function') {
      rugbySquadManager.setFootballVariant(targetSize);
    }
    scheduleLiveSessionPush();
    showToast('Fútbol ajustado a ' + targetSize + 'v' + targetSize + ' (' + targetSize + ' jugadores por equipo)');
  });
}

if (btnApplyFormation && formationSelect) {
  btnApplyFormation.addEventListener('click', function () {
    if (state.sport === 'rugby') return;
    stopPlayback(true);
    pushUndoSnapshot();
    state.formationId = formationSelect.value || '';
    const defOpts = getFootballDefenseOpts(state.sport, state.phase, state.defenseZone);
    state.bluePlayers = buildSportBlueFormation(state.sport, state.mode, state.phase, state.formationId, defOpts);
    state.redPlayers = buildSportRedFormation(state.sport, state.mode, state.phase, state.formationId, defOpts);
    state.lineCount = Math.max(1, state.bluePlayers.length);
    const carrier = state.bluePlayers[Math.max(0, Math.floor(state.bluePlayers.length / 2))];
    state.ball =
      isGoalDefenseSport(state.sport) && state.phase === 'defense'
        ? getDefaultFootballDefenseBall(state.mode, state.defenseZone)
        : state.phase === 'defense' || !carrier
          ? { mode: 'free', playerId: null, x: 500, y: 310 }
          : { mode: 'player', playerId: carrier.id, x: carrier.x, y: carrier.y };
    syncActiveStepFromBoard();
    renderModeAndToolbar();
    updateHeaderMeta();
    renderSteps();
    renderCarrierButtons();
    renderCanvas();
    scheduleLiveSessionPush();
    showToast('Formación acomodada');
  });
}

playPhaseGroup.addEventListener('click', function (e) {
  const btn = e.target.closest('.phase-btn');
  if (!btn || !btn.dataset.phase) return;
  const nextPhase = btn.dataset.phase === 'defense' ? 'defense' : 'attack';
  if (state.phase === nextPhase) return;
  pushUndoSnapshot();
  state.phase = nextPhase;
  if (state.sport === 'rugby') {
    state.redPlayers =
      state.mode === 'team'
        ? buildTeamRedDefense(state.phase)
        : buildRedFormation(state.lineCount, state.phase);
  } else if (isGoalDefenseSport(state.sport)) {
    const defOpts = getFootballDefenseOpts(state.sport, state.phase, state.defenseZone);
    state.bluePlayers = buildSportBlueFormation(state.sport, state.mode, state.phase, state.formationId, defOpts);
    state.redPlayers = buildSportRedFormation(state.sport, state.mode, state.phase, state.formationId, defOpts);
    if (state.phase === 'defense') {
      state.ball = getDefaultFootballDefenseBall(state.mode, state.defenseZone);
    } else {
      const carrier = state.bluePlayers[Math.max(0, Math.floor(state.bluePlayers.length / 2))];
      state.ball = carrier
        ? { mode: 'player', playerId: carrier.id, x: carrier.x, y: carrier.y }
        : { mode: 'free', playerId: null, x: 500, y: 310 };
    }
    renderCarrierButtons();
  } else {
    state.redPlayers = buildSportRedFormation(state.sport, state.mode, state.phase, state.formationId);
  }
  syncActiveStepFromBoard();
  renderPhaseControl();
  updateHeaderMeta();
  renderCanvas();
  scheduleLiveSessionPush();
});

if (defenseZoneGroup) {
  defenseZoneGroup.addEventListener('click', function (e) {
    const btn = e.target.closest('.phase-btn');
    if (!btn || !btn.dataset.defZone || !isGoalDefenseSport(state.sport)) return;
    const nextZone = btn.dataset.defZone === 'rival' ? 'rival' : 'own';
    if (state.defenseZone === nextZone && state.phase === 'defense') return;
    pushUndoSnapshot();
    state.phase = 'defense';
    state.defenseZone = nextZone;
    const defOpts = getFootballDefenseOpts(state.sport, 'defense', nextZone);
    state.bluePlayers = buildSportBlueFormation(state.sport, state.mode, 'defense', state.formationId, defOpts);
    state.redPlayers = buildSportRedFormation(state.sport, state.mode, 'defense', state.formationId, defOpts);
    state.ball = getDefaultFootballDefenseBall(state.mode, nextZone);
    syncActiveStepFromBoard();
    renderPhaseControl();
    updateHeaderMeta();
    renderCarrierButtons();
    renderCanvas();
    scheduleLiveSessionPush();
    showToast(
      nextZone === 'rival'
        ? 'Defensa en campo rival · Sin arquero propio'
        : 'Defensa en arco propio · Arquero en el arco'
    );
  });
}

lineCountGroup.addEventListener('click', function (e) {
  const btn = e.target.closest('.seg-btn');
  if (!btn || !btn.dataset.count) return;
  const count = Number(btn.dataset.count);
  pushUndoSnapshot();
  applyFormation(count, false);
  scheduleLiveSessionPush();
  showToast('Formación ajustada a ' + count + ' jugadores en hilera');
});

btnDistributeEven.addEventListener('click', distributeLineOutEvenly);

btnResetFormation.addEventListener('click', function () {
  pushUndoSnapshot();
  applyFormation(state.lineCount, false);
  scheduleLiveSessionPush();
  showToast('Formación base acomodada');
});

btnTeamFilterMode.addEventListener('click', function () {
  pushUndoSnapshot();
  state.onlyCelulas = !state.onlyCelulas;
  renderModeAndToolbar();
  renderCarrierButtons();
  renderCanvas();
  scheduleLiveSessionPush();
});

btnTeamResetXV.addEventListener('click', function () {
  stopPlayback(true);
  pushUndoSnapshot();
  state.bluePlayers = buildTeamXVFormation(state.phase);
  state.redPlayers = buildTeamRedDefense(state.phase);
  syncActiveStepFromBoard();
  renderSteps();
  renderCanvas();
  scheduleLiveSessionPush();
  showToast('Formación base XV acomodada');
});

btnToggleRival.addEventListener('click', function () {
  pushUndoSnapshot();
  state.showRival = !state.showRival;
  updateHeaderMeta();
  renderModeAndToolbar();
  renderCanvas();
  scheduleLiveSessionPush();
});

btnUndo.addEventListener('click', undoAction);
btnRedo.addEventListener('click', redoAction);

btnAddCelula.addEventListener('click', function () {
  pushUndoSnapshot();
  const colorObj = CELULA_COLORS[state.celulas.length % CELULA_COLORS.length];
  state.celulas.push({
    id: uid(),
    name: 'Célula ' + (state.celulas.length + 1),
    color: colorObj.hex,
    visible: true,
    playerIds: []
  });
  renderCelulas();
  scheduleLiveSessionPush();
});

playNameInput.addEventListener('input', function () {
  state.name = playNameInput.value;
  updateHeaderMeta();
  updatePlaybackUI();
  scheduleLiveSessionPush();
});

if (playFolderInput) {
  playFolderInput.addEventListener('input', function () {
    state.folder = normalizeFolderName(playFolderInput.value);
    updateUnsavedIndicator();
  });
}

if (playTagsInput) {
  playTagsInput.addEventListener('input', function () {
    state.tags = parseTagsInput(playTagsInput.value);
    updateUnsavedIndicator();
  });
}

playNotesInput.addEventListener('input', function () {
  state.notes = playNotesInput.value;
  updateUnsavedIndicator();
  scheduleLiveSessionPush();
});

function addNewStepFromCurrent(text) {
  stopPlayback(true);
  pushUndoSnapshot();
  syncActiveStepFromBoard();
  const stepNumber = state.steps.length + 1;
  const label = (text || '').trim() || 'Movimiento paso ' + stepNumber;
  const newStep = createStepSnapshot(label);
  state.steps.push(newStep);
  newStepInput.value = '';
  selectStep(state.steps.length - 1, false);
  showToast('Paso ' + stepNumber + ' creado: mové las fichas en la cancha');
}

btnAddStep.addEventListener('click', function () {
  addNewStepFromCurrent(newStepInput.value);
});

newStepInput.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') {
    e.preventDefault();
    addNewStepFromCurrent(newStepInput.value);
  }
});

btnInsertCarrierStep.addEventListener('click', function () {
  let carrierLabel = 'Pelota libre en cancha';
  if (state.ball.mode === 'player' && state.ball.playerId) {
    carrierLabel = 'Pelota en #' + state.ball.playerId;
  }
  const existing = newStepInput.value.trim();
  addNewStepFromCurrent(existing ? existing + ' (' + carrierLabel + ')' : carrierLabel);
});

btnPrevStep.addEventListener('click', function () {
  if (state.activeStepIndex > 0) {
    selectStep(state.activeStepIndex - 1, false);
  }
});

btnNextStep.addEventListener('click', function () {
  if (state.activeStepIndex < state.steps.length - 1) {
    selectStep(state.activeStepIndex + 1, false);
  }
});

btnPlaySequence.addEventListener('click', startPlayback);
btnExportGif.addEventListener('click', function () {
  if (!enforcePaidExportOrPrompt('La exportación GIF')) return;
  exportPlaySequenceAsGif(serializeCurrentPlay(false), btnExportGif);
});
if (btnExportVideo) {
  btnExportVideo.addEventListener('click', function () {
    exportPlayAsVideo(serializeCurrentPlay(false), btnExportVideo);
  });
}
if (btnTopbarExportVideo) {
  btnTopbarExportVideo.addEventListener('click', function () {
    exportPlayAsVideo(serializeCurrentPlay(false), btnExportVideo || btnTopbarExportVideo);
  });
}
if (btnExportAudio) {
  btnExportAudio.addEventListener('click', function () {
    exportPlayAsAudio(serializeCurrentPlay(false), btnExportAudio);
  });
}

document.querySelectorAll('.deck-tab').forEach(function (tab) {
  tab.addEventListener('click', function () {
    activateDeckTab(tab.dataset.tab);
  });
});

btnSavePlay.addEventListener('click', function () {
  saveCurrentPlay(false);
});

btnSaveAsNew.addEventListener('click', function () {
  saveCurrentPlay(true);
});

btnNewPlay.addEventListener('click', function () {
  confirmIfDirty('crear una jugada nueva', function () {
    createBlankPlay(state.mode, state.phase);
    activateDeckTab('play');
    showToast('Nueva jugada creada desde cero');
  });
});

btnQuickNewPlay.addEventListener('click', function () {
  confirmIfDirty('crear una jugada nueva', function () {
    createBlankPlay(state.mode, state.phase);
    showToast('Nueva jugada creada desde cero');
  });
});

clubNameInput.addEventListener('input', function () {
  state.clubName = clubNameInput.value;
  saveClubNameToStorage(state.clubName);
  scheduleCloudClubSettingsSync();
});

btnUploadLogo.addEventListener('click', function () {
  clubLogoInput.value = '';
  clubLogoInput.click();
});

clubLogoInput.addEventListener('change', function (e) {
  const file = e.target.files && e.target.files[0];
  if (file) {
    processLogoFile(file);
  }
});

btnRemoveLogo.addEventListener('click', function () {
  state.clubLogo = '';
  saveClubLogoToStorage('');
  renderClubLogoPreview();
  scheduleCloudClubSettingsSync();
  showToast('Logo eliminado');
});

playbookSubtabs.addEventListener('click', function (e) {
  const btn = e.target.closest('.playbook-subtab');
  if (!btn || !btn.dataset.playbookTab) return;
  pendingDeleteId = null;
  state.playbookTab = btn.dataset.playbookTab;
  if (state.pdfScope !== 'both') {
    state.pdfScope = state.playbookTab;
  }
  renderPlaybookList();
});

playbookPhaseFilter.addEventListener('click', function (e) {
  const btn = e.target.closest('.phase-filter-btn');
  if (!btn || !btn.dataset.filterPhase) return;
  pendingDeleteId = null;
  state.playbookPhaseFilter = btn.dataset.filterPhase;
  renderPlaybookList();
});

pdfScopeGroup.addEventListener('click', function (e) {
  const btn = e.target.closest('.pdf-scope-btn');
  if (!btn || !btn.dataset.scope) return;
  state.pdfScope = btn.dataset.scope;
  renderPlaybookList();
});

exportPhaseGroup.addEventListener('click', function (e) {
  const btn = e.target.closest('.pdf-scope-btn');
  if (!btn || !btn.dataset.exportPhase) return;
  state.exportPhaseFilter = btn.dataset.exportPhase;
  renderPlaybookList();
});

btnExportPdf.addEventListener('click', function () {
  if (!enforcePaidExportOrPrompt('El Playbook PDF')) return;
  exportPlaybookAsPdf(btnExportPdf);
});

btnExportPlaybookGif.addEventListener('click', function () {
  if (!enforcePaidExportOrPrompt('La exportación GIF del Playbook')) return;
  exportPlaybookAsGif(btnExportPlaybookGif);
});

btnExportJson.addEventListener('click', function () {
  const sport = state.sport || 'rugby';
  const plays = getActivePlaybookPlays().filter(function (p) {
    return getPlaySport(p) === sport;
  });
  const payload = {
    app: 'Táctika Pizarra Multi-Deporte',
    version: 6,
    sport: sport,
    club: state.clubName || '',
    clubLogo: state.clubLogo || '',
    exportedAt: new Date().toISOString(),
    plays: plays
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = slugifyName((state.clubName || 'playbook') + '-' + sport) + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Jugadas exportadas correctamente');
});

let importMediaBusy = false;

const mediaImportState = {
  stage: 'choose',
  file: null,
  fileName: '',
  mimeType: '',
  rawBytes: 0,
  isPdf: false,
  pdfDataUrl: '',
  sourceImg: null,
  rotation: 0, // 0, 90, 180, 270
  cropX: 0, // percent trimmed from each side (0..30)
  cropY: 0, // percent trimmed from top & bottom (0..30)
  sentImageDataUrl: '',
  compareOpen: false,
  plays: [],
  selectedFlags: [],
  activePlayIndex: 0,
  activeStepIndex: 0,
  confidence: 'media',
  warnings: []
};

function formatFileSizeCompact(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024) return b + ' B';
  if (b < 1024 * 1024) return Math.round(b / 1024) + ' KB';
  return (b / (1024 * 1024)).toFixed(1) + ' MB';
}

function setImportPlaysStatus(msg, isError) {
  if (!importPlaysStatus) return;
  if (!msg) {
    importPlaysStatus.textContent = '';
    importPlaysStatus.classList.add('is-hidden');
    importPlaysStatus.classList.remove('is-error');
    return;
  }
  importPlaysStatus.textContent = msg;
  importPlaysStatus.classList.remove('is-hidden');
  importPlaysStatus.classList.toggle('is-error', Boolean(isError));
}

function setImportPlaysStage(stage) {
  mediaImportState.stage = stage;
  if (importPlaysModalCard) {
    importPlaysModalCard.setAttribute('data-stage', stage);
  }
  if (importStageChoose) importStageChoose.classList.toggle('is-hidden', stage !== 'choose');
  if (importStagePrepare) importStagePrepare.classList.toggle('is-hidden', stage !== 'prepare');
  if (importStageReview) importStageReview.classList.toggle('is-hidden', stage !== 'review');
}

function setImportPlaysBusy(busy) {
  importMediaBusy = busy;
  if (btnImportFromMedia) btnImportFromMedia.disabled = busy;
  if (btnImportFromCamera) btnImportFromCamera.disabled = busy;
  if (btnImportFromFile) btnImportFromFile.disabled = busy;
  if (btnImportAnalyze) btnImportAnalyze.disabled = busy;
  if (btnImportBackToChoose) btnImportBackToChoose.disabled = busy;
  if (btnImportChangeFile) btnImportChangeFile.disabled = busy;
  if (btnImportRotateLeft) btnImportRotateLeft.disabled = busy;
  if (btnImportRotateRight) btnImportRotateRight.disabled = busy;
  if (btnImportCropReset) btnImportCropReset.disabled = busy;
  if (importCropX) importCropX.disabled = busy;
  if (importCropY) importCropY.disabled = busy;
  if (btnImportCommit) btnImportCommit.disabled = busy;
  if (btnImportTryAnother) btnImportTryAnother.disabled = busy;
}

function resetMediaImportState() {
  mediaImportState.file = null;
  mediaImportState.fileName = '';
  mediaImportState.mimeType = '';
  mediaImportState.rawBytes = 0;
  mediaImportState.isPdf = false;
  mediaImportState.pdfDataUrl = '';
  mediaImportState.sourceImg = null;
  mediaImportState.rotation = 0;
  mediaImportState.cropX = 0;
  mediaImportState.cropY = 0;
  mediaImportState.sentImageDataUrl = '';
  mediaImportState.compareOpen = false;
  mediaImportState.plays = [];
  mediaImportState.selectedFlags = [];
  mediaImportState.activePlayIndex = 0;
  mediaImportState.activeStepIndex = 0;
  mediaImportState.confidence = 'media';
  mediaImportState.warnings = [];
  if (importCropX) importCropX.value = '0';
  if (importCropY) importCropY.value = '0';
  if (importCropXVal) importCropXVal.textContent = '0%';
  if (importCropYVal) importCropYVal.textContent = '0%';
  if (importOriginalImg) importOriginalImg.removeAttribute('src');
  if (importOriginalPane) importOriginalPane.classList.add('is-hidden');
  if (importReviewGrid) importReviewGrid.classList.remove('is-comparing');
}

function openImportPlaysModal() {
  if (!importPlaysModal) {
    if (importJsonInput) {
      importJsonInput.value = '';
      importJsonInput.click();
    }
    return;
  }
  resetMediaImportState();
  setImportPlaysStatus('', false);
  setImportPlaysBusy(false);
  setImportPlaysStage('choose');
  importPlaysModal.classList.remove('is-hidden');
}

function closeImportPlaysModal() {
  if (!importPlaysModal || importMediaBusy) return;
  importPlaysModal.classList.add('is-hidden');
  setImportPlaysStatus('', false);
}

function buildRotatedCropCanvas(img, rotationDeg, cropXPct, cropYPct, maxDim) {
  const rad = ((rotationDeg % 360) + 360) % 360;
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const rotatedW = rad === 90 || rad === 270 ? srcH : srcW;
  const rotatedH = rad === 90 || rad === 270 ? srcW : srcH;

  const rotCanvas = document.createElement('canvas');
  rotCanvas.width = rotatedW;
  rotCanvas.height = rotatedH;
  const rctx = rotCanvas.getContext('2d');
  rctx.fillStyle = '#ffffff';
  rctx.fillRect(0, 0, rotatedW, rotatedH);
  rctx.save();
  rctx.translate(rotatedW / 2, rotatedH / 2);
  rctx.rotate((rad * Math.PI) / 180);
  rctx.drawImage(img, -srcW / 2, -srcH / 2, srcW, srcH);
  rctx.restore();

  const fx = Math.min(0.35, Math.max(0, (Number(cropXPct) || 0) / 100));
  const fy = Math.min(0.35, Math.max(0, (Number(cropYPct) || 0) / 100));
  const sx = Math.round(rotatedW * fx);
  const sy = Math.round(rotatedH * fy);
  const sw = Math.max(100, Math.round(rotatedW * (1 - fx * 2)));
  const sh = Math.max(100, Math.round(rotatedH * (1 - fy * 2)));

  let outW = sw;
  let outH = sh;
  if (maxDim && Math.max(outW, outH) > maxDim) {
    const scale = maxDim / Math.max(outW, outH);
    outW = Math.max(1, Math.round(outW * scale));
    outH = Math.max(1, Math.round(outH * scale));
  }
  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const octx = outCanvas.getContext('2d');
  octx.fillStyle = '#ffffff';
  octx.fillRect(0, 0, outW, outH);
  octx.drawImage(rotCanvas, sx, sy, sw, sh, 0, 0, outW, outH);
  return outCanvas;
}

function estimateOptimizedImageSizeLabel() {
  if (!mediaImportState.sourceImg) return '';
  try {
    const c = buildRotatedCropCanvas(
      mediaImportState.sourceImg,
      mediaImportState.rotation,
      mediaImportState.cropX,
      mediaImportState.cropY,
      1600
    );
    const dataUrl = c.toDataURL('image/jpeg', 0.82);
    const b64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : dataUrl;
    const estBytes = Math.floor((b64.length * 3) / 4);
    return (
      'Original: ' +
      formatFileSizeCompact(mediaImportState.rawBytes) +
      ' → Optimizada: ~' +
      formatFileSizeCompact(estBytes) +
      ' (' +
      c.width +
      '×' +
      c.height +
      ')'
    );
  } catch {
    return 'Original: ' + formatFileSizeCompact(mediaImportState.rawBytes);
  }
}

function renderImportPreparePreview() {
  if (!importPrepareCanvas || !mediaImportState.sourceImg) return;
  const img = mediaImportState.sourceImg;
  const rad = ((mediaImportState.rotation % 360) + 360) % 360;
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const rotatedW = rad === 90 || rad === 270 ? srcH : srcW;
  const rotatedH = rad === 90 || rad === 270 ? srcW : srcH;

  const maxPreview = 720;
  const scale = Math.min(1, maxPreview / Math.max(rotatedW, rotatedH));
  const cw = Math.max(120, Math.round(rotatedW * scale));
  const ch = Math.max(120, Math.round(rotatedH * scale));
  importPrepareCanvas.width = cw;
  importPrepareCanvas.height = ch;

  const pctx = importPrepareCanvas.getContext('2d');
  pctx.fillStyle = '#0f172a';
  pctx.fillRect(0, 0, cw, ch);
  pctx.save();
  pctx.translate(cw / 2, ch / 2);
  pctx.rotate((rad * Math.PI) / 180);
  pctx.drawImage(img, (-srcW * scale) / 2, (-srcH * scale) / 2, srcW * scale, srcH * scale);
  pctx.restore();

  const fx = Math.min(0.35, Math.max(0, mediaImportState.cropX / 100));
  const fy = Math.min(0.35, Math.max(0, mediaImportState.cropY / 100));
  if (fx > 0 || fy > 0) {
    const rx = cw * fx;
    const ry = ch * fy;
    const rw = cw * (1 - fx * 2);
    const rh = ch * (1 - fy * 2);
    pctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
    pctx.fillRect(0, 0, cw, ry);
    pctx.fillRect(0, ry + rh, cw, ch - (ry + rh));
    pctx.fillRect(0, ry, rx, rh);
    pctx.fillRect(rx + rw, ry, cw - (rx + rw), rh);
    pctx.save();
    pctx.strokeStyle = '#38bdf8';
    pctx.lineWidth = 2;
    pctx.setLineDash([6, 4]);
    pctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
    pctx.restore();
  }

  if (importPrepareSizeInfo) {
    importPrepareSizeInfo.textContent = estimateOptimizedImageSizeLabel();
  }
}

function handleSelectedMediaFile(file) {
  if (!file) return;
  const lower = String(file.name || '').toLowerCase();
  const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');
  const isImage =
    /^image\/(png|jpeg|jpg|webp)$/i.test(file.type || '') ||
    /\.(png|jpe?g|webp)$/i.test(lower);

  if (!isPdf && !isImage) {
    setImportPlaysStatus('Formato no soportado. Subí una foto PNG, JPG, WEBP o un archivo PDF.', true);
    return;
  }
  // Allow larger camera photos for images since we compress client-side before sending
  const maxRawBytes = isPdf ? 10 * 1024 * 1024 : 20 * 1024 * 1024;
  if (file.size > maxRawBytes) {
    setImportPlaysStatus(
      isPdf
        ? 'El PDF supera el máximo permitido de 10 MB.'
        : 'La imagen supera el máximo permitido de 20 MB.',
      true
    );
    return;
  }

  setImportPlaysStatus('', false);
  mediaImportState.file = file;
  mediaImportState.fileName = file.name || (isPdf ? 'jugada.pdf' : 'foto-pizarra.jpg');
  mediaImportState.rawBytes = file.size;
  mediaImportState.isPdf = isPdf;
  mediaImportState.mimeType = isPdf
    ? 'application/pdf'
    : file.type && file.type.startsWith('image/')
      ? file.type
      : lower.endsWith('.png')
        ? 'image/png'
        : lower.endsWith('.webp')
          ? 'image/webp'
          : 'image/jpeg';
  mediaImportState.rotation = 0;
  mediaImportState.cropX = 0;
  mediaImportState.cropY = 0;
  if (importCropX) importCropX.value = '0';
  if (importCropY) importCropY.value = '0';
  if (importCropXVal) importCropXVal.textContent = '0%';
  if (importCropYVal) importCropYVal.textContent = '0%';
  if (importPrepareFileName) importPrepareFileName.textContent = mediaImportState.fileName;

  if (isPdf) {
    mediaImportState.sourceImg = null;
    if (importImageEditor) importImageEditor.classList.add('is-hidden');
    if (importPdfCard) importPdfCard.classList.remove('is-hidden');
    if (importPrepareSizeInfo) {
      importPrepareSizeInfo.textContent = 'PDF · ' + formatFileSizeCompact(file.size);
    }
    const reader = new FileReader();
    reader.onload = function () {
      mediaImportState.pdfDataUrl = typeof reader.result === 'string' ? reader.result : '';
      setImportPlaysStage('prepare');
    };
    reader.onerror = function () {
      setImportPlaysStatus('No se pudo leer el archivo PDF seleccionado.', true);
    };
    reader.readAsDataURL(file);
    return;
  }

  const reader = new FileReader();
  reader.onload = function () {
    const dataUrl = typeof reader.result === 'string' ? reader.result : '';
    const img = new Image();
    img.onload = function () {
      mediaImportState.sourceImg = img;
      if (importPdfCard) importPdfCard.classList.add('is-hidden');
      if (importImageEditor) importImageEditor.classList.remove('is-hidden');
      setImportPlaysStage('prepare');
      renderImportPreparePreview();
    };
    img.onerror = function () {
      setImportPlaysStatus('No se pudo abrir la imagen. Probá con otro archivo PNG, JPG o WEBP.', true);
    };
    img.src = dataUrl;
  };
  reader.onerror = function () {
    setImportPlaysStatus('No se pudo leer la imagen seleccionada.', true);
  };
  reader.readAsDataURL(file);
}

function populateImportModeOptions(sport, currentMode) {
  if (!importEditMode) return;
  importEditMode.innerHTML = '';
  const opts =
    sport === 'rugby'
      ? [
          { value: 'lineout', label: 'Line-out' },
          { value: 'team', label: 'Equipo XV' }
        ]
      : [
          { value: 'full', label: 'Cancha completa' },
          { value: 'half', label: 'Media cancha' }
        ];
  opts.forEach(function (o) {
    const optEl = document.createElement('option');
    optEl.value = o.value;
    optEl.textContent = o.label;
    importEditMode.appendChild(optEl);
  });
  const valid = opts.some(function (o) {
    return o.value === currentMode;
  });
  importEditMode.value = valid ? currentMode : opts[0].value;
}

function getActiveReviewedPlay() {
  return mediaImportState.plays[mediaImportState.activePlayIndex] || null;
}

function renderImportReviewCanvas() {
  const pl = getActiveReviewedPlay();
  if (!pl || !importReviewCanvas) return;
  const normalized = normalizePlayContext(pl);
  const stepIdx = Math.min(
    Math.max(0, mediaImportState.activeStepIndex),
    Math.max(0, normalized.steps.length - 1)
  );
  const step = normalized.steps[stepIdx] || normalized.steps[0];
  const rctx = importReviewCanvas.getContext('2d');
  rctx.clearRect(0, 0, importReviewCanvas.width, importReviewCanvas.height);
  drawPitchScene(rctx, {
    playContext: normalized,
    exportMode: true,
    overridePlayers: step.bluePlayers,
    overrideReds: step.redPlayers,
    overrideBall: step.ball,
    overrideStepIndex: stepIdx
  });
}

function syncImportEditFields() {
  const pl = getActiveReviewedPlay();
  if (!pl) return;
  if (importEditName) importEditName.value = pl.name || '';
  if (importEditSport) importEditSport.value = pl.sport || state.sport || 'football';
  populateImportModeOptions(pl.sport || 'football', pl.mode || 'full');
  if (importEditPhase) importEditPhase.value = pl.phase === 'defense' ? 'defense' : 'attack';
  const showDefZone = isGoalDefenseSport(pl.sport) && pl.phase === 'defense';
  if (importEditDefenseZoneWrap) {
    importEditDefenseZoneWrap.classList.toggle('is-hidden', !showDefZone);
  }
  if (importEditDefenseZone) {
    importEditDefenseZone.value = pl.defenseZone === 'rival' ? 'rival' : 'own';
  }
}

function renderImportReviewPlaysList() {
  if (!importPlaysList) return;
  importPlaysList.innerHTML = '';
  const plays = mediaImportState.plays;
  if (plays.length <= 1) {
    importPlaysList.classList.add('is-hidden');
    return;
  }
  importPlaysList.classList.remove('is-hidden');
  plays.forEach(function (pl, idx) {
    const row = document.createElement('div');
    row.className = 'import-play-chip' + (idx === mediaImportState.activePlayIndex ? ' is-active' : '');

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = Boolean(mediaImportState.selectedFlags[idx]);
    cb.setAttribute('aria-label', 'Incluir ' + (pl.name || 'jugada'));
    cb.addEventListener('change', function (e) {
      e.stopPropagation();
      mediaImportState.selectedFlags[idx] = cb.checked;
      updateImportCommitButtonLabel();
    });

    const labelBtn = document.createElement('button');
    labelBtn.type = 'button';
    labelBtn.className = 'import-play-chip-btn';
    labelBtn.textContent = pl.name || 'Jugada ' + (idx + 1);
    labelBtn.addEventListener('click', function () {
      mediaImportState.activePlayIndex = idx;
      mediaImportState.activeStepIndex = 0;
      renderImportReviewUI();
    });

    row.appendChild(cb);
    row.appendChild(labelBtn);
    importPlaysList.appendChild(row);
  });
}

function renderImportReviewStepsBar() {
  if (!importReviewStepsBar) return;
  const pl = getActiveReviewedPlay();
  const steps = pl && Array.isArray(pl.steps) ? pl.steps : [];
  importReviewStepsBar.innerHTML = '';
  if (steps.length <= 1) {
    importReviewStepsBar.classList.add('is-hidden');
    return;
  }
  importReviewStepsBar.classList.remove('is-hidden');
  steps.forEach(function (st, idx) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'import-step-pill' + (idx === mediaImportState.activeStepIndex ? ' is-active' : '');
    b.textContent = 'Paso ' + (idx + 1);
    b.title = st && st.text ? st.text : '';
    b.addEventListener('click', function () {
      mediaImportState.activeStepIndex = idx;
      renderImportReviewStepsBar();
      renderImportReviewCanvas();
    });
    importReviewStepsBar.appendChild(b);
  });
}

function updateImportCommitButtonLabel() {
  if (!btnImportCommit) return;
  const count = mediaImportState.selectedFlags.filter(Boolean).length;
  btnImportCommit.disabled = importMediaBusy || count === 0;
  btnImportCommit.textContent =
    count === 0
      ? 'Seleccioná al menos 1 jugada'
      : count === 1
        ? 'Guardar 1 jugada en el Playbook'
        : 'Guardar ' + count + ' jugadas en el Playbook';
}

function renderImportReviewUI() {
  const total = mediaImportState.plays.length;
  if (importReviewSummary) {
    const confLabel =
      mediaImportState.confidence === 'alta'
        ? 'Precisión alta'
        : mediaImportState.confidence === 'baja'
          ? 'Revisar posiciones'
          : 'Precisión media';
    importReviewSummary.textContent =
      (total === 1 ? '1 jugada detectada' : total + ' jugadas detectadas') + ' · ' + confLabel;
  }
  if (importReviewWarnings) {
    const warns = mediaImportState.warnings || [];
    if (warns.length > 0) {
      importReviewWarnings.textContent = 'Nota: ' + warns.join(' · ');
      importReviewWarnings.classList.remove('is-hidden');
    } else {
      importReviewWarnings.textContent = '';
      importReviewWarnings.classList.add('is-hidden');
    }
  }
  const hasOriginalImg = Boolean(mediaImportState.sentImageDataUrl);
  if (btnImportToggleCompare) {
    btnImportToggleCompare.classList.toggle('is-hidden', !hasOriginalImg);
    btnImportToggleCompare.textContent = mediaImportState.compareOpen ? 'Ocultar original' : 'Ver original';
  }
  if (importOriginalImg && hasOriginalImg) {
    importOriginalImg.src = mediaImportState.sentImageDataUrl;
  }
  if (importOriginalPane) {
    importOriginalPane.classList.toggle('is-hidden', !hasOriginalImg || !mediaImportState.compareOpen);
  }
  if (importReviewGrid) {
    importReviewGrid.classList.toggle('is-comparing', hasOriginalImg && mediaImportState.compareOpen);
  }
  renderImportReviewPlaysList();
  syncImportEditFields();
  renderImportReviewStepsBar();
  renderImportReviewCanvas();
  updateImportCommitButtonLabel();
}

function mirrorActiveImportedPlay() {
  const pl = getActiveReviewedPlay();
  if (!pl) return;
  const flipList = function (arr) {
    if (!Array.isArray(arr)) return;
    arr.forEach(function (p) {
      if (p && typeof p.x === 'number') {
        p.x = Math.round(Math.max(55, Math.min(945, 1000 - p.x)));
      }
    });
  };
  const flipBall = function (b) {
    if (b && typeof b.x === 'number') {
      b.x = Math.round(Math.max(55, Math.min(945, 1000 - b.x)));
    }
  };
  flipList(pl.bluePlayers);
  flipList(pl.redPlayers);
  flipBall(pl.ball);
  if (Array.isArray(pl.steps)) {
    pl.steps.forEach(function (st) {
      flipList(st.bluePlayers);
      flipList(st.redPlayers);
      flipBall(st.ball);
    });
  }
  renderImportReviewCanvas();
}

async function runMediaImportAnalysis() {
  if (!mediaImportState.file || importMediaBusy) return;
  setImportPlaysBusy(true);

  let payloadDataUrl = '';
  let payloadMime = mediaImportState.mimeType;

  try {
    if (mediaImportState.isPdf) {
      setImportPlaysStatus('Preparando PDF para lectura táctica…', false);
      payloadDataUrl = mediaImportState.pdfDataUrl;
      payloadMime = 'application/pdf';
      mediaImportState.sentImageDataUrl = '';
    } else if (mediaImportState.sourceImg) {
      setImportPlaysStatus('Optimizando imagen (redimensionando y comprimiendo)…', false);
      const optimizedCanvas = buildRotatedCropCanvas(
        mediaImportState.sourceImg,
        mediaImportState.rotation,
        mediaImportState.cropX,
        mediaImportState.cropY,
        1600
      );
      payloadDataUrl = optimizedCanvas.toDataURL('image/jpeg', 0.82);
      payloadMime = 'image/jpeg';
      mediaImportState.sentImageDataUrl = payloadDataUrl;
    } else {
      setImportPlaysBusy(false);
      setImportPlaysStatus('No se encontró un archivo válido para analizar.', true);
      return;
    }

    setImportPlaysStatus('Leyendo posiciones y movimientos en la cancha…', false);

    const headers = { 'Content-Type': 'application/json' };
    try {
      if (window.PizarraCloud && typeof window.PizarraCloud.getIdToken === 'function') {
        const token = await window.PizarraCloud.getIdToken();
        if (token) headers.Authorization = 'Bearer ' + token;
      }
    } catch {
      // Optional auth header; fallback to IP rate limit on server
    }

    const resp = await fetch('/api/plays/import-media', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({
        data: payloadDataUrl,
        mimeType: payloadMime,
        fileName: mediaImportState.fileName,
        sport: state.sport || 'football',
        mode: state.mode || 'full',
        phase: state.phase || 'attack',
        defenseZone: getPlayDefenseZone(state)
      })
    });

    const json = await resp.json().catch(function () {
      return null;
    });

    if (!resp.ok || !json || !Array.isArray(json.plays) || json.plays.length === 0) {
      setImportPlaysBusy(false);
      setImportPlaysStatus(
        (json && json.error) ||
          'No se pudo interpretar el archivo. Probá recortar más la cancha o usar una foto más nítida.',
        true
      );
      return;
    }

    mediaImportState.plays = json.plays;
    mediaImportState.selectedFlags = json.plays.map(function () {
      return true;
    });
    mediaImportState.activePlayIndex = 0;
    mediaImportState.activeStepIndex = 0;
    mediaImportState.compareOpen = false;
    mediaImportState.confidence = (json.meta && json.meta.confidence) || 'media';
    mediaImportState.warnings = (json.meta && Array.isArray(json.meta.warnings) && json.meta.warnings) || [];

    setImportPlaysBusy(false);
    setImportPlaysStatus('', false);
    setImportPlaysStage('review');
    renderImportReviewUI();
  } catch {
    setImportPlaysBusy(false);
    setImportPlaysStatus('No hubo conexión para analizar el archivo. Volvé a intentar en unos segundos.', true);
  }
}

function commitImportedPlays(importedPlays, sourceLabel) {
  if (!Array.isArray(importedPlays) || importedPlays.length === 0) {
    showToast('No se encontraron jugadas importables');
    return;
  }
  const current = getActivePlaybookPlays();
  const existingIds = new Set(
    current.map(function (p) {
      return p.id;
    })
  );
  const prepared = [];
  importedPlays.forEach(function (item) {
    if (!item || typeof item !== 'object') return;
    const clean = clone(item);
    if (!clean.id || existingIds.has(clean.id)) {
      clean.id = uid();
    }
    existingIds.add(clean.id);
    clean.sport = clean.sport && SPORTS_CATALOG[clean.sport] ? clean.sport : state.sport || 'rugby';
    clean.name = String(clean.name || 'Jugada importada');
    clean.lineCount = Math.min(22, Math.max(1, Number(clean.lineCount) || 5));
    current.unshift(clean);
    prepared.push(clean);
  });
  if (prepared.length === 0) {
    showToast('No se encontraron jugadas importables');
    return;
  }

  const countText =
    prepared.length +
    (prepared.length === 1 ? ' jugada ' : ' jugadas ') +
    (sourceLabel || 'importadas');

  if (isCloudSyncActive() && canEditActivePlaybook() && window.PizarraCloud) {
    window.PizarraCloud.uploadLocalPlaysToCloud(prepared).then(
      function () {
        updateUI();
        loadPlayIntoBoard(prepared[0]);
        setImportPlaysBusy(false);
        closeImportPlaysModal();
        showToast(countText + ' en la nube');
      },
      function () {
        setImportPlaysBusy(false);
        setImportPlaysStatus('No se pudieron guardar las jugadas importadas en la nube.', true);
      }
    );
  } else {
    savePlaybookToStorage(current);
    updateUI();
    loadPlayIntoBoard(prepared[0]);
    setImportPlaysBusy(false);
    closeImportPlaysModal();
    showToast(countText);
  }
}

btnImportJson.addEventListener('click', function () {
  openImportPlaysModal();
});

if (btnCloseImportPlaysModal) {
  btnCloseImportPlaysModal.addEventListener('click', closeImportPlaysModal);
}
if (importPlaysModal) {
  importPlaysModal.addEventListener('click', function (e) {
    if (e.target === importPlaysModal) closeImportPlaysModal();
  });
}
if (btnImportFromFile && importJsonInput) {
  btnImportFromFile.addEventListener('click', function () {
    importJsonInput.value = '';
    importJsonInput.click();
  });
}
if (btnImportFromMedia && importMediaInput) {
  btnImportFromMedia.addEventListener('click', function () {
    importMediaInput.value = '';
    importMediaInput.click();
  });
}
if (btnImportFromCamera && importCameraInput) {
  btnImportFromCamera.addEventListener('click', function () {
    importCameraInput.value = '';
    importCameraInput.click();
  });
}
if (importMediaDropzone && importMediaInput) {
  importMediaDropzone.addEventListener('click', function () {
    if (importMediaBusy) return;
    importMediaInput.value = '';
    importMediaInput.click();
  });
  importMediaDropzone.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (importMediaBusy) return;
      importMediaInput.value = '';
      importMediaInput.click();
    }
  });
  ['dragenter', 'dragover'].forEach(function (evName) {
    importMediaDropzone.addEventListener(evName, function (e) {
      e.preventDefault();
      e.stopPropagation();
      importMediaDropzone.classList.add('is-dragover');
    });
  });
  ['dragleave', 'drop'].forEach(function (evName) {
    importMediaDropzone.addEventListener(evName, function (e) {
      e.preventDefault();
      e.stopPropagation();
      importMediaDropzone.classList.remove('is-dragover');
    });
  });
  importMediaDropzone.addEventListener('drop', function (e) {
    if (importMediaBusy) return;
    const files = e.dataTransfer && e.dataTransfer.files;
    if (files && files[0]) handleSelectedMediaFile(files[0]);
  });
}

if (btnImportChangeFile && importMediaInput) {
  btnImportChangeFile.addEventListener('click', function () {
    if (importMediaBusy) return;
    importMediaInput.value = '';
    importMediaInput.click();
  });
}
if (btnImportBackToChoose) {
  btnImportBackToChoose.addEventListener('click', function () {
    if (importMediaBusy) return;
    setImportPlaysStatus('', false);
    setImportPlaysStage('choose');
  });
}
if (btnImportRotateLeft) {
  btnImportRotateLeft.addEventListener('click', function () {
    mediaImportState.rotation = (mediaImportState.rotation + 270) % 360;
    renderImportPreparePreview();
  });
}
if (btnImportRotateRight) {
  btnImportRotateRight.addEventListener('click', function () {
    mediaImportState.rotation = (mediaImportState.rotation + 90) % 360;
    renderImportPreparePreview();
  });
}
if (btnImportCropReset) {
  btnImportCropReset.addEventListener('click', function () {
    mediaImportState.cropX = 0;
    mediaImportState.cropY = 0;
    if (importCropX) importCropX.value = '0';
    if (importCropY) importCropY.value = '0';
    if (importCropXVal) importCropXVal.textContent = '0%';
    if (importCropYVal) importCropYVal.textContent = '0%';
    renderImportPreparePreview();
  });
}
if (importCropX) {
  importCropX.addEventListener('input', function () {
    mediaImportState.cropX = Number(importCropX.value) || 0;
    if (importCropXVal) importCropXVal.textContent = mediaImportState.cropX + '%';
    renderImportPreparePreview();
  });
}
if (importCropY) {
  importCropY.addEventListener('input', function () {
    mediaImportState.cropY = Number(importCropY.value) || 0;
    if (importCropYVal) importCropYVal.textContent = mediaImportState.cropY + '%';
    renderImportPreparePreview();
  });
}
if (btnImportAnalyze) {
  btnImportAnalyze.addEventListener('click', function () {
    runMediaImportAnalysis();
  });
}
if (btnImportToggleCompare) {
  btnImportToggleCompare.addEventListener('click', function () {
    mediaImportState.compareOpen = !mediaImportState.compareOpen;
    renderImportReviewUI();
  });
}
if (btnImportMirrorPlay) {
  btnImportMirrorPlay.addEventListener('click', mirrorActiveImportedPlay);
}
if (importEditName) {
  importEditName.addEventListener('input', function () {
    const pl = getActiveReviewedPlay();
    if (!pl) return;
    pl.name = importEditName.value;
    const activeChipBtn = importPlaysList && importPlaysList.querySelector('.import-play-chip.is-active .import-play-chip-btn');
    if (activeChipBtn) activeChipBtn.textContent = pl.name || 'Jugada ' + (mediaImportState.activePlayIndex + 1);
  });
}
if (importEditSport) {
  importEditSport.addEventListener('change', function () {
    const pl = getActiveReviewedPlay();
    if (!pl) return;
    pl.sport = importEditSport.value;
    populateImportModeOptions(pl.sport, pl.mode);
    pl.mode = importEditMode ? importEditMode.value : pl.mode;
    const showDefZone = isGoalDefenseSport(pl.sport) && pl.phase === 'defense';
    if (importEditDefenseZoneWrap) importEditDefenseZoneWrap.classList.toggle('is-hidden', !showDefZone);
    renderImportReviewCanvas();
  });
}
if (importEditMode) {
  importEditMode.addEventListener('change', function () {
    const pl = getActiveReviewedPlay();
    if (!pl) return;
    pl.mode = importEditMode.value;
    renderImportReviewCanvas();
  });
}
if (importEditPhase) {
  importEditPhase.addEventListener('change', function () {
    const pl = getActiveReviewedPlay();
    if (!pl) return;
    pl.phase = importEditPhase.value === 'defense' ? 'defense' : 'attack';
    const showDefZone = isGoalDefenseSport(pl.sport) && pl.phase === 'defense';
    if (importEditDefenseZoneWrap) importEditDefenseZoneWrap.classList.toggle('is-hidden', !showDefZone);
    renderImportReviewCanvas();
  });
}
if (importEditDefenseZone) {
  importEditDefenseZone.addEventListener('change', function () {
    const pl = getActiveReviewedPlay();
    if (!pl) return;
    pl.defenseZone = importEditDefenseZone.value === 'rival' ? 'rival' : 'own';
    renderImportReviewCanvas();
  });
}
if (btnImportTryAnother) {
  btnImportTryAnother.addEventListener('click', function () {
    if (importMediaBusy) return;
    resetMediaImportState();
    setImportPlaysStatus('', false);
    setImportPlaysStage('choose');
  });
}
if (btnImportCommit) {
  btnImportCommit.addEventListener('click', function () {
    if (importMediaBusy) return;
    const selected = mediaImportState.plays.filter(function (_pl, idx) {
      return Boolean(mediaImportState.selectedFlags[idx]);
    });
    if (selected.length === 0) {
      setImportPlaysStatus('Seleccioná al menos una jugada para guardar.', true);
      return;
    }
    setImportPlaysBusy(true);
    setImportPlaysStatus('Guardando jugadas en tu Playbook…', false);
    commitImportedPlays(selected, 'replicadas desde archivo');
  });
}

importJsonInput.addEventListener('change', function (e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (evt) {
    try {
      const raw = JSON.parse(String(evt.target.result || ''));
      const incoming = Array.isArray(raw) ? raw : Array.isArray(raw.plays) ? raw.plays : null;
      if (!incoming) {
        setImportPlaysStatus('El archivo seleccionado no contiene jugadas válidas.', true);
        showToast('El archivo no contiene jugadas válidas');
        return;
      }
      if (raw && typeof raw.club === 'string' && raw.club.trim() && !state.clubName.trim()) {
        state.clubName = raw.club.trim();
        saveClubNameToStorage(state.clubName);
        scheduleCloudClubSettingsSync();
      }
      if (raw && typeof raw.clubLogo === 'string' && raw.clubLogo.startsWith('data:image/') && !state.clubLogo) {
        state.clubLogo = raw.clubLogo;
        saveClubLogoToStorage(state.clubLogo);
        scheduleCloudClubSettingsSync();
      }
      const defaultSport = raw && raw.sport && SPORTS_CATALOG[raw.sport] ? raw.sport : state.sport || 'rugby';
      const normalizedIncoming = incoming
        .filter(function (item) {
          return item && typeof item === 'object';
        })
        .map(function (item) {
          const c = clone(item);
          c.sport = c.sport && SPORTS_CATALOG[c.sport] ? c.sport : defaultSport;
          return c;
        });
      commitImportedPlays(normalizedIncoming, 'importadas');
    } catch {
      setImportPlaysStatus('No se pudo leer el archivo. Verificá que sea un respaldo exportado desde Táctika.', true);
      showToast('No se pudo leer el archivo de jugadas');
    }
  };
  reader.readAsText(file);
});

if (importMediaInput) {
  importMediaInput.addEventListener('change', function (e) {
    const file = e.target.files && e.target.files[0];
    if (file) handleSelectedMediaFile(file);
  });
}
if (importCameraInput) {
  importCameraInput.addEventListener('change', function (e) {
    const file = e.target.files && e.target.files[0];
    if (file) handleSelectedMediaFile(file);
  });
}

// URL Hash Sharing (works cleanly on GitHub Pages & any static host)
function encodePlayToHash(playData) {
  const pctx = normalizePlayContext(playData);
  const payload = {
    v: 4,
    sp: pctx.sport || 'rugby',
    fm: pctx.formationId || '',
    m: pctx.mode,
    ph: pctx.phase === 'defense' ? 'd' : 'a',
    n: pctx.name,
    nt: pctx.notes,
    lc: pctx.lineCount,
    sr: pctx.showRival ? 1 : 0,
    oc: pctx.onlyCelulas ? 1 : 0,
    tc: pctx.teamColor || DEFAULT_TEAM_COLOR,
    rc: pctx.rivalColor || DEFAULT_RIVAL_COLOR,
    c: pctx.sport === 'rugby' && pctx.mode === 'team' ? pctx.celulas : undefined,
    s: pctx.steps.map(function (st) {
      return {
        t: st.text,
        bp: (st.bluePlayers || []).map(function (p) {
          return [p.id, p.num, p.role || '', Math.round(p.x), Math.round(p.y)];
        }),
        rp: (st.redPlayers || []).map(function (p) {
          return [p.id, p.num, p.role || '', Math.round(p.x), Math.round(p.y)];
        }),
        b: st.ball,
        st: Array.isArray(st.strokes) && st.strokes.length > 0 ? st.strokes : undefined
      };
    })
  };
  const jsonStr = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(jsonStr);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodePlayFromHash(hashStr) {
  if (!hashStr || hashStr.indexOf('#play=') !== 0) return null;
  try {
    let b64 = hashStr.slice(6).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || !Array.isArray(data.s) || data.s.length === 0) return null;
    const sport = data.sp && SPORTS_CATALOG[data.sp] ? data.sp : 'rugby';
    const allowedModes = getSportModes(sport).map(function (m) {
      return m.id;
    });
    const mode = data.m && allowedModes.indexOf(data.m) !== -1 ? data.m : getDefaultSportMode(sport);
    return {
      id: null,
      sport: sport,
      formationId: String(data.fm || ''),
      mode: mode,
      phase: data.ph === 'd' ? 'defense' : 'attack',
      name: String(data.n || 'Jugada compartida'),
      notes: String(data.nt || ''),
      lineCount: Math.min(22, Math.max(1, Number(data.lc) || 5)),
      showRival: data.sr !== 0,
      onlyCelulas: data.oc === 1,
      teamColor: sanitizeHexColor(data.tc, DEFAULT_TEAM_COLOR),
      rivalColor: sanitizeHexColor(data.rc, DEFAULT_RIVAL_COLOR),
      celulas: Array.isArray(data.c) ? data.c : undefined,
      steps: data.s.map(function (st) {
        return {
          id: uid(),
          text: String(st.t || ''),
          bluePlayers: Array.isArray(st.bp)
            ? st.bp.map(function (arr) {
                return {
                  id: String(arr[0]),
                  num: String(arr[1]),
                  role: String(arr[2] || ''),
                  x: Number(arr[3]) || 0,
                  y: Number(arr[4]) || 0
                };
              })
            : [],
          redPlayers: Array.isArray(st.rp)
            ? st.rp.map(function (arr) {
                return {
                  id: String(arr[0]),
                  num: String(arr[1]),
                  role: String(arr[2] || ''),
                  x: Number(arr[3]) || 0,
                  y: Number(arr[4]) || 0
                };
              })
            : undefined,
          ball: st.b && typeof st.b === 'object' ? st.b : { mode: 'free', playerId: null, x: 300, y: 250 },
          strokes: Array.isArray(st.st) ? st.st.slice(0, 60) : []
        };
      })
    };
  } catch (err) {
    return null;
  }
}

function copyTextFallback(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (err) {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}

function copyPlayShareLink(playData) {
  try {
    const encoded = encodePlayToHash(playData);
    const baseUrl = window.location.href.split('#')[0];
    const shareUrl = baseUrl + '#play=' + encoded;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(
        function () {
          showToast('Enlace de jugada copiado al portapapeles');
        },
        function () {
          if (copyTextFallback(shareUrl)) {
            showToast('Enlace de jugada copiado al portapapeles');
          } else {
            showToast('No se pudo copiar el enlace automáticamente');
          }
        }
      );
    } else if (copyTextFallback(shareUrl)) {
      showToast('Enlace de jugada copiado al portapapeles');
    } else {
      showToast('No se pudo copiar el enlace automáticamente');
    }
  } catch (err) {
    showToast('No se pudo generar el enlace de la jugada');
  }
}

function loadSharedPlayFromHash() {
  const shared = decodePlayFromHash(window.location.hash);
  if (!shared) return false;
  loadPlayIntoBoard(shared);
  showToast('Jugada compartida cargada: ' + shared.name);
  return true;
}

// Live Presentation / Telestrator Mode
let liveState = {
  tool: 'pen',
  color: '#FACC15',
  strokes: [],
  activeStroke: null,
  pointerId: null
};

function resizeLiveCanvasesForDPR() {
  if (!livePitchCanvas || !liveDrawCanvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const targetW = Math.round(W * dpr);
  const targetH = Math.round(H * dpr);
  if (livePitchCanvas.width !== targetW || livePitchCanvas.height !== targetH) {
    livePitchCanvas.width = targetW;
    livePitchCanvas.height = targetH;
  }
  if (liveDrawCanvas.width !== targetW || liveDrawCanvas.height !== targetH) {
    liveDrawCanvas.width = targetW;
    liveDrawCanvas.height = targetH;
  }
}

function redrawLiveStrokes() {
  if (!liveDrawCanvas || !liveDrawCtx) return;
  resizeLiveCanvasesForDPR();
  const dpr = liveDrawCanvas.width / W;
  liveDrawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  liveDrawCtx.clearRect(0, 0, W, H);

  const toDraw = liveState.activeStroke
    ? liveState.strokes.concat([liveState.activeStroke])
    : liveState.strokes;

  toDraw.forEach(function (st) {
    if (!st) return;
    liveDrawCtx.save();
    liveDrawCtx.strokeStyle = st.color || '#FACC15';
    liveDrawCtx.fillStyle = st.color || '#FACC15';
    liveDrawCtx.lineWidth = 4;
    liveDrawCtx.lineCap = 'round';
    liveDrawCtx.lineJoin = 'round';
    liveDrawCtx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    liveDrawCtx.shadowBlur = 4;

    if (st.type === 'arrow' && st.from && st.to) {
      const dx = st.to.x - st.from.x;
      const dy = st.to.y - st.from.y;
      const len = Math.hypot(dx, dy);
      if (len >= 6) {
        const angle = Math.atan2(dy, dx);
        liveDrawCtx.beginPath();
        liveDrawCtx.moveTo(st.from.x, st.from.y);
        liveDrawCtx.lineTo(st.to.x, st.to.y);
        liveDrawCtx.stroke();

        const headLen = 15;
        liveDrawCtx.beginPath();
        liveDrawCtx.moveTo(st.to.x, st.to.y);
        liveDrawCtx.lineTo(
          st.to.x - headLen * Math.cos(angle - Math.PI / 6),
          st.to.y - headLen * Math.sin(angle - Math.PI / 6)
        );
        liveDrawCtx.lineTo(
          st.to.x - headLen * Math.cos(angle + Math.PI / 6),
          st.to.y - headLen * Math.sin(angle + Math.PI / 6)
        );
        liveDrawCtx.closePath();
        liveDrawCtx.fill();
      }
    } else if (st.type === 'pen' && Array.isArray(st.points) && st.points.length > 0) {
      liveDrawCtx.beginPath();
      liveDrawCtx.moveTo(st.points[0].x, st.points[0].y);
      for (let i = 1; i < st.points.length; i++) {
        liveDrawCtx.lineTo(st.points[i].x, st.points[i].y);
      }
      if (st.points.length === 1) {
        liveDrawCtx.lineTo(st.points[0].x + 0.1, st.points[0].y + 0.1);
      }
      liveDrawCtx.stroke();
    }
    liveDrawCtx.restore();
  });
}

function renderLivePitchAndOverlay() {
  if (!livePitchCanvas || !livePitchCtx) return;
  resizeLiveCanvasesForDPR();
  const dpr = livePitchCanvas.width / W;
  livePitchCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  livePitchCtx.clearRect(0, 0, W, H);
  drawPitchScene(livePitchCtx, { exportMode: false });
  redrawLiveStrokes();
  updatePlaybackUI();
}

function setLiveTool(tool) {
  liveState.tool = tool;
  liveToolGroup.querySelectorAll('button').forEach(function (btn) {
    const active = btn.dataset.liveTool === tool;
    btn.className = active ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
  });
  if (liveDrawCanvas) {
    liveDrawCanvas.style.cursor = tool === 'move' ? 'grab' : 'crosshair';
  }
}

function setLiveColor(color) {
  liveState.color = color;
  liveColorGroup.querySelectorAll('.live-color-dot').forEach(function (dot) {
    dot.classList.toggle('active', dot.dataset.liveColor === color);
  });
}

function openLiveMode() {
  liveBoardOverlay.classList.add('open');
  setLiveTool(liveState.tool);
  setLiveColor(liveState.color);
  renderLivePitchAndOverlay();
}

function closeLiveMode() {
  liveBoardOverlay.classList.remove('open');
  liveState.activeStroke = null;
  liveState.pointerId = null;
}

btnLiveMode.addEventListener('click', openLiveMode);
btnCloseLiveMode.addEventListener('click', closeLiveMode);

btnLivePrevStep.addEventListener('click', function () {
  if (state.activeStepIndex > 0) {
    selectStep(state.activeStepIndex - 1, false);
  }
});

btnLiveNextStep.addEventListener('click', function () {
  if (state.activeStepIndex < state.steps.length - 1) {
    selectStep(state.activeStepIndex + 1, false);
  }
});

btnLivePlaySeq.addEventListener('click', startPlayback);

liveToolGroup.addEventListener('click', function (e) {
  const btn = e.target.closest('button[data-live-tool]');
  if (!btn) return;
  setLiveTool(btn.dataset.liveTool);
});

liveColorGroup.addEventListener('click', function (e) {
  const dot = e.target.closest('.live-color-dot');
  if (!dot || !dot.dataset.liveColor) return;
  setLiveColor(dot.dataset.liveColor);
});

btnLiveUndoStroke.addEventListener('click', function () {
  if (isLiveCollabParticipating() && !canWriteLiveCollab()) {
    showToast('Sesión en vivo en modo solo lectura');
    return;
  }
  if (liveState.strokes.length === 0) return;
  liveState.strokes.pop();
  redrawLiveStrokes();
  scheduleLiveSessionPush();
});

btnLiveClearStrokes.addEventListener('click', function () {
  if (isLiveCollabParticipating() && !canWriteLiveCollab()) {
    showToast('Sesión en vivo en modo solo lectura');
    return;
  }
  liveState.strokes = [];
  liveState.activeStroke = null;
  redrawLiveStrokes();
  scheduleLiveSessionPush();
});

liveDrawCanvas.addEventListener('pointerdown', function (e) {
  if (liveState.tool === 'move') {
    beginPitchPointerDown(e, liveDrawCanvas);
    return;
  }
  if (isLiveCollabParticipating() && !canWriteLiveCollab()) {
    showToast('Sesión en vivo en modo solo lectura');
    return;
  }
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  e.preventDefault();
  const pos = getPointerPos(e, liveDrawCanvas);
  liveState.pointerId = e.pointerId;
  try {
    liveDrawCanvas.setPointerCapture(e.pointerId);
  } catch (err) {
    // ignore
  }
  if (liveState.tool === 'arrow') {
    liveState.activeStroke = {
      type: 'arrow',
      color: liveState.color,
      from: { x: pos.x, y: pos.y },
      to: { x: pos.x, y: pos.y }
    };
  } else {
    liveState.activeStroke = {
      type: 'pen',
      color: liveState.color,
      points: [{ x: pos.x, y: pos.y }]
    };
  }
  redrawLiveStrokes();
});

liveDrawCanvas.addEventListener('pointermove', function (e) {
  if (liveState.tool === 'move') {
    movePitchPointer(e, liveDrawCanvas);
    return;
  }
  if (!liveState.activeStroke || e.pointerId !== liveState.pointerId) return;
  const pos = getPointerPos(e, liveDrawCanvas);
  if (liveState.activeStroke.type === 'arrow') {
    liveState.activeStroke.to = { x: pos.x, y: pos.y };
  } else {
    liveState.activeStroke.points.push({ x: pos.x, y: pos.y });
  }
  redrawLiveStrokes();
});

function finishLiveStroke(e) {
  if (liveState.tool === 'move') {
    finishPointer(e, liveDrawCanvas);
    return;
  }
  if (!liveState.activeStroke || e.pointerId !== liveState.pointerId) return;
  try {
    liveDrawCanvas.releasePointerCapture(e.pointerId);
  } catch (err) {
    // ignore
  }
  const completed = liveState.activeStroke;
  if (completed.type === 'pen' && Array.isArray(completed.points) && completed.points.length > 150) {
    const stride = Math.ceil(completed.points.length / 150);
    const thinned = [];
    for (let i = 0; i < completed.points.length; i += stride) {
      thinned.push(completed.points[i]);
    }
    const lastPt = completed.points[completed.points.length - 1];
    if (thinned[thinned.length - 1] !== lastPt) thinned.push(lastPt);
    completed.points = thinned;
  }
  liveState.strokes.push(completed);
  liveState.activeStroke = null;
  liveState.pointerId = null;
  redrawLiveStrokes();
  scheduleLiveSessionPush();
}

liveDrawCanvas.addEventListener('pointerup', finishLiveStroke);
liveDrawCanvas.addEventListener('pointercancel', finishLiveStroke);

// Cloud & Club Sync UI + Collaborative Live Session
let pendingMemberRemoveUid = null;
let pendingSubUserRemoveEmail = null;
let isJoiningPendingInvite = false;
let isCreatingSubUser = false;
let cloudModalActiveTab = 'account'; // 'account' | 'club' | 'share'

function copyTextWithFeedback(text, successMsg) {
  if (!text) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(
      function () {
        showToast(successMsg);
      },
      function () {
        if (copyTextFallback(text)) {
          showToast(successMsg);
        } else {
          showToast('No se pudo copiar automáticamente');
        }
      }
    );
  } else if (copyTextFallback(text)) {
    showToast(successMsg);
  } else {
    showToast('No se pudo copiar automáticamente');
  }
}

function getClubSessionInviteUrl(code, includeLive) {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) return '';
  const baseUrl = window.location.href.split('#')[0];
  return baseUrl + '#club=' + encodeURIComponent(cleanCode) + (includeLive ? '&live=1' : '');
}

function parseClubInviteFromHash(hashStr) {
  if (!hashStr || hashStr.indexOf('#club=') !== 0) return null;
  try {
    const raw = hashStr.slice(1);
    const params = new URLSearchParams(raw);
    const code = String(params.get('club') || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 32);
    if (code.length < 4) return null;
    const live = params.get('live') === '1' || params.get('live') === 'true';
    return { code: code, live: live };
  } catch (err) {
    return null;
  }
}

function clearClubHashFromUrl() {
  try {
    if (window.location.hash && window.location.hash.indexOf('#club=') === 0) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  } catch (err) {
    // ignore
  }
}

function processPendingClubInvite() {
  const parsed = parseClubInviteFromHash(window.location.hash);
  if (parsed) {
    collabState.pendingClubCode = parsed.code;
    collabState.pendingAutoLive = parsed.live;
    if (joinClubCodeInput) {
      joinClubCodeInput.value = parsed.code;
    }
  }

  if (!collabState.pendingClubCode) return false;
  const pendingCode = collabState.pendingClubCode;
  const wantsLive = collabState.pendingAutoLive;

  if (!cloudSession.user || !cloudSession.user.emailVerified) {
    openCloudModal();
    showToast(
      cloudSession.user && !cloudSession.user.emailVerified
        ? 'Confirmá tu correo electrónico para sumarte al club'
        : 'Iniciá sesión con tu correo o Google para sumarte al club'
    );
    return true;
  }

  if (!window.PizarraCloud || isJoiningPendingInvite) return true;
  isJoiningPendingInvite = true;
  window.PizarraCloud
    .joinClubByCode(pendingCode)
    .then(
      function (res) {
        collabState.pendingClubCode = '';
        collabState.pendingAutoLive = false;
        if (wantsLive) {
          collabState.autoJoinLive = true;
          collabState.following = true;
        }
        clearClubHashFromUrl();
        if (joinClubCodeInput) joinClubCodeInput.value = '';
        const roleTxt = res && res.role === 'coach' ? 'Entrenador' : 'Jugador';
        showToast('Te uniste al club ' + ((res && res.clubName) || '') + ' (' + roleTxt + ')');
        if (cloudModal.classList.contains('open')) {
          closeCloudModal();
        }
        syncPresenceNow(false);
      },
      function (err) {
        collabState.pendingClubCode = '';
        collabState.pendingAutoLive = false;
        clearClubHashFromUrl();
        showToast((err && err.message) || 'No se pudo procesar el enlace de invitación del club');
      }
    )
    .finally(function () {
      isJoiningPendingInvite = false;
    });
  return true;
}

function getActiveOnlineMembers() {
  const list = Array.isArray(cloudSession.presenceList) ? cloudSession.presenceList : [];
  const now = Date.now();
  return list.filter(function (item) {
    if (!item || !item.uid) return false;
    if (!item.lastActiveMs) return true;
    return now - item.lastActiveMs <= 180000;
  });
}

function syncPresenceNow(leaving) {
  if (!window.PizarraCloud || !cloudSession.user || !cloudSession.user.emailVerified || !cloudSession.activeClubId) return;
  if (leaving) {
    window.PizarraCloud.clearPresence(cloudSession.activeClubId).catch(function () {
      // ignore
    });
    return;
  }
  const role = canEditActivePlaybook() ? 'coach' : 'player';
  const editingLive = isLiveCollabParticipating();
  window.PizarraCloud.heartbeatPresence(cloudSession.activeClubId, role, editingLive).catch(function () {
    // ignore
  });
}

function stopPresenceHeartbeat() {
  if (presenceHeartbeatTimer) {
    clearInterval(presenceHeartbeatTimer);
    presenceHeartbeatTimer = null;
  }
}

function ensurePresenceHeartbeat() {
  stopPresenceHeartbeat();
  if (!cloudSession.user || !cloudSession.user.emailVerified || !cloudSession.activeClubId) return;
  syncPresenceNow(false);
  presenceHeartbeatTimer = setInterval(function () {
    if (document.visibilityState === 'visible') {
      syncPresenceNow(false);
    }
  }, 55000);
}

// Zero-Login Quick Live Session Helpers & Real-Time SSE Client
function getQuickLiveUrl(code) {
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) return '';
  const baseUrl = window.location.href.split('#')[0];
  return baseUrl + '#live=' + encodeURIComponent(cleanCode);
}

function parseQuickLiveFromHash(hashStr) {
  if (!hashStr || hashStr.indexOf('#live=') !== 0) return null;
  try {
    const raw = hashStr.slice(1);
    const params = new URLSearchParams(raw);
    const code = String(params.get('live') || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '')
      .slice(0, 16);
    return code.length >= 4 ? code : null;
  } catch (err) {
    return null;
  }
}

function clearQuickLiveHashFromUrl() {
  try {
    if (window.location.hash && window.location.hash.indexOf('#live=') === 0) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  } catch (err) {
    // ignore
  }
}

function stopQuickLiveLocal(clearTimersOnly) {
  if (quickLiveState.eventSource) {
    try {
      quickLiveState.eventSource.close();
    } catch (err) {
      // ignore
    }
    quickLiveState.eventSource = null;
  }
  if (quickLiveState.pollTimer) {
    clearInterval(quickLiveState.pollTimer);
    quickLiveState.pollTimer = null;
  }
  if (livePushTimer && !isLiveCollabParticipating()) {
    clearTimeout(livePushTimer);
    livePushTimer = null;
  }
  quickLiveState.active = false;
  quickLiveState.code = '';
  quickLiveState.participantId = '';
  quickLiveState.hostSecret = '';
  quickLiveState.isHost = false;
  quickLiveState.allowCoEdit = false;
  quickLiveState.hostName = '';
  quickLiveState.participants = [];
  quickLiveState.rev = 0;
  quickLiveState.lastAppliedRev = -1;
  quickLiveState.lastLocalPushedRev = -1;
  quickLiveState.reconnecting = false;
  if (!clearTimersOnly) {
    clearQuickLiveTicket();
    renderQuickLiveModal();
    updateUI();
  }
}

function applyQuickLiveSnapshot(session, eventType) {
  if (!quickLiveState.active) return;
  if (eventType === 'ended' || !session || !session.active) {
    stopQuickLiveLocal(false);
    showToast('La sesión en vivo finalizó');
    return;
  }
  quickLiveState.reconnecting = false;
  const prevCanWrite = canWriteLiveCollab();
  quickLiveState.hostName = session.hostName || quickLiveState.hostName || 'Anfitrión';
  quickLiveState.allowCoEdit = Boolean(session.allowCoEdit);
  quickLiveState.participants = Array.isArray(session.participants) ? session.participants : [];
  const rev = Number(session.rev) || 0;
  quickLiveState.rev = Math.max(quickLiveState.rev, rev);

  const isOwnEcho =
    session.updatedById === quickLiveState.participantId &&
    rev <= quickLiveState.lastLocalPushedRev;

  if (!isOwnEcho && rev > quickLiveState.lastAppliedRev) {
    quickLiveState.lastAppliedRev = rev;
    applyRemoteLiveSession(session);
  } else {
    updateCollabUI();
  }

  if (!quickLiveState.isHost && prevCanWrite !== canWriteLiveCollab()) {
    showToast(
      canWriteLiveCollab()
        ? 'El anfitrión habilitó tu edición en vivo'
        : 'La sesión pasó a modo solo lectura'
    );
  }

  if (quickLiveModal && quickLiveModal.classList.contains('open')) {
    renderQuickLiveModal();
  }
}

function connectQuickLiveStream(code, participantId) {
  if (quickLiveState.eventSource) {
    try {
      quickLiveState.eventSource.close();
    } catch (err) {
      // ignore
    }
    quickLiveState.eventSource = null;
  }
  if (quickLiveState.pollTimer) {
    clearInterval(quickLiveState.pollTimer);
    quickLiveState.pollTimer = null;
  }

  const streamUrl =
    '/api/quick-sessions/' +
    encodeURIComponent(code) +
    '/stream?participantId=' +
    encodeURIComponent(participantId || '');

  if (typeof EventSource !== 'undefined') {
    const es = new EventSource(streamUrl);
    quickLiveState.eventSource = es;
    es.onopen = function () {
      if (quickLiveState.reconnecting) {
        quickLiveState.reconnecting = false;
        updateCollabUI();
      }
    };
    es.onmessage = function (evt) {
      try {
        const payload = JSON.parse(evt.data);
        if (payload && payload.session) {
          applyQuickLiveSnapshot(payload.session, payload.type || 'snapshot');
        }
      } catch (err) {
        // ignore malformed frame
      }
    };
    es.onerror = function () {
      if (quickLiveState.active && !quickLiveState.reconnecting) {
        quickLiveState.reconnecting = true;
        updateCollabUI();
      }
    };
  }

  // Backup heartbeat poll for environments/proxies that buffer SSE
  quickLiveState.pollTimer = setInterval(function () {
    if (!quickLiveState.active || !quickLiveState.code) return;
    if (quickLiveState.eventSource && quickLiveState.eventSource.readyState === 1 && document.visibilityState === 'hidden') {
      return;
    }
    fetch('/api/quick-sessions/' + encodeURIComponent(quickLiveState.code))
      .then(function (resp) {
        if (resp.status === 404) {
          applyQuickLiveSnapshot(null, 'ended');
          return null;
        }
        return resp.ok ? resp.json() : null;
      })
      .then(function (data) {
        if (data && data.session) {
          applyQuickLiveSnapshot(data.session, 'snapshot');
        }
      })
      .catch(function () {
        // ignore transient network error
      });
  }, 9000);
}

async function startQuickLiveSession(displayName, allowCoEdit) {
  const cleanName = String(displayName || '').trim();
  if (!cleanName) {
    showToast('Escribí tu nombre para iniciar la sesión en vivo');
    if (quickHostNameInput) quickHostNameInput.focus();
    return;
  }
  if (quickLiveState.busy) return;
  quickLiveState.busy = true;
  renderQuickLiveModal();
  try {
    saveQuickDisplayName(cleanName);
    quickLiveState.displayName = cleanName;
    const resp = await fetch('/api/quick-sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: cleanName,
        allowCoEdit: Boolean(allowCoEdit),
        play: serializeBoardForLiveSession(),
        strokes: clone(liveState.strokes || []).slice(0, 120)
      })
    });
    const data = await resp.json().catch(function () { return {}; });
    if (!resp.ok || !data.code) {
      showToast((data && data.error) || 'No se pudo iniciar la sesión en vivo');
      return;
    }
    quickLiveState.active = true;
    quickLiveState.code = data.code;
    quickLiveState.participantId = data.participantId;
    quickLiveState.hostSecret = data.hostSecret || '';
    quickLiveState.isHost = true;
    quickLiveState.allowCoEdit = Boolean(allowCoEdit);
    quickLiveState.hostName = cleanName;
    quickLiveState.participants = (data.session && data.session.participants) || [];
    quickLiveState.rev = Number((data.session && data.session.rev) || 1);
    quickLiveState.lastAppliedRev = quickLiveState.rev;
    quickLiveState.lastLocalPushedRev = quickLiveState.rev;
    quickLiveState.reconnecting = false;
    saveQuickLiveTicket({
      code: quickLiveState.code,
      participantId: quickLiveState.participantId,
      hostSecret: quickLiveState.hostSecret,
      isHost: true,
      displayName: cleanName,
      allowCoEdit: quickLiveState.allowCoEdit
    });
    connectQuickLiveStream(data.code, data.participantId);
    clearQuickLiveHashFromUrl();
    renderQuickLiveModal();
    updateUI();
    showToast('¡Sesión en vivo iniciada! Código: ' + data.code);
  } catch (err) {
    showToast('No se pudo conectar con el servidor de sesiones en vivo');
  } finally {
    quickLiveState.busy = false;
    renderQuickLiveModal();
  }
}

async function joinQuickLiveSession(codeRaw, displayName, savedTicketOpt) {
  const cleanCode = String(codeRaw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
  const cleanName = String(displayName || '').trim();
  const isReconnect = Boolean(savedTicketOpt);
  if (!cleanCode || cleanCode.length < 4) {
    if (!isReconnect) {
      showToast('Ingresá el código de la sesión (ej: VIVO-4829)');
      if (quickJoinCodeInput) quickJoinCodeInput.focus();
    }
    return false;
  }
  if (!cleanName) {
    if (!isReconnect) {
      showToast('Escribí tu nombre para entrar a la sesión');
      if (quickJoinNameInput) quickJoinNameInput.focus();
    }
    return false;
  }
  if (quickLiveState.busy) return false;
  quickLiveState.busy = true;
  renderQuickLiveModal();
  try {
    saveQuickDisplayName(cleanName);
    quickLiveState.displayName = cleanName;
    const reqBody = { displayName: cleanName };
    if (savedTicketOpt && savedTicketOpt.hostSecret) {
      reqBody.hostSecret = savedTicketOpt.hostSecret;
    }
    const resp = await fetch('/api/quick-sessions/' + encodeURIComponent(cleanCode) + '/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reqBody)
    });
    const data = await resp.json().catch(function () { return {}; });
    if (!resp.ok || !data.session) {
      if (isReconnect) {
        clearQuickLiveTicket();
      } else {
        showToast((data && data.error) || 'No encontramos ninguna sesión activa con ese código');
      }
      return false;
    }
    const sess = data.session;
    const reclaimedHost = Boolean(data.isHost && savedTicketOpt && savedTicketOpt.hostSecret);
    quickLiveState.active = true;
    quickLiveState.code = sess.code || cleanCode;
    quickLiveState.participantId = data.participantId || '';
    quickLiveState.hostSecret = reclaimedHost ? savedTicketOpt.hostSecret : '';
    quickLiveState.isHost = reclaimedHost;
    quickLiveState.allowCoEdit = Boolean(sess.allowCoEdit);
    quickLiveState.hostName = sess.hostName || 'Anfitrión';
    quickLiveState.participants = Array.isArray(sess.participants) ? sess.participants : [];
    quickLiveState.rev = Number(sess.rev) || 1;
    quickLiveState.lastAppliedRev = quickLiveState.rev;
    quickLiveState.lastLocalPushedRev = reclaimedHost ? quickLiveState.rev : -1;
    quickLiveState.reconnecting = false;
    saveQuickLiveTicket({
      code: quickLiveState.code,
      participantId: quickLiveState.participantId,
      hostSecret: quickLiveState.hostSecret,
      isHost: reclaimedHost,
      displayName: cleanName,
      allowCoEdit: quickLiveState.allowCoEdit
    });
    applyRemoteLiveSession(sess);
    connectQuickLiveStream(quickLiveState.code, quickLiveState.participantId);
    clearQuickLiveHashFromUrl();
    closeQuickLiveModal();
    updateUI();
    showToast(
      isReconnect
        ? 'Reconectado a la sesión en vivo (' + quickLiveState.code + ')'
        : 'Te sumaste en vivo con ' + quickLiveState.hostName
    );
    return true;
  } catch (err) {
    if (!isReconnect) {
      showToast('No se pudo conectar con la sesión en vivo');
    }
    return false;
  } finally {
    quickLiveState.busy = false;
    renderQuickLiveModal();
  }
}

async function restoreQuickLiveFromSessionStorage() {
  const ticket = loadQuickLiveTicket();
  if (!ticket || quickLiveState.active) return false;
  const restored = await joinQuickLiveSession(ticket.code, ticket.displayName || 'Coach', ticket);
  if (restored) {
    showAppView();
  }
  return restored;
}

function leaveOrEndQuickLiveSession(useKeepalive) {
  if (!quickLiveState.active || !quickLiveState.code) return;
  const code = quickLiveState.code;
  const wasHost = quickLiveState.isHost;
  const payload = JSON.stringify({
    participantId: quickLiveState.participantId,
    hostSecret: quickLiveState.hostSecret || undefined
  });
  fetch('/api/quick-sessions/' + encodeURIComponent(code) + '/leave', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload,
    keepalive: Boolean(useKeepalive)
  }).catch(function () {
    // ignore
  });
  if (!useKeepalive) {
    stopQuickLiveLocal(false);
    showToast(wasHost ? 'Sesión en vivo finalizada' : 'Saliste de la sesión en vivo');
  }
}

function toggleQuickLiveCoEdit() {
  if (!quickLiveState.active || !quickLiveState.isHost || !quickLiveState.hostSecret) return;
  const nextVal = !quickLiveState.allowCoEdit;
  fetch('/api/quick-sessions/' + encodeURIComponent(quickLiveState.code) + '/coedit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      hostSecret: quickLiveState.hostSecret,
      allowCoEdit: nextVal
    })
  })
    .then(function (resp) { return resp.ok ? resp.json() : null; })
    .then(function (data) {
      if (data && data.session) {
        applyQuickLiveSnapshot(data.session, 'snapshot');
        showToast(
          nextVal
            ? 'Co-edición habilitada: quienes se unan también pueden editar'
            : 'Solo lectura para invitados: solo vos editás la pizarra'
        );
      }
    })
    .catch(function () {
      showToast('No se pudo actualizar el permiso de edición');
    });
}

function renderQuickLiveModal() {
  if (!quickLiveModal) return;
  const active = Boolean(quickLiveState.active);
  if (quickLiveActiveBox) quickLiveActiveBox.classList.toggle('is-hidden', !active);
  if (quickLiveSetupWrap) quickLiveSetupWrap.classList.toggle('is-hidden', active);

  if (active) {
    if (quickLiveRoleTag) {
      quickLiveRoleTag.textContent = quickLiveState.isHost ? 'Anfitrión en vivo' : 'Conectado en vivo';
      quickLiveRoleTag.className = 'play-phase-tag ' + (canWriteLiveCollab() ? 'is-attack' : 'is-defense');
    }
    if (quickLivePermHint) {
      quickLivePermHint.textContent = quickLiveState.isHost
        ? quickLiveState.allowCoEdit
          ? 'Invitados pueden editar'
          : 'Invitados solo lectura'
        : canWriteLiveCollab()
          ? 'Podés editar junto al anfitrión'
          : 'Solo lectura · Dirige ' + (quickLiveState.hostName || 'Anfitrión');
    }
    if (quickLiveActiveCodeDisplay) {
      quickLiveActiveCodeDisplay.textContent = quickLiveState.code || '---';
    }
    if (quickLiveQrCanvas && quickLiveState.code) {
      renderQrToCanvas(quickLiveQrCanvas, getQuickLiveUrl(quickLiveState.code), 128);
    }
    if (quickLiveModalParticipants) {
      quickLiveModalParticipants.innerHTML = '';
      (quickLiveState.participants || []).slice(0, 12).forEach(function (p) {
        const chip = document.createElement('span');
        chip.className = 'collab-member-chip' + (p.role === 'coach' ? ' is-coach' : '');
        chip.textContent = p.name + (p.id === quickLiveState.participantId ? ' (vos)' : '');
        quickLiveModalParticipants.appendChild(chip);
      });
    }
    if (btnLeaveQuickLiveFromModal) {
      btnLeaveQuickLiveFromModal.textContent = quickLiveState.isHost ? 'Finalizar sesión' : 'Salir de la sesión';
    }
    return;
  }

  if (quickLiveModeTabs) {
    quickLiveModeTabs.querySelectorAll('.auth-tab-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.quickTab === quickLiveState.modalTab);
    });
  }
  if (quickLiveHostPane) {
    quickLiveHostPane.classList.toggle('is-hidden', quickLiveState.modalTab !== 'host');
  }
  if (quickLiveJoinPane) {
    quickLiveJoinPane.classList.toggle('is-hidden', quickLiveState.modalTab !== 'join');
  }
  if (quickHostPermGroup) {
    quickHostPermGroup.querySelectorAll('.role-choice-btn').forEach(function (btn) {
      const isCoedit = btn.dataset.quickPerm === 'coedit';
      btn.classList.toggle('active', isCoedit === Boolean(quickLiveState.hostAllowCoEdit));
    });
  }
  if (btnStartQuickLive) {
    btnStartQuickLive.disabled = quickLiveState.busy;
    btnStartQuickLive.textContent = quickLiveState.busy ? 'Iniciando...' : 'Iniciar sesión en vivo';
  }
  if (btnJoinQuickLive) {
    btnJoinQuickLive.disabled = quickLiveState.busy;
    btnJoinQuickLive.textContent = quickLiveState.busy ? 'Entrando...' : 'Entrar a la sesión en vivo';
  }
}

function openQuickLiveModal(initialTab, prefillCode) {
  if (!quickLiveModal) return;
  if (initialTab === 'host' || initialTab === 'join') {
    quickLiveState.modalTab = initialTab;
  }
  const savedName =
    quickLiveState.displayName ||
    loadQuickDisplayName() ||
    (cloudSession.profile && cloudSession.profile.displayName) ||
    (cloudSession.user && cloudSession.user.displayName) ||
    '';
  if (quickHostNameInput && !quickHostNameInput.value && savedName) {
    quickHostNameInput.value = savedName;
  }
  if (quickJoinNameInput && !quickJoinNameInput.value && savedName) {
    quickJoinNameInput.value = savedName;
  }
  if (prefillCode && quickJoinCodeInput) {
    quickJoinCodeInput.value = String(prefillCode).toUpperCase();
  }
  renderQuickLiveModal();
  quickLiveModal.classList.add('open');
  setTimeout(function () {
    if (quickLiveState.active) return;
    if (quickLiveState.modalTab === 'join') {
      if (quickJoinCodeInput && !quickJoinCodeInput.value) {
        quickJoinCodeInput.focus();
      } else if (quickJoinNameInput) {
        quickJoinNameInput.focus();
      }
    } else if (quickHostNameInput) {
      quickHostNameInput.focus();
    }
  }, 50);
}

function closeQuickLiveModal() {
  if (quickLiveModal) quickLiveModal.classList.remove('open');
}

function updateCollabUI() {
  const quickActive = Boolean(quickLiveState.active);
  const synced = Boolean(cloudSession.user);
  const hasClub = synced && Boolean(cloudSession.activeClubId);
  const uid = synced ? cloudSession.user.uid : '';
  const isCoach = canEditActivePlaybook();
  const isOwner = Boolean(hasClub && cloudSession.activeClub && cloudSession.activeClub.ownerId === uid);
  const ls = cloudSession.liveSession;
  const liveActive = Boolean(ls && ls.active);
  const participating = isLiveCollabParticipating();
  const canWrite = canWriteLiveCollab();
  const onlineMembers = hasClub ? getActiveOnlineMembers() : [];

  if (btnShareClubSession) {
    btnShareClubSession.classList.toggle('is-synced', participating);
    btnShareClubSession.classList.toggle('btn-cloud', participating);
    btnShareClubSession.classList.toggle('btn-secondary', !participating);
    const spanEl = btnShareClubSession.querySelector('span');
    if (spanEl) {
      const count = quickActive ? Math.max(1, (quickLiveState.participants || []).length) : Math.max(1, onlineMembers.length);
      spanEl.innerHTML = participating
        ? 'En vivo (' + count + ')'
        : '<span class="hide-xs">Compartir </span>sesión';
    }
  }

  if (liveCollabBadge) {
    liveCollabBadge.classList.toggle('is-hidden', !participating);
    if (participating) {
      liveCollabBadge.textContent = canWrite ? '● Sesión en vivo' : '● Sesión en vivo (lectura)';
    }
  }

  if (!collabSessionBar) return;

  if (quickActive) {
    collabSessionBar.classList.remove('is-hidden', 'has-incoming');
    collabSessionBar.classList.add('is-live');

    if (collabCodePill && collabCodeText) {
      collabCodeText.textContent = quickLiveState.code || '---';
      collabCodePill.classList.remove('is-hidden');
    }
    if (collabPresenceList) {
      collabPresenceList.innerHTML = '';
      (quickLiveState.participants || []).slice(0, 8).forEach(function (p) {
        const chip = document.createElement('span');
        chip.className = 'collab-member-chip' + (p.role === 'coach' ? ' is-coach' : '');
        chip.textContent = p.name + (p.id === quickLiveState.participantId ? ' (vos)' : '');
        chip.title = p.name + ' · ' + (p.role === 'coach' ? 'Puede editar' : 'Solo lectura');
        collabPresenceList.appendChild(chip);
      });
    }
    collabStatusText.textContent = quickLiveState.reconnecting
      ? 'Reconectando sesión en vivo (' + (quickLiveState.code || '') + ')...'
      : 'En vivo · ' +
        (quickLiveState.hostName || 'Anfitrión') +
        (canWrite ? (quickLiveState.allowCoEdit ? ' · Co-edición activa' : ' · Dirige anfitrión') : ' · Solo lectura');

    if (btnToggleCoEdit) {
      btnToggleCoEdit.classList.toggle('is-hidden', !quickLiveState.isHost);
      btnToggleCoEdit.textContent = quickLiveState.allowCoEdit ? 'Co-edición: Sí' : 'Co-edición: Solo anfitrión';
    }
    if (btnToggleLiveCollab) {
      btnToggleLiveCollab.disabled = false;
      btnToggleLiveCollab.classList.remove('is-hidden');
      btnToggleLiveCollab.className = quickLiveState.isHost ? 'btn btn-danger-ghost btn-sm' : 'btn btn-secondary btn-sm';
      btnToggleLiveCollab.textContent = quickLiveState.isHost ? 'Finalizar sesión' : 'Salir del vivo';
    }
    if (btnCopyLiveClubLink) {
      btnCopyLiveClubLink.classList.remove('is-hidden');
    }
    return;
  }

  if (!hasClub) {
    collabSessionBar.classList.add('is-hidden');
    collabSessionBar.classList.remove('is-live', 'has-incoming');
    return;
  }

  collabSessionBar.classList.remove('is-hidden');

  if (collabCodePill && collabCodeText) {
    const activeClubObj = cloudSession.activeClub;
    const quickCode =
      activeClubObj &&
      (isCoach && shareInviteRole === 'coach' && activeClubObj.staffInviteCode
        ? activeClubObj.staffInviteCode
        : activeClubObj.inviteCode);
    if (quickCode) {
      collabCodeText.textContent = quickCode;
      collabCodePill.classList.remove('is-hidden');
    } else {
      collabCodePill.classList.add('is-hidden');
    }
  }

  if (collabPresenceList) {
    collabPresenceList.innerHTML = '';
    onlineMembers.slice(0, 8).forEach(function (m) {
      const chip = document.createElement('span');
      chip.className = 'collab-member-chip' + (m.role === 'coach' ? ' is-coach' : '');
      const nameText = (m.displayName || 'Miembro').split(' ')[0];
      chip.textContent = nameText + (m.uid === uid ? ' (vos)' : '') + (m.editingLive ? ' · en vivo' : '');
      chip.title = (m.displayName || 'Miembro') + ' · ' + (m.role === 'coach' ? 'Entrenador' : 'Jugador');
      collabPresenceList.appendChild(chip);
    });
  }

  if (liveActive && participating) {
    collabSessionBar.classList.add('is-live');
    collabSessionBar.classList.remove('has-incoming');
    const hostName = (ls && ls.hostName) || 'Entrenador';
    collabStatusText.textContent =
      'En vivo · ' +
      hostName +
      (canWrite ? (ls.allowCoEdit ? ' · Co-edición activa' : ' · Dirige anfitrión') : ' · Solo lectura');

    const isHostOrOwner = isOwner || (ls && ls.hostUid === uid);
    if (btnToggleLiveCollab) {
      btnToggleLiveCollab.disabled = false;
      btnToggleLiveCollab.classList.remove('is-hidden');
      btnToggleLiveCollab.className = isHostOrOwner ? 'btn btn-danger-ghost btn-sm' : 'btn btn-secondary btn-sm';
      btnToggleLiveCollab.textContent = isHostOrOwner ? 'Finalizar sesión' : 'Salir del vivo';
    }
    if (btnToggleCoEdit) {
      btnToggleCoEdit.classList.toggle('is-hidden', !isHostOrOwner);
      btnToggleCoEdit.textContent = ls.allowCoEdit ? 'Co-edición: Sí' : 'Co-edición: Solo anfitrión';
    }
  } else if (liveActive && !participating) {
    collabSessionBar.classList.remove('is-live');
    collabSessionBar.classList.add('has-incoming');
    collabStatusText.textContent = ((ls && ls.hostName) || 'Un entrenador') + ' está presentando en vivo';
    if (btnToggleLiveCollab) {
      btnToggleLiveCollab.disabled = false;
      btnToggleLiveCollab.classList.remove('is-hidden');
      btnToggleLiveCollab.className = 'btn btn-primary btn-sm';
      btnToggleLiveCollab.textContent = 'Unirme en vivo';
    }
    if (btnToggleCoEdit) {
      btnToggleCoEdit.classList.add('is-hidden');
    }
  } else {
    collabSessionBar.classList.remove('is-live', 'has-incoming');
    const clubTitle = (cloudSession.activeClub && cloudSession.activeClub.name) || 'Club';
    const onlineCount = onlineMembers.length;
    collabStatusText.textContent =
      clubTitle +
      (onlineCount > 0 ? ' · ' + onlineCount + (onlineCount === 1 ? ' conectado' : ' conectados') : ' · Sesión lista');
    if (btnToggleLiveCollab) {
      btnToggleLiveCollab.classList.remove('is-hidden');
      if (isCoach) {
        btnToggleLiveCollab.disabled = false;
        btnToggleLiveCollab.className = 'btn btn-primary btn-sm';
        btnToggleLiveCollab.textContent = 'Iniciar sesión en vivo';
      } else {
        btnToggleLiveCollab.disabled = true;
        btnToggleLiveCollab.className = 'btn btn-ghost btn-sm';
        btnToggleLiveCollab.textContent = 'Esperando sesión en vivo';
      }
    }
    if (btnToggleCoEdit) {
      btnToggleCoEdit.classList.add('is-hidden');
    }
  }
}

function setCloudSyncBadgeIcon(isSynced) {
  if (!cloudSyncIcon) return;
  if (isSynced) {
    cloudSyncIcon.innerHTML =
      '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"></path><path d="M9 13.5l2 2 4-4"></path>';
  } else {
    cloudSyncIcon.innerHTML = '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"></path>';
  }
}

function updateCloudUI() {
  const synced = Boolean(cloudSession.user);
  const verified = Boolean(synced && cloudSession.user.emailVerified);
  const hasClub = verified && Boolean(cloudSession.activeClubId);
  btnCloudSync.classList.toggle('is-synced', verified);
  setCloudSyncBadgeIcon(verified);

  if (!cloudSession.available) {
    btnCloudSyncLabel.textContent = 'Cuenta';
    btnCloudSync.title = 'Almacenamiento local (Firebase no disponible)';
    cloudStatusBanner.classList.remove('is-synced');
    cloudBannerTitle.textContent = 'Almacenamiento local (este dispositivo)';
    cloudBannerSub.textContent = 'Guardado automático local. Falta configurar Firebase para sincronizar.';
  } else if (!synced) {
    btnCloudSyncLabel.textContent = 'Ingresar';
    btnCloudSync.title = 'Iniciar sesión o crear cuenta para sincronizar en la nube';
    cloudStatusBanner.classList.remove('is-synced');
    cloudBannerTitle.textContent = 'Almacenamiento local (este dispositivo)';
    cloudBannerSub.textContent = 'Iniciá sesión con tu correo o Google para sincronizar el Playbook en la nube';
  } else if (!verified) {
    btnCloudSyncLabel.textContent = 'Verificar';
    btnCloudSync.title = 'Verificá tu correo electrónico para habilitar la sincronización';
    cloudStatusBanner.classList.remove('is-synced');
    cloudBannerTitle.textContent = 'Correo pendiente de verificación';
    cloudBannerSub.textContent = 'Abrí tu correo (' + (cloudSession.user.email || '') + ') y confirmá el enlace para habilitar la nube';
  } else if (hasClub) {
    const clubTitle = (cloudSession.activeClub && cloudSession.activeClub.name) || 'Club';
    const roleLabel = canEditActivePlaybook() ? 'Entrenador' : 'Solo lectura';
    btnCloudSyncLabel.textContent = 'Sincronizado';
    btnCloudSync.title = 'Sincronizado · Club ' + clubTitle + ' (' + roleLabel + ')';
    cloudStatusBanner.classList.add('is-synced');
    cloudBannerTitle.textContent = '✓ Sincronizado · ' + clubTitle + ' (' + roleLabel + ')';
    cloudBannerSub.textContent = 'Playbook y sesión en vivo sincronizados con tu staff y plantel';
  } else {
    btnCloudSyncLabel.textContent = 'Sincronizado';
    btnCloudSync.title = 'Sincronizado · Cuenta personal (' + (cloudSession.user.displayName || 'Coach') + ')';
    cloudStatusBanner.classList.add('is-synced');
    cloudBannerTitle.textContent = '✓ Sincronizado · Nube personal (' + (cloudSession.user.displayName || 'Coach') + ')';
    cloudBannerSub.textContent = 'Tus jugadas se sincronizan automáticamente en todos tus dispositivos';
  }

  if (cloudVerifyEmailBanner) {
    cloudVerifyEmailBanner.classList.toggle('is-hidden', !(synced && !verified));
  }

  const editable = canEditActivePlaybook();
  if (btnSavePlay) {
    btnSavePlay.disabled = !editable;
    btnSavePlay.title = editable ? '' : 'Solo lectura: rol Jugador en este club';
  }
  if (btnSaveAsNew) {
    btnSaveAsNew.disabled = !editable;
  }
  const isClubOwner = !hasClub || (cloudSession.activeClub && cloudSession.activeClub.ownerId === cloudSession.user.uid);
  if (clubNameInput) {
    clubNameInput.readOnly = verified && hasClub && !isClubOwner;
  }
  if (btnUploadLogo) {
    btnUploadLogo.disabled = verified && hasClub && !isClubOwner;
  }
  if (btnRemoveLogo) {
    btnRemoveLogo.disabled = verified && hasClub && !isClubOwner;
  }

  updateBillingUI();
  updateCollabUI();
}

// Play Read Acknowledgements (Entrenadores ven quién leyó; todos pueden marcar vista)
function syncPlayAckSubscription() {
  if (!window.PizarraCloud || !window.PizarraCloud.subscribePlayAcks) return;
  if (cloudSession.user && cloudSession.user.emailVerified && cloudSession.activeClubId && state.activePlayId) {
    window.PizarraCloud.subscribePlayAcks(cloudSession.activeClubId, state.activePlayId);
  } else {
    window.PizarraCloud.subscribePlayAcks('', '');
  }
}

function updatePlayAckUI() {
  if (!playAckBar || !playAckSummary || !btnMarkPlaySeen) return;
  const canShow = Boolean(
    cloudSession.user &&
      cloudSession.user.emailVerified &&
      cloudSession.activeClubId &&
      state.activePlayId
  );
  playAckBar.classList.toggle('is-hidden', !canShow);
  if (!canShow) return;

  const ackState = cloudSession.activePlayAcks || { playId: '', list: [] };
  const list = ackState.playId === state.activePlayId && Array.isArray(ackState.list) ? ackState.list : [];
  const myUid = cloudSession.user.uid;
  const alreadySeen = list.some(function (a) {
    return a && a.uid === myUid;
  });
  const names = list
    .map(function (a) {
      return (a && a.displayName) || 'Miembro';
    })
    .slice(0, 5);
  const count = list.length;
  playAckSummary.textContent =
    'Vista por ' +
    count +
    (count === 1 ? ' miembro' : ' miembros') +
    (names.length > 0 ? ' (' + names.join(', ') + (count > 5 ? '…' : '') + ')' : '');

  btnMarkPlaySeen.textContent = alreadySeen ? '✓ Ya la viste' : '✓ Marcar como vista';
  btnMarkPlaySeen.className = alreadySeen ? 'btn btn-ghost btn-sm' : 'btn btn-primary btn-sm';
  btnMarkPlaySeen.disabled = alreadySeen;
}

if (btnMarkPlaySeen) {
  btnMarkPlaySeen.addEventListener('click', function () {
    if (!window.PizarraCloud || !cloudSession.activeClubId || !state.activePlayId) return;
    btnMarkPlaySeen.disabled = true;
    window.PizarraCloud.acknowledgeClubPlay(cloudSession.activeClubId, state.activePlayId).then(
      function () {
        showToast('Lectura confirmada al cuerpo técnico');
      },
      function () {
        btnMarkPlaySeen.disabled = false;
        showToast('No se pudo registrar la lectura');
      }
    );
  });
}

// Auth, Simplified Code Sharing + QR & Billing State
let isSigningIn = false;
let authUiError = null;
let authMode = 'login'; // 'login' | 'register' | 'reset'
let shareInviteRole = 'player'; // 'player' | 'coach'
let selectedOnboardingSport = state.sport || 'rugby';
let selectedBillPlan = 'pro';
let selectedBillProvider = 'mercadopago';
let onboardingAutoPromptedUid = '';
let syncedSportOnceUid = '';

function isRunningInIframe() {
  try {
    return window.self !== window.top;
  } catch (err) {
    return true;
  }
}

function mapAuthError(err) {
  const code = (err && err.code) || '';
  const inIframe = isRunningInIframe();
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return { message: 'Correo o contraseña incorrectos.', showNewTab: false };
  }
  if (code === 'auth/email-already-in-use') {
    return { message: 'Ya existe una cuenta registrada con ese correo. Probá ingresando o recuperando tu clave.', showNewTab: false };
  }
  if (code === 'auth/invalid-email') {
    return { message: 'El formato del correo electrónico no es válido.', showNewTab: false };
  }
  if (code === 'auth/weak-password') {
    return { message: 'La contraseña debe tener al menos 6 caracteres.', showNewTab: false };
  }
  if (code === 'auth/operation-not-allowed') {
    return {
      message: 'Habilitá "Correo electrónico/contraseña" en Firebase Console → Authentication → Sign-in method para permitir registros con email.',
      showNewTab: false
    };
  }
  if (code === 'auth/too-many-requests') {
    return { message: 'Demasiados intentos seguidos. Esperá unos minutos antes de reintentar.', showNewTab: false };
  }
  if (code === 'auth/unauthorized-domain') {
    const host = window.location.hostname || window.location.origin;
    return {
      message: 'El dominio "' + host + '" no está autorizado en Firebase Authentication (Authorized domains).',
      showNewTab: false
    };
  }
  if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
    return {
      message: inIframe
        ? 'El navegador bloqueó el popup de Google dentro del marco embebido. Abrí la app en una pestaña nueva o ingresá con correo y contraseña.'
        : 'El navegador bloqueó el popup de Google. Habilitá popups o usá correo y contraseña.',
      showNewTab: inIframe
    };
  }
  if (code === 'auth/network-request-failed') {
    return { message: 'Error de red al conectar con Firebase. Revisá tu conexión.', showNewTab: false };
  }
  return {
    message: (err && err.message) || 'No se pudo completar el acceso (' + (code || 'error') + ').',
    showNewTab: false
  };
}

function setAuthMode(nextMode) {
  authMode = nextMode === 'register' || nextMode === 'reset' ? nextMode : 'login';
  authUiError = null;
  if (authModeTabs) {
    authModeTabs.querySelectorAll('.auth-tab-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.authMode === authMode);
    });
  }
  if (authNameRow) authNameRow.classList.toggle('is-hidden', authMode !== 'register');
  if (authPasswordRow) authPasswordRow.classList.toggle('is-hidden', authMode === 'reset');
  if (authPasswordInput) authPasswordInput.required = authMode !== 'reset';
  if (btnEmailAuthSubmit) {
    btnEmailAuthSubmit.textContent =
      authMode === 'register'
        ? 'Crear cuenta gratis'
        : authMode === 'reset'
          ? 'Enviar correo de recuperación'
          : 'Ingresar con correo';
  }
  if (cloudAuthErrorBox) {
    cloudAuthErrorBox.classList.add('is-hidden');
    cloudAuthErrorBox.textContent = '';
  }
}

function updateShareRoleCard() {
  if (!cloudSession.activeClub) return;
  const club = cloudSession.activeClub;
  const isCoach = canEditActivePlaybook();
  const isOwner = cloudSession.user && club.ownerId === cloudSession.user.uid;

  if (shareRoleSelectorGroup) {
    shareRoleSelectorGroup.querySelectorAll('.role-choice-btn').forEach(function (btn) {
      const role = btn.dataset.shareRole;
      btn.classList.toggle('active', role === shareInviteRole);
      if (role === 'coach' && !isCoach) {
        btn.disabled = true;
        btn.title = 'Solo entrenadores del club pueden invitar otros entrenadores';
      } else {
        btn.disabled = false;
        btn.title = '';
      }
    });
  }

  if (!isCoach && shareInviteRole === 'coach') {
    shareInviteRole = 'player';
  }

  let activeCode = '';
  if (shareInviteRole === 'coach') {
    activeCode = club.staffInviteCode || '';
    if (shareActiveRoleHint) {
      shareActiveRoleHint.textContent = activeCode
        ? 'Código para Entrenadores (lectura y escritura)'
        : 'Generá el código de Entrenadores para compartir edición';
    }
  } else {
    activeCode = club.inviteCode || '';
    if (shareActiveRoleHint) {
      shareActiveRoleHint.textContent = 'Código para Jugadores (solo lectura del playbook y vivo)';
    }
  }

  if (shareActiveCodeDisplay) {
    shareActiveCodeDisplay.textContent = activeCode || 'Sin generar';
  }
  if (btnGenerateStaffCode) {
    btnGenerateStaffCode.classList.toggle('is-hidden', !(shareInviteRole === 'coach' && !activeCode && isOwner));
  }
  if (btnCopyUnifiedCode) {
    btnCopyUnifiedCode.disabled = !activeCode;
  }
  if (btnCopyUnifiedLink) {
    btnCopyUnifiedLink.disabled = !activeCode;
  }

  if (shareClubQrCanvas) {
    const url = activeCode ? getClubSessionInviteUrl(activeCode, true) : '';
    if (url) {
      renderQrToCanvas(shareClubQrCanvas, url, 128);
    } else {
      const qctx = shareClubQrCanvas.getContext('2d');
      if (qctx) {
        qctx.clearRect(0, 0, 128, 128);
      }
    }
  }
  updateCollabUI();
}

function isUserAdminActive() {
  const b = cloudSession.billing;
  return Boolean(
    cloudSession.isAdmin ||
      (b && b.plan === 'admin') ||
      (cloudSession.user &&
        cloudSession.user.emailVerified &&
        String(cloudSession.user.email || '').trim().toLowerCase() === ADMIN_BOOTSTRAP_EMAIL)
  );
}

function isTrialExpired() {
  const b = cloudSession.billing;
  if (!b) return false;
  return Boolean(b.status === 'trialing' && b.trialEndsMs > 0 && b.trialEndsMs <= Date.now());
}

function isPlanPausedOrEnded() {
  const b = cloudSession.billing;
  if (!b) return false;
  const st = b.status || 'trialing';
  return st !== 'active' && st !== 'trialing';
}

function hasPaidExportPrivilege() {
  if (isUserAdminActive()) return true;
  const b = cloudSession.billing;
  if (!b) return false;
  return b.status === 'active' && (b.plan === 'pro' || b.plan === 'club');
}

function getCloudPlayLimit() {
  if (!cloudSession.user) return Infinity;
  if (hasPaidExportPrivilege()) return Infinity;
  return TRIAL_CLOUD_PLAY_LIMIT;
}

function enforcePaidExportOrPrompt(featureLabel) {
  if (hasPaidExportPrivilege()) return true;
  showToast((featureLabel || 'Esta exportación') + ' está disponible desde Entrenador Pro');
  openBillingModal('pro');
  return false;
}

function isClubPlanActive() {
  const b = cloudSession.billing;
  if (!b || b.plan !== 'club') return false;
  const st = b.status || 'active';
  if (st === 'trialing') return !isTrialExpired();
  return st === 'active';
}

function canSwitchAllSports() {
  if (!cloudSession.user) return true;
  return Boolean(isUserAdminActive() || isClubPlanActive());
}

function getCoachCountInActiveClub() {
  const keys = new Set();
  (cloudSession.members || []).forEach(function (m) {
    if (m && m.role === 'coach') {
      keys.add('uid:' + m.uid);
    }
  });
  (cloudSession.clubSubUsers || []).forEach(function (su) {
    if (su && su.active !== false && su.role === 'coach') {
      if (!su.uid || !keys.has('uid:' + su.uid)) {
        keys.add('mail:' + String(su.email || '').toLowerCase());
      }
    }
  });
  return keys.size;
}

function getAssignedSportForSession() {
  if (!cloudSession.user || canSwitchAllSports()) return '';
  const uid = cloudSession.user.uid;
  if (cloudSession.activeClubId && Array.isArray(cloudSession.members)) {
    const me = cloudSession.members.find(function (m) {
      return m && m.uid === uid;
    });
    if (me && me.assignedSport && SPORTS_CATALOG[me.assignedSport]) {
      return me.assignedSport;
    }
  }
  if (
    cloudSession.mySubUserAssignment &&
    cloudSession.mySubUserAssignment.active !== false &&
    cloudSession.mySubUserAssignment.assignedSport &&
    SPORTS_CATALOG[cloudSession.mySubUserAssignment.assignedSport]
  ) {
    return cloudSession.mySubUserAssignment.assignedSport;
  }
  if (cloudSession.profile && cloudSession.profile.onboardingCompleted) {
    const ps = cloudSession.profile.primarySport;
    if (ps && SPORTS_CATALOG[ps]) return ps;
  }
  return '';
}

function setCloudModalTab(tabId) {
  const nextTab = tabId === 'club' || tabId === 'share' ? tabId : 'account';
  cloudModalActiveTab = nextTab;
  if (cloudModalTabs) {
    cloudModalTabs.querySelectorAll('.cloud-modal-tab').forEach(function (btn) {
      const isAct = btn.dataset.cloudTab === nextTab;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });
  }
  if (cloudTabAccount) cloudTabAccount.classList.toggle('is-hidden', nextTab !== 'account');
  if (cloudTabClub) cloudTabClub.classList.toggle('is-hidden', nextTab !== 'club');
  if (cloudTabShare) cloudTabShare.classList.toggle('is-hidden', nextTab !== 'share');
}

function getBillingSummary() {
  const b = cloudSession.billing;
  if (isUserAdminActive()) {
    return {
      isAdmin: true,
      badge: 'Admin · Full',
      title: 'Admin · Plan Full Ilimitado',
      sub: 'Acceso completo habilitado sin suscripción ni límites'
    };
  }
  if (!b) {
    return {
      isAdmin: false,
      badge: 'Prueba 14d',
      title: 'Prueba Gratis disponible (14 días)',
      sub: 'Activá 14 días sin costo desde Configurar perfil o Planes'
    };
  }
  const planNames = { trial: 'Prueba Gratis', pro: 'Entrenador Pro', club: 'Club & Staff', admin: 'Admin Full' };
  const planLabel = planNames[b.plan] || 'Suscripción';
  const status = b.status || 'trialing';
  const now = Date.now();
  if (status === 'active') {
    const until = b.currentPeriodEndMs ? new Date(b.currentPeriodEndMs).toLocaleDateString('es-AR') : 'activo';
    return {
      isAdmin: false,
      badge: planLabel,
      title: planLabel + ' · Activo',
      sub: 'Suscripción mensual vigente (' + (b.provider || 'mensual') + ' · renueva ' + until + ')'
    };
  }
  if (status === 'trialing') {
    const daysLeft = b.trialEndsMs ? Math.max(0, Math.ceil((b.trialEndsMs - now) / 86400000)) : 14;
    return {
      isAdmin: false,
      badge: daysLeft > 0 ? 'Prueba (' + daysLeft + 'd)' : 'Prueba vencida',
      title: daysLeft > 0 ? 'Prueba Gratis · Quedan ' + daysLeft + ' días' : 'Prueba Gratis finalizada',
      sub: daysLeft > 0
        ? 'Podés actualizar a Entrenador Pro o Club & Staff en cualquier momento'
        : 'Elegí un plan mensual para mantener acceso completo en la nube'
    };
  }
  return {
    isAdmin: false,
    badge: 'Plan pausado',
    title: planLabel + ' · ' + status,
    sub: 'Actualizá tu método de pago para reactivar el acceso completo'
  };
}

function updateBillingUI() {
  const sum = getBillingSummary();
  const isAdmin = Boolean(sum.isAdmin);
  if (btnBillingLabel) btnBillingLabel.textContent = sum.badge;
  if (cloudBillingBox) cloudBillingBox.classList.toggle('is-admin', isAdmin);
  if (cloudPlanTitle) cloudPlanTitle.textContent = sum.title;
  if (cloudPlanSub) cloudPlanSub.textContent = sum.sub;
  if (btnManagePlanModal) btnManagePlanModal.classList.toggle('is-hidden', isAdmin);
  if (billingCurrentStatusBox) billingCurrentStatusBox.classList.toggle('is-admin', isAdmin);
  if (billingCurrentTitle) billingCurrentTitle.textContent = 'Estado: ' + sum.title;
  if (billingCurrentSub) billingCurrentSub.textContent = sum.sub;
  if (billingAdminBypassBox) billingAdminBypassBox.classList.toggle('is-hidden', !isAdmin);
  if (billingPaidPlansWrap) billingPaidPlansWrap.classList.toggle('is-hidden', isAdmin);
  if (btnActivateTrialFromBilling) {
    btnActivateTrialFromBilling.classList.toggle('is-hidden', isAdmin || Boolean(cloudSession.billing));
  }
}

function renderCloudModal() {
  if (!cloudModal) return;
  const user = cloudSession.user;
  if (!user) {
    cloudSignedOutBox.classList.remove('is-hidden');
    cloudSignedInBox.classList.add('is-hidden');
    if (cloudPendingInviteBanner) {
      if (collabState.pendingClubCode) {
        cloudPendingInviteBanner.classList.remove('is-hidden');
        cloudPendingInviteBanner.textContent =
          'Tenés una invitación pendiente para sumarte al club (código ' +
          collabState.pendingClubCode +
          '). Ingresá con correo o Google para entrar automáticamente.';
      } else {
        cloudPendingInviteBanner.classList.add('is-hidden');
      }
    }

    if (!cloudSession.configChecked) {
      btnGoogleSignIn.disabled = true;
      btnGoogleSignIn.textContent = 'Conectando con Firebase...';
      if (btnEmailAuthSubmit) btnEmailAuthSubmit.disabled = true;
    } else if (!cloudSession.available) {
      btnGoogleSignIn.disabled = true;
      btnGoogleSignIn.textContent = 'Sincronización no disponible offline';
      if (btnEmailAuthSubmit) btnEmailAuthSubmit.disabled = true;
    } else if (isSigningIn) {
      btnGoogleSignIn.disabled = true;
      btnGoogleSignIn.textContent = 'Procesando acceso...';
      if (btnEmailAuthSubmit) btnEmailAuthSubmit.disabled = true;
    } else {
      btnGoogleSignIn.disabled = false;
      btnGoogleSignIn.textContent = 'Continuar con Google';
      if (btnEmailAuthSubmit) btnEmailAuthSubmit.disabled = false;
    }

    const activeErr = authUiError || (cloudSession.authError ? { message: cloudSession.authError, showNewTab: false } : null);
    if (cloudAuthErrorBox) {
      if (activeErr && activeErr.message) {
        cloudAuthErrorBox.classList.remove('is-hidden');
        cloudAuthErrorBox.textContent = activeErr.message;
      } else {
        cloudAuthErrorBox.classList.add('is-hidden');
        cloudAuthErrorBox.textContent = '';
      }
    }
    if (btnOpenNewTabForAuth) {
      if (activeErr && activeErr.showNewTab) {
        btnOpenNewTabForAuth.href = window.location.href;
        btnOpenNewTabForAuth.classList.remove('is-hidden');
      } else {
        btnOpenNewTabForAuth.classList.add('is-hidden');
      }
    }
    return;
  }

  authUiError = null;
  if (cloudAuthErrorBox) cloudAuthErrorBox.classList.add('is-hidden');
  if (btnOpenNewTabForAuth) btnOpenNewTabForAuth.classList.add('is-hidden');

  cloudSignedOutBox.classList.add('is-hidden');
  cloudSignedInBox.classList.remove('is-hidden');
  setCloudModalTab(cloudModalActiveTab);
  cloudUserName.textContent = user.displayName || 'Entrenador';
  cloudUserEmail.textContent =
    (user.email || 'Cuenta conectada') + (user.emailVerified ? '' : ' · Pendiente verificar correo');
  updateBillingUI();

  const canAllSports = canSwitchAllSports();
  const lockedSport = getAssignedSportForSession();
  if (cloudSportAccessBox && cloudSportAccessTitle && cloudSportAccessSub) {
    cloudSportAccessBox.classList.toggle('is-admin', canAllSports);
    if (canAllSports) {
      cloudSportAccessTitle.textContent = 'Todos los 7 deportes habilitados';
      cloudSportAccessSub.textContent = isUserAdminActive()
        ? 'Acceso Admin Full: podés cambiar de deporte libremente y asignar sub-usuarios.'
        : 'Plan Club activo: los 7 deportes habilitados y gestión manual de sub-usuarios.';
    } else if (lockedSport) {
      cloudSportAccessTitle.textContent = 'Deporte asignado: ' + getSportMeta(lockedSport).name;
      cloudSportAccessSub.textContent = 'Esta cuenta usa 1 deporte fijo. El Plan Club habilita los 7 deportes.';
    } else {
      cloudSportAccessTitle.textContent = '1 deporte a elección (al completar perfil)';
      cloudSportAccessSub.textContent = 'Elegí tu deporte único en Perfil / Deporte. Solo el Plan Club habilita los 7.';
    }
    if (btnUpgradeSportAccess) {
      btnUpgradeSportAccess.classList.toggle('is-hidden', canAllSports);
    }
  }

  const isBootstrapAdmin =
    Boolean(user.emailVerified) &&
    (Boolean(cloudSession.isBootstrapAdmin) ||
      String(user.email || '').trim().toLowerCase() === ADMIN_BOOTSTRAP_EMAIL);
  if (cloudAdminPanel) {
    cloudAdminPanel.classList.toggle('is-hidden', !isBootstrapAdmin);
    if (isBootstrapAdmin && cloudLinkedAdminsList) {
      cloudLinkedAdminsList.innerHTML = '';
      const admins = Array.isArray(cloudSession.linkedAdmins) ? cloudSession.linkedAdmins : [];
      if (admins.length === 0) {
        const emptyRow = document.createElement('div');
        emptyRow.className = 'club-member-row';
        emptyRow.innerHTML = '<span>' + ADMIN_BOOTSTRAP_EMAIL + ' (principal)</span><span class="play-item-meta">Activo</span>';
        cloudLinkedAdminsList.appendChild(emptyRow);
      } else {
        admins.forEach(function (adm) {
          if (!adm || !adm.email) return;
          const row = document.createElement('div');
          row.className = 'club-member-row';
          const left = document.createElement('span');
          const isMain = adm.email === ADMIN_BOOTSTRAP_EMAIL;
          left.textContent = adm.email + (isMain ? ' (principal)' : '');
          row.appendChild(left);
          if (!isMain && window.PizarraCloud && window.PizarraCloud.unlinkAdminEmail) {
            const remBtn = document.createElement('button');
            remBtn.type = 'button';
            remBtn.className = 'btn btn-ghost btn-sm';
            remBtn.textContent = 'Quitar';
            remBtn.addEventListener('click', function () {
              window.PizarraCloud.unlinkAdminEmail(adm.email).then(
                function () {
                  showToast('Correo admin desvinculado');
                },
                function () {
                  showToast('No se pudo desvincular');
                }
              );
            });
            row.appendChild(remBtn);
          } else {
            const tag = document.createElement('span');
            tag.className = 'play-item-meta';
            tag.textContent = 'Vinculado';
            row.appendChild(tag);
          }
          cloudLinkedAdminsList.appendChild(row);
        });
      }
    }
  }

  cloudWorkspaceList.innerHTML = '';
  const workspaces = [{ id: '', name: 'Mi Playbook Personal (Nube privada)' }].concat(
    cloudSession.joinedClubs || []
  );
  workspaces.forEach(function (ws) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isActive = (cloudSession.activeClubId || '') === (ws.id || '');
    btn.className = isActive ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
    btn.style.justifyContent = 'space-between';
    btn.textContent = (isActive ? '✓ ' : '') + ws.name;
    btn.addEventListener('click', function () {
      if (!window.PizarraCloud || isActive) return;
      window.PizarraCloud.setWorkspace(ws.id || '').catch(function () {
        showToast('No se pudo cambiar de espacio');
      });
    });
    cloudWorkspaceList.appendChild(btn);
  });

  const hasActiveClub = Boolean(cloudSession.activeClubId && cloudSession.activeClub);
  if (cloudNoClubShareGuide) {
    cloudNoClubShareGuide.classList.toggle('is-hidden', hasActiveClub);
  }
  if (cloudShareByRoleWrap) {
    cloudShareByRoleWrap.classList.toggle('is-hidden', !hasActiveClub);
  }

  if (hasActiveClub) {
    cloudActiveClubAdminBox.classList.remove('is-hidden');
    cloudActiveClubTitle.textContent = cloudSession.activeClub.name || 'Club';
    const isCoach = canEditActivePlaybook();
    const isOwner = cloudSession.activeClub.ownerId === user.uid;
    const isAdminNow = isUserAdminActive();
    const canManageSubUsers = Boolean(user.emailVerified && canAllSports && (isOwner || isAdminNow));
    cloudActiveClubRole.textContent = isCoach ? 'Entrenador' : 'Jugador (lectura)';
    cloudActiveClubRole.className = 'play-phase-tag ' + (isCoach ? 'is-attack' : 'is-defense');

    updateShareRoleCard();

    if (cloudSubUsersSection) {
      cloudSubUsersSection.classList.toggle('is-hidden', !(isOwner || isAdminNow));
      if (subUsersPrivilegeTag) {
        subUsersPrivilegeTag.textContent = canAllSports ? 'Plan Club / Admin activo' : 'Requiere Plan Club';
      }
      if (subUserClubNotice) {
        subUserClubNotice.classList.toggle('is-hidden', canManageSubUsers);
      }
      if (subUserCreateForm) {
        subUserCreateForm.classList.toggle('is-hidden', !canManageSubUsers);
      }
      if (cloudSubUsersList) {
        cloudSubUsersList.innerHTML = '';
        if (canManageSubUsers) {
          const subUsers = Array.isArray(cloudSession.clubSubUsers) ? cloudSession.clubSubUsers : [];
          if (subUsers.length === 0) {
            const emptySub = document.createElement('div');
            emptySub.className = 'logo-uploader-sub';
            emptySub.textContent = 'Todavía no creaste sub-usuarios para este club. Creá uno arriba y asignale su deporte.';
            cloudSubUsersList.appendChild(emptySub);
          } else {
            subUsers.forEach(function (su) {
              if (!su || !su.email) return;
              const row = document.createElement('div');
              row.className = 'subuser-row';

              const meta = document.createElement('div');
              meta.className = 'subuser-meta';
              const nameEl = document.createElement('span');
              nameEl.className = 'subuser-name';
              nameEl.textContent = su.displayName || su.email;
              const mailEl = document.createElement('span');
              mailEl.className = 'subuser-email';
              mailEl.textContent = su.email + (su.uid ? ' · activo' : ' · pendiente primer ingreso');
              meta.appendChild(nameEl);
              meta.appendChild(mailEl);

              const ctrls = document.createElement('div');
              ctrls.className = 'subuser-controls';

              const spSel = document.createElement('select');
              spSel.className = 'subuser-sport-select';
              spSel.setAttribute('aria-label', 'Deporte asignado a ' + (su.displayName || su.email));
              SPORTS_ORDER.forEach(function (spId) {
                const opt = document.createElement('option');
                opt.value = spId;
                opt.textContent = getSportMeta(spId).name;
                spSel.appendChild(opt);
              });
              spSel.value = SPORTS_CATALOG[su.assignedSport] ? su.assignedSport : 'rugby';
              spSel.addEventListener('change', function () {
                if (!window.PizarraCloud || !window.PizarraCloud.updateClubSubUser) return;
                window.PizarraCloud
                  .updateClubSubUser({
                    clubId: cloudSession.activeClubId,
                    email: su.email,
                    role: su.role,
                    assignedSport: spSel.value,
                    uid: su.uid || ''
                  })
                  .then(
                    function () {
                      showToast('Deporte asignado a ' + (su.displayName || su.email) + ': ' + getSportMeta(spSel.value).name);
                    },
                    function (err) {
                      showToast((err && err.message) || 'No se pudo actualizar el deporte');
                    }
                  );
              });
              ctrls.appendChild(spSel);

              const roleBtn = document.createElement('button');
              roleBtn.type = 'button';
              roleBtn.className = 'btn btn-secondary btn-sm';
              roleBtn.textContent = su.role === 'coach' ? 'Entrenador' : 'Jugador';
              roleBtn.title = 'Alternar permiso entre Entrenador y Jugador';
              roleBtn.addEventListener('click', function () {
                if (!window.PizarraCloud || !window.PizarraCloud.updateClubSubUser) return;
                const nextRole = su.role === 'coach' ? 'player' : 'coach';
                if (nextRole === 'coach' && !isUserAdminActive() && getCoachCountInActiveClub() >= MAX_CLUB_COACHES) {
                  showToast('Tope de ' + MAX_CLUB_COACHES + ' entrenadores alcanzado. Liberá un cupo antes de promover.');
                  return;
                }
                window.PizarraCloud
                  .updateClubSubUser({
                    clubId: cloudSession.activeClubId,
                    email: su.email,
                    role: nextRole,
                    assignedSport: spSel.value,
                    uid: su.uid || ''
                  })
                  .then(
                    function () {
                      showToast('Rol actualizado a ' + (nextRole === 'coach' ? 'Entrenador' : 'Jugador'));
                    },
                    function (err) {
                      showToast((err && err.message) || 'No se pudo cambiar el rol');
                    }
                  );
              });
              ctrls.appendChild(roleBtn);

              const isConfirmSub = pendingSubUserRemoveEmail === su.email;
              const remSubBtn = document.createElement('button');
              remSubBtn.type = 'button';
              remSubBtn.className = isConfirmSub ? 'btn btn-danger-ghost btn-sm' : 'btn btn-ghost btn-sm';
              remSubBtn.textContent = isConfirmSub ? '¿Quitar?' : '×';
              remSubBtn.addEventListener('click', function () {
                if (pendingSubUserRemoveEmail !== su.email) {
                  pendingSubUserRemoveEmail = su.email;
                  renderCloudModal();
                  return;
                }
                pendingSubUserRemoveEmail = null;
                window.PizarraCloud
                  .removeClubSubUser({
                    clubId: cloudSession.activeClubId,
                    email: su.email,
                    uid: su.uid || ''
                  })
                  .then(
                    function () {
                      showToast('Sub-usuario quitado del club');
                    },
                    function () {
                      showToast('No se pudo quitar el sub-usuario');
                    }
                  );
              });
              ctrls.appendChild(remSubBtn);

              row.appendChild(meta);
              row.appendChild(ctrls);
              cloudSubUsersList.appendChild(row);
            });
          }
        }
      }
    }

    cloudMembersList.innerHTML = '';
    (cloudSession.members || []).forEach(function (m) {
      const row = document.createElement('div');
      row.className = 'club-member-row';
      const left = document.createElement('span');
      const sportTag = m.assignedSport && SPORTS_CATALOG[m.assignedSport] ? ' · ' + getSportMeta(m.assignedSport).name : '';
      left.textContent = (m.displayName || 'Miembro') + (m.uid === user.uid ? ' (vos)' : '') + sportTag;
      const right = document.createElement('div');
      right.style.display = 'flex';
      right.style.alignItems = 'center';
      right.style.gap = '6px';
      right.style.flexWrap = 'wrap';

      if ((isOwner || isAdminNow) && m.uid !== user.uid && window.PizarraCloud) {
        if (canAllSports && window.PizarraCloud.setMemberAssignedSport) {
          const spSel = document.createElement('select');
          spSel.className = 'subuser-sport-select';
          spSel.setAttribute('aria-label', 'Asignar deporte a ' + (m.displayName || 'miembro'));
          const emptyOpt = document.createElement('option');
          emptyOpt.value = '';
          emptyOpt.textContent = 'Deporte...';
          spSel.appendChild(emptyOpt);
          SPORTS_ORDER.forEach(function (spId) {
            const opt = document.createElement('option');
            opt.value = spId;
            opt.textContent = getSportMeta(spId).name;
            spSel.appendChild(opt);
          });
          spSel.value = m.assignedSport && SPORTS_CATALOG[m.assignedSport] ? m.assignedSport : '';
          spSel.addEventListener('change', function () {
            window.PizarraCloud
              .setMemberAssignedSport(cloudSession.activeClubId, m.uid, spSel.value, m.email || '')
              .then(
                function () {
                  showToast(
                    spSel.value
                      ? 'Deporte asignado: ' + getSportMeta(spSel.value).name
                      : 'Asignación de deporte quitada'
                  );
                },
                function () {
                  showToast('No se pudo asignar el deporte');
                }
              );
          });
          right.appendChild(spSel);
        }

        const roleBtn = document.createElement('button');
        roleBtn.type = 'button';
        roleBtn.className = 'btn btn-secondary btn-sm';
        roleBtn.textContent = m.role === 'coach' ? 'Entrenador ▾' : 'Jugador ▾';
        roleBtn.title = 'Cambiar permiso entre Entrenador (edición) y Jugador (solo lectura)';
        roleBtn.addEventListener('click', function () {
          const nextRole = m.role === 'coach' ? 'player' : 'coach';
          if (nextRole === 'coach' && !isUserAdminActive() && getCoachCountInActiveClub() >= MAX_CLUB_COACHES) {
            showToast('Tope de ' + MAX_CLUB_COACHES + ' entrenadores alcanzado. Pasá otro entrenador a Jugador primero.');
            return;
          }
          window.PizarraCloud.setMemberRole(cloudSession.activeClubId, m.uid, nextRole).catch(function (err) {
            showToast((err && err.message) || 'No se pudo cambiar el rol');
          });
        });
        right.appendChild(roleBtn);

        const isConfirmingRemove = pendingMemberRemoveUid === m.uid;
        const remBtn = document.createElement('button');
        remBtn.type = 'button';
        remBtn.className = isConfirmingRemove ? 'btn btn-danger-ghost btn-sm' : 'btn btn-ghost btn-sm';
        remBtn.textContent = isConfirmingRemove ? '¿Quitar?' : '×';
        remBtn.title = isConfirmingRemove ? 'Confirmar quitar del club' : 'Quitar miembro del club';
        remBtn.addEventListener('click', function () {
          if (pendingMemberRemoveUid !== m.uid) {
            pendingMemberRemoveUid = m.uid;
            renderCloudModal();
            return;
          }
          pendingMemberRemoveUid = null;
          window.PizarraCloud.removeMember(cloudSession.activeClubId, m.uid, m.email || '').then(
            function () {
              showToast('Miembro quitado del club');
            },
            function () {
              showToast('No se pudo quitar al miembro');
            }
          );
        });
        right.appendChild(remBtn);
      } else {
        const tag = document.createElement('span');
        tag.className = 'play-item-meta';
        tag.textContent = m.role === 'coach' ? 'Entrenador' : 'Jugador';
        right.appendChild(tag);
      }

      row.appendChild(left);
      row.appendChild(right);
      cloudMembersList.appendChild(row);
    });
  } else {
    cloudActiveClubAdminBox.classList.add('is-hidden');
  }
}

function openCloudModal(initialMode, initialTab) {
  pendingMemberRemoveUid = null;
  pendingSubUserRemoveEmail = null;
  if (initialMode && !cloudSession.user) {
    setAuthMode(initialMode);
  }
  if (initialTab) {
    cloudModalActiveTab = initialTab;
  }
  renderCloudModal();
  cloudModal.classList.add('open');
}

function closeCloudModal() {
  pendingMemberRemoveUid = null;
  pendingSubUserRemoveEmail = null;
  cloudModal.classList.remove('open');
}

// Onboarding Modal Controls
function isOnboardingSportLocked() {
  return Boolean(
    cloudSession.user &&
      !canSwitchAllSports() &&
      cloudSession.profile &&
      cloudSession.profile.onboardingCompleted &&
      cloudSession.profile.primarySport
  );
}

function renderOnboardingSportGrid() {
  if (!onboardingSportGrid) return;
  const locked = isOnboardingSportLocked();
  const lockedSport = locked ? getAssignedSportForSession() || cloudSession.profile.primarySport : '';
  onboardingSportGrid.querySelectorAll('.onboarding-sport-btn').forEach(function (btn) {
    const isSel = btn.dataset.onbSport === selectedOnboardingSport;
    const isBlocked = Boolean(locked && btn.dataset.onbSport !== lockedSport);
    btn.classList.toggle('active', isSel);
    btn.classList.toggle('is-locked', isBlocked);
    btn.disabled = isBlocked;
  });
}

function openOnboardingModal() {
  if (!onboardingModal) return;
  const prof = cloudSession.profile || {};
  const lockedSport = getAssignedSportForSession();
  selectedOnboardingSport =
    lockedSport || (prof.primarySport && SPORTS_CATALOG[prof.primarySport] ? prof.primarySport : state.sport || 'rugby');
  renderOnboardingSportGrid();
  if (onboardingSportLockNote) {
    if (canSwitchAllSports()) {
      onboardingSportLockNote.innerHTML =
        'Tenés acceso a <strong>los 7 deportes</strong> y podés cambiar cuando quieras desde la barra superior.';
    } else if (isOnboardingSportLocked()) {
      onboardingSportLockNote.innerHTML =
        'Tu cuenta tiene asignado el deporte <strong>' +
        getSportMeta(selectedOnboardingSport).name +
        '</strong> de forma permanente. Para usar los 7 deportes necesitás el <strong>Plan Club</strong>.';
    } else {
      onboardingSportLockNote.innerHTML =
        'Elegí tu deporte único para esta cuenta (luego queda fijado al deporte elegido). Solo el <strong>Plan Club</strong> habilita los 7 deportes.';
    }
  }
  if (onbDisplayNameInput) {
    onbDisplayNameInput.value = prof.displayName || (cloudSession.user && cloudSession.user.displayName) || '';
  }
  if (onbCategoryInput) {
    onbCategoryInput.value = prof.defaultCategory || 'Primera';
  }
  if (onbClubNameInput) {
    onbClubNameInput.value = prof.clubName || state.clubName || '';
  }
  const isAdmin = isUserAdminActive();
  if (onboardingPlanTitle) {
    onboardingPlanTitle.textContent = isAdmin ? '2. Cuenta Admin Full vinculada' : '2. Plan de inicio recomendado';
  }
  if (onboardingPlanDesc) {
    onboardingPlanDesc.innerHTML = isAdmin
      ? 'Tu cuenta tiene <strong>Plan Admin Full ilimitado</strong> sin costo ni suscripción mensual.'
      : 'Activá <strong>14 días de prueba gratis</strong> sin tarjeta para desbloquear guardado en la nube, o elegí un plan mensual ahora.';
  }
  if (btnSaveOnboardingTrial) {
    btnSaveOnboardingTrial.textContent = isAdmin ? 'Guardar perfil (Admin Full activo)' : 'Guardar y activar 14 días gratis';
  }
  if (btnSaveOnboardingGoBilling) {
    btnSaveOnboardingGoBilling.classList.toggle('is-hidden', isAdmin);
  }
  onboardingModal.classList.add('open');
}

function closeOnboardingModal() {
  if (onboardingModal) onboardingModal.classList.remove('open');
}

if (btnCloseOnboardingModal) {
  btnCloseOnboardingModal.addEventListener('click', closeOnboardingModal);
}
if (onboardingModal) {
  onboardingModal.addEventListener('click', function (e) {
    if (e.target === onboardingModal) closeOnboardingModal();
  });
}
if (onboardingSportGrid) {
  onboardingSportGrid.addEventListener('click', function (e) {
    const btn = e.target.closest('.onboarding-sport-btn');
    if (!btn || !btn.dataset.onbSport || btn.disabled) return;
    if (isOnboardingSportLocked()) {
      const lockedSport = getAssignedSportForSession() || (cloudSession.profile && cloudSession.profile.primarySport);
      if (lockedSport && btn.dataset.onbSport !== lockedSport) {
        showToast('Tu cuenta ya tiene asignado ' + getSportMeta(lockedSport).name + '. El Plan Club habilita los 7 deportes.');
        return;
      }
    }
    selectedOnboardingSport = btn.dataset.onbSport;
    renderOnboardingSportGrid();
  });
}

async function handleSaveOnboarding(activateTrial, openBillingAfter) {
  if (!window.PizarraCloud) return;
  if (!cloudSession.user) {
    closeOnboardingModal();
    openCloudModal('register');
    showToast('Primero creá tu cuenta o iniciá sesión');
    return;
  }
  if (!cloudSession.user.emailVerified) {
    closeOnboardingModal();
    openCloudModal();
    showToast('Verificá tu correo antes de guardar la configuración');
    return;
  }
  const displayName = ((onbDisplayNameInput && onbDisplayNameInput.value) || '').trim();
  const clubName = ((onbClubNameInput && onbClubNameInput.value) || '').trim();
  const defaultCategory = ((onbCategoryInput && onbCategoryInput.value) || '').trim() || 'Primera';
  const isAdmin = isUserAdminActive();
  const finalSport = isOnboardingSportLocked()
    ? getAssignedSportForSession() || cloudSession.profile.primarySport
    : selectedOnboardingSport;

  try {
    await window.PizarraCloud.saveOnboardingProfile({
      displayName: displayName,
      clubName: clubName,
      clubLogo: state.clubLogo || '',
      primarySport: finalSport,
      defaultCategory: defaultCategory,
      activateTrial: Boolean(activateTrial && !isAdmin)
    });
    if (clubName) {
      state.clubName = clubName;
      saveClubNameToStorage(clubName);
    }
    if (finalSport && finalSport !== state.sport) {
      switchSport(finalSport, true);
    } else {
      updateUI();
    }
    closeOnboardingModal();
    showToast(isAdmin ? 'Perfil Admin Full guardado' : activateTrial ? 'Perfil guardado · Prueba de 14 días activada' : 'Perfil y deporte guardados');
    if (openBillingAfter && !isAdmin) {
      openBillingModal();
    }
  } catch (err) {
    showToast((err && err.message) || 'No se pudo guardar el perfil');
  }
}

if (btnSaveOnboardingTrial) {
  btnSaveOnboardingTrial.addEventListener('click', function () {
    handleSaveOnboarding(true, false);
  });
}
if (btnSaveOnboardingGoBilling) {
  btnSaveOnboardingGoBilling.addEventListener('click', function () {
    handleSaveOnboarding(false, true);
  });
}
if (btnOpenOnboardingEdit) {
  btnOpenOnboardingEdit.addEventListener('click', function () {
    closeCloudModal();
    openOnboardingModal();
  });
}

// Billing Modal Controls
function renderBillingModalChoices() {
  if (billingPlanChoiceGroup) {
    billingPlanChoiceGroup.querySelectorAll('.role-choice-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.billPlan === selectedBillPlan);
    });
  }
  if (billingProviderGroup) {
    billingProviderGroup.querySelectorAll('.role-choice-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.billProvider === selectedBillProvider);
    });
  }
  updateBillingPlanChoiceLabels();
  updateBillingUI();
}

function openBillingModal(presetPlan) {
  if (presetPlan === 'pro' || presetPlan === 'club') {
    selectedBillPlan = presetPlan;
  }
  renderBillingModalChoices();
  if (billingModal) billingModal.classList.add('open');
}

function closeBillingModal() {
  if (billingModal) billingModal.classList.remove('open');
}

if (btnOpenBilling) {
  btnOpenBilling.addEventListener('click', function () {
    openBillingModal();
  });
}
if (btnManagePlanModal) {
  btnManagePlanModal.addEventListener('click', function () {
    closeCloudModal();
    openBillingModal();
  });
}
if (btnCloseBillingModal) {
  btnCloseBillingModal.addEventListener('click', closeBillingModal);
}
if (billingModal) {
  billingModal.addEventListener('click', function (e) {
    if (e.target === billingModal) closeBillingModal();
  });
}
if (billingPlanChoiceGroup) {
  billingPlanChoiceGroup.addEventListener('click', function (e) {
    const btn = e.target.closest('.role-choice-btn');
    if (!btn || !btn.dataset.billPlan) return;
    selectedBillPlan = btn.dataset.billPlan;
    renderBillingModalChoices();
  });
}
if (billingProviderGroup) {
  billingProviderGroup.addEventListener('click', function (e) {
    const btn = e.target.closest('.role-choice-btn');
    if (!btn || !btn.dataset.billProvider) return;
    selectedBillProvider = btn.dataset.billProvider;
    renderBillingModalChoices();
  });
}
if (btnActivateTrialFromBilling) {
  btnActivateTrialFromBilling.addEventListener('click', async function () {
    if (!window.PizarraCloud || !cloudSession.user) {
      closeBillingModal();
      openCloudModal('register');
      showToast('Creá tu cuenta primero para activar los 14 días gratis');
      return;
    }
    if (!cloudSession.user.emailVerified) {
      closeBillingModal();
      openCloudModal();
      showToast('Verificá tu correo primero para activar la prueba');
      return;
    }
    const res = await window.PizarraCloud.activateFreeTrial();
    if (res && res.ok) {
      showToast(res.alreadyClaimed ? 'Tu prueba gratis ya estaba registrada' : '¡14 días de prueba gratis activados!');
      updateBillingUI();
    } else {
      showToast('No se pudo activar la prueba gratis');
    }
  });
}
if (btnStartSubscriptionCheckout) {
  btnStartSubscriptionCheckout.addEventListener('click', async function () {
    if (!cloudSession.user || !window.PizarraCloud) {
      closeBillingModal();
      openCloudModal('register');
      showToast('Iniciá sesión para continuar con la suscripción mensual');
      return;
    }
    btnStartSubscriptionCheckout.disabled = true;
    const prevLabel = btnStartSubscriptionCheckout.textContent;
    btnStartSubscriptionCheckout.textContent = 'Conectando pasarela...';
    try {
      const token = await window.PizarraCloud.getIdToken();
      const resp = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: token ? 'Bearer ' + token : ''
        },
        body: JSON.stringify({
          plan: selectedBillPlan,
          provider: selectedBillProvider,
          cadence: landingState.cadence || 'monthly'
        })
      });
      const data = await resp.json().catch(function () {
        return null;
      });
      if (resp.ok && data && data.adminBypass) {
        if (billingBackendNotice) {
          billingBackendNotice.textContent = data.message || 'Cuenta Admin Full activa sin suscripción.';
        }
        showToast('Tu cuenta Admin ya tiene acceso Full Ilimitado');
        updateBillingUI();
        return;
      }
      if (resp.ok && data && data.checkoutUrl) {
        if (billingBackendNotice) {
          billingBackendNotice.textContent = 'Checkout listo. Redirigiendo a ' + (selectedBillProvider === 'paddle' ? 'Paddle' : 'Mercado Pago') + '...';
        }
        window.location.href = data.checkoutUrl;
        return;
      }
      const msg =
        (data && (data.error || data.message)) ||
        'El servidor de cobros no tiene activadas las llaves de pago en este entorno (endpoint /api/billing/checkout).';
      if (billingBackendNotice) {
        billingBackendNotice.textContent = msg;
      }
      showToast('Pasarela pendiente de llaves de servidor');
    } catch (err) {
      if (billingBackendNotice) {
        billingBackendNotice.textContent =
          'No hay backend de cobros activo en esta URL estática. Ejecutá "npm run dev" con server.ts y configurá .env.';
      }
      showToast('Sin backend de pagos conectado en este host');
    } finally {
      btnStartSubscriptionCheckout.disabled = false;
      btnStartSubscriptionCheckout.textContent = prevLabel;
    }
  });
}

function handleShareClubSessionClick() {
  if (
    !quickLiveState.active &&
    cloudSession.user &&
    cloudSession.user.emailVerified &&
    cloudSession.activeClubId &&
    cloudSession.activeClub
  ) {
    openCloudModal(null, 'share');
    updateShareRoleCard();
    return;
  }
  openQuickLiveModal();
}

if (btnShareClubSession) {
  btnShareClubSession.addEventListener('click', handleShareClubSessionClick);
}

const btnTopbarOpenAssistant = document.getElementById('btnTopbarOpenAssistant');
if (btnTopbarOpenAssistant) {
  btnTopbarOpenAssistant.addEventListener('click', function () {
    if (typeof topbarMoreMenu !== 'undefined' && topbarMoreMenu) {
      topbarMoreMenu.classList.add('is-hidden');
    }
    if (typeof btnTopbarMore !== 'undefined' && btnTopbarMore) {
      btnTopbarMore.setAttribute('aria-expanded', 'false');
    }
    assistantHelper.open();
  });
}

window.addEventListener('tactika:lang-change', function () {
  if (tabCelulasBtn) {
    tabCelulasBtn.textContent = getSportUnitLabel(state.sport);
  }
});

if (cloudModalTabs) {
  cloudModalTabs.addEventListener('click', function (e) {
    const tabBtn = e.target.closest('.cloud-modal-tab');
    if (!tabBtn || !tabBtn.dataset.cloudTab) return;
    setCloudModalTab(tabBtn.dataset.cloudTab);
  });
}

[btnUpgradeClubFromSport, btnUpgradeSportAccess, btnUpgradeFromSubUsers].forEach(function (upBtn) {
  if (!upBtn) return;
  upBtn.addEventListener('click', function () {
    closeCloudModal();
    openBillingModal('club');
  });
});

if (adminLinkForm) {
  adminLinkForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!window.PizarraCloud || !window.PizarraCloud.linkAdminEmail) return;
    const rawEmail = ((adminLinkEmailInput && adminLinkEmailInput.value) || '').trim();
    if (!rawEmail) {
      showToast('Ingresá un correo para vincular');
      return;
    }
    try {
      const linked = await window.PizarraCloud.linkAdminEmail(rawEmail);
      if (adminLinkEmailInput) adminLinkEmailInput.value = '';
      showToast('Admin vinculado: ' + linked);
    } catch (err) {
      showToast((err && err.message) || 'No se pudo vincular el correo');
    }
  });
}

const adminQuickUserForm = document.getElementById('adminQuickUserForm');
if (adminQuickUserForm) {
  adminQuickUserForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (isCreatingSubUser || !window.PizarraCloud || !window.PizarraCloud.createClubSubUser) return;
    const nameEl = document.getElementById('adminQuickNameInput');
    const emailEl = document.getElementById('adminQuickEmailInput');
    const sportEl = document.getElementById('adminQuickSportSelect');
    const roleEl = document.getElementById('adminQuickRoleSelect');
    const passEl = document.getElementById('adminQuickPasswordInput');
    const btnEl = document.getElementById('btnAdminQuickCreateUser');

    const displayName = ((nameEl && nameEl.value) || '').trim();
    const email = ((emailEl && emailEl.value) || '').trim();
    const assignedSport = (sportEl && sportEl.value) || 'rugby';
    const role = (roleEl && roleEl.value) === 'coach' ? 'coach' : 'player';
    const password = (passEl && passEl.value) || '';
    if (!displayName || !email) {
      showToast('Completá nombre y correo del usuario');
      return;
    }

    isCreatingSubUser = true;
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = 'Creando...';
    }
    try {
      let targetClubId = cloudSession.activeClubId || '';
      if (!targetClubId || !cloudSession.activeClub || cloudSession.activeClub.ownerId !== (cloudSession.user && cloudSession.user.uid)) {
        // Reuse an owned club if present, otherwise auto-create one for the admin
        const ownedClub = (cloudSession.joinedClubs || []).find(function (c) {
          return c && c.ownerId === (cloudSession.user && cloudSession.user.uid);
        });
        if (ownedClub && ownedClub.id) {
          targetClubId = ownedClub.id;
          if (typeof window.PizarraCloud.setWorkspace === 'function') {
            await window.PizarraCloud.setWorkspace(targetClubId);
          }
        } else if (typeof window.PizarraCloud.createClub === 'function') {
          const created = await window.PizarraCloud.createClub(
            (state.clubName || 'Táctika Admin').slice(0, 80),
            state.clubLogo || '',
            assignedSport,
            'Primera'
          );
          targetClubId = created && created.clubId ? created.clubId : '';
        }
      }
      if (!targetClubId) {
        throw new Error('No se pudo preparar un club base para asignar el usuario');
      }
      const res = await window.PizarraCloud.createClubSubUser({
        clubId: targetClubId,
        displayName: displayName,
        email: email,
        password: password,
        role: role,
        assignedSport: assignedSport
      });
      if (nameEl) nameEl.value = '';
      if (emailEl) emailEl.value = '';
      if (passEl) passEl.value = '';
      if (res && res.warning) {
        showToast(res.warning);
      } else {
        showToast(
          (res && res.passwordCreated ? 'Usuario creado sin suscripción · ' : 'Usuario asignado sin suscripción · ') +
            getSportMeta(assignedSport).name
        );
      }
      if (typeof renderAdminUsersModal === 'function') renderAdminUsersModal();
    } catch (err) {
      showToast((err && err.message) || 'No se pudo crear el usuario');
    } finally {
      isCreatingSubUser = false;
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = 'Crear usuario';
      }
    }
  });
}

if (subUserCreateForm) {
  subUserCreateForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (isCreatingSubUser || !window.PizarraCloud || !window.PizarraCloud.createClubSubUser) return;
    if (!cloudSession.activeClubId) {
      showToast('Primero creá o seleccioná un club');
      return;
    }
    const displayName = ((subUserNameInput && subUserNameInput.value) || '').trim();
    const email = ((subUserEmailInput && subUserEmailInput.value) || '').trim();
    const assignedSport = (subUserSportSelect && subUserSportSelect.value) || 'rugby';
    const role = (subUserRoleSelect && subUserRoleSelect.value) === 'coach' ? 'coach' : 'player';
    const password = (subUserPasswordInput && subUserPasswordInput.value) || '';
    if (role === 'coach' && !isUserAdminActive() && getCoachCountInActiveClub() >= MAX_CLUB_COACHES) {
      showToast('El Plan Club admite hasta ' + MAX_CLUB_COACHES + ' entrenadores. Podés crearlo como Jugador.');
      return;
    }

    isCreatingSubUser = true;
    if (btnCreateSubUser) {
      btnCreateSubUser.disabled = true;
      btnCreateSubUser.textContent = 'Creando...';
    }
    try {
      const res = await window.PizarraCloud.createClubSubUser({
        clubId: cloudSession.activeClubId,
        displayName: displayName,
        email: email,
        password: password,
        role: role,
        assignedSport: assignedSport
      });
      if (subUserNameInput) subUserNameInput.value = '';
      if (subUserEmailInput) subUserEmailInput.value = '';
      if (subUserPasswordInput) subUserPasswordInput.value = '';
      if (res && res.warning) {
        showToast(res.warning);
      } else {
        showToast(
          (res && res.passwordCreated ? 'Sub-usuario creado y asignado a ' : 'Sub-usuario asignado a ') +
            getSportMeta(assignedSport).name
        );
      }
      if (typeof renderAdminUsersModal === 'function') renderAdminUsersModal();
    } catch (err) {
      showToast((err && err.message) || 'No se pudo crear el sub-usuario');
    } finally {
      isCreatingSubUser = false;
      if (btnCreateSubUser) {
        btnCreateSubUser.disabled = false;
        btnCreateSubUser.textContent = 'Crear / Asignar';
      }
    }
  });
}

if (btnCloseQuickLiveModal) {
  btnCloseQuickLiveModal.addEventListener('click', closeQuickLiveModal);
}
if (quickLiveModal) {
  quickLiveModal.addEventListener('click', function (e) {
    if (e.target === quickLiveModal) closeQuickLiveModal();
  });
}
if (quickLiveModeTabs) {
  quickLiveModeTabs.addEventListener('click', function (e) {
    const btn = e.target.closest('.auth-tab-btn');
    if (!btn || !btn.dataset.quickTab) return;
    quickLiveState.modalTab = btn.dataset.quickTab === 'join' ? 'join' : 'host';
    renderQuickLiveModal();
  });
}
if (quickHostPermGroup) {
  quickHostPermGroup.addEventListener('click', function (e) {
    const btn = e.target.closest('.role-choice-btn');
    if (!btn || !btn.dataset.quickPerm) return;
    quickLiveState.hostAllowCoEdit = btn.dataset.quickPerm === 'coedit';
    renderQuickLiveModal();
  });
}
if (btnStartQuickLive) {
  btnStartQuickLive.addEventListener('click', function () {
    startQuickLiveSession(
      quickHostNameInput ? quickHostNameInput.value : '',
      quickLiveState.hostAllowCoEdit
    );
  });
}
if (quickHostNameInput) {
  quickHostNameInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      startQuickLiveSession(quickHostNameInput.value, quickLiveState.hostAllowCoEdit);
    }
  });
}
if (btnJoinQuickLive) {
  btnJoinQuickLive.addEventListener('click', function () {
    joinQuickLiveSession(
      quickJoinCodeInput ? quickJoinCodeInput.value : '',
      quickJoinNameInput ? quickJoinNameInput.value : ''
    );
  });
}
if (quickJoinNameInput) {
  quickJoinNameInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      joinQuickLiveSession(
        quickJoinCodeInput ? quickJoinCodeInput.value : '',
        quickJoinNameInput.value
      );
    }
  });
}
if (btnCopyQuickLiveCode) {
  btnCopyQuickLiveCode.addEventListener('click', function () {
    if (quickLiveState.code) {
      copyTextWithFeedback(quickLiveState.code, 'Código copiado: ' + quickLiveState.code);
    }
  });
}
if (btnCopyQuickLiveLink) {
  btnCopyQuickLiveLink.addEventListener('click', function () {
    if (quickLiveState.code) {
      copyTextWithFeedback(getQuickLiveUrl(quickLiveState.code), 'Link directo de la sesión copiado');
    }
  });
}
if (btnOpenLiveBoardFromQuick) {
  btnOpenLiveBoardFromQuick.addEventListener('click', function () {
    closeQuickLiveModal();
    openLiveMode();
  });
}
if (btnLeaveQuickLiveFromModal) {
  btnLeaveQuickLiveFromModal.addEventListener('click', function () {
    leaveOrEndQuickLiveSession(false);
    closeQuickLiveModal();
  });
}
if (btnSwitchQuickToCloud) {
  btnSwitchQuickToCloud.addEventListener('click', function () {
    closeQuickLiveModal();
    openCloudModal();
  });
}
if (btnQuickLiveFromCloudModal) {
  btnQuickLiveFromCloudModal.addEventListener('click', function () {
    closeCloudModal();
    openQuickLiveModal();
  });
}

if (btnCopyQuickCode) {
  btnCopyQuickCode.addEventListener('click', function () {
    const code = (collabCodeText && collabCodeText.textContent || '').trim();
    if (!code || code === '---') return;
    copyTextWithFeedback(code, 'Código de sesión copiado: ' + code);
  });
}

if (shareRoleSelectorGroup) {
  shareRoleSelectorGroup.addEventListener('click', function (e) {
    const btn = e.target.closest('.role-choice-btn');
    if (!btn || btn.disabled || !btn.dataset.shareRole) return;
    shareInviteRole = btn.dataset.shareRole === 'coach' ? 'coach' : 'player';
    updateShareRoleCard();
  });
}

if (btnCopyUnifiedCode) {
  btnCopyUnifiedCode.addEventListener('click', function () {
    const code = (shareActiveCodeDisplay && shareActiveCodeDisplay.textContent || '').trim();
    if (!code || code === '---' || code === 'Sin generar') return;
    copyTextWithFeedback(
      code,
      (shareInviteRole === 'coach' ? 'Código Entrenadores' : 'Código Jugadores') + ' copiado: ' + code
    );
  });
}

if (btnCopyUnifiedLink) {
  btnCopyUnifiedLink.addEventListener('click', function () {
    const code = (shareActiveCodeDisplay && shareActiveCodeDisplay.textContent || '').trim();
    if (!code || code === '---' || code === 'Sin generar') return;
    copyTextWithFeedback(
      getClubSessionInviteUrl(code, true),
      (shareInviteRole === 'coach' ? 'Link Entrenadores (edición)' : 'Link Jugadores (lectura)') + ' copiado'
    );
  });
}

if (btnCopyLiveClubLink) {
  btnCopyLiveClubLink.addEventListener('click', function () {
    if (quickLiveState.active && quickLiveState.code) {
      copyTextWithFeedback(
        getQuickLiveUrl(quickLiveState.code),
        'Link de sesión en vivo copiado'
      );
      return;
    }
    if (!cloudSession.activeClub) return;
    const isCoach = canEditActivePlaybook();
    const staffCode = cloudSession.activeClub.staffInviteCode || '';
    const codeToUse = isCoach && shareInviteRole === 'coach' && staffCode ? staffCode : cloudSession.activeClub.inviteCode;
    copyTextWithFeedback(
      getClubSessionInviteUrl(codeToUse, true),
      'Link de sesión del club copiado'
    );
  });
}

if (btnToggleLiveCollab) {
  btnToggleLiveCollab.addEventListener('click', function () {
    if (quickLiveState.active) {
      leaveOrEndQuickLiveSession(false);
      return;
    }
    if (!cloudSession.user || !cloudSession.activeClubId || !window.PizarraCloud) return;
    const ls = cloudSession.liveSession;
    const liveActive = Boolean(ls && ls.active);
    const participating = isLiveCollabParticipating();
    const isOwner = Boolean(cloudSession.activeClub && cloudSession.activeClub.ownerId === cloudSession.user.uid);
    const isHostOrOwner = isOwner || Boolean(ls && ls.hostUid === cloudSession.user.uid);

    if (liveActive && participating) {
      if (isHostOrOwner) {
        collabState.following = false;
        collabState.autoJoinLive = false;
        collabState.lastAppliedRev = -1;
        collabState.lastLocalPushedRev = -1;
        if (livePushTimer) {
          clearTimeout(livePushTimer);
          livePushTimer = null;
        }
        window.PizarraCloud.endLiveSession(cloudSession.activeClubId).then(
          function () {
            syncPresenceNow(false);
            updateCollabUI();
            showToast('Sesión en vivo finalizada');
          },
          function () {
            showToast('No se pudo finalizar la sesión en vivo');
          }
        );
      } else {
        collabState.following = false;
        collabState.autoJoinLive = false;
        syncPresenceNow(false);
        updateCollabUI();
        showToast('Saliste de la sesión en vivo');
      }
      return;
    }

    if (liveActive && !participating) {
      collabState.following = true;
      collabState.lastAppliedRev = Number(ls.rev) || 0;
      applyRemoteLiveSession(ls);
      syncPresenceNow(false);
      updateCollabUI();
      showToast('Te sumaste a la sesión en vivo de ' + (ls.hostName || 'tu club'));
      return;
    }

    if (!canEditActivePlaybook()) {
      showToast('Solo los entrenadores pueden iniciar una sesión en vivo');
      return;
    }

    collabState.following = true;
    collabState.lastLocalPushedRev = 1;
    window.PizarraCloud
      .startLiveSession(
        cloudSession.activeClubId,
        serializeBoardForLiveSession(),
        clone(liveState.strokes || []).slice(0, 120),
        true
      )
      .then(
        function () {
          syncPresenceNow(false);
          updateCollabUI();
          showToast('Sesión en vivo iniciada. Compartí el código o QR con tu equipo');
        },
        function () {
          collabState.following = false;
          showToast('No se pudo iniciar la sesión en vivo');
        }
      );
  });
}

if (btnToggleCoEdit) {
  btnToggleCoEdit.addEventListener('click', function () {
    if (quickLiveState.active) {
      toggleQuickLiveCoEdit();
      return;
    }
    if (!cloudSession.activeClubId || !cloudSession.liveSession || !window.PizarraCloud) return;
    const nextVal = !cloudSession.liveSession.allowCoEdit;
    window.PizarraCloud.setLiveSessionCoEdit(cloudSession.activeClubId, nextVal).then(
      function () {
        showToast(
          nextVal
            ? 'Co-edición habilitada: todo el staff conectado puede editar'
            : 'Solo el anfitrión edita la pizarra en vivo'
        );
      },
      function () {
        showToast('No se pudo cambiar el modo de edición');
      }
    );
  });
}

// Live Overlay QR Popup
let activeLiveQrUrl = '';
if (btnLiveShowQr) {
  btnLiveShowQr.addEventListener('click', function () {
    if (quickLiveState.active && quickLiveState.code) {
      activeLiveQrUrl = getQuickLiveUrl(quickLiveState.code);
      if (liveQrSubText) {
        liveQrSubText.textContent = quickLiveState.allowCoEdit
          ? 'Sesión en vivo (pueden editar) · Poné tu nombre y entrás'
          : 'Sesión en vivo (solo lectura) · Poné tu nombre y entrás';
      }
      if (liveQrCodeText) liveQrCodeText.textContent = quickLiveState.code;
      if (liveQrCanvas) {
        renderQrToCanvas(liveQrCanvas, activeLiveQrUrl, 210);
      }
      if (liveQrBackdrop) liveQrBackdrop.classList.add('open');
      return;
    }
    if (!cloudSession.user || !cloudSession.activeClubId || !cloudSession.activeClub) {
      closeLiveMode();
      openQuickLiveModal('host');
      showToast('Poné tu nombre para iniciar la sesión y generar el código QR');
      return;
    }
    const code = cloudSession.activeClub.inviteCode || '';
    if (!code) return;
    activeLiveQrUrl = getClubSessionInviteUrl(code, true);
    if (liveQrSubText) {
      liveQrSubText.textContent = 'Acceso solo lectura en vivo · Club ' + (cloudSession.activeClub.name || '');
    }
    if (liveQrCodeText) liveQrCodeText.textContent = code;
    if (liveQrCanvas) {
      renderQrToCanvas(liveQrCanvas, activeLiveQrUrl, 210);
    }
    if (liveQrBackdrop) liveQrBackdrop.classList.add('open');
  });
}
if (btnCloseLiveQr) {
  btnCloseLiveQr.addEventListener('click', function () {
    if (liveQrBackdrop) liveQrBackdrop.classList.remove('open');
  });
}
if (liveQrBackdrop) {
  liveQrBackdrop.addEventListener('click', function (e) {
    if (e.target === liveQrBackdrop) liveQrBackdrop.classList.remove('open');
  });
}
if (btnCopyLiveQrLink) {
  btnCopyLiveQrLink.addEventListener('click', function () {
    if (activeLiveQrUrl) {
      copyTextWithFeedback(activeLiveQrUrl, 'Enlace QR para jugadores copiado');
    }
  });
}

btnCloudSync.addEventListener('click', function () {
  openCloudModal();
});
btnOpenCloudModal.addEventListener('click', function () {
  openCloudModal();
});
btnCloseCloudModal.addEventListener('click', closeCloudModal);
cloudModal.addEventListener('click', function (e) {
  if (e.target === cloudModal) closeCloudModal();
});

if (authModeTabs) {
  authModeTabs.addEventListener('click', function (e) {
    const btn = e.target.closest('.auth-tab-btn');
    if (!btn || !btn.dataset.authMode) return;
    setAuthMode(btn.dataset.authMode);
  });
}

if (emailAuthForm) {
  emailAuthForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!window.PizarraCloud) {
      showToast('Todavía se está cargando Firebase, probá en un segundo');
      return;
    }
    if (isSigningIn) return;
    const email = ((authEmailInput && authEmailInput.value) || '').trim();
    const password = (authPasswordInput && authPasswordInput.value) || '';
    const displayName = ((authDisplayNameInput && authDisplayNameInput.value) || '').trim();
    if (!email) {
      showToast('Ingresá un correo electrónico');
      return;
    }

    isSigningIn = true;
    authUiError = null;
    renderCloudModal();
    try {
      if (authMode === 'reset') {
        await window.PizarraCloud.resetPassword(email);
        showToast('Te enviamos un correo para restablecer tu contraseña');
        setAuthMode('login');
      } else if (authMode === 'register') {
        if (password.length < 6) {
          authUiError = { message: 'La contraseña debe tener al menos 6 caracteres.', showNewTab: false };
        } else {
          await window.PizarraCloud.registerWithEmail(displayName || 'Entrenador', email, password);
          showToast('Cuenta creada. Revisá tu correo para confirmarla.');
        }
      } else {
        await window.PizarraCloud.signInWithEmail(email, password);
        showToast('¡Bienvenido a Táctika!');
      }
    } catch (err) {
      authUiError = mapAuthError(err);
      showToast('Revisá los datos de acceso');
    } finally {
      isSigningIn = false;
      renderCloudModal();
    }
  });
}

if (btnResendVerifyEmail) {
  btnResendVerifyEmail.addEventListener('click', async function () {
    if (!window.PizarraCloud) return;
    try {
      await window.PizarraCloud.resendVerificationEmail();
      showToast('Correo de verificación reenviado');
    } catch (err) {
      showToast((err && err.message) || 'Esperá unos momentos antes de reenviar');
    }
  });
}

if (btnRefreshVerifyStatus) {
  btnRefreshVerifyStatus.addEventListener('click', async function () {
    if (!window.PizarraCloud) return;
    try {
      const verified = await window.PizarraCloud.reloadAuthUser();
      if (verified) {
        showToast('¡Correo verificado! Nube activada.');
        renderCloudModal();
        updateCloudUI();
      } else {
        showToast('Todavía no figura verificado. Confirmá el enlace en tu correo.');
      }
    } catch (err) {
      showToast('No se pudo actualizar el estado de verificación');
    }
  });
}

function startGoogleAuthFlow(emailHint) {
  if (!window.PizarraCloud) {
    showToast('Todavía se está cargando Firebase, probá en un segundo');
    return;
  }
  if (isSigningIn) return;
  isSigningIn = true;
  authUiError = null;
  const startedAt = Date.now();
  renderCloudModal();

  const signInPromise =
    emailHint && window.PizarraCloud.signInWithHint
      ? window.PizarraCloud.signInWithHint(emailHint)
      : window.PizarraCloud.signIn();

  signInPromise
    .then(function () {
      authUiError = null;
    })
    .catch(function (err) {
      const code = (err && err.code) || '';
      const inIframe = isRunningInIframe();
      const elapsed = Date.now() - startedAt;
      if (code === 'auth/cancelled-popup-request') {
        showToast('Ya hay una ventana de Google abierta');
        return;
      }
      if (code === 'auth/popup-closed-by-user') {
        if (elapsed < 1200) {
          authUiError = {
            message:
              'El navegador cerró la ventana de Google' +
              (inIframe
                ? ' dentro del marco embebido. Abrí en pestaña nueva o usá correo y contraseña.'
                : '. Permití popups para este sitio o usá correo y contraseña.'),
            showNewTab: inIframe
          };
          showToast('Popup bloqueado por el navegador');
        } else {
          showToast('Inicio de sesión cancelado');
        }
        return;
      }
      authUiError = mapAuthError(err);
      showToast('No se pudo iniciar sesión con Google');
    })
    .finally(function () {
      isSigningIn = false;
      renderCloudModal();
    });
}

btnGoogleSignIn.addEventListener('click', function () {
  startGoogleAuthFlow('');
});

btnGoogleSignOut.addEventListener('click', function () {
  if (!window.PizarraCloud) return;
  stopPresenceHeartbeat();
  onboardingAutoPromptedUid = '';
  syncedSportOnceUid = '';
  window.PizarraCloud.signOut().then(function () {
    showToast('Sesión cerrada');
  });
});

btnPushLocalToCloud.addEventListener('click', function () {
  if (!window.PizarraCloud || !isCloudSyncActive()) return;
  if (!canEditActivePlaybook()) {
    showToast('Tenés acceso solo lectura como jugador en este club');
    return;
  }
  if (isTrialExpired() || isPlanPausedOrEnded()) {
    showToast('Tu período de prueba o plan venció. Elegí un plan para subir jugadas a la nube.');
    openBillingModal('pro');
    return;
  }
  const localPlays = loadPlaybookFromStorage();
  if (localPlays.length === 0) {
    showToast('No hay jugadas locales para subir');
    return;
  }
  const limit = getCloudPlayLimit();
  const existing = (cloudSession.cloudPlays || []).length;
  if (limit < Infinity && existing >= limit) {
    showToast('Alcanzaste el límite de ' + limit + ' jugadas en la nube del plan de prueba.');
    openBillingModal('pro');
    return;
  }
  const batchToUpload = limit < Infinity ? localPlays.slice(0, Math.max(0, limit - existing)) : localPlays;
  window.PizarraCloud.uploadLocalPlaysToCloud(batchToUpload).then(
    function (count) {
      showToast(count + ' jugadas locales subidas a la nube');
    },
    function () {
      showToast('No se pudieron subir las jugadas');
    }
  );
});

btnCreateClub.addEventListener('click', function () {
  const name = (newClubNameInput.value || '').trim();
  if (!name) {
    showToast('Escribí el nombre del club');
    return;
  }
  if (!window.PizarraCloud) return;
  const cat = (cloudSession.profile && cloudSession.profile.defaultCategory) || 'Primera';
  window.PizarraCloud.createClub(name, state.clubLogo || '', state.sport || 'rugby', cat).then(
    function () {
      newClubNameInput.value = '';
      showToast('Club creado. Elegí Jugador o Entrenador abajo para compartir el código.');
    },
    function (err) {
      showToast((err && err.message) || 'No se pudo crear el club');
    }
  );
});

btnJoinClub.addEventListener('click', function () {
  const code = (joinClubCodeInput.value || '').trim().toUpperCase();
  if (!code) {
    showToast('Ingresá un código de invitación válido');
    return;
  }
  if (!window.PizarraCloud) return;
  window.PizarraCloud.joinClubByCode(code).then(
    function (res) {
      joinClubCodeInput.value = '';
      const roleTxt = res && res.role === 'coach' ? 'Entrenador' : 'Jugador';
      showToast('Te uniste al club ' + ((res && res.clubName) || '') + ' (' + roleTxt + ')');
    },
    function (err) {
      showToast((err && err.message) || 'Código inválido o expirado');
    }
  );
});

if (btnGenerateStaffCode) {
  btnGenerateStaffCode.addEventListener('click', function () {
    if (!window.PizarraCloud || !cloudSession.activeClubId || !cloudSession.activeClub) return;
    window.PizarraCloud
      .ensureStaffInviteCode(cloudSession.activeClubId, cloudSession.activeClub.name)
      .then(
        function () {
          showToast('Código para Entrenadores generado');
        },
        function () {
          showToast('No se pudo generar el código de Entrenadores');
        }
      );
  });
}

// Landing Showcase, Animated 6-Sport Preview & Pricing UI
const PRICING_TABLE = {
  USD: {
    monthly: { essential: '$6', pro: '$14', club: '$39', cadence: '/ mes' },
    annual: { essential: '$5', pro: '$11', club: '$31', cadence: '/ mes (fact. anual)' }
  },
  ARS: {
    monthly: { essential: '$7.900', pro: '$17.900', club: '$49.900', cadence: '/ mes' },
    annual: { essential: '$6.300', pro: '$14.300', club: '$39.900', cadence: '/ mes (fact. anual)' }
  }
};

let landingState = {
  currency: 'USD',
  cadence: 'monthly',
  demoSport: 'rugby',
  demoPlaying: false,
  demoPlay: null,
  demoFromIdx: 0,
  demoToIdx: 0,
  demoStartTime: 0,
  demoRaf: 0
};

function showLandingView() {
  if (landingView) landingView.classList.remove('is-hidden');
  if (appShell) appShell.classList.add('is-hidden');
  renderLandingPreviewFrame();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function showAppView(targetSportId) {
  stopLandingDemoPlayback();
  if (landingView) landingView.classList.add('is-hidden');
  if (appShell) appShell.classList.remove('is-hidden');
  if (targetSportId && SPORTS_CATALOG[targetSportId]) {
    switchSport(targetSportId);
  } else {
    updateUI();
    renderCanvas();
  }
}

function formatUsdAmount(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return '$0';
  return '$' + n.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function formatArsAmount(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return '$0';
  return '$' + Math.round(n).toLocaleString('es-AR');
}

function updateBillingPlanChoiceLabels() {
  const currency = selectedBillProvider === 'mercadopago' ? 'ARS' : 'USD';
  const pack = (PRICING_TABLE[currency] || PRICING_TABLE.USD).monthly || PRICING_TABLE.USD.monthly;
  if (billingProChoiceTitle) {
    billingProChoiceTitle.textContent = 'Entrenador Pro · ' + currency + ' ' + pack.pro + '/mes';
  }
  if (billingClubChoiceTitle) {
    billingClubChoiceTitle.textContent = 'Club & Staff · ' + currency + ' ' + pack.club + '/mes';
  }
}

async function syncPricingFromServer() {
  try {
    const resp = await fetch('/api/billing/plans', { cache: 'no-store' });
    if (!resp.ok) return;
    const data = await resp.json();
    const plans = Array.isArray(data && data.plans) ? data.plans : [];
    const pro = plans.find(function (p) { return p && p.id === 'pro'; });
    const club = plans.find(function (p) { return p && p.id === 'club'; });
    if (!pro || !club) return;

    PRICING_TABLE.USD.monthly.pro = formatUsdAmount(pro.usdMonthly);
    PRICING_TABLE.USD.monthly.club = formatUsdAmount(club.usdMonthly);
    PRICING_TABLE.USD.annual.pro = formatUsdAmount(pro.usdAnnualMonthly);
    PRICING_TABLE.USD.annual.club = formatUsdAmount(club.usdAnnualMonthly);
    PRICING_TABLE.ARS.monthly.pro = formatArsAmount(pro.arsMonthly);
    PRICING_TABLE.ARS.monthly.club = formatArsAmount(club.arsMonthly);
    PRICING_TABLE.ARS.annual.pro = formatArsAmount(pro.arsAnnualMonthly);
    PRICING_TABLE.ARS.annual.club = formatArsAmount(club.arsAnnualMonthly);

    renderPricingCards();
  } catch (err) {
    // Fallback local prices remain active when running in static mode without server
  }
}

function renderPricingCards() {
  const pack = (PRICING_TABLE[landingState.currency] || PRICING_TABLE.USD)[landingState.cadence] || PRICING_TABLE.USD.monthly;
  if (priceEssentialAmount) priceEssentialAmount.textContent = pack.essential || '$6';
  if (priceEssentialCadence) priceEssentialCadence.textContent = pack.cadence;
  if (priceProAmount) priceProAmount.textContent = pack.pro;
  if (priceProCadence) priceProCadence.textContent = pack.cadence;
  if (priceClubAmount) priceClubAmount.textContent = pack.club;
  if (priceClubCadence) priceClubCadence.textContent = pack.cadence;
  if (pricingCurrencyGroup) {
    pricingCurrencyGroup.querySelectorAll('.seg-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.currency === landingState.currency);
    });
  }
  if (pricingCadenceGroup) {
    pricingCadenceGroup.querySelectorAll('.seg-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.cadence === landingState.cadence);
    });
  }
  updateBillingPlanChoiceLabels();
}

function renderLandingSportsGrid() {
  if (!landingSportsGrid) return;
  landingSportsGrid.innerHTML = '';
  SPORTS_ORDER.forEach(function (spId) {
    const meta = getSportMeta(spId);
    const card = document.createElement('article');
    card.className = 'sport-showcase-card';

    const top = document.createElement('div');
    top.className = 'sport-showcase-top';
    const title = document.createElement('div');
    title.className = 'sport-showcase-name';
    title.textContent = meta.name;
    const tag = document.createElement('span');
    tag.className = 'sport-showcase-tag';
    tag.textContent = meta.shortLabel;
    top.appendChild(title);
    top.appendChild(tag);

    const desc = document.createElement('div');
    desc.className = 'sport-showcase-desc';
    desc.textContent = meta.headline + ' · ' + meta.ballName;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-secondary btn-sm';
    btn.style.alignSelf = 'flex-start';
    btn.textContent = 'Probar pizarra de ' + meta.name.toLowerCase();
    btn.addEventListener('click', function () {
      showAppView(spId);
    });

    card.appendChild(top);
    card.appendChild(desc);
    card.appendChild(btn);
    landingSportsGrid.appendChild(card);
  });
}

function stopLandingDemoPlayback() {
  landingState.demoPlaying = false;
  if (landingState.demoRaf) {
    cancelAnimationFrame(landingState.demoRaf);
    landingState.demoRaf = 0;
  }
  if (landingState.demoPauseTimer) {
    clearTimeout(landingState.demoPauseTimer);
    landingState.demoPauseTimer = 0;
  }
  if (btnLandingPlayDemo) {
    btnLandingPlayDemo.textContent = '▶ Reproducir jugada';
  }
}

function getDemoPlayForSport(spId) {
  if (spId === 'rugby') {
    const s = getStarterPlays()[0];
    s.sport = 'rugby';
    return normalizePlayContext(s);
  }
  const built = buildSportStarterPlays(spId);
  return normalizePlayContext((built && built[0]) || { sport: spId });
}

function renderLandingDemoStepButtons(total, activeIdx) {
  if (!landingDemoSteps) return;
  if (landingDemoSteps.children.length !== total) {
    landingDemoSteps.innerHTML = '';
    for (let i = 0; i < total; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'landing-demo-step-btn';
      btn.dataset.stepIdx = String(i);
      btn.setAttribute('aria-label', 'Ver paso ' + (i + 1));
      btn.textContent = String(i + 1);
      landingDemoSteps.appendChild(btn);
    }
  }
  landingDemoSteps.querySelectorAll('.landing-demo-step-btn').forEach(function (btn, idx) {
    btn.classList.toggle('active', idx === activeIdx);
    btn.setAttribute('aria-pressed', idx === activeIdx ? 'true' : 'false');
  });
}

function renderLandingPreviewFrame(overridePlayers, overrideReds, overrideBall, overrideIdx, overrideFrac) {
  if (!landingPreviewCanvas || !landingPreviewCtx) return;
  if (!landingState.demoPlay) {
    landingState.demoPlay = getDemoPlayForSport(landingState.demoSport);
  }
  const pctx = landingState.demoPlay;
  const totalSteps = pctx.steps ? pctx.steps.length : 1;
  const idx = Math.max(0, Math.min(totalSteps - 1, typeof overrideIdx === 'number' ? overrideIdx : 0));
  const step = pctx.steps[idx] || pctx.steps[0];
  const players = overridePlayers || (step && step.bluePlayers) || pctx.bluePlayers;
  const reds = overrideReds || (step && step.redPlayers) || pctx.redPlayers;
  const ball = overrideBall || (step && step.ball) || pctx.ball;

  landingPreviewCtx.setTransform(1, 0, 0, 1, 0, 0);
  landingPreviewCtx.clearRect(0, 0, W, H);
  drawPitchScene(landingPreviewCtx, {
    playContext: pctx,
    overridePlayers: players,
    overrideReds: reds,
    overrideBall: ball,
    overrideStepIndex: idx,
    overrideFrac: typeof overrideFrac === 'number' ? overrideFrac : 1,
    exportMode: false
  });

  if (landingDemoCaption) {
    landingDemoCaption.textContent =
      getSportMeta(landingState.demoSport).name + ' · ' + (pctx.name || '') + ' (' + (idx + 1) + '/' + totalSteps + ')';
  }
  if (landingDemoStepText) {
    landingDemoStepText.textContent = step && step.text ? step.text : '';
  }
  renderLandingDemoStepButtons(totalSteps, idx);
}

function loadLandingDemoSport(spId) {
  stopLandingDemoPlayback();
  landingState.demoSport = SPORTS_CATALOG[spId] ? spId : 'rugby';
  landingState.demoPlay = getDemoPlayForSport(landingState.demoSport);
  if (landingSportTabs) {
    landingSportTabs.querySelectorAll('.landing-sport-tab').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.demoSport === landingState.demoSport);
    });
  }
  renderLandingPreviewFrame(null, null, null, 0, 1);
}

function tickLandingDemo(now) {
  if (!landingState.demoPlaying || !landingState.demoPlay) return;
  const pctx = landingState.demoPlay;
  if (!pctx.steps || pctx.steps.length < 2) {
    stopLandingDemoPlayback();
    return;
  }
  const duration = 1200;
  const rawT = Math.min(1, (now - landingState.demoStartTime) / duration);
  const sA = pctx.steps[landingState.demoFromIdx];
  const sB = pctx.steps[landingState.demoToIdx];
  if (!sA || !sB) {
    stopLandingDemoPlayback();
    return;
  }
  const interp = computeInterpolatedState(sA, sB, rawT, pctx.redPlayers || []);
  renderLandingPreviewFrame(interp.players, interp.redPlayers, interp.ball, landingState.demoToIdx, rawT);

  if (rawT < 1) {
    landingState.demoRaf = requestAnimationFrame(tickLandingDemo);
  } else if (landingState.demoToIdx < pctx.steps.length - 1) {
    landingState.demoPauseTimer = setTimeout(function () {
      if (!landingState.demoPlaying) return;
      landingState.demoFromIdx = landingState.demoToIdx;
      landingState.demoToIdx = landingState.demoToIdx + 1;
      landingState.demoStartTime = performance.now();
      landingState.demoRaf = requestAnimationFrame(tickLandingDemo);
    }, 650);
  } else {
    stopLandingDemoPlayback();
    renderLandingPreviewFrame(null, null, null, pctx.steps.length - 1, 1);
  }
}

function toggleLandingDemoPlayback() {
  if (landingState.demoPlaying) {
    stopLandingDemoPlayback();
    return;
  }
  if (!landingState.demoPlay) {
    landingState.demoPlay = getDemoPlayForSport(landingState.demoSport);
  }
  if (!landingState.demoPlay.steps || landingState.demoPlay.steps.length < 2) return;
  renderLandingPreviewFrame(null, null, null, 0, 1);
  landingState.demoPlaying = true;
  landingState.demoFromIdx = 0;
  landingState.demoToIdx = 1;
  if (btnLandingPlayDemo) btnLandingPlayDemo.textContent = '■ Detener';
  landingState.demoPauseTimer = setTimeout(function () {
    if (!landingState.demoPlaying) return;
    landingState.demoStartTime = performance.now();
    landingState.demoRaf = requestAnimationFrame(tickLandingDemo);
  }, 300);
}

if (landingDemoSteps) {
  landingDemoSteps.addEventListener('click', function (e) {
    const btn = e.target.closest('.landing-demo-step-btn');
    if (!btn) return;
    const idx = Number(btn.dataset.stepIdx);
    if (!Number.isFinite(idx)) return;
    stopLandingDemoPlayback();
    renderLandingPreviewFrame(null, null, null, idx, 1);
  });
}

if (landingSportTabs) {
  landingSportTabs.addEventListener('click', function (e) {
    const btn = e.target.closest('.landing-sport-tab');
    if (!btn || !btn.dataset.demoSport) return;
    loadLandingDemoSport(btn.dataset.demoSport);
  });
}
if (btnLandingPlayDemo) {
  btnLandingPlayDemo.addEventListener('click', toggleLandingDemoPlayback);
}
if (btnLandingOpenThisSport) {
  btnLandingOpenThisSport.addEventListener('click', function () {
    showAppView(landingState.demoSport);
  });
}
if (btnLandingLogin) {
  btnLandingLogin.addEventListener('click', function () {
    showAppView();
    openCloudModal('login');
  });
}
if (btnLandingTryDemo) {
  btnLandingTryDemo.addEventListener('click', function () {
    showAppView(landingState.demoSport);
  });
}
if (btnHeroOpenDemo) {
  btnHeroOpenDemo.addEventListener('click', function () {
    showAppView(landingState.demoSport);
  });
}
if (btnLandingStartTrial) {
  btnLandingStartTrial.addEventListener('click', function () {
    showAppView();
    if (cloudSession.user) {
      openOnboardingModal();
    } else {
      openCloudModal('register');
    }
  });
}
if (btnHeroStartTrial) {
  btnHeroStartTrial.addEventListener('click', function () {
    showAppView();
    if (cloudSession.user) {
      openOnboardingModal();
    } else {
      openCloudModal('register');
    }
  });
}
if (btnBackToLanding) {
  btnBackToLanding.addEventListener('click', function () {
    showLandingView();
  });
}
if (pricingCurrencyGroup) {
  pricingCurrencyGroup.addEventListener('click', function (e) {
    const btn = e.target.closest('.seg-btn');
    if (!btn || !btn.dataset.currency) return;
    landingState.currency = btn.dataset.currency;
    renderPricingCards();
  });
}
if (pricingCadenceGroup) {
  pricingCadenceGroup.addEventListener('click', function (e) {
    const btn = e.target.closest('.seg-btn');
    if (!btn || !btn.dataset.cadence) return;
    landingState.cadence = btn.dataset.cadence;
    renderPricingCards();
  });
}
function setSelectedPricingPlan(planKey) {
  const valid = planKey === 'trial' || planKey === 'essential' || planKey === 'pro' || planKey === 'club' ? planKey : 'pro';
  document.querySelectorAll('[data-plan-card]').forEach(function (card) {
    const isSel = card.getAttribute('data-plan-card') === valid;
    card.classList.toggle('is-selected', isSel);
    card.setAttribute('aria-pressed', isSel ? 'true' : 'false');
  });
  document.querySelectorAll('[data-compare-col]').forEach(function (cell) {
    const isSel = cell.getAttribute('data-compare-col') === valid;
    cell.classList.toggle('is-selected-col', isSel);
  });
}

document.querySelectorAll('[data-plan-card]').forEach(function (card) {
  card.addEventListener('click', function (e) {
    if (e.target.closest('[data-select-plan]')) return;
    setSelectedPricingPlan(card.getAttribute('data-plan-card'));
  });
  card.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      if (e.target.closest('[data-select-plan]')) return;
      e.preventDefault();
      setSelectedPricingPlan(card.getAttribute('data-plan-card'));
    }
  });
});

document.querySelectorAll('#pricingCompareTable thead th[data-compare-col]').forEach(function (th) {
  th.addEventListener('click', function () {
    setSelectedPricingPlan(th.getAttribute('data-compare-col'));
  });
});

if (btnTogglePricingCompare && pricingCompareTableWrap) {
  btnTogglePricingCompare.addEventListener('click', function () {
    const isHidden = pricingCompareTableWrap.classList.toggle('is-hidden');
    btnTogglePricingCompare.setAttribute('aria-expanded', isHidden ? 'false' : 'true');
    btnTogglePricingCompare.textContent = isHidden ? 'Ver comparativa' : 'Ocultar comparativa';
  });
}
document.querySelectorAll('[data-select-plan]').forEach(function (btn) {
  btn.addEventListener('click', function () {
    const plan = btn.dataset.selectPlan;
    setSelectedPricingPlan(plan);
    showAppView();
    if (!cloudSession.user) {
      openCloudModal('register');
      return;
    }
    if (plan === 'trial') {
      openOnboardingModal();
    } else if (plan === 'essential') {
      openBillingModal('pro');
      showToast('El Plan Esencial (1 GB) se activará junto con el lanzamiento comercial');
    } else {
      openBillingModal(plan);
    }
  });
});

window.addEventListener('beforeunload', function () {
  if (cloudSession.user && cloudSession.activeClubId) {
    syncPresenceNow(true);
  }
});

let billingReturnHandled = false;
async function handleBillingReturnParams() {
  if (billingReturnHandled) return;
  let params;
  try {
    params = new URLSearchParams(window.location.search || '');
  } catch (err) {
    return;
  }
  const billingFlag = params.get('billing');
  if (!billingFlag) return;
  if (!cloudSession.authReady) return;
  billingReturnHandled = true;

  const cleanUrl = window.location.pathname + (window.location.hash || '');
  const transactionId = params.get('transaction_id') || params.get('_ptxn') || '';
  const preapprovalId = params.get('preapproval_id') || params.get('id') || '';
  try {
    history.replaceState(null, '', cleanUrl);
  } catch (err) {
    // ignore
  }

  if (billingFlag === 'paddle_cancelled') {
    showAppView();
    showToast('Pago cancelado. Podés reintentar cuando quieras desde Planes.');
    openBillingModal();
    return;
  }

  const provider =
    billingFlag === 'paddle_return' || billingFlag === 'paddle_success'
      ? 'paddle'
      : billingFlag === 'mercadopago_return'
        ? 'mercadopago'
        : '';
  if (!provider) {
    showAppView();
    return;
  }

  if (!cloudSession.user || !window.PizarraCloud || !window.PizarraCloud.getIdToken) {
    showAppView();
    showToast('Iniciá sesión para verificar el estado de tu suscripción.');
    openCloudModal('login');
    return;
  }

  showAppView();
  showToast('Verificando estado de tu suscripción...');
  try {
    const token = await window.PizarraCloud.getIdToken();
    const resp = await fetch('/api/billing/verify-return', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? 'Bearer ' + token : ''
      },
      body: JSON.stringify({
        provider: provider,
        transactionId: transactionId,
        preapprovalId: preapprovalId
      })
    });
    const data = await resp.json().catch(function () { return {}; });
    if (!resp.ok) {
      showToast((data && data.error) || 'No se pudo verificar el retorno de pago');
      openBillingModal();
      return;
    }
    if (data && (data.paid || data.adminBypass)) {
      const planLabel = data.plan === 'club' ? 'Club & Staff' : data.plan === 'admin' ? 'Admin Full' : 'Entrenador Pro';
      showToast('¡Pago confirmado! Tu plan ' + planLabel + ' se verá reflejado al sincronizarse el cobro.');
    } else {
      showToast((data && data.message) || 'Tu pago está pendiente de acreditación.');
    }
    updateBillingUI();
  } catch (err) {
    showToast('Error al verificar el pago con el servidor');
  }
}

function getDismissedSubUserKey() {
  try {
    return localStorage.getItem(SUBUSER_WELCOME_DISMISSED_KEY) || '';
  } catch (err) {
    return '';
  }
}

function updateSubUserWelcomeBanner() {
  if (!subUserWelcomeBanner) return;
  const sub = cloudSession.mySubUserAssignment;
  const uid = cloudSession.user && cloudSession.user.uid;
  if (!uid || !sub || sub.active === false || !sub.clubId) {
    subUserWelcomeBanner.classList.add('is-hidden');
    return;
  }
  const sig = [uid, sub.clubId, sub.assignedSport || '', sub.role || ''].join('|');
  if (getDismissedSubUserKey() === sig) {
    subUserWelcomeBanner.classList.add('is-hidden');
    return;
  }
  const clubTitle = (cloudSession.activeClub && cloudSession.activeClub.name) || 'tu club';
  const sportName = sub.assignedSport && SPORTS_CATALOG[sub.assignedSport] ? getSportMeta(sub.assignedSport).name : 'Todos los deportes';
  const roleLabel = sub.role === 'coach' ? 'Entrenador (edición habilitada)' : 'Jugador (solo lectura)';
  if (subUserWelcomeTitle) {
    subUserWelcomeTitle.textContent = 'Bienvenido al equipo · ' + clubTitle;
  }
  if (subUserWelcomeSub) {
    subUserWelcomeSub.textContent = 'Tu cuenta quedó asignada como ' + roleLabel + ' · Deporte: ' + sportName;
  }
  subUserWelcomeBanner.dataset.dismissSig = sig;
  subUserWelcomeBanner.classList.remove('is-hidden');
}

if (btnDismissSubUserWelcome && subUserWelcomeBanner) {
  btnDismissSubUserWelcome.addEventListener('click', function () {
    const sig = subUserWelcomeBanner.dataset.dismissSig || '';
    if (sig) {
      try {
        localStorage.setItem(SUBUSER_WELCOME_DISMISSED_KEY, sig);
      } catch (err) {
        // ignore
      }
    }
    subUserWelcomeBanner.classList.add('is-hidden');
  });
}

window.__PizarraCloudHook = {
  onCloudSnapshot: function (snap) {
    const prevClubId = cloudSession.activeClubId;
    const prevHadUser = Boolean(cloudSession.user);
    cloudSession = Object.assign({}, cloudSession, snap || {});

    if (!cloudSession.user || !cloudSession.activeClubId || cloudSession.activeClubId !== prevClubId) {
      collabState.following = false;
      collabState.lastAppliedRev = -1;
      collabState.lastLocalPushedRev = -1;
      if (livePushTimer) {
        clearTimeout(livePushTimer);
        livePushTimer = null;
      }
    }
    if (cloudSession.activeClubId !== prevClubId && typeof refreshClubTemplateFromStorage === 'function') {
      refreshClubTemplateFromStorage();
    }

    if (cloudSession.user) {
      const lockedSportNow = getAssignedSportForSession();

      if (cloudSession.activeClubId && cloudSession.activeClub) {
        state.clubName = cloudSession.activeClub.name || state.clubName;
        if (cloudSession.activeClub.logoData !== undefined && cloudSession.activeClub.logoData) {
          state.clubLogo = cloudSession.activeClub.logoData;
        }
        if (lockedSportNow && !canSwitchAllSports()) {
          if (state.sport !== lockedSportNow && !collabState.following) {
            switchSport(lockedSportNow, true);
          }
        } else if (
          cloudSession.activeClub.sport &&
          SPORTS_CATALOG[cloudSession.activeClub.sport] &&
          cloudSession.activeClubId !== prevClubId &&
          !collabState.following
        ) {
          switchSport(cloudSession.activeClub.sport, true);
        }
      } else if (cloudSession.profile) {
        if (cloudSession.profile.clubName && (!prevHadUser || prevClubId)) {
          state.clubName = cloudSession.profile.clubName;
        }
        if (cloudSession.profile.clubLogo && (!prevHadUser || prevClubId)) {
          state.clubLogo = cloudSession.profile.clubLogo;
        }
        if (lockedSportNow && !canSwitchAllSports()) {
          if (state.sport !== lockedSportNow) {
            switchSport(lockedSportNow, true);
          }
        } else if (
          cloudSession.profile.primarySport &&
          SPORTS_CATALOG[cloudSession.profile.primarySport] &&
          syncedSportOnceUid !== cloudSession.user.uid
        ) {
          syncedSportOnceUid = cloudSession.user.uid;
          switchSport(cloudSession.profile.primarySport, true);
        }
      }

      if (
        cloudSession.user.emailVerified &&
        cloudSession.profile &&
        !cloudSession.profile.onboardingCompleted &&
        !collabState.pendingClubCode &&
        !cloudSession.mySubUserAssignment &&
        onboardingAutoPromptedUid !== cloudSession.user.uid
      ) {
        onboardingAutoPromptedUid = cloudSession.user.uid;
        showAppView();
        openOnboardingModal();
      }

      if (cloudSession.profile && collabState.pendingClubCode) {
        showAppView();
        processPendingClubInvite();
      }

      if (cloudSession.activeClubId && prevClubId !== cloudSession.activeClubId) {
        ensurePresenceHeartbeat();
        syncPlayAckSubscription();
      } else if (!cloudSession.activeClubId) {
        stopPresenceHeartbeat();
        syncPlayAckSubscription();
      }

      if (cloudSession.activeClubId && cloudSession.liveSession) {
        const ls = cloudSession.liveSession;
        if (!ls.active) {
          if (collabState.following) {
            collabState.following = false;
            collabState.autoJoinLive = false;
            collabState.lastAppliedRev = -1;
            collabState.lastLocalPushedRev = -1;
            showToast('La sesión en vivo finalizó');
            syncPresenceNow(false);
          }
        } else {
          if (collabState.autoJoinLive) {
            collabState.following = true;
            collabState.autoJoinLive = false;
            syncPresenceNow(false);
          }
          if (collabState.following) {
            const rev = Number(ls.rev) || 0;
            const uid = cloudSession.user.uid;
            const isOwnEcho = ls.updatedByUid === uid && rev <= collabState.lastLocalPushedRev;
            if (!isOwnEcho && rev > collabState.lastAppliedRev) {
              collabState.lastAppliedRev = rev;
              applyRemoteLiveSession(ls);
            }
          }
        }
      }
    } else {
      stopPresenceHeartbeat();
      syncPlayAckSubscription();
    }

    if (cloudModal.classList.contains('open')) {
      renderCloudModal();
    }
    if (typeof renderAdminUsersModal === 'function' && adminUsersModal && adminUsersModal.classList.contains('open')) {
      renderAdminUsersModal();
    }
    if (billingModal && billingModal.classList.contains('open')) {
      updateBillingUI();
    }
    if ((cloudSession.rugbySquads || cloudSession.sportSquads) && rugbySquadManager) {
      rugbySquadManager.syncFromCloud(cloudSession.rugbySquads, cloudSession.sportSquads);
    }
    updateSubUserWelcomeBanner();
    handleBillingReturnParams();
    updateUI();
  },
  getLocalBrand: function () {
    return { clubName: state.clubName || '', clubLogo: state.clubLogo || '', sport: state.sport || 'rugby' };
  },
  notifyToast: function (msg) {
    showToast(msg);
  }
};

// Global Keyboard Shortcuts (Undo/Redo & Live Presentation controls)
window.addEventListener('keydown', function (e) {
  const activeTag = document.activeElement && document.activeElement.tagName;
  const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT';

  if (e.key === 'Escape') {
    if (tokenEditModal && tokenEditModal.classList.contains('open')) {
      tokenEditModal.classList.remove('open');
      tokenEditTarget = null;
      return;
    }
    if (liveQrBackdrop && liveQrBackdrop.classList.contains('open')) {
      liveQrBackdrop.classList.remove('open');
      return;
    }
    if (liveBoardOverlay.classList.contains('open')) {
      closeLiveMode();
      return;
    }
    if (billingModal && billingModal.classList.contains('open')) {
      closeBillingModal();
      return;
    }
    if (onboardingModal && onboardingModal.classList.contains('open')) {
      closeOnboardingModal();
      return;
    }
    if (quickLiveModal && quickLiveModal.classList.contains('open')) {
      closeQuickLiveModal();
      return;
    }
    if (adminUsersModal && adminUsersModal.classList.contains('open')) {
      closeAdminUsersModal();
      return;
    }
    if (cloudModal.classList.contains('open')) {
      closeCloudModal();
      return;
    }
  }

  if (liveBoardOverlay.classList.contains('open') && !isTyping) {
    if (e.key === 'ArrowLeft' && state.activeStepIndex > 0) {
      e.preventDefault();
      selectStep(state.activeStepIndex - 1, false);
      return;
    }
    if (e.key === 'ArrowRight' && state.activeStepIndex < state.steps.length - 1) {
      e.preventDefault();
      selectStep(state.activeStepIndex + 1, false);
      return;
    }
  }

  if (!isTyping && (e.ctrlKey || e.metaKey)) {
    const k = (e.key || '').toLowerCase();
    if (k === 'z' && !e.shiftKey) {
      e.preventDefault();
      undoAction();
    } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
      e.preventDefault();
      redoAction();
    }
  }
});

btnShareLink.addEventListener('click', function () {
  copyPlayShareLink(serializeCurrentPlay(false));
});

// Clean Storyboard Sequence PNG Export
btnExportPng.addEventListener('click', function () {
  exportPlaySequenceAsPng(serializeCurrentPlay(false));
});

window.addEventListener('hashchange', function () {
  const quickCode = parseQuickLiveFromHash(window.location.hash);
  if (quickCode) {
    showAppView();
    openQuickLiveModal('join', quickCode);
  } else if (parseClubInviteFromHash(window.location.hash)) {
    showAppView();
    processPendingClubInvite();
  } else if (window.location.hash.indexOf('#play=') === 0) {
    showAppView();
    loadSharedPlayFromHash();
  }
});

window.addEventListener('resize', renderCanvas);

// Initial Boot
renderLandingSportsGrid();
renderPricingCards();
syncPricingFromServer();
loadLandingDemoSport('rugby');

ensureSportSeeded(state.sport);
const bootQuickLiveCode = parseQuickLiveFromHash(window.location.hash);
const bootHasClubInvite = parseClubInviteFromHash(window.location.hash) !== null;
const bootHasSharedPlay = window.location.hash.indexOf('#play=') === 0;
if (bootQuickLiveCode || bootHasClubInvite || !loadSharedPlayFromHash()) {
  const initialPlays = loadPlaybookFromStorage().filter(function (p) {
    return getPlaySport(p) === state.sport;
  });
  if (initialPlays.length > 0) {
    loadPlayIntoBoard(initialPlays[0]);
  } else {
    createBlankPlay(getDefaultSportMode(state.sport), 'attack');
  }
}

if (bootQuickLiveCode) {
  showAppView();
  openQuickLiveModal('join', bootQuickLiveCode);
} else if (bootHasClubInvite || bootHasSharedPlay) {
  showAppView();
  if (bootHasClubInvite) {
    processPendingClubInvite();
  }
} else {
  const hasBillingReturn = typeof window !== 'undefined' && window.location.search && window.location.search.indexOf('billing=') !== -1;
  if (hasBillingReturn) {
    showAppView();
    handleBillingReturnParams();
  } else {
    showLandingView();
  }
  restoreQuickLiveFromSessionStorage();
}


// Direct "Tengo un código" / "Unirme con código" buttons (zero login)
if (btnLandingJoinCode) {
  btnLandingJoinCode.addEventListener('click', function () {
    showAppView();
    openQuickLiveModal('join');
  });
}
if (btnTopbarJoinCode) {
  btnTopbarJoinCode.addEventListener('click', function () {
    openQuickLiveModal('join');
  });
}

// ---------- Dedicated Create & Configure Users Modal ----------
const adminUsersModal = document.getElementById('adminUsersModal');
const btnCloseAdminUsersModal = document.getElementById('btnCloseAdminUsersModal');
const adminUsersFeedback = document.getElementById('adminUsersFeedback');
const adminUsersAuthNotice = document.getElementById('adminUsersAuthNotice');
const adminUsersAuthNoticeText = document.getElementById('adminUsersAuthNoticeText');
const btnAdminUsersLogin = document.getElementById('btnAdminUsersLogin');
const btnAdminUsersVerifyRefresh = document.getElementById('btnAdminUsersVerifyRefresh');
const btnAdminUsersUpgrade = document.getElementById('btnAdminUsersUpgrade');
const adminUsersCreateForm = document.getElementById('adminUsersCreateForm');
const adminUsersClubBadge = document.getElementById('adminUsersClubBadge');
const admUsrName = document.getElementById('admUsrName');
const admUsrEmail = document.getElementById('admUsrEmail');
const admUsrSport = document.getElementById('admUsrSport');
const admUsrRole = document.getElementById('admUsrRole');
const admUsrClub = document.getElementById('admUsrClub');
const admUsrNewClubWrap = document.getElementById('admUsrNewClubWrap');
const admUsrNewClubName = document.getElementById('admUsrNewClubName');
const admUsrPass = document.getElementById('admUsrPass');
const btnAdmUsrSubmit = document.getElementById('btnAdmUsrSubmit');
const adminUsersListSection = document.getElementById('adminUsersListSection');
const adminUsersCount = document.getElementById('adminUsersCount');
const adminUsersList = document.getElementById('adminUsersList');
let editingSubUserEmail = null;

function getOwnedClubsList() {
  const uid = cloudSession && cloudSession.user && cloudSession.user.uid;
  if (!uid) return [];
  const seen = new Set();
  const list = [];
  const add = function (c) {
    if (!c || !c.id || c.ownerId !== uid || seen.has(c.id)) return;
    seen.add(c.id);
    list.push(c);
  };
  add(cloudSession.activeClub);
  (cloudSession.joinedClubs || []).forEach(add);
  return list;
}

function syncAdminUsersClubFieldState() {
  if (!admUsrClub) return;
  const val = admUsrClub.value;
  const isNew = val === '__new__';
  if (admUsrNewClubWrap) admUsrNewClubWrap.classList.toggle('is-hidden', !isNew);
  if (adminUsersClubBadge) {
    if (isNew) {
      const nm = ((admUsrNewClubName && admUsrNewClubName.value) || '').trim();
      adminUsersClubBadge.textContent = nm || 'Nuevo club';
    } else {
      const match = getOwnedClubsList().find(function (c) {
        return c.id === val;
      });
      adminUsersClubBadge.textContent = match ? match.name || 'Club' : 'Se creará club base al guardar';
    }
  }
}

function buildAdminUserInviteText(info) {
  const origin = window.location.origin || '';
  const appUrl = origin ? origin + '/' : '';
  const sportLabel = getSportMeta(info.assignedSport || 'rugby').name;
  const roleLabel = info.role === 'coach' ? 'Entrenador' : 'Jugador';
  const clubLabel = info.clubName ? ' en el club ' + info.clubName : '';
  const lines = [
    'Hola ' + (info.displayName || '') + ' 👋',
    'Ya te habilité el acceso a Taktika (' + sportLabel + ' · ' + roleLabel + ')' + clubLabel + ', sin suscripción.',
    '',
    'Para ingresar:',
    '1. Entrá a: ' + appUrl,
    '2. Tocá "Iniciar sesión" → "Continuar con Google" con el correo ' + info.email +
      (info.passwordCreated ? ' (o usá la contraseña que te pasé).' : '.')
  ];
  return lines.join('\n');
}

function showAdminUserInviteActions(message, kind, info) {
  if (!adminUsersFeedback) return;
  adminUsersFeedback.classList.remove('is-hidden', 'is-ok', 'is-warn', 'is-err');
  if (kind === 'ok' || kind === 'warn' || kind === 'err') {
    adminUsersFeedback.classList.add('is-' + kind);
  }
  adminUsersFeedback.innerHTML = '';
  const txt = document.createElement('div');
  txt.textContent = message;
  adminUsersFeedback.appendChild(txt);

  if (info && info.email) {
    const inviteMsg = buildAdminUserInviteText(info);
    const bar = document.createElement('div');
    bar.style.display = 'flex';
    bar.style.gap = '6px';
    bar.style.flexWrap = 'wrap';
    bar.style.marginTop = '8px';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn-secondary btn-sm';
    copyBtn.textContent = 'Copiar invitación';
    copyBtn.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(inviteMsg).then(
          function () { showToast('Invitación copiada al portapapeles'); },
          function () { showToast('No se pudo copiar automáticamente'); }
        );
      } else {
        showToast('Copiá el enlace desde la barra del navegador');
      }
    });

    const waLink = document.createElement('a');
    waLink.href = 'https://api.whatsapp.com/send?text=' + encodeURIComponent(inviteMsg);
    waLink.target = '_blank';
    waLink.rel = 'noopener noreferrer';
    waLink.className = 'btn btn-emerald btn-sm';
    waLink.textContent = 'Enviar por WhatsApp ↗';

    const mailLink = document.createElement('a');
    mailLink.href =
      'mailto:' +
      encodeURIComponent(info.email) +
      '?subject=' +
      encodeURIComponent('Tu acceso a Taktika' + (info.clubName ? ' · ' + info.clubName : '')) +
      '&body=' +
      encodeURIComponent(inviteMsg);
    mailLink.className = 'btn btn-ghost btn-sm';
    mailLink.textContent = 'Enviar por Mail';

    bar.appendChild(copyBtn);
    bar.appendChild(waLink);
    bar.appendChild(mailLink);
    adminUsersFeedback.appendChild(bar);
  }
}

function setAdminUsersFeedback(message, kind) {
  if (!adminUsersFeedback) return;
  if (!message) {
    adminUsersFeedback.classList.add('is-hidden');
    adminUsersFeedback.classList.remove('is-ok', 'is-warn', 'is-err');
    adminUsersFeedback.textContent = '';
    return;
  }
  adminUsersFeedback.classList.remove('is-hidden', 'is-ok', 'is-warn', 'is-err');
  if (kind === 'ok' || kind === 'warn' || kind === 'err') {
    adminUsersFeedback.classList.add('is-' + kind);
  }
  adminUsersFeedback.textContent = message;
}

function getAdminUsersAccessState() {
  const user = cloudSession && cloudSession.user;
  if (!user) return { ok: false, reason: 'signed_out' };
  if (!user.emailVerified) return { ok: false, reason: 'unverified' };
  const canAll = canSwitchAllSports() || isUserAdminActive() || Boolean(cloudSession.isBootstrapAdmin);
  if (!canAll) return { ok: false, reason: 'no_plan' };
  return { ok: true, reason: 'ok' };
}

function renderAdminUsersModal() {
  if (!adminUsersModal) return;
  const access = getAdminUsersAccessState();
  if (adminUsersAuthNotice) adminUsersAuthNotice.classList.toggle('is-hidden', access.ok);
  if (adminUsersCreateForm) adminUsersCreateForm.classList.toggle('is-hidden', !access.ok);
  if (adminUsersListSection) adminUsersListSection.classList.toggle('is-hidden', !access.ok);

  if (!access.ok) {
    if (btnAdminUsersLogin) btnAdminUsersLogin.classList.toggle('is-hidden', access.reason !== 'signed_out');
    if (btnAdminUsersVerifyRefresh) btnAdminUsersVerifyRefresh.classList.toggle('is-hidden', access.reason !== 'unverified');
    if (btnAdminUsersUpgrade) btnAdminUsersUpgrade.classList.toggle('is-hidden', access.reason !== 'no_plan');
    if (adminUsersAuthNoticeText) {
      if (access.reason === 'signed_out') {
        adminUsersAuthNoticeText.textContent =
          'Iniciá sesión con tu cuenta de administrador o Plan Club para crear y configurar usuarios sin suscripción.';
      } else if (access.reason === 'unverified') {
        adminUsersAuthNoticeText.textContent =
          'Tu correo todavía no figura verificado en Firebase. Confirmá el enlace que recibiste por mail y tocá "Ya verifiqué mi correo".';
      } else {
        adminUsersAuthNoticeText.textContent =
          'Para crear y configurar cuentas de otros usuarios necesitás tu cuenta Admin o el Plan Club activo.';
      }
    }
    return;
  }

  const ownedClubs = getOwnedClubsList();
  const activeClub = cloudSession.activeClub;
  const uid = cloudSession.user && cloudSession.user.uid;
  const ownedClub =
    (activeClub && activeClub.ownerId === uid ? activeClub : null) ||
    ownedClubs[0] ||
    null;

  if (admUsrClub) {
    const prevVal = admUsrClub.value;
    admUsrClub.innerHTML = '';
    ownedClubs.forEach(function (c) {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.name || 'Club sin nombre';
      admUsrClub.appendChild(opt);
    });
    const newOpt = document.createElement('option');
    newOpt.value = '__new__';
    newOpt.textContent = ownedClubs.length > 0 ? '+ Crear y vincular a un club nuevo' : 'Crear club base al guardar';
    admUsrClub.appendChild(newOpt);
    if (prevVal && [...admUsrClub.options].some(function (o) { return o.value === prevVal; })) {
      admUsrClub.value = prevVal;
    } else if (ownedClub && ownedClub.id) {
      admUsrClub.value = ownedClub.id;
    } else {
      admUsrClub.value = '__new__';
    }
    syncAdminUsersClubFieldState();
  } else if (adminUsersClubBadge) {
    adminUsersClubBadge.textContent = ownedClub
      ? ownedClub.name || 'Club activo'
      : 'Se creará club base al guardar';
  }

  if (adminUsersList) {
    adminUsersList.innerHTML = '';
    const subUsers = Array.isArray(cloudSession.clubSubUsers) ? cloudSession.clubSubUsers : [];
    if (adminUsersCount) {
      adminUsersCount.textContent = subUsers.length + (subUsers.length === 1 ? ' usuario' : ' usuarios');
    }
    if (subUsers.length === 0) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'logo-uploader-sub';
      emptyEl.textContent = ownedClub
        ? 'Todavía no creaste usuarios en este club. Completá el formulario de arriba para dar de alta el primero.'
        : 'Creá el primer usuario arriba y se prepara automáticamente tu club base.';
      adminUsersList.appendChild(emptyEl);
    } else {
      subUsers.forEach(function (su) {
        if (!su || !su.email) return;
        const isDisabled = su.active === false;
        const isEditing = editingSubUserEmail === su.email;

        const wrap = document.createElement('div');
        wrap.className = 'subuser-item-wrap' + (isDisabled ? ' is-disabled' : '');

        const row = document.createElement('div');
        row.className = 'subuser-row';

        const meta = document.createElement('div');
        meta.className = 'subuser-meta';
        const nameSpan = document.createElement('span');
        nameSpan.className = 'subuser-name';
        nameSpan.textContent = (su.displayName || su.email) + (isDisabled ? ' (Deshabilitado)' : '');
        const mailSpan = document.createElement('span');
        mailSpan.className = 'subuser-email';
        mailSpan.textContent =
          su.email +
          (isDisabled
            ? ' · acceso deshabilitado'
            : su.uid
              ? ' · activo'
              : ' · pendiente primer ingreso');
        meta.appendChild(nameSpan);
        meta.appendChild(mailSpan);

        const ctrls = document.createElement('div');
        ctrls.className = 'subuser-controls';

        const spSel = document.createElement('select');
        spSel.className = 'subuser-sport-select';
        spSel.setAttribute('aria-label', 'Deporte asignado a ' + (su.displayName || su.email));
        SPORTS_ORDER.forEach(function (spId) {
          const opt = document.createElement('option');
          opt.value = spId;
          opt.textContent = getSportMeta(spId).name;
          spSel.appendChild(opt);
        });
        spSel.value = SPORTS_CATALOG[su.assignedSport] ? su.assignedSport : 'rugby';
        spSel.addEventListener('change', function () {
          if (!window.PizarraCloud || !window.PizarraCloud.updateClubSubUser) return;
          const cid = (ownedClub && ownedClub.id) || cloudSession.activeClubId;
          window.PizarraCloud
            .updateClubSubUser({
              clubId: cid,
              email: su.email,
              role: su.role,
              assignedSport: spSel.value,
              uid: su.uid || ''
            })
            .then(
              function () {
                const msg =
                  'Deporte actualizado para ' + (su.displayName || su.email) + ': ' + getSportMeta(spSel.value).name;
                setAdminUsersFeedback(msg, 'ok');
                showToast(msg);
              },
              function (err) {
                const msg = (err && err.message) || 'No se pudo actualizar el deporte';
                setAdminUsersFeedback(msg, 'err');
                showToast(msg);
              }
            );
        });
        ctrls.appendChild(spSel);

        const roleBtn = document.createElement('button');
        roleBtn.type = 'button';
        roleBtn.className = 'btn btn-secondary btn-sm';
        roleBtn.textContent = su.role === 'coach' ? 'Entrenador' : 'Jugador';
        roleBtn.title = 'Alternar permiso entre Entrenador y Jugador';
        roleBtn.addEventListener('click', function () {
          if (!window.PizarraCloud || !window.PizarraCloud.updateClubSubUser) return;
          const nextRole = su.role === 'coach' ? 'player' : 'coach';
          if (nextRole === 'coach' && !isUserAdminActive() && getCoachCountInActiveClub() >= MAX_CLUB_COACHES) {
            setAdminUsersFeedback('Tope de ' + MAX_CLUB_COACHES + ' entrenadores alcanzado.', 'warn');
            return;
          }
          const cid = (ownedClub && ownedClub.id) || cloudSession.activeClubId;
          window.PizarraCloud
            .updateClubSubUser({
              clubId: cid,
              email: su.email,
              role: nextRole,
              assignedSport: spSel.value,
              uid: su.uid || ''
            })
            .then(
              function () {
                const msg = 'Rol actualizado a ' + (nextRole === 'coach' ? 'Entrenador' : 'Jugador');
                setAdminUsersFeedback(msg, 'ok');
                showToast(msg);
              },
              function (err) {
                const msg = (err && err.message) || 'No se pudo cambiar el rol';
                setAdminUsersFeedback(msg, 'err');
                showToast(msg);
              }
            );
        });
        ctrls.appendChild(roleBtn);

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = isEditing ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm';
        editBtn.textContent = isEditing ? 'Cerrar' : 'Editar';
        editBtn.title = 'Editar nombre, restablecer contraseña, deshabilitar o reenviar acceso';
        editBtn.addEventListener('click', function () {
          editingSubUserEmail = isEditing ? null : su.email;
          renderAdminUsersModal();
        });
        ctrls.appendChild(editBtn);

        const isConfirmSub = pendingSubUserRemoveEmail === su.email;
        const remSubBtn = document.createElement('button');
        remSubBtn.type = 'button';
        remSubBtn.className = isConfirmSub ? 'btn btn-danger-ghost btn-sm' : 'btn btn-ghost btn-sm';
        remSubBtn.textContent = isConfirmSub ? '¿Quitar?' : '×';
        remSubBtn.addEventListener('click', function () {
          if (pendingSubUserRemoveEmail !== su.email) {
            pendingSubUserRemoveEmail = su.email;
            renderAdminUsersModal();
            return;
          }
          pendingSubUserRemoveEmail = null;
          if (editingSubUserEmail === su.email) editingSubUserEmail = null;
          const cid = (ownedClub && ownedClub.id) || cloudSession.activeClubId;
          window.PizarraCloud
            .removeClubSubUser({
              clubId: cid,
              email: su.email,
              uid: su.uid || ''
            })
            .then(
              function () {
                setAdminUsersFeedback('Usuario quitado del club.', 'ok');
                showToast('Usuario quitado del club');
              },
              function (err) {
                setAdminUsersFeedback((err && err.message) || 'No se pudo quitar el usuario', 'err');
              }
            );
        });
        ctrls.appendChild(remSubBtn);

        row.appendChild(meta);
        row.appendChild(ctrls);
        wrap.appendChild(row);

        if (isEditing) {
          const panel = document.createElement('div');
          panel.className = 'subuser-edit-panel';

          const nameRow = document.createElement('div');
          nameRow.className = 'subuser-edit-row';
          const nameInp = document.createElement('input');
          nameInp.type = 'text';
          nameInp.className = 'input';
          nameInp.maxLength = 60;
          nameInp.placeholder = 'Nombre y apellido';
          nameInp.value = su.displayName || '';

          const saveBtn = document.createElement('button');
          saveBtn.type = 'button';
          saveBtn.className = 'btn btn-primary btn-sm';
          saveBtn.textContent = 'Guardar cambios';
          saveBtn.addEventListener('click', function () {
            const cleanName = nameInp.value.trim();
            if (!cleanName) {
              setAdminUsersFeedback('El nombre no puede quedar vacío.', 'err');
              return;
            }
            const cid = (ownedClub && ownedClub.id) || cloudSession.activeClubId;
            saveBtn.disabled = true;
            window.PizarraCloud
              .updateClubSubUser({
                clubId: cid,
                email: su.email,
                displayName: cleanName,
                role: su.role,
                assignedSport: spSel.value,
                active: !isDisabled,
                uid: su.uid || ''
              })
              .then(
                function () {
                  setAdminUsersFeedback('Cambios guardados para ' + cleanName + '.', 'ok');
                  showToast('Usuario actualizado');
                  editingSubUserEmail = null;
                  renderAdminUsersModal();
                },
                function (err) {
                  saveBtn.disabled = false;
                  setAdminUsersFeedback((err && err.message) || 'No se pudieron guardar los cambios.', 'err');
                }
              );
          });
          nameRow.appendChild(nameInp);
          nameRow.appendChild(saveBtn);
          panel.appendChild(nameRow);

          const actionRow = document.createElement('div');
          actionRow.className = 'subuser-edit-actions';

          const resetBtn = document.createElement('button');
          resetBtn.type = 'button';
          resetBtn.className = 'btn btn-secondary btn-sm';
          resetBtn.textContent = 'Restablecer contraseña';
          resetBtn.title = 'Envía correo oficial para elegir una nueva contraseña (si entra con contraseña)';
          resetBtn.addEventListener('click', async function () {
            if (!window.PizarraCloud || !window.PizarraCloud.resetPassword) return;
            resetBtn.disabled = true;
            try {
              await window.PizarraCloud.resetPassword(su.email);
              setAdminUsersFeedback(
                'Se envió un correo de restablecimiento de contraseña a ' +
                  su.email +
                  ' (revisar spam). Si entra con Google, no necesita contraseña.',
                'ok'
              );
              showToast('Correo de restablecimiento enviado');
            } catch (err) {
              const code = err && err.code;
              if (code === 'auth/user-not-found' || code === 'auth/invalid-email') {
                setAdminUsersFeedback(
                  'Ese correo todavía no tiene cuenta con contraseña en Firebase. Decile que ingrese con Google usando ' +
                    su.email +
                    '.',
                  'warn'
                );
              } else if (code === 'auth/too-many-requests') {
                setAdminUsersFeedback('Demasiados intentos seguidos. Esperá un rato antes de reenviar.', 'warn');
              } else {
                setAdminUsersFeedback(
                  (err && err.message) || 'No se pudo enviar el restablecimiento de contraseña.',
                  'err'
                );
              }
            } finally {
              resetBtn.disabled = false;
            }
          });
          actionRow.appendChild(resetBtn);

          const toggleBtn = document.createElement('button');
          toggleBtn.type = 'button';
          toggleBtn.className = isDisabled ? 'btn btn-emerald btn-sm' : 'btn btn-danger-ghost btn-sm';
          toggleBtn.textContent = isDisabled ? 'Habilitar usuario' : 'Deshabilitar usuario';
          toggleBtn.addEventListener('click', function () {
            const cid = (ownedClub && ownedClub.id) || cloudSession.activeClubId;
            const nextActive = isDisabled;
            toggleBtn.disabled = true;
            window.PizarraCloud
              .updateClubSubUser({
                clubId: cid,
                email: su.email,
                role: su.role,
                assignedSport: spSel.value,
                active: nextActive,
                uid: su.uid || ''
              })
              .then(
                function () {
                  const msg = nextActive
                    ? 'Usuario ' + (su.displayName || su.email) + ' habilitado nuevamente.'
                    : 'Usuario ' + (su.displayName || su.email) + ' deshabilitado (se quitó su acceso al club).';
                  setAdminUsersFeedback(msg, nextActive ? 'ok' : 'warn');
                  showToast(nextActive ? 'Usuario habilitado' : 'Usuario deshabilitado');
                },
                function (err) {
                  toggleBtn.disabled = false;
                  setAdminUsersFeedback((err && err.message) || 'No se pudo cambiar el estado.', 'err');
                }
              );
          });
          actionRow.appendChild(toggleBtn);

          const invBtn = document.createElement('button');
          invBtn.type = 'button';
          invBtn.className = 'btn btn-ghost btn-sm';
          invBtn.textContent = 'Reenviar invitación';
          invBtn.addEventListener('click', function () {
            showAdminUserInviteActions(
              'Pasale el acceso a ' + (su.displayName || su.email) + ' para que entre con Google usando ' + su.email + ':',
              'ok',
              {
                displayName: su.displayName || '',
                email: su.email,
                assignedSport: spSel.value,
                role: su.role,
                clubName: (ownedClub && ownedClub.name) || ''
              }
            );
          });
          actionRow.appendChild(invBtn);

          const hint = document.createElement('div');
          hint.className = 'logo-uploader-sub';
          hint.style.margin = '2px 0 0';
          hint.textContent =
            'Para cambiar la contraseña por seguridad se envía un link al correo del usuario. Si usa Google, entra directo con su cuenta Google.';

          panel.appendChild(actionRow);
          panel.appendChild(hint);
          wrap.appendChild(panel);
        }

        adminUsersList.appendChild(wrap);
      });
    }
  }
}

function openAdminUsersModal() {
  if (!adminUsersModal) return;
  if (typeof topbarMoreMenu !== 'undefined' && topbarMoreMenu) {
    topbarMoreMenu.classList.add('is-hidden');
  }
  if (btnTopbarMore) btnTopbarMore.setAttribute('aria-expanded', 'false');
  setAdminUsersFeedback('', '');
  pendingSubUserRemoveEmail = null;
  editingSubUserEmail = null;
  if (admUsrSport && SPORTS_CATALOG[state.sport]) {
    admUsrSport.value = state.sport;
  }
  renderAdminUsersModal();
  adminUsersModal.classList.add('open');
}

function closeAdminUsersModal() {
  if (adminUsersModal) adminUsersModal.classList.remove('open');
  pendingSubUserRemoveEmail = null;
  editingSubUserEmail = null;
}

if (btnTopbarCreateUsers) {
  btnTopbarCreateUsers.addEventListener('click', openAdminUsersModal);
}
if (btnCloseAdminUsersModal) {
  btnCloseAdminUsersModal.addEventListener('click', closeAdminUsersModal);
}
if (adminUsersModal) {
  adminUsersModal.addEventListener('click', function (e) {
    if (e.target === adminUsersModal) closeAdminUsersModal();
  });
}
if (btnAdminUsersLogin) {
  btnAdminUsersLogin.addEventListener('click', function () {
    closeAdminUsersModal();
    openCloudModal('login');
  });
}
if (btnAdminUsersUpgrade) {
  btnAdminUsersUpgrade.addEventListener('click', function () {
    closeAdminUsersModal();
    openBillingModal('club');
  });
}
if (btnAdminUsersVerifyRefresh) {
  btnAdminUsersVerifyRefresh.addEventListener('click', async function () {
    if (!window.PizarraCloud || !window.PizarraCloud.reloadAuthUser) return;
    try {
      const verified = await window.PizarraCloud.reloadAuthUser();
      if (verified) {
        setAdminUsersFeedback('Correo verificado. Ya podés crear y configurar usuarios.', 'ok');
        renderAdminUsersModal();
        updateCloudUI();
      } else {
        setAdminUsersFeedback('Todavía no figura verificado. Confirmá el enlace en tu correo.', 'warn');
      }
    } catch (err) {
      setAdminUsersFeedback('No se pudo actualizar el estado de verificación.', 'err');
    }
  });
}
if (admUsrClub) {
  admUsrClub.addEventListener('change', function () {
    syncAdminUsersClubFieldState();
    const val = admUsrClub.value;
    if (val && val !== '__new__' && val !== cloudSession.activeClubId && window.PizarraCloud && typeof window.PizarraCloud.setWorkspace === 'function') {
      window.PizarraCloud.setWorkspace(val).then(
        function () { renderAdminUsersModal(); },
        function () { /* keep modal usable */ }
      );
    }
  });
}
if (admUsrNewClubName) {
  admUsrNewClubName.addEventListener('input', syncAdminUsersClubFieldState);
}
if (adminUsersCreateForm) {
  adminUsersCreateForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (isCreatingSubUser) return;
    if (!window.PizarraCloud || !window.PizarraCloud.createClubSubUser) {
      setAdminUsersFeedback('Firebase todavía no está disponible. Probá en unos segundos.', 'err');
      return;
    }
    const displayName = ((admUsrName && admUsrName.value) || '').trim();
    const email = ((admUsrEmail && admUsrEmail.value) || '').trim();
    const assignedSport = (admUsrSport && admUsrSport.value) || 'rugby';
    const role = (admUsrRole && admUsrRole.value) === 'coach' ? 'coach' : 'player';
    const password = (admUsrPass && admUsrPass.value) || '';
    if (!displayName || !email) {
      setAdminUsersFeedback('Completá nombre y correo del usuario.', 'err');
      return;
    }
    if (password && password.length < 6) {
      setAdminUsersFeedback('La contraseña debe tener al menos 6 caracteres (o dejala vacía para Google).', 'err');
      return;
    }

    isCreatingSubUser = true;
    if (btnAdmUsrSubmit) {
      btnAdmUsrSubmit.disabled = true;
      btnAdmUsrSubmit.textContent = 'Guardando...';
    }
    setAdminUsersFeedback('', '');
    try {
      const selectedClubVal = admUsrClub ? admUsrClub.value : '';
      let targetClubId = '';
      let targetClubName = '';
      const ownedClubs = getOwnedClubsList();

      if (selectedClubVal === '__new__') {
        const newClubName = ((admUsrNewClubName && admUsrNewClubName.value) || '').trim() || (state.clubName || 'Club Taktika');
        if (typeof window.PizarraCloud.createClub !== 'function') {
          throw new Error('No se pudo crear el nuevo club.');
        }
        const created = await window.PizarraCloud.createClub(
          newClubName.slice(0, 80),
          '',
          assignedSport,
          'Primera'
        );
        targetClubId = created && created.clubId ? created.clubId : '';
        targetClubName = newClubName.slice(0, 80);
      } else if (selectedClubVal) {
        const found = ownedClubs.find(function (c) { return c.id === selectedClubVal; });
        targetClubId = selectedClubVal;
        targetClubName = found ? (found.name || 'Club') : '';
        if (targetClubId !== cloudSession.activeClubId && typeof window.PizarraCloud.setWorkspace === 'function') {
          await window.PizarraCloud.setWorkspace(targetClubId);
        }
      } else {
        targetClubId = cloudSession.activeClubId || '';
        const uid = cloudSession.user && cloudSession.user.uid;
        if (!targetClubId || !cloudSession.activeClub || cloudSession.activeClub.ownerId !== uid) {
          const ownedClub = ownedClubs[0];
          if (ownedClub && ownedClub.id) {
            targetClubId = ownedClub.id;
            targetClubName = ownedClub.name || 'Club';
            if (typeof window.PizarraCloud.setWorkspace === 'function') {
              await window.PizarraCloud.setWorkspace(targetClubId);
            }
          } else if (typeof window.PizarraCloud.createClub === 'function') {
            targetClubName = (state.clubName || 'Taktika Admin').slice(0, 80);
            const created = await window.PizarraCloud.createClub(
              targetClubName,
              state.clubLogo || '',
              assignedSport,
              'Primera'
            );
            targetClubId = created && created.clubId ? created.clubId : '';
          }
        } else {
          targetClubName = cloudSession.activeClub.name || 'Club';
        }
      }
      if (!targetClubId) {
        throw new Error('No se pudo preparar un club para asignar el usuario.');
      }
      const res = await window.PizarraCloud.createClubSubUser({
        clubId: targetClubId,
        displayName: displayName,
        email: email,
        password: password,
        role: role,
        assignedSport: assignedSport
      });
      if (admUsrName) admUsrName.value = '';
      if (admUsrEmail) admUsrEmail.value = '';
      if (admUsrPass) admUsrPass.value = '';
      if (admUsrNewClubName) admUsrNewClubName.value = '';
      if (admUsrClub && targetClubId) admUsrClub.value = targetClubId;
      const inviteInfo = {
        displayName: displayName,
        email: email,
        assignedSport: assignedSport,
        role: role,
        clubName: targetClubName,
        passwordCreated: Boolean(res && res.passwordCreated)
      };
      if (res && res.warning) {
        showAdminUserInviteActions(res.warning, 'warn', inviteInfo);
      } else {
        showAdminUserInviteActions(
          (res && res.passwordCreated
            ? 'Usuario creado con contraseña sin suscripción · '
            : 'Listo: correo habilitado para entrar con Google sin suscripción · ') +
            getSportMeta(assignedSport).name +
            ' (' +
            (role === 'coach' ? 'Entrenador' : 'Jugador') +
            ')' +
            (targetClubName ? ' · Club: ' + targetClubName : '') +
            '. No se envía mail automático: pasale el acceso con estos botones.',
          'ok',
          inviteInfo
        );
      }
      renderAdminUsersModal();
    } catch (err) {
      setAdminUsersFeedback((err && err.message) || 'No se pudo crear el usuario.', 'err');
    } finally {
      isCreatingSubUser = false;
      if (btnAdmUsrSubmit) {
        btnAdmUsrSubmit.disabled = false;
        btnAdmUsrSubmit.textContent = 'Crear / Habilitar usuario';
      }
    }
  });
}

// Main board per-step drawing dock & jersey colors
function setBoardDrawTool(tool) {
  boardDrawState.tool = tool === 'pen' || tool === 'arrow' ? tool : 'move';
  if (boardDrawToolGroup) {
    boardDrawToolGroup.querySelectorAll('button[data-board-tool]').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.boardTool === boardDrawState.tool);
    });
  }
  canvas.style.cursor = boardDrawState.tool === 'move' ? 'default' : 'crosshair';
}

if (boardDrawToolGroup) {
  boardDrawToolGroup.addEventListener('click', function (e) {
    const btn = e.target.closest('button[data-board-tool]');
    if (!btn) return;
    setBoardDrawTool(btn.dataset.boardTool);
  });
}

if (boardDrawColorGroup) {
  boardDrawColorGroup.addEventListener('click', function (e) {
    const dot = e.target.closest('.board-color-dot');
    if (!dot || !dot.dataset.boardColor) return;
    boardDrawState.color = dot.dataset.boardColor;
    boardDrawColorGroup.querySelectorAll('.board-color-dot').forEach(function (d) {
      d.classList.toggle('active', d === dot);
    });
  });
}

if (btnBoardUndoStroke) {
  btnBoardUndoStroke.addEventListener('click', function () {
    if (isLiveCollabParticipating() && !canWriteLiveCollab()) {
      showToast('Sesión en vivo en modo solo lectura');
      return;
    }
    const step = state.steps[state.activeStepIndex];
    if (!step || !Array.isArray(step.strokes) || step.strokes.length === 0) return;
    pushUndoSnapshot();
    step.strokes.pop();
    renderSteps();
    renderCanvas();
    scheduleLiveSessionPush();
  });
}

if (btnBoardClearStrokes) {
  btnBoardClearStrokes.addEventListener('click', function () {
    if (isLiveCollabParticipating() && !canWriteLiveCollab()) {
      showToast('Sesión en vivo en modo solo lectura');
      return;
    }
    const step = state.steps[state.activeStepIndex];
    if (!step || !Array.isArray(step.strokes) || step.strokes.length === 0) return;
    pushUndoSnapshot();
    step.strokes = [];
    renderSteps();
    renderCanvas();
    scheduleLiveSessionPush();
    showToast('Trazos del paso borrados');
  });
}

if (teamColorInput) {
  teamColorInput.addEventListener('change', function () {
    pushUndoSnapshot();
    state.teamColor = sanitizeHexColor(teamColorInput.value, DEFAULT_TEAM_COLOR);
    renderCanvas();
    rugbySquadManager.renderPitchPreview();
    scheduleLiveSessionPush();
  });
}

if (rivalColorInput) {
  rivalColorInput.addEventListener('change', function () {
    pushUndoSnapshot();
    state.rivalColor = sanitizeHexColor(rivalColorInput.value, DEFAULT_RIVAL_COLOR);
    renderCanvas();
    scheduleLiveSessionPush();
  });
}

if (btnResetTeamColors) {
  btnResetTeamColors.addEventListener('click', function () {
    pushUndoSnapshot();
    state.teamColor = DEFAULT_TEAM_COLOR;
    state.rivalColor = DEFAULT_RIVAL_COLOR;
    if (teamColorInput) teamColorInput.value = DEFAULT_TEAM_COLOR;
    if (rivalColorInput) rivalColorInput.value = DEFAULT_RIVAL_COLOR;
    renderCanvas();
    rugbySquadManager.renderPitchPreview();
    scheduleLiveSessionPush();
    showToast('Colores de camiseta restablecidos');
  });
}

// Playback speed & loop controls (board + live overlay)
function setPlaybackSpeed(speed) {
  const num = Number(speed);
  playback.speed = num === 0.5 || num === 1.5 ? num : 1;
  updatePlaybackUI();
}

function togglePlaybackLoop() {
  playback.loop = !playback.loop;
  updatePlaybackUI();
}

if (playbackSpeedGroup) {
  playbackSpeedGroup.addEventListener('click', function (e) {
    const btn = e.target.closest('.speed-chip-btn');
    if (!btn) return;
    setPlaybackSpeed(btn.dataset.playbackSpeed);
  });
}
if (liveSpeedGroup) {
  liveSpeedGroup.addEventListener('click', function (e) {
    const btn = e.target.closest('.speed-chip-btn');
    if (!btn) return;
    setPlaybackSpeed(btn.dataset.playbackSpeed);
  });
}
if (btnTogglePlaybackLoop) {
  btnTogglePlaybackLoop.addEventListener('click', togglePlaybackLoop);
}
if (btnLiveToggleLoop) {
  btnLiveToggleLoop.addEventListener('click', togglePlaybackLoop);
}

// Double-click any token on canvas to edit dorsal & short name cleanly
function openTokenEditModal(team, player) {
  if (!tokenEditModal || !player) return;
  if (isLiveCollabParticipating() && !canWriteLiveCollab()) {
    showToast('Modo espectador: solo lectura en esta sesión en vivo');
    return;
  }
  tokenEditTarget = { team: team, id: player.id };
  if (tokenEditNumInput) tokenEditNumInput.value = String(player.num || '');
  if (tokenEditRoleInput) tokenEditRoleInput.value = String(player.role || '');
  tokenEditModal.classList.add('open');
  setTimeout(function () {
    if (tokenEditNumInput) tokenEditNumInput.focus();
  }, 40);
}

function closeTokenEditModal() {
  if (tokenEditModal) tokenEditModal.classList.remove('open');
  tokenEditTarget = null;
}

canvas.addEventListener('dblclick', function (e) {
  if (boardDrawState.tool !== 'move') return;
  const pos = getPointerPos(e, canvas);
  const blueHit = findBluePlayerAt(pos.x, pos.y, 'mouse', canvas);
  if (blueHit) {
    openTokenEditModal('blue', blueHit);
    return;
  }
  const redHit = findRedPlayerAt(pos.x, pos.y, 'mouse', canvas);
  if (redHit) {
    openTokenEditModal('red', redHit);
  }
});

if (tokenEditForm) {
  tokenEditForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!tokenEditTarget) return;
    const nextNum = String((tokenEditNumInput && tokenEditNumInput.value) || '').trim().slice(0, 4);
    if (!nextNum) {
      showToast('Ingresá un dorsal o etiqueta corta');
      return;
    }
    const nextRole = String((tokenEditRoleInput && tokenEditRoleInput.value) || '').trim().slice(0, 24);
    pushUndoSnapshot();
    const list = tokenEditTarget.team === 'red' ? state.redPlayers : state.bluePlayers;
    const p = list.find(function (item) {
      return item.id === tokenEditTarget.id;
    });
    if (p) {
      p.num = nextNum;
      p.role = nextRole;
    }
    const activeStep = state.steps[state.activeStepIndex];
    if (activeStep) {
      const stepList = tokenEditTarget.team === 'red' ? activeStep.redPlayers : activeStep.bluePlayers;
      if (Array.isArray(stepList)) {
        const sp = stepList.find(function (item) {
          return item.id === tokenEditTarget.id;
        });
        if (sp) {
          sp.num = nextNum;
          sp.role = nextRole;
        }
      }
    }
    closeTokenEditModal();
    renderCarrierButtons();
    renderSteps();
    renderCanvas();
    scheduleLiveSessionPush();
    showToast('Ficha #' + nextNum + ' actualizada');
  });
}

if (btnCloseTokenEditModal) {
  btnCloseTokenEditModal.addEventListener('click', closeTokenEditModal);
}
if (btnCancelTokenEdit) {
  btnCancelTokenEdit.addEventListener('click', closeTokenEditModal);
}
if (tokenEditModal) {
  tokenEditModal.addEventListener('click', function (e) {
    if (e.target === tokenEditModal) {
      closeTokenEditModal();
    }
  });
}

const assistantHelper = createAssistantHelper({
  getContext: function () {
    const inWorkspace = appShell && !appShell.classList.contains('is-hidden');
    const activeTabBtn = document.querySelector('.deck-tab.active');
    const tabMap = {
      play: 'Jugada y secuencia',
      celulas: getSportUnitLabel(state.sport),
      squad: 'Plantel y Día de partido',
      playbook: 'Playbook y exportaciones'
    };
    const activeTabKey = activeTabBtn && activeTabBtn.dataset ? activeTabBtn.dataset.tab : 'play';
    return {
      view: inWorkspace ? 'workspace' : 'landing',
      sport: state.sport,
      sportLabel: getSportMeta(state.sport).name,
      mode: state.mode,
      modeLabel: headerModeMeta ? headerModeMeta.textContent : state.mode,
      phase: state.phase,
      phaseLabel: state.phase === 'defense' ? 'Defensa' : 'Ataque',
      playName: (state.name || '').trim() || 'Nueva jugada',
      stepsCount: Array.isArray(state.steps) ? state.steps.length : 1,
      activeTab: tabMap[activeTabKey] || activeTabKey,
      planLabel: btnBillingLabel ? btnBillingLabel.textContent : ''
    };
  },
  showToast
});

if (btnOpenAssistant) {
  btnOpenAssistant.addEventListener('click', function () {
    assistantHelper.open();
  });
}
if (btnLandingAssistant) {
  btnLandingAssistant.addEventListener('click', function () {
    assistantHelper.open();
  });
}
if (btnFloatingAssistant) {
  btnFloatingAssistant.addEventListener('click', function () {
    assistantHelper.open();
  });
}

// =========================================================================
// Duplicate Play, Mirror Play, Ghost Step Overlay, Folders, Session PDF,
// Topbar "Más" Dropdown, Unsaved Guard Modal, and Legal/Support Modal
// =========================================================================
function duplicatePlaybookItem(play) {
  if (!canEditActivePlaybook()) {
    showToast('Tenés acceso solo lectura en este club');
    return;
  }
  const cloned = clone(play);
  cloned.id = uid();
  cloned.name = String(play.name || 'Jugada').slice(0, 108) + ' (copia)';
  cloned.folder = normalizeFolderName(play.folder);
  cloned.tags = Array.isArray(play.tags) ? play.tags.slice(0, 10) : [];
  cloned.updatedAt = new Date().toISOString();

  const plays = getActivePlaybookPlays();
  if (isCloudSyncActive() && window.PizarraCloud) {
    const cloudLimit = getCloudPlayLimit();
    if (cloudLimit < Infinity && plays.length >= cloudLimit) {
      showToast('La prueba gratis permite hasta ' + cloudLimit + ' jugadas en la nube.');
      openBillingModal('pro');
      return;
    }
    let minOrder = 0;
    plays.forEach(function (p, i) {
      const ord = typeof p.order === 'number' ? p.order : i;
      if (ord < minOrder) minOrder = ord;
    });
    cloned.order = minOrder - 1;
    plays.unshift(cloned);
    cloudSession.cloudPlays = plays;
    renderPlaybookList();
    window.PizarraCloud.savePlay(cloned).then(
      function () {
        showToast('Jugada duplicada en la nube');
      },
      function () {
        showToast('No se pudo duplicar en la nube');
      }
    );
    return;
  }

  plays.unshift(cloned);
  savePlaybookToStorage(plays);
  renderPlaybookList();
  showToast('Jugada duplicada: ' + cloned.name);
}

function mirrorPlayersList(list) {
  if (!Array.isArray(list)) return;
  list.forEach(function (p) {
    if (p && typeof p.x === 'number') {
      p.x = Math.round((W - p.x) * 10) / 10;
    }
  });
}

function mirrorStrokesList(strokes) {
  if (!Array.isArray(strokes)) return;
  strokes.forEach(function (st) {
    if (!st || typeof st !== 'object') return;
    if (st.type === 'arrow' && st.from && st.to) {
      st.from.x = Math.round((W - Number(st.from.x || 0)) * 10) / 10;
      st.to.x = Math.round((W - Number(st.to.x || 0)) * 10) / 10;
    } else if (Array.isArray(st.points)) {
      st.points.forEach(function (pt) {
        if (pt && typeof pt.x === 'number') {
          pt.x = Math.round((W - pt.x) * 10) / 10;
        }
      });
    }
  });
}

function mirrorCurrentPlay() {
  if (isLiveCollabParticipating() && !canWriteLiveCollab()) {
    showToast('Solo lectura en esta sesión en vivo');
    return;
  }
  stopPlayback(true);
  pushUndoSnapshot();
  syncActiveStepFromBoard();

  (state.steps || []).forEach(function (st) {
    mirrorPlayersList(st.bluePlayers);
    mirrorPlayersList(st.redPlayers);
    if (st.ball && st.ball.mode === 'free' && typeof st.ball.x === 'number') {
      st.ball.x = Math.round((W - st.ball.x) * 10) / 10;
    }
    mirrorStrokesList(st.strokes);
  });

  const activeSt = state.steps[state.activeStepIndex];
  if (activeSt) {
    state.bluePlayers = clone(activeSt.bluePlayers);
    state.redPlayers = clone(activeSt.redPlayers);
    state.ball = clone(activeSt.ball);
  }
  renderCanvas();
  updateUnsavedIndicator();
  scheduleLiveSessionPush();
  showToast('Jugada espejada (lado invertido)');
}

if (btnMirrorPlay) {
  btnMirrorPlay.addEventListener('click', mirrorCurrentPlay);
}

if (btnToggleGhostOverlay) {
  btnToggleGhostOverlay.addEventListener('click', function () {
    showGhostPrevStep = !showGhostPrevStep;
    btnToggleGhostOverlay.classList.toggle('active', showGhostPrevStep);
    btnToggleGhostOverlay.setAttribute('aria-pressed', String(showGhostPrevStep));
    renderCanvas();
    showToast(
      showGhostPrevStep
        ? 'Referencia del paso anterior activada (visible desde el Paso 2)'
        : 'Referencia del paso anterior oculta'
    );
  });
}

// Topbar "Más ▾" dropdown menu
function closeTopbarMoreMenu() {
  if (!topbarMoreMenu || !btnTopbarMore) return;
  topbarMoreMenu.classList.add('is-hidden');
  btnTopbarMore.setAttribute('aria-expanded', 'false');
}

if (btnTopbarMore && topbarMoreMenu) {
  btnTopbarMore.addEventListener('click', function (e) {
    e.stopPropagation();
    const isHidden = topbarMoreMenu.classList.contains('is-hidden');
    topbarMoreMenu.classList.toggle('is-hidden', !isHidden);
    btnTopbarMore.setAttribute('aria-expanded', String(isHidden));
  });
  topbarMoreMenu.addEventListener('click', function (e) {
    if (e.target.closest('.more-menu-item')) {
      closeTopbarMoreMenu();
    }
  });
  document.addEventListener('click', function (e) {
    if (!topbarMoreMenu.classList.contains('is-hidden') && !e.target.closest('.topbar-more-wrap')) {
      closeTopbarMoreMenu();
    }
  });
}

// Search & training session controls
if (playbookSearchInput) {
  playbookSearchInput.addEventListener('input', function () {
    state.playbookSearch = playbookSearchInput.value || '';
    renderPlaybookList();
  });
}

if (btnClearSessionSelection) {
  btnClearSessionSelection.addEventListener('click', function () {
    sessionSelectedIds.clear();
    renderPlaybookList();
  });
}

if (btnExportSessionPdf) {
  btnExportSessionPdf.addEventListener('click', function () {
    const sportPlays = getActivePlaybookPlays().filter(function (p) {
      return getPlaySport(p) === state.sport;
    });
    const selectedPlays = sportPlays.filter(function (p) {
      return sessionSelectedIds.has(p.id);
    });
    exportTrainingSessionPdf(
      selectedPlays,
      {
        title: (sessionTitleInput && sessionTitleInput.value) || 'Hoja de Entrenamiento',
        focus: (sessionFocusInput && sessionFocusInput.value) || '',
        minutesPerDrill: sessionMinutesInput ? Number(sessionMinutesInput.value) || 12 : 12
      },
      btnExportSessionPdf
    );
  });
}

// Unsaved changes confirmation modal listeners
if (btnCloseUnsavedModal) btnCloseUnsavedModal.addEventListener('click', closeUnsavedModal);
if (btnUnsavedCancel) btnUnsavedCancel.addEventListener('click', closeUnsavedModal);
if (btnUnsavedDiscard) {
  btnUnsavedDiscard.addEventListener('click', function () {
    const fn = pendingUnsavedAction;
    closeUnsavedModal();
    savedPlaySignature = computePlayDirtySignature();
    if (typeof fn === 'function') fn();
  });
}
if (btnUnsavedSaveContinue) {
  btnUnsavedSaveContinue.addEventListener('click', function () {
    const fn = pendingUnsavedAction;
    closeUnsavedModal();
    saveCurrentPlay(false);
    if (typeof fn === 'function') fn();
  });
}

// Folder Create / Rename / Delete Modal
function openFolderModal(mode, targetFolder) {
  if (!folderModal) return;
  folderModalState = { mode: mode, targetFolder: targetFolder || '' };
  if (mode === 'create') {
    folderModalTitle.textContent = 'Nueva carpeta';
    folderModalInputWrap.classList.remove('is-hidden');
    folderModalMessage.classList.add('is-hidden');
    folderModalInput.value = '';
    folderModalInput.required = true;
    btnSubmitFolderModal.textContent = 'Crear carpeta';
    btnSubmitFolderModal.className = 'btn btn-primary btn-sm';
  } else if (mode === 'rename') {
    folderModalTitle.textContent = 'Renombrar carpeta';
    folderModalInputWrap.classList.remove('is-hidden');
    folderModalMessage.classList.add('is-hidden');
    folderModalInput.value = targetFolder || '';
    folderModalInput.required = true;
    btnSubmitFolderModal.textContent = 'Guardar nombre';
    btnSubmitFolderModal.className = 'btn btn-primary btn-sm';
  } else {
    folderModalTitle.textContent = 'Eliminar carpeta';
    folderModalInputWrap.classList.add('is-hidden');
    folderModalMessage.classList.remove('is-hidden');
    folderModalMessage.textContent =
      'Se eliminará la carpeta «' +
      targetFolder +
      '». Las jugadas que estaban adentro no se borran: quedan en «Sin carpeta».';
    folderModalInput.required = false;
    btnSubmitFolderModal.textContent = 'Eliminar carpeta';
    btnSubmitFolderModal.className = 'btn btn-danger-ghost btn-sm';
  }
  folderModal.classList.add('open');
  if (mode !== 'delete' && folderModalInput) {
    setTimeout(function () { folderModalInput.focus(); }, 30);
  }
}

function closeFolderModal() {
  if (folderModal) folderModal.classList.remove('open');
}

function applyFolderChangeToPlays(oldName, newName) {
  const sport = state.sport;
  const plays = getActivePlaybookPlays();
  const changed = [];
  plays.forEach(function (p) {
    if (getPlaySport(p) === sport && normalizeFolderName(p.folder) === oldName) {
      p.folder = newName;
      changed.push(p);
    }
  });
  if (normalizeFolderName(state.folder) === oldName) {
    state.folder = newName;
    if (playFolderInput) playFolderInput.value = newName;
  }
  if (changed.length > 0) {
    if (isCloudSyncActive() && window.PizarraCloud) {
      cloudSession.cloudPlays = plays;
      changed.forEach(function (cp) {
        window.PizarraCloud.savePlay(cp).catch(function () {});
      });
    } else {
      savePlaybookToStorage(plays);
    }
  }
}

if (btnAddPlaybookFolder) {
  btnAddPlaybookFolder.addEventListener('click', function () {
    openFolderModal('create', '');
  });
}
if (btnRenameActiveFolder) {
  btnRenameActiveFolder.addEventListener('click', function () {
    if (state.playbookFolderFilter !== '__all__' && state.playbookFolderFilter !== '__none__') {
      openFolderModal('rename', state.playbookFolderFilter);
    }
  });
}
if (btnDeleteActiveFolder) {
  btnDeleteActiveFolder.addEventListener('click', function () {
    if (state.playbookFolderFilter !== '__all__' && state.playbookFolderFilter !== '__none__') {
      openFolderModal('delete', state.playbookFolderFilter);
    }
  });
}
if (btnCloseFolderModal) btnCloseFolderModal.addEventListener('click', closeFolderModal);
if (btnCancelFolderModal) btnCancelFolderModal.addEventListener('click', closeFolderModal);

if (folderModalForm) {
  folderModalForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const sport = state.sport;
    const custom = getSportCustomFolders(sport);
    const mode = folderModalState.mode;
    const target = folderModalState.targetFolder;

    if (mode === 'create') {
      const name = normalizeFolderName(folderModalInput.value);
      if (!name) return;
      if (custom.indexOf(name) === -1) {
        custom.push(name);
        setSportCustomFolders(sport, custom);
      }
      state.playbookFolderFilter = name;
      closeFolderModal();
      renderPlaybookList();
      showToast('Carpeta creada: ' + name);
      return;
    }

    if (mode === 'rename') {
      const newName = normalizeFolderName(folderModalInput.value);
      if (!newName || newName === target) {
        closeFolderModal();
        return;
      }
      const nextCustom = custom.map(function (f) { return f === target ? newName : f; });
      if (nextCustom.indexOf(newName) === -1) nextCustom.push(newName);
      setSportCustomFolders(sport, nextCustom);
      applyFolderChangeToPlays(target, newName);
      state.playbookFolderFilter = newName;
      closeFolderModal();
      renderPlaybookList();
      showToast('Carpeta renombrada a: ' + newName);
      return;
    }

    if (mode === 'delete') {
      const nextCustom = custom.filter(function (f) { return f !== target; });
      setSportCustomFolders(sport, nextCustom);
      applyFolderChangeToPlays(target, '');
      state.playbookFolderFilter = '__all__';
      closeFolderModal();
      renderPlaybookList();
      showToast('Carpeta eliminada (jugadas movidas a Sin carpeta)');
    }
  });
}

// Legal & Support modal
function activateLegalTab(tabKey) {
  const key = tabKey === 'privacy' || tabKey === 'support' ? tabKey : 'terms';
  if (legalModalTabs) {
    legalModalTabs.querySelectorAll('.auth-tab-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.legalTab === key);
    });
  }
  if (legalTabTerms) legalTabTerms.classList.toggle('is-hidden', key !== 'terms');
  if (legalTabPrivacy) legalTabPrivacy.classList.toggle('is-hidden', key !== 'privacy');
  if (legalTabSupport) legalTabSupport.classList.toggle('is-hidden', key !== 'support');
}

function openLegalModal(tabKey) {
  if (!legalModal) return;
  activateLegalTab(tabKey || 'terms');
  legalModal.classList.add('open');
}

function closeLegalModal() {
  if (legalModal) legalModal.classList.remove('open');
}

document.querySelectorAll('[data-open-legal]').forEach(function (el) {
  el.addEventListener('click', function () {
    openLegalModal(el.dataset.openLegal || 'terms');
  });
});

if (legalModalTabs) {
  legalModalTabs.addEventListener('click', function (e) {
    const btn = e.target.closest('.auth-tab-btn');
    if (!btn || !btn.dataset.legalTab) return;
    activateLegalTab(btn.dataset.legalTab);
  });
}
if (btnCloseLegalModal) btnCloseLegalModal.addEventListener('click', closeLegalModal);
if (btnCloseLegalAck) btnCloseLegalAck.addEventListener('click', closeLegalModal);
if (btnOpenAssistantFromSupport) {
  btnOpenAssistantFromSupport.addEventListener('click', function () {
    closeLegalModal();
    assistantHelper.open();
  });
}

// Close new modals / dropdown on Escape
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    closeTopbarMoreMenu();
    closeUnsavedModal();
    closeFolderModal();
    closeLegalModal();
    closeClubTemplateModal();
    closeImportPlaysModal();
  }
});

// =========================================================================
// Club Play Template Studio (Upload existing template or create custom one)
// =========================================================================
const clubTemplateModal = document.getElementById('clubTemplateModal');
const btnOpenClubTemplate = document.getElementById('btnOpenClubTemplate');
const btnOpenClubTemplatePlaybook = document.getElementById('btnOpenClubTemplatePlaybook');
const btnCloseClubTemplateModal = document.getElementById('btnCloseClubTemplateModal');
const clubTemplateSummaryPlaybook = document.getElementById('clubTemplateSummaryPlaybook');
const clubTemplateSummaryClub = document.getElementById('clubTemplateSummaryClub');

const tplEnabledCheck = document.getElementById('tplEnabledCheck');
const tplModeTabs = document.getElementById('tplModeTabs');
const tplPaneUpload = document.getElementById('tplPaneUpload');
const tplPaneCustom = document.getElementById('tplPaneCustom');

const tplUploadBgStatus = document.getElementById('tplUploadBgStatus');
const btnTplUploadBg = document.getElementById('btnTplUploadBg');
const btnTplRemoveUploadBg = document.getElementById('btnTplRemoveUploadBg');
const tplUploadBgInput = document.getElementById('tplUploadBgInput');
const tplPadTop = document.getElementById('tplPadTop');
const tplPadTopVal = document.getElementById('tplPadTopVal');
const tplPadBottom = document.getElementById('tplPadBottom');
const tplPadBottomVal = document.getElementById('tplPadBottomVal');
const tplPadSide = document.getElementById('tplPadSide');
const tplPadSideVal = document.getElementById('tplPadSideVal');
const tplUploadShowHeader = document.getElementById('tplUploadShowHeader');
const tplUploadShowSteps = document.getElementById('tplUploadShowSteps');

const tplBgColor = document.getElementById('tplBgColor');
const tplPrimaryColor = document.getElementById('tplPrimaryColor');
const tplAccentColor = document.getElementById('tplAccentColor');
const tplTextColor = document.getElementById('tplTextColor');
const tplFontSelect = document.getElementById('tplFontSelect');
const tplCustomFontStatus = document.getElementById('tplCustomFontStatus');
const btnTplUploadFont = document.getElementById('btnTplUploadFont');
const btnTplRemoveFont = document.getElementById('btnTplRemoveFont');
const tplCustomFontInput = document.getElementById('tplCustomFontInput');
const tplCustomBgStatus = document.getElementById('tplCustomBgStatus');
const btnTplCustomBg = document.getElementById('btnTplCustomBg');
const btnTplRemoveCustomBg = document.getElementById('btnTplRemoveCustomBg');
const tplCustomBgInput = document.getElementById('tplCustomBgInput');
const tplBgOpacity = document.getElementById('tplBgOpacity');
const tplBgOpacityVal = document.getElementById('tplBgOpacityVal');
const tplSponsorsStatus = document.getElementById('tplSponsorsStatus');
const btnTplAddSponsor = document.getElementById('btnTplAddSponsor');
const tplSponsorInput = document.getElementById('tplSponsorInput');
const tplSponsorsList = document.getElementById('tplSponsorsList');
const tplHeaderTitleInput = document.getElementById('tplHeaderTitleInput');
const tplFooterTextInput = document.getElementById('tplFooterTextInput');
const tplFrameStyleSelect = document.getElementById('tplFrameStyleSelect');
const tplShowLogoCheck = document.getElementById('tplShowLogoCheck');
const tplShowFooterCheck = document.getElementById('tplShowFooterCheck');
const tplShowStepNotesCheck = document.getElementById('tplShowStepNotesCheck');

const tplPreviewCanvas = document.getElementById('tplPreviewCanvas');
const btnTplReset = document.getElementById('btnTplReset');
const btnTplTestPng = document.getElementById('btnTplTestPng');
const btnTplSave = document.getElementById('btnTplSave');

state.clubTemplate = createDefaultClubTemplate();
let draftClubTemplate = createDefaultClubTemplate();
let tplPreviewTimer = 0;

function getTemplateActiveClubId() {
  if (!cloudSession) return '';
  if (cloudSession.activeClubId) return cloudSession.activeClubId;
  return cloudSession.activeClub && cloudSession.activeClub.id ? cloudSession.activeClub.id : '';
}

function updateClubTemplateSummaries() {
  const tpl = state.clubTemplate || createDefaultClubTemplate();
  let label = 'Predeterminada · Subí la tuya o creá una a gusto';
  if (tpl.enabled) {
    if (tpl.mode === 'upload' && tpl.uploadedBgDataUrl) {
      label = 'Activa · Imagen subida (' + (tpl.uploadedBgName || 'plantilla') + ')';
    } else if (tpl.mode === 'custom') {
      const fLabel = tpl.customFontDataUrl ? tpl.customFontName || 'fuente propia' : tpl.fontFamily;
      label = 'Activa · Personalizada (' + fLabel + ')';
    } else {
      label = 'Activa · Configurá imagen o estilo';
    }
  }
  if (clubTemplateSummaryPlaybook) clubTemplateSummaryPlaybook.textContent = label;
  if (clubTemplateSummaryClub) clubTemplateSummaryClub.textContent = label;
}

function refreshClubTemplateFromStorage() {
  loadClubTemplateFromStorage(getTemplateActiveClubId()).then(function (loaded) {
    state.clubTemplate = normalizeClubTemplate(loaded);
    updateClubTemplateSummaries();
  });
}

function readFileAsDataUrl(file) {
  return new Promise(function (resolve, reject) {
    const reader = new FileReader();
    reader.onload = function () {
      resolve(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.onerror = function () {
      reject(reader.error || new Error('File read error'));
    };
    reader.readAsDataURL(file);
  });
}

function scheduleTplPreview() {
  if (!tplPreviewCanvas) return;
  if (tplPreviewTimer) clearTimeout(tplPreviewTimer);
  tplPreviewTimer = setTimeout(function () {
    const samplePlay = serializeCurrentPlay();
    renderPlaySheetWithTemplate(
      tplPreviewCanvas,
      samplePlay,
      { clubName: state.clubName || '', clubLogo: state.clubLogo || '' },
      draftClubTemplate,
      { W, H, normalizePlayContext, drawPitchScene, roundRect, loadImageElement }
    ).catch(function () {});
  }, 80);
}

function syncTplSponsorsUI() {
  if (!tplSponsorsList) return;
  tplSponsorsList.innerHTML = '';
  const list = Array.isArray(draftClubTemplate.sponsors) ? draftClubTemplate.sponsors : [];
  if (tplSponsorsStatus) {
    tplSponsorsStatus.textContent =
      list.length === 0 ? 'Sin sponsors agregados' : list.length + ' de 4 logos cargados';
  }
  if (btnTplAddSponsor) btnTplAddSponsor.disabled = list.length >= 4;
  list.forEach(function (sp, idx) {
    const chip = document.createElement('div');
    chip.className = 'tpl-sponsor-chip';
    const img = document.createElement('img');
    img.src = sp.dataUrl;
    img.alt = sp.name || 'Sponsor';
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'tpl-sponsor-remove';
    rm.setAttribute('aria-label', 'Quitar sponsor');
    rm.textContent = '×';
    rm.addEventListener('click', function () {
      draftClubTemplate.sponsors.splice(idx, 1);
      syncTplSponsorsUI();
      scheduleTplPreview();
    });
    chip.appendChild(img);
    chip.appendChild(rm);
    tplSponsorsList.appendChild(chip);
  });
}

function syncTplModalUI() {
  const t = draftClubTemplate;
  if (tplEnabledCheck) tplEnabledCheck.checked = Boolean(t.enabled);
  const mode = t.mode === 'custom' ? 'custom' : 'upload';
  if (tplModeTabs) {
    tplModeTabs.querySelectorAll('.auth-tab-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.tplMode === mode);
    });
  }
  if (tplPaneUpload) tplPaneUpload.classList.toggle('is-hidden', mode !== 'upload');
  if (tplPaneCustom) tplPaneCustom.classList.toggle('is-hidden', mode !== 'custom');

  if (tplUploadBgStatus) {
    tplUploadBgStatus.textContent = t.uploadedBgDataUrl
      ? 'Cargada: ' + (t.uploadedBgName || 'imagen')
      : 'Sin imagen cargada';
  }
  if (btnTplRemoveUploadBg) btnTplRemoveUploadBg.classList.toggle('is-hidden', !t.uploadedBgDataUrl);
  if (tplPadTop) tplPadTop.value = String(t.uploadPadTopPct);
  if (tplPadTopVal) tplPadTopVal.textContent = t.uploadPadTopPct + '%';
  if (tplPadBottom) tplPadBottom.value = String(t.uploadPadBottomPct);
  if (tplPadBottomVal) tplPadBottomVal.textContent = t.uploadPadBottomPct + '%';
  if (tplPadSide) tplPadSide.value = String(t.uploadPadSidePct);
  if (tplPadSideVal) tplPadSideVal.textContent = t.uploadPadSidePct + '%';
  if (tplUploadShowHeader) tplUploadShowHeader.checked = t.uploadShowHeader !== false;
  if (tplUploadShowSteps) tplUploadShowSteps.checked = t.showStepNotes !== false;

  if (tplBgColor) tplBgColor.value = t.bgColor;
  if (tplPrimaryColor) tplPrimaryColor.value = t.primaryColor;
  if (tplAccentColor) tplAccentColor.value = t.accentColor;
  if (tplTextColor) tplTextColor.value = t.textColor;
  if (tplFontSelect) tplFontSelect.value = t.fontFamily;
  if (tplCustomFontStatus) {
    tplCustomFontStatus.textContent = t.customFontDataUrl
      ? 'Cargada: ' + (t.customFontFileName || t.customFontName || 'fuente')
      : 'Usando tipografía integrada';
  }
  if (btnTplRemoveFont) btnTplRemoveFont.classList.toggle('is-hidden', !t.customFontDataUrl);
  if (tplCustomBgStatus) {
    tplCustomBgStatus.textContent = t.bgImageDataUrl
      ? 'Cargada: ' + (t.bgImageName || 'fondo')
      : 'Sin imagen de fondo';
  }
  if (btnTplRemoveCustomBg) btnTplRemoveCustomBg.classList.toggle('is-hidden', !t.bgImageDataUrl);
  const opPct = Math.round((Number(t.bgImageOpacity) || 0) * 100);
  if (tplBgOpacity) tplBgOpacity.value = String(opPct);
  if (tplBgOpacityVal) tplBgOpacityVal.textContent = opPct + '%';
  if (tplHeaderTitleInput) tplHeaderTitleInput.value = t.headerTitle || '';
  if (tplFooterTextInput) tplFooterTextInput.value = t.footerText || '';
  if (tplFrameStyleSelect) tplFrameStyleSelect.value = t.frameStyle || 'rounded';
  if (tplShowLogoCheck) tplShowLogoCheck.checked = t.showLogo !== false;
  if (tplShowFooterCheck) tplShowFooterCheck.checked = t.showFooter !== false;
  if (tplShowStepNotesCheck) tplShowStepNotesCheck.checked = t.showStepNotes !== false;
  syncTplSponsorsUI();
}

function openClubTemplateModal() {
  if (!clubTemplateModal) return;
  draftClubTemplate = normalizeClubTemplate(state.clubTemplate);
  syncTplModalUI();
  clubTemplateModal.classList.add('open');
  scheduleTplPreview();
}

function closeClubTemplateModal() {
  if (clubTemplateModal) clubTemplateModal.classList.remove('open');
}

if (btnOpenClubTemplate) {
  btnOpenClubTemplate.addEventListener('click', openClubTemplateModal);
}
if (btnOpenClubTemplatePlaybook) {
  btnOpenClubTemplatePlaybook.addEventListener('click', openClubTemplateModal);
}
if (btnCloseClubTemplateModal) {
  btnCloseClubTemplateModal.addEventListener('click', closeClubTemplateModal);
}
if (clubTemplateModal) {
  clubTemplateModal.addEventListener('click', function (e) {
    if (e.target === clubTemplateModal) closeClubTemplateModal();
  });
}

if (tplEnabledCheck) {
  tplEnabledCheck.addEventListener('change', function () {
    draftClubTemplate.enabled = tplEnabledCheck.checked;
  });
}
if (tplModeTabs) {
  tplModeTabs.addEventListener('click', function (e) {
    const btn = e.target.closest('.auth-tab-btn');
    if (!btn || !btn.dataset.tplMode) return;
    draftClubTemplate.mode = btn.dataset.tplMode === 'custom' ? 'custom' : 'upload';
    syncTplModalUI();
    scheduleTplPreview();
  });
}

if (btnTplUploadBg && tplUploadBgInput) {
  btnTplUploadBg.addEventListener('click', function () {
    tplUploadBgInput.value = '';
    tplUploadBgInput.click();
  });
  tplUploadBgInput.addEventListener('change', function (e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      showToast('La imagen supera 8 MB. Probá una versión más liviana.');
      return;
    }
    readFileAsDataUrl(file).then(function (dataUrl) {
      draftClubTemplate.uploadedBgDataUrl = dataUrl;
      draftClubTemplate.uploadedBgName = file.name || 'plantilla';
      draftClubTemplate.enabled = true;
      syncTplModalUI();
      scheduleTplPreview();
    });
  });
}
if (btnTplRemoveUploadBg) {
  btnTplRemoveUploadBg.addEventListener('click', function () {
    draftClubTemplate.uploadedBgDataUrl = '';
    draftClubTemplate.uploadedBgName = '';
    syncTplModalUI();
    scheduleTplPreview();
  });
}

function bindTplRange(el, valEl, key, suffix) {
  if (!el) return;
  el.addEventListener('input', function () {
    const num = Number(el.value) || 0;
    draftClubTemplate[key] = suffix === 'opacity' ? num / 100 : num;
    if (valEl) valEl.textContent = num + '%';
    scheduleTplPreview();
  });
}
bindTplRange(tplPadTop, tplPadTopVal, 'uploadPadTopPct', 'pct');
bindTplRange(tplPadBottom, tplPadBottomVal, 'uploadPadBottomPct', 'pct');
bindTplRange(tplPadSide, tplPadSideVal, 'uploadPadSidePct', 'pct');
bindTplRange(tplBgOpacity, tplBgOpacityVal, 'bgImageOpacity', 'opacity');

if (tplUploadShowHeader) {
  tplUploadShowHeader.addEventListener('change', function () {
    draftClubTemplate.uploadShowHeader = tplUploadShowHeader.checked;
    scheduleTplPreview();
  });
}
if (tplUploadShowSteps) {
  tplUploadShowSteps.addEventListener('change', function () {
    draftClubTemplate.showStepNotes = tplUploadShowSteps.checked;
    if (tplShowStepNotesCheck) tplShowStepNotesCheck.checked = tplUploadShowSteps.checked;
    scheduleTplPreview();
  });
}

[
  [tplBgColor, 'bgColor'],
  [tplPrimaryColor, 'primaryColor'],
  [tplAccentColor, 'accentColor'],
  [tplTextColor, 'textColor']
].forEach(function (pair) {
  if (!pair[0]) return;
  pair[0].addEventListener('input', function () {
    draftClubTemplate[pair[1]] = pair[0].value;
    scheduleTplPreview();
  });
});

if (tplFontSelect) {
  tplFontSelect.addEventListener('change', function () {
    draftClubTemplate.fontFamily = tplFontSelect.value;
    scheduleTplPreview();
  });
}

if (btnTplUploadFont && tplCustomFontInput) {
  btnTplUploadFont.addEventListener('click', function () {
    tplCustomFontInput.value = '';
    tplCustomFontInput.click();
  });
  tplCustomFontInput.addEventListener('change', function (e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      showToast('El archivo de fuente supera 4 MB.');
      return;
    }
    readFileAsDataUrl(file).then(function (dataUrl) {
      draftClubTemplate.customFontDataUrl = dataUrl;
      draftClubTemplate.customFontFileName = file.name || 'fuente';
      draftClubTemplate.customFontName = (file.name || 'Fuente').replace(/\.[^.]+$/, '');
      draftClubTemplate.enabled = true;
      syncTplModalUI();
      scheduleTplPreview();
      showToast('Fuente cargada en la vista previa');
    });
  });
}
if (btnTplRemoveFont) {
  btnTplRemoveFont.addEventListener('click', function () {
    draftClubTemplate.customFontDataUrl = '';
    draftClubTemplate.customFontFileName = '';
    draftClubTemplate.customFontName = '';
    syncTplModalUI();
    scheduleTplPreview();
  });
}

if (btnTplCustomBg && tplCustomBgInput) {
  btnTplCustomBg.addEventListener('click', function () {
    tplCustomBgInput.value = '';
    tplCustomBgInput.click();
  });
  tplCustomBgInput.addEventListener('change', function (e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      showToast('La imagen supera 8 MB. Probá una versión más liviana.');
      return;
    }
    readFileAsDataUrl(file).then(function (dataUrl) {
      draftClubTemplate.bgImageDataUrl = dataUrl;
      draftClubTemplate.bgImageName = file.name || 'fondo';
      draftClubTemplate.enabled = true;
      syncTplModalUI();
      scheduleTplPreview();
    });
  });
}
if (btnTplRemoveCustomBg) {
  btnTplRemoveCustomBg.addEventListener('click', function () {
    draftClubTemplate.bgImageDataUrl = '';
    draftClubTemplate.bgImageName = '';
    syncTplModalUI();
    scheduleTplPreview();
  });
}

if (btnTplAddSponsor && tplSponsorInput) {
  btnTplAddSponsor.addEventListener('click', function () {
    tplSponsorInput.value = '';
    tplSponsorInput.click();
  });
  tplSponsorInput.addEventListener('change', function (e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (draftClubTemplate.sponsors.length >= 4) {
      showToast('Podés agregar hasta 4 logos de sponsors.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      showToast('El logo del sponsor supera 3 MB.');
      return;
    }
    readFileAsDataUrl(file).then(function (dataUrl) {
      draftClubTemplate.sponsors.push({ name: file.name || 'Sponsor', dataUrl: dataUrl });
      syncTplSponsorsUI();
      scheduleTplPreview();
    });
  });
}

if (tplHeaderTitleInput) {
  tplHeaderTitleInput.addEventListener('input', function () {
    draftClubTemplate.headerTitle = tplHeaderTitleInput.value;
    scheduleTplPreview();
  });
}
if (tplFooterTextInput) {
  tplFooterTextInput.addEventListener('input', function () {
    draftClubTemplate.footerText = tplFooterTextInput.value;
    scheduleTplPreview();
  });
}
if (tplFrameStyleSelect) {
  tplFrameStyleSelect.addEventListener('change', function () {
    draftClubTemplate.frameStyle = tplFrameStyleSelect.value;
    scheduleTplPreview();
  });
}
if (tplShowLogoCheck) {
  tplShowLogoCheck.addEventListener('change', function () {
    draftClubTemplate.showLogo = tplShowLogoCheck.checked;
    scheduleTplPreview();
  });
}
if (tplShowFooterCheck) {
  tplShowFooterCheck.addEventListener('change', function () {
    draftClubTemplate.showFooter = tplShowFooterCheck.checked;
    scheduleTplPreview();
  });
}
if (tplShowStepNotesCheck) {
  tplShowStepNotesCheck.addEventListener('change', function () {
    draftClubTemplate.showStepNotes = tplShowStepNotesCheck.checked;
    if (tplUploadShowSteps) tplUploadShowSteps.checked = tplShowStepNotesCheck.checked;
    scheduleTplPreview();
  });
}

if (btnTplReset) {
  btnTplReset.addEventListener('click', function () {
    clearClubTemplateStorage(getTemplateActiveClubId()).then(function (fresh) {
      state.clubTemplate = fresh;
      draftClubTemplate = normalizeClubTemplate(fresh);
      updateClubTemplateSummaries();
      syncTplModalUI();
      scheduleTplPreview();
      showToast('Plantilla restablecida a los valores predeterminados');
    });
  });
}

if (btnTplTestPng) {
  btnTplTestPng.addEventListener('click', function () {
    const tmpCanvas = document.createElement('canvas');
    const sample = serializeCurrentPlay();
    renderPlaySheetWithTemplate(
      tmpCanvas,
      sample,
      { clubName: state.clubName || '', clubLogo: state.clubLogo || '' },
      draftClubTemplate,
      { W, H, normalizePlayContext, drawPitchScene, roundRect, loadImageElement }
    )
      .then(function () {
        tmpCanvas.toBlob(function (blob) {
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = slugifyName(sample.name || 'jugada') + '-plantilla.png';
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
          showToast('PNG de prueba descargado');
        }, 'image/png');
      })
      .catch(function () {
        showToast('No se pudo generar la prueba PNG');
      });
  });
}

if (btnTplSave) {
  btnTplSave.addEventListener('click', function () {
    saveClubTemplateToStorage(getTemplateActiveClubId(), draftClubTemplate).then(function (saved) {
      state.clubTemplate = normalizeClubTemplate(saved);
      updateClubTemplateSummaries();
      closeClubTemplateModal();
      showToast(
        state.clubTemplate.enabled
          ? 'Plantilla del club guardada y activada para PNG y PDF'
          : 'Plantilla guardada (desactivada por ahora)'
      );
    });
  });
}

refreshClubTemplateFromStorage();

// Mark initial loaded play as clean after boot
markPlayClean();

  return {
    showToast,
    getClubName: function () {
      return state.clubName || '';
    },
    getActiveSport: function () {
      return state.sport || 'rugby';
    }
  };
}
