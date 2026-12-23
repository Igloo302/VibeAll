# Gotchas

Failure records grown from real use. One JSON file per incident,
named `YYYY-MM-DD-<slug>.json`. Fields:

- `id`, `date`, `domain`, `scene` (what the user was doing)
- `root_cause`, `rule` (the behavior change), `evidence` (link)
- `status`: candidate | active | retired
- `replay`: how to verify the rule catches this pit

Flow: incident happens -> agent drafts candidate -> human judges
keep/boundary -> status active, rule lands in the owning skill ->
rule changes replay against active gotchas before landing.
No incident, no gotcha. No evidence, no core rule.

Periodic prune: retire gotchas with `status: retired` after replay shows the owning skill absorbed the rule.
