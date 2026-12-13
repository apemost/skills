import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const recovery =
  'Before continuing, invoke the task-manager skill, read its SKILL.md completely,\n' +
  'and recover or refresh the authoritative task file.';

function loadSkill(id) {
  const url = new URL(`../skills/${id}/SKILL.md`, import.meta.url);
  const path = fileURLToPath(url);
  const markdown = readFileSync(path, 'utf8');
  // The bundled skills use directory IDs and plain, single-line descriptions.
  const header = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  const description = header?.[1].match(/^description:[ \t]+(.+)$/m)?.[1].trim();
  if (!description) throw new Error(`Missing skill description in ${path}`);
  const content = markdown.slice(header[0].length).trim();
  return { id, name: id, description, path, content };
}

const skills = ['task-manager', 'use-subagents'].map(loadSkill);

export default {
  id: 'apemost-skills',
  async setup(ctx) {
    await ctx.skill.transform((editor) => {
      for (const skill of skills) {
        if (!editor.get(skill.id)) editor.add({ ...skill });
      }
    });

    await ctx.session.hook('context', async (event) => {
      // Stored history identifies both text summaries and provider-native checkpoints.
      const history = await ctx.session.context({ sessionID: event.sessionID });
      const latest = history.findLast(
        (message) =>
          (message.type === 'compaction' && message.status === 'completed') ||
          (message.type === 'assistant' && message.time?.completed != null),
      );
      if (latest?.type === 'compaction') {
        event.system.push({ type: 'text', text: recovery });
      }
    });
  },
};
