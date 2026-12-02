---
"@vttforge/core": patch
---

A `registerSocket` handler can declare its payload's shape with `input`, a schema written with the same `fields()` as a data model. A payload that does not match never reaches the handler, and TypeScript types `run`'s first argument from the schema.

```ts
requests: {
  damage: {
    input: () => {
      const f = fields();
      return { amount: new f.NumberField({ required: true, nullable: false, min: 0, max: 100 }) };
    },
    run: ({ amount }, { user }) => { /* amount: number, between 0 and 100 */ },
  },
}
```

A request that does not match is rejected with the new `VTTF-0018`. A message that does not match is dropped with a console warning. Handlers without `input` work as before.
