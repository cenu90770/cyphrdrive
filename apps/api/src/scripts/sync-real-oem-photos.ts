import { pool } from "../config/db";
import { AutomotiveImageService } from "../modules/catalog/automotive-image.service";

async function syncDynamicCarImages() {
  console.log(
    "================================================================",
  );
  console.log(
    "   SYNCING DYNAMIC CAR PICTURES FROM PUBLIC AUTOMOTIVE API      ",
  );
  console.log(
    "================================================================\n",
  );

  const vehiclesRes = await pool.query(
    "SELECT id, make, model, reference, year FROM vehicles;",
  );
  console.log(
    `Querying public API for ${vehiclesRes.rows.length} fleet vehicles...\n`,
  );

  let count = 0;

  for (const v of vehiclesRes.rows) {
    const dynamicImageUrl = await AutomotiveImageService.queryAutomotivePhoto(
      v.make,
      v.model,
      v.year || 2024,
    );

    await pool.query(
      `UPDATE vehicles 
       SET photos = $1, updated_at = NOW() 
       WHERE id = $2;`,
      [[dynamicImageUrl], v.id],
    );

    count++;
    console.log(
      `🚗 [${count}/${vehiclesRes.rows.length}] ${v.make} ${v.model} (${v.reference})`,
    );
    console.log(`   🔗 API Image: ${dynamicImageUrl}\n`);
  }

  console.log(
    `🎉 Successfully synced all ${count} vehicles with dynamic images from the public API!`,
  );
  await pool.end();
}

syncDynamicCarImages().catch(console.error);
