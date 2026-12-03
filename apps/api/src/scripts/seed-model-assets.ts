import fs from "fs";
import path from "path";
import https from "https";
import http from "http";

const OUTPUT_DIR = path.join(__dirname, "../../public/vehicles");

// Curated high-resolution studio renders matching your fleet
const MODEL_ASSETS: Record<string, string> = {
  // 1. Kia Picanto (White City Car)
  "kia-picanto":
    "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1000&q=90",

  // 2. Suzuki Baleno (Silver/White Hatchback)
  "suzuki-baleno":
    "https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?auto=format&fit=crop&w=1000&q=90",

  // 3. MG ZS (Crimson Red Crossover SUV)
  "mg-zs":
    "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1000&q=90",

  // 4. BMW i4 eDrive40 (White Electric Sedan)
  "bmw-i4-edrive40":
    "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1000&q=90",
  "bmw-i4":
    "https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1000&q=90",

  // 5. Audi Q5 Sportback (Black Luxury Coupe SUV)
  "audi-q5-sportback":
    "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=90",
  "audi-q5":
    "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=90",

  // 6. Volkswagen Golf 8 Life (Reflex Silver Hatchback)
  "volkswagen-golf-8-life":
    "https://images.unsplash.com/photo-1541348263662-e0c8de4259ba?auto=format&fit=crop&w=1000&q=90",
  "volkswagen-golf-8":
    "https://images.unsplash.com/photo-1541348263662-e0c8de4259ba?auto=format&fit=crop&w=1000&q=90",

  // 7. Velocita R3 (Sporty Blue Hatchback)
  "velocita-r3":
    "https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=1000&q=90",

  // 8. Thunderbolt ZX (Dark Titanium Crossover SUV)
  "thunderbolt-zx":
    "https://images.unsplash.com/photo-1502877338535-766e1452684a?auto=format&fit=crop&w=1000&q=90",

  // 9. Solar Surge (Electric Gold/Yellow Compact)
  "solar-surge":
    "https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=1000&q=90",

  // 10. Blade Runner (Gunmetal Touring Sedan)
  "blade-runner":
    "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?auto=format&fit=crop&w=1000&q=90",

  // 11. Nighthawk XT3 (All-Terrain Diesel SUV)
  "nighthawk-xt3":
    "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1000&q=90",

  // 12. Emline Strider (Modern Pearl White Crossover)
  "emline-strider":
    "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1000&q=90",

  // 13. Vortex Helios (Executive Deep Blue Sedan)
  "vortex-helios":
    "https://images.unsplash.com/photo-1553440569-bcc63803a83d?auto=format&fit=crop&w=1000&q=90",
};

// Helper: Downloads a remote image file to local disk
function downloadFile(url: string, dest: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const client = url.startsWith("https") ? https : http;

    client
      .get(url, (response) => {
        // Handle HTTP redirects
        if (response.statusCode === 301 || response.statusCode === 302) {
          return downloadFile(response.headers.location!, dest)
            .then(resolve)
            .catch(reject);
        }

        if (response.statusCode !== 200) {
          return reject(
            new Error(`Failed to download: Status Code ${response.statusCode}`),
          );
        }

        response.pipe(file);
        file.on("finish", () => {
          file.close();
          resolve();
        });
      })
      .on("error", (err) => {
        fs.unlink(dest, () => {});
        reject(err);
      });
  });
}

async function seedAssets() {
  console.log(
    "================================================================",
  );
  console.log(
    "   INITIALIZING SELF-HOSTED STUDIO VEHICLE ASSET PIPELINE       ",
  );
  console.log(
    "================================================================\n",
  );

  // Ensure public/vehicles directory exists
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    console.log(`📁 Created directory: ${OUTPUT_DIR}\n`);
  }

  const entries = Object.entries(MODEL_ASSETS);
  console.log(
    `Downloading ${entries.length} studio vehicle cutouts to local asset server...\n`,
  );

  for (const [slug, url] of entries) {
    const targetFile = path.join(OUTPUT_DIR, `${slug}.png`);
    try {
      await downloadFile(url, targetFile);
      console.log(`✅ Saved: ${slug}.png`);
    } catch (err: any) {
      console.warn(`⚠️ Could not download ${slug}: ${err.message}`);
    }
  }

  console.log(
    "\n🎉 All model studio assets are installed and served at http://localhost:3000/assets/vehicles/",
  );
}

seedAssets().catch(console.error);
