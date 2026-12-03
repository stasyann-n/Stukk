import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runnerImport } from 'vite'

const projectUrl = 'https://stukk-api-test.invalid'
const appUrl = 'https://stukk-ui-test.invalid'
const user = { id: '00000000-0000-4000-8000-000000000001', email: 'student@example.test',
  email_confirmed_at: '2026-12-03T00:00:00Z', aud: 'authenticated' }
const publicUser = { id: user.id, email: user.email, emailConfirmed: true }
const token = { access_token: 'test-access', refresh_token: 'test-refresh', expires_in: 3600, token_type: 'bearer', user }
const profile = {
  id: user.id, display_name: 'Тест', university_id: '41',
  study_city_id: 'UA01020050010045207', target_city_id: 'UA01020210010017308',
  onboarding_completed: true, created_at: '2026-12-03T00:00:00Z', updated_at: '2026-12-03T00:00:00Z',
}
const credentials = { email: ' ' + user.email + ' ', password: 'test-password' }
const ok = (data) => ({ ok: true, data })
const codeOf = (result) => result.error?.code
const nextTurn = () => new Promise((resolve) => setTimeout(resolve, 10))

test('frontend API with the Supabase SDK and simulated HTTP responses', async (t) => {
  const env = {
    VITE_SUPABASE_URL: projectUrl, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
    VITE_AUTH_CONFIRMATION_PATH: '', VITE_AUTH_RECOVERY_PATH: '/custom-reset',
  }
  for (const [name, value] of Object.entries(env)) {
    const previous = process.env[name]
    process.env[name] = value
    t.after(() => { if (previous === undefined) delete process.env[name]; else process.env[name] = previous })
  }

  let currentUrl = new URL('/auth-test.html', appUrl)
  t.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input instanceof Request ? input.url : input)
    const headers = new Headers(options.headers)
    const method = options.method ?? 'GET'
    const body = options.body ? JSON.parse(options.body) : undefined
    const json = (value, status = 200) => new Response(JSON.stringify(value), {
      status, headers: { 'content-type': 'application/json', 'x-supabase-api-version': '2024-01-01' },
    })

    // No test request can reach the real project.
    if (url.origin !== projectUrl) throw new Error('Unexpected network destination')
    calls.push({ path: url.pathname, query: url.searchParams, method, body, headers })
    if (url.pathname === '/auth/v1/signup') return json({ user })
    if (url.pathname === '/auth/v1/recover') return json({})
    if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'pkce') {
      return body.auth_code === 'recovery-code' && body.code_verifier
        ? json(token)
        : json({ code: 'flow_state_not_found' }, 400)
    }
    if (url.pathname === '/auth/v1/token') {
      return body.password === credentials.password ? json(token) : json({ code: 'invalid_credentials' }, 400)
    }
    if (url.pathname === '/auth/v1/logout') return new Response(null, { status: 204 })
    if (url.pathname === '/auth/v1/user') return json(user)
    if (url.pathname === '/rest/v1/profiles') {
      if (profileFailure) return json({ code: profileFailure }, 400)
      if (method === 'PATCH') {
        if (body.target_city_id === null && body.onboarding_completed === true) return json({ code: '23514' }, 400)
        return json({ ...profile, ...body, onboarding_completed: body.target_city_id === null ? false : profile.onboarding_completed })
      }
      return json(profile)
    }
    return json({ code: 'unexpected' }, 500)
  })
  const calls = []
  let profileFailure
  const previousWindow = globalThis.window
  globalThis.window = {
    get location() { return currentUrl },
    history: { replaceState(_state, _title, path) { currentUrl = new URL(path, appUrl) } },
  }
  t.after(() => { if (previousWindow === undefined) delete globalThis.window; else globalThis.window = previousWindow })

  const { module: { auth, profiles } } = await runnerImport('/tests/fixtures/frontend-api.ts')

  await t.test('empty session and cancelled profile read', async () => {
    assert.deepEqual(await auth.getCurrentUser(), ok(null))
    assert.equal(codeOf(await profiles.getProfile()), 'unauthenticated')
    assert.equal(codeOf(await profiles.updateProfile({ display_name: 'Тест' })), 'unauthenticated')
    assert.equal(codeOf(await profiles.getProfile({ signal: AbortSignal.abort() })), 'aborted')
    assert.equal(codeOf(await auth.updatePassword({ password: 'new-password' })), 'unauthenticated')
  })

  await t.test('signup uses the test redirect and sign-in exposes only public user data', async () => {
    assert.deepEqual(await auth.signUp(credentials), ok({ status: 'confirmation_required' }))
    assert.equal(calls.at(-1).query.get('redirect_to'), appUrl + '/auth-test.html')
    assert.equal(calls.at(-1).body.email, user.email)
    assert.equal(codeOf(await auth.signIn({ ...credentials, password: 'wrong' })), 'invalid_credentials')
    assert.deepEqual(await auth.signIn(credentials), ok(publicUser))
    assert.deepEqual(await auth.getCurrentUser(), ok(publicUser))
  })

  await t.test('profile access uses the current user and PATCH sends only editable changes', async () => {
    assert.deepEqual(await profiles.getProfile(), ok(profile))
    assert.equal(calls.at(-1).query.get('id'), 'eq.' + user.id)
    assert.equal(calls.at(-1).headers.get('authorization'), 'Bearer ' + token.access_token)
    const updated = await profiles.updateProfile({ display_name: ' Нове ', target_city_id: null, id: 'foreign' })
    assert.deepEqual(calls.at(-1).body, { display_name: 'Нове', target_city_id: null })
    assert.equal(calls.at(-1).query.get('id'), 'eq.' + user.id)
    assert.deepEqual(updated, ok({ ...profile, display_name: 'Нове', target_city_id: null, onboarding_completed: false }))
    const beforeAccountSwitch = calls.filter(({ method }) => method === 'PATCH').length
    const stale = await profiles.updateProfile({ display_name: 'Чернетка іншого акаунта' }, {
      expectedUser: { ...publicUser, id: '00000000-0000-4000-8000-000000000002' },
    })
    assert.equal(codeOf(stale), 'unauthenticated')
    assert.equal(calls.filter(({ method }) => method === 'PATCH').length, beforeAccountSwitch)
    assert.equal(codeOf(await profiles.updateProfile({})), 'validation')
    assert.equal(codeOf(await profiles.updateProfile({ target_city_id: null, onboarding_completed: true })), 'validation')
    profileFailure = 'PGRST116'
    assert.equal(codeOf(await profiles.getProfile()), 'profile_not_found')
    profileFailure = '42501'
    assert.equal(codeOf(await profiles.getProfile()), 'forbidden')
    profileFailure = undefined
  })

  await t.test('typed subscription, recovery callback, replay and password update', async () => {
    const events = []
    const subscription = auth.subscribeToAuthChanges((change) => events.push(change))
    assert.equal(subscription.ok, true)
    await nextTurn()
    assert.deepEqual(events[0], { event: 'INITIAL_SESSION', user: publicUser })
    assert.deepEqual(await auth.signOut(), ok(null))
    assert.equal(calls.at(-1).query.get('scope'), 'local')
    await nextTurn()
    assert.deepEqual(events.at(-1), { event: 'SIGNED_OUT', user: null })

    assert.deepEqual(await auth.resetPassword({ email: user.email }), ok(null))
    assert.equal(calls.at(-1).query.get('redirect_to'), appUrl + '/custom-reset')
    assert.ok(calls.at(-1).body.code_challenge)
    currentUrl = new URL('/custom-reset?code=recovery-code&keep=1', appUrl)
    const first = auth.handleAuthCallback()
    assert.equal(auth.handleAuthCallback(), first)
    assert.deepEqual(await first, ok({ status: 'password_recovery', user: publicUser }))
    assert.equal(currentUrl.href, appUrl + '/custom-reset?keep=1')
    await nextTurn()
    assert.deepEqual(events.at(-1), { event: 'PASSWORD_RECOVERY', user: publicUser })
    assert.deepEqual(await auth.handleAuthCallback(), ok({ status: 'no_callback' }))
    currentUrl = new URL('/custom-reset?code=recovery-code', appUrl)
    assert.equal(codeOf(await auth.handleAuthCallback()), 'invalid_callback')
    currentUrl = new URL('/custom-reset#error_code=otp_expired', appUrl)
    assert.equal(codeOf(await auth.handleAuthCallback()), 'invalid_callback')
    assert.equal(currentUrl.hash, '')
    const beforeImplicit = calls.length
    currentUrl = new URL('/custom-reset?access_token=unsupported&refresh_token=unsupported&type=recovery&keep=1', appUrl)
    assert.equal(codeOf(await auth.handleAuthCallback()), 'invalid_callback')
    assert.equal(currentUrl.href, appUrl + '/custom-reset?keep=1')
    assert.equal(calls.length, beforeImplicit)
    assert.deepEqual(await auth.updatePassword({ password: 'new-password' }), ok(null))
    assert.equal(calls.at(-1).body.password, 'new-password')
    assert.equal(calls.at(-1).method, 'PUT')

    subscription.data()
    const count = events.length
    assert.deepEqual(await auth.signOut(), ok(null))
    await nextTurn()
    assert.equal(events.length, count)
  })
})
