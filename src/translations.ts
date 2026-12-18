export type Language = 'en' | 'sw';
export type SosReason = 'accident' | 'security' | 'medical' | 'breakdown';

export interface Translations {
  // Core 5-screen SOS flow
  sendEmergencyAlert: string;
  tapSosHint: string;
  sendingSos: string;
  sosIsActive: string;
  sosActiveSubtext: string;
  sosAddDetails: string;
  sosNotSent: string;
  sosNotSentSubtext: string;
  sosUnconfirmed: string;
  sosUnconfirmedSubtext: string;
  responseSending: string;
  responseFailed: string;
  responseDismissed: string;
  hideAlertMap: string;
  showAlertMap: string;
  setupLocationTitle: string;
  setupLocationHint: string;
  setupLocationReady: string;
  setupLocationChecking: string;
  setupLocationEnable: string;
  setupLocationLater: string;
  settingsPreferences: string;
  settingsHelpNearby: string;
  settingsMyDetails: string;
  setupLaterTitle: string;
  setupLaterDetails: string;
  setupLaterInstall: string;
  setupLaterNotifications: string;
  sosPinSelected: string;
  sosSharedPin: string;
  sosPinBadge: string;
  responseSaved: Record<'coming' | 'withdraw' | 'arrive', string>;
  sosLocationRequired: string;
  sosLocationRequiredHint: string;
  sosUseStage: (stage: string) => string;
  sosDropPin: string;
  sosPinHint: string;
  sosOpenMaps: string;
  sosPinCoordinates: string;
  sosUsePin: string;
  sosEstimatedArrival: (minutes: number) => string;
  sosEtaLoading: string;
  sosEtaUnavailable: string;
  locationSharingActive: string;
  liveBadge: string;
  peopleComing: (count: number) => string;
  helpHasArrived: string;
  helpHasArrivedSubtext: string;
  emergencyEnded: string;
  locationSharingStopped: string;
  cancelSos: string;
  call112: string;
  endEmergency: string;
  home: string;
  tryAgain: string;
  confirmHelpArrived: string;
  trustedContactSent: string;
  trustedContactFailed: string;

  // Setup / Auth
  setupTitle: string;
  setupSubtitle: string;
  signInWithGoogle: string;
  signInWithPhone: string;
  authOrDivider: string;
  phoneAuthTitle: string;
  phoneAuthSendCode: string;
  phoneAuthSending: string;
  phoneAuthCodeLabel: string;
  phoneAuthVerify: string;
  phoneAuthVerifying: string;
  phoneAuthChangeNumber: string;
  phoneAuthInvalidPhone: string;
  phoneAuthInvalidCode: string;
  phoneAuthDisabled: string;
  authErrorFallback: string;

  // Settings
  settingsTitle: string;
  backToSos: string;
  languageLabel: string;
  themeLabel: string;
  lightMode: string;
  darkMode: string;
  responderSectionTitle: string;
  availableToHelp: string;
  availableToHelpHint: string;
  viewNearbyAlerts: string;
  profileSectionTitle: string;
  fullNameLabel: string;
  phoneLabel: string;
  stageLabel: string;
  bikePlateLabel: string;
  bikePlatePlaceholder: string;
  bikePlateError: string;
  bikeColorLabel: string;
  bikeColorSelectOption: string;
  bikeColorCustomOption: string;
  bikeColorCustomPlaceholder: string;
  bikeColorRequiredError: string;
  bikeModelLabel: string;
  bikeModelPlaceholder: string;
  bikeColors: Record<string, string>;
  riderBikeLabel: string;
  helperBikeLabel: string;
  setupSafetyNotice: string;
  trustedContactLabel: string;
  trustedContactPlaceholder: string;
  saveProfile: string;
  profileSaved: string;
  profileSaveError: string;
  signOut: string;
  deleteAccountButton: string;
  deleteAccountConfirmTitle: string;
  deleteAccountConfirmHint: string;
  deleteAccountCancel: string;
  deleteAccountConfirm: string;
  deleteAccountDeleting: string;
  deleteAccountError: string;

  // Incoming Responder Alerts
  nearbyAlertsTitle: string;
  noActiveAlerts: string;
  awayLabel: (km: string) => string;
  imComing: string;
  withdraw: string;
  cantHelp: string;
  confirmArrival: string;
  getDirections: string;
  alertCancelledNotice: string;
  locationUnavailableError: string;

  // Emergency History Log
  viewEmergencyHistory: string;
  historyTitle: string;
  backToSettings: string;
  historyLoading: string;
  historyLoadError: string;
  historyEmptyTitle: string;
  historyEmptySubtext: string;
  statusActive: string;
  statusArrived: string;
  statusResolved: string;
  statusCancelled: string;
  respondersJoinedLabel: (count: number) => string;
  trustedSmsSentLabel: string;
  closedAtLabel: string;

  // SOS Reasons (4 max)
  sosReasonPrompt: string;
  reasons: Record<SosReason, string>;

  // Google Map view
  yourLocationLabel: string;
  mapUnavailableTitle: string;
  mapUnavailableSubtext: string;
  viewOnMap: string;
  radius5kmLabel: string;

  // Stage Chairman Quick-Dial
  callStageChairman: string;
  stageChairmanSectionTitle: string;
  noChairmanRegistered: string;
  registerAsChairman: string;
  registerAsChairmanHint: string;

  // Nearby Alert Banner & Browser Notifications
  nearbyBannerLabel: (count: number) => string;
  nearbyBannerTapHint: string;
  notifTitle: string;
  notifBody: string;
  alertNotificationsLabel: string;
  alertNotificationsHint: string;
  enableNotifications: string;
  notificationsEnabled: string;
  notificationsBlocked: string;
  notificationsUnsupported: string;

  // Trusted Contact Pre-filled SMS / WhatsApp
  notifyTrustedTitle: string;
  sendTrustedSms: string;
  sendTrustedWhatsApp: string;
  trustedSosMessage: (params: {
    name: string;
    stage?: string;
    bike?: string;
    reason?: string;
    pinUrl: string;
  }) => string;

  // Kenya Stage Presets
  stageNoneOption: string;
  stageCustomOption: string;
  stageCustomPlaceholder: string;

  // Two-way Helper / Rider Quick-Call
  helpersComingTitle: string;
  callHelper: string;
  callRider: string;
  riderLabel: string;

  // Quick Rider Setup (First-Time Onboarding)
  quickSetupTitle: string;
  quickSetupSubtitle: string;
  quickSetupPhoneError: string;
  quickSetupContinue: string;

  // Live Eligible Helpers & GPS Fallback

  // PWA Install & Offline
  installAppTitle: string;
  installAppHint: string;
  installAppButton: string;
  installOnIosButton: string;
  installIosTitle: string;
  installIosStep1: string;
  installIosStep2: string;
  closeLabel: string;
  offlineIndicator: string;

  // Alert Age, 2h Expiry & Incoming Helper Count
  helpersComingShort: (count: number) => string;
  alertExpiredNotice: string;
  startedAgoLabel: (age: string) => string;

  // Stage Chairman 20-Nomination Election
  chairmanApplyTitle: string;
  chairmanApplyHint: string;
  chairmanApplyButton: string;
  chairmanApplyPhoneLabel: string;
  chairmanApplyStageRequired: string;
  chairmanApplyPhoneError: string;
  chairmanAppPendingTitle: string;
  chairmanAppProgress: (count: number, required: number) => string;
  chairmanAppReadyTitle: string;
  chairmanAppClaimButton: string;
  chairmanAppWithdrawButton: string;
  chairmanCandidatesTitle: string;
  chairmanNominateButton: string;
  chairmanNominatedButton: string;
  chairmanNoCandidates: string;
  chairmanSelfBadge: string;
  chairmanNeedStageHint: string;
  chairmanApprovedBadge: string;
  chairmanActionError: string;
  chairmanClaimedNotice: string;

  // Stage Chairman Pilot Metrics
  chairmanMetricsTitle: string;
  openChairmanMetrics: string;
  metricsTotalAlerts: string;
  metricsActiveNow: string;
  metricsResolvedRate: string;
  metricsZeroHelperRate: string;
  metricsEligibleNearby: string;
  metricsRecentStageAlerts: string;
  metricsNoAlertsYet: string;
  metricsAllStagesLabel: string;

  // Quick Voice Note
  voiceNoteTitle: string;
  recordVoiceNote: string;
  stopRecording: string;
  recordingVoice: (sec: number) => string;
  voiceNoteAttached: (sec: number) => string;
  voiceNoteAttachedShort: string;
  playVoiceNote: string;
  pauseVoiceNote: string;
  removeVoiceNote: string;
  voiceRecordingError: string;
  voiceRecordingTooLarge: string;

  // 5 km Walkie-Talkie Mode
  walkieTitle: string;
  walkieSubtitle: string;
  walkieButtonLabel: string;
  walkieToggleLabel: string;
  walkieToggleHint: string;
  walkiePeersCount: (count: number) => string;
  walkieNoPeersNearby: string;
  walkieHoldToTalk: string;
  walkieTransmitting: string;
  walkieOpenMicStart: string;
  walkieOpenMicStop: string;
  walkieSpeakerOn: string;
  walkieSpeakerMuted: string;
  walkieSpeakingNow: (name: string, km: string) => string;
  walkieConnecting: string;
  walkieReconnecting: string;
  walkieOffState: string;
  walkieMicDenied: string;
  walkieNearbyListTitle: string;
  walkieYouSpeaking: string;
  walkieMutePeer: string;
  walkieUnmutePeer: string;
  walkieMutedTag: string;

  // Responder Live Route
  routeLoading: string;
  routeSummary: (km: string, min: number) => string;
  routeUnavailable: string;
  routeYouToRider: string;
  respondingHeading: string;
  arrivedHeading: string;
  openInMaps: string;
  rescueRequestHeading: string;
  rescueTargetLabel: string;
  closestPathBadge: string;
  savedKmLabel: (km: string) => string;
  nextTurnLabel: string;
  turnByTurnTitle: (count: number) => string;
  hideStepsLabel: string;
  recenterRouteLabel: string;
  routeArriveLabel: string;
  etaArrivalTimeLabel: (time: string) => string;
  etaMinutesShort: (min: number) => string;
  etaLiveLabel: string;
  etaCalculating: string;
  checkpointsTitle: (count: number) => string;
  checkpointFromYou: (km: string) => string;
  checkpointLoading: string;
  checkpointTypes: Record<string, string>;
}

export const translations: Record<Language, Translations> = {
  en: {
    sendEmergencyAlert: 'Send emergency alert',
    tapSosHint: 'Tap SOS to alert people within 5 km.',
    sendingSos: 'Sending SOS…',
    sosIsActive: 'SOS is active',
    sosActiveSubtext: 'Waiting for someone to respond.',
    sosAddDetails: 'Add details',
    sosNotSent: 'SOS not sent',
    sosUnconfirmed: 'SOS not yet confirmed',
    responseSending: "Sending response…",
    responseFailed: "Response not sent",
    responseDismissed: 'Response saved. This alert is hidden.',
    hideAlertMap: "Hide map",
    showAlertMap: "Show map",
    setupLocationTitle: "Location for SOS",
    setupLocationHint: "Allow location so helpers know where to find you when you send an SOS.",
    setupLocationReady: "Location is ready.",
    setupLocationChecking: "Finding your location…",
    setupLocationEnable: "Allow location access",
    setupLocationLater: "Location is unavailable. You can continue and choose a pin if you need to send an SOS.",
    settingsPreferences: "App preferences",
    settingsHelpNearby: "Help nearby",
    settingsMyDetails: "My details",
    setupLaterTitle: "Finish setup later",
    setupLaterDetails: "Add your stage and a trusted contact",
    setupLaterInstall: "Install Boda Care",
    setupLaterNotifications: "Turn on alert notifications",
    sosPinSelected: "Selected location",
    sosSharedPin: "SOS location shared",
    sosPinBadge: "PIN",
    responseSaved: { coming: "You're marked as coming", withdraw: 'Your response was withdrawn', arrive: 'Arrival confirmed' },
    sosLocationRequired: 'We couldn’t find your location',
    sosLocationRequiredHint: 'Your SOS hasn’t been sent. Choose where you are, or call 112.',
    sosUseStage: (stage) => `Use ${stage} and send SOS`,
    sosDropPin: 'Drop a pin',
    sosPinHint: 'Tap where you are on the map, or paste the coordinates of your location from Google Maps.',
    sosOpenMaps: 'Open Google Maps',
    sosPinCoordinates: 'Pin coordinates',
    sosUsePin: 'Send SOS with this pin',
    sosEstimatedArrival: (minutes) => `About ${minutes} min by road`,
    sosEtaLoading: 'Checking travel time…',
    sosEtaUnavailable: 'Travel time unavailable',
    sosUnconfirmedSubtext: 'We haven’t confirmed that your SOS went through. Call 112 if you need help now.',
    sosNotSentSubtext: 'Unable to connect right now. Call 112 immediately or try again.',
    locationSharingActive: 'Location sharing active',
    liveBadge: 'LIVE',
    peopleComing: (count: number) =>
      count === 1
        ? '1 person says they’re coming'
        : `${count} people say they’re coming`,
    helpHasArrived: 'Help has arrived',
    helpHasArrivedSubtext: 'Location sharing stays active until you end the emergency.',
    emergencyEnded: 'Emergency ended',
    locationSharingStopped: 'Location sharing stopped',
    cancelSos: 'Cancel SOS',
    call112: 'Call 112',
    endEmergency: 'End emergency',
    home: 'Home',
    tryAgain: 'Try again',
    confirmHelpArrived: 'Confirm help has arrived',
    trustedContactSent: 'Trusted contact notified by SMS.',
    trustedContactFailed: 'Trusted contact SMS could not be sent.',

    setupTitle: 'Boda Care Africa',
    setupSubtitle: 'Sign in once to set up one-tap SOS alerts anywhere in Kenya.',
    signInWithGoogle: 'Continue with Google',
    signInWithPhone: 'Continue with Phone Number',
    authOrDivider: 'or',
    phoneAuthTitle: 'Sign in with SMS code',
    phoneAuthSendCode: 'Send SMS code',
    phoneAuthSending: 'Sending code…',
    phoneAuthCodeLabel: '6-digit verification code',
    phoneAuthVerify: 'Verify & sign in',
    phoneAuthVerifying: 'Verifying…',
    phoneAuthChangeNumber: 'Change number',
    phoneAuthInvalidPhone: 'Enter a valid Kenyan phone number (e.g. +254 712 345 678).',
    phoneAuthInvalidCode: 'Invalid code. Please check the SMS and try again.',
    phoneAuthDisabled: 'Phone sign-in is not yet enabled on this project. Use Google sign-in for now.',
    authErrorFallback: 'Sign-in failed. Please check your connection and try again.',

    settingsTitle: 'Settings',
    backToSos: 'Back to SOS',
    languageLabel: 'Language',
    themeLabel: 'Appearance',
    lightMode: 'Light',
    darkMode: 'Dark',
    responderSectionTitle: 'Community response',
    availableToHelp: 'Available to help nearby',
    availableToHelpHint: 'Receive alerts within 5 km while the app is open',
    viewNearbyAlerts: 'Nearby SOS alerts',
    profileSectionTitle: 'Rider details',
    fullNameLabel: 'Full name',
    phoneLabel: 'Phone number',
    stageLabel: 'Boda stage (optional)',
    bikePlateLabel: 'Bike number plate',
    bikePlatePlaceholder: 'e.g. KMCA 123A',
    bikePlateError: 'Enter a valid bike number plate (e.g. KMCA 123A).',
    bikeColorLabel: 'Bike color',
    bikeColorSelectOption: 'Select bike color',
    bikeColorCustomOption: 'Other color',
    bikeColorCustomPlaceholder: 'Enter bike color',
    bikeColorRequiredError: 'Select or enter your bike color.',
    bikeModelLabel: 'Bike make/model (optional)',
    bikeModelPlaceholder: 'e.g. Boxer BM 150, TVS HLX',
    bikeColors: {
      Black: 'Black',
      Red: 'Red',
      Blue: 'Blue',
      White: 'White',
      Silver: 'Silver',
      Green: 'Green',
      Yellow: 'Yellow',
      Orange: 'Orange',
      Maroon: 'Maroon',
      Grey: 'Grey',
    },
    riderBikeLabel: 'Rider bike',
    helperBikeLabel: 'Helper bike',
    setupSafetyNotice: 'By continuing, your live GPS location, bike details, and phone number are shared with nearby rescuers only during active SOS alerts. In life-threatening emergencies, always call 112.',
    trustedContactLabel: 'Trusted contact phone (optional)',
    trustedContactPlaceholder: '+254 712 345 678',
    saveProfile: 'Save details',
    profileSaved: 'Details saved.',
    profileSaveError: 'Could not save details. Please try again.',
    signOut: 'Sign out',
    deleteAccountButton: 'Delete account',
    deleteAccountConfirmTitle: 'Delete your account?',
    deleteAccountConfirmHint: 'This deletes your profile and bike registration from Boda Care. Past SOS records may stay for community safety auditing.',
    deleteAccountCancel: 'Keep account',
    deleteAccountConfirm: 'Delete permanently',
    deleteAccountDeleting: 'Deleting…',
    deleteAccountError: 'Could not delete account right now. Please sign in again and retry.',

    nearbyAlertsTitle: 'Nearby SOS alerts',
    noActiveAlerts: 'No nearby SOS alerts right now.',
    awayLabel: (km: string) => `${km} km away`,
    imComing: 'I’m coming',
    withdraw: 'Withdraw',
    cantHelp: 'Can’t help',
    confirmArrival: 'Help has arrived',
    getDirections: 'Directions',
    alertCancelledNotice: 'This alert was closed.',
    locationUnavailableError: 'Using your last saved location because GPS is unavailable.',

    viewEmergencyHistory: 'Emergency history',
    historyTitle: 'Emergency history',
    backToSettings: 'Back to settings',
    historyLoading: 'Loading history…',
    historyLoadError: 'Could not load emergency history. Please try again.',
    historyEmptyTitle: 'No past SOS alerts',
    historyEmptySubtext: 'SOS alerts you trigger will appear here with their timestamps and resolution status.',
    statusActive: 'Active',
    statusArrived: 'Help arrived',
    statusResolved: 'Ended safely',
    statusCancelled: 'Cancelled',
    respondersJoinedLabel: (count: number) =>
      count === 1 ? '1 helper responded' : `${count} helpers responded`,
    trustedSmsSentLabel: 'Trusted contact notified',
    closedAtLabel: 'Closed',

    sosReasonPrompt: 'What happened? (optional)',
    reasons: {
      accident: 'Accident',
      security: 'Security',
      medical: 'Medical',
      breakdown: 'Breakdown',
    },

    yourLocationLabel: 'Your location',
    mapUnavailableTitle: 'Map unavailable',
    mapUnavailableSubtext: 'Use the Directions links below to open each alert in Google Maps.',
    viewOnMap: 'Show on map',
    radius5kmLabel: '5 km alert radius',

    callStageChairman: 'Call stage chairman',
    stageChairmanSectionTitle: 'Local stage chairman',
    noChairmanRegistered: 'No stage chairman registered in your area yet.',
    registerAsChairman: 'Register as stage chairman',
    registerAsChairmanHint: 'Allows nearby riders to call you during an emergency',

    nearbyBannerLabel: (count: number) =>
      count === 1
        ? '1 nearby SOS alert within 5 km'
        : `${count} nearby SOS alerts within 5 km`,
    nearbyBannerTapHint: 'View',
    notifTitle: 'Nearby SOS alert',
    notifBody: 'A rider within 5 km needs help. Open Boda Care to view distance and directions.',
    alertNotificationsLabel: 'Alert notifications',
    alertNotificationsHint: 'Get notified when a rider within 5 km triggers SOS',
    enableNotifications: 'Enable',
    notificationsEnabled: 'Enabled',
    notificationsBlocked: 'Blocked in browser',
    notificationsUnsupported: 'Not supported on this device',

    notifyTrustedTitle: 'Alert trusted contact',
    sendTrustedSms: 'Send SMS',
    sendTrustedWhatsApp: 'WhatsApp',
    trustedSosMessage: ({ name, stage, bike, reason, pinUrl }) =>
      `SOS ALERT from ${name}${bike ? ` [${bike}]` : ''}${stage ? ` (${stage})` : ''}${
        reason ? ` - ${reason}` : ''
      }. I need urgent help. Location: ${pinUrl}`,

    stageNoneOption: 'Select a town stage (optional)',
    stageCustomOption: 'Other (enter your stage)',
    stageCustomPlaceholder: 'Enter your boda stage & town',

    helpersComingTitle: 'Helpers on the way',
    callHelper: 'Call',
    callRider: 'Call rider',
    riderLabel: 'Rider',

    quickSetupTitle: 'Set up your rider profile',
    quickSetupSubtitle: 'Add your name and phone number so helpers can reach you.',
    quickSetupPhoneError:
      'Enter a valid phone number (for example, +254 712 345 678).',
    quickSetupContinue: 'Save and open SOS',


    installAppTitle: 'Add Boda Care to Home Screen',
    installAppHint: 'Launch one-tap SOS faster from your phone home screen',
    installAppButton: 'Install app',
    installOnIosButton: 'How to add on iPhone',
    installIosTitle: 'Add to iPhone Home Screen',
    installIosStep1: '1. Tap the Share button in Safari.',
    installIosStep2: '2. Scroll down and tap Add to Home Screen.',
    closeLabel: 'Close',
    offlineIndicator: 'Offline — call 112 if SOS fails to send',

    helpersComingShort: (count: number) =>
      count === 0
        ? 'No helpers coming yet'
        : count === 1
        ? '1 helper coming'
        : `${count} helpers coming`,
    alertExpiredNotice: 'Alert automatically closed after 2 hours.',
    startedAgoLabel: (age: string) => `Sent ${age}`,

    chairmanApplyTitle: 'Apply to be Stage Chairman',
    chairmanApplyHint: 'Enter your contact number and get 20 nominations from riders at your stage to become Stage Chairman.',
    chairmanApplyButton: 'Apply as Stage Chairman',
    chairmanApplyPhoneLabel: 'Chairman contact phone',
    chairmanApplyStageRequired: 'Set your boda stage in My details above and save before applying or nominating.',
    chairmanApplyPhoneError: 'Enter a valid phone number first.',
    chairmanAppPendingTitle: 'Your application is active',
    chairmanAppProgress: (count: number, required: number) => `${count} / ${required} nominations`,
    chairmanAppReadyTitle: 'You reached 20 nominations!',
    chairmanAppClaimButton: 'Activate Stage Chairman role',
    chairmanAppWithdrawButton: 'Withdraw application',
    chairmanCandidatesTitle: 'Candidates at your stage',
    chairmanNominateButton: 'Nominate',
    chairmanNominatedButton: 'Nominated',
    chairmanNoCandidates: 'No chairman candidates at your stage yet.',
    chairmanSelfBadge: 'Your application',
    chairmanNeedStageHint: 'Choose and save your boda stage above to nominate or apply for Stage Chairman.',
    chairmanApprovedBadge: 'Verified Stage Chairman',
    chairmanActionError: 'Could not update chairman nomination. Please try again.',
    chairmanClaimedNotice: 'Congratulations! You are now a verified Stage Chairman.',

    chairmanMetricsTitle: 'Stage pilot metrics',
    openChairmanMetrics: 'Stage pilot metrics',
    metricsTotalAlerts: 'Total alerts',
    metricsActiveNow: 'Active now',
    metricsResolvedRate: 'Ended safely',
    metricsZeroHelperRate: 'Zero-helper alerts',
    metricsEligibleNearby: 'Eligible helpers within 5 km',
    metricsRecentStageAlerts: 'Recent stage alerts',
    metricsNoAlertsYet: 'No alerts recorded for this stage yet.',
    metricsAllStagesLabel: 'All stages',

    voiceNoteTitle: 'Voice description (optional)',
    recordVoiceNote: 'Record voice note',
    stopRecording: 'Stop & attach',
    recordingVoice: (sec: number) =>
      `Recording… 0:${String(sec).padStart(2, '0')} / 0:15`,
    voiceNoteAttached: (sec: number) =>
      `Voice note attached · 0:${String(sec).padStart(2, '0')}`,
    voiceNoteAttachedShort: 'Voice note attached',
    playVoiceNote: 'Play voice note',
    pauseVoiceNote: 'Pause voice note',
    removeVoiceNote: 'Remove',
    voiceRecordingError:
      'Microphone unavailable. Helpers can still reach your SOS location.',
    voiceRecordingTooLarge:
      'Audio clip was too large to attach. Select a reason above or call 112.',

    walkieTitle: 'Walkie-talkie',
    walkieSubtitle: 'Open voice call with everyone who has it on within 5 km.',
    walkieButtonLabel: 'Walkie-talkie · 5 km',
    walkieToggleLabel: 'Walkie-talkie channel',
    walkieToggleHint: 'Hear and talk to nearby riders within 5 km',
    walkiePeersCount: (count: number) =>
      count === 1
        ? '1 rider on channel within 5 km'
        : `${count} riders on channel within 5 km`,
    walkieNoPeersNearby: 'No other riders on the channel within 5 km yet.',
    walkieHoldToTalk: 'Hold to talk',
    walkieTransmitting: 'Talking live…',
    walkieOpenMicStart: 'Open mic (hands-free)',
    walkieOpenMicStop: 'Mute open mic',
    walkieSpeakerOn: 'Speaker on',
    walkieSpeakerMuted: 'Speaker muted',
    walkieSpeakingNow: (name, km) => `${name} speaking · ${km} km away`,
    walkieConnecting: 'Connecting to 5 km channel…',
    walkieReconnecting: 'Reconnecting…',
    walkieOffState: 'Turn on the channel to listen and talk with nearby riders.',
    walkieMicDenied: 'Allow microphone permission to talk on the channel.',
    walkieNearbyListTitle: 'On channel within 5 km',
    walkieYouSpeaking: 'You are talking to everyone nearby',
    walkieMutePeer: 'Mute',
    walkieUnmutePeer: 'Unmute',
    walkieMutedTag: 'Muted',

    routeLoading: 'Finding road route…',
    routeSummary: (km: string, min: number) => `${km} km by road · About ${min} min`,
    routeUnavailable: 'Showing direct line. Open Directions for turn-by-turn navigation.',
    routeYouToRider: 'Your location → Rider',
    respondingHeading: 'You’re responding',
    arrivedHeading: 'Arrival confirmed',
    openInMaps: 'Open in Google Maps',
    rescueRequestHeading: 'Nearby rescue request',
    rescueTargetLabel: 'Rider needing help',
    closestPathBadge: 'Closest path',
    savedKmLabel: (km: string) => `${km} km shorter`,
    nextTurnLabel: 'Next turn',
    turnByTurnTitle: (count: number) => `Turn-by-turn (${count} steps)`,
    hideStepsLabel: 'Hide steps',
    recenterRouteLabel: 'Fit route',
    routeArriveLabel: 'Arrive at rider location',
    etaArrivalTimeLabel: (time: string) => `Arrive ~${time}`,
    etaMinutesShort: (min: number) => `${min} min`,
    etaLiveLabel: 'Live ETA',
    etaCalculating: 'Calculating…',
    checkpointsTitle: (count: number) => `Landmarks along route (${count})`,
    checkpointFromYou: (km: string) => `~${km} km from you`,
    checkpointLoading: 'Finding route landmarks…',
    checkpointTypes: {
      stage: 'Boda stage',
      gas_station: 'Fuel station',
      school: 'School',
      hospital: 'Hospital',
      supermarket: 'Supermarket',
      bus_station: 'Bus stage',
      bank: 'Bank',
      church: 'Church',
      mosque: 'Mosque',
      pharmacy: 'Pharmacy',
      landmark: 'Landmark',
    },
  },
  sw: {
    sendEmergencyAlert: 'Omba msaada wa dharura',
    tapSosHint: 'Gusa SOS kuwajulisha watu walio ndani ya kilomita 5.',
    sendingSos: 'Tunatuma arifa ya dharura…',
    sosIsActive: 'Arifa ya dharura imetumwa',
    sosActiveSubtext: 'Tunasubiri mtu ajibu.',
    sosAddDetails: 'Ongeza maelezo',
    sosNotSent: 'Arifa haijatumwa',
    sosUnconfirmed: 'SOS bado haijathibitishwa',
    responseSending: "Tunatuma jibu lako…",
    responseFailed: "Jibu halijatumwa",
    responseDismissed: 'Jibu limehifadhiwa. Arifa hii imefichwa.',
    hideAlertMap: "Ficha ramani",
    showAlertMap: "Onyesha ramani",
    setupLocationTitle: "Eneo lako wakati wa dharura",
    setupLocationHint: "Ruhusu programu kupata eneo lako ili wasaidizi wajue pa kukupata ukituma SOS.",
    setupLocationReady: "Eneo lako limepatikana.",
    setupLocationChecking: "Tunatafuta eneo lako…",
    setupLocationEnable: "Ruhusu matumizi ya eneo lako",
    setupLocationLater: "Eneo halijapatikana. Unaweza kuendelea na kuweka alama kwenye ramani ukihitaji kutuma SOS.",
    settingsPreferences: "Mipangilio ya programu",
    settingsHelpNearby: "Saidia watu walio karibu",
    settingsMyDetails: "Taarifa zangu",
    setupLaterTitle: "Kamilisha mipangilio baadaye",
    setupLaterDetails: "Ongeza kituo chako na mtu unayemwamini",
    setupLaterInstall: "Sakinisha Boda Care",
    setupLaterNotifications: "Washa arifa za dharura",
    sosPinSelected: "Eneo ulilochagua",
    sosSharedPin: "Eneo la dharura limeshirikiwa",
    sosPinBadge: "ALAMA",
    responseSaved: { coming: 'Mhusika amejulishwa kuwa unakuja', withdraw: 'Umeondoa jibu lako', arrive: 'Imethibitishwa kuwa umefika' },
    sosLocationRequired: 'Hatukuweza kupata eneo lako',
    sosLocationRequiredHint: 'Arifa yako haijatumwa. Chagua mahali ulipo au piga 112.',
    sosUseStage: (stage) => `Tuma SOS ukitumia ${stage}`,
    sosDropPin: 'Weka alama kwenye ramani',
    sosPinHint: 'Gusa mahali ulipo kwenye ramani au bandika nambari za eneo lako kutoka Google Maps.',
    sosOpenMaps: 'Fungua Google Maps',
    sosPinCoordinates: 'Nambari za eneo',
    sosUsePin: 'Tuma SOS kwa eneo hili',
    sosEstimatedArrival: (minutes) => `Takriban dakika ${minutes} kwa barabara`,
    sosEtaLoading: 'Tunakadiria muda wa safari…',
    sosEtaUnavailable: 'Muda wa safari haupatikani',
    sosUnconfirmedSubtext: 'Bado hatujathibitisha kuwa arifa yako imetumwa. Piga 112 ikiwa unahitaji msaada sasa.',
    sosNotSentSubtext: 'Imeshindwa kuunganisha sasa hivi. Piga 112 mara moja au jaribu tena.',
    locationSharingActive: 'Eneo lako linashirikiwa',
    liveBadge: 'MOJA KWA MOJA',
    peopleComing: (count: number) => {
      if (count === 1) return 'Mtu mmoja amesema anakuja kukusaidia';
      if (count === 2) return 'Watu wawili wamesema wanakuja kukusaidia';
      return `Watu ${count} wamesema wanakuja kukusaidia`;
    },
    helpHasArrived: 'Msaada umefika',
    helpHasArrivedSubtext: 'Eneo lako litaendelea kushirikiwa hadi utakapomaliza ombi la dharura.',
    emergencyEnded: 'Ombi la dharura limefungwa',
    locationSharingStopped: 'Eneo lako halishirikiwi tena',
    cancelSos: 'Ghairi SOS',
    call112: 'Piga 112',
    endEmergency: 'Maliza ombi la dharura',
    home: 'Mwanzo',
    tryAgain: 'Jaribu tena',
    confirmHelpArrived: 'Thibitisha msaada umefika',
    trustedContactSent: 'Mtu wako wa karibu amejulishwa kwa SMS.',
    trustedContactFailed: 'Ujumbe wa SMS kwa mtu wa karibu haukutumwa.',

    setupTitle: 'Boda Care Africa',
    setupSubtitle: 'Ingia mara moja kuanzisha arifa ya SOS ya mguso mmoja popote Kenya.',
    signInWithGoogle: 'Endelea na Google',
    signInWithPhone: 'Endelea na Nambari ya Simu',
    authOrDivider: 'au',
    phoneAuthTitle: 'Ingia kwa msimbo wa SMS',
    phoneAuthSendCode: 'Tuma msimbo wa SMS',
    phoneAuthSending: 'Inatuma msimbo…',
    phoneAuthCodeLabel: 'Msimbo wa tarakimu 6',
    phoneAuthVerify: 'Thibitisha na uingie',
    phoneAuthVerifying: 'Inathibitisha…',
    phoneAuthChangeNumber: 'Badilisha nambari',
    phoneAuthInvalidPhone: 'Weka nambari sahihi ya simu ya Kenya (mf. +254 712 345 678).',
    phoneAuthInvalidCode: 'Msimbo si sahihi. Kagua SMS na ujaribu tena.',
    phoneAuthDisabled: 'Kuingia kwa simu bado hakujawashwa. Tumia Google kwa sasa.',
    authErrorFallback: 'Kuingia kumeshindwa. Kagua mtandao wako na ujaribu tena.',

    settingsTitle: 'Mipangilio',
    backToSos: 'Rudi kwenye SOS',
    languageLabel: 'Lugha',
    themeLabel: 'Muonekano',
    lightMode: 'Mwanga',
    darkMode: 'Giza',
    responderSectionTitle: 'Msaada wa jamii',
    availableToHelp: 'Tayari kusaidia walio karibu',
    availableToHelpHint: 'Pokea arifa ndani ya kilomita 5 programu ikiwa wazi',
    viewNearbyAlerts: 'Arifa za SOS za karibu',
    profileSectionTitle: 'Taarifa za dereva',
    fullNameLabel: 'Jina kamili',
    phoneLabel: 'Nambari ya simu',
    stageLabel: 'Kituo cha boda (si lazima)',
    bikePlateLabel: 'Nambari ya pikipiki (plate)',
    bikePlatePlaceholder: 'mf. KMCA 123A',
    bikePlateError: 'Weka nambari sahihi ya pikipiki (mf. KMCA 123A).',
    bikeColorLabel: 'Rangi ya pikipiki',
    bikeColorSelectOption: 'Chagua rangi ya pikipiki',
    bikeColorCustomOption: 'Rangi nyingine',
    bikeColorCustomPlaceholder: 'Andika rangi ya pikipiki',
    bikeColorRequiredError: 'Chagua au andika rangi ya pikipiki yako.',
    bikeModelLabel: 'Aina ya pikipiki (si lazima)',
    bikeModelPlaceholder: 'mf. Boxer BM 150, TVS HLX',
    bikeColors: {
      Black: 'Nyeusi',
      Red: 'Nyekundu',
      Blue: 'Bluu',
      White: 'Nyeupe',
      Silver: 'Fedha',
      Green: 'Kijani',
      Yellow: 'Njano',
      Orange: 'Machungwa',
      Maroon: 'Zambarau iliyokoza',
      Grey: 'Kijivu',
    },
    riderBikeLabel: 'Pikipiki ya dereva',
    helperBikeLabel: 'Pikipiki ya msaidizi',
    setupSafetyNotice: 'Kwa kuendelea, eneo lako la GPS, taarifa za pikipiki, na nambari ya simu zinashirikiwa na waokoaji walio karibu wakati wa dharura pekee. Kwa hatari kubwa ya maisha, piga 112.',
    trustedContactLabel: 'Simu ya mtu wa kuaminika (si lazima)',
    trustedContactPlaceholder: '+254 712 345 678',
    saveProfile: 'Hifadhi taarifa',
    profileSaved: 'Taarifa zimehifadhiwa.',
    profileSaveError: 'Imeshindwa kuhifadhi taarifa. Jaribu tena.',
    signOut: 'Ondoka',
    deleteAccountButton: 'Futa akaunti',
    deleteAccountConfirmTitle: 'Futa akaunti yako?',
    deleteAccountConfirmHint: 'Hii itafuta wasifu wako na usajili wa pikipiki kwenye Boda Care.',
    deleteAccountCancel: 'Baki na akaunti',
    deleteAccountConfirm: 'Futa kabisa',
    deleteAccountDeleting: 'Inafuta…',
    deleteAccountError: 'Imeshindwa kufuta akaunti sasa. Ingia tena kisha ujaribu.',

    nearbyAlertsTitle: 'Arifa za SOS za karibu',
    noActiveAlerts: 'Kwa sasa hakuna arifa za dharura karibu nawe.',
    awayLabel: (km: string) => `Kilomita ${km} kutoka hapa`,
    imComing: 'Nakuja',
    withdraw: 'Ondoa',
    cantHelp: 'Siwezi kusaidia',
    confirmArrival: 'Msaada umefika',
    getDirections: 'Maelekezo ya njia',
    alertCancelledNotice: 'Arifa hii imefungwa.',
    locationUnavailableError: 'Tunatumia eneo lako la mwisho lililohifadhiwa kwa sababu GPS haipatikani.',

    viewEmergencyHistory: 'Historia ya dharura',
    historyTitle: 'Historia ya dharura',
    backToSettings: 'Rudi kwenye mipangilio',
    historyLoading: 'Inapakia historia…',
    historyLoadError: 'Imeshindwa kupakia historia ya dharura. Jaribu tena.',
    historyEmptyTitle: 'Hakuna historia ya SOS',
    historyEmptySubtext: 'Arifa za SOS utakazotuma zitaonekana hapa pamoja na muda na hali yake.',
    statusActive: 'Inaendelea',
    statusArrived: 'Msaada umefika',
    statusResolved: 'Imefungwa salama',
    statusCancelled: 'Imeghairiwa',
    respondersJoinedLabel: (count: number) =>
      count === 1 ? 'Msaidizi 1 alikubali' : `Wasaidizi ${count} walikubali`,
    trustedSmsSentLabel: 'Mtu wa karibu alijulishwa',
    closedAtLabel: 'Ilifungwa',

    sosReasonPrompt: 'Nini kimetokea? (si lazima)',
    reasons: {
      accident: 'Ajali',
      security: 'Usalama',
      medical: 'Matibabu',
      breakdown: 'Kuharibika',
    },

    yourLocationLabel: 'Eneo lako',
    mapUnavailableTitle: 'Ramani haipatikani',
    mapUnavailableSubtext: 'Tumia viungo vya Maelekezo ya njia hapa chini kufungua kwenye Google Maps.',
    viewOnMap: 'Onyesha kwenye ramani',
    radius5kmLabel: 'Eneo la kilomita 5',

    callStageChairman: 'Piga simu mwenyekiti wa kituo',
    stageChairmanSectionTitle: 'Mwenyekiti wa kituo cha karibu',
    noChairmanRegistered: 'Hakuna mwenyekiti wa kituo aliyesajiliwa karibu bado.',
    registerAsChairman: 'Jisajili kama mwenyekiti wa kituo',
    registerAsChairmanHint: 'Inawawezesha madereva wa karibu kukupigia wakati wa dharura',

    nearbyBannerLabel: (count: number) =>
      count === 1
        ? 'Arifa 1 ya SOS ndani ya km 5'
        : `Arifa ${count} za SOS ndani ya km 5`,
    nearbyBannerTapHint: 'Tazama',
    notifTitle: 'Arifa ya SOS karibu',
    notifBody: 'Dereva ndani ya km 5 anahitaji msaada. Fungua Boda Care kuona umbali na njia.',
    alertNotificationsLabel: 'Arifa za kivinjari',
    alertNotificationsHint: 'Pata arifa dereva ndani ya km 5 anapoomba SOS',
    enableNotifications: 'Washa',
    notificationsEnabled: 'Imewashwa',
    notificationsBlocked: 'Imezuiwa kwenye kivinjari',
    notificationsUnsupported: 'Haitumiki kwenye kifaa hiki',

    notifyTrustedTitle: 'Mjulishe mtu wa karibu',
    sendTrustedSms: 'Tuma SMS',
    sendTrustedWhatsApp: 'WhatsApp',
    trustedSosMessage: ({ name, stage, bike, reason, pinUrl }) =>
      `ARIFA YA DHARURA (SOS) kutoka kwa ${name}${bike ? ` [${bike}]` : ''}${stage ? ` (${stage})` : ''}${
        reason ? ` - ${reason}` : ''
      }. Nahitaji msaada wa haraka. Eneo langu: ${pinUrl}`,

    stageNoneOption: 'Chagua kituo cha mji (si lazima)',
    stageCustomOption: 'Nyingine (andika kituo chako)',
    stageCustomPlaceholder: 'Andika jina la kituo na mji wako',

    helpersComingTitle: 'Wasaidizi walioko njiani',
    callHelper: 'Piga simu',
    callRider: 'Piga simu dereva',
    riderLabel: 'Dereva',

    quickSetupTitle: 'Kamilisha taarifa za dereva',
    quickSetupSubtitle: 'Andika jina na nambari yako ya simu ili wasaidizi waweze kukupata.',
    quickSetupPhoneError:
      'Weka nambari sahihi ya simu (mfano +254 712 345 678).',
    quickSetupContinue: 'Hifadhi na ufungue SOS',


    installAppTitle: 'Weka Boda Care kwenye Skrini ya Mwanzo',
    installAppHint: 'Fungua SOS ya mguso mmoja haraka kutoka skrini ya simu yako',
    installAppButton: 'Sakinisha programu',
    installOnIosButton: 'Jinsi ya kuweka kwenye iPhone',
    installIosTitle: 'Weka kwenye Skrini ya iPhone',
    installIosStep1: '1. Gusa kitufe cha Share kwenye Safari.',
    installIosStep2: '2. Shuka chini na uguse Add to Home Screen.',
    closeLabel: 'Funga',
    offlineIndicator: 'Hakuna mtandao — piga 112 arifa ikishindwa',

    helpersComingShort: (count: number) =>
      count === 0
        ? 'Hakuna msaidizi njiani bado'
        : count === 1
        ? 'Msaidizi 1 yuko njiani'
        : `Wasaidizi ${count} wako njiani`,
    alertExpiredNotice: 'Arifa imefungwa kiotomatiki baada ya saa 2.',
    startedAgoLabel: (age: string) => `Ilitumwa ${age}`,

    chairmanApplyTitle: 'Omba kuwa Mwenyekiti wa Kituo',
    chairmanApplyHint: 'Weka nambari yako ya simu na upate kura 20 kutoka kwa madereva wa kituo chako ili uwe Mwenyekiti.',
    chairmanApplyButton: 'Omba Uwenyekiti wa Kituo',
    chairmanApplyPhoneLabel: 'Simu ya mawasiliano ya mwenyekiti',
    chairmanApplyStageRequired: 'Weka na uhifadhi kituo chako cha boda hapo juu kabla ya kuomba au kupiga kura.',
    chairmanApplyPhoneError: 'Weka nambari sahihi ya simu kwanza.',
    chairmanAppPendingTitle: 'Maombi yako yako hewani',
    chairmanAppProgress: (count: number, required: number) => `Kura ${count} / ${required}`,
    chairmanAppReadyTitle: 'Umefikia kura 20!',
    chairmanAppClaimButton: 'Washa nafasi ya Mwenyekiti',
    chairmanAppWithdrawButton: 'Ondoa maombi',
    chairmanCandidatesTitle: 'Wagombea wa kituo chako',
    chairmanNominateButton: 'Pendekeza',
    chairmanNominatedButton: 'Umependekeza',
    chairmanNoCandidates: 'Hakuna wagombea wa uwenyekiti kwenye kituo chako bado.',
    chairmanSelfBadge: 'Maombi yako',
    chairmanNeedStageHint: 'Chagua na uhifadhi kituo chako cha boda hapo juu ili kuomba au kupendekeza mwenyekiti.',
    chairmanApprovedBadge: 'Mwenyekiti Aliyethibitishwa',
    chairmanActionError: 'Imeshindwa kusasisha pendekezo la mwenyekiti. Jaribu tena.',
    chairmanClaimedNotice: 'Hongera! Sasa wewe ni Mwenyekiti wa Kituo aliyethibitishwa.',

    chairmanMetricsTitle: 'Takwimu za kituo',
    openChairmanMetrics: 'Takwimu za majaribio ya kituo',
    metricsTotalAlerts: 'Jumla ya arifa',
    metricsActiveNow: 'Zinazoendelea sasa',
    metricsResolvedRate: 'Zilizofungwa salama',
    metricsZeroHelperRate: 'Arifa bila msaidizi',
    metricsEligibleNearby: 'Wasaidizi hai ndani ya km 5',
    metricsRecentStageAlerts: 'Arifa za karibuni za kituo',
    metricsNoAlertsYet: 'Hakuna arifa zilizorekodiwa kwa kituo hiki bado.',
    metricsAllStagesLabel: 'Vituo vyote',

    voiceNoteTitle: 'Maelezo ya sauti (si lazima)',
    recordVoiceNote: 'Rekodi sauti',
    stopRecording: 'Simamisha na ambatisha',
    recordingVoice: (sec: number) =>
      `Inarekodi… 0:${String(sec).padStart(2, '0')} / 0:15`,
    voiceNoteAttached: (sec: number) =>
      `Ujumbe wa sauti umeambatishwa · 0:${String(sec).padStart(2, '0')}`,
    voiceNoteAttachedShort: 'Ujumbe wa sauti upo',
    playVoiceNote: 'Sikiliza ujumbe wa sauti',
    pauseVoiceNote: 'Simamisha sauti',
    removeVoiceNote: 'Ondoa',
    voiceRecordingError:
      'Maikrofoni haipatikani. Wasaidizi bado watapata eneo lako la SOS.',
    voiceRecordingTooLarge:
      'Rekodi ilikuwa kubwa sana kuambatishwa. Chagua sababu hapo juu au piga 112.',

    walkieTitle: 'Redio ya mazungumzo',
    walkieSubtitle: 'Mazungumzo ya wazi na wote walioiwasha ndani ya km 5.',
    walkieButtonLabel: 'Redio · km 5',
    walkieToggleLabel: 'Chaneli ya redio',
    walkieToggleHint: 'Sikia na zungumza na madereva walio ndani ya km 5',
    walkiePeersCount: (count: number) =>
      count === 1
        ? 'Dereva 1 yuko hewani ndani ya km 5'
        : `Madereva ${count} wako hewani ndani ya km 5`,
    walkieNoPeersNearby: 'Hakuna madereva wengine hewani ndani ya km 5 bado.',
    walkieHoldToTalk: 'Shikilia kuzungumza',
    walkieTransmitting: 'Unazungumza moja kwa moja…',
    walkieOpenMicStart: 'Washa maikrofoni (bila kushikilia)',
    walkieOpenMicStop: 'Zima maikrofoni',
    walkieSpeakerOn: 'Spika iko wazi',
    walkieSpeakerMuted: 'Spika imenyamazishwa',
    walkieSpeakingNow: (name, km) => `${name} anazungumza · km ${km} kutoka hapa`,
    walkieConnecting: 'Inaunganisha kwenye chaneli ya km 5…',
    walkieReconnecting: 'Inaunganisha tena…',
    walkieOffState: 'Washa chaneli ili kusikia na kuzungumza na madereva wa karibu.',
    walkieMicDenied: 'Ruhusu maikrofoni ili uweze kuzungumza kwenye chaneli.',
    walkieNearbyListTitle: 'Walio hewani ndani ya km 5',
    walkieYouSpeaking: 'Unazungumza na wote walio karibu',
    walkieMutePeer: 'Nyamazisha',
    walkieUnmutePeer: 'Washa sauti',
    walkieMutedTag: 'Amenyamazishwa',

    routeLoading: 'Inatafuta njia ya barabara…',
    routeSummary: (km: string, min: number) => `Kilomita ${km} kwa barabara · Takriban dakika ${min}`,
    routeUnavailable: 'Mstari wa moja kwa moja unaonyeshwa. Fungua Maelekezo kwa mwongozo wa njia.',
    routeYouToRider: 'Eneo lako → Dereva',
    respondingHeading: 'Unakwenda kusaidia',
    arrivedHeading: 'Imethibitishwa kuwa umefika',
    openInMaps: 'Fungua Google Maps',
    rescueRequestHeading: 'Ombi la uokoaji karibu',
    rescueTargetLabel: 'Dereva anayehitaji msaada',
    closestPathBadge: 'Njia fupi zaidi',
    savedKmLabel: (km: string) => `fupi kwa km ${km}`,
    nextTurnLabel: 'Mgeuko unaofuata',
    turnByTurnTitle: (count: number) => `Hatua za njia (${count})`,
    hideStepsLabel: 'Ficha hatua',
    recenterRouteLabel: 'Onyesha njia yote',
    routeArriveLabel: 'Fika alipo dereva',
    etaArrivalTimeLabel: (time: string) => `Kufika ~${time}`,
    etaMinutesShort: (min: number) => `dak ${min}`,
    etaLiveLabel: 'Muda halisi',
    etaCalculating: 'Inakokotoa…',
    checkpointsTitle: (count: number) => `Alama za njia (${count})`,
    checkpointFromYou: (km: string) => `Takriban km ${km} kutoka hapa`,
    checkpointLoading: 'Inatafuta alama za njia…',
    checkpointTypes: {
      stage: 'Kituo cha boda',
      gas_station: 'Kituo cha mafuta',
      school: 'Shule',
      hospital: 'Hospitali',
      supermarket: 'Duka kubwa',
      bus_station: 'Kituo cha basi',
      bank: 'Benki',
      church: 'Kanisa',
      mosque: 'Msikiti',
      pharmacy: 'Duka la dawa',
      landmark: 'Alama ya njia',
    },
  },
};
