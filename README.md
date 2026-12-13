# Skills

Andrew's agent skills.

## Install

The Claude Code, Codex, and OpenCode v2 plugins include `task-manager`,
`use-subagents`, and a task recovery hook for context compaction.

### Claude Code

```sh
claude plugin marketplace add apemost/skills
claude plugin install apemost-skills@apemost
```

### Codex

```sh
codex plugin marketplace add apemost/skills
codex plugin add apemost-skills@apemost
```

Review and trust the hook in Codex with `/hooks`.

### OpenCode v2

OpenCode keeps existing skills with the same IDs and loads any missing ones
from the plugin.

```sh
opencode plugin add 'github:apemost/skills#main'
```

### Other agents

To install the skills, run the following command and select your agents.

```sh
npx skills add apemost/skills
```
