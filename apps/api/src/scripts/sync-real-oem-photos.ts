import { pool } from "../config/db";
import { AutomotiveImageService } from "../modules/catalog/automotive-image.service";

async function syncRealOemPhotos() {
  console.log(
    "================================================================",
  );
  console.log(
    "   QUERYING REAL AUTOMOTIVE DATABASE FOR OEM STUDIO CUTOUTS     ",
  );
  console.log(
    "================================================================\n",
  );

  const vehiclesRes = await pool.query(
    "SELECT id, make, model, reference FROM vehicles;",
  );
  console.log(
    `Querying real images for ${vehiclesRes.rows.length} fleet vehicles...\n`,
  );

  let count = 0;

  for (const v of vehiclesRes.rows) {
    const oemPhotoUrl = await AutomotiveImageService.queryAutomotivePhoto(
      v.make,
      v.model,
    );

    await pool.query(
      `UPDATE vehicles 
       SET photos = $1, updated_at = NOW() 
       WHERE id = $2;`,
      [[oemPhotoUrl], v.id],
    );

    count++;
    console.log(
      `🚗 [${count}/${vehiclesRes.rows.length}] ${v.make} ${v.model} (${v.reference})`,
    );
    console.log(`   🔗 OEM Press Cutout: ${oemPhotoUrl}\n`);
  }

  console.log(
    `🎉 Successfully synced real OEM studio photography across PostgreSQL!`,
  );
  await pool.end();
}

syncRealOemPhotos().catch(console.error);
