import {defineCloudflareConfig} from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';
// every page is built in advance; a new deploy brings new content
export default defineCloudflareConfig({incrementalCache:staticAssetsIncrementalCache});
