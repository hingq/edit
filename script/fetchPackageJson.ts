import { fileURLToPath } from 'node:url'
import { execSync } from 'node:child_process'

interface PackageJson {
  name?: string
  version?: string
  license?: string
  [key: string]: unknown
}

// 默认地址
const DEFAULT_REPO = 'https://github.com/hingq/Blog'

/**
 * 规范化并获取 Raw 内容地址
 */
function normalizeRawUrl(repoUrl: string, useProxy = false): string | null {
  let cleanUrl = repoUrl.trim()

  // 1. 处理 SSH: git@github.com:user/repo.git -> https://github.com/user/repo
  if (cleanUrl.startsWith('git@')) {
    cleanUrl = cleanUrl
      .replace(':', '/')
      .replace(/^git@/, 'https://')
      .replace(/\.git$/, '')
  }
  cleanUrl = cleanUrl.replace(/\.git$/, '').replace(/\/$/, '')

  // 2. 提取 GitHub 路径
  const ghMatch = cleanUrl.match(/github\.com\/([^/]+\/[^/]+)/)
  if (ghMatch) {
    const path = ghMatch[1]
    // 如果第一次请求失败，可以使用 jsDelivr 等镜像：https://cdn.jsdelivr.net/gh/${path}/package.json
    return useProxy
      ? `https://fastly.jsdelivr.net/gh/${path}@main/package.json`
      : `https://raw.githubusercontent.com/${path}/HEAD/package.json`
  }

  // 3. 提取 GitLab 路径 (Official & Custom)
  const glMatch = cleanUrl.match(/((?:gitlab\.com|sensorsdata\.gitlab\.com))\/([^/]+\/[^/]+)/)
  if (glMatch) {
    const domain = glMatch[1]
    const projectPath = encodeURIComponent(glMatch[2])
    return `https://${domain}/api/v4/projects/${projectPath}/repository/files/package.json/raw?ref=HEAD`
  }

  return null
}

/**
 * 获取 package.json，增加重试机制
 */
export async function getPackageJson(repoUrl: string): Promise<PackageJson | null> {
  // 先尝试官方源
  let result = await doFetch(normalizeRawUrl(repoUrl, false))

  // 如果官方源失败且是 GitHub，尝试镜像源
  if (!result && repoUrl.includes('github.com')) {
    console.log('⚠️  Primary source failed, trying mirror...')
    result = await doFetch(normalizeRawUrl(repoUrl, true))
  }

  return result
}

async function doFetch(url: string | null): Promise<PackageJson | null> {
  if (!url) return null
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(5000)
    })
    if (!response.ok) return null
    return (await response.json()) as PackageJson
  } catch {
    return null
  }
}

// --- 执行入口 ---

const isMainModule = process.argv[1] === fileURLToPath(import.meta.url)

if (isMainModule) {
  let repo = process.argv[2]

  // 优先级：参数 > 本地 Git Remote > 默认 Blog 地址
  if (!repo) {
    try {
      repo = execSync('git config --get remote.origin.url', { stdio: 'pipe' }).toString().trim()
    } catch {
      repo = DEFAULT_REPO
    }
  }

  console.log(`🚀 Target: ${repo}`)

  getPackageJson(repo).then((pkg) => {
    if (pkg) {
      console.log('\n📦 Package Info:')
      console.table({
        name: pkg.name || 'N/A',
        version: pkg.version || 'N/A',
        license: pkg.license || 'N/A'
      })
    } else {
      console.error('❌ Could not fetch package.json. Please check your network or proxy.')
    }
  })
}
