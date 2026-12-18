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
  },
};
