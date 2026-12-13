# Skills

Andrew's agent skills.

## Install

The native plugin installs the skills and a hook that restores task-manager
guidance after context compaction.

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

### Other agents

To install the skills, run the following command and select your agents.

```sh
npx skills add apemost/skills
```
