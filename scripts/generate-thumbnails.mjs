import { appendFile, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const errorLogPath = path.join(projectRoot, "thumbnail-errors.log");
const bucket = "product-images";
const pageSize = 1000;
const concurrency = 5;

function parseArguments(args) {
  let dryRun = false;
  let limit = null;

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg === "--limit") {
      const value = Number(args[index + 1]);
      if (!Number.isInteger(value) || value <= 0) {
        throw new Error("--limit must be followed by a positive integer.");
      }
      limit = value;
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return { dryRun, limit };
}

async function loadLocalEnv() {
  for (const fileName of [".env.local", ".env"]) {
    let contents;
    try {
      contents = await readFile(path.join(projectRoot, fileName), "utf8");
    } catch (error) {
      if (error?.code === "ENOENT") continue;
      throw error;
    }

    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(
        /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/,
      );
      if (!match || match[1] in process.env) continue;

      let value = match[2];
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      process.env[match[1]] = value;
    }
  }
}

function getThumbnailPath(originalPath) {
  const slashIndex = originalPath.lastIndexOf("/");
  const extensionIndex = originalPath.lastIndexOf(".");
  if (extensionIndex <= slashIndex) {
    throw new Error("The original storage path has no file extension.");
  }
  return `thumbs/${originalPath.slice(0, extensionIndex)}.webp`;
}

function getStoragePath(imageUrl, supabaseUrl) {
  const image = new URL(imageUrl);
  const project = new URL(supabaseUrl);
  const prefix = `/storage/v1/object/public/${bucket}/`;
  if (image.origin !== project.origin || !image.pathname.startsWith(prefix)) {
    throw new Error("Image URL does not match the public product-images bucket.");
  }

  const objectPath = decodeURIComponent(image.pathname.slice(prefix.length));
  if (
    !objectPath ||
    objectPath.startsWith("/") ||
    objectPath.split("/").some((part) => part === "." || part === "..")
  ) {
    throw new Error("Image URL contains an invalid storage path.");
  }
  return objectPath;
}

function formatFailure(productId, objectPath, error) {
  const message = error instanceof Error ? error.message : String(error);
  return `${new Date().toISOString()} product=${productId} path=${objectPath} error=${message}`;
}

async function appendFailures(failures) {
  if (failures.length === 0) return;
  await appendFile(errorLogPath, `${failures.join("\n")}\n`, "utf8");
}

async function fetchProducts(supabase, limit) {
  const products = [];
  let offset = 0;

  while (limit === null || products.length < limit) {
    const requested = limit === null ? pageSize : Math.min(pageSize, limit - products.length);
    const { data, error } = await supabase
      .from("products")
      .select("id,image_url")
      .not("image_url", "is", null)
      .neq("image_url", "")
      .order("id", { ascending: true })
      .range(offset, offset + requested - 1);

    if (error) throw new Error(`Could not fetch products: ${error.message}`);
    const page = data ?? [];
    products.push(...page);
    if (page.length < requested) break;
    offset += page.length;
  }

  return products;
}

async function listExistingThumbnails(storage, jobs) {
  const existing = new Set();
  const directories = new Set(
    jobs.map(({ thumbnailPath }) => thumbnailPath.slice(0, thumbnailPath.lastIndexOf("/"))),
  );

  for (const directory of directories) {
    let offset = 0;
    while (true) {
      const { data, error } = await storage
        .from(bucket)
        .list(directory, {
          limit: pageSize,
          offset,
          sortBy: { column: "name", order: "asc" },
        });
      if (error) {
        throw new Error(
          `Could not check existing thumbnails in ${directory}: ${error.message}`,
        );
      }

      const entries = data ?? [];
      for (const entry of entries) {
        if (entry.id && entry.name) {
          existing.add(`${directory}/${entry.name}`);
        }
      }
      if (entries.length < pageSize) break;
      offset += entries.length;
    }
  }

  return existing;
}

async function main() {
  const { dryRun, limit } = parseArguments(process.argv.slice(2));
  await loadLocalEnv();

  const supabaseUrl =
    process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl) {
    throw new Error("Set SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL in local .env.");
  }
  if (!serviceRoleKey) {
    throw new Error("Set SUPABASE_SERVICE_ROLE_KEY in local .env.");
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const products = await fetchProducts(supabase, limit);
  const jobs = [];
  const failures = [];
  const seenPaths = new Set();

  for (const product of products) {
    try {
      const originalPath = getStoragePath(product.image_url, supabaseUrl);
      if (seenPaths.has(originalPath)) continue;
      seenPaths.add(originalPath);
      jobs.push({
        productId: product.id,
        originalPath,
        thumbnailPath: getThumbnailPath(originalPath),
      });
    } catch (error) {
      failures.push(formatFailure(product.id, product.image_url, error));
    }
  }

  const storage = supabase.storage;
  const existing = await listExistingThumbnails(storage, jobs);
  let processed = 0;
  let uploaded = 0;
  let skipped = 0;
  let planned = 0;
  let cursor = 0;

  async function processJob(job) {
    if (existing.has(job.thumbnailPath)) {
      skipped += 1;
      return;
    }

    if (dryRun) {
      planned += 1;
      console.log(
        `DRY RUN product=${job.productId}: ${job.originalPath} -> ${job.thumbnailPath}`,
      );
      return;
    }

    try {
      const { data, error } = await storage
        .from(bucket)
        .download(job.originalPath);
      if (error) throw new Error(`Download failed: ${error.message}`);
      if (!data) throw new Error("Download returned no image data.");

      const original = Buffer.from(await data.arrayBuffer());
      const thumbnail = await sharp(original)
        .resize({ width: 240, withoutEnlargement: true })
        .webp({ quality: 72 })
        .toBuffer();
      const { error: uploadError } = await storage
        .from(bucket)
        .upload(job.thumbnailPath, thumbnail, {
          contentType: "image/webp",
          cacheControl: "31536000",
          upsert: false,
        });
      if (uploadError) {
        throw new Error(`Upload failed: ${uploadError.message}`);
      }
      uploaded += 1;
    } catch (error) {
      failures.push(formatFailure(job.productId, job.originalPath, error));
    }
  }

  async function worker() {
    while (true) {
      const jobIndex = cursor;
      cursor += 1;
      if (jobIndex >= jobs.length) return;

      await processJob(jobs[jobIndex]);
      processed += 1;
      if (processed % 100 === 0) {
        console.log(`Processed ${processed}/${jobs.length} images.`);
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, jobs.length) }, () => worker()),
  );
  await appendFailures(failures);

  console.log(
    `Finished ${processed}/${jobs.length}: uploaded=${uploaded}, already-existing=${skipped}, dry-run-planned=${planned}, failed=${failures.length}.`,
  );
  if (failures.length > 0) {
    console.error(`Details written to ${errorLogPath}.`);
    process.exitCode = 1;
  }
}

main().catch(async (error) => {
  const failure = formatFailure("script", "-", error);
  console.error(failure);
  try {
    await appendFailures([failure]);
  } catch (logError) {
    console.error(
      `Could not write ${errorLogPath}: ${
        logError instanceof Error ? logError.message : String(logError)
      }`,
    );
  }
  process.exitCode = 1;
});
