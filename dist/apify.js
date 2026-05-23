"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.scrapeMarketNews = scrapeMarketNews;
// Actor: crawlerbros/google-news-scraper (5.0★, 99.3% success)
const ACTOR = "crawlerbros~google-news-scraper";
async function scrapeMarketNews(ticker, apifyToken) {
    const startRes = await fetch(`https://api.apify.com/v2/acts/${ACTOR}/runs?token=${apifyToken}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            queries: [`${ticker} stock news`],
            maxResultsPerQuery: 6,
        }),
    });
    if (!startRes.ok) {
        const body = await startRes.text();
        throw new Error(`Apify start failed: ${startRes.status} — ${body}`);
    }
    const { data: runData } = (await startRes.json());
    const runId = runData.id;
    let status = runData.status;
    for (let i = 0; i < 20 && status !== "SUCCEEDED" && status !== "FAILED"; i++) {
        await new Promise((r) => setTimeout(r, 3000));
        const pollRes = await fetch(`https://api.apify.com/v2/actor-runs/${runId}?token=${apifyToken}`);
        const { data } = (await pollRes.json());
        status = data.status;
    }
    if (status !== "SUCCEEDED") {
        throw new Error(`Apify run did not succeed (status: ${status})`);
    }
    const datasetRes = await fetch(`https://api.apify.com/v2/actor-runs/${runId}/dataset/items?token=${apifyToken}&limit=6`);
    const items = (await datasetRes.json());
    return items
        .filter((item) => Boolean(item.title))
        .map((item) => ({ title: item.title, url: item.url ?? "" }))
        .slice(0, 6);
}
//# sourceMappingURL=apify.js.map