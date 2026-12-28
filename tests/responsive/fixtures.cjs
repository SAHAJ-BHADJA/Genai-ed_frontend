// Browser-only fixture transport. No real accounts, provider calls or DB writes.
const ids = {
  user: '10000000-0000-4000-8000-000000000001',
  course: '20000000-0000-4000-8000-000000000001',
  chat: '30000000-0000-4000-8000-000000000001',
};
const models = ['gpt-6-sol', 'gpt-6-luna', 'gemini-3.8-flash'];
const stamp = '2026-12-28T12:00:00Z';
const longText =
  'Evidence-informed learning: compare explanations, check original sources, and protect private information. ';
const answer = `## Responsive answer\n\n${longText.repeat(8)}\n\n\`\`\`typescript\nconst intentionallyLongIdentifier = "${'long_value_'.repeat(45)}";\n\`\`\`\n\n| Model | Evidence | Notes |\n|---|---|---|\n| Example | ${longText} | Verify independently |`;

async function fixtures(
  context,
  role = 'student',
  authenticated = true,
  empty = false
) {
  const user = {
    id: ids.user,
    email: 'responsive-layout@qa.example.invalid',
    aud: 'authenticated',
    role: 'authenticated',
    app_metadata: {},
    user_metadata: {},
    created_at: stamp,
  };
  const session = {
    access_token: 'browser-fixture-token-not-valid-on-any-server',
    refresh_token: 'browser-fixture-refresh',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user,
  };
  const profile = {
    ...user,
    first_name: 'Alexandria',
    last_name: 'Responsive Layout Review',
    role,
    roles: role === 'educator' ? ['educator', 'student'] : ['student'],
  };
  const course = {
    id: ids.course,
    educator_id: ids.user,
    course_number: 'DEMO 101',
    title:
      'Responsible AI, Evidence and Critical Thinking for Students and Educators',
    instructor_name: 'Alexandria Responsive Layout Review',
    semester: 'Spring 2027',
    student_count: 42,
    created_at: stamp,
  };
  const lecture = {
    id: 'lecture-fixture',
    title: 'Understanding AI with long source titles and detailed explanations',
    creator_role: role,
    creator_user_id: ids.user,
    educator_id: ids.user,
    status: 'completed',
    created_at: stamp,
    lecture_courses: [{ course_id: ids.course, courses: course }],
  };
  let detail = {
    conversation: {
      id: ids.chat,
      title:
        'Comparing evidence and independent sources in a saved conversation',
      userRole: role,
      settings: { responseModelIds: models },
      messageCount: 2,
      updatedAt: stamp,
      createdAt: stamp,
    },
    messages: [],
    runs: [],
  };
  let conversations = empty
    ? []
    : [
        detail.conversation,
        ...Array.from({ length: 6 }, (_, index) => ({
          ...detail.conversation,
          id: `older-${index}`,
          title: `Older source review ${index + 1}`,
        })),
      ];
  const requests = [],
    unexpected = [];
  await context.addInitScript(
    ({ session, authenticated }) => {
      if (authenticated && !localStorage.getItem('layout-signed-out'))
        localStorage.setItem(
          'sb-responsive-auth-token',
          JSON.stringify(session)
        );
      sessionStorage.setItem(
        'genai:model-warmup:last-success-at',
        String(Date.now())
      );
    },
    { session, authenticated }
  );
  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.protocol === 'blob:' || url.protocol === 'data:')
      return route.continue();
    if (
      ['127.0.0.1', 'localhost'].includes(url.hostname) &&
      url.port !== '18080'
    )
      return route.continue();
    const json = (value, status = 200) =>
      route.fulfill({
        status,
        headers: { 'access-control-allow-origin': '*' },
        contentType: 'application/json',
        body: JSON.stringify(value),
      });
    if (url.hostname === 'scribehow.com')
      return route.fulfill({
        contentType: 'text/html',
        body: '<h1>External tutorial layout fixture</h1>',
      });
    requests.push({ method: request.method(), path: url.pathname });
    if (request.method() === 'OPTIONS')
      return route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': '*',
        },
      });
    if (url.pathname.startsWith('/auth/v1/')) {
      if (url.pathname.endsWith('/authorize'))
        return route.fulfill({
          contentType: 'text/html',
          body: '<h1>OAuth handoff fixture</h1>',
        });
      if (url.pathname.endsWith('/user')) return json(user);
      if (url.pathname.endsWith('/token')) {
        if (request.postDataJSON()?.password === 'wrong-password')
          return json(
            {
              error: 'invalid_grant',
              error_description: 'Invalid login credentials',
              msg: 'Invalid login credentials',
            },
            400
          );
        return json(session);
      }
      if (url.pathname.endsWith('/logout')) return json({});
    }
    if (url.pathname.startsWith('/rest/v1/')) {
      const table = url.pathname.split('/').pop();
      const data =
        table === 'profiles'
          ? [profile]
          : empty
            ? []
            : table === 'courses'
              ? [course]
              : table === 'course_students'
                ? [
                    {
                      id: 'enrollment',
                      course_id: ids.course,
                      student_id: ids.user,
                      email: user.email,
                    },
                  ]
                : table === 'lectures'
                  ? [lecture]
                  : [];
      return json(
        request.headers().accept?.includes('application/vnd.pgrst.object+json')
          ? data[0] || null
          : data
      );
    }
    if (url.pathname.startsWith('/storage/'))
      return route.fulfill({ status: 204 });
    if (url.pathname === '/api/demo-course/provision')
      return json({ skipped: true, reason: 'isolated browser fixture' });
    if (url.pathname === '/api/student/private-quizzes')
      return json({
        quizzes: empty
          ? []
          : [
              {
                id: 'private-quiz',
                quizName:
                  'Practice quiz with detailed short-answer explanations',
                courseNumber: 'DEMO 101',
                courseTitle: course.title,
                questionCount: 10,
                attemptCount: 1,
                lastScorePercent: 83,
                createdAt: stamp,
              },
            ],
      });
    if (url.pathname === '/api/auth/google/verify-code')
      return json({
        requiresAccessCode: false,
        redirectTo: `/${role}/dashboard`,
      });
    const base = '/api/llm-playground';
    const path = url.pathname.replace(base, '');
    if (path === '/warmup') return json({ failed: [] });
    if (path === '/models') return json({ modelIds: models });
    if (path === '/conversations' && request.method() === 'GET')
      return json({ conversations });
    if (path === '/conversations' && request.method() === 'POST') {
      detail = {
        conversation: {
          ...detail.conversation,
          ...request.postDataJSON(),
          id: ids.chat,
        },
        messages: [],
        runs: [],
      };
      conversations = [
        detail.conversation,
        ...conversations.filter((item) => item.id !== ids.chat),
      ];
      return json(detail);
    }
    if (
      path === `/conversations/${ids.chat}` &&
      request.method() === 'DELETE'
    ) {
      conversations = [];
      return json({ ok: true });
    }
    if (path === `/conversations/${ids.chat}`) return json(detail);
    if (path.endsWith('/stream')) {
      const input = request.postDataJSON();
      const runId = `run-${detail.runs.length + 1}`;
      const run = {
        id: runId,
        conversationId: ids.chat,
        mode: 'compare',
        status: 'succeeded',
        prompt: input.prompt || '',
        createdAt: stamp,
        outputs: [],
        judgements: [],
      };
      if (path.endsWith('/respond/stream')) {
        const selected = input.modelIds || models;
        run.mode = selected.length === 1 ? 'single' : 'compare';
        run.outputs = selected.map((modelId) => ({
          id: `out-${runId}-${modelId}`,
          runId,
          modelId,
          text: answer,
          latencyMs: 1200,
        }));
      } else if (path.endsWith('/evaluate/stream')) {
        run.mode =
          input.judgeMode === 'single' ? 'single-judge' : 'multi-judge';
        run.targetRunId = input.targetRunId;
        const target = detail.runs.find(
          (item) => item.id === input.targetRunId
        );
        run.judgements = input.judgeModelIds.map((judgeModelId) => ({
          id: `judge-${judgeModelId}`,
          runId,
          judgeModelId,
          type: run.mode,
          text: 'Evidence requires verification.',
          structured: {
            assessments: (target?.outputs || []).map((item) => ({
              targetModelId: item.modelId,
              risk_score: 22,
              risk_label: 'LOW',
              failure_modes: ['Check supporting sources.'],
              evidence: [longText],
              notes: longText.repeat(3),
            })),
          },
        }));
      } else {
        run.mode = 'synthesis';
        run.targetRunId = input.targetRunId;
        run.outputs = [
          {
            id: 'synthesis-output',
            runId,
            modelId: input.orchestratorModelId,
            text: 'Synthesis: compare evidence and verify sources.',
            latencyMs: 1500,
            structured: {
              finalAnswer: 'Synthesis: compare evidence and verify sources.',
              rationale: longText,
            },
          },
        ];
      }
      detail.runs.push(run);
      detail.conversation.messageCount += 2;
      conversations = [
        detail.conversation,
        ...conversations.filter((item) => item.id !== ids.chat),
      ];
      return route.fulfill({
        headers: { 'access-control-allow-origin': '*' },
        contentType: 'text/event-stream',
        body: `event: complete\ndata: ${JSON.stringify({ detail })}\n\n`,
      });
    }
    unexpected.push(`${request.method()} ${url.origin}${url.pathname}`);
    return json(
      { detail: 'Unexpected request blocked by isolated responsive test' },
      501
    );
  });
  return { requests, unexpected };
}
module.exports = { fixtures, ids, models };
