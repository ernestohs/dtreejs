---
name: Bug report
about: Report a problem so we can fix it
title: ''
labels: bug
assignees: ''
---

**Describe the bug**
A clear and concise description of what the bug is.

**To reproduce**
A minimal rule model and `evaluate` call that shows the problem:

```ts
const engine = new DecisionTree().build({ cases: [/* ... */] });
engine.evaluate(/* ... */);
```

**Expected behaviour**
What you expected to happen.

**Actual behaviour**
What actually happened (include any error message / stack trace).

**Environment**
- dtreejs version:
- Node version:
- Browser (if applicable):
