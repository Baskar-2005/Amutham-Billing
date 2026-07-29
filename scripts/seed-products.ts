import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { productsTable } from "../lib/db/src/schema/products";

const { Pool } = pg;

const connectionString = process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL;
if (!connectionString) throw new Error("SUPABASE_DATABASE_URL must be set");

const pool = new Pool({ connectionString, ssl: { rejectUnauthorized: false } });
const db = drizzle(pool);

const products = [
  // Ground Chakkar / Spinners
  { name: "Deluxe Ground Chakkar (10 pcs)", category: "Ground Spinners", mrp: "120.00", sellingPrice: "95.00", gstPercent: "28", stock: 200, minStock: 20, unit: "box" },
  { name: "Flower Pot Small (5 pcs)", category: "Ground Spinners", mrp: "80.00", sellingPrice: "65.00", gstPercent: "28", stock: 300, minStock: 30, unit: "box" },
  { name: "Flower Pot Big (5 pcs)", category: "Ground Spinners", mrp: "150.00", sellingPrice: "120.00", gstPercent: "28", stock: 150, minStock: 15, unit: "box" },
  { name: "Coloured Chakkar (10 pcs)", category: "Ground Spinners", mrp: "100.00", sellingPrice: "80.00", gstPercent: "28", stock: 250, minStock: 25, unit: "box" },
  { name: "King Chakkar (5 pcs)", category: "Ground Spinners", mrp: "200.00", sellingPrice: "160.00", gstPercent: "28", stock: 100, minStock: 10, unit: "box" },

  // Rockets
  { name: "2 Sound Rocket (10 pcs)", category: "Rockets", mrp: "90.00", sellingPrice: "72.00", gstPercent: "28", stock: 400, minStock: 40, unit: "box" },
  { name: "Sky Shot Rocket (5 pcs)", category: "Rockets", mrp: "180.00", sellingPrice: "145.00", gstPercent: "28", stock: 180, minStock: 20, unit: "box" },
  { name: "Colour Rocket (10 pcs)", category: "Rockets", mrp: "130.00", sellingPrice: "105.00", gstPercent: "28", stock: 220, minStock: 20, unit: "box" },
  { name: "Whistling Rocket (10 pcs)", category: "Rockets", mrp: "110.00", sellingPrice: "88.00", gstPercent: "28", stock: 280, minStock: 25, unit: "box" },
  { name: "Bomb Rocket (5 pcs)", category: "Rockets", mrp: "250.00", sellingPrice: "200.00", gstPercent: "28", stock: 120, minStock: 12, unit: "box" },

  // Sparklers
  { name: "15cm Sparkler (25 pcs)", category: "Sparklers", mrp: "50.00", sellingPrice: "40.00", gstPercent: "28", stock: 600, minStock: 60, unit: "box" },
  { name: "30cm Sparkler (25 pcs)", category: "Sparklers", mrp: "90.00", sellingPrice: "72.00", gstPercent: "28", stock: 500, minStock: 50, unit: "box" },
  { name: "Golden Sparkler (25 pcs)", category: "Sparklers", mrp: "70.00", sellingPrice: "56.00", gstPercent: "28", stock: 550, minStock: 55, unit: "box" },
  { name: "Coloured Sparkler Assorted (25 pcs)", category: "Sparklers", mrp: "80.00", sellingPrice: "64.00", gstPercent: "28", stock: 450, minStock: 45, unit: "box" },
  { name: "Electric Sparkler (10 pcs)", category: "Sparklers", mrp: "60.00", sellingPrice: "48.00", gstPercent: "28", stock: 350, minStock: 35, unit: "box" },

  // Bombs / Crackers
  { name: "Atom Bomb (10 pcs)", category: "Bombs", mrp: "60.00", sellingPrice: "48.00", gstPercent: "28", stock: 500, minStock: 50, unit: "box" },
  { name: "Laxmi Bomb (10 pcs)", category: "Bombs", mrp: "50.00", sellingPrice: "40.00", gstPercent: "28", stock: 600, minStock: 60, unit: "box" },
  { name: "Electric Cracker (10 pcs)", category: "Bombs", mrp: "70.00", sellingPrice: "56.00", gstPercent: "28", stock: 400, minStock: 40, unit: "box" },
  { name: "Bijli Cracker (100 pcs)", category: "Bombs", mrp: "40.00", sellingPrice: "32.00", gstPercent: "28", stock: 700, minStock: 70, unit: "box" },
  { name: "Super Sound Bomb (5 pcs)", category: "Bombs", mrp: "120.00", sellingPrice: "96.00", gstPercent: "28", stock: 300, minStock: 30, unit: "box" },

  // Fancy Items
  { name: "Pencil (10 pcs)", category: "Fancy", mrp: "100.00", sellingPrice: "80.00", gstPercent: "28", stock: 250, minStock: 25, unit: "box" },
  { name: "Twinkling Star (5 pcs)", category: "Fancy", mrp: "150.00", sellingPrice: "120.00", gstPercent: "28", stock: 180, minStock: 18, unit: "box" },
  { name: "Butterfly (10 pcs)", category: "Fancy", mrp: "90.00", sellingPrice: "72.00", gstPercent: "28", stock: 220, minStock: 22, unit: "box" },
  { name: "Snake Tablet (10 pcs)", category: "Fancy", mrp: "30.00", sellingPrice: "24.00", gstPercent: "28", stock: 800, minStock: 80, unit: "box" },
  { name: "Red Candle (10 pcs)", category: "Fancy", mrp: "80.00", sellingPrice: "64.00", gstPercent: "28", stock: 300, minStock: 30, unit: "box" },

  // Fountains
  { name: "Mini Fountain (5 pcs)", category: "Fountains", mrp: "100.00", sellingPrice: "80.00", gstPercent: "28", stock: 200, minStock: 20, unit: "box" },
  { name: "Deluxe Fountain (3 pcs)", category: "Fountains", mrp: "200.00", sellingPrice: "160.00", gstPercent: "28", stock: 150, minStock: 15, unit: "box" },
  { name: "Rainbow Fountain (5 pcs)", category: "Fountains", mrp: "250.00", sellingPrice: "200.00", gstPercent: "28", stock: 120, minStock: 12, unit: "box" },
  { name: "Silver Fountain (5 pcs)", category: "Fountains", mrp: "180.00", sellingPrice: "144.00", gstPercent: "28", stock: 160, minStock: 16, unit: "box" },
  { name: "Gold Shower Fountain (3 pcs)", category: "Fountains", mrp: "300.00", sellingPrice: "240.00", gstPercent: "28", stock: 100, minStock: 10, unit: "box" },

  // Sky Shots / Aerial
  { name: "10 Shot Aerial Shell (1 pc)", category: "Aerial Shells", mrp: "300.00", sellingPrice: "240.00", gstPercent: "28", stock: 80, minStock: 8, unit: "piece" },
  { name: "25 Shot Aerial Shell (1 pc)", category: "Aerial Shells", mrp: "600.00", sellingPrice: "480.00", gstPercent: "28", stock: 60, minStock: 6, unit: "piece" },
  { name: "Star Shell (10 pcs)", category: "Aerial Shells", mrp: "350.00", sellingPrice: "280.00", gstPercent: "28", stock: 90, minStock: 9, unit: "box" },
  { name: "Colour Shell Assorted (5 pcs)", category: "Aerial Shells", mrp: "450.00", sellingPrice: "360.00", gstPercent: "28", stock: 70, minStock: 7, unit: "box" },
  { name: "Thunder King Shell (3 pcs)", category: "Aerial Shells", mrp: "500.00", sellingPrice: "400.00", gstPercent: "28", stock: 50, minStock: 5, unit: "box" },

  // Strings / Garlands
  { name: "1000 Wala Garland (1 pc)", category: "Garlands", mrp: "150.00", sellingPrice: "120.00", gstPercent: "28", stock: 300, minStock: 30, unit: "piece" },
  { name: "2000 Wala Garland (1 pc)", category: "Garlands", mrp: "250.00", sellingPrice: "200.00", gstPercent: "28", stock: 200, minStock: 20, unit: "piece" },
  { name: "5000 Wala Garland (1 pc)", category: "Garlands", mrp: "550.00", sellingPrice: "440.00", gstPercent: "28", stock: 100, minStock: 10, unit: "piece" },
  { name: "Bijli Garland 1000 (1 pc)", category: "Garlands", mrp: "100.00", sellingPrice: "80.00", gstPercent: "28", stock: 350, minStock: 35, unit: "piece" },
  { name: "Deluxe Garland 500 (1 pc)", category: "Garlands", mrp: "80.00", sellingPrice: "64.00", gstPercent: "28", stock: 400, minStock: 40, unit: "piece" },

  // Gift Boxes / Combo Packs
  { name: "Diwali Starter Pack (1 set)", category: "Gift Packs", mrp: "500.00", sellingPrice: "400.00", gstPercent: "28", stock: 100, minStock: 10, unit: "set" },
  { name: "Family Diwali Combo (1 set)", category: "Gift Packs", mrp: "1000.00", sellingPrice: "800.00", gstPercent: "28", stock: 75, minStock: 8, unit: "set" },
  { name: "Premium Diwali Box (1 set)", category: "Gift Packs", mrp: "2000.00", sellingPrice: "1600.00", gstPercent: "28", stock: 50, minStock: 5, unit: "set" },
  { name: "Kids Cracker Set (1 set)", category: "Gift Packs", mrp: "300.00", sellingPrice: "240.00", gstPercent: "28", stock: 120, minStock: 12, unit: "set" },
  { name: "Grand Celebration Box (1 set)", category: "Gift Packs", mrp: "5000.00", sellingPrice: "4000.00", gstPercent: "28", stock: 25, minStock: 3, unit: "set" },

  // Wires & Accessories
  { name: "Safety Fuse Wire (10 mtrs)", category: "Accessories", mrp: "20.00", sellingPrice: "16.00", gstPercent: "18", stock: 1000, minStock: 100, unit: "piece" },
  { name: "Agarbathi Lighter Pack (1 pc)", category: "Accessories", mrp: "30.00", sellingPrice: "25.00", gstPercent: "18", stock: 500, minStock: 50, unit: "piece" },
  { name: "Cracker Storage Box (1 pc)", category: "Accessories", mrp: "150.00", sellingPrice: "120.00", gstPercent: "18", stock: 80, minStock: 8, unit: "piece" },
  { name: "Multi-Colour Taper (10 pcs)", category: "Accessories", mrp: "25.00", sellingPrice: "20.00", gstPercent: "18", stock: 600, minStock: 60, unit: "box" },
  { name: "Fire Safety Bucket (1 pc)", category: "Accessories", mrp: "200.00", sellingPrice: "160.00", gstPercent: "18", stock: 60, minStock: 6, unit: "piece" },
];

async function main() {
  console.log(`Inserting ${products.length} products...`);
  await db.insert(productsTable).values(products);
  console.log("Done!");
  await pool.end();
}

main().catch((err) => { console.error(err); process.exit(1); });
