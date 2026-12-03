import { pool } from "../config/db";
import { AutomotiveImageService } from "../modules/catalog/automotive-image.service";

async function syncAllVehicles() {
  console.log(
    "================================================================",
  );
  console.log(
    "   UPDATING POSTGRESQL FLEET WITH PIPELINE STUDIO ASSETS        ",
  );
  console.log(
    "================================================================\n",
  );

  const vehiclesRes = await pool.query(
    "SELECT id, make, model, reference FROM vehicles;",
  );
  console.log(`Syncing ${vehiclesRes.rows.length} fleet vehicles...\n`);

  let count = 0;

  for (const v of vehiclesRes.rows) {
    const photoUrl = await AutomotiveImageService.queryAutomotivePhoto(
      v.make,
      v.model,
    );

    await pool.query(
      `UPDATE vehicles 
       SET photos = $1, updated_at = NOW() 
       WHERE id = $2;`,
      [[photoUrl], v.id],
    );

    count++;
    console.log(
      `🚗 [${count}/${vehiclesRes.rows.length}] ${v.make} ${v.model} (${v.reference})`,
    );
    console.log(`   🔗 Asset URL: ${photoUrl}\n`);
  }

  console.log(
    `🎉 All ${count} vehicles now point to pristine, self-hosted studio photography!`,
  );
  await pool.end();
}

syncAllVehicles().catch(console.error);
