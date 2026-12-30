// Scrapes the bank and credit cards listed in IMPORTER_CONFIG (israeli-bank-scrapers) and
// imports the completed transactions into Actual. Run by the actual-budget-importer
// CronJob (run.sh). A source whose credentials are not in the Secret is skipped.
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

const config = JSON.parse(env('IMPORTER_CONFIG'));
const DAY = 86_400_000;
const toLocalDate = iso => new Date(iso).toLocaleDateString('sv-SE', {timeZone: 'Asia/Jerusalem'});
const today = toLocalDate(Date.now());
const lookbackStart = toLocalDate(Date.now() - Number(process.env.LOOKBACK_DAYS || 45) * DAY);
const later = (a, b) => (a > b ? a : b);
// Cards: a bill paid on/after cardsFrom can hold purchases from up to ~2 months earlier.
const cardsScrapeFrom = toLocalDate(new Date(config.cardsFrom).getTime() - 75 * DAY);

// "otsarHahayal" -> "otsar-hahayal" (keeps the IDs of the bank transactions already imported).
const idPrefix = company => company.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isCard = source => source.type === 'card';

// "ישראכרט {card}" -> "ישראכרט 1624". A bank with several accounts gets the number appended.
function accountName(source, number, count) {
  if (source.account.includes('{card}')) return source.account.replace('{card}', number);
  return count === 1 ? source.account : `${source.account} ${number}`;
}

function namePattern(source) {
  const name = escape(source.account);
  return new RegExp(source.account.includes('{card}') ? `^${name.replace(escape('{card}'), '\\d+')}$` : `^${name}( \\d+)?$`);
}

function toActual(source, account) {
  // Otsar Hahayal reuses `identifier` (a reference number) for several transactions,
  // so the ID is identifier + date + amount + an occurrence counter for exact repeats.
  const seen = new Map();
  return account.txns
    .filter(t => t.status === 'completed')
    // Card purchases charged before cardsFrom were paid by bank bills that stay one expense line.
    .filter(t => !isCard(source) || toLocalDate(t.processedDate) >= config.cardsFrom)
    .map(t => {
      const bought = toLocalDate(t.date);
      // Card purchases count on their bill day (the 15th), so every month holds exactly one bill.
      let date = isCard(source) ? toLocalDate(t.processedDate) : bought;
      const notes = [t.memo];
      if (t.installments) notes.push(`תשלום ${t.installments.number} מתוך ${t.installments.total}`);
      // The budget starts at startDate; an older transaction counts on that day.
      if (date < config.startDate) date = config.startDate;
      if (date !== bought) notes.push(`נרכש ב-${bought}`);
      const amount = api.utils.amountToInteger(t.chargedAmount);
      // The ID uses the purchase date, so it does not change if the dating rule changes.
      const key = `${t.identifier ?? t.description}-${bought}-${amount}`;
      const n = (seen.get(key) ?? 0) + 1;
      seen.set(key, n);
      return {
        date,
        amount,
        payee_name: t.description,
        imported_payee: t.description,
        notes: notes.filter(Boolean).join(' | ') || undefined,
        imported_id: `${idPrefix(source.company)}-${account.accountNumber}-${key}-${n}`,
        cleared: true,
      };
    });
}

async function importSource(source, browserContext) {
  const existing = await api.getAccounts();
  const floor = isCard(source) ? cardsScrapeFrom : config.startDate;
  // First run of a source: scrape everything from the floor, later runs only the lookback.
  const isNew = !existing.some(a => namePattern(source).test(a.name));
  const since = isNew ? floor : later(floor, lookbackStart);

  const credentials = Object.fromEntries(Object.entries(source.credentials).map(([key, envName]) => [key, process.env[envName]]));
  const scraper = createScraper({
    companyId: CompanyTypes[source.company],
    startDate: new Date(since),
    combineInstallments: false,
    browserContext,
  });
  const result = await scraper.scrape(credentials);
  if (!result.success) {
    throw new Error(`scrape failed: ${result.errorType} ${result.errorMessage ?? ''}`);
  }

  for (const account of result.accounts) {
    const name = accountName(source, account.accountNumber, result.accounts.length);
    const txns = toActual(source, account);
    let accountId = existing.find(a => a.name === name)?.id;
    if (!accountId) {
      // Bank: opening balance = bank balance minus what this run imports. Cards start at 0.
      const imported = txns.reduce((sum, t) => sum + t.amount, 0);
      const opening = !isCard(source) && typeof account.balance === 'number' ? api.utils.amountToInteger(account.balance) - imported : 0;
      accountId = await api.createAccount({name, offbudget: false}, opening);
      console.log(`Created account "${name}" with opening balance ${opening / 100}`);
    }

    const {added, updated} = await api.importTransactions(accountId, txns);
    console.log(`${name}: ${txns.length} scraped since ${since}, ${added.length} added, ${updated.length} updated`);
  }
}

// The bank's card bill ("1624 - ישראכרט בע"מ") becomes a transfer to that card's account, so the
// purchases are not counted twice. Bills before cardsFrom stay an expense ("חיובי כרטיסי אשראי").
async function linkCardBills() {
  const accounts = await api.getAccounts();
  const bankSource = config.sources.find(s => !isCard(s));
  const bank = accounts.find(a => namePattern(bankSource).test(a.name));
  const cards = accounts.filter(a => config.sources.some(s => isCard(s) && namePattern(s).test(a.name)));
  if (!bank || cards.length === 0) return;

  const payees = await api.getPayees();
  const txns = await api.getTransactions(bank.id, config.cardsFrom, today);
  for (const card of cards) {
    const number = card.name.match(/(\d+)$/)[1];
    const transferPayee = payees.find(p => p.transfer_acct === card.id);
    for (const t of txns) {
      if (!t.transfer_id && (t.imported_payee ?? '').startsWith(`${number} - `)) {
        await api.updateTransaction(t.id, {payee: transferPayee.id});
        console.log(`Linked bill ${t.date} ${t.amount / 100} -> "${card.name}"`);
      }
    }
  }
}

await api.init({
  dataDir: env('ACTUAL_DATA_DIR'),
  serverURL: env('ACTUAL_SERVER_URL'),
  password: env('ACTUAL_PASSWORD'),
});
let failed = 0;
try {
  await api.downloadBudget(env('ACTUAL_SYNC_ID'));
  // The pod has no user namespaces / SYS_ADMIN, so Chrome's own sandbox cannot start.
  const browser = await puppeteer.launch({args: ['--no-sandbox', '--disable-dev-shm-usage']});
  try {
    for (const source of config.sources) {
      const missing = Object.values(source.credentials).filter(envName => !process.env[envName]);
      if (missing.length > 0) {
        console.log(`${source.account}: skipped, ${missing.join(', ')} not in the Secret`);
        continue;
      }
      // Own context (cookies/session) per source: two logins to the same site in one session fail.
      const context = await browser.createBrowserContext();
      try {
        await importSource(source, context);
      } catch (error) {
        failed++;
        console.error(`${source.account}: ${error.message}`);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  await linkCardBills();
} finally {
  await api.shutdown();
}

process.exit(failed > 0 ? 1 : 0);
