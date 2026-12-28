import { createClient } from 'npm:@supabase/supabase-js@2.121.0'

const apiUrl = Deno.env.get('SUPABASE_URL')!
const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}')
const secretKey = secretKeys.default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const admin = createClient(apiUrl, secretKey, { auth: { persistSession: false } })
const families = new Set([
  'Aplosporellaceae', 'Botryosphaeriaceae', 'Melanopsaceae',
  'Phyllostictaceae', 'Planistromellaceae', 'Saccharataceae'
])
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store'
}

function reply(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: cors })
}

async function hashToken(token: string) {
  const bytes = new TextEncoder().encode(token)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')
}

async function verifyReviewToken(token: unknown) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return false
  const hash = await hashToken(token)
  const { data, error } = await admin.from('review_links')
    .select('token_hash').eq('token_hash', hash).is('revoked_at', null).maybeSingle()
  if (error) throw error
  return !!data
}

async function verifyAdmin(req: Request) {
  const jwt = req.headers.get('authorization')?.replace(/^Bearer /i, '')
  if (!jwt) return null
  const { data: auth, error } = await admin.auth.getUser(jwt)
  if (error || !auth.user) return null
  const { data } = await admin.from('members').select('role').eq('id', auth.user.id).maybeSingle()
  return data?.role === 'admin' ? auth.user.id : null
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405)
  let body: Record<string, unknown>
  try { body = await req.json() } catch { return reply({ error: 'Invalid JSON' }, 400) }

  try {
    if (body.action === 'admin-status' || body.action === 'admin-create' || body.action === 'admin-revoke') {
      const userId = await verifyAdmin(req)
      if (!userId) return reply({ error: 'Unauthorized' }, 401)
      if (body.action === 'admin-status') {
        const { count, error } = await admin.from('review_links')
          .select('*', { count: 'exact', head: true }).is('revoked_at', null)
        if (error) throw error
        return reply({ active: (count ?? 0) > 0 })
      }
      if (body.action === 'admin-revoke') {
        const { error } = await admin.from('review_links')
          .update({ revoked_at: new Date().toISOString() }).is('revoked_at', null)
        if (error) throw error
        return reply({ active: false })
      }
      const bytes = crypto.getRandomValues(new Uint8Array(32))
      const token = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
      const tokenHash = await hashToken(token)
      const { error: revokeError } = await admin.from('review_links')
        .update({ revoked_at: new Date().toISOString() }).is('revoked_at', null)
      if (revokeError) throw revokeError
      const { error: insertError } = await admin.from('review_links')
        .insert({ token_hash: tokenHash, created_by: userId })
      if (insertError) throw insertError
      return reply({ active: true, token })
    }

    if (!await verifyReviewToken(body.token)) return reply({ error: 'Invalid or revoked review link' }, 401)

    if (body.action === 'list') {
      const [samplesResult, reviewsResult] = await Promise.all([
        admin.from('samples').select('id,sample_code,photo_1_path,photo_2_path,created_at').order('created_at', { ascending: false }),
        admin.from('reviews').select('sample_id,decision,family,note,updated_at')
      ])
      if (samplesResult.error) throw samplesResult.error
      if (reviewsResult.error) throw reviewsResult.error
      const paths = (samplesResult.data ?? []).flatMap(s => [s.photo_1_path, s.photo_2_path])
      const signed = await Promise.all(paths.map(async path => {
        const { data, error } = await admin.storage.from('sample-photos').createSignedUrl(path, 600)
        if (error) return [path, ''] as const
        return [path, data.signedUrl] as const
      }))
      return reply({ samples: samplesResult.data ?? [], reviews: reviewsResult.data ?? [], photoUrls: Object.fromEntries(signed) })
    }

    if (body.action === 'save') {
      const sampleId = body.sample_id
      const decision = body.decision
      const note = body.note
      const family = decision === 'no' ? null : body.family || null
      if (typeof sampleId !== 'string' || !/^[a-f0-9-]{36}$/i.test(sampleId) ||
          !['yes', 'no', 'maybe'].includes(String(decision)) ||
          typeof note !== 'string' || note.length > 5000 ||
          (family !== null && (typeof family !== 'string' || !families.has(family)))) {
        return reply({ error: 'Invalid review' }, 400)
      }
      const { error } = await admin.from('reviews').upsert({
        sample_id: sampleId, reviewer_id: null, review_source: 'link', decision,
        family, note: note.trim(), updated_at: new Date().toISOString()
      }, { onConflict: 'sample_id' })
      if (error) throw error
      return reply({ saved: true })
    }
    return reply({ error: 'Unknown action' }, 400)
  } catch (error) {
    console.error('review-access request failed', error)
    return reply({ error: 'Request failed' }, 500)
  }
})

