import type { NextConfig } from 'next'

const config: NextConfig = {
  agentRules: false,
  poweredByHeader: false,
  devIndicators: false,
  experimental: { agentUpgrade: false },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/**' },
      { protocol: 'https', hostname: 'staticassets.redchillies.com', pathname: '/wp-content/uploads/**', search: '' },
    ],
  },
}

export default config
