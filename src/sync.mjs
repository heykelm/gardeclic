import { adsConfigured, excludeIpOnCampaigns, isSyncOk } from "./ads.mjs";
import { loadBlocks, loadSites, upsertBlock } from "./store.mjs";

export async function syncPendingBlocks() {
  if (!adsConfigured()) {
    return { error: "ads_not_configured", results: [] };
  }
  const sites = await loadSites();
  const results = [];
  for (const site of sites) {
    if (!site?.customerId || !site.campaignIds?.length) continue;
    const blocks = await loadBlocks(site.id);
    for (const block of blocks) {
      if (block.synced) continue;
      const sync = await excludeIpOnCampaigns({
        customerId: site.customerId,
        campaignIds: site.campaignIds,
        ip: block.ip,
      });
      const ok = isSyncOk(sync);
      if (ok) {
        await upsertBlock({ ...block, synced: true, updatedAt: new Date().toISOString() }, site.id);
      }
      results.push({ site: site.id, ip: block.ip, ok, skipped: sync.skipped ?? false });
    }
  }
  return { results };
}
