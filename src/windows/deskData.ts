export interface DeskProduct {
  id: string;
  name: string;
  url: string;
  blurb: string;
  stack: string[];
}

export interface DeskRepo {
  name: string;
  url: string;
  blurb: string;
  language: string;
  personal?: boolean;
}

export interface DeskPackage {
  name: string;
  url: string;
  blurb: string;
  version: string;
}

export const deskProducts: DeskProduct[] = [
  {
    id: 'silentswap',
    name: 'SilentSwap',
    url: 'https://app.silentswap.com',
    blurb: 'Private cross-chain swaps. React hooks published for wallet integrations.',
    stack: ['TypeScript', 'React', 'Cross-chain'],
  },
  {
    id: 'trady',
    name: 'Trady',
    url: 'https://trady.xyz',
    blurb: 'Trading services that index 65,000 actively trading wallets and calculate their PnL. Indexers for trades, transfers and token launches: 30,000 meme tokens daily.',
    stack: ['Rust', 'NodeJS', 'Go', 'Solana', 'EVM'],
  },
  {
    id: 'pit',
    name: 'The Pit',
    url: 'https://trade.thepitapp.xyz/',
    blurb: 'Trading terminal with live books, take-profit and stop-loss orders.',
    stack: ['TypeScript', 'WebSockets', 'React'],
  },
  {
    id: 'riskoff',
    name: 'riskoff.ai',
    url: 'https://riskoff.ai',
    blurb: 'Sentiment trading on HyperLiquid with agent wallets, bots, web and mobile apps.',
    stack: ['TypeScript', 'HyperLiquid', 'Agents'],
  },
];

export const deskRepos: DeskRepo[] = [
  {
    name: 'stream-consumer',
    url: 'https://github.com/GarageInc/stream-consumer',
    blurb: 'Resilient Redis Stream consumer: at-least-once delivery, idempotent sink, backpressure, Prometheus.',
    language: 'Rust / C++',
    personal: true,
  },
  {
    name: 'wallet-service',
    url: 'https://github.com/GarageInc/wallet-service',
    blurb: 'Go HD wallet: BIP44 derivation, address checks and offline EIP-1559 signing.',
    language: 'Go',
    personal: true,
  },
  {
    name: 'gates',
    url: 'https://github.com/GarageInc/gates',
    blurb: 'Laravel service: indexes Sepolia deposits and serves a withdrawal API. Signing goes through wallet-service.',
    language: 'PHP',
    personal: true,
  },
  {
    name: 'silentswap-react-hooks',
    url: 'https://github.com/GarageInc/silentswap-react-hooks',
    blurb: 'React hooks and contexts for SilentSwap private swaps.',
    language: 'TypeScript',
  },
  {
    name: 'dynamic-signs',
    url: 'https://github.com/GarageInc/dynamic-signs',
    blurb: 'Web3 message signing demo with Dynamic.xyz, React and Express.',
    language: 'TypeScript',
    personal: true,
  },
  {
    name: 'miniapp-back',
    url: 'https://github.com/GarageInc/miniapp-back',
    blurb: 'NestJS backend for a Telegram mini app: users, referrals, NFT artifacts, bot and web3.',
    language: 'TypeScript',
  },
  {
    name: 'miniapp-front',
    url: 'https://github.com/GarageInc/miniapp-front',
    blurb: 'React Telegram mini app: wallet, inventory, craft, mint and lootboxes.',
    language: 'TypeScript',
  },
  {
    name: 'ton-sbt-minter',
    url: 'https://github.com/GarageInc/ton-sbt-minter',
    blurb: 'TON soulbound token contracts, wrappers and tests.',
    language: 'TypeScript',
    personal: true,
  },
  {
    name: 'staking-farming-lp-tokens',
    url: 'https://github.com/GarageInc/staking-farming-lp-tokens',
    blurb: 'Staking and farming contracts for LP and ERC-20 tokens across EVM chains.',
    language: 'Solidity',
    personal: true,
  },
  {
    name: 'governance-bonds',
    url: 'https://github.com/GarageInc/governance-bonds',
    blurb: 'Governance bonds: lock custom or UNI-v2 LP tokens, receive voting power.',
    language: 'TypeScript',
    personal: true,
  },
  {
    name: 'defi-project-template',
    url: 'https://github.com/GarageInc/defi-project-template',
    blurb: 'DeFi dapp skeleton with React, MetaMask and ethers.',
    language: 'TypeScript',
    personal: true,
  },
  {
    name: 'photo-print',
    url: 'https://github.com/GarageInc/photo-print',
    blurb: 'Photo print orders: web, admin, warehouse pull agent for Epson L8050.',
    language: 'TypeScript',
    personal: true,
  },
  {
    name: 'fintech-agent-boilerplate',
    url: 'https://github.com/GarageInc/fintech-agent-boilerplate',
    blurb: 'Agent-ready boilerplate for web, blockchain and financial apps.',
    language: 'Shell',
    personal: true,
  },
  {
    name: 'telegram-bot-boilerplate',
    url: 'https://github.com/GarageInc/telegram-bot-boilerplate',
    blurb: 'Grammy bots with menus and updatable messages.',
    language: 'TypeScript',
    personal: true,
  },
  {
    name: 'squid-indexer',
    url: 'https://github.com/GarageInc/squid-indexer',
    blurb: 'Subsquid starter that indexes Kusama transfers and serves them over GraphQL.',
    language: 'TypeScript',
    personal: true,
  },
];

export const deskPackages: DeskPackage[] = [
  {
    name: '@silentswap/sdk',
    url: 'https://www.npmjs.com/package/@silentswap/sdk',
    blurb: 'TypeScript client for private SilentSwap orders and Simple Bridge.',
    version: '2.3.0',
  },
  {
    name: '@silentswap/react',
    url: 'https://www.npmjs.com/package/@silentswap/react',
    blurb: 'React hooks and utilities for the SilentSwap SDK.',
    version: '0.1.87',
  },
  {
    name: '@silentswap/vue',
    url: 'https://www.npmjs.com/package/@silentswap/vue',
    blurb: 'Vue 3 composables for the SilentSwap SDK.',
    version: '0.1.87',
  },
  {
    name: '@silentswap/widget',
    url: 'https://www.npmjs.com/package/@silentswap/widget',
    blurb: 'Embeddable cross-chain swap widget for React, Vue, Svelte and plain HTML.',
    version: '0.1.13',
  },
  {
    name: '@silentswap/ui-kit',
    url: 'https://www.npmjs.com/package/@silentswap/ui-kit',
    blurb: 'UI kit for SilentSwap integrations.',
    version: '0.1.87',
  },
  {
    name: 'shogun-sdk',
    url: 'https://www.npmjs.com/package/shogun-sdk',
    blurb: 'Shogun SDK: Money Legos, One Shot, intents, UI kit and Turnkey auth.',
    version: '1.3.53',
  },
  {
    name: '@0xshogun/sdk',
    url: 'https://www.npmjs.com/package/@0xshogun/sdk',
    blurb: 'Shogun SDK for swaps and cross-chain trading.',
    version: '1.1.52',
  },
  {
    name: '@0xshogun/sdk-react',
    url: 'https://www.npmjs.com/package/@0xshogun/sdk-react',
    blurb: 'React bindings for the Shogun SDK.',
    version: '1.1.65',
  },
];

export const SKILL_ALIASES: Record<string, string[]> = {
  go: ['go', 'golang'],
  rust: ['rust', 'tokio'],
  typescript: ['typescript', 'ts'],
  javascript: ['javascript', 'js'],
  'node.js': ['node', 'nodejs', 'node.js'],
  react: ['react', 'reactjs'],
  'next.js': ['next', 'nextjs', 'next.js'],
  angular: ['angular'],
  python: ['python'],
  solidity: ['solidity'],
  sql: ['sql'],
  postgresql: ['postgresql', 'postgres', 'psql'],
  clickhouse: ['clickhouse'],
  redis: ['redis'],
  kafka: ['kafka'],
  rabbitmq: ['rabbitmq'],
  grpc: ['grpc'],
  websockets: ['websocket', 'websockets', 'ws'],
  docker: ['docker'],
  kubernetes: ['kubernetes', 'k8s'],
  aws: ['aws'],
  gcp: ['gcp', 'google cloud'],
  graphql: ['graphql'],
  solana: ['solana'],
  ethereum: ['ethereum', 'evm'],
  jupiter: ['jupiter'],
  telegram: ['telegram'],
};

export const GAP_SKILLS: Record<string, string[]> = {
  Kotlin: ['kotlin'],
  Swift: ['swift'],
  Terraform: ['terraform'],
  Java: ['java'],
  Ruby: ['ruby'],
  'C++': ['c++', 'cpp'],
  Scala: ['scala'],
  PHP: ['php'],
  'C#': ['c#', 'csharp'],
};
