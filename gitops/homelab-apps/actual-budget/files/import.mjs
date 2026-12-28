// Scrapes Bank Otsar Hahayal (israeli-bank-scrapers) and imports the completed
// transactions into Actual. Run by the actual-budget-importer CronJob (run.sh).
import process from 'node:process';
import puppeteer from 'puppeteer';
import scrapers from 'israeli-bank-scrapers';
import api from '@actual-app/api';

const {CompanyTypes, createScraper} = scrapers;

function env(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing env ${name}`);
  }
  return value;
}

const toLocalDate = iso => new Date(iso).toLocaleDateString('sv-SE', {timeZone: 'Asia/Jerusalem'});

const lookbackStart = new Date(Date.now() - Number(process.env.LOOKBACK_DAYS || 45) * 86_400_000);
const minStart = new Date(env('START_DATE'));
const startDate = lookbackStart > minStart ? lookbackStart : minStart;

// The pod has no user namespaces / SYS_ADMIN, so Chrome's own sandbox cannot start.
const browser = await puppeteer.launch({args: ['--no-sandbox', '--disable-dev-shm-usage']});
let result;
try {
  const scraper = createScraper({
    companyId: CompanyTypes.otsarHahayal,
    startDate,
    combineInstallments: false,
    browser,
    skipCloseBrowser: true,
  });
  result = await scraper.scrape({username: env('BANK_USERNAME'), password: env('BANK_PASSWORD')});
} finally {
  await browser.close();
}

if (!result.success) {
  throw new Error(`Otsar Hahayal scrape failed: ${result.errorType}`);
}

await api.init({
  dataDir: env('ACTUAL_DATA_DIR'),
  serverURL: env('ACTUAL_SERVER_URL'),
  password: env('ACTUAL_PASSWORD'),
});
try {
  await api.downloadBudget(env('ACTUAL_SYNC_ID'));
  const existing = await api.getAccounts();
  const baseName = env('ACCOUNT_NAME');

  for (const account of result.accounts) {
    const name = result.accounts.length === 1 ? baseName : `${baseName} ${account.accountNumber}`;
    // Otsar Hahayal reuses `identifier` (a reference number) for several transactions,
    // so the ID is identifier + date + amount + an occurrence counter for exact repeats.
    const seen = new Map();
    const txns = account.txns
      .filter(t => t.status === 'completed')
      .map(t => {
        const date = toLocalDate(t.date);
        const amount = api.utils.amountToInteger(t.chargedAmount);
        const key = `${t.identifier ?? t.description}-${date}-${amount}`;
        const n = (seen.get(key) ?? 0) + 1;
        seen.set(key, n);
        return {
          date,
          amount,
          payee_name: t.description,
          imported_payee: t.description,
          notes: t.memo || undefined,
          imported_id: `otsar-hahayal-${account.accountNumber}-${key}-${n}`,
          cleared: true,
        };
      });

    let accountId = existing.find(a => a.name === name)?.id;
    if (!accountId) {
      // Opening balance = bank balance minus what this run imports.
      const imported = txns.reduce((sum, t) => sum + t.amount, 0);
      const opening = typeof account.balance === 'number' ? api.utils.amountToInteger(account.balance) - imported : 0;
      accountId = await api.createAccount({name, offbudget: false}, opening);
      console.log(`Created account "${name}" with opening balance ${opening / 100}`);
    }

    const {added, updated} = await api.importTransactions(accountId, txns);
    console.log(`${name}: ${txns.length} scraped, ${added.length} added, ${updated.length} updated`);
  }
} finally {
  await api.shutdown();
}

process.exit(0);
