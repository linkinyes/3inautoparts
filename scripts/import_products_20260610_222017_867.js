/**
 * 批量导入产品数据 - 事务版
 */
const { Pool } = require("pg");
const fs = require("fs");

const pool = new Pool({
  connectionString: "postgresql://marvis:EpC_2026_PlAtFoRm@localhost:5432/epc_platform?schema=public",
});

function normalizeOem(raw) {
  return raw.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

const VALID_GRADES = new Set(["GENUINE", "OEM_QUALITY", "AFTERMARKET", "ECONOMY", "USED"]);

function parseQualityGrade(v) {
  const upper = (v || "").toUpperCase();
  return VALID_GRADES.has(upper) ? upper : "AFTERMARKET";
}

async function main() {
  const dataPath = "/Users/Johndin/Library/Application Support/com.tencent.mac.marvis/MarvisData/User/oAN1i2Xq8RK2dQSPe3PH1HO97ruU/workspace/conv_19e68a2fe21_8c5e5da29795/temp/generated_products.json";
  const data = JSON.parse(fs.readFileSync(dataPath, "utf-8"));
  console.log(`JSON products: ${data.length}`);

  const existing = await pool.query("SELECT oem FROM products");
  const existingOems = new Set(existing.rows.map((r) => r.oem));
  const newProducts = data.filter((p) => !existingOems.has(p.oem));
  console.log(`New: ${newProducts.length}, Duplicates skipped: ${data.length - newProducts.length}`);

  if (newProducts.length === 0) {
    console.log("Nothing to import.");
    pool.end();
    return;
  }

  const BATCH = 100;
  let totalCreated = 0;
  let totalImages = 0;

  for (let i = 0; i < newProducts.length; i += BATCH) {
    const batch = newProducts.slice(i, i + BATCH);
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      for (const p of batch) {
        const result = await client.query(
          `INSERT INTO products (oem, oem_normalized, name, brand, category, quality_grade, weight_kg, moq, warranty_months)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           ON CONFLICT (oem) DO NOTHING
           RETURNING id`,
          [
            p.oem,
            normalizeOem(p.oem),
            p.name,
            p.brand || null,
            p.category || null,
            parseQualityGrade(p.qualityGrade),
            p.weightKg ?? null,
            p.moq ?? 1,
            p.warrantyMonths ?? null,
          ]
        );

        if (result.rows.length > 0) {
          totalCreated++;
          const productId = result.rows[0].id;

          if (p.images && p.images.length > 0) {
            for (let j = 0; j < p.images.length; j++) {
              await client.query(
                `INSERT INTO product_images (product_id, url, is_primary, sort_order)
                 VALUES ($1, $2, $3, $4)`,
                [productId, p.images[j], j === 0, j]
              );
              totalImages++;
            }
          }
        }
      }

      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      console.error(`Batch ${Math.floor(i / BATCH) + 1} failed:`, err.message);
    } finally {
      client.release();
    }

    console.log(
      `  Batch ${Math.floor(i / BATCH) + 1}/${Math.ceil(newProducts.length / BATCH)}: ` +
      `products ${totalCreated}, images ${totalImages}`
    );
  }

  console.log(`\nDone! Created ${totalCreated} products, ${totalImages} images.`);
  pool.end();
}

main().catch((e) => {
  console.error(e);
  pool.end();
  process.exit(1);
});
