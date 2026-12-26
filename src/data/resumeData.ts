export interface Role {
  title: string;
  period: string;
  location: string;
  highlights: string[];
  stack?: string;
}

export interface ExperienceEntry {
  company: string;
  url?: string;
  totalDuration?: string;
  roles: Role[];
}

export interface SkillGroup {
  category: string;
  skills: string[];
}

export interface Language {
  name: string;
  level: string;
}

export interface Recommendation {
  name: string;
  title: string;
  linkedin: string;
  date: string;
  relationship: string;
  paragraphs: string[];
}

export const resumeData = {
  title: 'Staff Backend Engineer | Forward Deployed Engineer',

  summary: [
    'Rinat builds trading systems in Go, Rust, Python and TypeScript, with NodeJS, React and Angular on the product side. In 13+ years has integrated payments for exchange operators and led a distributed team of 5-7. Has been tech lead and CTO three times. Besides trading bots built P2E games, MPC multisig wallets, and admin and CRM systems.',
    'Recent products include the private swaps app https://app.silentswap.com, riskoff.ai for sentiment trading on HyperLiquid with agent wallets and bots, the trading terminal https://trade.thepitapp.xyz/, P2E games such as Tonchemy, the Cosmos chain platform https://shell.haqq.network/, XDEFI/CTRL wallets, the MPC wallet https://totalsig.com, https://ankr.com and https://santiment.net.',
    'Solves a problem before users notice it. Takes planning and implementation, and takes the blockers too.',
  ],

  about: [
    'Rinat has built trading systems, wallets and exchanges since 2013. A language model writes code faster. In 12 years the work has been on the product side: finding the problem that matters, choosing what to build, and checking the result against how a person will use it.',
    'Has led developers, getting people who think differently to ship one product. Solves a problem before users notice it, takes planning and implementation, and takes the blockers too.',
  ],

  experience: [
    {
      company: 'Trady',
      url: 'https://trady.xyz',
      roles: [
        {
          title: 'Full Stack Engineer (contract)',
          period: 'Aug 2026 — Nov 2026',
          location: '',
          highlights: [
            'Indexed 65,000 actively trading wallets and calculated PnL for each of them.',
            'Built Solana and EVM trading services for the platform. Implemented take-profit and stop-loss orders and integrated Privy wallet authentication.',
            'Cut trade execution from 1.5 seconds to 0.1–0.2 seconds (100–200 ms).',
            'Developed trading services in Rust and NodeJS, with Go, using gRPC for service communication and WebSockets for real-time updates.',
            'Indexed trades, transfers and launches for 30,000 meme tokens daily. Fixed attribution for delegated Solana swaps so wallet analytics credited the token owner.',
            'Built a Telegram trading bot and tracker for token developers’ trades, transfers and posts on X. Traders could buy or sell directly from alerts.',
          ],
        },
      ],
    },
    {
      company: 'Haqq Network',
      url: 'https://shell.haqq.network/',
      roles: [
        {
          title: 'Team Lead / Hands-on Fullstack Engineer',
          period: 'May 2024 — Jul 2026',
          location: '',
          highlights: [
            'Led five developers and worked with QA and DevOps to deliver a validator dashboard, on-chain governance and airdrop tools at https://shell.haqq.network/.',
            'Built Shogun, a Solana and EVM trading bot serving 50,000+ users.',
            'Built swap SDKs and transaction indexers across 8+ chains. Integrated Jupiter, Raydium, 1inch, ParaSwap and deBridge, and added Jito protection for Solana trades.',
            'Cut trade execution from 1.5 seconds to 0.1–0.2 seconds (100–200 ms) with direct RPC calls, quote management and regional routing.',
            'Built asynchronous Rust services with idempotent writes and backpressure. Exposed trading data through REST and WebSocket APIs.',
            'Developed Go services for Haqq Network, using gRPC for service communication and WebSockets to deliver real-time blockchain data.',
            'Also developed https://trade.thepitapp.xyz/ and https://riskoff.ai, a service for sentiment trading on HyperLiquid with agent wallets/bots, web interfaces and Android/iOS apps. Implemented take-profit and stop-loss orders and integrated Privy wallet authentication, social trading and sentiment analysis. Built a Telegram trading bot and tracker for token developers’ trades, transfers and posts on X. Traders could buy or sell directly from alerts.',
          ],
        },
        {
          title: 'Senior Fullstack Engineer',
          period: 'Jun 2023 — May 2024',
          location: '',
          highlights: [
            'Built TotalSig, a multisignature browser wallet for Bitcoin, Ethereum and Tron, with cross-client signature approvals.',
            'Led multichain integrations and transaction analytics for Firoza Finance. Connected exchange APIs to the Unspent portfolio tracker.',
            'Built Tonchemy, a Telegram mini-app with about 240,000 registered users and 12,000 monthly active users. Wrote TON contracts for in-game tokens and NFTs.',
          ],
        },
      ],
    },
    {
      company: 'XDEFI Wallet (now Ctrl)',
      roles: [
        {
          title: 'Senior Frontend Developer, Blockchain & Web3 Wallets',
          period: 'Apr 2022 — May 2023',
          location: '',
          highlights: [
            'Built an in-wallet swap aggregator for a browser extension supporting 10+ networks. Led its migration from Manifest V2 to V3 and developed a reusable connector for hardware wallets and transaction signing.',
          ],
        },
      ],
    },
    {
      company: 'Ankr',
      roles: [
        {
          title: 'Team Lead',
          period: 'Oct 2021 — Apr 2022',
          location: '',
          highlights: [
            'Led three developers building explorers for 10+ networks. Deployed 50+ Solidity contracts across 5+ EVM chains for liquidity pools, staking and governance.',
          ],
        },
        {
          title: 'Senior Fullstack Developer',
          period: 'May 2021 — Oct 2021',
          location: '',
          highlights: [
            'Built liquidity pools for ONX Finance and integrated exchange protocols including Uniswap and SushiSwap.',
          ],
        },
      ],
    },
    {
      company: 'Santiment',
      roles: [
        {
          title: 'Senior Blockchain Developer',
          period: 'Jun 2019 — May 2021',
          location: '',
          highlights: [
            'Built React dashboards for hundreds of market and on-chain metrics. Streamed exchange deposits and withdrawals into trader dashboards using GraphQL and WebSockets.',
          ],
        },
      ],
    },
    {
      company: 'Usedesk',
      roles: [
        {
          title: 'Fullstack PHP / React / Vue Developer (part-time)',
          period: 'Sep 2018 — Mar 2020',
          location: '',
          highlights: [
            'Built chat widgets, a messaging broker and CRM APIs for a support platform used by Aviasales and Skyeng.',
          ],
        },
      ],
    },
    {
      company: 'Ambaha IT-Solutions',
      roles: [
        {
          title: 'Fullstack Developer (.NET / Angular) / DevOps',
          period: 'Sep 2016 — Jun 2018',
          location: '',
          highlights: [
            'Integrated wallets, payments and identity verification for exchange clients. Rebuilt Think Ministry’s payments and donations CRM in .NET and Angular and developed sports-data services for LSports.',
          ],
        },
      ],
    },
    {
      company: 'Polis24',
      roles: [
        {
          title: 'Software Engineer (Full Stack)',
          period: 'Sep 2015 — Oct 2016',
          location: '',
          highlights: ['Built payment terminal software, operator dashboards and Scala services for processing insurance payments.'],
        },
      ],
    },
    {
      company: 'Freelance software development',
      roles: [
        {
          title: 'Self-employed Software Engineer',
          period: 'Feb 2013 — Nov 2015',
          location: '',
          highlights: ['Built a mobile bookstore app, warehouse inventory systems and an internal CRM for freelance work.'],
        },
      ],
    },
    {
      company: 'BARS Group',
      roles: [
        {
          title: 'ASP.NET / Ext JS Developer (part-time)',
          period: 'Oct 2014 — Jun 2015',
          location: '',
          highlights: ['Built C# modules for budget reporting, SQL migrations and stored procedures in Oracle and PostgreSQL.'],
        },
      ],
    },
  ] as ExperienceEntry[],

  skills: [
    { category: 'Languages', skills: ['Go', 'Rust (Tokio)', 'TypeScript', 'JavaScript', 'SQL', 'Solidity', 'Python'] },
    { category: 'APIs & data', skills: ['Node.js', 'REST', 'OpenAPI', 'gRPC', 'WebSockets', 'PostgreSQL', 'ClickHouse', 'Redis', 'Kafka', 'RabbitMQ'] },
    { category: 'Infrastructure', skills: ['Docker', 'Kubernetes', 'AWS', 'GCP', 'CI/CD', 'Prometheus', 'Grafana'] },
    { category: 'Frontend & testing', skills: ['React', 'Next.js', 'Angular', 'Jest', 'Playwright'] },
  ] as SkillGroup[],

  education: {
    institution: 'State University',
    degree: "Bachelor’s degree in Computer and Information Systems Security",
    period: '2012 — 2016',
  },

  languages: [
    { name: 'English', level: 'Full professional proficiency' },
    { name: 'Russian', level: 'Native' },
  ] as Language[],

  recommendationsSource: 'https://www.linkedin.com/in/rfihtengolts/details/recommendations/',

  recommendations: [
    {
      name: 'Vladimir Serebriakov',
      title: 'AI automation & web3 engineer. n8n, Node.js, Python, Solidity, DevOps',
      linkedin: 'https://www.linkedin.com/in/web3modules',
      date: 'December 12, 2026',
      relationship: 'Worked with Rinat on the same team',
      paragraphs: [
        'Rinat is the kind of engineer every team hopes to get. He got up to speed on a large, complex codebase incredibly fast, and within a couple of months he was one of the top two contributors on the project. He took on big features end to end and moved comfortably across the whole stack, from backend services and data pipelines to the frontend.',
        "What I value even more is what he's like to work with. There's no ego and no negativity with Rinat. He's consistently positive, optimistic and calm, even when things are on fire. In all our time working together I never once felt friction with him, and that's rarer in engineering than it should be. When something landed on his plate, I knew it would get done, and done well.",
        "Any team would be lucky to have him. I'd happily work with him again.",
      ],
    },
    {
      name: 'Dmitrii Branitskii',
      title: 'Principal Infrastructure Engineer | Building AI Tools | Ex-Ethereum Foundation, Consensys',
      linkedin: 'https://www.linkedin.com/in/dbran',
      date: 'December 3, 2026',
      relationship: 'Worked with Rinat on the same team',
      paragraphs: [
        "Rinat is the engineer I'd call to build a trading system end to end. He's at his best where on-chain execution meets AI: agents that read market and on-chain data, decide, and act in real time. I saw it on Shogun, where he scaled our Solana/EVM trading bot to 50,000+ users and made it 3x faster by moving to indexers. He's fast, owns problems fully, and leads teams by example. Any team building trading, DeFi or AI-agent products should grab him. I'd gladly jump at the chance to work with him again.",
      ],
    },
    {
      name: 'Andrey Makarov',
      title: 'Lead Full Stack Developer | Rust | Node.js | React | 10+ye',
      linkedin: 'https://www.linkedin.com/in/vivalaakam',
      date: 'October 3, 2025',
      relationship: 'Worked with Rinat but on different teams',
      paragraphs: [
        'Blockchain architect with 12+ years in fintech and enterprise systems. Deep expertise across DeFi protocols, wallet development,  contracts, and DEX integrations (Uniswap, Jupiter, LayerZero, etc.).',
        'At HAQQ Network, Rinat architected production-grade blockchain applications with exceptional stability and performance. His 24/7 commitment, proactive problem-solving, and relentless pursuit of optimal solutions set him apart. Always speaks up on improvements and masters any technology needed. A rare developer who truly owns every project.',
      ],
    },
    {
      name: 'Vadym Mykhailenko',
      title: 'Senior Software Engineer | Backend · Rust · TypeScript · Solidity | Blockchain · EVM · Solana | Smart Contracts · DeFi · Distributed Systems',
      linkedin: 'https://www.linkedin.com/in/vadymykh',
      date: 'October 3, 2025',
      relationship: 'Worked with Rinat but on different teams',
      paragraphs: [
        'Rinat is an outstanding Web3 developer: passionate about blockchain, smart, fast learner, and very friendly. If I try to think of a weakness, nothing comes to mind :)',
        'His broad expertise across front-end, back-end, and other areas makes him an excellent fit for any startup team. I really enjoyed working with him.',
      ],
    },
  ] as Recommendation[],
};

function anonymousParagraph(text: string) {
  const stripped = text.replace(/\bRinat /g, '');
  return stripped.replace(/(^|[.!?]\s+)([a-z])/g, (_, prefix: string, letter: string) => prefix + letter.toUpperCase());
}

export function resumeSummary(named: boolean) {
  if (named) return resumeData.summary;
  return resumeData.summary.map(anonymousParagraph);
}
