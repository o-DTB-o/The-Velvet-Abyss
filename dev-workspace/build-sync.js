const repository = 'https://raw.githubusercontent.com/o-DTB-o/The-Velvet-Abyss/main/';
const storageKey = 'builds/github-approved';
const maximumBytes = 8 * 1024 * 1024;
export const baseline = { version: 'V14', title: 'Countermeasure Protocol', sequence: 14 };

function validBuild(value) {
  return value && Number.isSafeInteger(value.sequence) && value.sequence >= baseline.sequence
    && typeof value.version === 'string' && /^V[0-9][A-Za-z0-9.-]{0,23}$/.test(value.version)
    && typeof value.title === 'string' && value.title.trim() && value.title.length <= 100
    && typeof value.sha256 === 'string' && /^[0-9a-f]{64}$/.test(value.sha256);
}

async function readBounded(response, limit) {
  if (!response.ok || !response.body || Number(response.headers.get('content-length')) > limit) {
    throw new Error('GitHub returned an unavailable or oversized build.');
  }
  const bytes = await new Response(response.body.pipeThrough(new TransformStream({
    start() { this.length = 0; },
    transform(chunk, controller) {
      this.length += chunk.byteLength;
      if (this.length > limit) throw new Error('Game build exceeds its size limit.');
      controller.enqueue(chunk);
    },
  }))).arrayBuffer();
  return bytes;
}

function storedBuild(object) {
  if (!object) return null;
  const data = { ...object.customMetadata, sequence: Number(object.customMetadata?.sequence) };
  return validBuild(data) ? data : null;
}

export async function resolveBuild(env, bundledBytes, includeBody = false, fetchSource = fetch) {
  let metadata = baseline;
  try {
    const savedObject = await env.BUCKET.head(storageKey);
    const saved = storedBuild(savedObject);
    if (saved) metadata = saved;
    const networkOptions = { signal: AbortSignal.timeout(4000), redirect: 'error' };
    const manifestResponse = await fetchSource(repository + 'build.json', networkOptions);
    const manifestBytes = await readBounded(manifestResponse, 4096);
    const candidate = JSON.parse(new TextDecoder().decode(manifestBytes));
    if (!validBuild(candidate)) throw new Error('The approved build manifest is invalid.');
    if (saved && candidate.sequence <= saved.sequence) {
      if (candidate.sequence === saved.sequence && candidate.sha256 !== saved.sha256) {
        throw new Error('The build sequence was reused with different game bytes.');
      }
    } else {
      const source = await fetchSource(repository + 'The%20Velvet%20Abyss.html', networkOptions);
      const bytes = await readBounded(source, maximumBytes);
      const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), byte => byte.toString(16).padStart(2, '0')).join('');
      if (digest !== candidate.sha256 || !/^\s*<!doctype html>/i.test(new TextDecoder().decode(bytes.slice(0, 128)))) {
        throw new Error('Game bytes do not match the approved manifest.');
      }
      const customMetadata = { version: candidate.version, title: candidate.title, sequence: String(candidate.sequence), sha256: digest };
      const written = await env.BUCKET.put(storageKey, bytes, {
        customMetadata,
        onlyIf: savedObject ? { etagMatches: savedObject.etag } : { etagDoesNotMatch: '*' },
      });
      if (written) return { manifest: candidate, bytes: includeBody ? bytes : undefined, sync: 'current' };
      metadata = storedBuild(await env.BUCKET.head(storageKey)) || metadata;
    }
    return await readCached(env, metadata, bundledBytes, includeBody, 'current');
  } catch {
    return await readCached(env, metadata, bundledBytes, includeBody, 'fallback');
  }
}

async function readCached(env, metadata, bundledBytes, includeBody, sync) {
  if (!includeBody) return { manifest: metadata, sync };
  if (metadata !== baseline) {
    try {
      const cached = await env.BUCKET.get(storageKey);
      const manifest = storedBuild(cached);
      if (manifest) return { manifest, bytes: await cached.arrayBuffer(), sync };
    } catch {
      // The bundled build is always available if remote storage is unavailable.
    }
  }
  return { manifest: baseline, bytes: bundledBytes(), sync: 'fallback' };
}
