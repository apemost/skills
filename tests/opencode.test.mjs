import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import plugin from 'apemost-skills';

async function skillTransform() {
  let transform;
  await plugin.setup({
    skill: {
      transform(register) {
        transform = register;
      },
    },
    session: { hook() {} },
  });
  return (skills) => {
    transform({
      get: (id) => skills.get(id),
      add(skill) {
        assert.ok(!skills.has(skill.id), `Duplicate skill: ${skill.id}`);
        skills.set(skill.id, skill);
      },
    });
  };
}

test('the plugin registers both skills from their packaged Markdown', async () => {
  const register = await skillTransform();
  const skills = new Map();
  register(skills);

  assert.deepEqual([...skills.keys()].sort(), ['task-manager', 'use-subagents']);
  for (const [id, skill] of skills) {
    const url = new URL(`../skills/${id}/SKILL.md`, import.meta.url);
    const path = fileURLToPath(url);
    const markdown = readFileSync(path, 'utf8');
    assert.equal(skill.path, path);
    assert.equal(skill.name, id);
    assert.ok(skill.description);
    assert.ok(markdown.includes(`description: ${skill.description}`));
    assert.ok(skill.content.startsWith('# '));
    assert.equal(skill.content, markdown.slice(markdown.indexOf('# ')).trim());
  }
});

test('existing skill IDs take precedence on every registration', async () => {
  const register = await skillTransform();
  for (const id of ['task-manager', 'use-subagents']) {
    const local = { id, content: 'Local instructions' };
    const skills = new Map([[id, local]]);
    register(skills);
    register(skills);
    assert.equal(skills.size, 2);
    assert.equal(skills.get(id), local);
  }
});

test('task recovery runs once after each completed compaction', async () => {
  const history = [];
  let onContext;
  await plugin.setup({
    skill: { transform() {} },
    session: {
      hook(name, callback) {
        assert.equal(name, 'context');
        onContext = callback;
      },
      async context({ sessionID }) {
        assert.equal(sessionID, 'fixture');
        return history;
      },
    },
  });

  const existing = { type: 'text', text: 'Existing instructions' };
  async function request() {
    const event = { sessionID: 'fixture', system: [existing] };
    await onContext(event);
    assert.deepEqual(event.system[0], existing);
    return event.system.slice(1);
  }

  assert.deepEqual(await request(), []);
  history.push({ type: 'compaction', status: 'failed' });
  assert.deepEqual(await request(), []);
  history.push({ type: 'compaction', status: 'completed' });
  history.push({ type: 'assistant', time: { created: 1 } });
  const recovery = await request();
  assert.equal(recovery.length, 1);
  assert.match(recovery[0].text, /task-manager.*authoritative task file/s);

  history.at(-1).time.completed = 2;
  history.at(-1).finish = 'tool-calls';
  assert.deepEqual(await request(), []);
  history.push({
    type: 'assistant',
    time: { created: 3, completed: 4 },
    finish: 'stop',
  });
  assert.deepEqual(await request(), []);

  history.push({ type: 'compaction', status: 'completed' });
  assert.deepEqual(await request(), recovery);
});
