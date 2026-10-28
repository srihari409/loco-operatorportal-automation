const brandName = 'Auto.Brand.20261012.230024';
const timezone = 'UTC+00:00 - Coordinated Universal Time';

export const campaignTestData = {
  approved: {
    brandName,
    streamer: {
      username: 'Big.Scythe943',
    },
    rewards: {
      general: {
        name: 'Auto.Reward.20261018.151318',
        type: 'Free Spins',
        value: '10 Free Spins',
      },
      linkAccount: {
        name: 'Auto.Reward.LinkAccount.001',
        type: 'Free Spins',
        value: '10 Free Spins',
        bonusCode: 'LOCO_NEW_ACCOUNT',
        expectedUsage: '0/100',
      },
    },
  },

  prerequisites: {
    linkAccountRestrictionEnabled: true,
    mappingConfiguredManually: true,
  },

  scenarios: {
    draftNames: {
      portalE2e: 'Auto.Campaign.E2E.Inspection',
      watch: 'Auto.Campaign.Watch.Inspection',
      follow: 'Auto.Campaign.Follow.Inspection',
      chats: 'Auto.Campaign.Chats.Inspection',
      stickers: 'Auto.Campaign.Stickers.Inspection',
    },
    generatedNamePrefixes: {
      mechanics: 'Auto.Campaign.Mechanics',
      configuration: 'Auto.Campaign.Config',
      preview: 'Auto.Campaign.Preview',
      publication: 'Auto.Campaign.LinkAccount',
    },
    watchMinutes: 5,
    quantity: 5,
    targeting: {
      country: 'Turkey',
      age: '18+',
      timezone,
      language: 'English',
    },
    schedule: {
      previewLeadMinutes: 65,
      publicationLeadHours: 24,
      durationDays: 7,
    },
  },

  persistedLinkAccount: {
    brand: brandName,
    campaignName: 'Auto.Campaign.LinkAccount.20261019.015244',
    type: 'Loco Rewards',
    questType: 'Link Account',
    rewardName: 'Auto.Reward.LinkAccount.001',
    rewardValue: '10 Free Spins',
    country: 'Turkey',
    age: '18+',
    timezone,
    startTime: `20/10/2026, 01:53:00 (${timezone})`,
    endTime: `27/10/2026, 01:53:00 (${timezone})`,
    language: 'English',
    taskCount: '1 task',
  },
} as const;

// Non-secret allowlist for intentional business-smoke mutations only.
export const businessSmokeData = {
  origin: 'https://operator-dev.loco.com',
  apiOrigin: 'https://operator-dev.getloconow.com',
  operatorId: '100414',
  organizationId: 'SSRJ2Q7SEBC2',
  brandName: campaignTestData.approved.brandName,
  rewardLifecycle: { prefix: 'Auto.Reward.Lifecycle', originalValue: '10 Free Spins', updatedValue: '15 Free Spins', supply: 100 },
  streamerRequests: {
    brandLevel: { username: 'Supreme.Gunner703', uid: 'I7HUOA164L', profileLink: 'loco.com/streamers/Supreme.Gunner703', notification: 'Request has been sent to the streamer' },
    operatorLevel: { username: 'Brazen.Hellcat409', uid: '5X5MWG811F', profileLink: 'loco.com/streamers/Brazen.Hellcat409', notification: 'Whitelist request sent — pending streamer approval' },
  },
} as const;

// Independent Brand lifecycle: never use the retained shared/inspection Brands.
export const brandLifecycleData = {
  prefix: 'Auto.Brand.Lifecycle',
  assetOrigin: 'https://dev-static.loco.com',
  description: 'Automation brand created by Playwright sanity suite in dev environment.',
  updatedDescription: 'Automation-owned Brand lifecycle: description and HEX updated by its creating test.',
  redirectionUrl: 'https://dev.locoslot.com/',
  rewardsTermsUrl: 'https://dev.locoslot.com/',
  themeColor: 'FF6A00',
  updatedThemeColor: '1E90FF',
  country: 'Turkey',
  minimumAge: '18+',
  languages: ['English'],
} as const;
