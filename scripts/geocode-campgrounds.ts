import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

// Get __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface GeocodeResponse {
  results: Array<{
    geometry: {
      location: {
        lat: number;
        lng: number;
      };
    };
  }>;
  status: string;
}

interface CampgroundEntry {
  city: string;
  state: string;
  campground: {
    name: string;
    type: string;
    info: string;
    notes: string;
  };
  latitude?: number;
  longitude?: number;
  [key: string]: any;
}

interface CampgroundDatabase {
  entries: CampgroundEntry[];
}

const USA_BOUNDS = {
  minLat: 24,
  maxLat: 50,
  minLng: -125,
  maxLng: -66,
};

const API_KEY = process.env.GOOGLE_MAPS_API_KEY;
const JSON_FILE_PATH = path.join(__dirname, '../Campground database files/rving_bikes_database.json');
const BACKUP_FILE_PATH = path.join(__dirname, '../Campground database files/rving_bikes_database.backup.json');
const PROGRESS_FILE_PATH = path.join(__dirname, '../Campground database files/geocoding-progress.json');

// Rate limiting: 1 request per second
const RATE_LIMIT_MS = 1000;

function validateCoordinates(lat: number, lng: number): boolean {
  return (
    lat >= USA_BOUNDS.minLat &&
    lat <= USA_BOUNDS.maxLat &&
    lng >= USA_BOUNDS.minLng &&
    lng <= USA_BOUNDS.maxLng
  );
}

async function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  if (!API_KEY) {
    throw new Error('GOOGLE_MAPS_API_KEY environment variable is not set');
  }

  const encodedAddress = encodeURIComponent(address);
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodedAddress}&key=${API_KEY}`;

  try {
    const response = await fetch(url);
    const data: GeocodeResponse = await response.json();

    if (data.status === 'OK' && data.results.length > 0) {
      const location = data.results[0].geometry.location;
      return {
        lat: location.lat,
        lng: location.lng,
      };
    }

    return null;
  } catch (error) {
    console.error(`Error geocoding "${address}":`, error);
    return null;
  }
}

async function geocodeCampground(entry: CampgroundEntry): Promise<{ lat: number; lng: number } | null> {
  // Validate entry has required properties
  if (!entry.city || !entry.state) {
    return null;
  }

  // Strategy 1: "city, state"
  let result = await geocodeAddress(`${entry.city}, ${entry.state}`);
  if (result && validateCoordinates(result.lat, result.lng)) {
    return result;
  }

  // Strategy 2: "campground name, city, state"
  if (entry.campground && entry.campground.name) {
    result = await geocodeAddress(`${entry.campground.name}, ${entry.city}, ${entry.state}`);
    if (result && validateCoordinates(result.lat, result.lng)) {
      return result;
    }
  }

  // Strategy 3: "city, state, USA"
  result = await geocodeAddress(`${entry.city}, ${entry.state}, USA`);
  if (result && validateCoordinates(result.lat, result.lng)) {
    return result;
  }

  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  console.log('Starting geocoding process...\n');

  if (!API_KEY) {
    console.error('ERROR: GOOGLE_MAPS_API_KEY environment variable is not set');
    console.error('Please set it in your .env file or export it before running this script');
    process.exit(1);
  }

  // Check if JSON file exists
  if (!fs.existsSync(JSON_FILE_PATH)) {
    console.error(`ERROR: JSON file not found at ${JSON_FILE_PATH}`);
    process.exit(1);
  }

  // Create backup if it doesn't exist
  if (!fs.existsSync(BACKUP_FILE_PATH)) {
    console.log('Creating backup of original JSON file...');
    fs.copyFileSync(JSON_FILE_PATH, BACKUP_FILE_PATH);
    console.log('Backup created successfully.\n');
  } else {
    console.log('Backup file already exists, skipping backup creation.\n');
  }

  // Load JSON file
  console.log('Loading campground database...');
  const jsonContent = fs.readFileSync(JSON_FILE_PATH, 'utf-8');
  const database: CampgroundDatabase = JSON.parse(jsonContent);

  if (!database.entries || !Array.isArray(database.entries)) {
    console.error('ERROR: Invalid JSON structure. Expected "entries" array.');
    process.exit(1);
  }

  const totalEntries = database.entries.length;
  console.log(`Found ${totalEntries} campground entries.\n`);

  // Load progress if exists
  let processedIndices = new Set<number>();
  if (fs.existsSync(PROGRESS_FILE_PATH)) {
    try {
      const progressData = JSON.parse(fs.readFileSync(PROGRESS_FILE_PATH, 'utf-8'));
      processedIndices = new Set(progressData.processedIndices || []);
      console.log(`Resuming from previous session. ${processedIndices.size} entries already processed.\n`);
    } catch (error) {
      console.log('Could not load progress file, starting fresh.\n');
    }
  }

  const results = {
    successful: 0,
    failed: 0,
    skipped: 0,
    failedEntries: [] as Array<{ index: number; entry: CampgroundEntry; reason: string }>,
  };

  // Process each entry
  for (let i = 0; i < database.entries.length; i++) {
    const entry = database.entries[i];
    const campgroundName = entry.campground?.name || 'Unknown';
    const entryInfo = `${entry.city}, ${entry.state} - ${campgroundName}`;

    // Skip if already has valid coordinates
    if (entry.latitude !== undefined && entry.longitude !== undefined) {
      if (validateCoordinates(entry.latitude, entry.longitude)) {
        if (!processedIndices.has(i)) {
          results.skipped++;
          console.log(`[${i + 1}/${totalEntries}] SKIPPED: ${entryInfo} (already has coordinates)`);
        }
        processedIndices.add(i);
        continue;
      }
    }

    // Skip if already processed
    if (processedIndices.has(i)) {
      continue;
    }

    console.log(`[${i + 1}/${totalEntries}] Geocoding: ${entryInfo}...`);

    try {
      const coordinates = await geocodeCampground(entry);

      if (coordinates) {
        entry.latitude = coordinates.lat;
        entry.longitude = coordinates.lng;
        results.successful++;
        console.log(`  ✓ Success: ${coordinates.lat}, ${coordinates.lng}`);
      } else {
        results.failed++;
        results.failedEntries.push({
          index: i,
          entry,
          reason: 'Geocoding failed for all strategies',
        });
        console.log(`  ✗ Failed: Could not geocode`);
      }

      processedIndices.add(i);

      // Save progress every 50 entries
      if ((i + 1) % 50 === 0) {
        console.log(`\nSaving progress... (${i + 1}/${totalEntries} processed)\n`);
        fs.writeFileSync(PROGRESS_FILE_PATH, JSON.stringify({ processedIndices: Array.from(processedIndices) }, null, 2));
        fs.writeFileSync(JSON_FILE_PATH, JSON.stringify(database, null, 2));
      }

      // Rate limiting
      if (i < database.entries.length - 1) {
        await sleep(RATE_LIMIT_MS);
      }
    } catch (error) {
      results.failed++;
      results.failedEntries.push({
        index: i,
        entry,
        reason: error instanceof Error ? error.message : 'Unknown error',
      });
      console.log(`  ✗ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Final save
  console.log('\nSaving final results...');
  fs.writeFileSync(JSON_FILE_PATH, JSON.stringify(database, null, 2));
  
  // Clean up progress file
  if (fs.existsSync(PROGRESS_FILE_PATH)) {
    fs.unlinkSync(PROGRESS_FILE_PATH);
  }

  // Generate report
  console.log('\n' + '='.repeat(60));
  console.log('GEOCODING REPORT');
  console.log('='.repeat(60));
  console.log(`Total entries: ${totalEntries}`);
  console.log(`Successfully geocoded: ${results.successful}`);
  console.log(`Failed: ${results.failed}`);
  console.log(`Skipped (already had coordinates): ${results.skipped}`);
  console.log(`Processed: ${results.successful + results.failed}`);
  console.log(`Remaining with coordinates: ${results.successful + results.skipped}`);
  console.log('='.repeat(60));

  if (results.failedEntries.length > 0) {
    console.log('\nFailed entries (for manual review):');
    console.log('-'.repeat(60));
    results.failedEntries.forEach(({ index, entry, reason }) => {
      console.log(`\nEntry #${index + 1}:`);
      console.log(`  Location: ${entry.city}, ${entry.state}`);
      console.log(`  Campground: ${entry.campground.name}`);
      console.log(`  Reason: ${reason}`);
    });

    // Save failed entries to a separate file
    const failedEntriesPath = path.join(__dirname, '../Campground database files/geocoding-failures.json');
    fs.writeFileSync(
      failedEntriesPath,
      JSON.stringify({ failures: results.failedEntries }, null, 2)
    );
    console.log(`\nFailed entries saved to: ${failedEntriesPath}`);
  }

  console.log('\n✓ Geocoding complete!');
  console.log(`✓ Updated JSON file: ${JSON_FILE_PATH}`);
  console.log(`✓ Backup file: ${BACKUP_FILE_PATH}`);
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

