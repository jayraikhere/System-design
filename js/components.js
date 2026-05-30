/* Components Definitions & Config Systems */

export const CATEGORY = {
  EDGE: 'edge',
  ONPREM: 'onprem',
  CLOUD: 'cloud'
};

// SVG Icon Path Dictionary (Premium inline SVGs)
export const ICONS = {
  computer: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
  mobile: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12" y2="18.01" stroke-linecap="round" stroke-width="3"/></svg>`,
  sensor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/><circle cx="12" cy="12" r="10" stroke-dasharray="3,3"/></svg>`,
  server: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="6" rx="1"/><rect x="2" y="9" width="20" height="6" rx="1"/><rect x="2" y="16" width="20" height="6" rx="1"/><line x1="6" y1="5" x2="6" y2="5.01"/><line x1="6" y1="12" x2="6" y2="12.01"/><line x1="6" y1="19" x2="6" y2="19.01"/></svg>`,
  dns: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/><line x1="2" y1="12" x2="22" y2="12"/></svg>`,
  database: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/></svg>`,
  redis: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>`,
  kafka: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12a8 8 0 0 1 8-8m0 0a8 8 0 0 1 8 8M12 4v8l4 4"/><circle cx="12" cy="12" r="10" stroke-dasharray="2,2"/><circle cx="12" cy="12" r="6"/></svg>`,
  loadbalancer4: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 18h16M12 2v20"/><path d="m8 10 4-4 4 4m-8 4 4 4 4-4"/></svg>`,
  loadbalancer7: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m17 21-4-4 4-4m-10-6 4-4-4-4"/><path d="M13 5h8v4h-8zm-8 10h8v4H5z"/><path d="M12 2v20"/></svg>`,
  analytics: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
  cloudvm: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.5 19A3.5 3.5 0 0 0 21 15.5c0-2.79-2.54-4.5-5-4.5-.42-1.89-1.74-3.5-3.5-4.06a5 5 0 0 0-9.22 2.56A4.5 4.5 0 0 0 6.5 18H17.5"/><rect x="9" y="12" width="6" height="4" rx="1"/></svg>`,
  bucket: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v12a8 3 0 0 0 16 0V5"/><path d="M12 12a8 3 0 0 0 8-3"/><circle cx="12" cy="17" r="1"/></svg>`,
  saas: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  k8s: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l9 5v10l-9 5-9-5V7l9-5zM12 22V12M3 7l9 5 9-5"/></svg>`,
  lambda: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  cdn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="M12 6v12M8 10l4-4 4 4M16 14l-4 4-4-4"/></svg>`,
  rabbitmq: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/><path d="M10 14h4v3h-4z"/></svg>`,
  san: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="5" rx="1"/><rect x="3" y="10" width="18" height="5" rx="1"/><rect x="3" y="17" width="18" height="5" rx="1"/><circle cx="6" cy="5.5" r="1"/><circle cx="6" cy="12.5" r="1"/><circle cx="6" cy="19.5" r="1"/></svg>`,
  ldap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/><circle cx="12" cy="16" r="1"/></svg>`
};

// Component Blueprints Catalog
export const COMPONENT_CATALOG = [
  // --- EDGE DEVICES ---
  {
    type: 'computer',
    name: 'User Client',
    category: CATEGORY.EDGE,
    icon: ICONS.computer,
    defaultConfig: {
      reqRate: 1, // Requests per second
      latency: 20, // Client baseline lag
      routePolicy: 'reply',
      forwardTargetId: null,
      edgeSpeed: 1500, // Speed in ms
      connectionMode: 'http' // http or websocket
    }
  },
  {
    type: 'mobile',
    name: 'Mobile Client',
    category: CATEGORY.EDGE,
    icon: ICONS.mobile,
    defaultConfig: {
      reqRate: 0.5,
      latency: 80, // Cell network lag
      routePolicy: 'reply',
      forwardTargetId: null,
      edgeSpeed: 2000,
      connectionMode: 'http'
    }
  },
  {
    type: 'sensor',
    name: 'IoT Sensor',
    category: CATEGORY.EDGE,
    icon: ICONS.sensor,
    defaultConfig: {
      dataInterval: 1000, // Interval in ms
      dataType: 'temperature',
      dataRange: { min: 15, max: 35 },
      routePolicy: 'reply',
      forwardTargetId: null,
      edgeSpeed: 1000,
      connectionMode: 'websocket' // Sensor continuous stream resembles websocket
    }
  },

  // --- ON-PREMISE ---
  {
    type: 'server',
    name: 'App Server',
    category: CATEGORY.ONPREM,
    icon: ICONS.server,
    defaultConfig: {
      threads: 4,
      capacity: 100, // max concurrent requests
      delay: 50, // processing overhead (ms)
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'k8s-cluster',
    name: 'Kubernetes Cluster',
    category: CATEGORY.ONPREM,
    icon: ICONS.k8s,
    defaultConfig: {
      pods: 3,
      nodesCount: 3,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'dns',
    name: 'DNS Server',
    category: CATEGORY.ONPREM,
    icon: ICONS.dns,
    defaultConfig: {
      ttl: 3600,
      records: { 'api.system.local': '10.0.0.5', 'web.system.local': '10.0.0.4' },
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'database-sql',
    name: 'SQL DB (Postgres)',
    category: CATEGORY.ONPREM,
    icon: ICONS.database,
    defaultConfig: {
      dbType: 'PostgreSQL',
      diskType: 'SSD', // HDD, SSD, NVMe
      readThroughput: 1000,
      writeThroughput: 500,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'database-nosql',
    name: 'NoSQL DB (Mongo)',
    category: CATEGORY.ONPREM,
    icon: ICONS.database,
    defaultConfig: {
      dbType: 'MongoDB',
      diskType: 'SSD',
      readThroughput: 2000,
      writeThroughput: 1200,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'redis',
    name: 'Redis Cache',
    category: CATEGORY.ONPREM,
    icon: ICONS.redis,
    defaultConfig: {
      memoryLimit: '8GB',
      eviction: 'allkeys-lru',
      hitRate: 0.85,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'kafka',
    name: 'Kafka Queue',
    category: CATEGORY.ONPREM,
    icon: ICONS.kafka,
    defaultConfig: {
      partitions: 3,
      replication: 2,
      retentionHours: 24,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'rabbitmq',
    name: 'RabbitMQ Broker',
    category: CATEGORY.ONPREM,
    icon: ICONS.rabbitmq,
    defaultConfig: {
      vhosts: 1,
      queuesCount: 5,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'loadbalancer4',
    name: 'L4 Load Balancer',
    category: CATEGORY.ONPREM,
    icon: ICONS.loadbalancer4,
    defaultConfig: {
      algorithm: 'round-robin',
      healthCheckInterval: 5000,
      routePolicy: 'forward', // Load balancers forward by default
      forwardTargetId: null
    }
  },
  {
    type: 'loadbalancer7',
    name: 'L7 Gateway / LB',
    category: CATEGORY.ONPREM,
    icon: ICONS.loadbalancer7,
    defaultConfig: {
      sslTermination: true,
      corsEnabled: true,
      rateLimit: 1000,
      routePolicy: 'forward',
      forwardTargetId: null
    }
  },
  {
    type: 'san-storage',
    name: 'SAN Storage Array',
    category: CATEGORY.ONPREM,
    icon: ICONS.san,
    defaultConfig: {
      raidLevel: 'RAID 10',
      capacityTB: 50,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'ldap-auth',
    name: 'LDAP Auth Server',
    category: CATEGORY.ONPREM,
    icon: ICONS.ldap,
    defaultConfig: {
      domain: 'corp.internal',
      ssl: true,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'analytics',
    name: 'Analytics Server',
    category: CATEGORY.ONPREM,
    icon: ICONS.analytics,
    defaultConfig: {
      batchSize: 100,
      bufferLimit: 10000,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },

  // --- CLOUD RELATED ---
  {
    type: 'cloudvm',
    name: 'Cloud VM (Compute)',
    category: CATEGORY.CLOUD,
    icon: ICONS.cloudvm,
    defaultConfig: {
      instanceSize: 't3.medium',
      vCPUs: 2,
      memory: '4GB',
      scalingMin: 1,
      scalingMax: 5,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'managed-k8s',
    name: 'Managed K8s (EKS)',
    category: CATEGORY.CLOUD,
    icon: ICONS.k8s,
    defaultConfig: {
      autoscaling: true,
      pods: 5,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'lambda',
    name: 'Lambda Function',
    category: CATEGORY.CLOUD,
    icon: ICONS.lambda,
    defaultConfig: {
      runtime: 'nodejs18.x',
      timeoutSec: 15,
      memoryMB: 512,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'cdn',
    name: 'Cloudflare CDN',
    category: CATEGORY.CLOUD,
    icon: ICONS.cdn,
    defaultConfig: {
      cacheHitRatio: 0.75,
      routePolicy: 'forward', // CDN forwards on miss
      forwardTargetId: null
    }
  },
  {
    type: 'bucket',
    name: 'Cloud Object Storage',
    category: CATEGORY.CLOUD,
    icon: ICONS.bucket,
    defaultConfig: {
      storageClass: 'Standard',
      versioning: true,
      lifecycleRules: false,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'managed-db',
    name: 'Managed SQL (RDS)',
    category: CATEGORY.CLOUD,
    icon: ICONS.database,
    defaultConfig: {
      engine: 'Aurora MySQL',
      multiAz: true,
      backupRetentionDays: 7,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'managed-nosql',
    name: 'NoSQL (DynamoDB)',
    category: CATEGORY.CLOUD,
    icon: ICONS.database,
    defaultConfig: {
      billingMode: 'PAY_PER_REQUEST',
      globalTables: false,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'managed-redis',
    name: 'Managed Redis Cache',
    category: CATEGORY.CLOUD,
    icon: ICONS.redis,
    defaultConfig: {
      clusterMode: true,
      shards: 2,
      replicasPerShard: 1,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'managed-kafka',
    name: 'Managed Kafka Broker',
    category: CATEGORY.CLOUD,
    icon: ICONS.kafka,
    defaultConfig: {
      brokerSize: 'kafka.m5.large',
      brokersCount: 3,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'cloud-l4-lb',
    name: 'Cloud L4 NLB',
    category: CATEGORY.CLOUD,
    icon: ICONS.loadbalancer4,
    defaultConfig: {
      idleTimeout: 350,
      crossZoneLoadBalancing: true,
      routePolicy: 'forward',
      forwardTargetId: null
    }
  },
  {
    type: 'cloud-l7-lb',
    name: 'Cloud L7 ALB',
    category: CATEGORY.CLOUD,
    icon: ICONS.loadbalancer7,
    defaultConfig: {
      stickySessions: false,
      wafEnabled: true,
      routePolicy: 'forward',
      forwardTargetId: null
    }
  },
  {
    type: 'cloud-analytics',
    name: 'Cloud Data Warehouse',
    category: CATEGORY.CLOUD,
    icon: ICONS.analytics,
    defaultConfig: {
      engineType: 'Serverless Data Warehouse',
      queryLimitGB: 50,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  },
  {
    type: 'saas',
    name: 'SaaS Gateway',
    category: CATEGORY.CLOUD,
    icon: ICONS.saas,
    defaultConfig: {
      provider: 'Auth0 / Stripe',
      timeoutMs: 3000,
      routePolicy: 'reply',
      forwardTargetId: null
    }
  }
];

// Helper to assign a dynamic IP to nodes
let ipCounters = {
  edge: 100,    // 192.168.1.100+
  onprem: 10,   // 10.0.0.10+
  cloud: 50     // 10.100.0.50+
};

export function allocateIP(category) {
  if (category === CATEGORY.EDGE) {
    ipCounters.edge++;
    return `192.168.1.${ipCounters.edge}`;
  } else if (category === CATEGORY.ONPREM) {
    ipCounters.onprem++;
    return `10.0.0.${ipCounters.onprem}`;
  } else {
    ipCounters.cloud++;
    return `10.100.0.${ipCounters.cloud}`;
  }
}
