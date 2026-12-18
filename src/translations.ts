export type Language = 'en' | 'sw';
export type SosReason = 'accident' | 'security' | 'medical' | 'breakdown';

export interface Translations {
  // Core 5-screen SOS flow
  sendEmergencyAlert: string;
  tapSosHint: string;
  sendingSos: string;
  sosIsActive: string;
  sosActiveSubtext: string;
  sosNotSent: string;
  sosNotSentSubtext: string;
  locationSharingActive: string;
  liveBadge: string;
  helpIsOnTheWay: string;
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
  noNearbyRespondersNote: string;

  // Setup / Auth
  setupTitle: string;
  setupSubtitle: string;
  signInWithGoogle: string;
  quickDemoLogin: string;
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
  trustedContactLabel: string;
  trustedContactPlaceholder: string;
  saveProfile: string;
  profileSaved: string;
  profileSaveError: string;
  signOut: string;

  // Incoming Responder Alerts
  nearbyAlertsTitle: string;
  noActiveAlerts: string;
  noActiveAlertsSubtext: string;
  awayLabel: (km: string) => string;
  imComing: string;
  withdraw: string;
  cantHelp: string;
  confirmArrival: string;
  getDirections: string;
  yourActiveAlertNote: string;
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
    reason?: string;
    pinUrl: string;
  }) => string;

  // Ruiru Stage Presets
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
  eligibleHelpersNearby: (count: number) => string;
  gpsStageFallbackNotice: (stage: string) => string;
  updateStagePinPrompt: string;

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

  // Local Practice Drill Mode
  practiceDrillTitle: string;
  practiceDrillHint: string;
  startPracticeDrill: string;
  practiceDrillBanner: string;
  exitPracticeDrill: string;
  simulateHelperComing: string;
  simulateHelperArrived: string;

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
  sosWithVoice: string;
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
  walkieBannerOn: (count: number) => string;
}

export const translations: Record<Language, Translations> = {
  en: {
    sendEmergencyAlert: 'Send emergency alert',
    tapSosHint: 'Tap SOS to alert people within 5 km.',
    sendingSos: 'Sending SOS…',
    sosIsActive: 'SOS is active',
    sosActiveSubtext: 'Nearby helpers are being notified. Stay where you are if safe.',
    sosNotSent: 'SOS not sent',
    sosNotSentSubtext: 'Unable to connect right now. Call 112 immediately or try again.',
    locationSharingActive: 'Location sharing active',
    liveBadge: 'LIVE',
    helpIsOnTheWay: 'Help is on the way',
    peopleComing: (count: number) =>
      count === 1
        ? '1 person is coming to help.'
        : `${count} people are coming to help.`,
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
    noNearbyRespondersNote: 'No nearby responders have accepted yet. You can call 112 anytime.',

    setupTitle: 'Boda Care Africa',
    setupSubtitle: 'Sign in once to set up one-tap SOS alerts in Ruiru.',
    signInWithGoogle: 'Continue with Google',
    quickDemoLogin: 'Quick demo sign in',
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
    trustedContactLabel: 'Trusted contact phone (optional)',
    trustedContactPlaceholder: '+254 700 000 000',
    saveProfile: 'Save details',
    profileSaved: 'Details saved.',
    profileSaveError: 'Could not save details. Please try again.',
    signOut: 'Sign out',

    nearbyAlertsTitle: 'Nearby SOS alerts',
    noActiveAlerts: 'No active alerts nearby',
    noActiveAlertsSubtext: 'You will see active emergencies within 5 km here.',
    awayLabel: (km: string) => `${km} km away`,
    imComing: 'I’m coming',
    withdraw: 'Withdraw',
    cantHelp: 'Can’t help',
    confirmArrival: 'Help has arrived',
    getDirections: 'Directions',
    yourActiveAlertNote: 'Your active SOS alert',
    alertCancelledNotice: 'This alert was closed.',
    locationUnavailableError: 'Using last known Ruiru location because GPS is unavailable.',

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
    trustedSosMessage: ({ name, stage, reason, pinUrl }) =>
      `SOS ALERT from ${name}${stage ? ` (${stage})` : ''}${
        reason ? ` - ${reason}` : ''
      }. I need urgent help. Location: ${pinUrl}`,

    stageNoneOption: 'Select a Ruiru stage (optional)',
    stageCustomOption: 'Other (enter custom stage)',
    stageCustomPlaceholder: 'Enter your boda stage name',

    helpersComingTitle: 'Helpers on the way',
    callHelper: 'Call',
    callRider: 'Call rider',
    riderLabel: 'Rider',

    quickSetupTitle: 'Set up your rider profile',
    quickSetupSubtitle:
      'Enter your phone number and stage once so helpers and your stage chairman can reach you.',
    quickSetupPhoneError:
      'Enter a valid phone number (for example, +254 712 345 678).',
    quickSetupContinue: 'Save and open SOS',

    eligibleHelpersNearby: (count: number) =>
      count === 1
        ? '1 eligible helper active within 5 km'
        : `${count} eligible helpers active within 5 km`,
    gpsStageFallbackNotice: (stage: string) =>
      `GPS unavailable — using ${stage} location.`,
    updateStagePinPrompt: 'GPS unavailable — select nearest stage',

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

    practiceDrillTitle: 'Training & field drills',
    practiceDrillHint: 'Practice the 5-step SOS flow locally without alerting anyone',
    startPracticeDrill: 'Start practice drill',
    practiceDrillBanner: 'Practice drill — no real alert sent',
    exitPracticeDrill: 'Exit drill',
    simulateHelperComing: 'Simulate helper coming',
    simulateHelperArrived: 'Simulate help arrived',

    chairmanMetricsTitle: 'Stage pilot metrics',
    openChairmanMetrics: 'Stage pilot metrics',
    metricsTotalAlerts: 'Total alerts',
    metricsActiveNow: 'Active now',
    metricsResolvedRate: 'Ended safely',
    metricsZeroHelperRate: 'Zero-helper alerts',
    metricsEligibleNearby: 'Eligible helpers within 5 km',
    metricsRecentStageAlerts: 'Recent stage alerts',
    metricsNoAlertsYet: 'No alerts recorded for this stage yet.',
    metricsAllStagesLabel: 'All Ruiru stages',

    sosWithVoice: 'Send SOS + voice note',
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
    walkieSpeakingNow: (name: string, km: string) =>
      `${name} speaking · ${km} km away`,
    walkieConnecting: 'Connecting to 5 km channel…',
    walkieReconnecting: 'Reconnecting…',
    walkieOffState: 'Turn on the channel to listen and talk with nearby riders.',
    walkieMicDenied: 'Allow microphone permission to talk on the channel.',
    walkieNearbyListTitle: 'On channel within 5 km',
    walkieYouSpeaking: 'You are talking to everyone nearby',
    walkieBannerOn: (count: number) =>
      count === 1
        ? 'Walkie-talkie ON · 1 rider nearby'
        : `Walkie-talkie ON · ${count} riders nearby`,
  },
  sw: {
    sendEmergencyAlert: 'Omba msaada wa dharura',
    tapSosHint: 'Gusa SOS kuwajulisha watu walio ndani ya kilomita 5.',
    sendingSos: 'Tunatuma arifa ya dharura…',
    sosIsActive: 'Arifa ya dharura imetumwa',
    sosActiveSubtext: 'Wasaidizi wa karibu wanajulishwa. Kaa ulipo ikiwa ni salama.',
    sosNotSent: 'Arifa haijatumwa',
    sosNotSentSubtext: 'Imeshindwa kuunganisha sasa hivi. Piga 112 mara moja au jaribu tena.',
    locationSharingActive: 'Eneo lako linashirikiwa',
    liveBadge: 'MOJA KWA MOJA',
    helpIsOnTheWay: 'Msaada uko njiani',
    peopleComing: (count: number) => {
      if (count === 1) return 'Mtu mmoja anakuja kukusaidia.';
      if (count === 2) return 'Watu wawili wanakuja kukusaidia.';
      return `Watu ${count} wanakuja kukusaidia.`;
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
    noNearbyRespondersNote: 'Hakuna msaidizi aliyekubali bado. Unaweza kupiga 112 muda wowote.',

    setupTitle: 'Boda Care Africa',
    setupSubtitle: 'Ingia mara moja kuanzisha arifa ya SOS ya mguso mmoja Ruiru.',
    signInWithGoogle: 'Endelea na Google',
    quickDemoLogin: 'Ingia haraka kwa majaribio',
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
    trustedContactLabel: 'Simu ya mtu wa kuaminika (si lazima)',
    trustedContactPlaceholder: '+254 700 000 000',
    saveProfile: 'Hifadhi taarifa',
    profileSaved: 'Taarifa zimehifadhiwa.',
    profileSaveError: 'Imeshindwa kuhifadhi taarifa. Jaribu tena.',
    signOut: 'Ondoka',

    nearbyAlertsTitle: 'Arifa za SOS za karibu',
    noActiveAlerts: 'Hakuna arifa za dharura karibu',
    noActiveAlertsSubtext: 'Utaona maombi ya dharura ndani ya kilomita 5 hapa.',
    awayLabel: (km: string) => `Kilomita ${km} kutoka hapa`,
    imComing: 'Nakuja',
    withdraw: 'Ondoa',
    cantHelp: 'Siwezi kusaidia',
    confirmArrival: 'Msaada umefika',
    getDirections: 'Maelekezo ya njia',
    yourActiveAlertNote: 'Arifa yako ya SOS inayoendelea',
    alertCancelledNotice: 'Arifa hii imefungwa.',
    locationUnavailableError: 'Tunatumia eneo la mwisho la Ruiru kwa sababu GPS haipatikani.',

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
    trustedSosMessage: ({ name, stage, reason, pinUrl }) =>
      `ARIFA YA DHARURA (SOS) kutoka kwa ${name}${stage ? ` (${stage})` : ''}${
        reason ? ` - ${reason}` : ''
      }. Nahitaji msaada wa haraka. Eneo langu: ${pinUrl}`,

    stageNoneOption: 'Chagua kituo cha Ruiru (si lazima)',
    stageCustomOption: 'Nyingine (andika jina la kituo)',
    stageCustomPlaceholder: 'Andika jina la kituo chako',

    helpersComingTitle: 'Wasaidizi walioko njiani',
    callHelper: 'Piga simu',
    callRider: 'Piga simu dereva',
    riderLabel: 'Dereva',

    quickSetupTitle: 'Kamilisha taarifa za dereva',
    quickSetupSubtitle:
      'Weka nambari yako ya simu na kituo mara moja ili wasaidizi na mwenyekiti wa kituo waweze kukufikia.',
    quickSetupPhoneError:
      'Weka nambari sahihi ya simu (mfano +254 712 345 678).',
    quickSetupContinue: 'Hifadhi na ufungue SOS',

    eligibleHelpersNearby: (count: number) =>
      count === 1
        ? 'Msaidizi 1 anayefaa yuko hai ndani ya km 5'
        : `Wasaidizi ${count} wanaofaa wako hai ndani ya km 5`,
    gpsStageFallbackNotice: (stage: string) =>
      `GPS haipatikani — tunatumia eneo la ${stage}.`,
    updateStagePinPrompt: 'GPS haipatikani — chagua kituo cha karibu',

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

    practiceDrillTitle: 'Mazoezi ya dharura',
    practiceDrillHint: 'Fanya mazoezi ya hatua 5 za SOS hapa bila kutuma arifa ya kweli',
    startPracticeDrill: 'Anza zoezi la SOS',
    practiceDrillBanner: 'Zoezi la mafunzo — hakuna arifa iliyotumwa',
    exitPracticeDrill: 'Ondoka kwenye zoezi',
    simulateHelperComing: 'Igiza msaidizi anakuja',
    simulateHelperArrived: 'Igiza msaada umefika',

    chairmanMetricsTitle: 'Takwimu za kituo',
    openChairmanMetrics: 'Takwimu za majaribio ya kituo',
    metricsTotalAlerts: 'Jumla ya arifa',
    metricsActiveNow: 'Zinazoendelea sasa',
    metricsResolvedRate: 'Zilizofungwa salama',
    metricsZeroHelperRate: 'Arifa bila msaidizi',
    metricsEligibleNearby: 'Wasaidizi hai ndani ya km 5',
    metricsRecentStageAlerts: 'Arifa za karibuni za kituo',
    metricsNoAlertsYet: 'Hakuna arifa zilizorekodiwa kwa kituo hiki bado.',
    metricsAllStagesLabel: 'Vituo vyote vya Ruiru',

    sosWithVoice: 'Tuma SOS + ujumbe wa sauti',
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
    walkieSpeakingNow: (name: string, km: string) =>
      `${name} anazungumza · km ${km} kutoka hapa`,
    walkieConnecting: 'Inaunganisha kwenye chaneli ya km 5…',
    walkieReconnecting: 'Inaunganisha tena…',
    walkieOffState: 'Washa chaneli ili kusikia na kuzungumza na madereva wa karibu.',
    walkieMicDenied: 'Ruhusu maikrofoni ili uweze kuzungumza kwenye chaneli.',
    walkieNearbyListTitle: 'Walio hewani ndani ya km 5',
    walkieYouSpeaking: 'Unazungumza na wote walio karibu',
    walkieBannerOn: (count: number) =>
      count === 1
        ? 'Redio IKO WAZI · dereva 1 karibu'
        : `Redio IKO WAZI · madereva ${count} karibu`,
  },
};
